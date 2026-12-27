// Orthographic reconstruction, 38 units per metre. Both lanes run left to right.
// All three replays use one clock, a common starting speed and the same van.
export const duration = 2550;
export const road = Object.freeze({ top:136, bottom:404, lane:203, vanY:337,
  vanFront:571, vanTop:298, vanRear:380, vanBottom:376,
  zebra:612, far:750, pedestrianX:681, halfCar:82 });
export function positions(progress, stepOut=false) {
  const t=Math.max(0, Math.min(1,progress));
  // Uniform deceleration to a full stop. The second car maintains initial speed.
  const brake=96+380*t*(2-t), coast=96+760*t;
  const walk=stepOut ? t*t*(3-2*t) : 0;
  const y=447-124*walk;
  const edge=h=>road.pedestrianX-(road.pedestrianX-road.vanFront)*(y-h)/(y-road.vanTop);
  const nearX=y>road.vanBottom?road.vanRear:road.vanFront;
  const nearEdge=y+(road.vanBottom-y)*road.pedestrianX/(road.pedestrianX-nearX);
  return {brake,coast,y,atLane:edge(road.lane),atTop:edge(road.top),nearEdge};
}

export function crossingStage({context,box,ov,poly,line,at,light,linear,cached,random,grit,roadCar,roadPerson}) {
  const r=road;
  function ground(){
    box(0,0,960,540,'#564e43');
    for(let i=0;i<13;i++)for(let j=-1;j<12;j++){
      const x=j*92+(i%2)*46;
      box(x,i*45,90,43,['#958879','#8c8274','#9d8f7c','#998e80'][Math.floor(random()*4)],2);
      line('#cebda56a',1,x,i*45+1,x+88,i*45+1);
    }
    for(const y of [125,405])for(let i=0;i<11;i++){
      box(i*93,y,91,10,'#b8ab96',1);
      box(i*93,y,88,2,'#dacfba');
    }
    box(0,136,960,268,linear(136,404,'#212b31','#535861','#353d45','#48535b','#2d3335'));
    for(let i=0;i<620;i++){
      const x=random()*960,y=136+random()*268;
      ov(x,y,random()*57,random()*4,random()>.5?'#b8bbbf0c':'#11191d13')
    }
    for(let j=0;j<7;j++){
      const y=145+j*38;
      box(r.zebra,y,r.far-r.zebra,20,linear(y,y+20,'#ede6d3','#cdc6b6'),1);
      for(let i=0;i<80;i++)box(612+random()*133,y+random()*19,random()*5,random()*2,'#302b2136')
    }
    for(const x of [15,167,319,471,795])box(x,268,78,4,'#ece8d3');
    for(const y of [136,397])for(let i=0;i<9;i++){
      box(243+4*i,y,2,7,'#171c1f')
    }
    // Warm canopy edges and the stairwell across the street.
    for(const [x,y,a] of [[15,14,132],[257,-40,104],[951,20,114],[53,547,145],[281,552,94],[943,522,110]]){
      ov(x+29,y+15,a*1.1,a,'#11192141');
      ov(x,y,a,a*.91,'#503c25');
      for(let i=0;i<850;i++){
        const theta=random()*Math.PI*2,d=Math.sqrt(random())*a;
        const u=x+Math.sin(theta)*d,v=y+Math.cos(theta)*d*.89;
        if(i%11===0)line('#392b1e6e',3,x,y,u,v);
        ov(u,v,random()*9+2,random()*5+2,['#5c4128','#825327','#ba772e','#cb8c38','#daaf5b'][i%5],theta)
      }
    }
    box(576,-8,220,86,'#464038',5);
    box(582,0,208,74,'#b2aa96');
    for(let i=0;i<7;i++)box(593,10*i,186,9,linear(10*i,10*i+9,'#3b342c','#92806a'));
    for(const x of [587,785]){box(x,0,4,91,'#665846');box(x,0,2,88,'#ddd3bd')}
    light(682,25,93,'#f8b4617a');
    for(let i=0;i<630;i++){
      const x=random()*960,y=random()*540;
      if(y>145&&y<394||Math.abs(x-681)<72)continue;
      ov(x,y,1+random()*4,1.3,random()>.4?'#dca95eac':'#694322a2',random()*Math.PI)
    }
    grit(14500);
    box(0,0,960,540,linear(0,540,'#1c1e2144','#232b3000','#18212936'))
  }
  function van(x=r.vanFront,y=r.vanY){
    at(x,y,1,()=>{
      ov(-91,7,104,46,'#10181e5c');
      for(const s of [-1,1]){
        light(-4,28*s,36,'#ffc07581');
        poly('#ffe1a44a',0,29*s,58,33*s,52,15*s,0,22*s)
      }
      box(-191,-39,191,78,'#30363a',9);
      box(-188,-38,186,76,linear(-38,38,'#fdf8e8','#e8e4db','#a69f95'),8);
      box(-52,-36,33,72,linear(-36,36,'#89908d','#283339','#455358'),8);
      poly('#c4ced148',-43,-34,-36,-35,-25,8,-44,-14);
      box(-186,-36,142,72,linear(-36,36,'#d3cbbb','#faf6ec','#dbd5c9'),7);
      box(-183,-30,105,60,'#b4ac9f',5);
      box(-182,-29,103,58,'#dfdcd2',4);
      for(let y=-22;y<=23;y+=11){
        box(-178,y,96,3,'#b4afa6',2);box(-178,y+2,96,2,'#f3f0e5',1)
      }
      for(const s of [-1,1]){
        box(-54,s*40-4,9,9,'#232e32',3);
        box(-190,s*30-7,5,14,'#dc3520',2);light(-190,s*30,22,'#ff432696');
        box(-7,s*28-5,6,10,'#ffeac4',3)
      }
    })
  }
  function vehicle(x,brakes,ghost=false,y=r.lane){
    const c=context();
    c.save();c.translate(x,y);c.rotate(Math.PI/2);
    if(ghost)c.globalAlpha=.6;
    if(!ghost)for(const i of [-1,1]){
      poly('#f7e6bc34',i*29,-75,i*39,-147,i*7,-135,i*21,-75);
      light(i*27,-85,32,'#ffdf9977')
    }
    roadCar(0,0,0,2,brakes);
    box(-27,-20,54,64,linear(-20,44,'#6095bd','#2e70a0','#1b4769'),8);
    line('#d8eff478',2,-22,-17,-22,35);
    poly('#2c6e9a',-32,-58,-29,-74,29,-74,32,-58);
    if(ghost){
      c.globalAlpha=1;c.setLineDash([9,7]);c.strokeStyle='#ffce94';c.lineWidth=3;
      c.beginPath();c.roundRect(-41,-84,82,168,15);c.stroke()
    }
    c.restore()
  }
  function paint(progress,kind,ok){
    const c=context(), pedestrian=kind==='foot', compare=kind==='compare';
    const {brake,coast,y,atTop,nearEdge}=positions(progress,pedestrian&&!ok);
    cached('metro72',ground);
    const x=pedestrian||compare||ok?brake:coast;
    if(!compare){
      // Sight line grazes the far front corner of the opaque van.
      c.save();c.beginPath();c.rect(0,r.top,960,268);c.clip();
      poly('#f2ab414f',r.pedestrianX,y,atTop,r.top,0,r.top,0,nearEdge);
      c.restore()
    }
    van();
    if(compare){
      if(coast-brake>3)vehicle(coast,false,true);
      if(coast-brake>178){
        c.save();c.setLineDash([7,9]);line('#54482f',5,brake+89,r.lane,coast-89,r.lane);line('#ffe0a6',3,brake+89,r.lane,coast-89,r.lane);c.restore()
      }
    }
    vehicle(x,pedestrian||ok||compare);
    if(!compare){
      c.save();c.setLineDash([9,6]);
      line('#ffd18c',3,r.pedestrianX,y,r.vanFront,r.vanTop,atTop,r.top);
      c.restore();
      light(r.vanFront,r.vanTop,16,'#ffc35dcc');
      ov(r.vanFront,r.vanTop,4,4,'#ffe1aa')
    }
    c.save();c.translate(r.pedestrianX,y);
    c.beginPath();c.arc(0,0,31,0,2*Math.PI);c.strokeStyle='#2e2925';c.lineWidth=6;c.stroke();
    c.strokeStyle='#ffdb9c';c.lineWidth=3;c.stroke();
    c.rotate(-Math.PI/2);c.translate(y,0);roadPerson(-y,0);c.restore()
  }
  return Object.assign(paint,{van,vehicle})
}

// Rain moves independently of the stationary illustrations. The wiper rotates
// around a pivot; droplets inside the swept annulus clear on its first pass.
export function streetWeather(c,t,driver){
  c.save();
  let seed=127;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const blade=1.30*Math.sin(Math.PI*t)**2;
  for(let i=0;i<(driver?160:120);i++){
    const x=rand()*960, depth=rand(), base=rand(), speed=.6+depth*1.5;
    const y=driver?base*446+14*t*depth**4:(base+t*speed)%1*540;
    if(driver){
      const a=Math.atan2(468-y,539-x),d=Math.hypot(x-539,y-468);
      if(a>0&&a<(t>=.5?1.30:blade)&&d>106&&d<517)continue;
      const r=.6+2.5*depth**4;
      c.beginPath();c.ellipse(x,y,r,r*1.45,0,0,2*Math.PI);c.fillStyle='#19232738';c.fill();
      c.beginPath();c.arc(x,y+r*.25,r*.65,.35,2.55);c.strokeStyle='#e7f2f287';c.lineWidth=1;c.stroke()
    }else{
      c.beginPath();c.moveTo(x,y);c.lineTo(x-1-depth*2,y+5+10*depth);
      c.lineWidth=.6+depth;c.strokeStyle='#fffbec40';c.stroke()
    }
  }
  if(driver&&blade>.001){
    c.translate(539,468);c.rotate(blade);
    c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.moveTo(0,0);c.lineTo(-210,-12);c.lineTo(-312,0);
    c.strokeStyle='#181e22';c.lineWidth=10;c.stroke();
    c.beginPath();c.moveTo(-106,0);c.quadraticCurveTo(-312,-8,-517,0);
    c.lineWidth=9;c.stroke();c.strokeStyle='#514d47';c.lineWidth=2;c.stroke()
  }
  if(!driver)for(let i=0;i<28;i++){
    const x=rand()*960,y=351+rand()*184,v=(rand()+t*2.7)%1;
    if(x<431&&y<430)continue;
    c.beginPath();c.ellipse(x,y,1+v*15,1+v*3,0,0,2*Math.PI);
    c.globalAlpha=(1-v)*.55;c.strokeStyle='#ffe9c9';c.lineWidth=1.1;c.stroke()
  }
  c.restore()
}
