import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createLearningEngine} from '../src/learning-engine.mjs';
import {questions as assessment} from '../docs/assessment-review/bank.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8').replace(/^\uFEFF/,'');
const root='docs/practice-b-p0-03/';
const bank=JSON.parse(read(root+'bank.json'));
const rows=name=>read(root+name).trim().split(/\r?\n/).slice(1).map(row=>row.split(';'));
const day=86400000,now=1800000000000;

test('P0-03 · source and proposed matrices, original cases, guided contrasts and delayed reviews',()=>{
  const matrix=rows('matrix.csv'),original=rows('matrix-source.csv');
  const chapter=JSON.parse(read('content/chapter-04.json'));
  const sources=new Map(chapter.questions.map(q=>[q.id,q]));
  const engine=createLearningEngine(bank,bank.policy);
  const oldBanks=['practice-b-p0','practice-b-p0-02'].map(name=>JSON.parse(read('docs/'+name+'/bank.json')));
  const existing=new Set([...oldBanks.flatMap(p=>p.questions),...assessment].map(q=>q.question));
  const all=[...bank.questions,...bank.contrasts];
  assert.equal(bank.stage,'REVIEW');
  assert.equal(bank.sourceRevision,'f12961e');
  assert.deepEqual(original.map(r=>r[0]),['B082','B083','B099','B131']);
  assert.deepEqual(matrix.map(r=>r[0]),original.map(r=>r[0]));
  assert.equal(bank.lessons.length,4);
  assert.equal(bank.questions.length,12);
  assert.equal(bank.contrasts.length,4);
  assert.equal(all.filter(q=>!q.sourceQuestionId).length,10);
  assert.equal(new Set(all.map(q=>q.id)).size,16);
  assert.deepEqual(bank.policy.transfer,bank.questions.filter(q=>q.role==='transfer').map(q=>q.id));
  const keys={B082:'1211',B083:'1311',B099:'1211',B131:'3123'};
  for(const l of bank.lessons){
    const row=matrix.find(r=>r[0]===l.matrixId);
    const base=original.find(r=>r[0]===l.matrixId);
    const qs=bank.questions.filter(q=>q.lessonId===l.id);
    const [initial,transfer,review]=qs;
    const contrast=bank.contrasts.find(q=>q.lessonId===l.id);
    assert.deepEqual(qs.map(q=>q.role),['initial','transfer','review']);
    assert.deepEqual(row.slice(1,12),[base[3],base[4],l.id,...qs.map(q=>q.id),
      String(review.reviewDays),l.clauses,'REVIEW · ПДД','Проект вне книги',contrast.id]);
    assert.deepEqual(row.slice(12),[initial.sourceQuestionId??'новый',review.sourceQuestionId??'новый']);
    assert.equal(l.relatedLessonId,base[4]);
    assert.ok(l.explanation&&l.source);
    assert.match(l.source,/^https:\/\/www\.consultant\.ru\/document\/cons_doc_LAW_2709\//);
    assert.equal(contrast.after,transfer.id);
    assert.equal(contrast.mode,'hinted');
    assert.deepEqual(contrast.options,transfer.options);
    assert.notEqual(contrast.correctOptionId,transfer.correctOptionId);
    assert.throws(()=>engine.answer(engine.empty(),contrast.id,contrast.correctOptionId,now),/Invalid answer/);
    for(const [i,q] of [...qs,contrast].entries()){
      assert.equal(q.id,l.id+'.'+q.role);
      assert.equal(q.status,'draft');
      assert.equal(q.reviewStatus,'pending');
      assert.equal(q.source,l.source);
      assert.equal(q.clauses,l.clauses);
      assert.equal(q.correctOptionId,'opt'+keys[l.matrixId][i],q.id);
      assert.equal(new Set(q.options.map(o=>o.text)).size,3);
      assert.ok(q.feedback&&!existing.has(q.question),q.id);
      existing.add(q.question);
      if(q.sourceQuestionId){
        const src=sources.get(q.sourceQuestionId);
        assert.ok(base.includes(src.id)||base[7].includes(src.id));
        assert.equal(q.question,[src.context,src.question].filter(Boolean).join(' '));
        assert.deepEqual(q.options,[...src.options].sort((a,b)=>a.id.localeCompare(b.id)));
        assert.equal(q.correctOptionId,src.correctOptionId);
        assert.equal(q.feedback,src.feedback);
        assert.equal(q.reviewDays,src.reviewDays);
        assert.equal(q.diagram,src.diagram);
        assert.equal(q.debrief,src.debrief);
      }
    }
    const wrong=initial.options.find(o=>o.id!==initial.correctOptionId).id;
    const miss=engine.answer(engine.empty(),initial.id,wrong,now);
    const correction=engine.answer(miss.state,initial.id,initial.correctOptionId,now+1);
    assert.equal(correction.fresh,false);
    assert.equal(correction.state.events[0].optionId,wrong);
    const first=engine.answer(engine.empty(),initial.id,initial.correctOptionId,now);
    const helped=engine.answer(first.state,transfer.id,transfer.correctOptionId,now+1,'hinted');
    assert.equal(helped.fresh,false);
    assert.equal(engine.derive(helped.state,now+1).units.find(u=>u.id===l.id).transferCandidate,false);
    const independent=engine.answer(first.state,transfer.id,transfer.correctOptionId,now+day);
    assert.equal(engine.derive(independent.state,now+day).units.find(u=>u.id===l.id).stage,'applied');
    const start=now+day+1,due=start+review.reviewDays*day;
    const state=JSON.parse(JSON.stringify(engine.assignReviews(independent.state,start,[l.id])));
    assert.deepEqual(state.reviewPlan.items.map(x=>x.questionId),[review.id]);
    assert.throws(()=>engine.answer(state,review.id,review.correctOptionId,due-1,'review'),/not due/);
    assert.ok(engine.answer(state,review.id,review.correctOptionId,due,'review').credited);
    assert.equal(state.events[0].optionId,initial.correctOptionId);
  }
});
