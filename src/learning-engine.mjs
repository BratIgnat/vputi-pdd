import {chapters} from '../content/chapters.mjs';
// Only these editorial changes retain the same question, option IDs and correct choice.
// A future change to either the lesson or the question invalidates the pair.
// In each chain the last tag must match the shipped item before older tags qualify.
const equivalentEditions={
  q01:["413-f779ef33","534-2024d4c5"],
  q02:["489-a01c5750","575-a180aa5a"],
  q03:["522-f204b76d","560-de401099"],
  q04:["549-af882741","701-ee41ae90"],
  q05:["557-8a3cc400","763-175f9646"],
  q06:["612-9528cab","760-63a8414e"],
  q07:["536-6d766125","698-731c78b7"],
  q08:["626-4ed0717f","714-b2f4d8c2"],
  q09:["576-1f6e8d21","741-2e68b1f8"],
  q10:["667-61e8b801","769-856d907e","798-56770c14"],
  q11:["634-24f84eda","786-d5a1fe9d"],
  q12:["639-25256645","792-e09773d7"],
  q13:["563-e1c3b498","716-944d8c3f"],
  q14:["652-966778fa","702-d2903cf8"],
  q15:["572-ff59ac6c","796-ea00b423","853-17d0940b"],
  q16:["475-90350ed0","673-668c4a46"],
  q17:["567-d4eedd70","678-3f0e76d6"],
  q18:["507-9867d95f","725-147f8bd6"],
  q19:["613-3bc0132f","731-8cd9b3bf"],
  q20:["670-9fc1c5d7","861-717783d7"],
  q21:["584-58be20ad","790-16e0524b"],
  q22:["457-5e646a1a","586-e7b08b29"],
  q23:["562-6a082e8f","748-dbd0b852"],
  q24:["666-890b7ce1","828-ce74ec7e"]
};
function revisionTag(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return text.length+"-"+(h>>>0).toString(16);
}
function matchesEdition(meta,revision){
  return meta.revision===revision||(meta.older.length>0&&typeof revision==="string"&&meta.older.includes(revisionTag(revision)));
}
export function createLearningEngine(c,policy=chapters[c.chapter?.id]?.learning??{}){
  const DAY=86400000,MIN=60000,intervals=[1,3,7,14,30];
  const assert=(x,m)=>{if(!x)throw Error(m)};
  const units=c.lessons.filter(l=>!policy.summaryLessons?.includes(l.id)).map(l=>({id:l.id,title:l.title}));
  const qmap=new Map(c.questions.map(q=>[q.id,q]));
  const unitMap=new Map(units.map(u=>[u.id,u]));
  const transfer=new Set(policy.transfer);
  const personal=c.questions.filter(q=>q.reviewDays);
  const targets=q=>[q.lessonId,q.alsoFor].filter(Boolean);
  for(const q of personal)assert(Number.isInteger(q.reviewDays)&&q.reviewDays>0&&targets(q).every(id=>unitMap.has(id)),'Invalid personal review');
  const map=new Map(c.questions.map(q=>{
    const unitId=policy.questionUnits?.[q.id]??q.lessonId;
    assert(unitMap.has(unitId),"Unmapped question "+q.id);
    const revision=JSON.stringify([q.question,q.options,q.correctOptionId,q.feedback,unitId,c.lessons.find(l=>l.id===unitId)?.explanation]);
    const chain=policy.legacyEditions?equivalentEditions[q.id.split(".").at(-1)]:null;
    const older=chain?.at(-1)===revisionTag(revision)?chain.slice(0,-1):[];
    return [q.id,{unitId,kind:transfer.has(q.id)?"transfer-candidate":"practice",revision,older}];
  }));
  const time=t=>Number.isSafeInteger(t)&&t>0;
  const empty=()=>({version:1,events:[],legacyRead:[],legacyAnswers:{}});
  function clean(s){
    if(!s||s.version!==1)return empty();
    const events=[];let last=0;
    for(const ev of Array.isArray(s.events)?s.events:[]){
      if(!ev||!time(ev.at)||ev.at<last)continue;
      if(ev.type==="read"&&unitMap.has(ev.unitId)){
        if(ev.revision!==lessonRevision(ev.unitId))continue;
        events.push({type:"read",unitId:ev.unitId,at:ev.at,revision:ev.revision});
      }else if(ev.type==="answer"&&qmap.has(ev.questionId)&&matchesEdition(map.get(ev.questionId),ev.revision)&&qmap.get(ev.questionId).options.some(o=>o.id===ev.optionId)&&["practice","review","hinted"].includes(ev.mode)){
        events.push({type:"answer",questionId:ev.questionId,optionId:ev.optionId,mode:ev.mode,at:ev.at,revision:map.get(ev.questionId).revision});
      }else continue;
      last=ev.at;
    }
    const plan=s.reviewPlan;
    let reviewPlan;
    if(personal.length&&time(plan?.at)&&Array.isArray(plan.items)&&Array.isArray(plan.skills)){
      const items=plan.items.filter(item=>{
        const q=qmap.get(item?.questionId);
        return q?.reviewDays&&targets(q).includes(item.unitId);
      }).map(({questionId,unitId})=>({questionId,unitId}));
      reviewPlan={at:plan.at,items,skills:plan.skills.filter(id=>unitMap.has(id))};
    }
    return {version:1,events,...(reviewPlan?{reviewPlan}:{}),legacyRead:[...new Set((Array.isArray(s.legacyRead)?s.legacyRead:[]).filter(id=>unitMap.has(id)))],legacyAnswers:Object.fromEntries(Object.entries(s.legacyAnswers&&typeof s.legacyAnswers==="object"?s.legacyAnswers:{}).filter(([id,opt])=>qmap.get(id)?.options.some(o=>o.id===opt)))};
  }
  function lessonRevision(id){const l=c.lessons.find(x=>x.id===id);return JSON.stringify([l.title,l.objective,l.explanation,l.clauses])}
  function migrate(contentState){return clean({...empty(),legacyRead:contentState?.lessonIds,legacyAnswers:contentState?.answers})}
  // Only the first completed final sets the initial schedule. Retakes do not move it.
  function assignReviews(input,at,missed=[]){
    if(!personal.length||input.reviewPlan)return input;
    const s=clean(input),report=derive(s,at);
    const weak=new Set([...missed,...report.outcomes.filter(o=>!o.correct).map(o=>o.unitId)]);
    const rank=id=>report.units.find(u=>u.id===id).distinctFirstCorrect;
    const items=[];
    for(const q of personal){
      const unitId=targets(q).filter(id=>weak.has(id)).sort((a,b)=>rank(a)-rank(b))[0];
      if(unitId)items.push({questionId:q.id,unitId});
    }
    if(!weak.size){
      const [pick]=personal.flatMap(q=>targets(q).map(unitId=>({unitId,questionId:q.id})))
        .sort((a,b)=>rank(a.unitId)-rank(b.unitId));
      items.push(pick);
    }
    return {...s,reviewPlan:{at,items,skills:[...weak]}};
  }
  function derive(input,now){
    const s=clean(input),stats=new Map(units.map(u=>[u.id,{...u,read:s.legacyRead.includes(u.id),attempts:0,wrong:0,independentCorrect:new Set(),transferCorrect:false,step:0,dueAt:null,lastExposure:0,lastAttempt:0,seen:new Map(),lastResult:null}]));
    const plan=s.reviewPlan;
    const assigned=new Map(plan?.items.map(i=>[i.questionId,i.unitId]));
    const outcomes=[];
    for(const ev of s.events){
      if(ev.at>now)continue;
      if(ev.type==="read"){const u=stats.get(ev.unitId);u.read=true;u.lastExposure=ev.at;if(u.dueAt===null)u.dueAt=ev.at+DAY;continue}
      const q=qmap.get(ev.questionId),meta=map.get(q.id),u=stats.get(assigned.get(q.id)??meta.unitId),last=u.seen.get(q.id);
      if(!last&&assigned.has(q.id))u.dueAt=plan.at+q.reviewDays*DAY;
      const correct=ev.optionId===q.correctOptionId;
      const fresh=ev.mode!=="hinted"&&!last&&!Object.hasOwn(s.legacyAnswers,q.id);
      const independent=fresh||(!last?false:ev.at-last.at>=DAY);
      const reviewEligible=ev.mode==="review"&&u.dueAt!==null&&ev.at>=u.dueAt&&independent&&ev.at-u.lastExposure>=10*MIN&&ev.at-u.lastAttempt>=10*MIN;
      if(fresh&&correct){u.independentCorrect.add(q.id);if(meta.kind==="transfer-candidate")u.transferCorrect=true}
      u.attempts++;if(!correct)u.wrong++;
      if(!correct){
        // Errors require repair; never award credit for an immediate correction.
        u.step=0;u.dueAt=ev.at+DAY;
        u.independentCorrect.delete(q.id);
        if(meta.kind==="transfer-candidate")u.transferCorrect=[...u.independentCorrect].some(id=>map.get(id).kind==="transfer-candidate");
      }else if(reviewEligible){
        u.step=Math.min(intervals.length,u.step+1);
        u.dueAt=ev.at+intervals[Math.min(u.step,intervals.length-1)]*DAY;
      }else if(u.dueAt===null)u.dueAt=ev.at+DAY;
      u.seen.set(q.id,{at:ev.at,correct});u.lastAttempt=ev.at;u.lastResult=correct;
      // Feedback is displayed after every answer by the UI.
      u.lastExposure=ev.at;
      outcomes.push({questionId:q.id,unitId:meta.unitId,mode:ev.mode,at:ev.at,correct,fresh,reviewEligible,credited:correct&&reviewEligible});
    }
    const result=[...stats.values()].map(u=>{
      const demonstrated=u.independentCorrect.size>=2;
      const stage=demonstrated&&u.transferCorrect&&u.step>=2?"retained":demonstrated&&u.transferCorrect?"applied":demonstrated?"understood":u.read||u.attempts?"introduced":"unseen";
      // Reserve new contexts for their own dates, then continue ordinary spaced review.
      const pending=personal.filter(q=>assigned.get(q.id)===u.id&&!u.seen.has(q.id))
        .sort((a,b)=>a.reviewDays-b.reviewDays)[0];
      // A missed personal case must be repairable even when a later case uses the same skill.
      const retry=personal.find(q=>assigned.get(q.id)===u.id&&u.seen.get(q.id)?.correct===false);
      if(retry)u.dueAt=u.seen.get(retry.id).at+DAY;
      else if(pending)u.dueAt=plan.at+pending.reviewDays*DAY;
      else if(plan&&!plan.skills.includes(u.id)&&u.lastAttempt<=plan.at)u.dueAt=null;
      else if(plan&&plan.skills.includes(u.id)&&u.lastAttempt<=plan.at)u.dueAt=plan.at+DAY;
      const overdue=u.dueAt!==null&&u.dueAt<=now;
      const candidates=c.questions.filter(q=>!q.reviewDays&&map.get(q.id).unitId===u.id&&(u.seen.has(q.id)||!Object.hasOwn(s.legacyAnswers,q.id)))
        .sort((a,b)=>Number(u.seen.has(a.id))-Number(u.seen.has(b.id))||(u.seen.get(a.id)?.at||0)-(u.seen.get(b.id)?.at||0));
      // The first unseen item, otherwise the least recently attempted one, becomes eligible first.
      const candidate=retry??pending??candidates[0],last=u.seen.get(candidate?.id)
      const availableAt=u.dueAt===null||!candidate?null:Math.max(u.dueAt,u.lastExposure+10*MIN,u.lastAttempt+10*MIN,last?last.at+DAY:0)
      const reviewQuestion=availableAt!==null&&now>=availableAt?candidate.id:null
      return {id:u.id,title:u.title,stage,read:u.read,attempts:u.attempts,wrong:u.wrong,distinctFirstCorrect:u.independentCorrect.size,transferCandidate:u.transferCorrect,reviewStep:u.step,dueAt:u.dueAt,availableAt,overdue,reviewQuestion,needsTransfer:!c.questions.some(q=>map.get(q.id).unitId===u.id&&map.get(q.id).kind==="transfer-candidate")};
    });
    return {units:result,outcomes,reviewQueue:result.filter(u=>u.overdue&&u.reviewQuestion).sort((a,b)=>a.dueAt-b.dueAt).map(u=>({unitId:u.id,questionId:u.reviewQuestion,dueAt:u.dueAt})),attempts:outcomes.length};
  }
  function append(input,event){
    const s=clean(input);
    assert(time(event.at)&&event.at>=(s.events.at(-1)?.at||0),"Clock moved backwards or invalid");
    return {...s,events:[...s.events,event]};
  }
  function read(s,id,at){
    assert(unitMap.has(id),"Unknown unit");
    return append(s,{type:"read",unitId:id,at,revision:lessonRevision(id)});
  }
  function answer(s,id,opt,at,mode="practice"){
    const q=qmap.get(id);assert(q?.options.some(o=>o.id===opt)&&["practice","review","hinted"].includes(mode),"Invalid answer");
    if(q.reviewDays)assert(mode==='review','Personal review is not practice');
    if(mode==="review")assert(derive(s,at).reviewQueue.some(x=>x.questionId===id),"Review not due or question unavailable");
    const state=append(s,{type:"answer",questionId:id,optionId:opt,mode,at,revision:map.get(id).revision});
    const result=derive(state,at).outcomes.at(-1);
    return {state,...result,feedback:q.feedback};
  }
  return {empty,clean,migrate,derive,read,answer,assignReviews,hasUnit:id=>unitMap.has(id),intervals:[...intervals]};
}
