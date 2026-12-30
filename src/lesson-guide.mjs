import {chapters} from '../content/chapters.mjs?v=book-16-1';

const normalize=text=>text.toLowerCase().replaceAll('ё','е').trim();
const number=/^\d+(?:\.\d+)*(?:\(\d+\)|¹)?$/;
const rule=/\d+(?:\.\d+)+(?:\(\d+\)|¹)?/g;

function hasClause(clauses,query){
  if(clauses.match(rule)?.includes(query)||clauses.split(',')[0].trim()===query)return true;
  // Only expand ranges with a shared prefix, e.g. 6.13–6.15.
  for(const range of clauses.matchAll(/(\d+(?:\.\d+)*)\.(\d+)[–-]\1\.(\d+)/g)){
    const [,prefix,first,last]=range;
    if(query.startsWith(prefix+'.')&&/^\d+$/.test(query.slice(prefix.length+1))){
      const n=Number(query.slice(prefix.length+1));
      if(n>=Number(first)&&n<=Number(last))return true;
    }
  }
  return false;
}

export function searchLessons(lessons,input){
  const words=normalize(input).replace(/^(?:пункт|п\.|пдд)\s*/,'').split(/\s+/).filter(Boolean);
  if(!words.length)return lessons;
  const matches=[];
  const terms=words.map(w=>({
    word:w,
    stem:w.length>=4?w.replace(/(?:ая|ые|ой|ую|ое|ий|ый|е|и|а|у|я|ы)$/,''):w
  }));
  for(const lesson of lessons){
    const text=normalize([lesson.title,lesson.objective,lesson.explanation,lesson.clauses].join(' '));
    if(terms.every(({word,stem})=>number.test(word)?hasClause(lesson.clauses,word):
      text.includes(word)||text.includes(stem))){
      matches.push(lesson);
    }
  }
  const phrase=words.join(' ');
  return matches.sort((a,b)=>Number(normalize(b.title).includes(phrase))-Number(normalize(a.title).includes(phrase)));
}

export function chapterLabel(id){
  const key=id.split('.').slice(0,2).join('.');
  return 'Глава '+Number(key.slice(-2))+' · '+chapters[key].title;
}

let index;
export async function lessonIndex(){
  if(!index){
    const response=await fetch(new URL('../content/lesson-index.json',import.meta.url),{cache:'no-cache'});
    if(!response.ok)throw Error('Lesson index unavailable');
    index=await response.json();
  }
  return index;
}
