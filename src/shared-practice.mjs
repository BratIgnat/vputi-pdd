import {contrasts} from './practice-contrasts.mjs';
import {crossingDriver,pilotSkills,sharedSkills} from './shared-skills.mjs';
import {chapters,loadChapter,mainChapterId} from './chapter-registry.mjs?v=book-16-1';
import {practicePlan} from './practice-plan.mjs?v=scene-review1';

const day=86400000;
export const reviewBanks=Object.freeze({
  'P0-01':'practice-b-p0',
  'P0-02':'practice-b-p0-02',
  'P0-03':'practice-b-p0-03'
});
export const testPrefix=id=>chapters[id].testProfile??'vp_reader_test_1:';
export const profileKey=(id,test)=>test?testPrefix(id)+id:chapters[id].storageKey??'vp_app_30:'+id;
const testPracticeKey='vp_reader_test_shared';

export function resetReaderTest(storage){
  const changes=[];
  for(const chapterId of Object.keys(chapters)){
    const key=profileKey(chapterId,true);
    const before=storage.getItem(key);
    if(before===null)continue;
    let saved;
    try{saved=JSON.parse(before)}catch{saved=null}
    // The chapter store fills in fresh story, learning and course defaults on load.
    const after=saved?.version===1&&(!saved.chapterId||saved.chapterId===chapterId)
      ?JSON.stringify({version:1,chapterId,preferences:saved.preferences,
        roadSound:saved.roadSound,roadMotion:saved.roadMotion}):null;
    changes.push({key,before,after});
  }
  const practice=storage.getItem(testPracticeKey);
  if(practice!==null)changes.push({key:testPracticeKey,before:practice,after:null});
  let written=0;
  try{
    for(const {key,after} of changes){
      if(after===null)storage.removeItem(key);
      else storage.setItem(key,after);
      written++;
    }
  }catch(error){
    for(const {key,before} of changes.slice(0,written).reverse())storage.setItem(key,before);
    throw error;
  }
}

// Only standalone questions linked in the audit. Never borrow an unseen final or a scheduled case.
const related=[
  ['B001','01.q01','01.q02','01.q22'],['B006','01.q07','01.q08','01.q09']
].map(([id,...cases])=>({id,cases:cases.map(x=>'s01.ch'+x)}));
const topics=[...pilotSkills,...related];
const sceneTopics={
  yard:['q01','q22'],photo:['q04'],belt:['q19','q21'],walk:['q04','q13'],
  car:['q10','q23'],metro:['08.q02'],blind:['08.q02','08.q01'],cafe:['q14','q13'],owner:['q24'],bike:['q22','q13']
};
const bySkill=id=>topics.find(s=>s.cases.includes(id)||s.reviews?.includes(id)||s.queueOnly?.includes(id));
const skill=id=>bySkill(id)?.id??id;
const order=['review','mistake','retry','practice'];

export function collect(chapter,state,at){
  const {content,course,learning,points}=chapter, id=content.chapter.id;
  const {events,reviewPlan}=state.learning;
  const report=learning.derive(state.learning,at);
  const own=learning.derive({...state.learning,events:events.filter(e=>e.mode!=='hinted')},at);
  const plan=practicePlan(content,own,state.course,at,course);
  const undated=new Set(Object.keys(state.story.answers));
  for(const point of points){
    if(point.question&&state.course.answers[point.id+'0'])undated.add(point.question.id);
  }
  // Current scene and story summaries mirror the dated log. Only unmatched
  // summaries are evidence of earlier exposure.
  for(const event of events)undated.delete(event.questionId);
  for(const id of Object.keys(state.learning.legacyAnswers))undated.add(id);
  const seen=new Set([...undated,...events.map(e=>e.questionId)]);
  const errors=new Map(), due=[], items=[];
  const driver=id===mainChapterId?state.metro?.driver:null;
  const blocked=driver?.at>at||events.some(e=>e.at>at)||reviewPlan?.at>at||state.course.start>at;
  const variations=new Map(points.filter(p=>p.followUp).map(p=>[p.followUp.id,p.question]));
  for(const q of content.questions){
    const parent=variations.get(q.id);
    // Changed cases sometimes say “now” or “the same street”. Keep their original premise.
    items.push({q,parent,chapter:id,unit:parent?.id??q.id,
      hint:content.lessons.find(l=>l.id===q.lessonId)?.explanation});
  }
  // Only the learning log dates individual attempts. Legacy scene and exam
  // summaries can identify an error, but cannot establish a later attempt.
  for(const e of plan.errors)if(!e.correct)errors.set(e.question.id,e.at);
  function markUndated(id){
    if(!errors.has(id))errors.set(id,null);
  }
  for(const e of plan.sceneErrors){
    const point=points.find(p=>p.id===e.id);
    const topic=id===mainChapterId&&sceneTopics[e.id]?.[e.i];
    const target=point?.question?.id??(topic&&(topic.includes('.')?'s01.ch'+topic:id+'.'+topic));
    if(!target)continue;
    if(e.correct)errors.delete(target);
    else markUndated(target);
    if(point?.question)seen.add(target);
  }
  const s=state.course;
  s.exam.forEach((value,i)=>{
    if(value===1)return;
    const scene=course.quiz[i][6];
    const target=points.find(p=>p.id===scene)?.question?.id;
    if(target)markUndated(target);
    else if(id===mainChapterId){
      const q=['q20','q06','q07','q10','q13',null][i];
      markUndated(q?id+'.'+q:'s01.ch08.q01');
    }
  });
  for(const u of report.units)if(u.reviewQuestion)
    due.push({id:u.reviewQuestion,at:u.availableAt});
  if(id===mainChapterId){
    const pair=course.reviewSchedule(s,at).find(x=>x.status==='ready');
    for(let i=0;i<course.quiz.length-course.size;i++){
      const [question,a,b,c,feedback]=course.quiz[course.size+i];
      const q={id:id+'.later['+i+']',question,feedback,correctOptionId:'a',
        options:[{id:'b',text:b},{id:'a',text:a},{id:'c',text:c}]};
      q.options.push(...q.options.splice(0,i%3));
      items.push({q,unit:q.id,chapter:id,hint:feedback,scheduled:true});
      if(pair&&i>=s.later.length&&i<s.later.length+2-pair.done)due.push({id:q.id,at:pair.at});
    }
  }
  const attempts=report.outcomes.map(outcome=>({
    id:outcome.questionId,at:outcome.at,correct:outcome.correct,
    hinted:outcome.mode==='hinted',fresh:outcome.fresh,review:outcome.reviewEligible
  }));
  // metro1 is the driver's choice. The scene summary has the attempt count,
  // while metro.driver dates the last decision. A replay cannot be a first.
  if(id===mainChapterId){
    const summary=state.course.answers.metro1;
    if(summary||driver)undated.add(crossingDriver);
    if(driver?.at>0&&summary&&summary.first===driver.first&&summary.last===driver.last){
      const first=summary.count===1&&driver.first===driver.last;
      if(first)undated.delete(crossingDriver);
      attempts.push({id:crossingDriver,at:driver.at,correct:driver.last,fresh:first,hinted:false});
    }
    if(summary?.last===false&&!state.course.sceneReviews?.metro1?.correct){
      errors.set(crossingDriver,driver?.at??null);
    }
  }
  return {items,errors,seen,due,blocked,attempts,undated};
}

function resolvedError(history,id,failedAt){
  return history.some(e=>e.origin===id&&e.correct&&!e.hinted&&!e.guided&&
    (failedAt===null||e.at>=failedAt));
}

export function selectSession(sources,history,at,skills=[]){
  const all=sources.flatMap(x=>x.items);
  const index=new Map(all.map(x=>[x.q.id,x]));
  const seen=new Set([...sources.flatMap(x=>[...x.seen]),...history.map(e=>e.id)]);
  const candidates=[],last=new Map(history.map(e=>[e.id,e]));
  function offer(item,kind,origin,deadline=0,failedAt=null){
    if(!item||item.coachingOnly||!Number.isFinite(deadline)||deadline>at)return;
    const previous=last.get(item.q.id);
    if(previous&&(previous.at+day>at||previous.correct&&!previous.hinted&&
      !(kind==='review'&&deadline>previous.at)&&
      !(failedAt!==null&&failedAt>previous.at)))return;
    if(!item.author&&kind!=='review'&&(item.q.reviewDays||item.scheduled))return;
    candidates.push({id:item.q.id,chapter:item.chapter,skill:skill(item.unit),kind,origin,deadline});
  }
  for(const src of sources){
    if(src.blocked)continue;
    for(const d of src.due)offer(index.get(d.id),'review',d.id,d.at);
    for(const [id,failedAt] of src.errors){
      if(resolvedError(history,id,failedAt))continue;
      const base=index.get(id);
      const topic=bySkill(id);
      const options=topic?[...topic.cases,...(topic.queueOnly??[])]:[base?.q.followUpId,id];
      const fresh=options.map(x=>index.get(x)).find(x=>x&&!seen.has(x.q.id)&&!x.q.reviewDays);
      if(fresh)offer(fresh,'mistake',id);
      else if(base&&(!topic||failedAt===null||failedAt+day<=at))offer(base,'retry',id,0,failedAt);
      else if(id===crossingDriver)offer(index.get('s01.ch08.q01'),'retry',id,0,failedAt);
    }
  }
  for(const e of last.values())if(!e.guided&&(!e.correct||e.hinted))offer(index.get(e.id),'retry',e.origin,e.at+day);
  for(const item of all)if(!item.onlyForErrors&&!item.parent&&!seen.has(item.q.id))offer(item,'practice',item.q.id);
  const transfers=new Set(skills.map(s=>s.next));
  candidates.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind)||
    a.deadline-b.deadline||Number(transfers.has(b.id))-Number(transfers.has(a.id)));
  const selected=[];
  for(const filler of [false,true])for(const distinct of [true,false]){
    for(const c of candidates){
      if(selected.length===3)break;
      if((c.kind==="practice")!==filler)continue;
      if(distinct&&selected.some(s=>s.chapter===c.chapter))continue;
      if(!selected.some(s=>s.skill===c.skill||s.id===c.id))selected.push(c);
    }
  }
  return selected;
}

export async function prepare(storage,{test,review,localReview,localScenes=[]},at,loader=loadChapter){
  const bank=Object.hasOwn(reviewBanks,review)?reviewBanks[review]:null;
  const key=bank?'vp_review_'+bank:review?'vp_p0_review_sessions':test?testPracticeKey:'vp_shared_practice_1';
  let raw=storage.getItem(key);
  let book=raw===null?{sessions:[]}:JSON.parse(raw);
  const history=book.sessions.flatMap(s=>s.answers);
  const previous=book.sessions.at(-1);
  const pending=previous&&!previous.finished;
  const sources=[];
  const reviewContrasts=new Map();
  if(review){
    if(!test||!['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname))throw Error('Local review only');
    for(const dir of bank?[bank]:['practice-b-p0','practice-b-p0-02']){
      const response=await fetch(new URL('../docs/'+dir+'/bank.json',import.meta.url));
      if(!response.ok)throw Error('REVIEW');
      const bank=await response.json();
      const items=bank.questions.map(q=>({
        q,author:true,unit:q.lessonId,chapter:bank.id,hint:bank.lessons.find(l=>l.id===q.lessonId).explanation
      }));
      for(const q of bank.contrasts??[]){
        const parent=items.find(item=>item.q.id===q.after);
        if(!parent||q.mode!=='hinted')throw Error('Invalid REVIEW contrast');
        reviewContrasts.set(q.after,q.id);
        items.push({...parent,q,parent:parent.q,coachingOnly:true});
      }
      sources.push({errors:[],due:[],seen:[],items});
    }
  }else{
    const ids=Object.keys(chapters).filter(id=>storage.getItem(profileKey(id,test))!==null);
    sources.push(...await Promise.all(ids.map(async id=>{
      const chapter=await loader(id);
      return collect(chapter,chapter.store.load(storage,at,test?testPrefix(id):''),at);
    })));
    // Load only the matching case, without creating an unopened chapter profile.
    const linked=new Set();
    for(const src of sources){
      for(const id of src.errors.keys()){
        const topic=bySkill(id);
        if(!topic||!pilotSkills.includes(topic))continue;
        for(const candidate of topic.cases){
          if(candidate!==crossingDriver&&!ids.includes(candidate.slice(0,8)))linked.add(candidate);
        }
      }
    }
    for(const a of history)if(!ids.includes(a.id.slice(0,8))&&bySkill(a.id))linked.add(a.id);
    // A saved session remains authoritative even if the chapter error is fixed.
    if(pending)for(const task of previous.tasks){
      if(!ids.includes(task.id.slice(0,8)))linked.add(task.id);
    }

    // The first chapter can refer to the crossing before chapter 8 is opened.
    const crossing='s01.ch08.q01';
    const needsCrossing=linked.has(crossing)||sources.some(s=>s.errors.has(crossingDriver)||
      s.attempts.some(a=>a.id===crossingDriver&&a.fresh&&a.correct));
    if(!ids.includes('s01.ch08')){
      if(needsCrossing)linked.add(crossing);
      for(const src of sources)for(const id of src.errors.keys()){
        if(id.startsWith('s01.ch08.'))linked.add(id);
      }
    }
    const coachingOnly=new Set();
    for(const [id,contrast] of Object.entries(contrasts)){
      if(linked.has(id)||linked.has(contrast.next)){
        linked.add(id);
        linked.add(contrast.next);
        coachingOnly.add(contrast.next);
      }
    }
    for(const id of new Set([...linked].map(q=>q.slice(0,8)))){
      if(ids.includes(id))continue;
      const chapter=await loader(id);
      const data=collect(chapter,chapter.store.restore(null,null,at),at);
      data.items=data.items.filter(x=>linked.has(x.q.id));
      for(const item of data.items){
        item.coachingOnly=coachingOnly.has(item.q.id);
        item.onlyForErrors=!(needsCrossing&&item.q.id===crossing);
      }
      sources.push(data);
    }
  }
  const index=new Map(sources.flatMap(s=>s.items.map(item=>[item.q.id,item])));
  const seenInChapters=new Set(sources.flatMap(s=>[...s.seen]));
  function coaching(){
    const session=book.sessions.at(-1);
    const answer=session?.answers[session.position];
    if(!answer||answer.guided)return null;
    const contrast=review
      ?{next:reviewContrasts.get(answer.id),change:'Одно условие изменилось'}
      :contrasts[answer.id];
    if(!contrast?.next)return null;
    const reason=review?null:contrast.reasons[answer.option];
    if(!review&&(answer.correct||answer.hinted||!reason))return null;
    const next=index.get(contrast.next);
    const used=book.sessions.some(s=>s.answers.some(a=>a.id===contrast.next)||
      s.tasks.some(t=>t.id===contrast.next));
    const prior=book.sessions.slice(0,-1).some(s=>s.answers.some(a=>a.id===answer.id));
    const first=!prior&&session.answers.find(a=>a.id===answer.id)===answer;
    const available=first&&!used&&!seenInChapters.has(contrast.next)&&next?.parent?.id===answer.id;
    return {reason,change:contrast.change,next:available?contrast.next:null};
  }
  const blocked=sources.some(s=>s.blocked)||book.lastAt>at;
  const skills=review||blocked?[]:sharedSkills(sources,book.sessions,at);
  // The current chapter has its own entry to this due item. Keep pending
  // sessions intact and offer other items in a new shared session.
  const available=localReview||localScenes.length?sources.map(s=>({...s,
    due:s.due.filter(d=>d.id!==localReview),
    items:s.items.filter(item=>!localScenes.includes(item.q.id))
  })):sources;
  const tasks=pending?previous.tasks:selectSession(available,history,at,skills);
  if(tasks.some(x=>!index.has(x.id)))throw Error('Unknown task');
  function change(time,fn){
    if(!Number.isFinite(time)||blocked||time<at||time<book.lastAt)throw Error('clock');
    if(storage.getItem(key)!==raw)throw Error('stale');
    const next=structuredClone(book);
    next.lastAt=time;
    fn(next);
    const value=JSON.stringify(next);
    storage.setItem(key,value);
    book=next;raw=value;
  }
  function update(time,fn){
    change(time,next=>{
      const s=next.sessions.at(-1),task=s.tasks[s.position];
      if(s.finished||task.deadline>time)throw Error('clock');
      fn(s,task);
    });
  }
  return {blocked,tasks,pending,previous,index,skills,
    resolved:(id,failedAt)=>resolvedError(history,id,failedAt),
    get session(){return book.sessions.at(-1)},
    get coaching(){return coaching()},
    start(time){
      if(!pending&&tasks.length&&book.sessions.at(-1)===previous)change(time,b=>b.sessions.push({tasks,answers:[],position:0,hint:false}));
    },
    hint(time){update(time,s=>{if(!s.answers[s.position])s.hint=true})},
    answer(option,time){
      update(time,(s,t)=>{
        const q=index.get(t.id).q;
        if(s.answers[s.position]||!q.options.some(o=>o.id===option))throw Error('invalid');
        const answer={id:t.id,origin:t.origin,option,correct:option===q.correctOptionId,hinted:s.hint,at:time};
        if(t.kind==='contrast')answer.guided=true;
        if(review&&q.sourceQuestionId)answer.sourceQuestionId=q.sourceQuestionId;
        s.answers.push(answer);
      });
    },
    advance(time,withContrast=false){update(time,(s,task)=>{
      if(!s.answers[s.position])throw Error('missing');
      if(withContrast){
        const next=coaching()?.next;
        if(!next)throw Error('Unavailable contrast');
        s.tasks.splice(s.position+1,0,{...task,id:next,origin:task.id,kind:'contrast',deadline:0});
      }
      s.hint=false;
      if(++s.position===s.tasks.length)s.finished=true;
    })}
  };
}
