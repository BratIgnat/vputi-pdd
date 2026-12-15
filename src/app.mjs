import {renderScene} from "./chapter-scenes.mjs";
const yardEpisode="s01.ch01.ep02",approach="Они остановились перед выездом из двора.";
import {createContentEngine} from "./content-engine.mjs";
import {createLearningEngine} from "./learning-engine.mjs";
import {createSimulationEngine} from "./simulation-engine.mjs";
import {sceneSVG} from "./simulation-renderer.mjs";
import {createAppState} from "./app-state.mjs?v=31";
const view=document.querySelector("#view"),nav=document.querySelector("#nav"),header=document.querySelector("#header"),storage=document.querySelector("#storage");
const node=(tag,text,parent=view,cls="")=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;parent.append(el);return el};
const button=(text,fn,parent=view,kind="",disabled=false)=>{const b=node("button",text,parent,"vp-btn "+kind);b.type="button";b.disabled=disabled;b.onclick=fn;return b};
const section=(parent=view)=>node("section",undefined,parent,"app-section");
const primary="vp-btn--primary vp-btn--full",quiet="vp-btn--quiet",key="vp_app_30";
const icons={today:'<path d="M3 10 12 3l9 7v11h-7v-7h-4v7H3z"/>',story:'<path d="M12 5c-3-3-6-3-9-2v16c4-1 7 0 9 2 2-2 5-3 9-2V3c-3-1-6-1-9 2v16"/>',practice:'<path d="M6 22 10 2m4 0 4 20m-6-4v-3m0-4V8m0-4V2"/>',progress:'<path d="M3 20h18M6 16v-4m6 4V8m6 8V4"/>'};
const labels={unseen:"Не изучено",introduced:"Знакомство",understood:"Предварительное понимание",applied:"Предварительное применение",retained:"Предварительное закрепление"};
const tg=window.Telegram?.WebApp;
function safeAreas(){const a=tg?.contentSafeAreaInset;for(const k of ["top","bottom"])document.documentElement.style.setProperty("--tg-content-safe-area-inset-"+k,Math.max(0,Number(a?.[k])||0)+"px")}
try{tg?.ready();tg?.expand();safeAreas();tg?.onEvent?.("contentSafeAreaChanged",safeAreas);tg?.onEvent?.("safeAreaChanged",safeAreas)}catch{}
const load=async path=>{const r=await fetch(path,{cache:"no-cache"});if(!r.ok)throw Error("HTTP "+r.status+" · "+path);return r.json()};
try{
 const [c,d]=await Promise.all([load("./content/chapter-01.json"),load("./content/simulations-01.json")]);
 const story=createContentEngine(c),learning=createLearningEngine(c),sim=createSimulationEngine(d,c),store=createAppState(c,d,story,learning);
 let state,storageBlocked=false,storageMessage="",raw=null,legacy=null;
 try{const a=localStorage.getItem(key),b=localStorage.getItem("vp_living_20");if(a!==null)raw=JSON.parse(a);if(b!==null)legacy=JSON.parse(b)}catch{storageBlocked=true;storageMessage="Не удалось прочитать сохранение. Работаем в памяти, не перезаписывая данные."}
 state=store.restore(raw,legacy,Date.now());
 let page="today",epId=null,lessonId=null,labId=null,caseIndex=0,selection=[],feedback=null,questionIndex=0,reviewItem=null,reviewFeedback=null,scrollTimer=null,restoring=false,settingsFromReader=false;
 const parents={scenes:"today",reader:"story",calendar:"story",messages:"story",lesson:"practice",question:"lesson",labs:"practice",lab:"labs",review:"practice",settings:"today"};
 const active=()=>({scenes:"today",reader:"story",calendar:"story",messages:"story",lesson:"practice",question:"practice",labs:"practice",lab:"practice",review:"practice",settings:"today"})[page]||page;
 const now=()=>Date.now(),report=()=>learning.derive(state.learning,now());
 function save(){if(!storageBlocked){try{localStorage.setItem(key,JSON.stringify(state));storageMessage=""}catch{storageMessage="Хранилище недоступно. Новый прогресс пока только в памяти."}}storage.textContent=storageMessage}
 function apply(){const pref=state.preferences;if(pref.theme==="system")delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=pref.theme;document.documentElement.dataset.readingSize=pref.readingSize}
 function action(fn){try{fn();save();render()}catch(err){storage.textContent="Действие не выполнено: "+err.message}}
 function recordPosition(){if(page!=="reader"||restoring||!epId||document.querySelector("dialog.yard[open]"))return;const ps=[...view.querySelectorAll("[data-paragraph]")];if(!ps.length)return;const target=ps.find(el=>el.getBoundingClientRect().bottom>24)||ps.at(-1);state=store.position(state,epId,+target.dataset.paragraph);save()}
 window.addEventListener("scroll",()=>{if(page==="reader"&&!restoring){clearTimeout(scrollTimer);scrollTimer=setTimeout(recordPosition,220)}},{passive:true});
 window.addEventListener("pagehide",recordPosition);
 function go(p){recordPosition();if(p==="settings")settingsFromReader=page==="reader";page=p;selection=[];feedback=null;if(p==="review"){reviewItem=null;reviewFeedback=null}renderAtTop()}
 function renderAtTop(){render();window.scrollTo(0,0);view.focus({preventScroll:true})}
 function back(){
  const scene=document.querySelector("dialog.yard[open]");
  if(scene){scene.close();return}
  if(page==="settings"&&settingsFromReader){openEpisode(epId);return}
  go(parents[page]||"today")
 }
 try{tg?.BackButton?.onClick(back)}catch{}
 function openEpisode(id){if(!story.canRead(state.story,id))return;recordPosition();epId=id;const pos=state.positions[id]?.paragraph||0;state=store.position(state,id,pos);save();page="reader";restoring=true;render();view.focus({preventScroll:true});requestAnimationFrame(()=>{if(pos>0)(view.querySelector('[data-paragraph="'+pos+'"]')||view.querySelector(".yard-entry"))?.scrollIntoView({block:"start"});else window.scrollTo(0,0);requestAnimationFrame(()=>{restoring=false})})}
 function finishEpisode(){
  state=store.finish(state,epId);save();page="story";renderAtTop();
 }
 const chapterScenes=[
  ['ad','Воскресенье','Объявление отца','Открыть объявление'],
  ['walk','Понедельник','Пешеход у выезда','Сесть за руль'],
  ['car','Понедельник','Рыжая машина','А если бы отец выехал раньше?'],
  ['recall','Вторник','Расписание автошколы','Посмотреть расписание'],
  ['report','Среда','Строка № 17','Изучить отчёт'],
  ['kitchen','Четверг','Лиза на кухне','Приподнять тарелку'],
  ['key','Пятница','Второй ключ','Прочитать сообщение от отца'],
  ['bike','Суббота','Последний выезд','Проводить машину взглядом']
 ];
 const byScene=new Map(chapterScenes.map(x=>[x[0],x]));
 const points=[
  [0,'Он открыл объявление. Отец снизил','ad',true],
  [1,'Они остановились перед выездом из двора.','walk',true],
  [2,'На лестнице Макс остановился и сфотографировал','recall',false],
  [3,'Макс придвинул к себе верхний лист.','report',false],
  [4,'Она сняла тарелку. Суп был холодный.','kitchen',true],
  [5,'Они выехали со двора.','bike',true]
 ].map(([ep,prefix,id,before])=>({ep:c.episodes[ep].id,prefix,id,before}));
 const hasScene=id=>state.sceneIds.includes(id)||(id==="walk"&&state.yardSeen);
 function launchScene(id,test=false,index=0){
  if(document.querySelector('dialog.yard[open]'))return;
  const from=page,episode=epId;
  if(!test)recordPosition();
  clearTimeout(scrollTimer);
  const title=byScene.get(id)?.[2]||"До субботы";
  const dialog=node("dialog",undefined,document.body,"yard autumn");
  dialog.setAttribute("aria-label",title);
  dialog.addEventListener("close",()=>{
   const done=dialog.returnValue==="done";
   dialog.querySelector('video')?.pause();
   dialog.remove();
   if(!parents[page])try{tg?.BackButton?.hide()}catch{}
   if(test||!done||from!==page||episode!==epId)return;
   state={...state,sceneIds:[...new Set([...state.sceneIds,id])],yardSeen:state.yardSeen||id==="walk"};
   if(id==="car"||id==="key"){finishEpisode();return}
   const block=points.find(p=>p.id===id);
   const target=index+(block.before?0:1);
   state=store.position(state,epId,target);save();render();
   const anchor=view.querySelector('[data-paragraph="'+target+'"]');
   if(anchor){anchor.tabIndex=-1;anchor.focus({preventScroll:true});anchor.scrollIntoView({block:'start'})}
  },{once:true});
  if(id==="film"){
   const line=node('div',undefined,dialog,'yard-bar');
   button('‹ Назад',()=>dialog.close(),line,quiet);node('span','00:44',line,'vp-meta');
   node('h2','До субботы',dialog);
   const video=node('video',undefined,dialog);video.controls=true;video.playsInline=true;
   video.poster='./assets/chapter-01/inside-the-focus.webp';video.src='./assets/autumn/autumn.mp4';
   video.setAttribute('aria-label','Первая глава · две сцены во дворе');
   dialog.showModal();video.play().catch(()=>{});
  }else{
   dialog.showModal();
   try{
    renderScene(dialog,{
     id,test,sound:state.roadSound,motion:state.roadMotion,large:['large','xlarge'].includes(state.preferences.readingSize),
     onSound(enabled){state={...state,roadSound:enabled};save()},
     onMotion(enabled){state={...state,roadMotion:enabled};save()},
     onWalk(ok){if(!test){state={...state,repeatYard:!ok};save()}},
     onCar(ok){if(!test){const r=store.answer(state,"s01.ch01.q10",ok?"opt2":"opt1",now(),"practice");state=r.state;save()}}
    })
   }catch(error){dialog.close();storage.textContent='Не удалось открыть сцену. Обновите страницу и попробуйте ещё раз.';console.error(error);return}
  }
  try{tg?.BackButton?.show()}catch{}
 }
 function storyGate(parent,id,index,ep){
  const done=hasScene(id)||state.story.readIds.includes(ep.id);
  const row=byScene.get(id);
  const trigger=button(done?'Повторить · '+row[2]:row[3],()=>launchScene(id,false,index),parent,(done?quiet:primary)+' yard-entry');
  if(!done)trigger.dataset.paragraph=index;
  return !done
 }
 function runYard(){launchScene('walk',false,c.episodes[1].body.split("\n\n").findIndex(p=>p.startsWith(approach)))}

 function openLesson(id){lessonId=id;questionIndex=0;go("lesson")}
 function openLab(id){labId=id;caseIndex=0;go("lab")}
 const head=(title,kicker)=>{if(kicker)node("p",kicker,view,"vp-kicker");node("h2",title)};
 const backLink=(text,fn=back)=>button("‹ "+text,fn,view,quiet+" app-back");
 function timeInfo(){const ms=story.elapsed(state.story,now()),mins=Math.ceil((c.chapter.deadlineMinute*60000-ms)/60000),day=Math.min(7,Math.floor((ms/60000+1200)/1440)+1);return {day,mins,label:mins===0?"Время встречи наступило":mins>=1440?"До субботы — "+Math.floor(mins/1440)+" дн. "+Math.floor(mins%1440/60)+" ч.":mins>=60?"До встречи — "+Math.floor(mins/60)+" ч. "+mins%60+" мин.":"До встречи — "+mins+" мин."}}
 function addIllustration(asset,article){
  const figure=node("figure",undefined,article);
  const img=node("img",undefined,figure,"vp-media");
  img.alt=asset.alt;img.width=1280;img.height=720;img.loading="lazy";img.decoding="async";
  img.addEventListener("error",()=>figure.remove(),{once:true});
  img.src=asset.src;
 }
 function choiceUI(opts,multi,onSubmit,selected=[]){let picks=[...selected];const box=node("div",undefined,view,"app-options");for(const o of opts){const l=node("label",undefined,box,"vp-label");const input=node("input",undefined,l);input.type=multi?"checkbox":"radio";input.name="choices";input.checked=picks.includes(o.id);input.onchange=()=>{picks=multi?(input.checked?[...picks,o.id]:picks.filter(x=>x!==o.id)):[o.id];submit.disabled=!picks.length};node("span",o.label??o.text,l)}const submit=button("Проверить",()=>onSubmit(picks),view,primary,!picks.length)}
 function showFeedback(r,correctText){const f=node("section",undefined,view,"vp-feedback "+(r.correct?"":"vp-feedback--error"));f.id="feedback";f.tabIndex=-1;node("strong",r.correct?"Верно.":"Разберём ситуацию.",f);node("p",r.feedback,f);if(!r.correct&&correctText)node("p","Правильный ответ: "+correctText,f);return f}
 function render(){
 apply();view.replaceChildren();header.replaceChildren();nav.replaceChildren();nav.hidden=page==="reader";nav.classList.add("app-tabs");
 node("div","В пути.",header,"brand");if(page!=="reader")button("Настройки",()=>go("settings"),header,quiet,page==="settings");
 try{parents[page]?tg?.BackButton?.show():tg?.BackButton?.hide()}catch{}
 for(const [id,title] of [["today","Сегодня"],["story","История"],["practice","Практика"],["progress","Прогресс"]]){const b=node("button",undefined,nav);b.type="button";b.innerHTML='<svg class="app-icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg>';node("span",title,b);if(active()===id)b.setAttribute("aria-current","page");b.onclick=()=>go(id)}
 if(page==="today"){
 const t=timeInfo(),meta=node("div",undefined,view,"app-deadline");node("span","Глава I · День "+t.day,meta,"vp-kicker").id="story-day";const deadline=node("span",t.label,meta,"vp-meta");deadline.id="deadline";
 if(story.canRead(state.story,yardEpisode))button(state.repeatYard?"Повторить · пешеход у выезда":"Зимняя резина · за руль",()=>{openEpisode(yardEpisode);runYard(false)},view,quiet);
 const ep=store.resume(state);if(ep){const cover=node("section",undefined,view,"app-cover");
 const hero=node("img",undefined,cover,"release-cover");
 const art=c.assets.find(x=>x.episodeId===ep.id&&x.status==="ready");
 hero.src=art?.src||(ep.id===c.episodes[5].id?"./assets/autumn/sat.webp":"./assets/autumn/emptyMon.webp");
 hero.alt=art?.alt||"Осенний двор";hero.width=1280;hero.height=720;node("p","До субботы",cover,"vp-meta");node("h1",ep.title,cover);node("p",ep.body.split("\n\n")[0],cover);button("Продолжить чтение",()=>openEpisode(ep.id),view,primary)}else{node("h1","До субботы");node("p","Глава прочитана.");button("К оглавлению",()=>go("story"),view,primary)}
 const tools=node('div',undefined,view,'release-buttons');
 button('Все сцены',()=>go('scenes'),tools);
 button('Видео · 44 с',()=>launchScene('film',true),tools);
 const ms=story.availableMessages(state.story,now()),unread=ms.filter(m=>!state.story.seenIds.includes(m.id));const msg=section();node("h3","Переписка",msg);if(ms.length){const m=ms.at(-1);node("span",m.sender+" · "+m.stamp,msg,"vp-meta");node("p",m.text,msg)}else node("p","Пока нет сообщений.",msg);button(unread.length?"Новые сообщения: "+unread.length:"Открыть архив",()=>go("messages"),msg);
 const practice=section();node("h3","Сегодня в практике",practice);const q=report().reviewQueue;node("p",q.length?"Темы на повторение: "+q.length:"Можно изучить новую тему или открыть лабораторию.",practice);button(q.length?"К повторению":"К практике",()=>go(q.length?"review":"practice"),practice);button("Сюжетный календарь",()=>go("calendar"),view,quiet);
 }else if(page==="scenes"){
 backLink("Сегодня");head("Все сцены","До субботы · 3.1");
 node("p","Можно открыть любую сцену. Ответы здесь не меняют прогресс чтения и занятий.",view,"vp-meta");
 const list=node("div",undefined,view,"scene-list");
 for(const [id,day,label] of chapterScenes){
  const b=button("",()=>launchScene(id,true),list,"scene-jump");
  node("span",day,b,"vp-meta");node("strong",label,b);node("span","›",b).setAttribute("aria-hidden","true")
 }
 button("Смотреть видео · 44 секунды",()=>launchScene("film",true),view,primary);
 }else if(page==="story"){
 head(c.chapter.title,"Глава I");for(const ep of c.episodes){const row=section();node("span","День "+ep.day+" · "+(state.story.readIds.includes(ep.id)?"Прочитано":story.canRead(state.story,ep.id)?"Доступно":"После предыдущих эпизодов"),row,"vp-meta");node("h3",ep.title,row);button("Читать",()=>openEpisode(ep.id),row,"",!story.canRead(state.story,ep.id))}button("Календарь",()=>go("calendar"));button("Переписка",()=>go("messages"));
 }else if(page==="reader"){
 const ep=c.episodes.find(x=>x.id===epId);const row=node("div",undefined,view,"vp-row vp-between");button("‹ Оглавление",()=>go("story"),row,quiet);button("Аа",()=>go("settings"),row,quiet);
 const a=node("article",undefined,view,"vp-reader app-reader");node("div","Глава I · День "+ep.day,a,"vp-kicker");node("h1",ep.title,a);
 const illustrations=c.assets.filter(asset=>asset.episodeId===ep.id&&asset.status==="ready");
 for(const [i,p] of ep.body.split("\n\n").entries()){
  const pivot=points.find(g=>g.ep===epId&&p.startsWith(g.prefix));
  if(pivot?.before){
   if(pivot.id==="walk"){
    const entry=node("p",approach,a);entry.dataset.paragraph=i;
   }
   if(storyGate(a,pivot.id,i,ep))return;
   if(pivot.id==="walk"){
    const rest=node("p",p.slice(approach.length).trim(),a,"yard-continuation");rest.tabIndex=-1;
    const frame=node('figure',undefined,a);const image=node('img',undefined,frame,'vp-media');
    image.src='./assets/autumn/return.webp';image.alt='Отец у руля. Макс смотрит на телефон.';
    image.width=1672;image.height=941;continue
   }
  }
  const line=node("p",p==="***"?"· · ·":p,a,p==="***"?"app-break":"");
  line.dataset.paragraph=i;
  for(const asset of illustrations.filter(asset=>asset.afterParagraph===p))addIllustration(asset,a);
  if(pivot&&!pivot.before&&storyGate(a,pivot.id,i,ep))return;
 }
 if(epId===yardEpisode||epId===c.episodes[4].id){
  const id=epId===yardEpisode?"car":"key";
  button(byScene.get(id)[3],()=>launchScene(id),view,primary);
  if(state.story.readIds.includes(epId))backLink("Оглавление",()=>go("story"));
 }else button(state.story.readIds.includes(ep.id)?"К оглавлению":"Отметить прочитанным",()=>{recordPosition();finishEpisode()},view,primary);
 if(ep.lessonIds.length){const s=section();node("h3","Практика по эпизоду",s);for(const id of ep.lessonIds){const l=c.lessons.find(x=>x.id===id);button(l.title,()=>openLesson(id),s)}}
 }else if(page==="calendar"){
 backLink("История");head("Календарь","До субботы");const t=timeInfo();node("p",t.label).id="deadline";const week=node("div",undefined,view,"app-week");for(const [i,w] of ["Вс","Пн","Вт","Ср","Чт","Пт","Сб"].entries()){const day=node("span",w,week);day.dataset.day=String(i+1);if(i+1===t.day)day.setAttribute("aria-current","date")}node("p","Режим: "+(state.story.mode==="live"?"Живая история":"Роман"));for(const [m,title] of [["novel","Роман"],["live","Живая история"]])button(title,()=>action(()=>{state={...state,story:story.changeMode(state.story,m,now())}}),view,"",state.story.mode===m);button("Следующий сюжетный день",()=>action(()=>{state={...state,story:story.advance(state.story)}}),view,primary,state.story.mode!=="novel"||t.mins===0);node("p","Сюжетное время не ограничивает обучение. Внешние уведомления пока отключены.",view,"vp-meta");
 }else if(page==="messages"){
 backLink("История");head("Переписка","Вымышленные сообщения");const ms=story.availableMessages(state.story,now());state={...state,story:story.markSeen(state.story,now())};save();if(!ms.length)node("p","Пока нет сообщений.");for(const m of ms){const s=node("div",undefined,view,"app-msg "+(m.sender==="Макс"?"out":""));node("span",m.sender+" · "+m.stamp,s,"vp-meta");node("p",m.text,s)}
 }else if(page==="practice"){
 head("Практика");
 if(state.repeatYard&&story.canRead(state.story,yardEpisode)){
  button("Повторить · пешеход у выезда",()=>{openEpisode(yardEpisode);runYard()});
 }
 const q=report().reviewQueue;button("Повторение · "+q.length+" тем",()=>go("review"),view,primary);button("Дорожные лаборатории",()=>go("labs"));const a=section();node("h3","Учебная программа",a);for(const l of c.lessons){const s=section(a);node("span","ПДД · "+l.clauses,s,"vp-meta");node("h3",l.title,s);button(state.story.lessonIds.includes(l.id)?"Повторить урок":"Открыть урок",()=>openLesson(l.id),s)}const old=node("a","Ранняя лаборатория кругового движения (версия 2.0)",view,"app-link");old.href="./legacy.html";node("p","Черновики: требуется проверка преподавателем ПДД.",view,"app-draft");
 }else if(page==="lesson"){
 backLink("Практика");const l=c.lessons.find(x=>x.id===lessonId);head(l.title,"ПДД · "+l.clauses);node("p",l.objective);node("p",l.explanation);const link=node("a","Нормативный источник",view,"app-link");link.href=l.source;link.target="_blank";link.rel="noopener noreferrer";node("p","Учебный материал пока не прошёл независимую проверку.",view,"app-draft");button("К заданиям",()=>{try{state=store.readLesson(state,l.id,now());save();questionIndex=0;go("question")}catch(err){storage.textContent=err.message}},view,primary);for(const lab of sim.labs.filter(x=>sim.lab(x.id).cases.some(s=>s.lessonId===l.id)))button(lab.title,()=>openLab(lab.id));
 }else if(page==="question"){
 backLink("Урок");const qs=c.questions.filter(q=>q.lessonId===lessonId),q=qs[questionIndex];head("Самостоятельная практика","Вопрос "+(questionIndex+1)+" из "+qs.length);node("h3",q.question);
 if(!feedback)choiceUI(q.options,false,p=>{try{const r=store.answer(state,q.id,p[0],now(),"practice");state=r.state;feedback=r;save();render();document.querySelector("#feedback")?.focus()}catch(err){storage.textContent=err.message}});
 else{showFeedback(feedback,q.options.find(o=>o.id===q.correctOptionId).text);button("Повторить вопрос",()=>{feedback=null;renderAtTop()});button(questionIndex+1<qs.length?"Следующий вопрос":"К уроку",()=>{if(++questionIndex>=qs.length){go("lesson")}else{feedback=null;renderAtTop()}},view,primary)}
 }else if(page==="labs"){
 backLink("Практика");head("Дорожные лаборатории");node("p","Исследовано ситуаций: "+state.completed.length+" / "+d.cases.length);for(const l of sim.labs){const s=section();node("h3",l.title,s);node("span",l.count+" ситуаций",s,"vp-meta");button("Открыть",()=>openLab(l.id),s)}
 }else if(page==="lab"){
 backLink("Лаборатории");const l=sim.lab(labId),q=l.cases[caseIndex];head(l.title,"Ситуация "+(caseIndex+1)+" из "+l.cases.length);const fig=node("div",undefined,view,"vp-diagram");fig.innerHTML=sceneSVG(q);node("p","Условная схема. Учитывай текстовое условие.",view,"vp-meta");node("h3",q.prompt);
 if(!feedback)choiceUI(q.options,q.multi,p=>{feedback=sim.evaluate(q.id,p);state=store.complete(state,q.id,feedback);save();render();document.querySelector("#feedback")?.focus()});
 else{showFeedback(feedback,q.options.filter(o=>feedback.correctIds.includes(o.id)).map(o=>o.label).join("; "));button("Повторить",()=>{feedback=null;renderAtTop()});button(caseIndex+1<l.cases.length?"Следующая ситуация":"К лабораториям",()=>{if(++caseIndex>=l.cases.length)go("labs");else{feedback=null;renderAtTop()}},view,primary)}
 node("p","Практика с обратной связью не начисляет баллы освоения.",view,"app-draft");
 }else if(page==="review"){
 backLink("Практика");head("Повторение");if(reviewFeedback){showFeedback(reviewFeedback);node("p",reviewFeedback.credited?"Отложенная проверка засчитана.":"Интервал не повышен.",view,"vp-meta");button("Далее",()=>{reviewFeedback=null;reviewItem=null;renderAtTop()},view,primary)}
 else{reviewItem=report().reviewQueue[0]||null;if(reviewItem){const q=c.questions.find(x=>x.id===reviewItem.questionId);node("h3",q.question);choiceUI(q.options,false,p=>{try{const r=store.answer(state,q.id,p[0],now(),"review");state=r.state;reviewFeedback=r;save();render();document.querySelector("#feedback")?.focus()}catch(err){storage.textContent=err.message}})}else{node("p","Сейчас нет доступных повторений.");const dates=report().units.filter(u=>u.dueAt>now()).map(u=>u.dueAt);if(dates.length)node("p","Ближайшее повторение: "+new Date(Math.min(...dates)).toLocaleString("ru-RU"));button("К урокам",()=>go("practice"),view,primary)}}
 }else if(page==="progress"){
 head("Карта знаний","Прогресс");const p=story.progress(state.story),r=report();node("p","Прочитано "+p.read+" из "+p.episodes+" эпизодов · "+p.lessonsRead+" из "+p.lessons+" уроков");node("p","Попытки: "+r.attempts+" · лаборатории: "+state.completed.length+" / "+d.cases.length);if(p.legacyYard)node("p","Задачи ранней версии: "+p.legacyYard+" / 2",view,"vp-meta");for(const u of r.units){const row=node("section",undefined,view,"app-topic");node("h3",u.title,row);node("span",labels[u.stage],row,"app-state");node("span","Ошибок: "+u.wrong+" · интервалов: "+u.reviewStep,row,"vp-meta");if(u.dueAt)node("span","Повторение: "+new Date(u.dueAt).toLocaleString("ru-RU"),row,"vp-meta");if(u.needsTransfer)node("span","Нужны дополнительные задачи на перенос знаний.",row,"vp-meta");button("К теме",()=>openLesson(u.id),row)}button("К повторению",()=>go("review"),view,primary);node("p","Оценки предварительные. Не прогноз сдачи экзамена.",view,"app-draft");
 }else if(page==="settings"){
 backLink(settingsFromReader?"Чтение":"Сегодня");head("Настройки");const controls=node("div",undefined,view,"app-settings");for(const [k,title,opts] of [["theme","Тема",[["system","Системная"],["light","Светлая"],["dark","Тёмная"]]],["readingSize","Размер текста",[["small","18 px"],["normal","20 px"],["large","23 px"],["xlarge","26 px"]]]]){const l=node("label",title,controls),s=node("select",undefined,l);for(const [v,t] of opts){const o=node("option",t,s);o.value=v;o.selected=state.preferences[k]===v}s.onchange=()=>{state={...state,preferences:{...state.preferences,[k]:s.value}};apply();save()}}if(epId&&story.canRead(state.story,epId))button("Вернуться к чтению",()=>openEpisode(epId));node("p","Прогресс хранится на этом устройстве. Синхронизации и уведомлений пока нет.",view,"vp-meta");node("p","В пути · Тестовая сборка 3.1",view,"vp-meta");
 }
 }
 if(location.hash==="#scenes")page="scenes";
 save();render();
 if(location.hash==="#film")launchScene("film",true);
 let lastSnapshot="";
 function tick(){
  const t=timeInfo(),el=document.querySelector("#deadline"),day=document.querySelector("#story-day");
  if(el)el.textContent=t.label;if(day)day.textContent="Глава I · День "+t.day;
  for(const w of view.querySelectorAll(".app-week [data-day]")){if(+w.dataset.day===t.day)w.setAttribute("aria-current","date");else w.removeAttribute("aria-current")}
  const snapshot=JSON.stringify([story.availableMessages(state.story,now()).map(m=>m.id),report().reviewQueue.map(q=>q.questionId),t.mins===0]);
  if(!document.querySelector("dialog.yard[open]")&&snapshot!==lastSnapshot&&["today","messages","calendar"].includes(page)&&(!document.activeElement||document.activeElement===document.body||document.activeElement===view)){render();lastSnapshot=snapshot}
 }
 setInterval(tick,15000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick()});
}catch(err){view.replaceChildren();node("h2","Не удалось открыть учебник");node("p",err.message);button("Попробовать ещё раз",()=>location.reload());node("p","Существующее сохранение не удалено.",view,"vp-meta")}
