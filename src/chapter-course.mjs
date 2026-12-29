import first from '../content/course-01.mjs'

export function createCourse(config,tickets=[]){
 const {chapterId,legacySave,scenes,exam,later:laterQuestions,minimum,required,reviewDays}=config
 const scored=minimum!==null
 const size=exam.length,quiz=[...exam,...laterQuestions]
 const ids=new Set(scenes.map(row=>row[0]))
 if(!size||(scored&&(!Number.isInteger(minimum)||minimum<1||minimum>size))||
    required.some(n=>!Number.isInteger(n)||n<1||n>size)||
    laterQuestions.length!==reviewDays.length*2||(laterQuestions.length&&laterQuestions.length!==size)||
    quiz.some(row=>row.length!==7||!ids.has(row[6])))throw Error('Invalid exam '+chapterId)
 if(ids.size!==scenes.length||scenes.some(([id,,,,,,count])=>!id||!Number.isInteger(count)||count<1))
   throw Error('Invalid scenes '+chapterId)
 const keys=scenes.flatMap(([id,,,,,,n])=>Array.from({length:n},(_,i)=>id+i))

 // The stored choice is always its ID in quiz, never the displayed button index.
 // Six-question blocks keep two correct answers in each position.
 function makeOrder(avoid,random){
  const slots=Array.from({length:size},(_,i)=>size===1?Math.floor(random()*3):Math.floor(i*3/size))
  for(let i=slots.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1))
   ;[slots[i],slots[j]]=[slots[j],slots[i]]
  }
  if(avoid?.every((row,i)=>row[slots[i]]===1)){
   if(size===1)slots[0]=(slots[0]+1)%3
   else slots.push(slots.shift())
  }
  return slots.map(slot=>{
   const row=random()<.5?[2,3]:[3,2]
   row.splice(slot,0,1)
   return row
  })
 }
 function choiceOrder(s,later,random=Math.random){
  const field=later?'laterOrder':'examOrder'
  return s[field]??=makeOrder(later?s.examOrder:s.laterOrder,random)
 }
 function retryExam(s,random=Math.random){
  if(s.exam.length!==size)return false
  s.examOrder=makeOrder(s.examOrder,random)
  s.exam=[]
  return true
 }
 function restoreCourse(raw){
  let s=(raw?.chapterId===chapterId||legacySave&&raw&&!Object.hasOwn(raw,'chapterId'))?raw:{}
  // A one-answer pilot cannot be distinguished from an interrupted final by length.
  if(config.examVersion && s.examVersion!==config.examVersion){
   s={answers:s.answers,sceneReviews:s.sceneReviews,start:s.start,
      needsBriefing:!!Object.keys(s.answers??{}).length}
  }
  const answers={}
  for(const key of keys){
   const a=s.answers?.[key]
   if(typeof a?.first==='boolean'&&typeof a.last==='boolean')answers[key]={first:a.first,last:a.last,count:Math.max(1,Number(a.count)||1)}
  }
  const valid=(a,limit=size)=>Array.isArray(a)&&a.length<=limit&&a.every(v=>Number.isInteger(v)&&v>=1&&v<=3)?a.slice():[]
  const previous=valid(s.previous),exam=valid(s.exam),later=valid(s.later,laterQuestions.length)
  const course={answers,start:Number.isFinite(s.start)&&s.start>0?s.start:null,exam,later,previous:previous.length===size?previous:[],passed:s.passed===true}
  if(!legacySave)course.chapterId=chapterId
  if(config.examVersion){
   course.examVersion=config.examVersion
   if(s.needsBriefing&&!exam.length)course.needsBriefing=true
   if(!scored)course.passed=false
  }
  for(const [key,answer] of Object.entries(answers)){
   const review=s.sceneReviews?.[key]
   if(!answer.last&&review?.storyCount===answer.count&&typeof review.correct==='boolean'){
    course.sceneReviews??={}
    course.sceneReviews[key]={storyCount:answer.count,correct:review.correct}
   }
  }
  for(const field of ['examOrder','laterOrder']){
   const rows=s[field]
   if(Array.isArray(rows)&&rows.length===size&&(field==='examOrder'||laterQuestions.length)&&rows.every(row=>valid(row,3).length===3&&new Set(row).size===3)){
    course[field]=rows.map(row=>row.slice())
   }
  }
  // RC1 kept only the last completed exam. Its original first attempt is unknown.
  const first=valid(s.firstExam)
  if(first.length===size)course.firstExam=first
  else if(s.firstExam===null||course.previous.length||course.passed||exam.length===size)course.firstExam=null
  else if(exam.length)course.firstExam=exam.slice()
  const firstLater=valid(s.firstLater)
  if(later.length)course.firstLater=firstLater.length===later.length?firstLater:later.slice()
  if(tickets.length)course.tickets=Object.fromEntries(tickets.map(t=>[t.chapterId,t.restoreCourse(s.tickets?.[t.chapterId])]))
  return course
 }
 function record(s,id,index,ok){
  const key=id+index
  if(!keys.includes(key))throw Error('Unknown decision '+key)
  const old=s.answers[key]
  s.answers[key]={first:old?.first??ok,last:ok,count:(old?.count||0)+1}
  // A new story decision supersedes the review of the previous one.
  if(s.sceneReviews)delete s.sceneReviews[key]
 }
 function recordSceneReview(course,id,index,correct){
  const key=id+index,answer=course.answers[key]
  if(!keys.includes(key)||answer?.last!==false||typeof correct!=='boolean')return false
  if(course.sceneReviews?.[key]?.correct)return false
  course.sceneReviews??={}
  course.sceneReviews[key]={storyCount:answer.count,correct}
  return true
 }
 const score=a=>a.filter(n=>n===1).length
 const pass=a=>scored&&a.length===size&&score(a)>=minimum&&required.every(n=>a[n-1]===1)
 function due(s,pair=Math.floor(s.later.length/2)){
  const days=reviewDays[pair]
  return days&&s.start?s.start+86400000*days:null
 }
 function reviewSchedule(s,now){
  if(!s.start)return []
  return reviewDays.map((days,i)=>{
   const at=due(s,i),done=Math.min(2,Math.max(0,s.later.length-2*i))
   const status=done===2?'done':at>now?'scheduled':i===Math.floor(s.later.length/2)?'ready':'queued'
   return {days,at,done,status}
  })
 }
 function submit(s,choice,later,now){
  const list=later?s.later:s.exam
  if(![1,2,3].includes(choice)||list.length>=(later?laterQuestions.length:size)||later&&(!due(s)||now<due(s)))return false
  const field=later?'firstLater':'firstExam'
  if(s[field]===undefined)s[field]=list.slice()
  if(s[field]?.length===list.length)s[field].push(choice)
  list.push(choice)
  if(!later&&list.length===size){s.passed ||= pass(list);s.previous=list.slice()}
  return true
 }
 if(new Set(keys).size!==keys.length)throw Error('Duplicate decision key '+chapterId)
 return {chapterId,size,scored,keys,scenes,quiz,tickets,diagrams:config.diagrams,restoreCourse,record,recordSceneReview,submit,due,reviewSchedule,score,pass,choiceOrder,retryExam}
}

// Existing callers of the first chapter keep their synchronous API.
export const {keys,quiz,restoreCourse,record,recordSceneReview,submit,due,reviewSchedule,score,pass,choiceOrder,retryExam}=createCourse(first)
// The original tuple API uses the zero-based episode number from ep01…ep06.
export const scenes=first.scenes.map(row=>{
 const copy=row.slice()
 copy[4]=Number(row[4].split('.ep')[1])-1
 return copy
})
