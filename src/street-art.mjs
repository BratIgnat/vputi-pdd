// Chapter I. Window, pavement and driver's seat. All artwork is drawn at 960 x 540.
import {drawCafeSedan} from './cafe-sedan.mjs'
const streets = new Map()
const clip = t => Math.max(0, Math.min(1, t))
const ease = t => clip(t)**2 * (3 - 2*clip(t))
const brake = t => 1 - (1-clip(t))**2
const amber = '#ffd484'
const ink = '#172328'
export function blindSpot(x,y) {
  return x>=444 && x<=792 && y>=118 && y<=268
}
// Same approach speed in every take. End the demonstration before contact.
export function hazardPosition(t,action){
  const u=clip(t)
  return 248+230*u+({brake:-115,horn:0,accelerate:34}[action])*u*u
}
// Coordinates on the road plane. The window looks across it, the driver
// looks along +x. The second question begins at the first take's last pose.
export const parkedVan=Object.freeze({rear:312,front:668,far:166,near:306})
export function blindFrame(i,t,answer,action){
  const u=answer===null?0:clip(t),p=i?1:brake(u),run=i?u:0
  const mode=action||(answer===false?'horn':'brake')
  const car=i?hazardPosition(u,mode):185+63*u
  const eyeX=car+22,eyeY=380,v=parkedVan
  // Round the nose before stepping off the pavement, never through the van.
  const childX=582+124*ease(p/.59)-10*run
  const childY=126+181*ease((p-.55)/.45)+71*run
  const sightY=x=>eyeY+(x-eyeX)*(v.near-eyeY)/(v.front-eyeX)
  return {car,eyeX,eyeY,sightY,childX,childY,visible:childY>=sightY(childX),
    ballX:717-12*p-15*run,ballY:331+22*p+44*run,phase:3*p+5*run,mode,
    gap:childX-(car+148),revealed:!!i||answer!==null}
}
// Both cafe views use the same clock, street direction and driveway.
// The return view is centred on the driveway instead of the cafe window.
export function cafeFrame(i,t,answer){
  const u=answer===null?0:clip(t),unsafe=answer===false
  if(i){
    const advance=unsafe?ease(u/.48):0
    // Same approach speed; the forced stop ends short of our left side.
    const streetX=142+(unsafe?144.3*brake(u/.3):962*u)
    return {drive:480,streetX,advance,nose:389-141*advance}
  }
  // The courier coasts at the same speed until forced to brake.
  const b=clip((u-.12)/.30)
  const travel=720*(unsafe?Math.min(u,.12)+.30*(b-b*b/2):u)
  const drive=642,r=126
  const start=unsafe?0:.54,corner=unsafe?.28:.76
  const approach=clip((u-start)/(corner-start))
  const arc=r*Math.PI/2
  const distance=unsafe?arc*brake((u-corner)/.34):(arc+150)*clip((u-corner)/(1-corner))
  const bend=clip(distance/arc),angle=bend*Math.PI/2
  const x=364+(drive-r-364)*approach**2+r*Math.sin(angle)
  const y=220+r*(1-Math.cos(angle))+Math.max(0,distance-arc)
  return {drive,x,y,angle,turn:bend,travel,riderX:260+travel,stopped:unsafe&&b===1,waiting:u<=start}
}
export function streetArt(ctx,id,i,t,answer,action,facade,driver=false,art={}) {
  const rider = id==='rider', cafe = rider||id==='cafe', cockpit = cafe && i===1
  const painted=facade?.complete&&facade.naturalWidth>0
  const answered = answer!==null, unsafe = answer===false
  const ready=img=>img?.complete&&img.naturalWidth>0
  const paving=ready(art.paving)
  const scene = (cockpit ? 'exit' : cafe ? 'window' : 'ball')+(painted?'-wet':'')+(paving?'-stone':'')
  let c=ctx, seed=1117
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function at(x,y,s,fn,v=s) { c.save();c.translate(x,y);c.scale(s,v);fn();c.restore() }
  function grad(y,Y,...colors) {
    const g=c.createLinearGradient(0,y,0,Y)
    colors.forEach((v,j)=>g.addColorStop(j/(colors.length-1),v))
    return g
  }
  function box(x,y,w,h,f,r=0) {
    c.fillStyle=f
    if(!r)c.fillRect(x,y,w,h)
    else {c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  }
  function oval(x,y,w,h,f) {
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=f;c.fill()
  }
  function line(f,w,x,y,...p) {
    c.beginPath();c.moveTo(x,y)
    for(let n=0;n<p.length;n+=2)c.lineTo(p[n],p[n+1])
    c.strokeStyle=f;c.lineWidth=w;c.stroke()
  }
  function shape(d,f) {c.fillStyle=f;c.fill(new Path2D(d))}
  function glow(x,y,r,f) {
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,f);g.addColorStop(1,f.slice(0,7)+'00')
    box(x-r,y-r,2*r,2*r,g)
  }
  function hint(x,y,w,h) {
    c.save()
    c.strokeStyle=amber;c.lineWidth=3
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.stroke()
    c.setLineDash([6,8]);c.lineWidth=1.5
    c.beginPath();c.ellipse(x,y,w+6,h+5,0,0,2*Math.PI);c.stroke()
    c.restore()
  }
  function tree(x,y,s) {
    at(x,y,s,()=>{
      oval(5,0,33,6,'#232a2390')
      for(let j=0;j<10;j++){
        const a=rand()*6.28, X=67*rand()*Math.cos(a),Y=-164+Math.sin(a)*67
        line('#594937',3,1,-57,8+X*.5,Y*.7,X,Y)
        const tone=rand()<.52
        for(let k=0;k<170;k++){
          const a=rand()*6.28,r=Math.sqrt(rand())*39
          oval(X+r*Math.cos(a),Y+r*Math.sin(a),1+rand()*5,rand()*4+1,
            (tone?['#cb7029','#e19732','#ffb947','#a34e21']:['#9d6927','#a68534','#d2a143','#d7a944'])[Math.floor(rand()*4)]+'c8')
        }
      }
      shape('M-8 0L-2 -69L-6 -124L-34 -189L-4 -141L13 -200L3 -128L7 -73L5 -46L9 0Z','#3c3830')
      line('#836343',3,-4,-1,1,-69,-3,-121)
      line('#493621',2,1,-73,47,-130,53,-164)
      line('#493621',2,0,-103,-46,-156,-67,-158)
    })
  }
  function block(x,y,w,j) {
    const color=['#ab8c73','#c9ab7f','#c4b197','#9c8270'][j%4]
    box(x,y,w,242,color)
    box(x,y+3,w,6,'#6d5747')
    box(x-3,y,w+6,3,'#f3d9b3')
    for(let a=x+9;a<x+w-5;a+=34){
      box(a-7,y+10,1,160,'#63514044')
      for(let b=y+17;b<161;b+=32){
        const lit=rand()<.17
        box(a-2,b-2,23,25,'#ede4ca66')
        box(a,b,19,21,lit?'#eebb7a':grad(b,b+21,'#2e393b','#896f5c'))
        line('#d9caae',1,a+7,b,a+7,b+21)
        line('#d9caae',1,a,b+6,a+19,b+6)
        box(a-2,b+21,23,2,'#705a47')
        if(rand()<.15){
          box(a-3,b+13,26,12,'#637471')
          line('#e1d8b8',1,a-3,b+13,a+23,b+13)
        }
      }
    }
    box(x,171,w,48,'#63544b')
    box(x,171,w,2,'#edc698')
    for(let d=x+8;d<x+w-24;d+=38){
      box(d,184,34,32,grad(184,216,'#342b29','#865839','#d39e62'))
      box(d+17,184,2,34,'#564234')
      oval(d+8,188,4,1.3,'#ffe7b0')
    }
    box(x+w-14,y,14,219-y,'#49362d52')
  }
  function wheels(x,y,r) {
    oval(x,y,r,r,'#13191c');oval(x,y,r*.76,r*.76,'#394143')
    oval(x,y,r*.64,r*.64,'#a4a8a2')
    for(let n=0;n<7;n++)oval(x+Math.cos(n*.898)*r*.4,y+Math.sin(n*.898)*r*.4,r*.15,r*.2,'#363d41')
    oval(x,y,r*.16,r*.16,'#e1ddc9')
  }
  function sedan(x,y,s,red=false,stopped=false,turn=0) {
    const roof=red?'#fcc18a':'#93c4df',belt=red?'#ca5323':'#2572af',bottom=red?'#75271a':'#123f6a'
    at(x,y,s,()=>{
      oval(0,0,131,12,'#10181992')
      oval(0,10,106,5,red?'#d377342e':'#4379a230')
      const body=red?art.amber:art.sedan
      if(ready(body)){
        const w=154+88*Math.cos(turn*Math.PI/2),h=91+13*Math.sin(turn*Math.PI/2)
        const left=(1-turn)*3-w/2
        c.drawImage(body,left,1-h,w,h)
        if(stopped)glow(left+9,-44,23,'#f9400cdc')
        glow(left+w-14,-41,18,'#ffdea66e')
        if(turn>.73)glow(left+23,-41,18,'#ffdea66e')
        return
      }
      if(turn<.98)at(-turn*19,0,1-turn*.78,()=>{
        shape('M-116 -15L-117 -43Q-118 -56 -86 -59L-54 -84Q-46 -91 9 -89Q28 -89 70 -60L109 -51Q123 -48 123 -19L116 -11L-108 -10Z',grad(-90,-10,roof,belt,belt,bottom,'#0e2432'))
        shape('M-78 -57L-50 -80Q-40 -86 9 -84Q30 -80 62 -57Z',grad(-85,-57,'#8fa5a4','#263c49',ink))
        shape('M-71 -60L-48 -79L-8 -81L-41 -60Z','#c8cfbf4c')
        oval(18,-70,7,9,'#171f22');oval(18,-58,11,6,'#152126')
        line('#182b32',5,-20,-84,-21,-57)
        line('#abc0bf',1.8,-84,-55,64,-55,109,-50)
        line('#101b2980',1.4,-20,-54,-18,-17,51,-17,52,-54)
        box(-57,-49,14,3,roof,1);box(-5,-49,14,3,roof,1)
        box(39,-62,15,8,bottom,3)
        box(-114,-49,16,12,stopped?'#ff3e1a':'#802b1a',4)
        if(stopped)glow(-112,-44,27,'#f9400cb0')
        line('#cedada66',2,-49,-21,48,-21)
        box(93,-47,27,9,'#ffe5b5',4)
        glow(115,-43,26,'#ffdea67a')
        for(const z of [-75,76])wheels(z,-19,20)
      })
      if(turn>0)at(114-114*turn,0,turn,()=>{
        for(const z of [-59,59])box(z-10,-24,20,24,ink,4)
        shape('M-76 -13L-75 -51L-54 -82Q0 -92 54 -82L74 -51L76 -13Z',grad(-86,-10,roof,belt,bottom))
        shape('M-62 -54L-51 -79Q0 -85 51 -79L62 -54Z',grad(-81,-55,'#8c9fa0',ink))
        oval(-26,-67,7,9,ink);oval(-26,-58,11,6,ink)
        box(-33,-39,66,21,ink,8);box(-22,-29,44,10,'#bdbeb5',2)
        for(const a of [-1,1]){oval(a*53,-41,18,6,'#ffeabb');glow(a*53,-41,28,'#ffe1957a')}
      },1)
    })
  }
  function street(){
    if(painted){
      // Stationary street plate. The curb sits at 54% of its height.
      c.drawImage(facade,0,-59,960,540)
      box(0,480,960,60,'#3a3b3c')
      box(0,238,960,302,grad(238,540,'#2c40502e','#162e4355'))
    }else{
    box(0,0,960,540,grad(0,224,'#798f96','#f7dec1','#efb874'))
    glow(710,37,310,'#ffebc1c0')
    for(let n=0;n<13;n++){
      const x=n*80,y=rand()*70-28
      box(x,y,78,215,'#83838289')
      for(let a=0;a<6;a++)for(let b=0;b<14;b++)box(x+6+11*a,y+6+b*14,7,8,'#525e6059')
    }
    box(0,0,960,224,grad(0,220,'#ede6d037','#edd7acaf'))
    for(let j=0;j<4;j++)block(-80+j*278,(j===1?52:15)+rand()*38,278,j)
    box(0,218,960,322,grad(218,540,'#797977','#50585b','#343c42','#252d2f'))
    box(0,216,960,20,grad(216,236,'#c7ab90','#888579'))
    line('#d5c7aa',3,0,236,960,236)
    for(let j=0;j<6;j++)sedan(j*193-54,227,.38,j===2)
    for(let n=0;n<6;n++)tree(n*193+36,225,.58+rand()*.4)
    for(const x of [126,848]){
      line('#293937',5,x,232,x,48,x+22,27,x+73,27)
      box(x+49,25,40,9,'#384341',4);box(x+51,32,33,3,'#ffce94')
      glow(x+69,38,53,'#ffbe683f')
    }
    line('#343735a0',1.5,-30,65,123,46,412,95,850,55,984,79)
    line('#34373580',1,-30,42,123,38,446,69,850,48,984,72)
    box(0,0,960,238,grad(0,238,'#edb2650d','#f7dbac4f'))
    }
    for(let x=-70;x<960;x+=216)box(x,261,123,3,'#e9dcc1b8')
    if(!cafe) {
      if(paving)c.drawImage(art.paving,0,225,960,89)
      else box(0,225,960,89,grad(225,314,'#867d70','#6f6a64'))
      box(0,305,960,8,'#5d594f')
      box(0,303,960,3,'#ddd3b7')
      for(let x=-70;x<960;x+=276)box(x,426,161,5,'#e9dcc1bb')
    } else {
      const cy=cockpit?373:359
      box(0,cy-30,960,62,grad(cy-30,cy+32,'#714439de','#9a5945cd','#814639da'))
      for(const y of [cy-27,cy+28])for(let x=0;x<960;x+=34)box(x,y,21,3,'#ece2c9')
      for(const k of (cockpit?[110,782]:[192,793]))at(k,cy,1,()=>{
        for(const x of [-21,21]){oval(x,2,10,8,'#eadfc5');oval(x,2,7,5,'#945640')}
        line('#f4e3c3',2,-21,2,-7,-7,4,2,-21,2,-9,-11,-5,-11)
        line('#f4e3c3',2,-8,-7,11,-7,4,2,11,-7,21,2)
      },.75)
      const l=cockpit?296:507,r=cockpit?682:777
      // Reuse the wet paving from the courtyard, clipped to this entrance.
      c.save()
      c.beginPath()
      c.moveTo(0,cy+35);c.lineTo(l,cy+35);c.lineTo(l-60,540);c.lineTo(0,540);c.closePath()
      c.moveTo(r,cy+35);c.lineTo(960,cy+35);c.lineTo(960,540);c.lineTo(r+60,540);c.closePath()
      c.clip()
      if(paving)c.drawImage(art.paving,0,cy+35,960,132)
      else box(0,cy+35,960,175,'#8d8273')
      c.restore()
      line('#d8c8a9',5,0,cy+35,l,cy+35,l-60,540)
      line('#d8c8a9',5,960,cy+35,r,cy+35,r+60,540)
    }
    for(let k=0;k<2300;k++){
      const x=rand()*960, y=238+rand()*301
      line(rand()<.52?'#dfe4cf1c':'#2422212b',.5+rand()*1.1,x,y,x+rand()*22,y)
    }
    for(let k=0;k<390;k++){
      const x=rand()*960,y=(cafe?410:300)+(rand()-.5)*(rand()<.55?39:177)
      oval(x,y,1+rand()*5,.8+rand()*2,['#edbb55','#ad6229','#e48e31','#a87c32'][k%4]+'ba')
    }
    if(!painted)for(const x of [139,882])tree(x,cafe?425:286,cafe?1.66:1.35)
    glow(699,20,340,painted?'#ffda9d14':'#ffda9d46')
  }
  // The cutout is registered to the two contact patches. The crank and
  // foot-down cue use the same phase and stop flag as the original rider.
  function paintedCyclist(phase,stopped){
    c.scale(1/3.2,1/3.2);c.translate(-270,-465)
    const piece=mask=>{
      c.save();c.clip(new Path2D(mask));c.drawImage(art.courier,0,0,540,468);c.restore()
    }
    function leg(side){
      const down=side===1&&stopped
      const x=down?214:246+side*42*Math.cos(phase),y=down?424:347+side*42*Math.sin(phase)
      const dx=x-222,dy=y-207,length=Math.hypot(dx,dy)
      const reach=Math.sqrt(Math.max(0,112**2-length**2/4))
      const kx=222+dx/2+reach*dy/length,ky=207+dy/2-reach*dx/length
      function segment(mask,px,py,X,Y,u,v,U,V){
        c.save();c.translate(px,py)
        c.rotate(Math.atan2(Y-py,X-px))
        c.scale(Math.hypot(X-px,Y-py)/Math.hypot(U-u,V-v),1)
        c.rotate(-Math.atan2(V-v,U-u))
        c.translate(-u,-v);piece(mask);c.restore()
      }
      segment('M267 272Q298 266 305 287L268 378L226 364Z',kx,ky,x,y,284,286,247,369)
      segment('M183 192L247 191L275 225L305 278Q313 305 272 306L197 232Z',222,207,kx,ky,222,207,284,286)
      c.save();c.translate(x,y);c.rotate(down?-.13:0);c.translate(-247,-369)
      piece('M230 354L266 369L295 392Q314 415 293 417L252 414L220 395Z')
      c.restore()
    }
    leg(-1)
    piece('M0 0H540V468H0Z M176 188L184 222L223 231L231 252L256 285L214 364L220 416L319 435L331 389L290 359L351 246L333 223L264 188Z')
    line('#844323',10,210,226,250,375,373,237,221,240)
    line('#b97535',3,213,225,253,370,370,235,222,238)
    oval(250,375,29,29,'#282521');oval(250,375,21,21,'#674f39')
    line('#342e29',9,250,375,250+42*Math.cos(phase),375+42*Math.sin(phase))
    leg(1)
    piece('M139 171V48H270V146L267 201L196 201Z')
  }
  function cyclist(x,y,phase,stopped) {
    at(x,y,1,()=>{
      oval(0,0,101,8,'#11191c68')
      if(ready(art.courier))return paintedCyclist(phase,stopped)
      for(const wheel of [-52,52]){
        for(let j=0;j<12;j++){
          const a=j*Math.PI/6+phase
          line('#d9cab596',1,wheel,-32,wheel+32*Math.sin(a),-32+32*Math.cos(a))
        }
        c.beginPath();c.arc(wheel,-32,31,0,6.284)
        c.strokeStyle=ink;c.lineWidth=5;c.stroke()
        c.strokeStyle='#c2baa7';c.lineWidth=1.1;c.stroke()
      }
      const dx=16*Math.cos(phase),dy=16*Math.sin(phase)
      line('#1e272d',13,-16,-84,14-dx*.29,-60-dy*.61,-dx,-32-dy)
      line('#12191e',5,-60,-31,-12,-30,29,-67,-12,-71,-52,-32)
      line('#e1ad4c',3,-52,-31,-12,-30,29,-67,-12,-71,-52,-32)
      line('#e1ad4c',5,-7,-31,-19,-83)
      line('#162329',5,52,-32,25,-81,35,-85)
      line('#ebbc70',2,52,-32,31,-79)
      line(ink,7,-32,-82,-8,-82)
      line('#303d4a',15,-15,-84,9+dx*.5,-54+dy*.6,stopped?-16:dx,stopped?-7:-32+dy)
      line('#141b21',9,stopped?-18:dx,stopped?-5:-31+dy,stopped?0:dx+16,stopped?-4:-31+dy)
      const lean=stopped?-8:0
      shape('M-28 -82Q-25 -123 -4 -129L16 -112L-5 -80Z',grad(-129,-81,'#58a985','#1e6c58','#153e35'))
      box(-41,-125,26,34,'#172a2a',7);box(-39,-123,19,29,'#31514a',6)
      line('#176047',13,2,-116,15,-97,34,-86)
      line('#69a787',3,2,-122,19,-102,34,-90)
      oval(35,-86,6,5,'#202427')
      at(6+lean,-129,1,()=>{
        oval(5,1,9,13,'#c89468');oval(13,2,4,3,'#da9c6e')
        shape('M-9 -4Q-4 -21 16 -11L21 -4L13 -3L-2 2L-10 0Z','#ec8b33')
        line('#f5bd76',2,-4,-10,5,-12,15,-9)
        line('#392f23',2,1,-1,6,10,12,10)
      })
    })
  }
  function van(){
    at(parkedVan.rear+170,parkedVan.near+2,1,()=>{
      oval(0,0,188,11,'#17202186')
      if(ready(art.van)){
        c.drawImage(art.van,-172,-161,360,164)
        return
      }
      shape('M-170 -16L-165 -143Q-163 -156 -150 -158L74 -158Q88 -157 109 -127L135 -83L173 -67Q184 -63 186 -50L186 -17Z',grad(-161,-9,'#fff6dc','#ebe8d8','#ceccc4','#a6a8a4'))
      shape('M66 -138L96 -135L128 -84L67 -84Z',grad(-139,-85,'#a2b3b0','#36474d','#182830'))
      shape('M74 -137L95 -134L115 -99L76 -122Z','#fffbec40')
      box(-150,-137,186,75,'#adb1ac',8)
      box(-148,-135,182,71,grad(-135,-64,'#dddacf','#ebe9dc','#deddd3'),7)
      line('#73776f99',1,-53,-145,-55,-33,54,-33,54,-144,93,-144,133,-84,133,-33,114,-33)
      line('#fff5dc',2,-159,-148,67,-148)
      box(-168,-58,10,36,'#a33125',3);box(-168,-47,10,8,'#f9d29b')
      box(-169,-33,339,10,'#343c3e',2)
      box(166,-61,18,14,'#f2dfbe',3);box(171,-35,19,17,'#202c30',5)
      box(112,-103,18,29,'#1f2c31',4)
      box(-21,-56,16,6,'#465052',2);box(67,-75,17,5,'#41494b',2)
      for(const h of [-109,111])wheels(h,-26,27)
      box(-141,-105,155,2,'#c2bfb5')
      for(let j=0;j<11;j++)line('#48484528',1,-157+j*21,-48,-156+j*21,-34)
    })
  }
  function child(x,y,s,phase) {
    at(x,y,s,()=>{
      oval(0,0,22,4,'#191a1c77')
      if(ready(art.child)){
        // The two trouser legs overlap behind the coat. Keep the existing
        // step phase and seat the lower sole on the road in both views.
        const swing=(1-Math.cos(phase))*.5
        const near=-.54*swing,far=.69*swing
        const ground=Math.max(356-34*Math.sin(near)+209*Math.cos(near),
                              360+94*Math.sin(far)+183*Math.cos(far))
        // The source looks left. The runner rounds the van toward screen
        // right, then crosses left to right in the driver's projection.
        c.scale(-108/562,108/562);c.translate(-135,-ground)
        const layer=(mask,x,y,angle)=>{
          c.save();c.translate(x,y);c.rotate(angle);c.translate(-x,-y)
          c.clip(new Path2D(mask));c.drawImage(art.child,0,0,270,568);c.restore()
        }
        layer('M104 351H189L166 394L123 399Z',0,0,0)
        layer('M121 359H189L186 380L270 446V565H150V450L139 421Z',132,360,far)
        layer('M100 357H192L151 430V568H0V397L108 388Z',145,356,near)
        layer('M0 0H270V368H209L197 352L164 356L100 361L73 349H0Z',0,0,0)
        return
      }
      for(const j of [-1,1]){
        const v=Math.sin(phase+j*1.57)
        const leg=j*5+v*5,fy=-4-(1-v)*3
        line(j>0?'#364759':'#213344',10,j*5,-47,j*7+v*4,-25,leg,fy)
        line('#172329',7,leg,fy,leg-7,fy+2)
        line('#cec9be',2,leg+2,fy+2,leg-10,fy+5)
      }
      line('#c07121',11,-9,-72,-17,-57,-14,-44)
      shape('M-14 -73Q-2 -86 13 -75L17 -41Q-2 -36 -16 -41Z',grad(-79,-40,'#ffb041','#e58b1f','#b05c14'))
      line('#964e17',2,-3,-77,-4,-42)
      line('#ffe291',2,-13,-62,9,-62)
      line('#ec9121',12,10,-70,18,-54,19,-45)
      oval(19,-44,5,5,'#282d30')
      oval(-1,-88,11,14,'#ac7049');oval(-3,-86,10,12,'#e1ac79')
      oval(-11,-86,3,2,'#dca46a')
      oval(-7,-88,1.3,1.3,'#2c2620')
      shape('M-14 -91Q-17 -109 3 -106Q16 -104 11 -86L7 -90Z','#234253')
      line('#487387',4,-13,-93,9,-90)
      line('#914618',5,-9,-76,10,-78)
    })
  }
  function ball(x,y) {
    oval(x+3,y+15,19,4,'#171c1b67');oval(x,y,15,15,grad(y-15,y+15,'#ffbb6d','#d54e24','#922311'))
    at(x,y,1,()=>{
      line('#ffe2a8',2,-13,-4,-2,-2,7,-5,11,-10)
      line('#ffd18c',2,-4,-14,0,-6,0,4,-5,14)
      oval(-5,-8,3,2,'#fff4c4a0')
    })
  }
  function driverView(m){
    const v=parkedVan,focus=440,horizon=175,height=72
    const scale=x=>focus/Math.max(1,x-m.eyeX)
    const project=(x,y)=>[480+(y-m.eyeY)*scale(x),horizon+height*scale(x)]
    // Reuse the street and windscreen. The van's near face ends on the
    // very same sight ray as the shaded area in the overhead view.
    if(!ready(art.drive)&&!streets.has(scene+'-drive')){
      const street=streets.get(scene),layer=document.createElement('canvas'),save=c
      layer.width=1440;layer.height=810;c=layer.getContext('2d');c.scale(1.5,1.5)
      box(0,0,960,horizon,grad(0,horizon,'#738998','#f1c99b'))
      c.drawImage(street,0,0,1440,335,315,99,330,76)
      box(315,99,330,76,grad(99,175,'#ffd3a433','#ffdbb69c'))
      // Recede the two sides of the existing facade toward the road horizon.
      for(const sign of [-1,1])at(480,175,sign,()=>{
        for(let x=69;x<480;x+=2){
          const h=x*1.03
          c.drawImage(street,Math.min(1432,1660-114000/x),0,8,335,x,-h,2.4,h+x*.14)
        }
      },1)
      c.drawImage(street,0,475,1440,155,0,horizon,960,270)
      box(0,horizon,960,270,grad(horizon,445,'#d9b68770','#313d4b52','#1724348c'))
      for(const sign of [-1,1])at(480,horizon,sign,()=>{
        shape('M0 0L480 69V151Z','#8d8275')
        line('#f5dfb9',3,0,0,480,151)
        line('#2b272788',2,0,0,480,156)
      },1)
      glow(478,162,165,'#ffdea157')
      c=save;streets.set(scene+'-drive',layer)
    }
    c.drawImage(ready(art.drive)?art.drive:streets.get(scene+'-drive'),0,0,960,540)
    const curb=project(m.eyeX+104,v.far)
    line('#f1d5aa',3,480,horizon,...curb)
    for(let x=360;x<1800;x+=172)if(x>m.eyeX+60){
      line('#f9efccae',4,...project(x,488),...project(x+83,488))
    }
    const vanLayer=ready(art.van)?'blind-van-art':'blind-van'
    if(!streets.has(vanLayer)){
      const face=document.createElement('canvas'),save=c
      face.width=360;face.height=165;c=face.getContext('2d')
      c.translate(-v.rear,-148);van();c=save;streets.set(vanLayer,face)
    }
    const face=streets.get(vanLayer)
    for(let x=v.rear;x<v.front;x+=2){
      const [left,y]=project(x,v.near),[right]=project(x+2,v.near)
      if(right<=0)continue
      const h=165*scale(x)
      c.drawImage(face,x-v.rear,0,2,165,left,y-h,right-left+.6,h)
    }
    if(m.revealed&&m.visible){
      const [x,y]=project(m.childX,m.childY),s=scale(m.childX)
      oval(x+6,y+1,s*31,s*6,'#15192155')
      child(x,y,s,m.phase)
    }
    const [bx,by]=project(m.ballX,m.ballY),s=scale(m.ballX)*.69
    at(bx,by-15*s,s,()=>ball(0,0))
  }
  function nearFrame(){
    const g=c.createRadialGradient(510,264,135,498,260,598)
    g.addColorStop(0,'#1b140c00');g.addColorStop(.8,'#22160729');g.addColorStop(1,'#130f0a94')
    box(0,0,960,540,g)
    if(cockpit||driver){
      if(ready(art.drive)){
        // The dashboard and pillars occlude both streets, never the active lane.
        c.save()
        c.clip(new Path2D('M0 0H43L161 394Q473 366 798 394L925 0H960V540H0Z'))
        c.drawImage(art.drive,0,0,960,540)
        c.restore()
        if(unsafe)glow(348,401,106,'#ff7b2329')
        return
      }
      shape('M0 0L45 0L158 388L0 430Z',grad(0,393,'#181e22','#35434a','#16222a'))
      shape('M960 0L925 0L811 391L960 410Z','#1d282c')
      shape('M0 403Q432 354 960 402L960 494L0 494Z',grad(370,446,'#70858d','#2b5471','#132d46'))
      shape('M0 439Q481 385 960 438L960 540L0 540Z',grad(410,540,'#333b3d','#10191f','#0a1013'))
      line('#0f1518',7,250,416,516,403,666,396)
      line('#464f52',2.2,0,453,246,426,541,422,831,441,960,462)
      for(const x of [248,412]){
        oval(x,546,74,79,'#101720')
        for(let j=0;j<=16;j++){
          const a=-1.38+j*.172
          line('#d4e4e6',2,x+57*Math.sin(a),546-58*Math.cos(a),x+65*Math.sin(a),546-66*Math.cos(a))
        }
        line('#cf4b30',3,x,546,x-48,521)
      }
      c.beginPath();c.arc(327,694,246,Math.PI,Math.PI*2);c.strokeStyle='#0c1318';c.lineWidth=36;c.stroke()
      c.strokeStyle='#2e383d';c.lineWidth=19;c.stroke()
      box(708,468,216,82,'#1c2429',7)
      for(let y=479;y<534;y+=9)box(720,y,190,4,'#0a1115')
      if(unsafe)glow(348,401,106,'#ff7b2329')
      return
    }
    const edge=cafe?50:29
    box(0,0,edge,540,'#211d1a')
    box(edge-9,0,6,540,'#6a4b35')
    box(960-edge,0,edge,540,'#211d1a')
    box(960-edge+4,0,5,540,'#8e6443')
    shape('M48 0L292 0L96 440L48 455Z','#ffedc60b')
    box(0,cafe?467:502,960,80,grad(466,550,'#825333','#58341d','#2b190e'))
    box(0,cafe?463:499,960,6,'#36261c')
    if(cafe) {
      for(let n=0;n<28;n++)line('#f8dfaf0d',1,0,468+n*3,960,465+n*3)
      oval(806,512,100,16,'#25160e9c')
      oval(804,505,88,16,'#ab9a80')
      oval(805,502,84,12,'#ece3cd')
      oval(859,471,26,24,'#dbc7a6');oval(859,471,17,15,'#593e2c')
      shape('M752 449Q751 495 784 505L823 505Q852 491 853 449Z',grad(448,505,'#eee0c6','#bba78d','#7d6856'))
      oval(803,449,51,11,'#f7ecd5');oval(803,449,46,8,'#402117')
      oval(800,450,41,6,'#ab673b');oval(801,452,34,4,'#703c24')
      for(const x of [97,799,861]){
        glow(x,41,76,'#ffc05254')
        oval(x,41,19,13,'#ffda891e')
      }
    }
  }
  if(!streets.has(scene)){
    const layer=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1440,810):document.createElement('canvas')
    layer.width=1440;layer.height=810
    c=layer.getContext('2d');c.scale(1.5,1.5);street();c=ctx
    streets.set(scene,layer)
  }
  c.save()
  c.lineCap=c.lineJoin='round'
  const u=answered?clip(t):0
  c.save()
  const cafePose=id==='cafe'?cafeFrame(i,t,answer):null
  if(cockpit&&cafePose?.advance){
    const z=1+.16*cafePose.advance
    c.translate(480,139);c.scale(z,z);c.translate(-480,-139)
  }
  c.drawImage(streets.get(scene),0,0,960,540)
  if(driver){
    const m=blindFrame(i,t,answer,action)
    driverView(m)
    if(m.mode==='horn'&&u>.15&&u<.72){
      for(let j=0;j<3;j++){
        c.beginPath();c.arc(327,414,53+14*j,-1.99,-1.15)
        c.strokeStyle=amber;c.lineWidth=4;c.stroke()
      }
    }
  } else if(rider){
    oval(517,424,65,7,'#c7d6d770')
    oval(527,423,34,2,'#ffffff82')
    cyclist(428,380,1.8,false)
  } else if(!cafe) {
    const m=blindFrame(i,t,answer,action)
    if(m.revealed)child(m.childX,i?m.childY:279+(m.childY-126)*28/181,1.08,m.phase)
    van()
    if(!i&&answered) {
      hint(parkedVan.front+39,218,58,50)
    }
    ball(m.ballX,m.ballY)
    const {mode,car:x}=m
    sedan(x,395,1.2,false,!!i&&answered&&!unsafe)
    if(i&&answered&&mode==='horn'&&u>.15&&u<.72){
      for(let j=0;j<3;j++){
        c.beginPath();c.arc(x+137,334,14+j*11,-.72,.60)
        c.strokeStyle=amber;c.lineWidth=4;c.stroke()
      }
    }
    if(i&&answered&&t>.6){
      const front=x+148, end=696
      line(amber,4,front,410,end,410)
      for(const q of [front,end])line(amber,4,q,401,q,419)
    }
  } else if(cockpit) {
    c.save()
    sedan(cafePose.streetX,321,1.05,true,unsafe&&u>0)
    if(unsafe&&u>.34){
      line('#f4ba76',4,480,390,480,301)
      line('#f4ba76',4,466,318,480,301,494,318)
      hint(cafePose.streetX+128,299,27,26)
    }
    c.restore()
  } else {
    const m=cafePose
    if(!answered){
      c.save();c.setLineDash([12,10])
      c.beginPath();c.moveTo(462,291);c.quadraticCurveTo(631,276,639,416)
      c.strokeStyle='#ffe2a9';c.lineWidth=3;c.stroke()
      c.restore()
      line('#ffe2a9',3,626,402,639,416,649,399)
    }
    const y=312+(m.y-220)*.60,s=1.03+.13*m.turn
    if(ready(art.sedan)&&ready(art.nose)){
      at(m.x,y,s,()=>{
        drawCafeSedan(c,art,m)
        if(m.waiting)glow(-111,-44,23,'#f9400cdc')
      })
    }else sedan(m.x,y,s,false,m.waiting,m.turn)
    cyclist(m.riderX,380,m.travel/31,m.stopped)
    if(m.stopped&&u>.55)hint(m.riderX+84,355,25,24)
  }
  c.restore()
  nearFrame()
  c.restore()
}
