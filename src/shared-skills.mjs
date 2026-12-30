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
    cases:[crossingDriver,'s01.ch08.q01'],reviews:['s01.ch08.review01']},
  {id:'B007',title:'Уступить дорогу при пересечении путей',
    cases:['s01.ch01.q10','s01.ch06.q02'],queueOnly:['s01.ch01.q11','s01.ch01.q12'],reviews:['s01.ch03.review04'],
    matrix:['B007','B035'],basis:'Помеха при выезде со двора и уступка на главной дороге при мигающем жёлтом.',
    limit:'Только обязанность пропустить. Остановка при свободном пути проверяется отдельно.'},
  {id:'B008',title:'Выезд со двора или стоянки',
    cases:['s01.ch01.q13','s01.ch01.q23','s01.ch06.q01'],reviews:['s01.ch01.later[5]','s01.ch06.review01'],
    matrix:['B008','B006'],basis:'Выезд с прилегающей территории через тротуар и на улицу. В повторении меняется роль участника.',
    limit:'Не охватывает проезд равнозначных перекрёстков.'},
  {id:'B010',title:'Опасность на пути автомобиля',
    cases:['s01.ch01.q18','s01.ch16.q03'],reviews:['s01.ch16.review03'],
    matrix:['B010','B124'],basis:'Второй водитель не успевает уступить. В другом случае из-за машины выкатывается тележка.',
    limit:'Только реакция на уже заметную опасность. Оценка скрытых рисков требует отдельных заданий.'},
  {id:'B039',title:'Запрет остановки для высадки',
    cases:['s01.ch03.q02','s01.ch09.q02'],reviews:['s01.ch09.review02'],
    matrix:['B039','B067'],basis:'Высадка у обочины под знаком 3.27 и у жёлтой сплошной 1.4.',
    limit:'Легковой автомобиль без исключений. Границы зоны и отмена запрета отдельно.'},
  {id:'B107',title:'Преимущество трамвая',
    cases:['s01.ch05.q05','s01.ch06.q03'],reviews:['s01.ch05.review05'],
    matrix:['B107','B119'],basis:'Общий зелёный для обоих и нерегулируемый перекрёсток равнозначных дорог.',
    limit:'При одинаковом праве на движение. Не проверяет второстепенную дорогу или дополнительную секцию.'},
  {id:'B118',title:'Помеха справа на равнозначных дорогах',
    cases:['s01.ch06.q04','s01.ch16.q02'],reviews:['s01.ch06.review02','s01.ch06.review05'],
    matrix:['B118','B117'],basis:'Два автомобиля на поворачивающей главной и на равнозначных дорогах без знаков.',
    limit:'Только автомобили. В 16.review02 справа выезд со двора, поэтому это задание исключено.'},
  {id:'B123',title:'Выбор скорости по условиям',
    cases:['s01.ch07.q01','s01.ch11.q05'],reviews:['s01.ch07.review01','s01.ch11.review05'],
    matrix:['B123','B190'],basis:'Снижение скорости при потере обзора за брызгами и перед скользким поворотом.',
    limit:'Проверяется выбор безопасной скорости. Численные пределы и дистанция требуют отдельных заданий.'},
  {id:'B154',title:'Пересечение велодорожки у выезда',
    cases:['s01.ch01.q14','s01.ch08.q04'],reviews:['s01.ch01.later[1]','s01.ch08.review06'],
    matrix:['B154','B009'],basis:'Пропустить велосипедиста при въезде на парковку и при выезде со двора.',
    limit:'На границе прилегающей территории. Поворот на перекрёстке проверяется отдельно.'}
];

// A chapter outcome and a submitted training answer are the primary records.
// Scene summaries, error origins and the derived skill report are not attempts.
export function sharedSkills(sources,sessions,at){
  const undated=new Set(sources.flatMap(s=>[...(s.undated??[])]));
  const attempts=sources.flatMap(s=>s.attempts);
  for(const session of sessions){
    for(const [index,answer] of session.answers.entries()){
      const task=session.tasks[index];
      if(!task||task.id!==answer.id||task.kind==='contrast'||answer.guided)continue;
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
