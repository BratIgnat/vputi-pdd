import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chapters} from '../content/chapters.mjs';
import {chapterLabel,searchLessons,referenceLabels} from '../src/lesson-guide.mjs';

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

test('PDD queries distinguish articles, appendices and the fault list',()=>{
  const rules=['s01.ch07.lesson03','s01.ch10.lesson04'];
  assert.deepEqual(ids('пункт 11.1'),rules);
  assert.deepEqual(ids('ПДД 11.1'),rules);
  assert.equal(ids('11.1').length,5);
  assert.deepEqual(ids('пункт 2.4'),[]);
  assert.deepEqual(ids('2.4'),['s01.ch03.lesson04']);
  assert.deepEqual(ids('знак 2.4'),['s01.ch03.lesson04']);
  assert.deepEqual(ids('приложение 1 2.4'),ids('знак 2.4'));
  assert.deepEqual(ids('приложение 2 1.4'),['s01.ch09.lesson02']);
  assert.deepEqual(ids('ст. 11.1'),['s01.ch14.lesson04','s01.ch15.lesson02','s01.ch16.lesson04']);
  assert.deepEqual(ids('перечень 5.3'),['s01.ch12.lesson02']);
  assert.ok(!ids('пункт 5.3').includes('s01.ch12.lesson02'));
  assert.ok(!ids('пункт 5.3').includes('s01.ch10.lesson01'));
  assert.deepEqual(ids('ПДД 2.6.1'),['s01.ch14.lesson04','s01.ch15.lesson02','s01.ch16.lesson04']);
  assert.deepEqual(ids('ПДД 2.1.1'),['s01.ch02.lesson02','s01.ch13.lesson01']);
  assert.deepEqual(ids('ПДД 1.5'),['s01.ch01.lesson06','s01.ch01.lesson08']);
  assert.deepEqual(ids('разметка 1.5'),['s01.ch03.lesson03','s01.ch03.lesson04']);
  assert.deepEqual(ids('пункт 11.2'),['s01.ch07.lesson03']);
  assert.deepEqual(ids('пункт 8.4 слепая зона'),['s01.ch04.lesson02']);
  assert.deepEqual(ids('ПДД пункт 11.1'),rules);
  assert.deepEqual(ids('ст. 1'),[]);
  assert.deepEqual(ids('пункт 4'),[]);
  assert.ok(ids('4').includes('s01.ch14.lesson03'));
  const labels=query=>searchLessons(lessons,query).flatMap(l=>referenceLabels(l,query));
  assert.deepEqual(labels('2.4'),['Знак или табличка · приложение 1 · 2.4']);
  assert.equal(labels('11.1').filter(x=>x.startsWith('Статья')).length,3);
  assert.equal(labels('11.1').filter(x=>x.startsWith('ПДД')).length,2);
  assert.deepEqual(labels('5.3'),['Тип ссылки не уточнён · 5.3','Перечень неисправностей · 5.3']);
  assert.ok(labels('1.4').some(x=>x.startsWith('Разметка')));
  assert.ok(labels('4').some(x=>x.startsWith('Приказ № 220н')));
  assert.deepEqual(ids('пункт 2.6'),['s01.ch14.lesson02','s01.ch14.lesson05','s01.ch15.lesson01','s01.ch15.lesson02']);
  assert.deepEqual(ids('ПДД 4.2.2'),[]);
  assert.deepEqual(ids('знак 4.2.2'),['s01.ch03.lesson04']);
});
