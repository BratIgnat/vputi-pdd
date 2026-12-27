import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createLearningEngine} from '../src/learning-engine.mjs';
import {restoreCourse,record,recordSceneReview} from '../src/chapter-course.mjs';
import {practicePlan} from '../src/practice-plan.mjs';

const c=JSON.parse(readFileSync(new URL('../content/chapter-01.json',import.meta.url)));
const engine=createLearningEngine(c),start=1700000000000,day=86400000;
function plan(s,t=start,course=restoreCourse()){
  return practicePlan(c,engine.derive(s,t),course,t);
}
function answer(s,n,ok=true,t=start,mode='practice'){
  const q=c.questions[n-1];
  const option=q.options.find(o=>(o.id===q.correctOptionId)===ok);
  return engine.answer(s,q.id,option.id,t,mode).state;
}

test('reading alone does not demonstrate a skill',()=>{
  const s=engine.read(engine.empty(),c.lessons[0].id,start);
  assert.equal(plan(s).action.kind,'lesson');
  assert.ok(plan(s).skills.every(u=>u.status==='new'));
});
test('a correction after feedback keeps the mistake without confirming the skill',()=>{
  const s=answer(engine.empty(),1,false);
  assert.equal(plan(s).action.kind,'error');
  const corrected=plan(answer(s,1));
  assert.equal(corrected.skills[0].status,'studied');
  assert.equal(corrected.errors[0].correct,true);
  assert.equal(corrected.skills[0].distinctFirstCorrect,0);
});
test('a due review takes priority, and a later error removes confirmation',()=>{
  const s=answer(answer(engine.empty(),1),2);
  assert.equal(plan(s).skills[0].status,'studied');
  const course=restoreCourse();
  record(course,'yard',0,false);
  assert.equal(plan(s,start,course).action.kind,'scene');
  assert.equal(plan(s,start+day,course).action.kind,'review');
  const reviewed=answer(s,3,true,start+day,'review');
  assert.equal(plan(reviewed,start+day).skills[0].status,'confirmed');
  const lapse=answer(reviewed,2,false,start+day+1);
  assert.equal(plan(lapse,start+day+1).skills[0].status,'repair');
});
test('mixed lesson questions follow the engine mapping',()=>{
  const result=plan(answer(engine.empty(),23,false));
  assert.equal(result.skills[4].status,'repair');
  assert.equal(result.action.error.unitId,c.lessons[4].id);
});

test('scene review resolves only the answered mistakes and preserves the story evidence',()=>{
  const learning=engine.empty();
  const course=restoreCourse();
  record(course,'yard',0,false);
  record(course,'yard',1,false);
  record(course,'belt',0,true);
  const original=structuredClone(course);
  const current=()=>plan(learning,start,restoreCourse(JSON.parse(JSON.stringify(course))));
  assert.equal(current().action.scene.i,0);
  assert.equal(recordSceneReview(course,'belt',0,false),false);
  assert.equal(recordSceneReview(course,'photo',0,true),false);
  assert.deepEqual(course,original);
  recordSceneReview(course,'yard',0,false);
  assert.equal(current().action.scene.i,0);
  recordSceneReview(course,'yard',0,true);
  assert.equal(current().action.scene.i,1);
  assert.deepEqual(current().sceneErrors.map(e=>e.correct),[true,false]);
  recordSceneReview(course,'yard',1,true);
  assert.equal(current().action.kind,'lesson');
  assert.ok(current().sceneErrors.every(e=>e.correct));
  assert.deepEqual(current().skills,plan(learning).skills);
  assert.deepEqual(course.answers,original.answers);
  record(course,'yard',1,false);
  assert.equal(current().action.scene.i,1);
});

test('old saves and invalid or stale review records cannot mask story errors',()=>{
  const answers={yard0:{first:false,last:false,count:2}};
  const original=restoreCourse({answers});
  for(const item of [{correct:true,storyCount:1},{correct:'true',storyCount:2}]){
    const restored=restoreCourse({answers,sceneReviews:{yard0:item,unknown:item}});
    assert.deepEqual(restored,original);
  }
  assert.equal(plan(engine.empty(),start,original).action.kind,'scene');
});
