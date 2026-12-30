import {createCourse} from './chapter-course.mjs';
import {questions} from '../docs/assessment-review/bank.mjs';

export const assessmentKey='vp_assessment_review_v1';
export const assessmentCourse=createCourse({
  chapterId:'review.final.v1',
  scenes:questions.map(q=>[q.id,null,q.skill,null,null,null,1]),
  exam:questions.map(q=>[q.question,...q.options,q.explanation,'ПДД '+q.rule+' · '+q.skill,q.id]),
  later:[],reviewDays:[],required:[],minimum:null
});

// The regular course owns question order, submissions and first attempts.
// A separate local record keeps this block out of chapter and practice profiles.
export function openAssessment(storage){
  let raw=storage.getItem(assessmentKey);
  const state=assessmentCourse.restoreCourse(raw===null?null:JSON.parse(raw));
  return {state,save(){
    if(storage.getItem(assessmentKey)!==raw)throw Error('stale');
    const next=JSON.stringify(state);
    storage.setItem(assessmentKey,next);
    raw=next;
  }};
}
