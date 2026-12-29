import {createContentEngine} from './content-engine.mjs';
import {createLearningEngine} from './learning-engine.mjs?v=practice1';
import {createAppState} from './app-state.mjs?v=80';
import {createCourse} from './chapter-course.mjs';

import {chapters} from '../content/chapters.mjs?v=two-chapters-1';
export {chapters,mainChapterId} from '../content/chapters.mjs?v=two-chapters-1';

async function readJSON(url){
  const response = await fetch(url,{cache:'no-cache'});
  if(!response.ok) throw Error('HTTP '+response.status+' · '+url.pathname);
  return response.json();
}

// Tickets reuse questions, diagrams and scene IDs without reading another profile.
async function loadTicket(chapterId,{id,items}){
  const rows=await Promise.all(items.map(async ([number,index])=>{
    const source=chapters['s01.ch'+String(number).padStart(2,'0')];
    const {default: bank}=await import('../content/'+source.course);
    const row=bank.exam[index-1], diagram=bank.diagrams[index-1];
    if(!row||!diagram)throw Error('Missing ticket item '+number+'/'+index);
    return {row,diagram,scene:bank.scenes.find(s=>s[0]===row[6])};
  }));
  const scenes=[...new Set(rows.map(x=>x.scene))];
  return createCourse({chapterId:chapterId+'.'+id,scenes,exam:rows.map(x=>x.row),
    diagrams:rows.map(x=>x.diagram),minimum:null,required:[],reviewDays:[],later:[]});
}

export async function loadChapter(id, read=readJSON){
  if(!Object.hasOwn(chapters,id)) throw Error('Unknown chapter '+id);
  const entry = chapters[id];
  const load = file => read(new URL('../content/'+file,import.meta.url));
  const [content,simulations,definition] = await Promise.all([
    load(entry.file), entry.simulations ? load(entry.simulations) : {cases:[]}, import('../content/'+entry.course)
  ]);
  const tickets=await Promise.all((definition.default.tickets??[]).map(t=>loadTicket(id,t)));
  const course = createCourse(definition.default,tickets);
  if(content.chapter?.id!==id||course.chapterId!==id) throw Error('Chapter ID mismatch '+id);
  const story = createContentEngine(content);
  for(const group of ['episodes','lessons','questions','messages','assets']){
    for(const item of content[group]){
      if(!item.id.startsWith(id+'.')) throw Error('Foreign ID '+item.id);
    }
  }
  const occupied = new Set();
  const points = course.scenes.map(([sceneId,,,,ep,prefix,count,task])=>{
    const episode = content.episodes.find(e=>e.id===ep);
    const lines = episode?.body.split('\n\n') ?? [];
    const matches = lines.flatMap((line,i)=>line.startsWith(prefix)?[i]:[]);
    const paragraph = matches[0], location = ep+':'+paragraph;
    if(!prefix||matches.length!==1||occupied.has(location)) throw Error('Invalid scene anchor '+sceneId);
    occupied.add(location);
    const question = task && content.questions.find(q=>q.id===task.questionId);
    if(task && (task.type!=='choice'||count!==1||!question||!episode.lessonIds.includes(question.lessonId))){
      throw Error('Invalid scene task '+sceneId);
    }
    const followUp = question?.followUpId && content.questions.find(q=>q.id===question.followUpId);
    if(question?.followUpId && (!followUp || followUp===question || followUp.lessonId!==question.lessonId)){
      throw Error('Invalid follow-up '+sceneId);
    }
    return {id:sceneId,ep,paragraph,before:!task,question,followUp};
  });
  const learning = createLearningEngine(content,entry.learning);
  const store = createAppState(content,simulations,story,learning,course);
  function submitFinal(state,option,at){
    const s=state.course;
    if(!course.submit(s,option,false,at))return false;
    if(s.exam.length===course.size&&content.questions.some(q=>q.reviewDays)&&!state.learning.reviewPlan){
      const missed=course.quiz.slice(0,course.size).flatMap((row,i)=>{
        const lesson=points.find(p=>p.id===row[6])?.question?.lessonId;
        return s.firstExam?.[i]!==1&&lesson?[lesson]:[];
      });
      state.learning=learning.assignReviews(state.learning,at,missed);
    }
    return true;
  }
  return {content,simulations,story,learning,store,course,points,submitFinal};
}
