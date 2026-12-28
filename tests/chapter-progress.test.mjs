import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadChapter,mainChapterId} from '../src/chapter-registry.mjs';
import {createLearningEngine} from '../src/learning-engine.mjs';
import {practicePlan} from '../src/practice-plan.mjs';

const now=1800000000000, day=86400000;
const read=async file=>JSON.parse(await readFile(file,'utf8'));
const first=await loadChapter(mainChapterId,read);
const pilot=await loadChapter('s01.ch02',read);
function storage(){
  const data=new Map();
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
}

test('old untagged v1 profile upgrades on save only, preserving evidence and course history',()=>{
  const db=storage(), {store,course,learning,content}=first;
  const q=content.questions.find(q=>q.id.endsWith('.q22'));
  let state=store.position(store.load(db,now),content.episodes[0].id,1);
  state=store.answer(state,q.id,q.options.find(o=>o.id!==q.correctOptionId).id,now,'practice').state;
  course.record(state.course,'yard',0,false);
  course.recordSceneReview(state.course,'yard',0,true);
  state.course.start=now;
  for(const n of [2,1,1,1,1,1])course.submit(state.course,n,false,now);
  course.retryExam(state.course);
  course.submit(state.course,3,true,now+day);
  const old={...state};
  delete old.chapterId;
  db.setItem('vp_app_30',JSON.stringify(old));
  const restored=store.load(db,now+day);
  assert.equal(db.getItem('vp_app_30'),JSON.stringify(old));
  assert.deepEqual(restored,state);
  store.save(db,restored);
  assert.deepEqual(store.load(db,now+day),state);
  const report=learning.derive(restored.learning,now+day);
  assert.equal(report.units.length,7);
  assert.equal(report.units[0].wrong,1);
  assert.equal(report.reviewQueue[0].dueAt,now+day);
  assert.equal(pilot.store.load(db,now).learning.events.length,0);
  assert.throws(()=>pilot.store.save(db,restored),/Wrong chapter/);
  assert.throws(()=>pilot.store.restore(old,null,now),/Missing chapter/);
});

test('only the original profile can migrate the legacy key and unreadable saves are not replaced',()=>{
  const db=storage();
  const old=JSON.stringify({read:[0],seen:['m1']});
  db.setItem('vp_living_20',old);
  const migrated=first.store.load(db,now);
  assert.deepEqual(migrated.story.readIds,[first.content.episodes[0].id]);
  assert.deepEqual(pilot.store.load(db,now).story.readIds,[]);
  assert.deepEqual(first.store.load(db,now,'test:').story.readIds,[]);
  first.store.save(db,migrated);
  assert.equal(db.getItem('vp_living_20'),old);
  db.setItem('vp_app_30','{');
  assert.throws(()=>first.store.load(db,now),SyntaxError);
  assert.equal(db.getItem('vp_app_30'),'{');
});

test('pilot bookmark, decision and spaced review survive a round trip independently',()=>{
  const db=storage(), {content,store,course,learning,points}=pilot;
  first.store.save(db,first.store.load(db,now));
  const before=db.getItem(first.store.storageKey);
  const q=points[0].question;
  let s=store.position(store.load(db,now),points[0].ep,points[0].paragraph);
  s=store.readLesson(s,q.lessonId,now);
  assert.equal(learning.derive(s.learning,now).units[0].stage,'introduced');
  s=store.answer(s,q.id,q.correctOptionId,now,'hinted').state;
  course.record(s.course,points[0].id,0,true);
  s.sceneIds=[points[0].id];
  store.save(db,s);
  s=store.load(db,now+day);
  const plan=practicePlan(content,learning.derive(s.learning,now+day),s.course,now+day,course);
  assert.equal(plan.action.kind,'review');
  assert.equal(plan.skills[0].distinctFirstCorrect,0);
  const next=learning.derive(s.learning,now+day).reviewQueue[0].questionId;
  assert.equal(next,points[0].followUp.id);
  const result=store.answer(s,next,points[0].followUp.correctOptionId,now+day,'review');
  assert.ok(result.credited);
  store.save(db,result.state);
  const restored=store.load(db,now+day);
  assert.deepEqual(restored,result.state);
  const report=learning.derive(restored.learning,now+day);
  assert.equal(report.units[0].reviewStep,1);
  assert.equal(report.units[0].dueAt,now+4*day);
  assert.equal(practicePlan(content,report,restored.course,now+day,course).skills[0].status,'studied');
  assert.equal(db.getItem(first.store.storageKey),before);
  assert.throws(()=>first.store.load({getItem:()=>JSON.stringify(restored)},now),/Wrong chapter/);
});

test('an eighth skill and a reused local question number follow their own chapter',()=>{
  const c=structuredClone(pilot.content);
  for(let i=c.lessons.length+1;i<=8;i++)c.lessons.push({...c.lessons[0],id:c.chapter.id+'.lesson0'+i});
  const q={...c.questions[0],id:c.chapter.id+'.q22',lessonId:c.lessons[7].id};
  c.questions.push(q);
  const engine=createLearningEngine(c);
  const s=engine.answer(engine.read(engine.empty(),q.lessonId,now),q.id,q.correctOptionId,now);
  const units=engine.derive(s.state,now).units;
  assert.equal(units[7].attempts,1);
  assert.equal(units[7].read,true);
  assert.equal(units[0].attempts,0);
});

// The pilot and an interruption after question one both contain a single answer.
test('retire only the unversioned pilot, keep chapter two reading and scene history',()=>{
  const {store,course,points,submitFinal}=pilot;
  const {id,question:q,ep,paragraph}=points[0];
  const s=store.answer(store.position(store.restore(null,null,now),ep,paragraph+1),q.id,'opt1',now).state;
  course.record(s.course,id,0,false);
  course.recordSceneReview(s.course,id,0,true);
  s.sceneIds.push(id);
  Object.assign(s.course,{firstExam:[2],exam:[1],previous:[1],examOrder:[[2,1,3]],passed:true,start:now});
  delete s.course.examVersion;
  const current=store.restore(s,null,now);
  for(const key of ['story','positions','sceneIds','learning','lastEpisode'])assert.deepEqual(current[key],s[key]);
  for(const key of ['answers','sceneReviews','start'])assert.deepEqual(current.course[key],s.course[key]);
  assert.ok(current.course.needsBriefing);
  assert.deepEqual(current.course.exam,[]);
  assert.deepEqual(current.course.previous,[]);
  assert.equal(current.course.examOrder,undefined);
  assert.equal(current.course.firstExam,undefined);
  assert.equal(current.course.passed,false);
  delete current.course.needsBriefing;
  course.choiceOrder(current.course,false);
  submitFinal(current,3,now);
  assert.deepEqual(store.restore(current,null,now),current);
  assert.deepEqual(current.course.firstExam,[3]);
  assert.equal(current.learning.reviewPlan,undefined);
});

function finished(misses=[],assistance=false){
  const {store,points,submitFinal}=pilot;
  let s=store.restore(null,null,now);
  for(const {question:q} of points){
    s=store.answer(s,q.id,q.correctOptionId,now-1000,assistance?'hinted':'practice').state;
  }
  for(let i=1;i<=8;i++)assert.ok(submitFinal(s,misses.includes(i)?2:1,now));
  return store.restore(s,null,now);
}

test('assign actual weak skills at 1/3/7 days and keep the original dates after retake',()=>{
  const {learning,course,store,submitFinal,content}=pilot;
  const s=finished([2,3,5,6]);
  const saved=structuredClone(s.learning.reviewPlan);
  assert.equal(saved.items.length,5);
  assert.equal(saved.items.find(i=>i.questionId.endsWith('.tour')).unitId,'s01.ch02.lesson04');
  assert.equal(course.reviewSchedule(s.course,now).length,0);
  assert.ok(course.retryExam(s.course));
  for(let n=0;n<8;n++)submitFinal(s,1,now+60000);
  assert.deepEqual(s.learning.reviewPlan,saved);
  assert.deepEqual(s.course.firstExam,[1,2,2,1,2,2,1,1]);
  assert.equal(s.course.passed,false);
  const queue=at=>learning.derive(s.learning,at).reviewQueue;
  const names=at=>queue(at).map(q=>q.questionId.split('.').at(-1)).sort();
  assert.deepEqual(names(now+day-1),[]);
  assert.throws(()=>learning.answer(s.learning,'s01.ch02.review.route','opt3',now+day,'review'),/not due/);
  assert.throws(()=>learning.answer(s.learning,'s01.ch02.review.route','opt3',now,'practice'),/not practice/);
  for(const [days,expected] of [[1,['sharing','teacher']],[3,['medicine','tour']],[7,['route']]]){
    const at=now+days*day;
    const personal=t=>names(t).filter(name=>expected.includes(name));
    assert.deepEqual(personal(at-1),[]);
    assert.deepEqual(personal(at),expected);
    for(const {questionId} of queue(at).filter(i=>i.questionId.includes('.review.'))){
      const q=content.questions.find(x=>x.id===questionId);
      const result=learning.answer(s.learning,q.id,q.correctOptionId,at,'review');
      assert.ok(result.credited);
      s.learning=store.restore({...s,learning:result.state},null,at).learning;
    }
    assert.deepEqual(personal(at),[]);
  }
});

test('one transfer without mistakes, no mastery from a hint or immediate correction',()=>{
  const {learning,content}=pilot;
  const clean=finished();
  assert.equal(clean.learning.reviewPlan.items.length,1);
  assert.equal(learning.derive(clean.learning,now+day).reviewQueue.length,1);
  const s=finished([4],true);
  assert.deepEqual(s.learning.reviewPlan.items,[{unitId:'s01.ch02.lesson03',questionId:'s01.ch02.review.tour'}]);
  assert.equal(learning.derive(s.learning,now+day).reviewQueue.length,0);
  const tour=content.questions.find(q=>q.id.endsWith('.tour'));
  const r=learning.answer(s.learning,tour.id,tour.correctOptionId,now+3*day,'review');
  const summary=learning.derive(r.state,now+3*day);
  assert.equal(summary.units[2].distinctFirstCorrect,1);
  assert.equal(practicePlan(content,summary,s.course,now+3*day,pilot.course).skills[2].status,'studied');
  const q=pilot.points[0].question;
  const bad=learning.answer(learning.empty(),q.id,'opt1',now);
  const fix=learning.answer(bad.state,q.id,q.correctOptionId,now+1);
  assert.equal(learning.derive(fix.state,now+1).units[0].distinctFirstCorrect,0);
});

test('a wrong day-one review returns before the day-seven transfer without conferring mastery',()=>{
  const {learning,content}=pilot;
  const s=finished([2],true);
  const q=content.questions.find(q=>q.id.endsWith('.teacher'));
  const missed=learning.answer(s.learning,q.id,'opt2',now+day,'review');
  assert.equal(learning.derive(missed.state,now+2*day-1).reviewQueue.length,0);
  assert.equal(learning.derive(missed.state,now+2*day).reviewQueue[0].questionId,q.id);
  const repaired=learning.answer(missed.state,q.id,q.correctOptionId,now+2*day,'review');
  const r=learning.derive(repaired.state,now+2*day);
  assert.equal(r.units[0].distinctFirstCorrect,0);
  assert.equal(r.units[0].dueAt,now+7*day);
  assert.equal(learning.derive(repaired.state,now+7*day).reviewQueue[0].questionId,'s01.ch02.review.route');
});
