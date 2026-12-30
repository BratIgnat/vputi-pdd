// VPUTI-B-matrix.csv. Only named cases count, including the scheduled cases.
export const crossingDriver='s01.ch01.metro1';
export const pilotSkills=[
  {id:'B023',title:'Ремни водителя и пассажира',
    cases:['s01.ch01.q19','s01.ch01.q24','s01.ch02.q03'],
    reviews:['s01.ch02.review.tour','s01.ch01.later[0]']},
  {id:'B029',title:'Щётка водителя в дождь или снег',
    cases:['s01.ch02.q06','s01.ch16.q01'],reviews:['s01.ch12.review05']},
  {id:'B086',title:'Выезд с АЗС',
    cases:['s01.ch01.q15','s01.ch04.q07'],reviews:['s01.ch04.review08']},
  {id:'B142',title:'Водитель у пешеходного перехода',
    cases:[crossingDriver,'s01.ch08.q01'],reviews:['s01.ch08.review01']}
];

// A chapter outcome and a submitted training answer are the primary records.
// Scene summaries, error origins and the derived skill report are not attempts.
export function sharedSkills(sources,sessions,at){
  const undated=new Set(sources.flatMap(s=>[...(s.undated??[])]));
  const attempts=sources.flatMap(s=>s.attempts);
  for(const session of sessions){
    for(const [index,answer] of session.answers.entries()){
      const task=session.tasks[index];
      if(!task||task.id!==answer.id)continue;
      attempts.push({id:answer.id,at:answer.at,correct:answer.correct,hinted:answer.hinted,
        review:task.kind==='review'&&Number.isFinite(task.deadline)&&
          task.deadline>0&&answer.at>=task.deadline});
    }
  }
  attempts.sort((a,b)=>a.at-b.at);
  return pilotSkills.map(({id,title,cases,reviews})=>{
    const seen=new Set(undated),chapters=new Set(),recorded=new Set();
    let count=0,repair=false,confirmed=false,lastAttempt=null;
    for(const attempt of attempts){
      const {id:question,correct,review}=attempt;
      if(!Number.isFinite(attempt.at)||attempt.at>at)continue;
      if(!cases.includes(question)&&!reviews.includes(question))continue;
      const key=[question,attempt.at,correct,attempt.hinted].join('|');
      if(recorded.has(key))continue;
      recorded.add(key);
      const first=!seen.has(question)&&attempt.fresh!==false;
      seen.add(question);
      const previous=lastAttempt;
      lastAttempt=attempt.at;
      if(attempt.hinted)continue;
      count++;
      if(!correct){
        repair=true;
        confirmed=false;
        continue;
      }
      repair=false;
      if(first&&cases.includes(question)){
        chapters.add(question.split('.')[1]);
      }
      if(review&&reviews.includes(question)&&chapters.size>=2&&
        attempt.at>=previous+86400000)confirmed=true;
    }
    const transfer=chapters.size>=2;
    const status=repair?'repair':confirmed?'confirmed':count?'studied':'new';
    const next=chapters.size===1&&!repair
      ?cases.find(q=>!chapters.has(q.split('.')[1])&&!seen.has(q))
      :null;
    return {id,title,status,count,transfer,next};
  });
}
