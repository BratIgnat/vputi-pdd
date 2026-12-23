import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {scenes,quiz,restoreCourse,record,score,submit,due,pass,keys} from '../src/chapter-course.mjs'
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
