// Local REVIEW only. This record never enters the learning or shared practice logs.
export const riskKey='vp_risk_review_v1';
export const zones=[
  {id:'left',letter:'А',label:'Слева, у осевой линии',x:19,y:38},
  {id:'front',letter:'Б',label:'У дальнего угла фургона',x:59,y:24},
  {id:'rear',letter:'В',label:'У ближнего угла фургона',x:59,y:69}
];
export const actions=[
  {id:'wait',text:'Сохранить скорость, пока полоса свободна'},
  {id:'slow',text:'Снизить скорость сейчас и при необходимости остановиться'},
  {id:'pass',text:'Ускориться, чтобы быстрее проехать мимо фургона'}
];

export function assessZone(round,zone){
  if(round==='repeat')return zone==='front'
    ?'Верно. Человек виден у дальнего угла фургона.'
    :'Человек виден у дальнего угла фургона, в точке Б.';
  if(zone==='rear'||zone==='front')return 'Верно. У обоих углов фургона человек может выйти на полосу. Проверьте и второй угол.';
  return 'Фургон справа закрывает обзор. Человек может выйти на полосу у любого из его углов.';
}

export function riskReview(storage){
  let raw=storage.getItem(riskKey);
  let record=raw===null?{first:{}}:JSON.parse(raw);
  function save(next){
    if(storage.getItem(riskKey)!==raw)throw Error('stale');
    const value=JSON.stringify(next);
    storage.setItem(riskKey,value);
    raw=value;
    record=next;
  }
  return {
    get round(){return record.repeat?'repeat':'first'},
    get current(){return record[this.round]},
    get first(){return record.first},
    mark(zone){
      if(this.current.zone||!zones.some(x=>x.id===zone))throw Error('zone');
      save({...record,[this.round]:{zone}});
    },
    choose(action){
      if(!this.current.zone||this.current.action||!actions.some(x=>x.id===action))
        throw Error('action');
      save({...record,[this.round]:{...this.current,action}});
    },
    repeat(){
      if(!record.first.action||record.repeat)throw Error('repeat');
      save({...record,repeat:{}});
    }
  };
}
