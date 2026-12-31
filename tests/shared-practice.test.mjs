import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {contrasts} from '../src/practice-contrasts.mjs';
import {pilotSkills,crossingDriver} from '../src/shared-skills.mjs';
import {loadChapter,chapters} from '../src/chapter-registry.mjs';
import {prepare,collect,selectSession,testPrefix,profileKey,resetReaderTest} from '../src/shared-practice.mjs';

const load=id=>loadChapter(id,async url=>JSON.parse(await readFile(url,'utf8')));
const t=1800000000000,day=86400000;
function profiles(){
  const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
const open=(db,at=t)=>prepare(db,{test:true},at,load);

test('reader reset restores fresh chapter defaults, keeps settings and touches only known test keys',async()=>{
  const db=profiles();
  const untouched=['vp_last_chapter','vp_living_20','vp_shared_practice_1','vp_p0_review_sessions',
    'vp_risk_review_v1','vp_assessment_review_v1','vp_reader_test_other','access'];
  for(const id of Object.keys(chapters)){
    untouched.push(profileKey(id,false),'vp_p0_review_reader:'+id);
    const ch=await load(id);
    let s=ch.store.restore(null,null,t);
    s=ch.store.position(s,ch.content.episodes[0].id,0);
    s.preferences={theme:'dark',readingSize:'large'};
    s.roadSound=false;
    s.roadMotion=false;
    s.course.start=t;
    s.course.exam=[1];
    ch.store.save(db,s,testPrefix(id));
  }
  for(const key of untouched)db.setItem(key,'  original '+key+'  ');
  db.setItem('vp_reader_test_shared','{"sessions":[{}]}');
  resetReaderTest(db);
  assert.equal(db.getItem('vp_reader_test_shared'),null);
  for(const key of untouched)assert.equal(db.getItem(key),'  original '+key+'  ');
  for(const id of Object.keys(chapters)){
    const ch=await load(id);
    const fresh=ch.store.restore(null,null,t);
    assert.deepEqual(ch.store.load(db,t,testPrefix(id)),{
      ...fresh,preferences:{theme:'dark',readingSize:'large'},roadSound:false,roadMotion:false
    });
  }
});

test('reader reset restores the original bytes if a storage write fails',()=>{
  const db=profiles();
  const keys=['s01.ch01','s01.ch02'].map(id=>profileKey(id,true));
  for(const key of keys)db.setItem(key,' {"version":1,"story":{"readIds":["old"]}} ');
  const original=keys.map(key=>db.getItem(key));
  const write=db.setItem;
  db.setItem=(key,value)=>{
    if(key===keys[1])throw new Error('storage blocked');
    write(key,value);
  };
  assert.throws(()=>resetReaderTest(db),/storage blocked/);
  assert.deepEqual(keys.map(key=>db.getItem(key)),original);
});

test('16 independent stores, options and hints, no test reads from normal profiles',async()=>{
  const db=profiles();
  const ids=Object.keys(chapters);
  assert.equal(ids.length,16);
  assert.equal(new Set(ids.flatMap(id=>[profileKey(id,true),profileKey(id,false)])).size,32);
  for(const id of ids){
    const c=await load(id),s=c.store.restore(null,null,t);
    assert.equal(profileKey(id,false),c.store.storageKey);
    for(const {q,hint} of collect(c,s,t).items){
      assert.ok(hint&&q.feedback&&q.options.some(o=>o.id===q.correctOptionId),q.id);
    }
    c.store.save(db,s);
  }
  assert.equal((await open(db)).tasks.length,0);
  assert.equal((await prepare(db,{test:false},t,load)).tasks.length,3);
  await assert.rejects(prepare(db,{review:true,test:false},t,load),/Local review/);
});

test('personal review respects exact deadline and rollback, stale writes cannot change a first answer',async()=>{
  const db=profiles(),id='s01.ch02',c=await load(id);
  const s=c.store.restore(null,null,t);
  s.learning=c.learning.assignReviews(s.learning,t);
  const when=c.learning.derive(s.learning,t).units.find(u=>u.availableAt!==null).availableAt;
  c.store.save(db,s,testPrefix(id));
  const saved=db.getItem(profileKey(id,true));
  assert.ok(!(await open(db,when-1)).tasks.some(x=>x.kind==='review'));
  const pilot=await open(db,when);
  assert.equal(pilot.tasks[0].kind,'review');
  pilot.start(when);
  const other=await open(db,when);
  const option=pilot.index.get(pilot.tasks[0].id).q.correctOptionId;
  assert.throws(()=>pilot.answer(option,when-1),/clock/);
  pilot.hint(when);
  assert.throws(()=>other.answer(option,when),/stale/);
  const resume=await open(db,when);
  resume.answer(option,when);
  assert.throws(()=>resume.answer(option,when),/invalid/);
  assert.ok((await open(db,when-1)).blocked);
  const after=await open(db,when);
  assert.ok(after.session.answers[0].hinted&&after.session.answers[0].correct);
  assert.equal(db.getItem(profileKey(id,true)),saved);
});

test('hinted failure alone never creates an independent mistake',async()=>{
  const c=await load('s01.ch03'),q=c.points[0].question;
  const s=c.store.answer(c.store.restore(null,null,t),q.id,
    q.options.find(o=>o.id!==q.correctOptionId).id,t,'hinted').state;
  assert.equal(collect(c,s,t).errors.size,0);
});

async function repeatedMistake(){
  const c=await load('s01.ch02'),point=c.points[0],q=point.question;
  const wrong=q.options.find(o=>o.id!==q.correctOptionId).id;
  let state=c.store.restore(null,null,t);
  const miss=at=>{
    state=c.store.answer(state,q.id,wrong,at,'practice').state;
    c.course.record(state.course,point.id,0,false);
    return collect(c,state,at);
  };
  const first=miss(t);
  const [task]=selectSession([first],[],t);
  assert.equal(task.origin,q.id);
  const success={...task,correct:true,hinted:false,at:t+day};
  return {first,miss,success};
}

test('a later chapter mistake reopens the origin after an independent success',async()=>{
  const {miss,success}=await repeatedMistake();
  const at=t+2*day;
  const source=miss(at);
  const tasks=selectSession([source],[success],at).filter(x=>x.origin===success.origin);
  assert.equal(tasks.length,1);
  assert.equal(tasks[0].kind,'retry');
  assert.equal(tasks[0].id,success.origin);

  // The original question itself may have been answered correctly before.
  const earlierRetry={...success,id:success.origin,at:at-1};
  const history=[success,earlierRetry];
  assert.ok(!selectSession([source],history,at).some(x=>x.origin===success.origin));
  assert.ok(selectSession([source],history,at+day).some(x=>x.origin===success.origin));
});

test('one independent success closes only the existing mistake, without duplicates',async()=>{
  const {first,success}=await repeatedMistake();
  const at=t+2*day;
  const count=answer=>selectSession([first],[answer],at).filter(x=>x.origin===success.origin).length;
  assert.equal(count(success),0);
  assert.equal(count({...success,at:t}),0);
  assert.equal(count({...success,hinted:true}),1);
});

async function answerChapter(db,id,at,mode='practice',correct=true){
  const chapterId=id.slice(0,8),c=await load(chapterId),prefix=testPrefix(chapterId);
  const state=c.store.load(db,at,prefix);
  const q=c.content.questions.find(x=>x.id===id);
  const option=q.options.find(x=>(x.id===q.correctOptionId)===correct);
  const result=c.store.answer(state,id,option.id,at,mode);
  const point=c.points.find(p=>p.question?.id===id);
  if(point)c.course.record(result.state.course,point.id,0,correct);
  c.store.save(db,result.state,prefix);
  return result.state;
}

test('B086 counts a scene once, requires two chapters and a due review, then reopens on error',async()=>{
  const db=profiles(),first='s01.ch01.q15',second='s01.ch04.q07';
  const map=async at=>(await open(db,at)).skills.find(s=>s.id==='B086');
  await answerChapter(db,first,t);
  assert.equal((await map(t)).next,second);
  const state=await answerChapter(db,second,t+1);
  assert.equal((await map(t+1)).count,2);
  assert.equal((await map(t+1)).transfer,true);
  assert.equal((await map(t+1)).status,'studied');
  const c=await load('s01.ch04');
  state.learning=c.learning.assignReviews(state.learning,t+1,['s01.ch04.lesson07']);
  c.store.save(db,state,testPrefix('s01.ch04'));
  const due=t+1+3*day;
  assert.equal((await map(due-1)).status,'studied');
  const session=await open(db,due);
  const task=session.tasks.find(x=>x.id==='s01.ch04.review08');
  assert.equal(task.skill,'B086');
  session.start(due);
  for(const item of session.tasks){
    session.answer(session.index.get(item.id).q.correctOptionId,due);
    if(item===task)break;
    session.advance(due);
  }
  assert.equal((await map(due)).status,'confirmed');
  assert.equal((await map(due)).count,3);
  await answerChapter(db,second,due+1,'practice',false);
  assert.equal((await map(due+1)).status,'repair');
  assert.equal((await map(due+1)).count,4);
});

test('B023 separates REVIEW, hints, corrections and first attempts in the same chapter',async()=>{
  const db=profiles();
  await answerChapter(db,'s01.ch01.q19',t);
  await answerChapter(db,'s01.ch01.q24',t+1);
  await answerChapter(db,'s01.ch02.q03',t+2,'hinted');
  const answer={id:'s01.ch02.q03',correct:true,at:t+3,hinted:false,origin:'s01.ch01.q19'};
  db.setItem('vp_p0_review_sessions',JSON.stringify({sessions:[{tasks:[answer],answers:[answer]}]}));
  const map=async()=>(await open(db,t+4)).skills.find(s=>s.id==='B023');
  assert.equal((await map()).count,2);
  assert.equal((await map()).transfer,false);
  await answerChapter(db,'s01.ch02.q03',t+3);
  assert.equal((await map()).transfer,false);
  assert.equal((await map()).count,3);
  const retry={...answer,id:'s01.ch01.q19',at:t+4};
  db.setItem('vp_reader_test_shared',JSON.stringify({sessions:[{tasks:[retry],answers:[retry],finished:true}]}));
  assert.equal((await map()).transfer,false);
  assert.equal((await map()).count,4);
  assert.equal((await prepare(db,{test:false},t+4,load)).skills.every(s=>s.count===0),true);
});

test('B029 needs a new context and a valid review deadline, even when the origin differs',async()=>{
  const db=profiles();
  await answerChapter(db,'s01.ch02.q06',t);
  await answerChapter(db,'s01.ch16.q01',t+1);
  const id='s01.ch12.review05',deadline=t+7*day;
  const task={id,origin:'s01.ch02.q06',kind:'review',deadline};
  const save=(at,hinted=false)=>{
    const answer={id,origin:task.origin,correct:true,at,hinted};
    db.setItem('vp_reader_test_shared',JSON.stringify({sessions:[{tasks:[task],answers:[answer],finished:true}]}));
  };
  const map=async()=>(await open(db,deadline)).skills.find(s=>s.id==='B029');
  save(deadline-1);
  assert.equal((await map()).status,'studied');
  save(deadline,true);
  assert.equal((await map()).count,2);
  save(deadline);
  assert.equal((await map()).status,'confirmed');
  assert.equal((await map()).count,3);
});

test('B086 undated exposure cannot turn a shared retry into first transfer',async()=>{
  const db=profiles(),c=await load('s01.ch01'),id='s01.ch01.q15';
  const state=c.store.restore(null,null,t);
  const option=c.content.questions.find(q=>q.id===id).correctOptionId;
  state.learning.legacyAnswers[id]=option;
  c.store.save(db,state,testPrefix('s01.ch01'));
  await answerChapter(db,'s01.ch04.q07',t);
  const retry={id,origin:id,kind:'retry',at:t+day,correct:true,hinted:false,option};
  db.setItem('vp_reader_test_shared',JSON.stringify({sessions:[{tasks:[retry],answers:[retry],finished:true}]}));
  const skill=(await open(db,t+day)).skills.find(s=>s.id==='B086');
  assert.equal(skill.transfer,false);
  assert.equal(skill.count,2);
  assert.equal(skill.next,undefined);
});

test('undated scene summaries block first credit, dated events and copied records count once',async()=>{
  const db=profiles(),c=await load('s01.ch04'),id='s01.ch04.q07';
  const state=c.store.restore(null,null,t);
  const point=c.points.find(p=>p.question.id===id);
  c.course.record(state.course,point.id,0,true);
  c.store.save(db,state,testPrefix('s01.ch04'));
  await answerChapter(db,'s01.ch01.q15',t);
  const retry={id,origin:id,kind:'retry',at:t+day,correct:true,hinted:false};
  const session={tasks:[retry],answers:[retry],finished:true};
  db.setItem('vp_reader_test_shared',JSON.stringify({sessions:[session,session]}));
  const map=async()=>(await open(db,t+day)).skills.find(s=>s.id==='B086');
  assert.equal((await map()).transfer,false);
  assert.equal((await map()).count,2);
  const modern=profiles();
  await answerChapter(modern,'s01.ch01.q15',t);
  const dated=await answerChapter(modern,id,t+1);
  dated.learning.events.push({...dated.learning.events[0]});
  c.store.save(modern,dated,testPrefix('s01.ch04'));
  const skill=(await open(modern,t+day)).skills.find(s=>s.id==='B086');
  assert.equal(skill.transfer,true);
  assert.equal(skill.count,2);
});

test('B142 uses only the dated driver decision, not a pedestrian or an undated scene',async()=>{
  const db=profiles(),c=await load('s01.ch01'),state=c.store.restore(null,null,t);
  const save=()=>c.store.save(db,state,testPrefix('s01.ch01'));
  const map=async()=>(await open(db,t+day)).skills.find(s=>s.id==='B142');
  state.metro.foot={first:true,last:true,at:t};
  c.course.record(state.course,'metro',0,true);
  c.course.record(state.course,'metro',1,true);
  save();
  await answerChapter(db,'s01.ch08.q02',t+1);
  assert.equal((await map()).count,0);
  await answerChapter(db,'s01.ch08.q01',t+2);
  assert.equal((await map()).transfer,false);
  state.metro.driver={first:true,last:true,at:t+1};
  save();
  assert.equal((await map()).transfer,true);
  assert.equal((await map()).count,2);
  c.course.record(state.course,'metro',1,true);
  state.metro.driver.at=t+3;
  save();
  assert.equal((await map()).transfer,false);
  assert.equal((await map()).count,2);
  c.course.record(state.course,'metro',1,false);
  state.metro.driver={first:true,last:false,at:t+4};
  save();
  const next=await open(db,t+day);
  assert.ok(next.tasks.some(x=>x.origin==='s01.ch01.metro1'&&x.id==='s01.ch08.q01'));
  assert.equal((await map()).status,'repair');
});

test('B142 offers the chapter 8 driver case and confirms only on a due independent review',async()=>{
  const db=profiles(),first=await load('s01.ch01'),state=first.store.restore(null,null,t);
  state.metro.driver={first:true,last:true,at:t};
  first.course.record(state.course,'metro',1,true);
  first.store.save(db,state,testPrefix('s01.ch01'));
  const session=await open(db,t);
  const task=session.tasks.find(x=>x.skill==='B142');
  assert.equal(task.id,'s01.ch08.q01');
  assert.equal(db.getItem(profileKey('s01.ch08',true)),null);
  const second=await load('s01.ch08');
  const current=await answerChapter(db,task.id,t+1);
  current.learning=second.learning.assignReviews(current.learning,t+1,['s01.ch08.lesson01']);
  second.store.save(db,current,testPrefix('s01.ch08'));
  const due=t+day+1;
  const map=async at=>(await open(db,at)).skills.find(s=>s.id==='B142');
  assert.equal((await map(due-1)).status,'studied');
  await answerChapter(db,'s01.ch08.review01',due,'review');
  assert.equal((await map(due)).status,'confirmed');
  await answerChapter(db,task.id,due+1,'practice',false);
  assert.equal((await map(due+1)).status,'repair');
});

const expanded=pilotSkills.filter(s=>s.matrix);
test('shared skills have distinct primary IDs, usable reviews and unique matrix rows',async()=>{
  const owners=new Map(),rows=new Set(),cache=new Map();
  const chapter=async id=>{
    const key=id.slice(0,8);
    if(!cache.has(key))cache.set(key,await load(key));
    return cache.get(key);
  };
  assert.equal(expanded.length,8);
  for(const skill of pilotSkills){
    assert.ok(new Set(skill.cases.map(id=>id.slice(0,8))).size>=2,skill.id);
    assert.ok(skill.reviews.length);
    if(skill.matrix){
      assert.ok(skill.matrix.includes(skill.id)&&skill.basis&&skill.limit);
      for(const row of skill.matrix){
        assert.match(row,/^B\d{3}$/);
        assert.ok(!rows.has(row),row);
        rows.add(row);
      }
    }
    for(const id of [...skill.cases,...skill.reviews,...(skill.queueOnly??[])]){
      assert.ok(!owners.has(id),id);
      owners.set(id,skill.id);
      const c=await chapter(id);
      if(id===crossingDriver){
        assert.ok(c.course.keys.includes('metro1'));
        continue;
      }
      const state=c.store.restore(null,null,t);
      const later=id.match(/\.later\[(\d+)\]$/);
      if(later){
        assert.ok(skill.reviews.includes(id));
        const i=Number(later[1]);
        assert.ok(c.course.quiz[c.course.size+i],id);
        state.course.start=t;
        state.course.later=Array(i).fill(1);
        const deadline=c.course.reviewSchedule(state.course,t)[Math.floor(i/2)].at;
        assert.ok(collect(c,state,deadline).due.some(x=>x.id===id),id);
        continue;
      }
      const q=c.content.questions.find(x=>x.id===id);
      assert.ok(q,id);
      assert.ok(!id.endsWith('.change'),id);
      assert.equal(!!q.reviewDays,skill.reviews.includes(id),id);
      if(!q.reviewDays)continue;
      state.learning=c.learning.assignReviews(state.learning,t,[q.lessonId]);
      const deadline=t+q.reviewDays*day;
      assert.ok(!collect(c,state,deadline-1).due.some(x=>x.id===id),id);
      // A lesson may schedule more than one case. Follow the actual queue.
      for(let j=0;j<state.learning.reviewPlan.items.length;j++){
        const next=c.learning.derive(state.learning,deadline).reviewQueue.find(x=>x.unitId===q.lessonId);
        assert.ok(next,id);
        if(next.questionId===id)break;
        const earlier=c.content.questions.find(x=>x.id===next.questionId);
        state.learning=c.learning.answer(state.learning,earlier.id,earlier.correctOptionId,next.dueAt,'review').state;
      }
      assert.ok(collect(c,state,deadline).due.some(x=>x.id===id),id);
    }
  }
});

test('each new skill needs distinct chapters and an eligible review, with no double credit',async()=>{
  for(const skill of expanded){
    const db=profiles(),first=skill.cases[0],second=skill.cases.find(id=>id.slice(0,8)!==first.slice(0,8));
    const read=async at=>(await open(db,at)).skills.find(s=>s.id===skill.id);
    await answerChapter(db,first,t);
    assert.equal((await read(t)).transfer,false,skill.id);
    await answerChapter(db,second,t+1);
    const before=await read(t+1);
    assert.equal(before.transfer,true,skill.id);
    assert.equal(before.status,'studied',skill.id);
    assert.equal(before.count,2,skill.id);
    const id=skill.reviews[0],c=await load(id.slice(0,8));
    const q=c.content.questions.find(x=>x.id===id);
    const schedule=c.store.restore(null,null,t).course;
    schedule.start=t+1;
    const later=id.match(/\.later\[(\d+)\]$/);
    const deadline=later?c.course.reviewSchedule(schedule,t)[Math.floor(Number(later[1])/2)].at
      :t+1+q.reviewDays*day;
    const task={id,origin:id,deadline,kind:'review'};
    const answer={id,origin:id,correct:true,at:deadline,hinted:false};
    const session={tasks:[task],answers:[answer],finished:true};
    db.setItem('vp_reader_test_shared',JSON.stringify({sessions:[session,session]}));
    const result=await open(db,deadline);
    const current=result.skills.find(s=>s.id===skill.id);
    assert.equal(current.status,'confirmed',skill.id);
    assert.equal(current.count,3,skill.id);
    assert.equal(result.skills.reduce((sum,s)=>sum+s.count,0),3,skill.id);
    await answerChapter(db,second,deadline+1,'practice',false);
    assert.equal((await read(deadline+1)).status,'repair',skill.id);
  }
});

test('each wrong option leads to the existing contrast without replacing the first answer',async()=>{
  for(const [id,rule] of Object.entries(contrasts)){
    const c=await load(id.slice(0,8));
    const q=c.content.questions.find(x=>x.id===id);
    const variation=c.content.questions.find(x=>x.id===rule.next);
    assert.equal(q.followUpId,variation.id);
    for(const option of q.options.filter(o=>o.id!==q.correctOptionId)){
      const db=profiles(),state=c.store.restore(null,null,t);
      c.store.save(db,state,testPrefix(id.slice(0,8)));
      const task={id,origin:id,kind:'practice',chapter:id.slice(0,8),deadline:0,
        skill:pilotSkills.find(s=>s.cases.includes(id)).id};
      db.setItem('vp_reader_test_shared',JSON.stringify({sessions:[{tasks:[task],answers:[],position:0,hint:false}]}));
      const session=await open(db);
      assert.equal(session.coaching,null);
      session.answer(option.id,t);
      const first=structuredClone(session.session.answers[0]);
      const resumed=await open(db,t+1);
      assert.equal(resumed.coaching.reason,rule.reasons[option.id]);
      assert.equal(resumed.coaching.next,variation.id);
      resumed.advance(t+1,true);
      assert.equal(resumed.session.tasks[1].id,variation.id);
      assert.equal(resumed.session.tasks[1].kind,'contrast');
      resumed.answer(variation.correctOptionId,t+2);
      assert.equal(resumed.session.answers[1].guided,true);
      assert.equal(resumed.coaching,null);
      resumed.advance(t+3);
      const after=await open(db,t+3);
      assert.deepEqual(after.previous.answers[0],first);
      const skill=after.skills.find(x=>x.id===task.skill);
      assert.equal(skill.status,'repair');
      assert.equal(skill.count,1);
      assert.equal(skill.transfer,false);
      assert.ok(!after.tasks.some(x=>x.id===variation.id));
      const retry=await open(db,t+day+3);
      assert.ok(retry.tasks.some(x=>x.id===id&&x.kind==='retry'));
      assert.ok(!retry.tasks.some(x=>x.id===variation.id));
    }
  }
});

test('a hint and previously seen variations cannot earn or repeat a diagnostic task',async()=>{
  const id='s01.ch16.q02',c=await load('s01.ch16'),db=profiles();
  const task={id,origin:id,kind:'practice',deadline:0,skill:'B118',chapter:'s01.ch16'};
  const start=()=>db.setItem('vp_reader_test_shared',JSON.stringify({sessions:[{tasks:[task],answers:[],position:0,hint:false}]}));
  c.store.save(db,c.store.restore(null,null,t),testPrefix('s01.ch16'));
  start();
  const hinted=await open(db);
  hinted.hint(t);
  hinted.answer('opt2',t+1);
  assert.equal(hinted.coaching,null);
  assert.equal((await open(db,t+1)).skills.find(x=>x.id==='B118').status,'new');
  start();
  await answerChapter(db,'s01.ch16.q02.change',t,'hinted');
  const used=await open(db,t+1);
  used.answer('opt3',t+1);
  assert.equal(used.coaching.next,null);
  assert.throws(()=>used.advance(t+2,true),/Unavailable/);
  assert.equal(used.session.answers.length,1);
  used.advance(t+2);
  assert.equal((await open(db,t+2)).skills.find(x=>x.id==='B118').status,'repair');
});

test('B142 contrast survives reload with only the first chapter profile',async()=>{
  const db=profiles(),first=await load('s01.ch01'),state=first.store.restore(null,null,t);
  state.metro.driver={first:true,last:true,at:t};
  first.course.record(state.course,'metro',1,true);
  first.store.save(db,state,testPrefix('s01.ch01'));
  const original=db.getItem(profileKey('s01.ch01',true));
  const training=await open(db);
  const target='s01.ch08.q01',variant=target+'.change';
  assert.ok(training.tasks.some(x=>x.id===target));
  assert.ok(!training.tasks.some(x=>x.id===variant));
  assert.equal(training.index.get(variant).coachingOnly,true);
  training.start(t);
  while(training.session.tasks[training.session.position].id!==target){
    const task=training.session.tasks[training.session.position];
    training.answer(training.index.get(task.id).q.correctOptionId,t);
    training.advance(t);
  }
  training.answer('opt2',t+1);
  const answer=structuredClone(training.session.answers.at(-1));
  assert.equal(training.coaching.next,variant);
  training.advance(t+2,true);
  const restored=await open(db,t+3);
  assert.equal(restored.session.tasks[restored.session.position].id,variant);
  assert.equal(restored.index.get(variant).parent.id,target);
  restored.answer('opt1',t+4);
  const after=await open(db,t+5);
  assert.deepEqual(after.session.answers.at(-2),answer);
  assert.equal(after.session.answers.at(-1).guided,true);
  assert.equal(after.skills.find(x=>x.id==='B142').status,'repair');
  assert.equal(db.getItem(profileKey('s01.ch08',true)),null);
  assert.equal(db.getItem(profileKey('s01.ch01',true)),original);
});

test('current chapter review stays in its own entry, without editing a pending shared session',async()=>{
  const db=profiles(),id='s01.ch02',c=await load(id);
  const state=c.store.restore(null,null,t);
  state.learning=c.learning.assignReviews(state.learning,t);
  c.store.save(db,state,testPrefix(id));
  const when=t+7*day;
  const original=await open(db,when);
  const localReview=original.tasks[0].id;
  assert.equal(original.tasks[0].kind,'review');
  const filtered=await prepare(db,{test:true,localReview},when,load);
  assert.ok(!filtered.tasks.some(task=>task.id===localReview));
  original.start(when);
  const pending=await prepare(db,{test:true,localReview},when,load);
  assert.deepEqual(pending.tasks,original.tasks);
});

test('a scene error can open an independent case without creating another chapter save',async()=>{
  const db=profiles();
  await answerChapter(db,'s01.ch16.q02',t,'practice',false);
  await answerChapter(db,'s01.ch16.q02.change',t+1,'hinted');
  const session=await open(db,t+2);
  assert.equal(session.tasks[0].id,'s01.ch06.q04');
  assert.equal(session.tasks[0].origin,'s01.ch16.q02');
  assert.equal(db.getItem(profileKey('s01.ch06',true)),null);
  session.start(t+2);
  session.answer('opt1',t+3);
  const after=await open(db,t+4);
  assert.equal(after.resolved('s01.ch16.q02',t),true);
  assert.equal(after.skills.find(s=>s.id==='B118').status,'studied');
  assert.equal(db.getItem(profileKey('s01.ch06',true)),null);
});

test('B118 loads the linked contrast from chapter 16 without a chapter 16 profile',async()=>{
  const db=profiles(),source='s01.ch06.q04',target='s01.ch16.q02';
  await answerChapter(db,source,t,'practice',false);
  const original=db.getItem(profileKey('s01.ch06',true));
  const training=await open(db,t+1);
  assert.equal(training.tasks[0].id,target);
  assert.equal(training.tasks[0].origin,source);
  assert.ok(!training.tasks.some(x=>x.id===target+'.change'));
  training.start(t+1);
  training.answer('opt2',t+2);
  const first=structuredClone(training.session.answers[0]);
  assert.equal(training.coaching.next,target+'.change');
  assert.equal(training.index.get(target+'.change').coachingOnly,true);
  training.advance(t+3,true);
  const resumed=await open(db,t+4);
  assert.equal(resumed.session.tasks[1].kind,'contrast');
  resumed.answer('opt1',t+5);
  const after=await open(db,t+6);
  assert.deepEqual(after.session.answers[0],first);
  assert.equal(after.session.answers[1].guided,true);
  assert.equal(after.resolved(target,t+2),false);
  const skill=after.skills.find(x=>x.id==='B118');
  assert.equal(skill.status,'repair');
  assert.equal(skill.count,2);
  assert.equal(skill.transfer,false);
  assert.equal(db.getItem(profileKey('s01.ch06',true)),original);
  assert.equal(db.getItem(profileKey('s01.ch16',true)),null);
});

test('pending tasks and contrasts survive correction of the source scene in chapter 6',async()=>{
  const db=profiles(),source='s01.ch06.q04',target='s01.ch16.q02';
  await answerChapter(db,source,t,'practice',false);
  const training=await open(db,t+1);
  assert.equal(training.tasks[0].id,target);
  training.start(t+1);
  const saved=db.getItem('vp_reader_test_shared');
  const corrected=await answerChapter(db,source,t+2);
  const original=db.getItem(profileKey('s01.ch06',true));
  const scene=Object.values(corrected.course.answers)[0];
  assert.equal(scene.first,false);
  assert.equal(scene.last,true);
  const resumed=await open(db,t+3);
  assert.equal(resumed.pending,true);
  assert.deepEqual(resumed.tasks,training.tasks);
  assert.equal(db.getItem('vp_reader_test_shared'),saved);
  for(const task of resumed.tasks)assert.ok(resumed.index.has(task.id));
  resumed.answer('opt2',t+4);
  assert.equal(resumed.coaching.next,target+'.change');
  resumed.advance(t+5,true);
  const pending=db.getItem('vp_reader_test_shared');
  const restored=await open(db,t+6);
  assert.equal(restored.session.tasks[restored.session.position].id,target+'.change');
  assert.equal(restored.index.get(target+'.change').parent.id,target);
  assert.equal(db.getItem('vp_reader_test_shared'),pending);
  assert.equal(db.getItem(profileKey('s01.ch06',true)),original);
  assert.equal(db.getItem(profileKey('s01.ch16',true)),null);
});

test('chapter 2 scene repair reserves the original question only for new sessions',async()=>{
  const db=profiles(),id='s01.ch02.q02',chapterId='s01.ch02';
  const c=await load(chapterId);
  const scene=c.points.find(p=>p.question.id===id);
  await answerChapter(db,id,t,'practice',false);
  await answerChapter(db,scene.followUp.id,t+1,'hinted');
  const profile=profileKey(chapterId,true);
  const original=db.getItem(profile);
  const fresh=await prepare(db,{test:true,localScenes:[id]},t+2,load);
  assert.ok(fresh.tasks.length>0);
  assert.ok(!fresh.tasks.some(task=>task.id===id));
  const session=await open(db,t+2);
  assert.equal(session.tasks[0].id,id);
  session.start(t+2);
  const wrong=scene.question.options.find(o=>o.id!==scene.question.correctOptionId).id;
  session.answer(wrong,t+3);
  const first=structuredClone(session.session.answers[0]);
  const saved=db.getItem('vp_reader_test_shared');
  const resumed=await prepare(db,{test:true,localScenes:[id]},t+4,load);
  assert.equal(resumed.pending,true);
  assert.deepEqual(resumed.tasks,session.tasks);
  assert.deepEqual(resumed.session.answers,[first]);
  assert.throws(()=>resumed.answer(scene.question.correctOptionId,t+4),/invalid/);
  assert.equal(db.getItem('vp_reader_test_shared'),saved);
  assert.equal(db.getItem(profile),original);
  assert.equal(JSON.parse(original).course.answers[scene.id+'0'].first,false);
});
