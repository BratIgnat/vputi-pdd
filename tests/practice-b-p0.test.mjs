import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chapters} from '../content/chapters.mjs';
import {createLearningEngine} from '../src/learning-engine.mjs';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8').replace(/^\uFEFF/,'');
const dir = 'docs/practice-b-p0/';
const bank = JSON.parse(read(dir+'bank.json'));
const rows = read(dir+'matrix.csv').trim().split(/\r?\n/).slice(1).map(s=>s.split(';'));
const engine = createLearningEngine(bank, bank.policy);
const day = 86400000, now = 1800000000000;
const keys = {
  town:'212', zones:'133', trailer:'312', tow:'232', brake:'312',
  'rail-clear':'112', 'rail-signal':'231', space:'312', overtaken:'123',
  junction:'331', crosswalk:'213', structures:'132'
};
const links = {
  "10": "https://www.consultant.ru/document/cons_doc_LAW_2709/803907f6876a655f77995888208488d4bfccf247/",
  "11": "https://www.consultant.ru/document/cons_doc_LAW_2709/00933a31260a2f952961558c8915b2304c0d37a5/",
  "15": "https://www.consultant.ru/document/cons_doc_LAW_2709/30652b56dc31f25e043cecc891a1b6c6d342b564/"
};
const questions = lesson => bank.questions.filter(q=>q.lessonId===lesson.id);

test('B P0 · separate bank, source lessons, unique IDs and scenarios, matrix paths',async()=>{
  const existing = new Set(), bodies = new Set();
  const norm = s=>s.toLowerCase().replace(/[^а-яёa-z0-9]/gu,'');
  for(const entry of Object.values(chapters)){
    const c=JSON.parse(read('content/'+entry.file.split('?')[0]));
    for(const x of [...c.lessons,...c.questions])existing.add(x.id);
    for(const q of c.questions)bodies.add(norm((q.context||'')+q.question));
    const {default:course}=await import('../content/'+entry.course);
    for(const q of [...course.exam,...course.later])bodies.add(norm(q[0]));
  }
  assert.equal(bank.lessons.length,12);
  assert.equal(bank.questions.length,36);
  assert.equal(rows.length,12);
  assert.deepEqual([...new Set(rows.map(r=>r[0]))].sort(),
    'B125 B126 B128 B129 B130 B135 B136 B137 B138 B139 B174'.split(' '));
  assert.deepEqual(bank.policy.transfer,bank.questions.filter(q=>q.role==='transfer').map(q=>q.id));
  for(const x of [...bank.lessons,...bank.questions]){
    assert.equal(x.status,'draft');
    assert.equal(x.reviewStatus,'pending');
    assert.ok(!existing.has(x.id));
    existing.add(x.id);
    assert.equal(x.source,links[x.clauses.slice(0,2)]);
  }
  for(const l of bank.lessons){
    assert.ok(existing.has(l.relatedLessonId) && l.relatedLessonId.startsWith('s01.'));
    const qs=questions(l), row=rows.find(r=>r[3]===l.id);
    assert.equal(row[0],l.matrixId);
    assert.deepEqual(row.slice(2,9),[l.relatedLessonId,l.id,...qs.map(q=>q.id),String(qs[2].reviewDays),l.clauses]);
    assert.deepEqual(qs.map(q=>q.role),['initial','transfer','review']);
    assert.ok([1,3,7].includes(qs[2].reviewDays));
    for(const q of qs){
      assert.equal(q.id,l.id+'.'+q.role);
      assert.equal(q.clauses,l.clauses);
      assert.equal(!!q.reviewDays,q.role==='review');
      assert.ok(q.feedback && !bodies.has(norm(q.question)),q.id);
      bodies.add(norm(q.question));
      assert.equal(new Set(q.options.map(o=>o.text)).size,3);
      assert.deepEqual(q.options.map(o=>o.id),['opt1','opt2','opt3']);
    }
  }
});

test('B P0 · all answer keys, hinted choices and first mistakes',()=>{
  for(const l of bank.lessons){
    const [a,t,r]=questions(l);
    const key=keys[l.id.split('.').at(-1)];
    for(const [i,q] of [a,t,r].entries()){
      assert.equal(q.correctOptionId,'opt'+key[i]);
      const at=q.reviewDays?now+day*q.reviewDays:now;
      const seed=q.reviewDays?engine.assignReviews(engine.empty(),now,[l.id]):engine.empty();
      for(const o of q.options){
        const result=engine.answer(seed,q.id,o.id,at,q.reviewDays?'review':'practice');
        assert.equal(result.correct,o.id==='opt'+key[i]);
      }
    }
    const wrong=a.options.find(o=>o.id!==a.correctOptionId).id;
    let s=engine.answer(engine.empty(),a.id,wrong,now).state;
    s=engine.answer(s,a.id,a.correctOptionId,now+1).state;
    s=engine.answer(s,t.id,t.correctOptionId,now+2,'hinted').state;
    const u=engine.derive(s,now+3).units.find(x=>x.id===l.id);
    assert.equal(u.distinctFirstCorrect,0);
    assert.equal(u.transferCandidate,false);
    assert.equal(s.events[0].optionId,wrong);
    assert.equal(u.reviewStep,0);
  }
});

test('B P0 · independent transfer, targeted assignment and due dates after restore',()=>{
  for(const l of bank.lessons){
    const [a,t,r]=questions(l);
    let s=engine.answer(engine.empty(),a.id,a.correctOptionId,now).state;
    s=engine.answer(s,t.id,t.correctOptionId,now+day).state;
    assert.equal(engine.derive(s,now+day).units.find(x=>x.id===l.id).stage,'applied');
    const start=now+day+1, due=start+day*r.reviewDays;
    s=JSON.parse(JSON.stringify(engine.assignReviews(s,start,[l.id])));
    assert.deepEqual(s.reviewPlan.items.map(x=>x.questionId),[r.id]);
    assert.throws(()=>engine.answer(s,r.id,r.correctOptionId,due-1,'review'),/not due/);
    assert.throws(()=>engine.answer(s,r.id,r.correctOptionId,due,'practice'),/Personal review/);
    const result=engine.answer(s,r.id,r.correctOptionId,due,'review');
    assert.ok(result.credited);
    assert.equal(result.state.events[0].optionId,a.correctOptionId);
  }
});
