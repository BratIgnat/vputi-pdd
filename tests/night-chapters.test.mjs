import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chapters,loadChapter} from '../src/chapter-registry.mjs';

const read = async url => JSON.parse(await readFile(url,'utf8'));
const number = n => String(n).padStart(2,'0');
const id = n => 's01.ch'+number(n);

test('Route B · текст, позиции и учебные материалы совпадают с рукописями',async()=>{
  const profiles=new Set();
  for(let n=3;n<=16;n++){
    const entry=chapters[id(n)];
    assert.equal(entry.localOnly,true);
    assert.ok(entry.testProfile && !profiles.has(entry.testProfile));
    profiles.add(entry.testProfile);
    const {content,course,points}=await loadChapter(id(n),read);
    const manuscript=await readFile(new URL('../docs/chapter-'+number(n)+'/manuscript.md',import.meta.url),'utf8');
    const [title,...parts]=manuscript.trim().replaceAll('\r','').split('\n## ');
    assert.equal(title.trim(),'# '+content.chapter.title);
    assert.equal(parts.length,content.episodes.length);
    const art=[],choices=[];
    for(const [index,part] of parts.entries()){
      const episode=content.episodes[index];
      const [heading,...blocks]=part.trim().split('\n\n');
      assert.equal(heading,episode.title);
      const paragraphs=[];
      for(const block of blocks){
        const marker=block.match(/^\*(Кадр|Выбор) (\d+)\*$/);
        if(!marker){paragraphs.push(block);continue}
        const [,type,key]=marker;
        if(type==='Кадр')art.push([episode.id,paragraphs.at(-1),Number(key)]);
        else choices.push([episode.id,paragraphs.length-1,id(n)+'.q'+number(key)]);
      }
      assert.equal(episode.body,paragraphs.join('\n\n'),episode.id);
    }
    assert.deepEqual(art,content.assets.map((a,i)=>[a.episodeId,a.afterParagraph,i+1]),id(n));
    assert.deepEqual(choices,points.map(p=>[p.ep,p.paragraph,p.question.id]),id(n));
    assert.ok(points.every(p=>p.followUp));
    assert.equal(course.diagrams.length,course.size);
    const reviews=content.questions.filter(q=>q.reviewDays);
    assert.deepEqual(new Set(reviews.map(q=>q.reviewDays)),new Set([1,3,7]));
    for(const point of points){
      assert.ok(reviews.some(q=>q.lessonId===point.question.lessonId),point.id);
      assert.ok(course.quiz.some(q=>q[6]===point.id),point.id);
    }
    for(const path of [...course.diagrams,...points.map(p=>p.question.diagram)]){
      assert.ok(path.startsWith('assets/chapter-'+number(n)+'/'),path);
      const svg=await readFile(new URL('../'+path,import.meta.url),'utf8');
      assert.ok(/<svg\b[^>]*viewBox=/.test(svg),path);
    }
  }
});

test('Билеты · прерывание, пересдача, порядок и отдельная первая попытка',async()=>{
  const {course}=await loadChapter(id(16),read);
  assert.equal(course.tickets.length,2);
  const old=course.restoreCourse();
  delete old.tickets;
  const s=course.restoreCourse(old);
  const [first,second]=course.tickets;
  const state=s.tickets[first.chapterId];
  const order=first.choiceOrder(state,false);
  assert.equal(first.size,20);
  assert.equal(second.size,20);
  assert.equal(new Set([...first.quiz,...second.quiz].map(row=>row[0])).size,40);
  for(let i=0;i<20;i++)first.submit(state,2,false,1);
  assert.equal(first.submit(state,1,false,1),false);
  assert.ok(first.retryExam(state));
  assert.notDeepEqual(first.choiceOrder(state,false),order);
  for(let i=0;i<7;i++)first.submit(state,1,false,2);
  const restored=course.restoreCourse(s);
  assert.deepEqual(restored.tickets[first.chapterId].firstExam,Array(20).fill(2));
  assert.deepEqual(restored.tickets[first.chapterId].exam,Array(7).fill(1));
  assert.deepEqual(restored.tickets[second.chapterId].exam,[]);
  delete restored.tickets;
  assert.deepEqual(restored,old);
});
