import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createLearningEngine} from '../src/learning-engine.mjs'
import {createSimulationEngine} from '../src/simulation-engine.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../content/'+name+'-01.json',import.meta.url),'utf8'))
const c=read('chapter'),s=read('simulations')
test('6.5 keeps genuine 6.4 answers on equivalent items only',()=>{
  const e=createLearningEngine(c)
  const before=e.empty()
  const at=1700000000000
  before.events.push({type:'answer',at,questionId:c.questions[0].id,optionId:'opt1',mode:'practice',revision:"[\"Человек едет на велосипеде. Кто он?\",[{\"id\":\"opt1\",\"text\":\"Пешеход\"},{\"id\":\"opt2\",\"text\":\"Водитель\"},{\"id\":\"opt3\",\"text\":\"Пассажир\"}],\"opt2\",\"Управляет транспортным средством — велосипедом.\",\"s01.ch01.lesson01\",\"Отец управляет автомобилем, Макс — пассажир, идущий по тротуару человек — пешеход, велосипедист за рулём велосипеда — водитель. Человек, ведущий велосипед или СИМ пешком, приравнивается к пешеходу.\"]"})
  before.events.push({type:'answer',at:at+1,questionId:c.questions[9].id,optionId:'opt2',mode:'review',revision:"[\"Выезжая со двора, водитель вынуждает автомобиль с преимуществом затормозить. Выполнил ли он требование уступить?\",[{\"id\":\"opt1\",\"text\":\"Да, если нет столкновения\"},{\"id\":\"opt2\",\"text\":\"Нет\"},{\"id\":\"opt3\",\"text\":\"Да, если включён поворотник\"}],\"opt2\",\"Другой водитель вынужден изменить скорость.\",\"s01.ch01.lesson04\",\"Преимущество — право первоочередного движения в намеченном направлении. Уступить — не начинать, не возобновлять, не продолжать движение и не осуществлять манёвр, если это может вынудить участника с преимуществом изменить скорость или направление. Остановка сама по себе не является обязательной во всех случаях; другие правила могут её требовать.\"]"})
  const after=e.clean(before)
  assert.deepEqual(after.events.map(x=>[x.optionId,x.at,x.mode]),[['opt1',at,'practice'],['opt2',at+1,'review']])
  assert.deepEqual(e.derive(after,at+2).outcomes.map(x=>x.correct),[false,true])
  assert.deepEqual(e.clean(after),after)
  const changed=structuredClone(c)
  changed.questions[0].question+='?'
  assert.equal(createLearningEngine(changed).clean(before).events.length,1)
  before.events[0].revision+='x'
  assert.equal(e.clean(before).events.length,1)
})
test('6.5 lab feedback follows case data and leaves the answer model intact',()=>{
  const engine=createSimulationEngine(s,c)
  for(const item of s.cases){
    const q=engine.get(item.id)
    assert.ok(item.feedback?.length>35)
    assert.equal(q.feedback,item.feedback)
    assert.equal(engine.evaluate(q.id,[q.options[0].id]).feedback,item.feedback)
    assert.equal(q.correct,undefined)
  }
  assert.doesNotMatch(engine.get('s01.ch01.sim.role-passenger').prompt,/пассажир/i)
})
