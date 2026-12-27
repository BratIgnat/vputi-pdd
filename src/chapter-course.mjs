// Stable keys survive edits to the manuscript. Header, reader and trainer use one order.
export const scenes=[
 ['yard','Воскресенье','Под окнами','Посмотреть во двор',0,'— Есть разговор.',2],
 ['photo','Воскресенье','Последняя фотография','Рассмотреть улицу',0,'— Ты есть будешь?',1],
 ['belt','Понедельник','Перед поездкой','Сесть рядом с отцом',1,'Макс пристегнулся.',2],
 ['walk','Понедельник','Пешеход у выезда','Посмотреть глазами водителя',1,'Они остановились перед выездом',2],
 ['car','Понедельник','Рыжая машина','Посмотреть налево',1,'— А зачем ты её вообще продаёшь',2],
 ['metro','Вторник','К метро','Подойти к переходу',2,'В метро он написал',2],
 ['cafe','Среда','Окно кафе','Выглянуть на улицу',3,'— Твоя?',2],
 ['blind','Четверг','За фургоном','Посмотреть из окна',4,'— Хорошая машина',2],
 ['owner','Суббота','Новый владелец','Проверить перед стартом',5,'Когда всё закончилось',1],
 ['bike','Суббота','Последний выезд','Проследить за выездом',5,'Они выехали со двора.',2]
]
// Prompt, correct answer, distractors, rationale, reference, related scene.
export const quiz=[
 ['Такси остановилось у свободного тротуара. Откуда выходить?','Со стороны тротуара','С любой стороны после остановки','Со стороны проезжей части, если свободно','Со стороны проезжей части можно выходить, лишь если обычная высадка невозможна, выход безопасен и никому не мешает.','5.1','belt'],
 ['На плане проспекта газон между двумя проезжими частями обозначен как разделительная полоса. Сколько здесь дорог?','Одна','Две','Три','Разделительная полоса здесь отделяет две проезжие части одной дороги. Сам по себе газон ещё не доказывает, что это разделительная полоса.','1.2','photo'],
 ['Выезд с заправки примыкает к улице. Это перекрёсток?','Нет, это выезд с прилегающей территории','Да, если на выезде две полосы','Да, если нет знаков','Учитывай назначение территории. Выезды с АЗС перекрёстков не образуют.','1.2','cafe'],
 ['Из-за выезжающей машины водитель с преимуществом вынужден отвернуть. Скорость не изменилась. Ему уступили?','Нет, его вынудили изменить направление','Да, ведь он не тормозил','Да, если не было контакта','Помеха может изменить и направление, и скорость. Достаточно возможности вынудить другого участника изменить хотя бы одно из них.','1.2','car'],
 ['На выезде с парковки путь машины пересекает человек на электросамокате (СИМ), движущийся по дороге. Кто уступает?','Водитель машины','Человек на самокате','Тот, кто позже подъехал','При выезде с прилегающей территории нужно уступить и тем, кто движется по дороге на СИМ.','8.3','cafe'],
 ['Справа в попутной полосе перед нерегулируемым переходом замедлился грузовик. Людей пока не видно. Как действовать?','Снизить скорость или остановиться','Сохранить скорость до появления пешехода','Подать сигнал и продолжить как прежде','Замедление грузовика уже требует реакции. Продолжая движение, уступи тем, кто переходит дорогу или вступает на неё для перехода.','14.1–14.2','metro'],
 ['Взрослый пассажир такси сзади обещает пристегнуться за поворотом. Ремень исправен. Когда трогаться?','Когда он пристегнётся','Сразу, он сидит сзади','Сразу, если поездка короткая','Пассажир должен пристегнуться, а водитель не должен везти непристёгнутого пассажира.','2.1.2, 5.1','owner'],
 ['Машина поворачивает с улицы во двор через тротуар. Кто уступает, если по нему идёт человек?','Водитель','Пешеход','Кто дальше от выезда','При съезде с дороги водитель пересекает путь пешехода и обязан ему уступить.','8.3','cafe'],
 ['Ты садишься на заднее сиденье такси. В какой момент ПДД уже считают тебя пассажиром?','При посадке','Только после закрытия двери','Когда машина тронется','Понятие пассажира охватывает посадку в машину и высадку из неё.','1.2','yard'],
 ['На выезде из двора всё хорошо видно. Никому не создашь помех, иных требований остановиться нет. Нужно ли полностью остановиться, чтобы уступить?','Нет, если манёвр никому не помешает','Да, перед каждым выездом','Только если выезд без светофора','Требование уступить направлено на предотвращение помех. Отдельные знаки могут требовать остановки.','1.2, 8.3','car'],
 ['Ты у зебры. Ближняя полоса свободна, автобус закрыл обзор дальней. Можно начинать переход?','Сначала нужно убедиться в безопасности','Можно, ближняя полоса свободна','Можно, если водитель автобуса пропускает','Оцени скорость и расстояние до машин до выхода на проезжую часть. Дождись обзора с безопасного места.','4.5','metro'],
 ['Возле выезда велосипедист спешился и продолжил путь по дороге, ведя велосипед. Что изменилось для водителя, выезжающего со двора?','Всё равно нужно уступить','Теперь можно ехать первым','Теперь всё решает помеха справа','Ведущий велосипед приравнивается к пешеходу. Водитель уступает в обоих случаях.','1.2, 8.3','bike']
]
export const keys=scenes.flatMap(([id,,,,,,n])=>Array.from({length:n},(_,i)=>id+i))

// The stored choice is always its ID in quiz, never the displayed button index.
// Each block has two keys in each position, in a different order per attempt.
function makeOrder(avoid,random){
 const slots=[0,0,1,1,2,2]
 for(let i=slots.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[slots[i],slots[j]]=[slots[j],slots[i]]
 }
 if(avoid?.every((row,i)=>row[slots[i]]===1))slots.push(slots.shift())
 return slots.map(slot=>{
  const row=random()<.5?[2,3]:[3,2]
  row.splice(slot,0,1)
  return row
 })
}
export function choiceOrder(s,later,random=Math.random){
 const field=later?'laterOrder':'examOrder'
 return s[field]??=makeOrder(later?s.examOrder:s.laterOrder,random)
}
export function retryExam(s,random=Math.random){
 if(s.exam.length!==6)return false
 s.examOrder=makeOrder(s.examOrder,random)
 s.exam=[]
 return true
}
export function restoreCourse(raw){
 const s=raw||{},answers={}
 for(const key of keys){
  const a=s.answers?.[key]
  if(typeof a?.first==='boolean'&&typeof a.last==='boolean')answers[key]={first:a.first,last:a.last,count:Math.max(1,Number(a.count)||1)}
 }
 const valid=a=>Array.isArray(a)&&a.length<=6&&a.every(v=>Number.isInteger(v)&&v>=1&&v<=3)?a.slice():[]
 const previous=valid(s.previous),exam=valid(s.exam),later=valid(s.later)
 const course={answers,start:Number.isFinite(s.start)&&s.start>0?s.start:null,exam,later,previous:previous.length===6?previous:[],passed:s.passed===true}
 for(const [key,answer] of Object.entries(answers)){
  const review=s.sceneReviews?.[key]
  if(!answer.last&&review?.storyCount===answer.count&&typeof review.correct==='boolean'){
   course.sceneReviews??={}
   course.sceneReviews[key]={storyCount:answer.count,correct:review.correct}
  }
 }
 for(const field of ['examOrder','laterOrder']){
  const rows=s[field]
  if(Array.isArray(rows)&&rows.length===6&&rows.every(row=>valid(row).length===3&&new Set(row).size===3)){
   course[field]=rows.map(row=>row.slice())
  }
 }
 // RC1 kept only the last completed exam. Its original first attempt is unknown.
 const first=valid(s.firstExam)
 if(first.length===6)course.firstExam=first
 else if(s.firstExam===null||course.previous.length||course.passed||exam.length===6)course.firstExam=null
 else if(exam.length)course.firstExam=exam.slice()
 const firstLater=valid(s.firstLater)
 if(later.length)course.firstLater=firstLater.length===later.length?firstLater:later.slice()
 return course
}
export function record(s,id,index,ok){
 const key=id+index
 if(!keys.includes(key))throw Error('Unknown decision '+key)
 const old=s.answers[key]
 s.answers[key]={first:old?.first??ok,last:ok,count:(old?.count||0)+1}
 // A new story decision supersedes the review of the previous one.
 if(s.sceneReviews)delete s.sceneReviews[key]
}
export function recordSceneReview(course,id,index,correct){
 const key=id+index,answer=course.answers[key]
 if(!keys.includes(key)||answer?.last!==false||typeof correct!=='boolean')return false
 if(course.sceneReviews?.[key]?.correct)return false
 course.sceneReviews??={}
 course.sceneReviews[key]={storyCount:answer.count,correct}
 return true
}
export const score=a=>a.filter(n=>n===1).length
export const pass=a=>a.length===6&&score(a)>=5&&a.slice(3).every(n=>n===1)
const reviewDays=[1,3,7]
export function due(s,pair=Math.floor(s.later.length/2)){
 const days=reviewDays[pair]
 return days&&s.start?s.start+86400000*days:null
}
export function reviewSchedule(s,now){
 if(!s.start)return []
 return reviewDays.map((days,i)=>{
  const at=due(s,i),done=Math.min(2,Math.max(0,s.later.length-2*i))
  const status=done===2?'done':at>now?'scheduled':i===Math.floor(s.later.length/2)?'ready':'queued'
  return {days,at,done,status}
 })
}
export function submit(s,choice,later,now){
 const list=later?s.later:s.exam
 if(![1,2,3].includes(choice)||list.length>=6||later&&(!due(s)||now<due(s)))return false
 const field=later?'firstLater':'firstExam'
 if(s[field]===undefined)s[field]=list.slice()
 if(s[field]?.length===list.length)s[field].push(choice)
 list.push(choice)
 if(!later&&list.length===6){s.passed ||= pass(list);s.previous=list.slice()}
 return true
}
