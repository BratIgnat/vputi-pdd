import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reviewSchedule,restoreCourse,record,submit,due} from '../src/chapter-course.mjs'
import {createLearningEngine} from '../src/learning-engine.mjs'

const start=1700000000000, day=86400000
const content=JSON.parse(readFileSync(new URL('../content/chapter-01.json',import.meta.url)))
const engine=createLearningEngine(content)

test('chapter schedule uses the original finish time and does not unlock early',()=>{
 assert.deepEqual(reviewSchedule(restoreCourse(),start),[])
 const s=restoreCourse({start})
 for(const days of [1,3,7]){
  const at=start+days*day
  assert.equal(due(s),at)
  assert.equal(reviewSchedule(s,at-1).find(x=>x.days===days).status,'scheduled')
  assert.equal(submit(s,1,true,at-1),false)
  assert.equal(reviewSchedule(s,at).find(x=>x.days===days).status,'ready')
  assert.ok(submit(s,2,true,at)&&submit(s,1,true,at))
 }
 assert.equal(due(s),null)
 assert.deepEqual(reviewSchedule(s,start+8*day).map(x=>x.status),['done','done','done'])
})
test('overdue pairs line up behind the open one and keep the first attempt after restoration',()=>{
 const at=start+8*day, s=restoreCourse({start})
 record(s,'photo',0,false)
 assert.ok(submit(s,2,true,at))
 const saved=restoreCourse(JSON.parse(JSON.stringify(s)))
 record(saved,'photo',0,true)
 const rows=reviewSchedule(saved,at)
 assert.deepEqual(rows.map(x=>[x.done,x.status]),[[1,'ready'],[0,'queued'],[0,'queued']])
 assert.ok(submit(saved,1,true,at))
 assert.deepEqual(reviewSchedule(saved,at).map(x=>x.status),['done','ready','queued'])
 assert.deepEqual(saved.firstLater,[2,1])
 assert.deepEqual(saved.answers.photo0,{first:false,last:true,count:2})
})
test('topic dates include the ten-minute gap after rereading, with no phantom dates',()=>{
 const unit=content.lessons[0].id, e=engine
 assert.ok(e.derive(e.empty(),start).units.every(u=>u.availableAt===null))
 let s=e.read(e.empty(),unit,start)
 assert.equal(e.derive(s,start).units[0].availableAt,start+day)
 s=e.read(s,unit,start+day)
 const at=start+day+600000
 const report=e.derive(s,at-1)
 assert.equal(report.units[0].availableAt,at)
 assert.equal(report.reviewQueue.length,0)
 assert.equal(e.derive(s,at).reviewQueue[0].unitId,unit)
})
test('when all questions have been seen the oldest one becomes available first',()=>{
 let s=engine.read(engine.empty(),content.lessons[0].id,start)
 // The integrated trip also checks this unit in q22.
 const qs=content.questions.filter(q=>q.lessonId===content.lessons[0].id||q.id.endsWith('.q22'))
 assert.ok(qs.length>1)
 for(const [i,q] of qs.entries())s=engine.answer(s,q.id,q.correctOptionId,start+1000+i,'practice').state
 const at=start+day+1000
 assert.equal(engine.derive(s,at-1).units[0].availableAt,at)
 assert.deepEqual(engine.derive(s,at-1).reviewQueue,[])
 assert.equal(engine.derive(s,at).reviewQueue[0].questionId,qs[0].id)
})
