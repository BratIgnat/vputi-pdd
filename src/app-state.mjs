import {chapters} from '../content/chapters.mjs';

export function createAppState(content,simulations,storyEngine,learningEngine,course){
 const chapterId=content.chapter.id, entry=chapters[chapterId]??{};
 const storageKey=entry.storageKey??'vp_app_30:'+chapterId;
 const validScenes=new Set([...(course?.scenes??[]).map(row=>row[0]),...(entry.legacyScenes??[])]);
 if(course && course.chapterId!==chapterId)throw Error('Wrong chapter course');
 const validCase=new Set(simulations.cases.map(x=>x.id)),episodes=new Map(content.episodes.map(e=>[e.id,e]));
 const defaults={theme:"system",readingSize:"normal"};
 // Revision 6.4 revises dialogue and inserts seven paragraphs into the final conversation.
 // Only migrate a known original manuscript. An unknown text must not bypass a scene.
 const revision63=[1070139052,187879426,304507562,1148747704,1399881840,843685183];
 // Same paragraphs as 7.2, with line edits only.
 const revision72=[39362872, 3034255876, 4124286003, 3597258762, 276391261, 1282979974];
 function manuscriptHash(body){
  let hash=2166136261;
  for(const char of body)hash=Math.imul(hash^char.codePointAt(0),16777619)>>>0;
  return hash;
 }
 function paragraphFor(ep,p){
  if(typeof p?.body!=="string"||!Number.isInteger(p.paragraph)||p.paragraph<0||p.paragraph>=p.body.split("\n\n").length)return null;
  if(p.body===ep.body)return p.paragraph;
  const revision=ep.bookmarkRevision;
  if(!entry.legacyKey&&!revision)return null;
  const hash=manuscriptHash(p.body);
  if(revision){
   // Only the reviewed pair of texts is eligible. Offsets refer to old paragraph numbers.
   if(hash!==revision.from||manuscriptHash(ep.body)!==revision.to)return null;
   let paragraph=p.paragraph;
   for(const [at,count] of revision.insertions??[])if(p.paragraph>=at)paragraph+=count;
   return paragraph;
  }
  const i=content.episodes.indexOf(ep);
  if(revision72[i]===hash)return p.paragraph;
  if(revision63[i]!==hash)return null;
  return p.paragraph+(i===5&&p.paragraph>35?7:0)
 }
 function clean(raw){
  const r=raw&&typeof raw==="object"?raw:{};
  if(r.chapterId && r.chapterId!==chapterId || r.course?.chapterId && r.course.chapterId!==chapterId)
   throw Error('Wrong chapter save');
  const story=storyEngine.clean(r.story), learning=learningEngine.clean(r.learning);
  const completed=[...new Set((Array.isArray(r.completed)?r.completed:[]).filter(id=>validCase.has(id)))];
  const preferences={theme:["light","dark","system"].includes(r.preferences?.theme)?r.preferences.theme:defaults.theme,readingSize:["small","normal","large","xlarge"].includes(r.preferences?.readingSize)?r.preferences.readingSize:defaults.readingSize};
  const positions={};
  if(r.positions&&typeof r.positions==="object")for(const [id,p] of Object.entries(r.positions)){
   const ep=episodes.get(id);if(!ep)continue;
   const paragraph=paragraphFor(ep,p);
   if(paragraph!==null&&paragraph<ep.body.split("\n\n").length)positions[id]={body:ep.body,paragraph};
  }
  const lastEpisode=episodes.has(r.lastEpisode)&&storyEngine.canRead(story,r.lastEpisode)?r.lastEpisode:null;
  const metro={};
  if(entry.legacyKey)for(const role of ['foot','driver','transfer']){
   const item=r.metro?.[role];
   if(typeof item?.first==='boolean'&&typeof item.last==='boolean'&&Number.isFinite(item.at))metro[role]={first:item.first,last:item.last,at:item.at};
  }
  const state={version:1,chapterId,metro,story,learning,completed,preferences,positions,lastEpisode,roadSound:r.roadSound!==false,roadMotion:typeof r.roadMotion==="boolean"?r.roadMotion:null,
   sceneIds:[...new Set((Array.isArray(r.sceneIds)?r.sceneIds:[]).filter(id=>validScenes.has(id)))],
   yardSeen:!!entry.legacyKey&&r.yardSeen===true,repeatYard:!!entry.legacyKey&&r.repeatYard===true};
  if(course)state.course=course.restoreCourse(r.course);
  return state;
 }
 function migrate(old,now){
  let story=storyEngine.migrate(entry.legacyKey?old:null);
  if(story.mode==="live"&&!story.anchor)story=storyEngine.changeMode(story,"live",now);
  return clean({story,learning:learningEngine.migrate(story)});
 }
 function restore(raw,old,now){
  if(raw&&raw.version!==1)throw Error("Unsupported application state version");
  if(raw&&!entry.legacyKey&&!raw.chapterId&&!raw.course?.chapterId)throw Error('Missing chapter ID');
  return raw?clean(raw):migrate(old,now);
 }
 // Only the original chapter owns the untagged v1 profile. Upgrade in place on the next save.
 function load(storage,now,prefix=''){
  const saved=storage.getItem(prefix?prefix+chapterId:storageKey);
  if(saved!==null){
   const raw=JSON.parse(saved);
   if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid save');
   return restore(raw,null,now);
  }
  const old=!prefix&&entry.legacyKey?JSON.parse(storage.getItem(entry.legacyKey)):null;
  return restore(null,old,now);
 }
 function save(storage,state,prefix=''){
  if(state.chapterId!==chapterId||state.course?.chapterId&&state.course.chapterId!==chapterId)
   throw Error('Wrong chapter save');
  storage.setItem(prefix?prefix+chapterId:storageKey,JSON.stringify(state));
 }
 function resume(s){const id=s.lastEpisode;if(id&&!s.story.readIds.includes(id)&&storyEngine.canRead(s.story,id))return episodes.get(id);return storyEngine.nextEpisode(s.story)}
 function position(s,id,paragraph){
  const ep=episodes.get(id);if(!ep||!storyEngine.canRead(s.story,id)||!Number.isInteger(paragraph)||paragraph<0||paragraph>=ep.body.split("\n\n").length)return s;
  return {...s,lastEpisode:id,positions:{...s.positions,[id]:{body:ep.body,paragraph}}};
 }
 function finish(s,id){return {...s,story:storyEngine.markRead(s.story,id),lastEpisode:s.lastEpisode===id?null:s.lastEpisode}}
 function answer(s,id,opt,at,mode){
  const learned=learningEngine.answer(s.learning,id,opt,at,mode),story=storyEngine.answer(s.story,id,opt);
  return {state:{...s,story:story.state,learning:learned.state},correct:learned.correct,credited:learned.credited,feedback:learned.feedback};
 }
 function readLesson(s,id,at){
  const story=storyEngine.markLesson(s.story,id);
  const learning=learningEngine.hasUnit(id)?learningEngine.read(s.learning,id,at):s.learning;
  return {...s,story,learning};
 }
 function complete(s,id,result){if(!validCase.has(id)||!result?.correct||result.credit!=="guided-practice-only")return s;return {...s,completed:[...new Set([...s.completed,id])]}}
 return {clean,migrate,restore,storageKey,load,save,resume,position,finish,answer,readLesson,complete};
}
