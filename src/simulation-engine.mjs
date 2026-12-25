// Pure scenario evaluation; no physical simulation or mastery credit.
export function createSimulationEngine(data,content){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 assert(data.schemaVersion===1&&Array.isArray(data.cases)&&Array.isArray(data.labs),"Invalid simulation schema");
 const units=new Set(content.lessons.map(l=>l.id)), map=new Map(),labMap=new Map(),unique=new Set();
 const uniqueArray=a=>Array.isArray(a)&&new Set(a).size===a.length;
 const inSet=(a,b)=>uniqueArray(a)&&a.every(x=>b.includes(x));
 const labels={car:"Автомобиль на улице",opposite:"Встречный автомобиль",pedestrian:"Пешеход",bike:"Велосипедист",sim:"Человек на электросамокате"};
 const seatLabels=["Водитель","Передний пассажир","Задний пассажир слева","Задний пассажир справа"];
 const choices=(xs)=>xs.map(([id,label])=>({id,label}));
 function derive(s){
  const x=s.config;
  switch(s.type){
   case "role":
    assert(["rideBike","walkBike","board"].includes(x.action),"Invalid role");
    return {options:choices([["driver","Водитель"],["pedestrian","Пешеход"],["passenger","Пассажир"]]),correct:[{rideBike:"driver",walkBike:"pedestrian",board:"passenger"}[x.action]],multi:false,feedback:{rideBike:"Он управляет велосипедом — транспортным средством.",walkBike:"При ведении велосипеда пешком человек приравнивается к пешеходу.",board:"Понятие пассажира включает человека, входящего в транспортное средство."}[x.action],clause:"1.2"};
   case "road":
    assert(["road","carriageway","lane","sidewalk"].includes(x.highlight),"Invalid road part");
    return {options:choices([["road","Дорога целиком"],["carriageway","Проезжая часть"],["lane","Полоса движения"],["sidewalk","Тротуар"]]),correct:[x.highlight],multi:false,feedback:{road:"Дорога включает проезжие части и имеющиеся тротуары и разделительную полосу.",carriageway:"Выделена одна проезжая часть, предназначенная для движения безрельсовых транспортных средств.",lane:"Выделена одна полоса движения внутри проезжей части.",sidewalk:"Выделен тротуар, предназначенный прежде всего для движения пешеходов."}[x.highlight],clause:"1.2"};
   case "yield":
    assert(["brake","clear"].includes(x.effect),"Invalid predetermined outcome");
    return x.effect==="brake"?{options:choices([["now","Повернуть перед синей машиной"],["wait","Пропустить синюю машину и снова осмотреться"]]),correct:["wait"],multi:false,feedback:"Немедленный выезд в этом сценарии вынудил бы участника с преимуществом затормозить. Это противоречит требованию уступить. Ожидание не гарантирует, что затем можно ехать: нужна новая оценка всей обстановки.",clause:"1.2; 8.3"}:{options:choices([["yes","Да, дал проехать без помех"],["no","Нет, нужно было остановиться"]]),correct:["yes"],multi:false,feedback:"Требование уступить не предполагает обязательной остановки во всех случаях. Но выполнение этого требования к одному участнику не означает разрешения на манёвр: необходимо учитывать все остальные правила и обстановку.",clause:"1.2; 8.3"};
   case "access":
    assert(["exit","enter"].includes(x.direction)&&["yard","station","parking"].includes(x.place)&&inSet(x.actors,Object.keys(labels))&&x.actors.length>0,"Invalid access scene");
    assert(x.direction==="exit"?x.actors.every(a=>a!=="opposite"):x.actors.every(a=>a!=="car"),"Ambiguous access geometry");
    return {options:choices(x.actors.map(a=>[a,labels[a]])),correct:x.actors.filter(a=>x.direction==="exit"||["pedestrian","bike","sim"].includes(a)),multi:true,feedback:x.direction==="exit"?"При выезде с прилегающей территории уступают участникам, движущимся по дороге: транспортным средствам, пешеходам и использующим СИМ.":"При съезде с дороги пункт 8.3 требует уступить пешеходам, велосипедистам и использующим СИМ, путь которых пересекается. Другие требования также могут действовать.",clause:"8.3"};
   case "belts":
    assert(inSet(x.occupied,[0,1,2,3])&&x.occupied.includes(0)&&inSet(x.fastened,x.occupied),"Invalid seats");
    return {options:choices(x.occupied.map(i=>["seat"+i,seatLabels[i]])),correct:x.occupied.filter(i=>!x.fastened.includes(i)).map(i=>"seat"+i),multi:true,feedback:"Все взрослые на занятых местах с исправными ремнями должны быть пристёгнуты. Водитель также не должен перевозить непристёгнутых пассажиров. Выполнение этого требования само по себе не подтверждает полную готовность к поездке.",clause:"2.1.2; 5.1"};
   case "caution":
    return {options:choices([["yes","Да"],["no","Нет"]]),correct:["no"],multi:false,feedback:"Преимущество не отменяет обязанности действовать так, чтобы не создавать опасности и не причинять вреда.",clause:"1.5"};
   case "place":
    assert(x.place==="parking","Unsupported place");
    return {options:choices([["yes","Да"],["no","Нет"]]),correct:["no"],multi:false,feedback:"Выезд с прилегающей территории не считается перекрёстком. В данном условии парковка не предназначена для сквозного движения.",clause:"1.2"};
   default:throw Error("Unknown simulation type");
  }
 }
 for(const s of data.cases){assert(typeof s.id==="string"&&!unique.has(s.id)&&units.has(s.lessonId)&&typeof s.prompt==="string"&&s.config,"Invalid case");unique.add(s.id);const d=derive(s);assert(d.correct.length>0&&inSet(d.correct,d.options.map(o=>o.id)),"No valid correct answer");map.set(s.id,s)}
 for(const l of data.labs){assert(typeof l.id==="string"&&!unique.has(l.id)&&typeof l.title==="string"&&uniqueArray(l.caseIds)&&l.caseIds.length>0&&l.caseIds.every(id=>map.has(id)),"Invalid lab");unique.add(l.id);labMap.set(l.id,l)}
 function get(id){const s=map.get(id);assert(s,"Unknown case");const {correct,...publicRules}=derive(s);return {...s,...publicRules,feedback:s.feedback??publicRules.feedback}}
 function evaluate(id,selection){const s=map.get(id);assert(s,"Unknown case");const d=derive(s);assert(inSet(selection,d.options.map(o=>o.id))&&(d.multi||selection.length===1),"Invalid selection");const missing=d.correct.filter(x=>!selection.includes(x)),extra=selection.filter(x=>!d.correct.includes(x));return {correct:!missing.length&&!extra.length,missing,extra,correctIds:[...d.correct],feedback:s.feedback??d.feedback,clause:d.clause,credit:"guided-practice-only"}}
 function lab(id){const l=labMap.get(id);assert(l,"Unknown lab");return {...l,cases:l.caseIds.map(get)}}
 return {get,evaluate,lab,labs:data.labs.map(l=>({id:l.id,title:l.title,count:l.caseIds.length}))};
}
