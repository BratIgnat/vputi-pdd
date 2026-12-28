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
