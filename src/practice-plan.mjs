// A read-only view over the current learning report. No additional scores or storage.
import {reviewSchedule,scenes} from './chapter-course.mjs';
import {mainChapterId} from '../content/chapters.mjs';

export function practicePlan(content,report,course,at,rules){
  if(!rules && content.chapter.id===mainChapterId) rules={reviewSchedule,scenes};
  if(!rules || rules.chapterId && rules.chapterId!==content.chapter.id ||
     course.chapterId && course.chapterId!==content.chapter.id) throw Error('Wrong practice course');
  const latest=new Map(), missed=new Set();
  for(const answer of report.outcomes){
    latest.set(answer.questionId,answer);
    if(!answer.correct)missed.add(answer.questionId);
  }
  const errors=content.questions.filter(q=>missed.has(q.id)).map(q=>({
    question:q, ...latest.get(q.id)
  })).sort((a,b)=>Number(a.correct)-Number(b.correct)||b.at-a.at);
  const sceneErrors=[];
  for(const [id,,title,,,,count] of rules.scenes){
    for(let i=0;i<count;i++){
      const answer=course.answers[id+i];
      if(answer&&(!answer.first||!answer.last)){
        const correct=answer.last||course.sceneReviews?.[id+i]?.correct===true;
        sceneErrors.push({id,title,i,correct});
      }
    }
  }
  const skills=report.units.map(unit=>{
    const repair=errors.some(e=>e.unitId===unit.id&&!e.correct);
    const confirmed=unit.reviewStep>0&&unit.distinctFirstCorrect>=2;
    const status=repair?'repair':confirmed?'confirmed':unit.attempts?'studied':'new';
    return {...unit,status};
  });
  const first=report.reviewQueue[0];
  const error=errors.find(e=>!e.correct);
  const scene=sceneErrors.find(e=>!e.correct);
  const chapter=rules.reviewSchedule(course,at).find(pair=>pair.status==='ready');
  const next=skills.find(u=>u.status==='new');
  let action;
  if(first)action={kind:'review',unit:skills.find(u=>u.id===first.unitId)};
  else if(chapter)action={kind:'spaced'};
  else if(error)action={kind:'error',error};
  else if(scene)action={kind:'scene',scene};
  else if(next)action={kind:'lesson',unit:next};
  else action={kind:'attention'};
  return {skills,errors,sceneErrors,action};
}
