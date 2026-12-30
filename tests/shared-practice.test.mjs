import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadChapter,chapters} from '../src/chapter-registry.mjs';
import {prepare,collect,testPrefix,profileKey} from '../src/shared-practice.mjs';

const load=id=>loadChapter(id,async url=>JSON.parse(await readFile(url,'utf8')));
const t=1800000000000,day=86400000;
function profiles(){
  const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}
const open=(db,at=t)=>prepare(db,{test:true},at,load);

test('16 independent stores, options and hints, no test reads from normal profiles',async()=>{
  const db=profiles();
  const ids=Object.keys(chapters);
  assert.equal(ids.length,16);
  assert.equal(new Set(ids.flatMap(id=>[profileKey(id,true),profileKey(id,false)])).size,32);
  for(const id of ids){
    const c=await load(id),s=c.store.restore(null,null,t);
    assert.equal(profileKey(id,false),c.store.storageKey);
    for(const {q,hint} of collect(c,s,t).items){
      assert.ok(hint&&q.feedback&&q.options.some(o=>o.id===q.correctOptionId),q.id);
    }
    c.store.save(db,s);
  }
  assert.equal((await open(db)).tasks.length,0);
  assert.equal((await prepare(db,{test:false},t,load)).tasks.length,3);
  await assert.rejects(prepare(db,{review:true,test:false},t,load),/Local review/);
});

test('personal review respects exact deadline and rollback, stale writes cannot change a first answer',async()=>{
  const db=profiles(),id='s01.ch02',c=await load(id);
  const s=c.store.restore(null,null,t);
  s.learning=c.learning.assignReviews(s.learning,t);
  const when=c.learning.derive(s.learning,t).units.find(u=>u.availableAt!==null).availableAt;
  c.store.save(db,s,testPrefix(id));
  const saved=db.getItem(profileKey(id,true));
  assert.ok(!(await open(db,when-1)).tasks.some(x=>x.kind==='review'));
  const pilot=await open(db,when);
  assert.equal(pilot.tasks[0].kind,'review');
  pilot.start(when);
  const other=await open(db,when);
  const option=pilot.index.get(pilot.tasks[0].id).q.correctOptionId;
  assert.throws(()=>pilot.answer(option,when-1),/clock/);
  pilot.hint(when);
  assert.throws(()=>other.answer(option,when),/stale/);
  const resume=await open(db,when);
  resume.answer(option,when);
  assert.throws(()=>resume.answer(option,when),/invalid/);
  assert.ok((await open(db,when-1)).blocked);
  const after=await open(db,when);
  assert.ok(after.session.answers[0].hinted&&after.session.answers[0].correct);
  assert.equal(db.getItem(profileKey(id,true)),saved);
});

test('hinted failure alone never creates an independent mistake',async()=>{
  const c=await load('s01.ch03'),q=c.points[0].question;
  const s=c.store.answer(c.store.restore(null,null,t),q.id,
    q.options.find(o=>o.id!==q.correctOptionId).id,t,'hinted').state;
  assert.equal(collect(c,s,t).errors.size,0);
});
