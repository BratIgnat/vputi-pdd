// Controlled SVG diagrams for bounded educational cases.
export function sceneSVG(s){
 const x=s.config;
 const bg='<rect width="360" height="230" rx="8" fill="#c6cdbb"/>';
 const road='<rect x="0" y="46" width="360" height="104" fill="#555d60"/><path d="M0 98H360" stroke="#f4efdf" stroke-width="2" stroke-dasharray="14 10"/>';
 const label=(x,y,t,fill="#283c32")=>`<text x="${x}" y="${y}" fill="${fill}" font-size="12" font-family="system-ui,sans-serif" font-weight="600">${t}</text>`;
 const car=(cx,cy,angle=0,color="#87aabd")=>`<g transform="translate(${cx} ${cy}) rotate(${angle})"><rect x="-24" y="-11" width="48" height="22" rx="5" fill="${color}" stroke="#394a49"/><rect x="3" y="-8" width="13" height="16" rx="2" fill="#e1e9e7"/><path d="M30 0h19m-5-4 5 4-5 4" stroke="#fff" stroke-width="2" fill="none"/></g>`;
 const person=(cx,cy)=>`<g transform="translate(${cx} ${cy})" fill="#79593e"><circle cy="-10" r="5"/><path d="M0-3V9m-8-7h16m-8 7-6 10m6-10 6 10" stroke="#79593e" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
 const bike=(cx,cy)=>`<g transform="translate(${cx} ${cy})" stroke="#385f57" stroke-width="2" fill="none"><circle cx="-13" r="9"/><circle cx="13" r="9"/><path d="M-13 0-3-13 4 0-13 0M-3-13 13 0M-3-13-7-17M13 0 10-15 17-15"/></g>`;
 const sim=(cx,cy)=>`<g transform="translate(${cx} ${cy})" stroke="#385f57" stroke-width="2" fill="none"><circle cx="-12" r="4"/><circle cx="12" r="4"/><path d="M-12-4H12L9-20H17"/><circle cx="0" cy="-29" r="4" fill="#79593e" stroke="none"/><path d="M0-24v10l-6 10m6-10 5 10M0-21 10-20" stroke="#79593e" stroke-width="3"/></g>`;
 const hi=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f3c269" fill-opacity=".29" stroke="#e9b34d" stroke-width="3" rx="3"/>`;
 let b="",alt="";
 switch(s.type){
 case "role":
  if(x.action==="board"){b=road+car(210,123,0,"#a8b1b5")+person(160,166)+label(16,202,"Посадка в автомобиль");alt="Макс подходит к пассажирской двери автомобиля."}
  else {b='<rect y="178" width="360" height="3" fill="#778a79"/>'+`<g transform="translate(0 22) scale(2.2 2.2)">${bike(x.action==="rideBike"?82:99,64)}</g>`+`<g transform="translate(${x.action==="rideBike"?180:135} ${x.action==="rideBike"?95:130}) scale(2.4)">${person(0,0)}</g>`+label(15,211,x.action==="rideBike"?"Едет":"Ведёт велосипед");alt=x.action==="rideBike"?"Человек едет на велосипеде.":"Человек идёт рядом с велосипедом."}
  break;
 case "road":
  b='<rect y="10" width="360" height="25" fill="#e3daca"/><rect y="35" width="360" height="76" fill="#555d60"/><rect y="111" width="360" height="24" fill="#91a17d"/><rect y="135" width="360" height="76" fill="#555d60"/><rect y="211" width="360" height="19" fill="#e3daca"/><path d="M0 73H360M0 173H360" stroke="#f4efdf" stroke-width="2" stroke-dasharray="12 10"/>'+car(93,55,180)+car(244,92,180)+car(81,154)+car(241,192);
  b+=({road:hi(2,10,356,218),carriageway:hi(2,135,356,76),lane:hi(2,173,356,38),sidewalk:hi(2,10,356,25)})[x.highlight];
  alt="Две проезжие части, разделительная полоса и тротуары. Жёлтая рамка выделяет "+({road:"всю дорогу",carriageway:"нижнюю проезжую часть",lane:"нижнюю полосу движения",sidewalk:"верхний тротуар"}[x.highlight])+".";
  break;
 case "yield":
  b=road+'<rect x="142" y="150" width="76" height="80" fill="#555d60"/>'+car(x.effect==="brake"?65:295,124)+car(180,198,-90,"#be915e")+'<path d="M180 169V138Q180 123 198 123H235" stroke="#f8d48d" stroke-width="3" stroke-dasharray="6 4" fill="none"/>'+label(10,32,x.effect==="brake"?"Автомобиль приближается":"Автомобиль уже проехал")+label(224,210,"Двор");
  alt=x.effect==="brake"?"Синий автомобиль приближается слева, автомобиль у выезда из двора намерен повернуть направо. По условию немедленный выезд вынудит синего затормозить.":"Синий автомобиль уже проехал выезд. По условию выезд не повлияет на его движение.";
  break;
 case "access": {
  const exit=x.direction==="exit",place={yard:"Двор",station:"АЗС",parking:"Парковка"}[x.place];
  b=road+'<rect y="150" width="360" height="32" fill="#ded6c4"/><rect x="144" y="182" width="72" height="48" fill="#555d60"/>'+label(8,28,"Улица")+label(8,171,"Тротуар")+label(230,217,place);
  b+=exit?car(180,210,-90,"#be915e")+'<path d="M180 182V138Q180 124 200 124H230" stroke="#f6ce83" stroke-width="3" stroke-dasharray="6 4" fill="none"/>':car(87,125,0,"#be915e")+'<path d="M118 125H163Q180 125 180 145V215" stroke="#f6ce83" stroke-width="3" stroke-dasharray="6 4" fill="none"/>';
  if(x.actors.includes("car"))b+=car(62,125);
  if(x.actors.includes("opposite"))b+=car(283,72,180);
  if(x.actors.includes("pedestrian"))b+=person(240,166)+'<path d="M225 165H202m6-4-6 4 6 4" stroke="#79593e" stroke-width="2" fill="none"/>';
  if(x.actors.includes("bike")||x.actors.includes("sim")){
   b+='<rect y="6" width="360" height="26" fill="#a5b79e" opacity=".8"/>';
   // Separate crossing bicycle path in front of the access; no exact real-world scale.
   b+='<rect y="35" width="360" height="10" fill="#c6cdbb"/>';
   // Show a narrow path between carriageway and sidewalk, with text labels in separate margin.
   b+='<rect y="149" width="360" height="17" fill="#a0b69e"/><path d="M0 157H360" stroke="#527c69" stroke-dasharray="5 6" fill="none"/>';
   if(x.actors.includes("bike"))b+=bike(274,157)+'<path d="M251 157H223m6-4-6 4 6 4" stroke="#385f57" stroke-width="2" fill="none"/>';
   if(x.actors.includes("sim"))b+=sim(270,165)+'<path d="M250 157H225m6-4-6 4 6 4" stroke="#385f57" stroke-width="2" fill="none"/>';
   // Pedestrian is on the separate remaining sidewalk band.
   if(x.actors.includes("pedestrian"))b=b.replace(person(240,166),person(240,180)).replace('M225 165H202m6-4-6 4 6 4','M225 179H202m6-4-6 4 6 4');
  }
  alt=(exit?"Выезд на улицу с территории: ":"Поворот с улицы на территорию: ")+place+". Участники указаны в текстовом условии; жёлтый пунктир — намерение водителя.";break;
 }
 case "belts":
  b='<rect x="112" y="7" width="136" height="216" rx="32" fill="#92a49b" stroke="#52685f" stroke-width="2"/><rect x="123" y="27" width="114" height="177" rx="13" fill="#d5cdba"/><rect x="123" y="19" width="114" height="23" rx="6" fill="#a9c1c8"/><circle cx="148" cy="50" r="10" fill="none" stroke="#52685f" stroke-width="3"/>';
  for(const [i,[cx,cy]] of [[145,84],[214,84],[145,162],[214,162]].entries()){
   b+=`<rect x="${cx-21}" y="${cy-22}" width="42" height="52" rx="8" fill="#a7a08e"/>`;
   if(x.occupied.includes(i)){b+=`<circle cx="${cx}" cy="${cy-9}" r="8" fill="#ad815d"/><rect x="${cx-10}" y="${cy+1}" width="20" height="21" rx="6" fill="#647b70"/>`;if(x.fastened.includes(i))b+=`<path d="M${cx-13} ${cy-2}L${cx+13} ${cy+23}H${cx-13}" stroke="#314c40" stroke-width="4" fill="none"/>`;}
   b+=label(cx-3,cy+44,String(i+1));
  }alt="Салон сверху, четыре места. Занятые места: "+x.occupied.map(i=>i+1).join(", ")+". Пристёгнутые: "+x.fastened.map(i=>i+1).join(", ")+".";
  break;
 case "place":
  b=road+'<rect y="150" width="360" height="26" fill="#ded6c4"/><rect x="143" y="176" width="74" height="54" fill="#555d60"/><rect x="217" y="182" width="133" height="48" fill="#697173"/><path d="M240 182v48m32-48v48m32-48v48" stroke="#eee9dc" stroke-width="2"/>'+label(220,177,"Парковка")+label(10,32,"Улица");alt="Выезд с парковки, которая по условию не предназначена для сквозного движения.";break;
 case "caution":
  b=road+car(95,124)+car(210,124,0,"#be915e")+label(10,28,"Оцени обстановку")+label(10,195,"Приоритет не отменяет безопасность");alt="Условная сцена, напоминающая о необходимости оценивать опасность.";break;
 default:throw Error("Unsupported rendering type");
 }
 const escaped=alt.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 230" role="img" aria-label="${escaped}" style="display:block;width:100%;height:auto">${bg}${b}</svg>`;
}
