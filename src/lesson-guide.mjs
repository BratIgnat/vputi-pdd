import {chapters} from '../content/chapters.mjs?v=book-16-1';

const normalize=text=>text.toLowerCase().replaceAll('ё','е').trim();
const number=/^\d+(?:\.\d+)*(?:\(\d+\)|¹)?$/;
const rule=/\d+(?:\.\d+)*(?:\(\d+\)|¹)?/g;
const labels={
  pdd:'ПДД · пункт',sign:'Знак или табличка · приложение 1',
  marking:'Разметка · приложение 2',fault:'Перечень неисправностей',
  basics:'Основные положения',article:'Статья закона',order:'Приказ № 220н · приложение 2',
  unknown:'Тип ссылки не уточнён'
};

// These mixed lists lack headings. Use only the distinctions supported by
// the lesson itself, leaving unqualified numbers out of exact PDD searches.
const mixed={
  's01.ch09.lesson01':{'3.28':'sign','1.10':'marking'},
  's01.ch09.lesson02':{'3.27':'sign','1.4':'marking'},
  's01.ch10.lesson01':{'5.1':'unknown','5.3':'unknown'}
};

function references(lesson){
  const refs=[];
  let type='pdd',law='';
  for(const part of lesson.clauses.split(/[,;]|\.\s+(?=приложение)/i)){
    const text=normalize(part);
    if(/приказ/.test(text))type='order';
    else if(/пдд/.test(text))type='pdd';
    else if(type==='order'&&text.startsWith('прил'))continue;
    else if(/приложение 1|знак|табличка/.test(text))type='sign';
    else if(/приложение 2|разметка/.test(text))type='marking';
    else if(/перечень/.test(text))type='fault';
    else if(/основные положения/.test(text))type='basics';
    else if(/ст\./.test(text)){
      type='article';
      law=part.match(/\d+-ФЗ|ГК РФ|КоАП РФ|УК РФ|ОСАГО/i)?.[0]??'';
    }
    if(type==='order'&&!text.startsWith('пп.'))continue;
    const body=text.replace(/приложение [12]\s*·|\d+-фз/g,'');
    const values=(type==='article'?body.split(/\s+п\.\s*/)[0]:body).match(rule)??[];
    for(const value of values){
      const kind=mixed[lesson.id]?.[value]??type;
      const label=kind==='article'&&law?'Статья · '+law:labels[kind];
      refs.push({value,kind,label});
    }
    if(type==='order'){
      const range=body.match(/(\d+)[–-](\d+)/);
      if(range)for(let n=Number(range[1])+1;n<Number(range[2]);n++)refs.push({value:String(n),kind:type,label:labels[type]});
    }
    // Only expand ranges with an identical prefix. Mixed depths are ambiguous.
    const range=body.match(/(\d+(?:\.\d+)*)\.(\d+)[–-]\1\.(\d+)/);
    if(range){
      const [,prefix,first,last]=range;
      for(let n=Number(first)+1;n<Number(last);n++)refs.push({value:prefix+'.'+n,kind:type,label:labels[type]});
    }
  }
  return refs;
}

function parseQuery(input){
  const text=normalize(input).replace(/^пдд\s+(?=пункт|п\.)/,'');
  const prefix=text.match(/^(пдд|пункт|п\.|знак|табличка|разметка|перечень|статья|ст\.|приложение [12])\s*(?=\d)/);
  const types={'пдд':'pdd','пункт':'pdd','п.':'pdd','знак':'sign','табличка':'sign','разметка':'marking',
    'перечень':'fault','статья':'article','ст.':'article','приложение 1':'sign','приложение 2':'marking'};
  const words=(prefix?text.slice(prefix[0].length):text).split(/\s+/).filter(Boolean);
  return {words,kind:types[prefix?.[1]]};
}

function matchingRefs(lesson,word,kind){
  return references(lesson).filter(r=>r.value===word&&(!kind||r.kind===kind));
}

export function referenceLabels(lesson,input){
  const {words,kind}=parseQuery(input);
  return words.filter(w=>number.test(w)).flatMap(w=>
    matchingRefs(lesson,w,kind).map(r=>r.label+' · '+r.value));
}

export function searchLessons(lessons,input){
  const {words,kind}=parseQuery(input);
  if(!words.length)return lessons;
  const matches=[];
  const terms=words.map(w=>({
    word:w,
    stem:w.length>=4?w.replace(/(?:ая|ые|ой|ую|ое|ий|ый|е|и|а|у|я|ы)$/,''):w
  }));
  for(const lesson of lessons){
    const text=normalize([lesson.title,lesson.objective,lesson.explanation,lesson.clauses].join(' '));
    if(terms.every(({word,stem})=>number.test(word)?matchingRefs(lesson,word,kind).length>0:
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
