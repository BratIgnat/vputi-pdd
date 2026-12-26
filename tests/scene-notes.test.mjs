import {test} from 'node:test'
import assert from 'node:assert/strict'
import {variants,takes,takeAt} from '../src/scene-notes.mjs'
import {scenes} from '../src/chapter-course.mjs'
import {ruleCard} from '../src/rules.mjs'
import {hazardPosition} from '../src/street-art.mjs'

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
