import {chapters,loadChapter,mainChapterId} from '../src/chapter-registry.mjs';
import {restoreCourse} from '../src/chapter-course.mjs';

// Never fall back to a reader's real save.
const prefix = 'vp_chapter_pilot_1:';
const current = localStorage.getItem(prefix+'active');
const id = Object.hasOwn(chapters,current) ? current : mainChapterId;
const main = document.querySelector('main');
function add(tag,text,parent=main){
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

async function open(){
  const {content,store} = await loadChapter(id);
  const raw = JSON.parse(localStorage.getItem(prefix+id));
  let state = store.restore(raw,null,Date.now());
  if(id===mainChapterId) state.course = restoreCourse(raw?.course);
  const episode = store.resume(state);
  for(const [index,chapter] of Object.keys(chapters).entries()){
    const button = add('button','Глава '+(index+1),document.querySelector('nav'));
    button.disabled = chapter===id;
    button.onclick = ()=>{
      localStorage.setItem(prefix+'active',chapter);
      location.reload();
    };
  }
  if(!episode) return add('p','Глава прочитана.');
  const paragraphs = episode.body.split('\n\n');
  const tasks = content.questions.filter(q=>episode.lessonIds.includes(q.lessonId));
  function save(next){
    localStorage.setItem(prefix+id,JSON.stringify(next));
    state = next;
    render();
  }
  function render(){
    const i = state.positions[episode.id]?.paragraph ?? 0;
    main.replaceChildren();
    add('h1',content.chapter.title);
    add('h2',episode.title);
    add('p',paragraphs[i]);
    for(const asset of content.assets){
      if(asset.status!=='ready'||asset.episodeId!==episode.id||asset.afterParagraph!==paragraphs[i]) continue;
      const img = add('img','');
      img.src = new URL('../'+asset.src,import.meta.url);
      img.alt = asset.alt;
    }
    if(i>0) add('button','Назад').onclick = ()=>save(store.position(state,episode.id,i-1));
    if(i<paragraphs.length-1){
      add('button','Дальше').onclick = ()=>save(store.position(state,episode.id,i+1));
      return;
    }
    for(const q of tasks){
      add('h3',q.question);
      const selected = state.story.answers[q.id];
      if(selected){
        add('p','Ваш ответ — '+q.options.find(o=>o.id===selected).text);
        add('output',(selected===q.correctOptionId?'Верно. ':'Ошибка. ')+q.feedback);
      }else{
        for(const option of q.options){
          add('button',option.text).onclick = ()=>{
            save(store.answer(state,q.id,option.id,Date.now(),'practice').state);
          };
        }
      }
    }
  }
  render();
}
open().catch(error=>add('p',error.message));
