import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ruleCard} from '../src/rules.mjs';
import {chapters,loadChapter,mainChapterId} from '../src/chapter-registry.mjs';
import {restoreCourse,record,recordSceneReview} from '../src/chapter-course.mjs';

const read = async url => JSON.parse(await readFile(url,'utf8'));
const pilot = 's01.ch02';
const now = 1800000000000;

test('registry loads the original chapter unchanged and keeps all content IDs distinct',async()=>{
  const ids = new Set();
  for(const id of Object.keys(chapters)){
    const {content,simulations} = await loadChapter(id,read);
    assert.equal(chapters[id].title,content.chapter.title);
    if(id===mainChapterId){
      assert.deepEqual(content,await read(new URL('../content/chapter-01.json',import.meta.url)));
      assert.deepEqual(simulations,await read(new URL('../content/simulations-01.json',import.meta.url)));
    }
    for(const entry of [content.chapter,...content.episodes,...content.lessons,...content.questions,...content.assets,...content.messages]){
      assert.ok(!ids.has(entry.id),entry.id);
      ids.add(entry.id);
    }
  }
});

test('unknown chapters, mismatched files and foreign IDs are rejected',async()=>{
  await assert.rejects(loadChapter('s01.ch99',read),/Unknown chapter/);
  await assert.rejects(loadChapter(pilot,()=>read(new URL('../content/chapter-01.json',import.meta.url))),/Chapter ID mismatch/);
  await assert.rejects(loadChapter(pilot,async url=>{
    const c = await read(url);
    c.questions[0].id = mainChapterId+'.q01';
    return c;
  }),/Foreign ID/);
});

test('chapter two connects all seven decisions and illustration markers in manuscript order',async()=>{
  const {content,store,points,course} = await loadChapter(pilot,read);
  let state = store.restore(null,null,now);
  assert.deepEqual(content.episodes.map(e=>e.title),[
    'Второй стул','Серая папка','Говорите, я запишу','До сервиса','Подпись'
  ]);
  assert.equal(content.assets.length,7);
  assert.equal(content.lessons.length,7);
  assert.equal(content.questions.filter(q=>!q.reviewDays).length,14);
  assert.equal(content.questions.filter(q=>q.reviewDays).length,5);
  assert.deepEqual(points.map(p=>[p.ep.slice(-2),p.paragraph]),
    [['01',88],['02',40],['02',47],['03',42],['03',96],['04',40],['05',87]]);
  assert.deepEqual(points.map(p=>p.question.correctOptionId),
    ['opt2','opt3','opt1','opt2','opt3','opt1','opt2']);
  for(const ep of content.episodes){
    assert.equal(store.resume(state).id,ep.id);
    const lines=ep.body.split('\n\n');
    for(const asset of content.assets.filter(a=>a.episodeId===ep.id)){
      assert.equal(asset.status,'ready');
      assert.equal(asset.src,'assets/chapter-02/ch02-'+asset.id.slice(-2)+'.webp');
      assert.ok(asset.alt.trim() && asset.zoomable);
      const file=await readFile(new URL('../'+asset.src,import.meta.url));
      assert.equal(file.toString('ascii',8,12),'WEBP');
      assert.equal(lines.filter(p=>p===asset.afterParagraph).length,1);
    }
    for(const point of points.filter(p=>p.ep===ep.id)){
      const row=course.scenes.find(r=>r[0]===point.id);
      assert.equal(lines[point.paragraph],row[5]);
      assert.ok(lines[point.paragraph+1]);
      assert.equal(point.question.followUpId,point.followUp.id);
      assert.equal(point.followUp.lessonId,point.question.lessonId);
      assert.ok(ep.lessonIds.includes(point.question.lessonId));
    }
    state=store.finish(state,ep.id);
  }
  assert.equal(store.resume(state),null);
  for(const l of content.lessons)assert.match(ruleCard(l.clauses),/rule-card/);
});

test('each mistake has its own explanation and a guided variation gives no mastery',async()=>{
  const {store,learning,points}=await loadChapter(pilot,read);
  const start=store.restore(null,null,now);
  for(const {question:q,followUp:v} of points){
    for(const prompt of [q,v]){
      const reasons=prompt.options.filter(o=>o.id!==prompt.correctOptionId).map(o=>o.feedback);
      assert.ok(reasons.every(Boolean));
      assert.equal(new Set(reasons).size,reasons.length);
    }
    for(const opt of q.options){
      const result=store.answer(start,q.id,opt.id,now,'practice');
      assert.equal(result.correct,opt.id===q.correctOptionId);
      const guided=store.answer(result.state,v.id,v.correctOptionId,now+1,'hinted');
      const saved=store.restore(structuredClone(guided.state),null,now+2);
      assert.equal(saved.story.answers[q.id],opt.id);
      const unit=learning.derive(saved.learning,now+2).units.find(u=>u.id===q.lessonId);
      assert.equal(unit.attempts,2);
      assert.equal(unit.wrong,result.correct?0:1);
      assert.equal(unit.distinctFirstCorrect,result.correct?1:0);
      assert.equal(unit.stage,'introduced');
    }
  }
});

test('scene anchors must be unique and point to a real task in the episode',async()=>{
  await assert.rejects(loadChapter(pilot,async url=>{
    const config = await read(url);
    const ep = config.episodes[0];
    ep.body += '\n\n— Ну а куда я денусь?';
    return config;
  }),/Invalid scene anchor/);
  await assert.rejects(loadChapter(pilot,async url=>{
    const config = await read(url);
    config.episodes[0].lessonIds = [];
    return config;
  }),/Invalid scene task/);
});

test('legacy saves and the second chapter cannot import each other’s results',async()=>{
  const {course:first} = await loadChapter(mainChapterId,read);
  const {course:second,points} = await loadChapter(pilot,read);
  const original = first.restoreCourse({exam:[1],later:[3,2],start:now});
  first.record(original,'yard',0,false);
  assert.deepEqual(second.restoreCourse(original),second.restoreCourse());
  const state = second.restoreCourse();
  second.record(state,points[0].id,0,true);
  assert.throws(()=>second.record(state,'yard',0,true),/Unknown decision/);
  assert.ok(second.submit(state,1,false,now));
  assert.equal(second.submit(state,1,true,now),false);
  assert.deepEqual(second.restoreCourse(state),state);
  assert.deepEqual(first.restoreCourse(state),first.restoreCourse());
});

test('restoring chapter one preserves bookmarks, mistakes, reviews and due dates',async()=>{
  const {store,learning,content} = await loadChapter(mainChapterId,read);
  const first = store.restore(null,null,now);
  const episode = store.resume(first);
  const q = content.questions[0];
  const wrong = q.options.find(o=>o.id!==q.correctOptionId);
  const saved = store.answer(store.position(first,episode.id,1),q.id,wrong.id,now,'practice').state;
  saved.course = restoreCourse();
  record(saved.course,'yard',0,false);
  recordSceneReview(saved.course,'yard',0,true);
  saved.course.later = [1,2];
  saved.course.firstLater = [1,2];
  const raw = JSON.parse(JSON.stringify(saved));
  const restored = store.restore(raw,null,now);
  restored.course = restoreCourse(raw.course);
  assert.deepEqual(restored,saved);
  assert.deepEqual(learning.derive(restored.learning,now),learning.derive(saved.learning,now));
  assert.ok(learning.derive(restored.learning,now).units[0].dueAt>now);
});
