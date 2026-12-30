import test from 'node:test';
import assert from 'node:assert/strict';
import {riskReview,riskKey,assessZone} from '../src/risk-review.mjs';

function storage(){
  const data=new Map();
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
}

test('risk and action are locked in order, with a separate repeat after explanation',()=>{
  const db=storage(),review=riskReview(db);
  assert.throws(()=>review.choose('slow'),/action/);
  assert.throws(()=>review.repeat(),/repeat/);
  review.mark('rear');
  const restored=riskReview(db);
  assert.deepEqual(restored.current,{zone:'rear'});
  assert.throws(()=>restored.mark('front'),/zone/);
  assert.throws(()=>restored.choose('unknown'),/action/);
  restored.choose('wait');
  assert.throws(()=>restored.choose('slow'),/action/);
  const first=structuredClone(restored.current);
  restored.repeat();
  assert.throws(()=>restored.repeat(),/repeat/);
  const repeat=riskReview(db);
  assert.equal(repeat.round,'repeat');
  assert.deepEqual(repeat.current,{});
  repeat.mark('front');
  repeat.choose('slow');
  assert.deepEqual(JSON.parse(db.getItem(riskKey)),{first,repeat:{zone:'front',action:'slow'}});
  assert.equal(db.getItem('vp_reader_test_shared'),null);
  assert.equal(db.getItem('vp_shared_practice_1'),null);
  assert.equal(db.getItem('vp_p0_review_sessions'),null);
});

test('a stale tab cannot replace the first mark',()=>{
  const db=storage(),a=riskReview(db),b=riskReview(db);
  a.mark('front');
  assert.throws(()=>b.mark('left'),/stale/);
  assert.equal(riskReview(db).current.zone,'front');
});

test('both van corners are defensible before the pedestrian is visible',()=>{
  for(const zone of ['front','rear'])assert.match(assessZone('first',zone),/^Верно/);
  assert.doesNotMatch(assessZone('first','left'),/^Верно/);
  assert.match(assessZone('repeat','front'),/^Верно/);
  assert.doesNotMatch(assessZone('repeat','rear'),/^Верно/);
});
