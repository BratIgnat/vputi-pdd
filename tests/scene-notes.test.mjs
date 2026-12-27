import {test} from 'node:test'
import assert from 'node:assert/strict'
import {variants,takes,takeAt} from '../src/scene-notes.mjs'
import {scenes} from '../src/chapter-course.mjs'
import {ruleCard} from '../src/rules.mjs'
import {hazardPosition,blindFrame,parkedVan,cafeFrame} from '../src/street-art.mjs'
import {wheelTravel} from '../src/cafe-sedan.mjs'

test('every scene outside Metro has a distinct optional variation with a rule',()=>{
 assert.deepEqual(Object.keys(variants).sort(),scenes.map(s=>s[0]).filter(id=>id!=='metro').sort())
 for(const [title,prompt,choices,right,reason,code,context] of Object.values(variants)){
  assert.ok(title&&prompt.length>24&&reason.length>30)
  assert.ok([0,1].includes(right)&&choices.length===2&&new Set(choices).size===2)
  assert.match(ruleCard(code,context),/https:\/\/www\.consultant\.ru/)
 }
})
test('scrubbers keep the clock when switching, hold short endings and rewind',()=>{
 assert.equal(Object.keys(takes).length,6)
 for(const {choices} of Object.values(takes)){
  for(const [index,entry] of choices.entries()){
   const end=takeAt(choices,index,1)
   assert.equal(end.t,1);assert.equal(end.caption,entry[5])
   assert.equal(takeAt(choices,index,.52).elapsed,takeAt(choices,0,.52).elapsed)
   assert.equal(takeAt(choices,index,-1).t,0)
   assert.deepEqual(takeAt(choices,index,2),end)
  }
 }
 assert.equal(takeAt(takes.bike.choices,1,.5).t,1)
})
test('cafe turn clears the rear wheel or forces the courier to stop without contact',()=>{
 for(const ok of [true,false]){
  for(let n=0;n<=500;n++){
   const m=cafeFrame(0,n/500,ok)
   if(ok&&m.turn>0)assert.ok(m.riderX-85>m.drive+59)
   // Separating axes for the rotating car and the bicycle on the plan.
   const x=m.riderX-m.x,y=334-m.y,c=Math.cos(m.angle),s=Math.sin(m.angle)
   assert.ok(Math.abs(x)>119*c+59*s+85 || Math.abs(y)>59*c+119*s+20 ||
     Math.abs(x*c+y*s)>119+85*c+20*s || Math.abs(y*c-x*s)>59+85*s+20*c)
  }
  const end=cafeFrame(0,1,ok)
  assert.equal(end.stopped,!ok)
  assert.equal(end.x,end.drive)
  assert.equal(end.y-119>366,ok)
 }
})

test('cafe wheels roll continuously and stay still during the yield and the forced stop',()=>{
 for(const ok of [true,false]){
  let prev=cafeFrame(0,0,ok)
  assert.equal(wheelTravel(prev),0)
  for(let n=1;n<=500;n++){
   const m=cafeFrame(0,n/500,ok)
   const step=wheelTravel(m)-wheelTravel(prev)
   assert.ok(step>=0 && step<3)
   if(m.waiting||(!ok&&n>310))assert.equal(step,0)
   if(m.turn>0&&m.turn<1)assert.ok(step>0)
   prev=m
  }
  assert.equal(wheelTravel(prev),152+Math.PI/2*Math.hypot(71,72)+(ok?150:0))
 }
})

test('cafe explanations distinguish entering a yard from leaving it',()=>{
 assert.match(ruleCard('8.3','cafe'),/при съезде с дороги .*велосипедистам/)
 const exit=ruleCard('1.2, 8.3','cafe')
 assert.match(exit,/Не считаются перекрестками выезды/)
 assert.match(exit,/При выезде на дорогу с прилегающей территории/)
})

test('cafe exit yields before the cycle path or forces the approaching car to brake',()=>{
 const wait=cafeFrame(1,1,true),early=cafeFrame(1,1,false)
 assert.equal(cafeFrame(1,0,true).streetX,cafeFrame(1,0,false).streetX)
 assert.ok(wait.nose>366&&wait.streetX-129>960)
 assert.ok(early.nose<274&&early.streetX+129<early.drive-53)
 assert.equal(early.streetX,cafeFrame(1,.3,false).streetX)
})

test('ball scene conceals the runner until an answer and preserves the van sight line',()=>{
 const v=parkedVan,emergence=blindFrame(0,1,true)
 assert.equal(blindFrame(0,0,false).visible,false)
 for(let n=0;n<=100;n++){
  const t=n/100,step=blindFrame(0,t,true)
  assert.equal(blindFrame(0,t,null).revealed,false)
  assert.ok(step.childX>v.front || step.childY<v.far)
  for(const action of ['brake','horn','accelerate']){
   const m=blindFrame(1,t,action==='brake',action)
   if(n===0)for(const k of ['childX','childY','ballX','ballY','phase','car']){
    assert.equal(m[k],emergence[k])
   }
   assert.ok(Math.abs(m.sightY(v.front)-v.near)<1e-8)
   assert.ok(m.visible && m.gap>25)
  }
 }
})

test('ball scene actions share starting speed and separate before contact',()=>{
 const x=mode=>Array.from({length:101},(_,i)=>hazardPosition(i/100,mode))
 const brake=x('brake'),horn=x('horn'),fast=x('accelerate')
 assert.equal(brake[0],horn[0]);assert.equal(brake[0],fast[0])
 for(let i=1;i<=100;i++){
  assert.ok(brake[i-1]<brake[i]&&brake[i]<horn[i]&&horn[i]<fast[i])
  // The leftmost shoe or sleeve may extend 25 units past the child's centre.
  assert.ok(fast[i]+148<696-25)
 }
 assert.ok(brake[100]-brake[99]<.02)
})
