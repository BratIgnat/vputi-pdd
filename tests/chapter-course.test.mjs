import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {scenes,quiz,restoreCourse,record,score,submit,due,pass,keys,choiceOrder,retryExam} from '../src/chapter-course.mjs'
const c=JSON.parse(readFileSync(new URL('../content/chapter-01.json',import.meta.url)))
test('every scene has one distinct anchor and all illustrations exist',()=>{
 assert.equal(scenes.length,10)
 assert.equal(keys.length,18)
 assert.equal(new Set(keys).size,18)
 const anchors=new Set()
 for(const [id,,,,e,prefix] of scenes){
  const found=c.episodes[e].body.split('\n\n').filter(x=>x.startsWith(prefix))
  assert.equal(found.length,1,id)
  anchors.add(e+found[0])
 }
 assert.equal(anchors.size,10)
 assert.equal(c.assets.length,12)
 for(const a of c.assets)assert.ok(a.status==='ready'&&existsSync(new URL('../'+a.src,import.meta.url)))
 assert.equal(quiz.length,12)
 for(const q of quiz)assert.ok(q.length===7&&scenes.some(([id])=>id===q[6]))
})
test('restoring never overwrites initial decision',()=>{
 const s=restoreCourse()
 record(s,'yard',0,false);record(s,'yard',0,true)
 assert.deepEqual(restoreCourse(s).answers.yard0,{first:false,last:true,count:2})
 assert.throws(()=>record(s,'owner',1,true))
})
test('all 64 scoring patterns',()=>{
 for(let i=0;i<64;i++){
  const a=Array.from({length:6},(_,j)=>i>>j&1?1:2)
  assert.equal(pass(a),score(a)>=5&&((i&56)===56))
 }
})
test('resume in a quiz and three delayed pairs, no credit early',()=>{
 const start=1700000000000
 let s=restoreCourse({start})
 for(let i=0;i<6;i++) {assert.ok(submit(s,1,false,start));s=restoreCourse(s)}
 assert.ok(s.passed)
 assert.ok(!submit(s,1,false,start))
 for(const days of [1,3,7]){
  const t=start+86400000*days
  assert.equal(due(s),t)
  assert.ok(!submit(s,1,true,t-1))
  assert.ok(submit(s,2,true,t))
  s=restoreCourse(s)
  assert.ok(submit(s,1,true,t))
 }
 assert.equal(due(s),null)
 assert.equal(score(s.later),3)
})
test('orders use each answer once, are independent, stable on reload and rotate on retry',()=>{
 const zero=()=>0,almostOne=()=>0.999
 const positions=rows=>rows.map(row=>row.indexOf(1))
 const s=restoreCourse()
 const exam=choiceOrder(s,false,zero),later=choiceOrder(s,true,zero)
 assert.notDeepEqual(positions(exam),positions(later))
 assert.notDeepEqual(exam,choiceOrder(restoreCourse(),false,almostOne))
 assert.equal(retryExam(s),false)
 const again=restoreCourse(JSON.parse(JSON.stringify(s)))
 assert.deepEqual(choiceOrder(again,false,almostOne),exam)
 assert.deepEqual(choiceOrder(again,true,almostOne),later)
 for(let i=0;i<6;i++)assert.ok(submit(again,exam[i][positions(exam)[i]],false,0))
 assert.ok(again.passed)
 assert.ok(retryExam(again,zero))
 assert.notDeepEqual(positions(again.examOrder),positions(exam))
 assert.deepEqual(again.laterOrder,later)
 for(const rows of [exam,later,again.examOrder]){
  for(const row of rows)assert.deepEqual(row.slice().sort(),[1,2,3])
  assert.deepEqual(positions(rows).sort(),[0,0,1,1,2,2])
 }
})
test('a later pass never rewrites first answers even after leaving mid-attempt',()=>{
 const start=1700000000000,now=start+8*86400000
 let s=restoreCourse({start})
 const original=[3,2,1,1,2,1]
 const answer=(value,later)=>{
  assert.ok(submit(s,value,later,now))
  s=restoreCourse(JSON.parse(JSON.stringify(s)))
 }
 for(const n of original)answer(n,false)
 assert.equal(s.passed,false)
 retryExam(s)
 for(let i=0;i<6;i++){answer(1,false);answer(original[i],true)}
 assert.ok(s.passed)
 assert.deepEqual(s.firstExam,original)
 assert.deepEqual(s.firstLater,original)
 assert.deepEqual(s.exam,[1,1,1,1,1,1])
 assert.notEqual(s.firstExam,s.exam)
 assert.notEqual(s.firstLater,s.later)
 retryExam(s)
 for(const n of original)answer(n,false)
 assert.ok(s.passed)
 assert.deepEqual(s.firstExam,original)
 assert.deepEqual(s.firstLater,original)
})
test('RC1 migration preserves IDs without attributing a historical retake to a first attempt',()=>{
 const saved=[2,2,1,3,2,1]
 let s=restoreCourse({exam:saved,previous:saved,examOrder:Array(6).fill([1,1,2])})
 assert.deepEqual(s.exam,saved)
 assert.equal(s.firstExam,null)
 assert.equal(s.examOrder,undefined)
 retryExam(s)
 for(let i=0;i<6;i++)submit(s,1,false,0)
 assert.equal(restoreCourse(s).firstExam,null)
 s=restoreCourse({exam:[2,3],later:[3,2]})
 submit(s,1,false,0)
 assert.deepEqual(s.firstExam,[2,3,1])
 assert.deepEqual(s.firstLater,[3,2])
})
