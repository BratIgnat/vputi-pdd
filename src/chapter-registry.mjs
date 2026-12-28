import {createContentEngine} from './content-engine.mjs';
import {createLearningEngine} from './learning-engine.mjs?v=practice1';
import {createAppState} from './app-state.mjs?v=80';

export const mainChapterId = 's01.ch01';
export const chapters = Object.freeze({
  [mainChapterId]: {file:'chapter-01.json?v=80rc2', simulations:'simulations-01.json?v=65'},
  's01.ch02': {file:'chapter-02-pilot.json', pilot:true}
});

async function readJSON(url){
  const response = await fetch(url,{cache:'no-cache'});
  if(!response.ok) throw Error('HTTP '+response.status+' · '+url.pathname);
  return response.json();
}

export async function loadChapter(id, read=readJSON){
  if(!Object.hasOwn(chapters,id)) throw Error('Unknown chapter '+id);
  const entry = chapters[id];
  const load = file => read(new URL('../content/'+file,import.meta.url));
  const [content,simulations] = await Promise.all([
    load(entry.file), entry.simulations ? load(entry.simulations) : {cases:[]}
  ]);
  if(content.chapter?.id!==id) throw Error('Chapter ID mismatch '+id);
  const story = createContentEngine(content);
  for(const group of ['episodes','lessons','questions','messages','assets']){
    for(const item of content[group]){
      if(!item.id.startsWith(id+'.')) throw Error('Foreign ID '+item.id);
    }
  }
  const learning = createLearningEngine(content);
  const store = createAppState(content,simulations,story,learning);
  return {content,simulations,story,learning,store};
}
