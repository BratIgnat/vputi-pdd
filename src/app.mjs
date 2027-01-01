import {chapterLabel as guideChapterLabel,lessonIndex,searchLessons,referenceLabels} from './lesson-guide.mjs';
import {pilotSkills} from './shared-skills.mjs';
import {riskReview,zones,actions,assessZone} from './risk-review.mjs';
import {prepare,testPrefix,reviewBanks,resetReaderTest} from './shared-practice.mjs?v=reader-reset1';
import {streetArt} from './street-art.mjs?v=80';
import {preloadAudio} from "./audio-files.mjs?v=walk1";
import {ruleCard} from "./rules.mjs?v=80rc2";
import {renderScene,answerStatus} from "./chapter-scenes.mjs?v=80rc3-walk1";
const approach="Они остановились перед выездом из двора.";
import {chapters,loadChapter,mainChapterId} from "./chapter-registry.mjs?v=book-16-1";
import {practicePlan} from "./practice-plan.mjs?v=scene-review1";
import {createSimulationEngine} from "./simulation-engine.mjs?v=65";
import {sceneSVG} from "./simulation-renderer.mjs?v=65";
const view=document.querySelector("#view"),nav=document.querySelector("#nav"),header=document.querySelector("#header"),storage=document.querySelector("#storage");
const node=(tag,text,parent=view,cls="")=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;parent.append(el);return el};
const button=(text,fn,parent=view,kind="",disabled=false)=>{const b=node("button",text,parent,"vp-btn "+kind);b.type="button";b.disabled=disabled;b.onclick=fn;return b};
const section=(parent=view)=>node("section",undefined,parent,"app-section");
const primary="vp-btn--primary vp-btn--full",quiet="vp-btn--quiet";
const icons={
 menu:'M3 5h18M3 12h13M3 19h8',
 redo:'M4 10a8.6 8.6 0 1 1 1.5 7M4 4v6h6',
 fork:'M12 21v-6Q12 7 3 5m0 0 1 6M3 5l6-1m3 11q0-8 9-10m0 0-1 6m1-6-6-1',
 eye:'M2 12Q12 -2 22 12Q12 26 2 12M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 story:'M12 6Q7 2 2 4v15q5-2 10 1 5-3 10-1V4Q17 2 12 6v14',
 practice:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M16.5 7.5l-3 6-6 3 3-6z',
 progress:'M6 22a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5M18 7a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5M8.5 19.5h8a3.75 3.75 0 0 0 0-7.5h-9a3.75 3.75 0 0 1 0-7.5h8',
 exam:'M5 22V3m0 1c5-5 9 4 16 0v11c-7 4-11-5-16 0'
};
const sections=[['story','История'],['practice','Практика'],['progress','Мой путь'],['exam','Экзамен']];
const weekdays=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
const icon=id=>'<svg class="app-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';
const skillLabels={new:'Ещё не изучено',repair:'Нужно потренироваться',studied:'Разобрано',confirmed:'Подтверждено повторением'};
const tg=window.Telegram?.WebApp;
function safeAreas(){const a=tg?.contentSafeAreaInset;for(const k of ["top","bottom"])document.documentElement.style.setProperty("--tg-content-safe-area-inset-"+k,Math.max(0,Number(a?.[k])||0)+"px")}
try{tg?.ready();tg?.expand();safeAreas();tg?.onEvent?.("contentSafeAreaChanged",safeAreas);tg?.onEvent?.("safeAreaChanged",safeAreas)}catch{}
try{
 const url=new URL(location.href);
 const trainingKey='vp_training_test_chapter';
 const explicitTraining=url.searchParams.get('trainingTest')==='1';
 const localTest=!explicitTraining&&['127.0.0.1','localhost','[::1]'].includes(url.hostname)&&url.searchParams.get('readerTest')==='1';
 let trainingChapter=null;
 if(explicitTraining||!url.search){
  try{trainingChapter=localStorage.getItem(trainingKey)}catch{}
 }
 const publicTest=explicitTraining||Object.hasOwn(chapters,trainingChapter);
 const testing=localTest||publicTest;
 const authorReview=localTest&&url.searchParams.get('practiceReview')==='1';
 const reviewAssessment=authorReview?await import('./assessment-review.mjs'):null;
 const requested=url.searchParams.get('chapter');
 const lastChapterKey='vp_last_chapter';
 const sceneLink=['#chapter','#scenes','#film',...chapters[mainChapterId].legacyScenes.map(id=>'#'+id)].includes(url.hash);
 let remembered=null;
 if(publicTest&&requested===null&&!sceneLink)remembered=trainingChapter;
 if(!testing&&requested===null&&!sceneLink){
  try{remembered=localStorage.getItem(lastChapterKey)}catch{}
 }
 const selected=requested??remembered;
 const chapterId=Object.hasOwn(chapters,selected)?selected:mainChapterId;
 const firstChapter=chapterId===mainChapterId;
 const profile=authorReview?'vp_p0_review_reader:':testing?testPrefix(chapterId):'';
 const chapterNumber=Object.keys(chapters).indexOf(chapterId)+1;
 const chapterLabel=firstChapter?'Глава первая':chapterNumber===2?'Глава вторая · Тестовая версия':'Глава '+chapterNumber+' · Тестовая версия';
 const {content:c,simulations:d,story,learning,store,course:rules,points,submitFinal}=await loadChapter(chapterId);
 const practiceQuestions=c.questions.filter(q=>!q.reviewDays);
 const {keys,scenes,quiz,record,recordSceneReview,due,reviewSchedule,
  score,pass,size:examSize}=rules;
 const sim=chapters[chapterId].simulations?createSimulationEngine(d,c):null;
 let state,storageBlocked=false,storageMessage="";
 try{
  state=store.load(localStorage,Date.now(),profile);
 }catch{
  storageBlocked=true;storageMessage="Не удалось прочитать сохранение. Работаем в памяти, не перезаписывая данные.";
  state=store.restore(null,null,Date.now());
 }
 if(state.story.readIds.includes(c.episodes.at(-1).id))state.course.start??=Date.now();
 if(firstChapter)for(const [i,role] of ['foot','driver'].entries()){
  const a=state.metro?.[role]
  if(a&&!state.course.answers['metro'+i])state.course.answers['metro'+i]={first:a.first,last:a.last,count:a.first===a.last?1:2};
 }
 let reread=null,settingsOrigin="story",lessonOrigin="practice",transferOrigin="practice",finalOrigin="progress";
 let reviewOrigin="progress";
 let page=authorReview&&url.searchParams.get('assessment')==='1'?'exam':authorReview&&url.searchParams.get('risk')==='1'?'risk':authorReview||(localTest&&url.searchParams.get('shared')==='1')?'practice':'story' ,epId=null,lessonId=null,labId=null,caseIndex=0,selection=[],feedback=null,questionIndex=0,reviewItem=null,reviewFeedback=null,scrollTimer=null,restoring=false,settingsFromReader=false;
 let ticketNumber=0,reviewBank=null;
 const parents={p0:'practice',reviewFinal:'exam',risk:'practice',training:'practice',ticket:"exam",ending:"story",final:"progress",spaced:"progress",history:"progress",transfer:"progress",scenes:"practice",reader:"story",calendar:"story",messages:"story",lesson:"practice",question:"lesson",labs:"practice",lab:"labs",review:"progress",settings:"story"};
 const active=()=>page==='sceneQuestion'?(parents[choice.origin]||choice.origin):page==="transfer"?transferOrigin:page==="lesson"||page==="question"?lessonOrigin:({risk:'practice',p0:'practice',reviewFinal:'exam',training:'practice',ticket:"exam",ending:"story",final:finalOrigin,spaced:reviewOrigin,history:"progress",scenes:"practice",reader:"story",calendar:"story",messages:"story",labs:"practice",lab:"practice",review:reviewOrigin,settings:"story"})[page]||page;
 const now=()=>Date.now(),report=()=>learning.derive(state.learning,now());
 function save(){if(!storageBlocked){try{store.save(localStorage,state,profile);storageMessage=""}catch{storageMessage="Хранилище недоступно. Новый прогресс пока только в памяти."}}storage.textContent=storageMessage}
 function apply(){const pref=state.preferences;if(pref.theme==="system")delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=pref.theme;document.documentElement.dataset.readingSize=pref.readingSize}
 function action(fn){try{fn();save();render()}catch(err){storage.textContent="Действие не выполнено: "+err.message}}
 function recordPosition(){
  if(page!=="reader"||restoring||!epId||document.querySelector("dialog.yard[open]"))return;
  const ps=[...view.querySelectorAll("[data-paragraph]")];
  const top=header.getBoundingClientRect().bottom+12;
  const target=ps.find(el=>el.getBoundingClientRect().bottom>top)||ps.at(-1);
  if(target){state=store.position(state,epId,+target.dataset.paragraph);save()}
 }
 window.addEventListener("scroll",()=>{if(page==="reader"&&!restoring){clearTimeout(scrollTimer);scrollTimer=setTimeout(recordPosition,220)}},{passive:true});
 window.addEventListener("pagehide",recordPosition);
 function go(p){recordPosition();if(p==="settings"){settingsOrigin=page;settingsFromReader=page==="reader"}if(p==="transfer")transferOrigin=page;if(p==="final")finalOrigin=page==="exam"?"exam":"progress";if(p==="review"||p==="spaced")reviewOrigin=page==="practice"?"practice":"progress";page=p;selection=[];feedback=null;if(p==="review"){reviewItem=null;reviewFeedback=null}renderAtTop()}
 function renderAtTop(){render();window.scrollTo(0,0);view.focus({preventScroll:true})}
 function back(){
  const detailView=document.querySelector('dialog.book-detail[open],dialog.reader-reset[open]');
  if(detailView){detailView.close();return}
  const scene=document.querySelector("dialog.yard[open]");
  if(scene){
   const detail=scene.firstElementChild?.shadowRoot?.querySelector('dialog[open]');
   (detail||scene).close();return
  }
  if(page==="settings"&&settingsFromReader){openEpisode(epId);return}
  if(page==="settings"){page=settingsOrigin;renderAtTop();return}
  if(page==="sceneQuestion")return returnFromChoice();
  if(page==="final")return go(finalOrigin);
  if(page==="lesson")return go(lessonOrigin);
  if(page==="review"||page==="spaced")return go(reviewOrigin);
  if(page==="transfer")return go(transferOrigin);
  go(parents[page]||"story")
 }
 try{tg?.BackButton?.onClick(back)}catch{}
 function openEpisode(id){
  if(!story.canRead(state.story,id))return;
  clearTimeout(scrollTimer);
  recordPosition();
  epId=id;
  const pos=reread&&!reread.visited.has(id)?0:state.positions[id]?.paragraph||0;
  reread?.visited.add(id);
  state=store.position(state,id,pos);
  save();
  page="reader";
  restoring=true;
  render();
  view.focus({preventScroll:true});
  requestAnimationFrame(async()=>{
   // A cold start can lay out the bookmark with fallback fonts.
   if(pos>0){
    await document.fonts.ready;
    if(page!=='reader'||epId!==id)return;
   }
   const line=view.querySelector('[data-paragraph="'+pos+'"]')||view.querySelector(".yard-entry[data-paragraph]");
   if(pos>0&&line){
    if(!line.matches('button'))line.tabIndex=-1;
    line.focus({preventScroll:true});
    // Leave room to restore the exact line when the next task ends a short page.
    const gap=line.getBoundingClientRect().top-header.getBoundingClientRect().bottom-12;
    const remaining=document.documentElement.scrollHeight-innerHeight-window.scrollY;
    if(gap>remaining) view.style.paddingBottom=Math.ceil(gap-remaining+24)+'px';
    line.scrollIntoView({block:'start'})
   }else window.scrollTo(0,0);
   requestAnimationFrame(()=>{restoring=false})
  })
 }
 function finishEpisode(){
  state=store.finish(state,epId);save();
  const next=c.episodes[c.episodes.findIndex(e=>e.id===epId)+1];
  page="story";
  if(next)openEpisode(next.id);else {reread=null;state.course.start??=now();save();page="ending";renderAtTop()}
 }
 const transfer={
  title:'За рулём у зебры',
  purpose:'В сцене «К метро» фургон был справа. Теперь машина замедляется слева. Проверь, влияет ли это на твоё решение.',
  prompt:"Ты в правой полосе. Слева в попутной полосе легковая машина замедлилась перед нерегулируемым переходом. Никто ещё не вышел на зебру. Как поступишь?",choices:[["Продолжу с прежней скоростью",false,"На прежней скорости ты рискуешь слишком поздно увидеть пешехода."],["Тоже замедлюсь или остановлюсь",true],["Подам сигнал и проеду без замедления",false,"Сигнал не заменяет снижения скорости."]],explanation:"Другая машина уже замедлилась перед переходом. По п. 14.2 ПДД тебе тоже нужно снизить скорость или остановиться, даже если ты едешь справа. Продолжая движение, уступи пешеходам по п. 14.1."};
 const chapterScenes=scenes;
 const decisionNames={
  yard:['Роль Антона','Курьер с велосипедом'],photo:['Граница дороги'],
  belt:['Ремень сзади','Телефон в пути'],walk:['Где пересекутся пути','Когда трогаться'],
  car:['Момент выезда','Признак помехи'],metro:['На тротуаре','За рулём'],
  cafe:['Поворот во двор','Выезд со двора'],blind:['Что скрыто за фургоном','Действие водителя'],
  owner:['Ремень пассажирки'],bike:['Роль прохожего','Путь через выезд']
 };
 const byScene=new Map(scenes.map(x=>[x[0],x]));
 const yardEpisode=byScene.get('walk')?.[4];
 const hasScene=id=>state.sceneIds.includes(id)||(id==="walk"&&state.yardSeen);
 function recordMetro(role,ok){
  const first=state.metro?.[role]?.first??ok;
  state={...state,metro:{...state.metro,[role]:{first,last:ok,at:now()}}};save()
 }
 let choice;
 function returnFromChoice(){
  if(choice.origin==='reader')openEpisode(choice.point.ep);
  else go(choice.origin);
 }
 function launchScene(id,mode='story',index=0){
  const point=points.find(p=>p.id===id);
  if(point?.question){
   choice={point,mode,origin:page};
   parents.sceneQuestion=page;
   go('sceneQuestion');
   return
  }
  const test=mode!=='story';
  let corrected=false;
  if(document.querySelector('dialog.yard[open]'))return;
  const from=page,episode=epId,opener=document.activeElement;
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
   if(from!==page||episode!==epId)return;
   if(corrected){renderAtTop();return}
   if(test||!done){
    const focusBack=opener?.isConnected&&opener!==document.body?opener:view.querySelector('[data-scene="'+id+'"]');
    focusBack?.focus({preventScroll:true});
    return
   }
   reread?.done.add(id);
   state={...state,sceneIds:[...new Set([...state.sceneIds,id])],yardSeen:state.yardSeen||id==="walk"};

   if(from!=='reader'){save();renderAtTop();return}
   const block=points.find(p=>p.id===id);
   const target=index+(block.before?0:1);
   state=store.position(state,epId,target);save();render();
   const paragraph=view.querySelector('[data-paragraph="'+target+'"]');
   const prior=paragraph?.previousElementSibling;
   const anchor=prior?.matches('.metro-return,.scene-return')?prior:paragraph;
   if(anchor){
    anchor.tabIndex=-1;anchor.focus({preventScroll:true});anchor.scrollIntoView({block:'start'})
    anchor.classList.add('reading-return')
    setTimeout(()=>anchor.classList.remove('reading-return'),2400)
   }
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
     id,test,transfer,title,day:byScene.get(id)?.[1],
     mark(step,ok){
      if(mode==='story'){
       record(state.course,id,step,ok);
       save()
      }else if(mode==='review'&&recordSceneReview(state.course,id,step,ok)){
       corrected ||= ok;
       save()
      }
     },
     dark:getComputedStyle(document.documentElement).colorScheme==="dark",sound:state.roadSound,motion:state.roadMotion,large:['large','xlarge'].includes(state.preferences.readingSize),
     onSound(enabled){state={...state,roadSound:enabled};save()},
     onMotion(enabled){state={...state,roadMotion:enabled};save()},
     onMetro(role,ok){if(!test)recordMetro(role,ok)},
     onWalk(ok){if(!test){state={...state,repeatYard:!ok};save()}},
     onCar(ok){if(!test){const r=store.answer(state,"s01.ch01.q10",ok?"opt2":"opt1",now(),"practice");state=r.state;save()}}
    })
   }catch(error){dialog.close();storage.textContent='Не удалось открыть сцену. Обновите страницу и попробуйте ещё раз.';console.error(error);return}
  }
  try{tg?.BackButton?.show()}catch{}
 }
 function storyGate(parent,id,index,ep){
  const done=reread?reread.done.has(id):hasScene(id);
  const optional=!reread&&(state.story.readIds.includes(ep.id)||(state.positions[ep.id]?.paragraph??0)>index);
  const row=byScene.get(id);
  const trigger=button(done?'Повторить · '+row[2]:row[3],()=>launchScene(id,'story',index),parent,(done?quiet:primary)+' yard-entry');
  if(!done&&!optional)trigger.dataset.paragraph=index;
  return !done&&!optional
 }

 function lessonBody(lesson,parent){
  node('p',lesson.objective,parent);
  node('p',lesson.explanation,parent);
 }
 function openGuide(lessonId){
  if(authorReview||document.querySelector('dialog.lesson-guide[open]'))return;
  const dialog=node('dialog',undefined,document.body,'book-detail lesson-guide');
  dialog.setAttribute('aria-label','Справочник');
  dialog.onclose=()=>dialog.remove();
  button('Закрыть',()=>dialog.close(),dialog,quiet);
  const pane=node('div',undefined,dialog,'book-pan vp-stack');
  const search=node('div',undefined,pane,'vp-stack');
  node('h2','Справочник',search);
  const label=node('label','Пункт, тема или ключевое слово',search,'vp-meta');
  const input=node('input',undefined,label);
  input.type='search';
  input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();dialog.close()}};
  input.placeholder='8.4 или перестроение';
  input.autocomplete='off';
  input.autofocus=true;
  const notice=node('p','Учебные объяснения. Экспертная проверка не завершена.',search,'app-draft');
  const total=node('p','Загружаем уроки…',search,'vp-meta');
  total.setAttribute('role','status');
  const results=node('div',undefined,search);
  let entries,limit=8;
  function showLesson(l){
   const scroll=pane.scrollTop;
   const trigger=document.activeElement;
   search.hidden=true;
   const detail=node('section',undefined,pane,'vp-stack');
   button('К результатам',()=>{
    detail.remove();search.hidden=false;
    trigger.focus({preventScroll:true});pane.scrollTop=scroll;
   },detail,quiet);
   node('p',guideChapterLabel(l.id),detail,'vp-kicker');
   node('h2',l.title,detail);
   node('p',l.clauses,detail,'vp-meta');
   node('h3','Учебное объяснение',detail);
   lessonBody(l,detail);
   node('p',notice.textContent,detail,'app-draft');
   const link=node('a','Текст нормы · '+(l.source.includes('garant.ru')?'Гарант':'КонсультантПлюс')+' ↗',detail,'app-link');
   link.href=l.source;link.target='_blank';link.rel='noopener noreferrer';
   detail.querySelector('button').focus();
   pane.scrollTop=0;
  }
  function update(){
   if(!entries)return;
   results.replaceChildren();
   const matches=searchLessons(entries,input.value);
   total.textContent=matches.length?'Найдено уроков · '+matches.length:'Ничего не найдено. Попробуйте другое слово или пункт.';
   for(const l of matches.slice(0,limit)){
    const row=section(results);
    row.dataset.lesson=l.id;
    node('p',guideChapterLabel(l.id),row,'vp-meta');
    node('h3',l.title,row);
    for(const label of referenceLabels(l,input.value))node('p',label,row,'vp-kicker');
    node('p',l.clauses,row,'vp-meta');
    node('p',l.explanation,row);
    const open=button('Открыть урок',()=>showLesson(l),row,quiet);
    open.setAttribute('aria-label','Открыть урок · '+l.title);
   }
   if(matches.length>limit)button('Показать ещё',()=>{limit+=8;update()},results,quiet);
  }
  input.oninput=()=>{limit=8;update()};
  dialog.showModal();
  lessonIndex().then(items=>{
   if(!dialog.open)return;
   entries=items;
   const lesson=items.find(l=>l.id===lessonId);
   if(lesson&&!input.value){
    input.value=lesson.title;
    entries=[lesson,...items.filter(l=>l!==lesson)];
   }
   update();
  }).catch(()=>{total.textContent='Не удалось загрузить справочник. Закройте его и попробуйте ещё раз.'});
 }
 function guideLink(parent,id){
  if(!authorReview&&id)button('В справочнике',()=>openGuide(id),parent,quiet);
 }
 function openLesson(id){lessonOrigin=page;lessonId=id;questionIndex=0;go("lesson")}
 function labView(q){
  if(q.type!=='role'){
   const fig=node('div',undefined,view,'vp-diagram');fig.innerHTML=sceneSVG(q);
   node('p','Условная схема. Учитывай текстовое условие.',view,'vp-meta');
   return
  }
  const action=q.config.action;
  if(action==='rideBike'){
   const canvas=node('canvas',undefined,view,'vp-media');
   canvas.width=1440;canvas.height=810;canvas.setAttribute('role','img');
   canvas.setAttribute('aria-label','Курьер едет на велосипеде по велодорожке.');
   const ctx=canvas.getContext('2d');ctx.scale(1.5,1.5);streetArt(ctx,'rider',0,0,null)
  }else{
   const board=action==='board';
   const image=node('img',undefined,view,'vp-media');
   image.width=1280;image.height=720;
   image.src=board?'./assets/chapter-01/inside-the-focus.webp':'./assets/scenes/yard.webp';
   image.alt=board?'Макс в салоне рядом с отцом.':'Справа курьер идёт, держа велосипед за руль.';
   if(board)node('p','За минуту до этого кадра',view,'vp-kicker')
  }
 }
 function openLab(id){labId=id;caseIndex=0;go("lab")}
 const head=(title,kicker)=>{if(kicker)node("p",kicker,view,"vp-kicker");node("h2",title)};
 const backLink=(text,fn=back)=>button("‹ "+text,fn,view,quiet+" app-back");
 function addDiagram(src){
  const img=node('img',undefined,view,'vp-media');
  img.alt='Схема к описанной ситуации';img.src=src;
 }
 function addIllustration(asset,article){
  const figure=node("figure",undefined,article);
  if(asset.status==='pending'){
   node('figcaption',asset.placeholder,figure,'vp-meta');
   return;
  }
  const frame=asset.zoomable?node('button',undefined,figure,'book-zoom'):figure;
  const img=node("img",undefined,frame,"vp-media");
  img.alt=asset.alt;img.width=asset.width??1280;img.height=asset.height??720;
  img.loading=article.classList.contains('edition-cover')?'eager':'lazy';img.decoding="async";
  if(asset.zoomable){
   frame.type='button';
   frame.setAttribute('aria-haspopup','dialog');
   frame.setAttribute('aria-label','Увеличить иллюстрацию. '+asset.alt);
   frame.onclick=()=>{
    const detail=node('dialog',undefined,document.body,'book-detail');
    detail.setAttribute('aria-label','Увеличенная иллюстрация');
    button('Закрыть',()=>detail.close(),detail,quiet);
    const pane=node('div',undefined,detail,'book-pan');
    pane.tabIndex=0;
    const full=node('img',undefined,pane);
    full.alt=img.alt;full.src=img.src;
    full.width=asset.width;full.height=asset.height;
    detail.onclose=()=>detail.remove();
    detail.showModal();
    pane.scrollLeft=(pane.scrollWidth-pane.clientWidth)/2;
   };
  }
  img.addEventListener("error",()=>figure.remove(),{once:true});
  img.src=asset.src;
 }
 function choiceUI(opts,multi,onSubmit,selected=[]){let picks=[...selected];const box=node("div",undefined,view,"app-options");for(const o of opts){const l=node("label",undefined,box,"vp-label");const input=node("input",undefined,l);input.type=multi?"checkbox":"radio";input.name="choices";input.checked=picks.includes(o.id);input.onchange=()=>{picks=multi?(input.checked?[...picks,o.id]:picks.filter(x=>x!==o.id)):[o.id];submit.disabled=!picks.length};node("span",o.label??o.text,l)}const submit=button("Проверить",()=>onSubmit(picks),view,primary,!picks.length)}
 function showFeedback(r,correctText){
  const f=node("section",undefined,view,"vp-feedback "+(r.correct?"":"vp-feedback--error"))
  f.id="feedback";f.tabIndex=-1
  f.append(answerStatus(r.correct,r.correct?'Верно.':'Неверно'))
  node("p",r.feedback,f)
  if(!r.correct&&correctText)node("p","Правильный ответ — "+correctText,f)
  return f
 }
 const dateText=at=>new Date(Math.ceil(at/60000)*60000).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
 const plural=(n,one,few,many)=>n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many;
 const answered=()=>keys.filter(k=>state.course.answers[k]).length;
 const missingScene=()=>scenes.find(([id,,,,ep,,count])=>story.canRead(state.story,ep)&&Array.from({length:count},(_,i)=>id+i).some(key=>!state.course.answers[key]));
 const repeatChapter=()=>{reread={done:new Set(),visited:new Set()};openEpisode(c.episodes[0].id)};
 function nextStep(){
  const next=store.resume(state),s=state.course;
  if(next){
   const started=state.story.readIds.length||state.lastEpisode||state.sceneIds.length||state.positions[next.id];
   return [started?'Продолжить чтение':'Начать главу',next.title,()=>openEpisode(next.id)]
  }
  const missing=missingScene();
  if(missing){
   const left=keys.length-answered();
   return ['Продолжить · '+missing[2],'Глава прочитана. Осталось '+left+' '+plural(left,'задание','задания','заданий')+'.',()=>launchScene(missing[0])]
  }
  if(s.exam.length<examSize)return [s.exam.length?'Продолжить проверку':'Проверить себя',s.exam.length?'Следующий вопрос — '+(s.exam.length+1)+' из '+examSize+'.':firstChapter?'Глава прочитана. Впереди шесть вопросов.':'Впереди '+examSize+' вопросов. Разбор откроется после всех ответов.',()=>go('final')];
  if(!rules.scored)return ['Разобрать ответы','Итоговая проверка · '+score(s.exam)+' из '+examSize,()=>go('final')];
  if(!pass(s.exam))return ['Разобрать ошибки','Проверка главы завершена.',()=>go('final')];
  if(due(s)&&due(s)<=now())return [reviewLabel(),'Пора вспомнить дорожные ситуации из главы.',()=>go('spaced')];
  return ['Пройти главу заново','Глава прочитана, проверка пройдена. Результаты сохранятся.',repeatChapter]
 }
 function home(){
  reread=null;
  const [label,detail,run]=nextStep();
  const next=store.resume(state);
  const cover=node('section',undefined,view,'edition-cover');
  const index=c.episodes.indexOf(next);
  const intro=node('div',undefined,cover,'cover-title');
  node('span',firstChapter&&next?chapterLabel+'  ·  '+weekdays[next.day-1]:chapterLabel,intro,'vp-kicker');
  node('h1',c.chapter.title,intro);
  const asset=next?c.assets.find(a=>a.episodeId===next.id&&a.status==='ready')
                  :c.assets.find(a=>a.status==='ready'&&(!firstChapter||a.src.endsWith('/key.webp')));
  if(asset)addIllustration(asset,cover);
  if(next){
   const meta=node('div',undefined,cover,'edition-caption');
   node('span',next.title,meta);
   node('span',String(index+1).padStart(2,'0')+' / '+String(c.episodes.length).padStart(2,'0'),meta);
   const lines=next.body.split('\n\n');
   let at=state.positions[next.id]?.paragraph??0;
   // Never preview an unanswered scene or its manuscript-only outcome.
   const gate=points.find(p=>p.ep===next.id&&p.paragraph===at);
   const substituted=['walk','owner'];
   if(at>0&&(lines[at]==='***'||(gate?.before&&(!hasScene(gate.id)||substituted.includes(gate.id)))))at--;
   const excerpt=node('p',lines[at],cover,'edition-excerpt');
   if(/^[А-ЯЁ]/.test(lines[at]))excerpt.classList.add('initial');
  }
  const step=node('div',undefined,view,'next-step');
  if(!next)node('p',detail,step);
  const resume=button('',run,step,primary+' edition-resume');
  resume.setAttribute('aria-label',label);
  const caption=node('span',undefined,resume);
  if(next)node('small',state.positions[next.id]?'С места остановки':'Начало эпизода',caption,'vp-kicker');
  node('span',label,caption);
  const list=node('details',undefined,view,'toc');
  node('summary','Оглавление',list);
  for(const [i,id] of Object.keys(chapters).entries()){
   if(id===chapterId)continue;
   const label=localTest?'Тест · Перейти к главе '+(i+1):'Глава '+(i+1)+' · '+chapters[id].title;
   button(label,()=>{
    url.hash='';
    if(publicTest)url.searchParams.set('trainingTest','1');
    url.searchParams.set('chapter',id);
    location.assign(url.href);
   },localTest?view:list,quiet);
  }
  for(const [i,ep] of c.episodes.entries()){
   const read=state.story.readIds.includes(ep.id),locked=!story.canRead(state.story,ep.id);
   const item=button('',()=>openEpisode(ep.id),list,'toc-row',locked);
   node('span',String(i+1).padStart(2,'0'),item,'vp-meta');
   node('strong',ep.title,item);
   const status=read?'Прочитано':locked?'Откроется позже':'Читать';
   node('span',read?'✓':locked?'—':'›',item).setAttribute('aria-hidden','true');
   item.setAttribute('aria-label',ep.title+' · '+status)
  }
  if(run!==repeatChapter&&(state.lastEpisode||state.story.readIds.length||state.sceneIds.length)){
   button('Пройти главу с начала',repeatChapter,list,quiet);
   node('p','Прочитанные эпизоды и результаты сохранятся.',list,'vp-meta')
  }
 }
 function reviewLabel(){
  return state.course.later.length%2?'Закончить повторение главы':'Повторить главу · 2 вопроса'
 }
 function repetitions(r){
  const s=state.course,at=now(),pairs=reviewSchedule(s,at)
  if(quiz.length>examSize){
  const block=section()
  block.classList.add('review-plan')
  node('h3','Повторение главы',block)
  if(!pairs.length){
   node('p','Через 1, 3 и 7 дней после финала тебя ждут пары новых задач. Они помогут проверить, что ты помнишь без подсказок.',block,'vp-meta')
  }else{
   node('p','Отсчёт идёт от конца главы. Попробуй вспомнить правила на новых примерах.',block,'vp-meta')
   const list=node('ol',undefined,block,'review-list')
   for(const pair of pairs){
    const item=node('li',undefined,list)
    item.dataset.state=pair.status
    node('span',pair.days===1?'Через день':'Через '+pair.days+' '+(pair.days===3?'дня':'дней'),item)
    const status={done:'Выполнено · 2 из 2',scheduled:dateText(pair.at),ready:pair.done?'Остался 1 вопрос':'Доступно · 2 вопроса',queued:'После предыдущей пары'}
    node('span',status[pair.status],item,'vp-meta')
   }
   if(pairs.some(pair=>pair.status==='ready'))button(reviewLabel(),()=>go('spaced'),block)
   if(s.later.length)button('Ответы на повторении · '+score(s.later)+' из '+s.later.length,()=>go('history'),block,quiet)
  }
  }
  const topics=section(),count=r.reviewQueue.length
  node('h3','Повторение по темам',topics)
  const dates=r.units.map(u=>u.availableAt).filter(t=>t!==null&&t>at)
  if(count){
   node('p','Вспомни правило до разбора. Так можно понять, какие темы ещё требуют практики.',topics,'vp-meta')
   button('Повторить '+count+' '+plural(count,'тему','темы','тем'),()=>go('review'),topics)
  }else if(dates.length){
   node('p','Следующее задание откроется '+dateText(Math.min(...dates))+'. Проверь, сможешь ли ты вспомнить правило без подсказки.',topics,'vp-meta')
  }else node('p','Открой урок в «Практике». Через день можно будет проверить, что запомнилось.',topics,'vp-meta')
 }
 function sharedLesson(id){
  if(!id)return null;
  const cases=practiceQuestions.filter(q=>q.lessonId===id&&!q.id.endsWith('.change'));
  const topic=pilotSkills.find(s=>cases.length&&cases.every(q=>s.cases.includes(q.id)));
  return topic?.id;
 }
 function practiceState(){
  const at=now(),r=learning.derive(state.learning,at);
  const plan=practicePlan(c,r,state.course,at,rules);
  // A choice embedded in the story creates one mistake with two records.
  for(const scene of plan.sceneErrors){
   const q=points.find(p=>p.id===scene.id)?.question;
   if(!q)continue;
   const error=plan.errors.find(e=>e.question.id===q.id);
   if(!error||scene.correct&&!error.correct)continue;
   plan.errors=plan.errors.filter(e=>e!==error);
   if(plan.action.error===error)plan.action={kind:'scene',scene};
  }
  return {...plan,report:r}
 }
 function nextAction(plan){
  const {kind,unit,error,scene}=plan.action;
  if(kind==='review')return [unit.title,'Пора проверить, что осталось в памяти. Сначала ответь самостоятельно.',
   'Повторить тему',()=>go('review')];
  if(kind==='spaced')return [c.chapter.title,'Пришло время вернуться к ситуациям главы.',
   reviewLabel(),()=>go('spaced')];
  if(kind==='error')return [plan.skills.find(u=>u.id===error.unitId).title,
   'В последней попытке была ошибка. Разбери её и попробуй другой пример.',
   'Разобрать ошибку',()=>showMistake(error)];
  if(kind==='scene')return [scene.title,'В сцене возникла трудность. Вернись к решению и сравни последствия.',
   'Разобрать ситуацию',()=>launchScene(scene.id,'review')];
  if(kind==='lesson'){
   const started=plan.report.attempts||Object.keys(state.course.answers).length;
   return [unit.title,started?'Следующая тема для самостоятельной практики.':
    'Начни с короткого урока. Затем определи, кто участвует в движении и в какой роли.',
    started?'Открыть тему':'Начать первый урок',()=>openLesson(unit.id)]
  }
  if(!byScene.has('blind'))return [c.chapter.title,'Можно вернуться к эпизоду и своему решению.','К истории',()=>go('story')];
  return ['Заметь опасность','Найди участок дороги, который не виден водителю.',
   'Тренировать внимание',()=>launchScene('blind','preview')]
 }
 function recommendation(plan,parent=view){
  const compact=parent!==view;
  const [title,reason,label,run]=nextAction(plan);
  const block=node('section',undefined,parent,'practice-lead');
  if(!compact){
   node('h2',title,block);
   node('p',reason,block)
  }
  const action=button(label,run,block,primary);
  action.setAttribute('aria-label',label);
  if(compact)action.title=title
  return block
 }
 function showMistake(error){
  if(page!=='practice')go('practice');
  const item=view.querySelector('[data-mistake="'+error.question.id+'"]');
  item.closest('.mistakes').open=true;
  item.open=true;
  item.querySelector('summary').focus({preventScroll:true});
  item.scrollIntoView({block:'start'})
 }
 function practiceRow(parent,label,copy,shape){
  const row=node('span',undefined,parent,'practice-row');
  const mark=node('span',undefined,row,'practice-mark');
  mark.innerHTML=icon(shape);
  const text=node('span',undefined,row);
  node('strong',label,text);
  if(copy)node('small',copy,text);
  return row
 }
 function practiceLink(parent,label,copy,shape,run){
  const link=button('',run,parent,'practice-link');
  practiceRow(link,label,copy,shape);
  link.setAttribute('aria-label',label);
  return link
 }
 function practiceGroup(label,copy,shape,cls=''){
  const group=node('details',undefined,view,'practice-group '+cls);
  practiceRow(node('summary',undefined,group),label,copy,shape);
  return group
 }
 function mistakes(plan,after,tasks=[]){
  const {errors,sceneErrors}=plan;
  const open=[...errors,...sceneErrors].filter(e=>!e.correct).length;
  const summary=open?'Осталось разобрать · '+open:errors.length||sceneErrors.length?
   'Ошибки исправлены. Можно вернуться к разбору.':'Пока нет ошибок';
  const group=practiceGroup('Разбор ошибок',summary,'redo','mistakes');
  if(after)after.after(group);
  if(!errors.length&&!sceneErrors.length)node('p','Здесь появятся вопросы и сцены, в которых ты ошибся.',group,'vp-meta');
  for(const entry of errors){
   const q=entry.question,detail=node('details',undefined,group,'mistake');
   detail.dataset.mistake=q.id;
   node('summary',(entry.correct?'Исправлено · ':'')+q.question,detail);
   node('p',q.feedback,detail);
   const other=practiceQuestions.filter(x=>x.lessonId===entry.unitId&&x.id!==q.id);
   const example=other.find(x=>!plan.report.outcomes.some(o=>o.questionId===x.id))||other[0];
   if(example&&!tasks.some(t=>t.origin===q.id))button('Другой пример по теме',()=>{
    lessonOrigin='practice';
    lessonId=example.lessonId;
    questionIndex=practiceQuestions.filter(x=>x.lessonId===lessonId).indexOf(example);
    go('question')
   },detail)
  }
  for(const {id,title,i,correct} of sceneErrors){
   const source=points.find(p=>p.id===id)?.question?.id;
   if(!correct&&tasks.some(t=>t.id===source)){
    node('p',title+' · В общей тренировке',group,'vp-meta');
    continue;
   }
   button(title+' · '+(decisionNames[id]?.[i]??'Вопрос')+(correct?' · Исправлено':''),
    ()=>launchScene(id,correct?'preview':'review'),group,'topic-link')
  }
  return group
 }
 let training;
 const clockText='Проверьте дату и время устройства. Тренировка приостановлена, предыдущие ответы сохранены.';
 function resultText(s){
  if(authorReview&&reviewBank==='P0-03'){
   const guided=s.answers.filter(a=>a.guided).length;
   return 'Проверено вопросов · '+(s.answers.length-guided)+' · Контрастов · '+guided;
  }
  const count=s.tasks.filter(t=>t.kind!=='contrast').length;
  const correct=s.answers.filter(a=>a.correct&&!a.hinted&&!a.guided).length;
  const guided=s.answers.filter(a=>a.guided).length;
  return 'Верно самостоятельно · '+correct+' из '+count+
   ' · С подсказкой · '+s.answers.filter(a=>a.hinted&&!a.guided).length+
   (guided?' · После разбора · '+guided:'');
 }
 function trainingAction(fn){
  try{fn()}catch(err){
   storage.textContent=err.message==='clock'?clockText:'Не удалось сохранить тренировку. Откройте «Практику» заново.';
  }
 }
 async function trainingLead(local){
  const slot=node('section','Собираем ситуации…',view,'app-section');
  slot.setAttribute('aria-live','polite');
  try{
   // Allow the reader to finish opening a new chapter profile first.
   await Promise.resolve();
   const localReview=local?.plan.report.reviewQueue[0]?.questionId;
   const localScenes=local?.plan.sceneErrors.filter(e=>!e.correct)
    .map(e=>points.find(p=>p.id===e.id)?.question?.id).filter(Boolean);
   const next=await prepare(localStorage,{test:testing,review:authorReview?reviewBank:false,localReview,localScenes},now());
   if(!slot.isConnected)return;
   training=next;
   if(local&&!next.blocked){
    const {plan,lead,group}=local;
    const recommendation=plan.action;
    const source=recommendation.error?.question.id??points.find(p=>p.id===recommendation.scene?.id)?.question?.id;
    const due=plan.report.reviewQueue[0]?.questionId;
    if(next.tasks.some(t=>t.id===source||recommendation.kind==='review'&&t.id===due))lead.remove();
    const resolved=id=>{
     const error=plan.report.outcomes.findLast(o=>o.questionId===id&&!o.correct);
     return error&&next.resolved(id,error.at);
    };
    for(const entry of plan.errors)if(resolved(entry.question.id))entry.correct=true;
    for(const entry of plan.sceneErrors){
     const id=points.find(p=>p.id===entry.id)?.question?.id;
     if(id&&resolved(id))entry.correct=true;
    }
    if(source&&resolved(source))lead.remove();
    group.remove();
    mistakes(plan,lead.isConnected?lead:slot,next.tasks);
   }
   slot.replaceChildren();
   if(next.blocked){slot.textContent=clockText;return}
   const n=next.tasks.length;
   node('h2',authorReview?'REVIEW · '+reviewBank:'Общая тренировка',slot);
   if(authorReview)node('p','Черновики без экспертной проверки. Ответы хранятся отдельно.',slot,'vp-meta');
   if(next.previous?.finished)node('p',resultText(next.previous),slot,'vp-meta');
   if(!n){node('p','Пока нет новых ситуаций. Вернитесь после следующего урока.',slot);return}
   const due=next.tasks.filter(t=>t.kind==='review').length;
   const errorCount=next.tasks.filter(t=>['mistake','retry'].includes(t.kind)).length;
   const summary=[due&&'К повторению · '+due,errorCount&&'По ошибкам · '+errorCount].filter(Boolean);
   node('p',summary.join('   /   ')|| (authorReview?'Только для проверки материалов':'Задачи по темам открытых глав'),slot,'vp-meta');
   const target=next.tasks[next.pending?next.previous.position:0];
   const topic=next.skills.find(s=>s.id===target?.skill);
   if(topic)node('p',topic.title+' · '+sharedLabel(topic),slot,'vp-meta');
   const label=next.pending?'Продолжить тренировку':'Начать · '+n+' '+plural(n,'ситуация','ситуации','ситуаций');
   button(label,()=>trainingAction(()=>{next.start(now());go('training')}),slot,primary);
  }catch{slot.textContent='Не удалось собрать тренировку. Сохранения глав не изменены.'}
 }
 function trainingPage(){
  const s=training.session;
  backLink(authorReview?'Проверка материалов':'Практика');
  if(s.finished){
   head('Тренировка завершена',authorReview?'REVIEW · Без зачёта':'Общая практика');
   node('p',resultText(s));
   for(const a of s.answers){
    const {q}=training.index.get(a.id);
    const line=node('details',undefined,view,'app-section');
    node('summary',q.question,line);
    node('p','Ваш ответ · '+q.options.find(o=>o.id===a.option).text+(a.hinted?' · С подсказкой':''),line);
    if(a.guided)node('p','После разбора · Без зачёта',line,'vp-meta');
    node('p',q.feedback,line)
   }
   if(!authorReview){
    const target=state.lastEpisode||store.resume(state)?.id;
    button(target?'Вернуться к чтению':'К оглавлению',()=>target?openEpisode(target):go('story'),view,primary);
   }
   button(authorReview?'К проверке материалов':'К тренировкам',()=>go('practice'),view,quiet);
   return
  }
  const task=s.tasks[s.position],{q,parent,chapter,hint}=training.index.get(task.id);
  const a=s.answers[s.position];
  const kind={review:'Повторение',mistake:'По ошибке',retry:'Ещё раз',practice:'Практика',contrast:'После разбора · Без зачёта'}[task.kind];
  node('p',(authorReview?'REVIEW · Без зачёта':kind)+'  ·  '+(s.position+1)+' из '+s.tasks.length,view,'vp-kicker');
  node('p',authorReview?q.id:chapters[chapter].title,view,'vp-meta').style.overflowWrap='anywhere';
  if(authorReview&&q.sourceQuestionId)node('p','Источник · '+q.sourceQuestionId,view,'vp-meta');
  if(parent?.context)node('p',parent.context);
  if(q.context)node('p',q.context);
  if(q.diagram)addDiagram(q.diagram);
  node('h3',q.question);
  if(a){
   const option=q.options.find(o=>o.id===a.option);
   node('p','Ваш ответ · '+option.text+(a.hinted?' · С подсказкой':''),view,'vp-meta');
   const coaching=training.coaching;
   showFeedback({correct:a.correct,feedback:[coaching?.reason,option.feedback,q.feedback,q.debrief].filter(Boolean).join(' ')},
     q.options.find(o=>o.id===q.correctOptionId).text);
   if(authorReview)node('p','ПДД · '+q.clauses+' · Требует экспертизы',view,'vp-meta');
   else guideLink(view,q.lessonId);
   if(coaching?.next){
    node('p',coaching.change+' · Без зачёта',view,'vp-meta');
    button('Попробовать другой случай',()=>trainingAction(()=>{
     training.advance(now(),true);renderAtTop()
    }),view,quiet);
   }
   button(s.position+1===s.tasks.length?'Завершить тренировку':'Дальше',()=>trainingAction(()=>{
    training.advance(now());renderAtTop()
   }),view,primary);
  }else{
   if(s.hint){node('p',hint,view,'vp-feedback');guideLink(view,q.lessonId)}
   choiceUI(q.options,false,([id])=>trainingAction(()=>{training.answer(id,now());renderAtTop()}));
   if(!s.hint)button('Подсказка · без зачёта',()=>trainingAction(()=>{training.hint(now());renderAtTop()}),view,quiet)
  }
 }

 function riskPage(){
  backLink('Проверка материалов');
  const risk=riskReview(localStorage);
  const repeat=risk.round==='repeat';
  const {zone,action}=risk.current;
  head('Предвидеть опасность','REVIEW · '+(repeat?'После объяснения':'Первая попытка'));
  node('p','Вы едете прямо. Справа у края дороги припаркован фургон.');
  if(repeat)node('p','Теперь из-за фургона виден человек, который шагает на вашу полосу.');
  if(!zone)node('h3',repeat?'Где теперь виден человек?':'Откуда человек может внезапно выйти на вашу полосу?');
  const road=node('div');
  road.style.position='relative';
  const image=node('img',undefined,road,'vp-media');
  image.src='docs/practice-risk-review/road.svg'+(repeat?'#visible':'');
  image.alt='Вид сверху. Вы движетесь вверх по схеме. Фургон стоит у правого края.';
  for(const z of zones){
   const pin=button(z.letter,()=>trainingAction(()=>{risk.mark(z.id);renderAtTop()}),road,
    z.id===zone?'vp-btn--primary':'',!!zone);
   pin.setAttribute('aria-label',z.letter+' · '+z.label);
   pin.setAttribute('aria-pressed',String(z.id===zone));
   pin.style.cssText='position:absolute;left:'+z.x+'%;top:'+z.y+'%;transform:translate(-50%,-50%);width:44px;height:44px;padding:0;opacity:1';
  }
  if(!zone)return;
  node('p','Отметка · '+zones.find(z=>z.id===zone).label,view,'vp-meta');
  node('h3','Как поступить за рулём?');
  const options=actions;
  if(!action){
   choiceUI(options,false,([id])=>trainingAction(()=>{risk.choose(id);renderAtTop()}));
   return;
  }
  node('p','Ваш ответ · '+options.find(x=>x.id===action).text,view,'vp-meta');
  const location=assessZone(risk.round,zone);
  const reason=repeat?'Человек уже выходит на полосу. Снижайте скорость сразу, вплоть до остановки.':
   'Фургон ограничивает обзор вдоль тротуара. Чем выше скорость, тем больше пути машина проходит за время реакции и торможения. Заранее снизьте скорость, чтобы успеть остановиться, если человек выйдет на полосу.';
  node('p',location,view,'vp-meta');
  showFeedback({correct:action==='slow',feedback:reason},options.find(x=>x.id==='slow').text);
  node('p','ПДД · 10.1 · Редакция 08.09.2026 · Требует экспертизы',view,'vp-meta');
  if(!repeat){
   button('Повторить с другим обзором',()=>trainingAction(()=>{risk.repeat();renderAtTop()}),view,primary);
  }else{
   const first=node('details',undefined,view,'app-section');
   node('summary','Первая попытка',first);
   node('p','Отметка · '+zones.find(z=>z.id===risk.first.zone).label,first);
   node('p','Ваш ответ · '+options.find(x=>x.id===risk.first.action).text,first);
   button('К проверке материалов',()=>go('practice'),view,primary);
  }
 }
 function practice(){
  const plan=practiceState();
  const fresh=!plan.report.attempts&&!Object.keys(state.course.answers).length&&!state.course.start;
  if(authorReview){
   head('Проверка материалов','Локальный REVIEW');
   node('p','Черновики для авторской и экспертной проверки. Результаты отделены от обучения.',view,'vp-meta');
   for(const bank of Object.keys(reviewBanks)){
    button(bank+' · REVIEW',()=>{reviewBank=bank;go('p0')},view,quiet);
   }
   button('Предвидеть опасность · REVIEW',()=>go('risk'),view,quiet);
   button('Экзамен · REVIEW',()=>go('exam'),view,quiet);
   return;
  }
  titleBlock('Практика',fresh?'Первая тренировка':'Сегодня  ·  Личная подборка',firstChapter?'scenes/metro-wheel':null);
  const local={plan};
  trainingLead(local);
  local.lead=recommendation(plan);
  local.group=mistakes(plan);
  if(firstChapter){
  const crossing=hasScene('metro')||state.metro?.driver;
  if(crossing){
   const group=node('section',undefined,view,'practice-crossing');
   practiceLink(group,'А что, если…?',transfer.title+' · '+transfer.purpose,'fork',()=>go('transfer'));
   button(state.metro?.transfer?'Решить задачу ещё раз':'Решить задачу о переходе',()=>go('transfer'),group,quiet)
  }else{
   practiceLink(view,'А что, если…?','К метро · Сравни условия у перехода','fork',()=>launchScene('metro','preview'))
  }
  practiceLink(view,'Тренировка внимания','За фургоном · Заметь опасность','eye',()=>launchScene('blind','preview'));
  }
  practiceLink(view,'Справочник','Поиск по пункту ПДД, теме или слову','story',()=>openGuide());
  const lessons=practiceGroup('Уроки по темам','Выбери тему и реши задания','story');
  for(const lesson of c.lessons){
   const n=practiceQuestions.filter(q=>q.lessonId===lesson.id).length;
   const link=button('',()=>openLesson(lesson.id),lessons,'topic-link');
   node('span',lesson.title,link);
   node('small',n+' '+plural(n,'задание','задания','заданий'),link,'vp-meta')
  }
  if(firstChapter)practiceLink(view,'Дорожные сцены','Свободный просмотр без записи ответа','practice',()=>go('scenes'));
  if(sim)practiceLink(view,'Дорожные лаборатории','Задачи с разбором каждого решения','progress',()=>go('labs'));
  node('p','Материалы требуют проверки преподавателем ПДД.',view,'app-draft')
 }
 function sharedLabel(skill){
  if(skill.status==='studied'&&skill.transfer)return 'Перенос проверен · Нужно повторение';
  if(skill.status==='studied'&&skill.next)return 'Попробуйте в другой главе';
  return skillLabels[skill.status];
 }
 async function sharedSkillMap(){
  const slot=node('section',undefined,view,'skill-map');
  node('h2','Навыки в разных главах',slot);
  const list=node('ol',undefined,slot,'skill-list');
  try{
   const next=await prepare(localStorage,{test:testing,review:false},now());
   if(!slot.isConnected)return;
   if(next.blocked){node('p',clockText,slot);return}
   for(const skill of next.skills){
    const row=node('li',undefined,list);
    row.dataset.skill=skill.id;
    row.dataset.status=skill.status;
    const link=button('',()=>go('practice'),row,'skill-link');
    const marker=node('span',({confirmed:'✓',repair:'!',studied:'•'})[skill.status]||'',link,'skill-node');
    marker.setAttribute('aria-hidden','true');
    const text=node('span',undefined,link);
    node('strong',skill.title,text);
    node('small',sharedLabel(skill),text);
   }
  }catch{node('p','Сейчас не удалось прочитать результаты глав.',slot)}
 }
 function skillMap(plan){
  const {report:r}=plan;
  const skills=plan.skills.filter(u=>!sharedLesson(u.id));
  const map=node('section',undefined,view,'skill-map');
  const line=node('div',undefined,map,'skill-heading');
  node('h2','Другие темы главы',line);
  const help=node('details',undefined,map,'skill-help');
  node('summary','Как считаем',help);
  node('p','Для подтверждения нужны верные первые ответы в разных заданиях и самостоятельное повторение спустя время. Чтение и исправление после подсказки не засчитываются.',help);
  const list=node('ol',undefined,map,'skill-list');
  for(const u of skills){
   const li=node('li',undefined,list);
   li.dataset.status=u.status;
   const first=r.reviewQueue[0]?.unitId===u.id;
   const link=button('',()=>first?go('review'):openLesson(u.id),li,'skill-link');
   const marker=node('span',({confirmed:'✓',repair:'!',studied:'•'})[u.status]||'',link,'skill-node');
   marker.setAttribute('aria-hidden','true');
   const text=node('span',undefined,link);
   node('strong',u.title,text);
   node('small',skillLabels[u.status]+(u.reviewQuestion?' · Пора повторить':''),text)
  }
  const current=plan.action;
  const source=current.error?.question.id??points.find(p=>p.id===current.scene?.id)?.question?.id;
  if(!sharedLesson(current.unit?.id)&&!pilotSkills.some(s=>s.cases.includes(source)))recommendation(plan,map);
  const strengths=skills.filter(u=>u.status==='confirmed');
  if(strengths.length){
   node('div','Сильные стороны',map,'vp-kicker');
   for(const u of strengths)node('p',c.lessons.find(l=>l.id===u.id).objective,map,'strengths')
  }
 }
 function chapterSummary(){
  const s=state.course,block=section(),a=Object.values(s.answers),p=story.progress(state.story);
  block.classList.add('chapter-summary');
  node('h3','Чтение · '+c.chapter.title,block);
  node('span','Прочитано эпизодов · '+p.read+' из '+p.episodes,block);
  node('span','Выполнено заданий · '+answered()+' из '+keys.length,block);
  const meter=node('progress',undefined,block);meter.max=keys.length;meter.value=answered();meter.setAttribute('aria-label','Задания в истории');
  if(a.length)node('span','Верно с первой попытки · '+a.filter(x=>x.first).length+' из '+a.length+' ответов',block,'vp-meta');
  const missing=missingScene();
  if(missing&&p.read===p.episodes)button('К заданию · '+missing[2],()=>launchScene(missing[0]),block);
  if(!s.start){node("span","Проверка откроется после финала главы.",block,"vp-meta");return}
  if(s.exam.length<examSize)node('span','Итоговая проверка · '+s.exam.length+' из ' +examSize,block,'vp-meta')
  if(s.exam.length===examSize){
   const first=s.firstExam?.length===examSize&&(!rules.scored||score(s.firstExam)!==score(s.exam))
   node('strong',(pass(s.exam)?'Проверка пройдена':'Последняя попытка')+' · '+score(s.exam)+' из ' +examSize+(first?' (с первой попытки — '+score(s.firstExam)+' из '+examSize+')':''),block);
   if(!pass(s.exam)&&s.passed)node('span','Предыдущий зачёт сохранён.',block,'vp-meta')
  }
  button(s.exam.length===examSize?'Разобрать ответы':s.exam.length?'Продолжить проверку':'Проверить себя',()=>go('final'),block);
 }
 function assessment(rulesForPage=rules){
  const independent=page==='reviewFinal'&&authorReview
  const ticket=page==='ticket'
  const {quiz,size:examSize,choiceOrder,submit,retryExam,score,pass,diagrams,scored}=rulesForPage
  const local=independent?reviewAssessment.openAssessment(localStorage):null
  const s=local?local.state:ticket?state.course.tickets[rulesForPage.chapterId]:state.course
  const persist=local?local.save:save
  const later=!independent&&!ticket&&page!=='final',a=later?s.later:s.exam,base=later?examSize:0
  if(independent||ticket||page==='final'&&finalOrigin==='exam')backLink("Экзамен")
  else if(page==="spaced"&&reviewOrigin==="practice")backLink("Практика")
  else backLink("К прогрессу",()=>go("progress"))
  if(!later&&s.needsBriefing){
   head('Перед проверкой',c.chapter.title)
   node('p','В разборы ситуаций добавились важные условия. Прочитай их перед самостоятельной проверкой.')
   for(const point of points){
    if(!point.question?.debrief||!s.answers[point.id+'0'])continue
    node('h3',byScene.get(point.id)[2])
    node('p',point.question.debrief)
   }
   button('Начать проверку',()=>{delete s.needsBriefing;save();renderAtTop()},view,primary)
   return
  }
  const showResults=page==='history'||a.length===examSize||(later&&due(s)>now())
  if(!showResults){
   const index=a.length,question=quiz[base+index]
   head(question[0],(independent?'REVIEW':ticket?'Билет '+(ticketNumber+1):later?'Повторение':'Проверка главы')+' · '+(index+1)+' из ' +examSize)
  if(!independent&&firstChapter&&!later&&index===0)node("p","Разбор откроется после всех ответов. Для зачёта нужно не менее пяти правильных ответов, включая последние три задачи.",view,"vp-meta")
   if(!later&&diagrams?.[index])addDiagram(diagrams[index])
   const savedOrder=later?s.laterOrder:s.examOrder
   const order=choiceOrder(s,later)[index]
   if(!savedOrder)persist()
   const row=section()
   let sent=false
   for(const n of order)button(question[n],()=>{
    if(sent||a.length!==index)return
    sent=true
    const recorded=(independent||ticket||later)?submit(s,n,later,now()):submitFinal(state,n,now())
    if(recorded)persist()
    if(later&&a.length%2===0)page='history'
    renderAtTop()
   },row,'vp-btn--full')
   button('Вернуться позже',()=>go(independent||ticket?'exam':'story'),view,quiet)
   return
  }
  head(score(a)+' из '+a.length,independent?'REVIEW · Разбор ответов':later?'Отложенные задания':pass(a)?'Проверка пройдена':'Разбор попытки')
  if(!independent&&firstChapter&&!later&&!pass(a))node('p','Для зачёта нужны пять верных ответов из шести, включая задания 4, 5 и 6. Повтори сцены у вопросов, вызвавших трудности.')
  if(!independent&&!scored&&s.firstExam?.length===examSize){
   node('p','Первая попытка · '+score(s.firstExam)+' из '+examSize,view,'vp-meta')
  }
  for(const [i,n] of a.entries()){
   const [q,right,,,reason,rule,scene]=quiz[base+i]
   const b=section()
   b.append(answerStatus(n===1,(i+1)+' · '+(n===1?'Верно':'Неверно')))
   node('p',q,b)
   if(scored||n!==1)node('p','Твой ответ · '+quiz[base+i][n],b)
   if(!scored){
    if(s.firstExam?.[i]&&s.firstExam[i]!==n)node('p','В первый раз · '+quiz[base+i][s.firstExam[i]],b,'vp-meta')
    node('strong','Правильный ответ · '+right,b)
   }else if(n!==1)node('strong',right,b)
   node('p',reason,b)
   if(independent||diagrams)node('p',rule,b,'vp-meta')
   else b.insertAdjacentHTML('beforeend',ruleCard(rule,base+i===8?'belt':scene))
   if(!independent&&!ticket&&n!==1)button('Повторить · '+byScene.get(scene)[2],()=>launchScene(scene,'preview'),b)
  }
  if(!independent&&!later)button('Пройти заново',()=>{if(retryExam(s)){save();renderAtTop()}},view,quiet)
  if(independent)button('К проверке материалов',()=>go('exam'),view,primary)
  else if(ticket)button('К билетам',()=>go('exam'),view,primary)
  else button('К прогрессу',()=>go('progress'),view,primary)
 }

 function openContents(){
  if(page!=='story')go('story');
  const contents=view.querySelector('.toc');
  contents.open=true;
  const summary=contents.querySelector('summary');
  summary.focus({preventScroll:true});
  summary.scrollIntoView({block:'start'})
 }
 function navigation(){
  const reading=page==='reader';
  view.dataset.page=page;
  header.classList.toggle('reading-bar',reading);
  const menu=button('',openContents,header,quiet);
  menu.innerHTML=icon('menu');
  menu.setAttribute('aria-label','Оглавление');
  if(reading){
   const toggle=button('Разделы',()=>{
    nav.hidden=!nav.hidden;
    toggle.setAttribute('aria-expanded',String(!nav.hidden));
    if(!nav.hidden)nav.querySelector('[aria-current]')?.focus({preventScroll:true})
   },header,quiet+' sections-toggle');
   toggle.setAttribute('aria-controls','nav');
   toggle.setAttribute('aria-expanded','false');
   nav.onkeydown=e=>{
    if(e.key==='Escape'){toggle.click();toggle.focus({preventScroll:true})}
   }
  }else{
   nav.onkeydown=null;
   const brand=node('div','В пути',header,'brand');
   node('span','.',brand)
  }
  if(publicTest)node('span',reading?'Тест':'Тестовый режим',header,'vp-kicker');
  const size=button('Аа',()=>go('settings'),header,quiet+' text-size',page==='settings');
  size.setAttribute('aria-label','Настройки');
  size.title='Настройки и размер текста';
  for(const [id,title] of sections){
   const b=node('button',undefined,nav);
   b.type='button';
   b.innerHTML=icon(id);
   node('span',title,b);
   if(active()===id)b.setAttribute('aria-current','page');
   b.onclick=()=>go(id)
  }
 }
 function titleBlock(title,caption,art){
  node('div',caption,view,'vp-kicker');
  node('h1',title);
  if(art){
   const img=node('img',undefined,view,'edition-banner');
   img.alt='';
   img.src='./assets/'+art+'.webp'
  }
 }
 function exam(){
  if(authorReview){
   backLink('Проверка материалов',()=>go('practice'));
   titleBlock('Экзамен','REVIEW · Независимая проверка');
   const {state:attempt}=reviewAssessment.openAssessment(localStorage);
   const count=reviewAssessment.assessmentCourse.size;
   const answered=attempt.exam.length;
   node('p','Разбор откроется после всех ответов. Результат хранится отдельно от обучения.');
   node('p','Отвечено · '+answered+' из '+count,view,'vp-meta');
   button(answered===count?'Разобрать ответы':answered?'Продолжить проверку':'Начать проверку',
     ()=>go('reviewFinal'),view,primary);
   return;
  }
  titleBlock('Экзамен','Самопроверка  ·  '+c.chapter.title,firstChapter?'chapter-01/key':null);
  const test=section();
  node('h2','Проверка главы',test);
  const course=state.course;
  if(course.start){
   const done=course.exam.length===examSize;
   node('p',done?'Результат проверки · '+score(course.exam)+' из ' +examSize:firstChapter?'Шесть вопросов по первой главе.':''+examSize+' вопросов по главе.',test,'vp-meta');
   button(done?'Разобрать ответы':course.exam.length?'Продолжить проверку':'Проверить себя',()=>go('final'),test,primary)
  }else{
   node('p',firstChapter?'Шесть вопросов откроются после финала «До субботы».':''+examSize+' вопросов откроются после завершения главы.',test);
   const [label,,run]=nextStep();
   button(label,run,test,primary)
  }
  const future=section();
  if(rules.tickets.length){
   node('h3','Пробные билеты',future);
   if(course.firstExam?.length!==examSize){
    node('p','Сначала пройди проверку главы. Затем разбери ошибки и попробуй два билета.',future);
    return
   }
   node('p','Повтори сложные темы в практике. В билетах собраны вопросы пройденных глав. Без таймера и дополнительных блоков. Результат только для тренировки.',future,'vp-meta');
   button('К практике',()=>go('practice'),future,quiet);
   rules.tickets.forEach((ticket,i)=>{
    const {exam}=course.tickets[ticket.chapterId];
    const done=exam.length===ticket.size;
    node('p',done?'Верно · '+ticket.score(exam)+' из '+ticket.size:'Отвечено · '+exam.length+' из '+ticket.size,future,'vp-meta');
    button('Билет '+(i+1),()=>{ticketNumber=i;go('ticket')},future)
   });
   return
  }
  node('h3','Пробный экзамен по теории',future);
  node('p','Откроется после проверки вопросов преподавателем.',future,'vp-meta');
  node('h3','Вождение по Москве',future);
  node('p','Практическая мини-игра появится позже.',future,'vp-meta')
 }
 function switchTrainingMode(enabled){
  try{
   if(enabled)localStorage.setItem(trainingKey,mainChapterId);
   else localStorage.removeItem(trainingKey);
  }catch{
   storage.textContent='Не удалось переключить режим. Проверьте доступ к хранилищу.';
   return;
  }
  url.search=enabled?'?trainingTest=1':'';
  url.hash='';
  location.replace(url.href);
 }
 function confirmReaderReset(trigger){
  const dialog=node('dialog',undefined,document.body,'reader-reset vp-stack');
  dialog.setAttribute('aria-labelledby','reset-title');
  dialog.setAttribute('aria-describedby','reset-description');
  node('h2','Начать обучение заново?',dialog).id='reset-title';
  node('p','Тестовый прогресс всех 16 глав будет удалён. Настройки сохранятся.',dialog).id='reset-description';
  const cancel=button('Отмена',()=>dialog.close(),dialog);
  cancel.autofocus=true;
  const confirm=button('Начать заново',()=>{
   confirm.disabled=true;
   try{resetReaderTest(localStorage)}catch{
    message.textContent='Не удалось сбросить тестовый прогресс. Проверьте доступ к хранилищу.';
    confirm.disabled=false;
    cancel.focus();
    return;
   }
   if(publicTest){
    switchTrainingMode(true);
    return;
   }
   url.search='?readerTest=1';
   url.hash='';
   location.replace(url.href);
  },dialog,primary);
  const message=node('p','',dialog,'vp-meta');
  message.setAttribute('role','alert');
  dialog.onclose=()=>{dialog.remove();trigger.focus({preventScroll:true})};
  dialog.showModal();
 }
 function render(){
  view.style.removeProperty('padding-bottom');
 apply();view.replaceChildren();header.replaceChildren();nav.replaceChildren();nav.hidden=authorReview||page==="reader";header.hidden=authorReview;nav.classList.add("app-tabs");
 navigation();
 try{parents[page]?tg?.BackButton?.show():tg?.BackButton?.hide()}catch{}
 if(page==="ending"){
  head(c.chapter.title,'Глава '+chapterNumber+' · прочитана')
  if(firstChapter)node("p","Макс записался в автошколу. Что тебе запомнилось за эту неделю?")
  const [label,detail,run]=nextStep();node('p',detail,view,'vp-meta');button(label,run,view,primary);
  button("К оглавлению",()=>go("story"),view,quiet)
 }else if(page==="reviewFinal"&&authorReview){assessment(reviewAssessment.assessmentCourse)
 }else if(page==="exam"){exam()
 }else if(page==="ticket"){assessment(rules.tickets[ticketNumber])
 }else if(["final","spaced","history"].includes(page)){assessment()
 }else if(page==="scenes"){
 backLink("Практика");head("Дорожные сцены","До субботы · 8.0 RC3");
 node("p","Здесь можно пройти любую сцену без записи результата. В истории первая попытка сохраняется.",view,"vp-meta");
 const list=node("div",undefined,view,"scene-list");
 for(const [id,day,label] of chapterScenes){
  const b=button("",()=>launchScene(id,'preview'),list,"scene-jump");
  b.dataset.scene=id;
  node("span",day,b,"vp-meta");node("strong",label,b);node("span","›",b).setAttribute("aria-hidden","true")
 }
 const video=node('details',undefined,view,'toc');
 node('summary','Видео к главе',video);button('Две сцены во дворе · 44 секунды',()=>launchScene('film','preview'),video,quiet);
 }else if(page==="story"){
 home();
 }else if(page==="reader"){
 const ep=c.episodes.find(x=>x.id===epId);
 const a=node("article",undefined,view,"vp-reader app-reader");
 node("div",c.chapter.title+"  ·  "+(weekdays[ep.day-1]),a,"vp-kicker");
 node("h1",ep.title,a);
 const illustrations=c.assets.filter(asset=>asset.episodeId===ep.id&&
   (asset.status==="ready"||(localTest&&asset.status==="pending"&&asset.placeholder)));
 for(const [i,p] of ep.body.split("\n\n").entries()){
  const pivot=points.find(g=>g.ep===epId&&g.paragraph===i);
  if(pivot?.before){
   if(pivot.id==="walk"){
    const entry=node("p",approach,a);entry.className="approach";
   }
   if(pivot.id==='metro'){
    node('p','На другой стороне улицы светилась красная буква «М». Макс убрал телефон в карман. Перед переходом мягко качнулся и замер белый фургон.',a)
   }
   const link={yard:'Минутой раньше Макс видел из окна, как Антон захлопнул дверцу. У подъезда курьер слез с велосипеда.',photo:'Макс свёл пальцы. В кадр вернулась вся улица.',cafe:'За стеклом машина притормозила у поворота во двор. По велодорожке ехал человек в зелёной куртке.',blind:'По мокрому асфальту покатился оранжевый мяч. Отец подался к стеклу. Лиза встала рядом.'}[pivot.id];
   if(link)node('p',link,a)
   if(pivot.id==='owner')node('p',p,a);
   if(storyGate(a,pivot.id,i,ep))return;
   if(pivot.id==='cafe'){
    const turn=state.course.answers.cafe0?.last===false
     ? 'Курьер упёрся ногой в асфальт и проводил машину взглядом.'
     : 'Зелёная куртка мелькнула за последним окном. Синяя машина свернула во двор.';
    node('p',turn+' Антон постучал ключами по столу. Макс кивнул на них.',a,'scene-return')
   }
   if(pivot.id==='blind'){
    const stop=state.course.answers.blind1?.last===false
     ? 'Лиза вцепилась в подоконник. Мальчишка замер, пропуская синюю машину. Мяч укатился под припаркованный фургон.'
     : 'Синяя машина остановилась. Мальчишка подхватил мяч и скрылся за фургоном.';
    node('p',stop+' Отец выдохнул. На стекле осталось круглое пятно.',a,'scene-return')
   }

   if(pivot.id==='metro'){
    const crossing=state.metro.driver?.last===false
     ? 'Синяя машина с шорохом пронеслась мимо. Макс постоял у бордюра, глядя ей вслед. Ещё раз посмотрел налево и, убедившись, что путь свободен, перешёл улицу.'
     : 'Из-за белого фургона показался синий капот и замер у самой зебры. Макс дождался, пока обе машины остановятся, убедился, что путь свободен, и перешёл улицу.';
    node('p',crossing+' На ступеньках метро он достал телефон.',a,'metro-return')
   }
   if(pivot.id==="car")node("p","Макс проводил взглядом вторую машину.",a,"scene-return");
   if(pivot.id==="walk"){
    const rest=node("p","Мужчина с бумажным пакетом прошёл мимо. Макс посмотрел налево.",a,"yard-continuation");rest.dataset.paragraph=i;rest.tabIndex=-1;
    const frame=node('figure',undefined,a);const image=node('img',undefined,frame,'vp-media');
    image.src='./assets/autumn/return.webp';image.alt='Отец у руля. Макс смотрит на телефон.';
    image.width=1672;image.height=941;continue
   }
  }
  const line=node("p",pivot?.id==="owner"?"В салоне один за другим щёлкнули два замка.":p==="***"?"· · ·":p,a,p==="***"?"app-break":"");
  line.dataset.paragraph=i;
  for(const asset of illustrations.filter(asset=>asset.afterParagraph===p))addIllustration(asset,a);
  if(pivot&&!pivot.before&&storyGate(a,pivot.id,i,ep))return;
 }
 if(firstChapter&&epId===c.episodes[4]?.id){
  node("h3","В пятницу вечером",a);
  for(const m of c.messages.filter(m=>m.stamp.startsWith("Пт")))node("p",m.sender+" · «"+m.text+"»",a,"letter");
 }
 const next=c.episodes[c.episodes.indexOf(ep)+1];
 button(next?"Дальше · "+next.title:"Завершить главу",()=>{recordPosition();finishEpisode()},view,primary);
 button("К оглавлению",()=>go("story"),view,quiet);
 }else if(page==="transfer"){
  backLink(transferOrigin==="progress"?"Прогресс":"Практика");head(transfer.title,"После сцены «К метро»");
  node("p",transfer.prompt);
  if(feedback===null){
   for(const [label,ok,reason] of transfer.choices)button(label,()=>{
    recordMetro("transfer",ok)
    feedback={correct:ok,feedback:[reason,transfer.explanation].filter(Boolean).join(' ')}
    renderAtTop()
   })
  }else{
   showFeedback(feedback)
   view.insertAdjacentHTML("beforeend",ruleCard("14.1–14.2"));
   button("К прогрессу",()=>go("progress"),view,primary)
  }
 }else if(page==="p0"&&authorReview){
  backLink('Проверка материалов');trainingLead()
 }else if(page==="risk"&&authorReview){riskPage()
 }else if(page==="training"){trainingPage()
 }else if(page==="practice"){
 practice();
 }else if(page==="lesson"){
 backLink(lessonOrigin==="progress"?"Мой путь":"Практика");const l=c.lessons.find(x=>x.id===lessonId);head(l.title,"Урок");lessonBody(l,view);guideLink(view,l.id);if(rules.diagrams)node('p',l.clauses,view,'vp-meta');else view.insertAdjacentHTML("beforeend",ruleCard(l.clauses,['yard','photo','cafe','car'][c.lessons.indexOf(l)]));node("p","Учебный материал пока не прошёл независимую проверку.",view,"app-draft");button("К заданиям",()=>{try{state=store.readLesson(state,l.id,now());save();questionIndex=0;go("question")}catch(err){storage.textContent=err.message}},view,primary);if(sim)for(const lab of sim.labs.filter(x=>sim.lab(x.id).cases.some(s=>s.lessonId===l.id)))button(lab.title,()=>openLab(lab.id));
 }else if(page==="question"||page==="sceneQuestion"){
  const task=page==='sceneQuestion'?choice:null;
  const qs=task?[task.variation?task.point.followUp:task.point.question]:practiceQuestions.filter(q=>q.lessonId===lessonId);
  const q=qs[task?0:questionIndex];
  backLink(task?'Назад':'Урок');
  if(task)head(task.variation?'А что, если…?':byScene.get(task.point.id)[2],c.chapter.title);
  else head("Самостоятельная практика","Вопрос "+(questionIndex+1)+" из "+qs.length);
  if(q.context)node('p',q.context);
  if(q.diagram)addDiagram(q.diagram);
  node("h3",q.question);
  if(!feedback)choiceUI(q.options,false,([option])=>{
   if(feedback)return;
   try{
    if(task?.mode==='preview'){
     feedback={correct:option===q.correctOptionId,feedback:q.feedback};
    }else{
     const guided=task?.variation||(!task&&points.some(p=>p.followUp===q));
     const result=store.answer(state,q.id,option,now(),guided?'hinted':'practice');
     // The scene keeps its first choice. Subsequent attempts live in the learning log.
     const previous=state.story.answers[q.id];
     if(previous&&points.some(p=>p.question===q||p.followUp===q))result.state.story.answers[q.id]=previous;
     state=task?.mode==='review'?{...state,learning:result.state.learning}:result.state;
     if(task&&!task.variation){
      const {id,ep,paragraph}=task.point;
      if(task.mode==='review')recordSceneReview(state.course,id,0,result.correct);
      else{
       record(state.course,id,0,result.correct);
       reread?.done.add(id);
       if(!hasScene(id))state.sceneIds.push(id);
       if(task.origin==='reader'){
        const last=c.episodes.find(e=>e.id===ep).body.split('\n\n').length-1;
        state=store.position(state,ep,Math.min(paragraph+1,last));
       }
      }
     }
     feedback=result;
     save();
    }
    const reason=q.options.find(o=>o.id===option)?.feedback;
    if(reason)feedback.feedback=reason+' '+q.feedback;
    render();document.querySelector("#feedback")?.focus();
   }catch(err){storage.textContent=err.message}
  });
  else{
   const explanation=showFeedback(feedback,q.options.find(o=>o.id===q.correctOptionId).text);
   if(q.debrief)node('p',q.debrief,explanation);
   guideLink(explanation,q.lessonId);
   if(task){
    const more=task.point.followUp&&!task.variation;
    if(more)button('А что, если…?',()=>{task.variation=true;feedback=null;renderAtTop()},view,primary);
    button(task.origin==='reader'?'Продолжить чтение':'Назад',returnFromChoice,view,more?quiet:primary);
   }
   else{
    button("Повторить вопрос",()=>{feedback=null;renderAtTop()});
    button(questionIndex+1<qs.length?"Следующий вопрос":"К уроку",()=>{if(++questionIndex>=qs.length){go("lesson")}else{feedback=null;renderAtTop()}},view,primary)
   }
  }
 }else if(page==="labs"){
 backLink("Практика");head("Дорожные лаборатории");node("p","Во всех лабораториях · "+state.completed.length+" из "+d.cases.length);for(const l of sim.labs){const s=section();node("h3",l.title,s);const done=sim.lab(l.id).cases.filter(q=>state.completed.includes(q.id)).length;node("span","В этой теме · "+done+" из "+l.count,s,"vp-meta");button("Открыть",()=>openLab(l.id),s)}
 }else if(page==="lab"){
 backLink("Лаборатории");const l=sim.lab(labId),q=l.cases[caseIndex];head(l.title,"В этой теме · вопрос "+(caseIndex+1)+" из "+l.cases.length);labView(q);node("h3",q.prompt);
 if(!feedback&&q.multi)node('p','Можно выбрать несколько ответов.',view,'vp-meta');
 if(!feedback)choiceUI(q.options,q.multi,p=>{feedback=sim.evaluate(q.id,p);state=store.complete(state,q.id,feedback);save();render();document.querySelector("#feedback")?.focus()});
 else{showFeedback(feedback,q.options.filter(o=>feedback.correctIds.includes(o.id)).map(o=>o.label).join("; "));button("Повторить",()=>{feedback=null;renderAtTop()});button(caseIndex+1<l.cases.length?"Следующая ситуация":"К лабораториям",()=>{if(++caseIndex>=l.cases.length)go("labs");else{feedback=null;renderAtTop()}},view,primary)}
 node('p','Во всех лабораториях · '+state.completed.length+' из '+d.cases.length,view,'vp-meta');
 if(feedback&&caseIndex+1===l.cases.length){
  const next=sim.labs[sim.labs.findIndex(x=>x.id===labId)+1];
  if(next)button('Следующая тема · '+next.title,()=>openLab(next.id))
 }
 }else if(page==="review"){
 backLink(reviewOrigin==="practice"?"Практика":"Мой путь");head("Повторение по темам");if(reviewFeedback){showFeedback(reviewFeedback);guideLink(view,c.questions.find(q=>q.id===reviewItem?.questionId)?.lessonId);node("p",reviewFeedback.credited?"Отложенная проверка засчитана.":"Тема вернётся через день.",view,"vp-meta");button("Далее",()=>{reviewFeedback=null;reviewItem=null;renderAtTop()},view,primary)}
 else{reviewItem=report().reviewQueue[0]||null;if(reviewItem){const q=c.questions.find(x=>x.id===reviewItem.questionId);if(q.context)node('p',q.context);node("h3",q.question);choiceUI(q.options,false,p=>{try{const r=store.answer(state,q.id,p[0],now(),"review");state=firstChapter?r.state:{...state,learning:r.state.learning};reviewFeedback=r;save();render();document.querySelector("#feedback")?.focus()}catch(err){storage.textContent=err.message}})}else{node("p",firstChapter?"Сейчас нет заданий для повторения. Можно потренироваться в дорожных сценах.":"Сейчас нет заданий для повторения.");const dates=report().units.filter(u=>u.availableAt>now()).map(u=>u.availableAt);if(dates.length)node("p","Ближайшее повторение — "+dateText(Math.min(...dates)));button(firstChapter?"Тренироваться сейчас":"К практике",()=>go(firstChapter?"scenes":"practice"),view,primary)}}
 }else if(page==="progress"){
 titleBlock('Мой путь',chapterLabel+'  ·  '+c.chapter.title);
 const plan=practiceState();
 sharedSkillMap();
 skillMap(plan);
 chapterSummary();
 const log=node('details',undefined,view,'app-section');node('summary','Решения по сценам',log)
 for(const [id,,label,,,,n] of scenes){
  node('h3',label,log)
  for(let i=0;i<n;i++){
   const a=state.course.answers[id+i]
   const reviewed=state.course.sceneReviews?.[id+i]?.correct;
   const linked=points.find(p=>p.id===id)?.question;
   const shared=linked&&pilotSkills.some(topic=>topic.cases.includes(linked.id));
   const status=!a?'Впереди':reviewed?'Исправлено в практике':!a.last?(shared?'Ошибка в сцене':'Повторить'):a.first?'Верно':'Исправлено'
   node('p',(decisionNames[id]?.[i]??'Вопрос')+' · '+status,log,'vp-meta')
  }
 }

 if(state.repeatYard&&!state.course.sceneReviews?.walk1?.correct&&story.canRead(state.story,yardEpisode))button("Повторить · пешеход у выезда",()=>launchScene("walk",'preview'),log)
 if(hasScene('metro')||state.metro?.driver){
  const t=state.metro.transfer;
  node('h3',transfer.title,log)
  node('p',t?(t.last?(t.first?'Верно':'Исправлено'):'Стоит повторить'):'Доступно в «Практике»',log,'vp-meta')
 }
 const p=story.progress(state.story),r=plan.report;
 repetitions(r)
 const topics=node('details',undefined,view,'toc');node('summary','Сведения о занятиях',topics);
 node('p','Уроков прочитано · '+p.lessonsRead+' из '+p.lessons,topics);
 node('p','Попыток в уроках · '+r.attempts+' · В лабораториях выполнено '+state.completed.length+' из '+d.cases.length,topics,'vp-meta');
 if(p.legacyYard)node("p","Задачи ранней версии · "+p.legacyYard+" из 2",topics,"vp-meta");
 node("p","Оценки предварительные. Они не предсказывают результат экзамена.",topics,"app-draft");
 }else if(page==="settings"){
  backLink(settingsFromReader?"Чтение":"Назад");
  head("Настройки");
  const controls=node("div",undefined,view,"app-settings");
  for(const [k,title,opts] of [["theme","Тема",[["system","Системная"],["light","Светлая"],["dark","Тёмная"]]],["readingSize","Размер текста",[["small","18 px"],["normal","20 px"],["large","23 px"],["xlarge","26 px"]]]]){
   const label=node("label",title,controls),select=node("select",undefined,label);
   for(const [value,text] of opts){
    const option=node("option",text,select);
    option.value=value;
    option.selected=state.preferences[k]===value;
   }
   select.onchange=()=>{
    state={...state,preferences:{...state.preferences,[k]:select.value}};
    apply();
    save();
   };
  }
  if(epId&&story.canRead(state.story,epId))button("Вернуться к чтению",()=>openEpisode(epId));
  node("p","Прогресс хранится на этом устройстве. Синхронизации и уведомлений пока нет.",view,"vp-meta");
  if(!localTest){
   node('p','Тестовый режим доступен всем. Прогресс хранится отдельно на этом устройстве.',view,'vp-meta');
   if(!publicTest)button('Включить тестовый режим',()=>switchTrainingMode(true));
  }
  if(testing&&!authorReview){
   const reset=button('Начать обучение заново',()=>confirmReaderReset(reset));
   reset.setAttribute('aria-haspopup','dialog');
   if(publicTest)button('Выйти из тестового режима',()=>switchTrainingMode(false),view,quiet);
  }
  node("p","В пути · Локальная версия для проверки интерфейса",view,"vp-meta");
 }
 }
 if(authorReview)render();
 else if(location.hash==="#chapter"){page="story";render()}
 else if(firstChapter&&byScene.has(location.hash.slice(1))){page="scenes";render();launchScene(location.hash.slice(1),'preview')}
 else if(firstChapter&&(location.hash==="#scenes"||location.hash==="#film")){page="scenes";render();if(location.hash==="#film")launchScene("film",'preview')}
 else if(remembered===chapterId&&state.positions[state.lastEpisode]){
  history.scrollRestoration='manual';
  openEpisode(state.lastEpisode)
 }
 else render();
 if(testing&&!authorReview&&page==='story'&&firstChapter&&!state.lastEpisode){
  view.querySelector('.edition-resume')?.focus({preventScroll:true});
 }
 save();
 if(publicTest&&!storageBlocked&&!storageMessage){
  try{localStorage.setItem(trainingKey,chapterId)}catch{}
 }
 if(!testing&&!storageBlocked&&!storageMessage&&(!sceneLink||requested!==null)&&
    (requested===null||requested===chapterId)){
  try{localStorage.setItem(lastChapterKey,chapterId)}catch{}
 }
 if(firstChapter&&state.roadSound)preloadAudio();
}catch(err){view.replaceChildren();node("h2","Не удалось открыть учебник");node("p",err.message);button("Попробовать ещё раз",()=>location.reload());node("p","Существующее сохранение не удалено.",view,"vp-meta")}
