// Integrated application state; existing production keys remain read-only.
export function createAppState(content,simulations,storyEngine,learningEngine){
 const validCase=new Set(simulations.cases.map(x=>x.id)),episodes=new Map(content.episodes.map(e=>[e.id,e]));
 const defaults={theme:"system",readingSize:"normal"};
 // Revision 6.4 revises dialogue and inserts seven paragraphs into the final conversation.
 // Only migrate a known original manuscript. An unknown text must not bypass a scene.
 const revision63=[1070139052,187879426,304507562,1148747704,1399881840,843685183];
 // Same paragraphs as 7.2, with line edits only.
 const revision72=[39362872, 3034255876, 4124286003, 3597258762, 276391261, 1282979974];
 function paragraphFor(ep,p){
  if(typeof p?.body!=="string"||!Number.isInteger(p.paragraph)||p.paragraph<0||p.paragraph>=p.body.split("\n\n").length)return null;
  if(p.body===ep.body)return p.paragraph;
  const i=content.episodes.indexOf(ep);
  let hash=2166136261;
  for(const char of p.body)hash=Math.imul(hash^char.codePointAt(0),16777619)>>>0;
  if(revision72[i]===hash)return p.paragraph;
  if(revision63[i]!==hash)return null;
  return p.paragraph+(i===5&&p.paragraph>35?7:0)
 }
 function clean(raw){
  const r=raw&&typeof raw==="object"?raw:{};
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
  for(const role of ['foot','driver','transfer']){
   const item=r.metro?.[role];
   if(typeof item?.first==='boolean'&&typeof item.last==='boolean'&&Number.isFinite(item.at))metro[role]={first:item.first,last:item.last,at:item.at};
  }
  return {version:1,metro,story,learning,completed,preferences,positions,lastEpisode,roadSound:r.roadSound!==false,roadMotion:typeof r.roadMotion==="boolean"?r.roadMotion:null,
   sceneIds:[...new Set((Array.isArray(r.sceneIds)?r.sceneIds:[]).filter(id=>["yard","photo","belt","cafe","blind","owner","ad","walk","car","recall","report","kitchen","key","metro","bike"].includes(id)))],yardSeen:r.yardSeen===true,repeatYard:r.repeatYard===true};
 }
 function migrate(old,now){
  let story=storyEngine.migrate(old);
  if(story.mode==="live"&&!story.anchor)story=storyEngine.changeMode(story,"live",now);
  return clean({story,learning:learningEngine.migrate(story)});
 }
 function restore(raw,old,now){
  if(raw&&raw.version!==1)throw Error("Unsupported application state version");
  return raw?clean(raw):migrate(old,now);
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
  const learning=content.lessons.slice(0,7).some(l=>l.id===id)?learningEngine.read(s.learning,id,at):s.learning;
  return {...s,story,learning};
 }
 function complete(s,id,result){if(!validCase.has(id)||!result?.correct||result.credit!=="guided-practice-only")return s;return {...s,completed:[...new Set([...s.completed,id])]}}
 return {clean,migrate,restore,resume,position,finish,answer,readLesson,complete};
}
