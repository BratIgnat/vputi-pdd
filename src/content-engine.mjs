// Content Engine 1.0 — pure logic; no DOM, network or storage side effects.
export function createContentEngine(c){
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const groups=["episodes","lessons","questions","messages","assets"],all=new Set(),by={};
  assert(c.schemaVersion===1&&typeof c.contentVersion==="string","Invalid schema/version");
  assert(Number.isInteger(c.chapter?.deadlineMinute)&&c.chapter.deadlineMinute>0,"Invalid deadline");
  for(const g of groups){assert(Array.isArray(c[g]),"Invalid collection "+g);by[g]=new Map();for(const x of c[g]){assert(typeof x.id==="string"&&/^[a-z0-9.]+$/.test(x.id)&&!all.has(x.id),"Duplicate/invalid ID "+x.id);all.add(x.id);by[g].set(x.id,x)}}
  const refs=(ids,g)=>assert(Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(id=>by[g].has(id)),"Broken "+g+" reference");
  const validTime=n=>Number.isInteger(n)&&n>=0&&n<=c.chapter.deadlineMinute;
  c.episodes.forEach((e,i)=>{refs(e.requires,"episodes");refs(e.lessonIds,"lessons");assert(validTime(e.atMinute)&&Number.isInteger(e.day)&&e.day>=1&&e.day<=7&&typeof e.body==="string"&&e.body.trim(),"Invalid episode");assert(e.requires.every(id=>c.episodes.findIndex(x=>x.id===id)<i)&&(!i||c.episodes[i-1].atMinute<=e.atMinute),"Episode order")});
  for(const l of c.lessons){refs(l.requires,"lessons");assert(l.clauses&&l.source?.startsWith("https://")&&l.objective&&l.explanation&&l.reviewStatus,"Incomplete lesson")}
  function dependencies(g,id,stack=new Set()){
    assert(!stack.has(id),"Dependency cycle "+id);
    const next=new Set([...stack,id]), result=new Set();
    for(const parent of by[g].get(id).requires){result.add(parent);for(const a of dependencies(g,parent,next))result.add(a)}
    return result;
  }
  for(const g of ["episodes","lessons"])for(const id of by[g].keys())dependencies(g,id);
  for(const q of c.questions){refs([q.lessonId],"lessons");assert(Array.isArray(q.options)&&q.options.length>=2&&q.options.every(o=>typeof o.id==="string"&&typeof o.text==="string")&&new Set(q.options.map(o=>o.id)).size===q.options.length&&q.options.some(o=>o.id===q.correctOptionId)&&q.feedback,"Invalid question")}
  c.messages.forEach((m,i)=>{refs(m.requires,"episodes");assert(validTime(m.atMinute)&&m.sender&&m.text&&(!i||c.messages[i-1].atMinute<=m.atMinute),"Invalid message")});
  for(const asset of c.assets){
    refs([asset.episodeId],"episodes");
    if(asset.status==="pending"&&asset.src===null)continue;
    assert(asset.status==="ready"&&typeof asset.src==="string"&&asset.src.startsWith("assets/")&&!asset.src.includes("..")&&typeof asset.alt==="string"&&asset.alt.trim(),"Invalid asset");
    const paragraphs=by.episodes.get(asset.episodeId).body.split("\n\n");
    assert(asset.afterParagraph!=="***"&&paragraphs.filter(p=>p===asset.afterParagraph).length===1,"Invalid asset placement "+asset.id);
  }
  refs(c.legacy.read,"episodes");refs(c.legacy.seen,"messages");assert(Array.isArray(c.legacy.yard)&&new Set(c.legacy.yard).size===c.legacy.yard.length,"Invalid legacy tasks");
  const END=c.chapter.deadlineMinute*60000,clamp=n=>Math.min(END,Math.max(0,Number.isFinite(n)?n:0)),distinct=a=>[...new Set(a)],allowed=(a,g)=>distinct(Array.isArray(a)?a.filter(id=>by[g].has(id)):[]);
  const epDeps=new Map(c.episodes.map(e=>[e.id,[...dependencies("episodes",e.id)]]));
  function clean(input){const s=input&&typeof input==="object"?input:{};return {stateVersion:1,mode:s.mode==="live"?"live":"novel",elapsed:clamp(s.elapsed),anchor:Number.isFinite(s.anchor)&&s.anchor>0?s.anchor:0,readIds:allowed(s.readIds,"episodes"),seenIds:allowed(s.seenIds,"messages"),lessonIds:allowed(s.lessonIds,"lessons"),answers:Object.fromEntries(Object.entries(s.answers&&typeof s.answers==="object"?s.answers:{}).filter(([id,opt])=>by.questions.get(id)?.options.some(o=>o.id===opt))),legacyYardIds:distinct(Array.isArray(s.legacyYardIds)?s.legacyYardIds.filter(id=>c.legacy.yard.includes(id)):[])}}
  function migrate(input){const s=input&&typeof input==="object"?input:{},map=(v,ids)=>Array.isArray(v)?v.filter(i=>Number.isInteger(i)&&i>=0&&i<ids.length).map(i=>ids[i]):[];return clean({mode:s.mode,elapsed:s.elapsed,anchor:s.anchor,readIds:map(s.read,c.legacy.read),seenIds:Array.isArray(s.seen)?s.seen.map(id=>typeof id==="string"&&/^m[1-6]$/.test(id)?c.legacy.seen[Number(id.slice(1))-1]:null):[],legacyYardIds:map(s.learn,c.legacy.yard)})}
  const elapsed=(s,now)=>clamp(s.elapsed+(s.mode==="live"&&s.anchor>0&&Number.isFinite(now)?Math.max(0,now-s.anchor):0));
  const availableMessages=(s,now)=>c.messages.filter(m=>m.atMinute*60000<=elapsed(s,now)&&m.requires.every(id=>s.readIds.includes(id)));
  const canRead=(s,id)=>by.episodes.has(id)&&(s.readIds.includes(id)||epDeps.get(id).every(p=>s.readIds.includes(p)));
  const nextEpisode=s=>c.episodes.find(e=>!s.readIds.includes(e.id)&&canRead(s,e.id))??null;
  function markRead(s,id){assert(canRead(s,id),"Episode locked");return clean({...s,readIds:[...s.readIds,id],elapsed:s.mode==="novel"?Math.max(s.elapsed,by.episodes.get(id).atMinute*60000):s.elapsed})}
  function changeMode(s,mode,now){assert(["novel","live"].includes(mode)&&Number.isFinite(now)&&now>0,"Invalid clock/mode");return clean({...s,elapsed:elapsed(s,now),mode,anchor:mode==="live"?now:0})}
  function advance(s){if(s.mode!=="novel")return clean(s);return clean({...s,elapsed:Math.min(END,((Math.floor((s.elapsed/60000+1200)/1440)+1)*1440-1200)*60000)})}
  function answer(s,id,optionId){const q=by.questions.get(id);assert(q?.options.some(o=>o.id===optionId),"Invalid question/option");return {correct:q.correctOptionId===optionId,feedback:q.feedback,state:clean({...s,answers:{...s.answers,[id]:optionId}})}}
  function markLesson(s,id){assert(by.lessons.has(id),"Unknown lesson");return clean({...s,lessonIds:[...s.lessonIds,id]})}
  const markSeen=(s,now)=>clean({...s,seenIds:[...s.seenIds,...availableMessages(s,now).map(m=>m.id)]});
  const progress=s=>({read:s.readIds.length,episodes:c.episodes.length,lessonsRead:s.lessonIds.length,lessons:c.lessons.length,attempted:Object.keys(s.answers).length,correct:Object.entries(s.answers).filter(([id,opt])=>by.questions.get(id)?.correctOptionId===opt).length,questions:c.questions.length,legacyYard:s.legacyYardIds.length});
  return {clean,migrate,elapsed,availableMessages,canRead,nextEpisode,markRead,changeMode,advance,answer,markLesson,markSeen,progress};
}
