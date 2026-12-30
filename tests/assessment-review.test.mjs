import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chapters,loadChapter} from '../src/chapter-registry.mjs';
import {assessmentCourse as course,assessmentKey,openAssessment} from '../src/assessment-review.mjs';
import {questions} from '../docs/assessment-review/bank.mjs';

test('independent block resumes the order and first answers and never writes to learning',()=>{
  const data=new Map();
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const first=openAssessment(storage);
  const order=course.choiceOrder(first.state,false);
  const stale=openAssessment(storage);
  assert.ok(course.submit(first.state,2,false,0));
  first.save();
  assert.throws(()=>stale.save(),/stale/);
  const second=openAssessment(storage);
  assert.deepEqual(second.state.firstExam,[2]);
  assert.deepEqual(course.choiceOrder(second.state,false),order);
  for(let i=1;i<course.size;i++)assert.ok(course.submit(second.state,1,false,0));
  second.save();
  const done=openAssessment(storage);
  assert.deepEqual(done.state.firstExam,[2,...Array(course.size-1).fill(1)]);
  assert.equal(course.submit(done.state,1,false,0),false);
  assert.equal(course.score(done.state.exam),course.size-1);
  assert.equal(course.scored,false);
  assert.deepEqual([...data.keys()],[assessmentKey]);
});

test('REVIEW questions are distinct from practice, variations, finals, tickets and P0',async()=>{
  const stems=[],ids=new Set();
  const read=async url=>JSON.parse(await readFile(url,'utf8'));
  for(const id of Object.keys(chapters)){
    const c=await loadChapter(id,read);
    for(const q of c.content.questions){
      ids.add(q.id);
      stems.push([q.context,q.question].filter(Boolean).join(' '));
    }
    for(const row of c.course.quiz)stems.push(row[0]);
    for(const ticket of c.course.tickets)for(const row of ticket.quiz)stems.push(row[0]);
  }
  for(const dir of ['practice-b-p0','practice-b-p0-02']){
    const bank=await read(new URL('../docs/'+dir+'/bank.json',import.meta.url));
    for(const q of bank.questions){ids.add(q.id);stems.push(q.question)}
  }
  const normalized=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-я0-9]+/g,' ').trim();
  const known=new Set(stems.map(normalized));
  assert.ok(course.size>=6&&course.size<=8);
  assert.equal(course.size,questions.length);
  for(const q of questions){
    assert.ok(!ids.has(q.id),q.id);
    assert.ok(!known.has(normalized(q.question)),q.id);
    ids.add(q.id);
    known.add(normalized(q.question));
    assert.match(q.matrix,/^B\d{3}$/);
    assert.ok(q.skill&&q.rule&&q.explanation);
    assert.equal(q.options.length,3);
    assert.equal(new Set(q.options.map(normalized)).size,3);
    assert.ok(q.options.every(Boolean));
    assert.ok(!Object.hasOwn(q,'hint'));
  }
});
