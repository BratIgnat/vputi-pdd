import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chapters,loadChapter,mainChapterId} from '../src/chapter-registry.mjs';
import {restoreCourse,record,recordSceneReview} from '../src/chapter-course.mjs';

const read = async url => JSON.parse(await readFile(url,'utf8'));
const pilot = 's01.ch02';
const now = 1800000000000;

test('registry loads the original chapter unchanged and keeps all content IDs distinct',async()=>{
  const ids = new Set();
  for(const id of Object.keys(chapters)){
    const {content,simulations} = await loadChapter(id,read);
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

test('pilot connects the episode, illustration markers, task and skill using the standard engines',async()=>{
  const {content,store,learning} = await loadChapter(pilot,read);
  const start = store.restore(null,null,now);
  const episode = store.resume(start);
  assert.equal(content.assets.length,2);
  for(const asset of content.assets){
    assert.equal(episode.id,asset.episodeId);
    assert.equal(asset.status,'pending');
    assert.equal(asset.src,null);
    assert.ok(asset.placeholder);
    assert.equal(episode.body.split('\n\n').filter(p=>p===asset.afterParagraph).length,1);
  }
  assert.equal(content.questions.length,2);
  assert.equal(content.questions[0].followUpId,content.questions[1].id);
  const [q] = content.questions;
  assert.ok(episode.lessonIds.includes(q.lessonId));
  for(const option of q.options){
    const result = store.answer(start,q.id,option.id,now,'practice');
    assert.equal(result.correct,option.id===q.correctOptionId);
    const saved = store.restore(structuredClone(result.state),null,now);
    assert.equal(saved.story.answers[q.id],option.id);
    const [unit] = learning.derive(saved.learning,now).units;
    assert.equal(unit.id,q.lessonId);
    assert.equal(unit.attempts,1);
    assert.equal(unit.wrong,result.correct?0:1);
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

test('legacy saves and the one-question course cannot import each other’s results',async()=>{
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
