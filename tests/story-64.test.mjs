import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContentEngine} from '../src/content-engine.mjs'
const c=JSON.parse(readFileSync(new URL('../content/chapter-01.json',import.meta.url)))
test('the six episodes preserve the manuscript and all illustration anchors',()=>{
 createContentEngine(c)
 assert.equal(c.episodes.length,6)
 const [opening,,,,kitchen,sale]=c.episodes.map(e=>e.body)
 assert.doesNotMatch(opening,/Дай номер|У тебя есть его номер/)
 assert.match(kitchen,/Все триста/)
 assert.match(sale,/кухню делали[\s\S]+трёхсот тысяч[\s\S]+Лиза дала[\s\S]+по сорок[\s\S]+«Да»/)
 assert.equal(sale.match(/Вечером Макс/g).length,1)
})
