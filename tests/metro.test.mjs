import test from 'node:test'
import assert from 'node:assert/strict'
import {positions,road} from '../src/metro-stage.mjs'

test('same starting point and speed, steadily decreasing braking increments',()=>{
 const t0=positions(0)
 assert.equal(t0.brake,t0.coast)
 let prev=t0,last=Infinity
 for(let i=1;i<=100;i++){
  const p=positions(i/100),dx=p.brake-prev.brake
  assert.ok(dx>0&&dx<last&&p.brake<p.coast)
  assert.ok(Math.abs((p.coast-prev.coast)-7.6)<1e-8)
  assert.ok(p.brake-road.halfCar>0&&p.coast+road.halfCar<960)
  last=dx;prev=p
 }
 assert.ok(last<.04)
})
test('visibility and final positions agree with the text and the comparison',()=>{
 const start=positions(0),end=positions(1),walk=positions(1,true)
 assert.ok(start.coast+road.halfCar<start.atLane)
 assert.ok(end.brake+road.halfCar>end.atLane)
 assert.ok(end.brake+road.halfCar<road.zebra&&road.vanFront<road.zebra)
 assert.ok(end.coast-road.halfCar>road.far)
 assert.ok(end.y>road.bottom&&walk.y<road.bottom&&walk.y>road.vanTop)
 assert.equal(walk.brake,end.brake)
 assert.ok(walk.atLane<end.atLane)
})
test('time outside the slider bounds is clamped and rewinding is deterministic',()=>{
 assert.deepEqual(positions(-1),positions(0))
 assert.deepEqual(positions(2),positions(1))
 const half=positions(.5,true)
 positions(1,false)
 assert.deepEqual(positions(.5,true),half)
})
