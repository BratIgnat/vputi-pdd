import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chapters} from '../content/chapters.mjs';
import {chapterLabel,searchLessons} from '../src/lesson-guide.mjs';

const read=file=>JSON.parse(readFileSync(new URL('../content/'+file,import.meta.url),'utf8').replace(/^\uFEFF/,''));
const lessons=read('lesson-index.json');
const ids=input=>searchLessons(lessons,input).map(l=>l.id);

test('the offline index matches every chapter lesson and contains no episodes or questions',()=>{
  const expected=Object.values(chapters).flatMap(c=>read(c.file.split('?')[0]).lessons);
  assert.equal(lessons.length,91);
  assert.deepEqual(lessons,expected.map(({id,title,clauses,objective,explanation,source})=>
    ({id,title,clauses,objective,explanation,source})));
  assert.equal(new Set(lessons.map(l=>l.id)).size,91);
  assert.equal(chapterLabel('s01.ch04.lesson03'),'Глава 4 · Соседняя полоса');
  assert.ok(lessons.every(l=>l.source.startsWith('https://')));
});

test('rule numbers, ranges and suffixes do not collide',()=>{
  assert.deepEqual(ids('п. 8.4'),ids('8.4'));
  assert.equal(ids('8.4').length,5);
  assert.equal(ids('8.40').length,0);
  assert.deepEqual(ids('26'),['s01.ch13.lesson05']);
  assert.ok(ids('6.14').includes('s01.ch05.lesson04'));
  assert.deepEqual(ids('13.11¹'),['s01.ch06.lesson05']);
  assert.ok(!ids('13.11').includes('s01.ch06.lesson05'));
  assert.deepEqual(ids('2.1.1(1)'),['s01.ch02.lesson02']);
  assert.ok(!ids('1.2').includes('s01.ch09.lesson02'));
});

test('title and explanation keywords, mixed searches and empty results',()=>{
  assert.deepEqual(ids(' В СРЕДНЮЮ ПОЛОСУ '),['s01.ch04.lesson03']);
  assert.ok(ids('перестроение').includes('s01.ch04.lesson02'));
  assert.deepEqual(ids('8.4 слепая зона'),['s01.ch04.lesson02']);
  assert.deepEqual(ids('абракадабра'),[]);
  assert.equal(ids('').length,91);
});
