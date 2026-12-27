// Both cameras project the same pose. The caller owns playback and loaded images.
import {pose,unit,lerp,ramp} from './walk-motion.mjs'
const {sin,cos,hypot,PI}=Math
export const walkArt={
 mon:'./assets/autumn/mon.webp', halt:'./assets/autumn/halt.webp',
 passed:'./assets/autumn/passed.webp', emptyMon:'./assets/autumn/emptyMon.webp',
 court:'./assets/scenes/walk/court.webp', wagon:'./assets/scenes/walk/wagon.png'
}

function oval(c,x,y,rx,ry,col,angle=0){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,2*PI);c.fill()
}
function shadow(c,x,y,w,h,rgba,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h)
 const g=c.createRadialGradient(0,0,.03,0,0,1);g.addColorStop(0,rgba);g.addColorStop(1,rgba.slice(0,7)+'00')
 oval(c,0,0,1,1,g);c.restore()
}
function line(c,a,b,x,y,width,color){
 c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()
}
// Unmodified story paintings. UV origins of the Monday character and the turning face.
const origin={mon:[310,168],halt:[440,168],passed:[1060,168]}
const path=s=>new Path2D(s)
function patterns(){return {
 thigh:path('M165 259 L200 266 L167 310 Q157 316 140 305 L153 290Z'),
 nearLower:path('M182 300 Q187 293 206 290 Q216 308 217 318 L236 358 L215 371 L205 354 L192 331Z'),
 farLower:path('M148 295 L172 302 L152 326 L142 338 L130 352 L127 364 L106 360 L113 341 L130 318Z'),
 nearShoe:path('M211 367 L232 356 L242 364 Q252 365 258 359 L263 362 Q263 369 238 380 L217 387Z'),
 farShoe:path('M92 360 L115 366 L122 376 L136 379 L137 385 L115 386 L88 378Z'),
 jacket:path('M154 130 L160 122 L177 129 L193 149 Q198 174 200 200 L201 222 L209 260 Q187 267 172 262 L167 212 L163 155Z'),
 back:path('M181 139 L198 151 L204 265 Q174 266 148 259 L156 215 L161 176 Q162 149 181 139Z'),
 collar:path('M156 126 L160 122 Q179 133 189 144 L194 156 L178 148 L168 144 L149 142Z'),
 farSleeve:path('M182 144 Q162 149 155 177 L146 203 Q151 207 162 207 L176 183 L190 169Z'),
 farFore:path('M135 231 L146 207 L151 188 L168 192 L162 215 L145 237Z'),
 farHand:path('M136 229 L146 235 L140 246 L131 252 L127 247 Z'),
 upper:path('M137 176 Q138 142 158 142 Q178 142 168 181 L166 202 L163 211 L140 213 L136 198Z'),
 lower:path('M137 201 L165 198 L171 250 L149 255 L145 243 L146 240 L142 221Z'),
 hand:path('M151 251 L168 249 L171 261 L167 267 L158 265 L153 262Z'),
 bag:path('M143 277 L157 275 L167 278 L177 277 L180 321 L171 327 L136 323Z')
}}
// The two painted views are registered on a vertical arc through the eyes.
// Reproject visible columns of the cheek and hat around the neck. At grazing
// angles the other portrait supplies details that are hidden in profile.
function headViews(art,makeCanvas){
 const cache=new Map()
 return fraction=>{
  const key=Math.round(fraction*48)
  if(cache.has(key))return cache.get(key)
  const u=key/48,r=21.5,arc=.772
  const head=makeCanvas(144,192),g=head.getContext('2d')
  g.scale(3,3);g.translate(24,28)
  const tip=21-4.1*ramp(u,0,.68)
  g.beginPath();g.moveTo(-19,7)
  g.bezierCurveTo(-21,-10,-15,-21,-4+u*4,-22)
  g.quadraticCurveTo(9,-23,16,-11)
  g.lineTo(19,-4);g.lineTo(20,1);g.lineTo(18+u,3)
  g.lineTo(17+u*2,5);g.lineTo(tip,10)
  g.lineTo(18-u,12);g.lineTo(16.7-u,21)
  g.quadraticCurveTo(16,28,5,26)
  g.lineTo(2,31);g.lineTo(-15,20);g.lineTo(-19,7)
  g.clip()
  for(let col=0;col<132;col++){
   const x=(col+.5)/3-22
   const lon=Math.asin(Math.max(-1,Math.min(1,x/r)))
   const left=lon+u*arc,right=lon-(1-u)*arc
   const sx=r*sin(Math.min(PI/2,left)),tx=r*sin(Math.max(-PI/2,right))
   const blend=ramp(u,.04,.96)
   const wm=(1-blend)*Math.max(0,cos(left)),wh=blend*Math.max(0,cos(right))
   const front=wh/Math.max(.0001,wm+wh)
   const layer=(id,cx,cy,dx)=>{
    const [ox,oy]=origin[id]
    const src=cx+Math.max(-18.1,Math.min(18.9,dx))
    g.drawImage(art[id],ox+src-.48,oy+cy-28,.96,64,col/3-22,-28,1/3,64)
   }
   if(front<1)layer('mon',181,109,sx)
   if(front>0){
    g.globalAlpha=front
    layer('halt',182,93,tx)
    g.globalAlpha=1
   }
  }
  cache.set(key,head)
  return head
 }
}
function drawMan(c,art,m,k,getHead){
 const {hip:Y,x,legs,arms,lean,head}=m
 function fillTexture(id,path){
   const [u,v]=origin[id]
   c.clip(path);c.drawImage(art[id],u+74,v+58,195,337,74,58,195,337)
 }
 // Texture each segment between its two projected joints. The elbow and
 // knee share a joint with both adjacent segments even during a short step.
 function segment(id,path,u,v,uu,vv,ax,ay,bx,by,width){
   c.save();c.translate(ax,ay);c.rotate(-Math.atan2(bx-ax,by-ay))
   c.scale(width,hypot(bx-ax,by-ay)/hypot(uu-u,vv-v))
   c.rotate(Math.atan2(uu-u,vv-v));c.translate(-u,-v)
   fillTexture(id,path);c.restore()
 }
 function paint(id,path,u,v,cx,cy,r=0,s=.574,sx=s){
   c.save();c.translate(cx,cy);c.rotate(r);c.scale(sx,s);c.translate(-u,-v)
   fillTexture(id,path);c.restore()
 }
 function leg(p){
   const n=p.near,ankle=316-p.y-.21*p.z,knee=316-p.ky+.16*p.kz,hip=316-p.hy+.12*p.hz
   const fabric=n?'#222831':'#1c2026'
   line(c,p.hx,hip+3,p.kx,knee,15.4,fabric)
   line(c,p.kx,knee,p.x,ankle-2,13.4,fabric)
   // Heel and toe heights come from the same ankle rotation as the support test.
   if(n)paint('mon',k.nearShoe,226,369,p.x,ankle,p.angle+.44,.54)
   else paint('mon',k.farShoe,107,366,p.x,ankle,p.angle-.23,.56)
   if(n)segment('mon',k.nearLower,196,302,226,368,p.kx,knee,p.x,ankle,.63)
   else segment('passed',k.farLower,159,302,115,360,p.kx,knee,p.x,ankle,.62)
   segment('passed',k.thigh,182,261,154,305,p.hx,hip+6,p.kx,knee+1,.63)
 }
 const far=arms[0],near=arms[1]
 const elbow=a=>316-a.ey+.052*a.ez, wrist=a=>316-a.wy+.052*a.wz
 const shoulder=a=>316-a.sy+.052*a.sz
 // Free hand leads and the elbow bends. Draw it behind the coat.
 leg(legs[0])
 paint('passed',k.farHand,140,231,far.wx,wrist(far),-.41-far.lower,.60)
 segment('passed',k.farFore,151,195,140,232,far.ex,elbow(far),far.wx,wrist(far),.63)
 segment('passed',k.farSleeve,178,151,151,195,far.sx,shoulder(far),far.ex,elbow(far)+1,.58)
 leg(legs[1])
 const y=316-Y,twist=m.shoulder*.16
 paint('passed',k.back,185,240,x-1,y,lean+.017*twist)
 paint('mon',k.jacket,162,240,x+.6*twist,y,lean,.574,.574+.024*m.turn)
 const neckY=316-head.y
 const hx=x+lean*61+twist*.6
 line(c,hx+6,neckY-2,hx+7,neckY+7,12,'#483128')
 const s=.574-.022*m.look
 c.save()
 c.translate(head.x,neckY-11.35)
 c.rotate(head.nod)
 c.drawImage(getHead(m.look),-24*s,-28*s,48*s,64*s)
 c.restore()
 paint('mon',k.collar,162,240,x+.6*twist,y,lean,.574,.574+.024*m.turn)
 // Loaded arm describes a smaller arc. Swing the paper bag around the grip.
 const a=near,hy=wrist(a),ey=elbow(a),sy=shoulder(a)
 line(c,a.sx,sy+3,a.ex,ey,13.2,'#633a29')
 line(c,a.ex,ey,a.wx,hy-3,13.6,'#512e21')
 segment('mon',k.upper,154,153,151,203,a.sx,sy,a.ex,ey,.606)
 segment('mon',k.lower,151,203,161,252,a.ex,ey,a.wx,hy,.626)
 c.save();c.translate(a.wx,hy);c.rotate(m.bag)
 for(const i of [-1,1]){
   line(c,0,1,7*i,13,1.14,'#916743')
   line(c,i,1.5,4*i,13,.83,'#c7a375')
 }
 paint('mon',k.bag,159,277,0,13,0,.58)
 c.restore()
 paint('mon',k.hand,161,252,a.wx,hy-1.6,.15-a.lower,.59)
}
export function guide(c,x,y,marks,dist,approach=92){
 c.save();c.globalAlpha=marks;c.setLineDash([12,10])
 for(const [color,w] of [['#172b2bc4',7],['#ffefc0',3]]){
  line(c,x-dist,y,x+dist,y,w,color);line(c,x,y+approach,x,y-50,w,color)
 }
 c.setLineDash([])
 for(const [color,w] of [['#172b2be6',7],['#ffefc0',3]]){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,34,0,2*PI);c.stroke()
 }
 oval(c,x,y,4,4,'#ffecb7');c.restore()
}
// The front bumper is the anchor in both overhead views.
export function drawWagon(c,wagon,x,y,l,w,braked){
 c.save();c.translate(x,y)
 // Reflected lamps stay on the ground, separate from the body and its cast shadow.
 for(const sign of [-1,1]){
   shadow(c,sign*w*.36,-15,21,55,'#ffdf942e',sign*.06)
   shadow(c,sign*w*.39,l+2,11,26,'#d145303d')
 }
 shadow(c,4,l*.5,w*.81,l*.79,'#10100fd4')
 c.shadowBlur=9;c.shadowColor='#080c11bb';c.shadowOffsetX=4;c.shadowOffsetY=3
 c.drawImage(wagon,-l*512/1386,-l*89/1386,l*1024/1386,l*1536/1386)
 c.shadowColor='transparent'
 for(const sign of [-1,1]){
  const bx=sign*w*.398
  shadow(c,bx,12,11,10,'#ffdb8077')
  if(braked){
   shadow(c,bx,l*.902,11,14,'#ff583880')
   line(c,bx,l*.903,bx+sign*1.2,l*.88,2.1,'#ff8b57')
  }
 }
 c.restore()
}

export function createWalkStage(art,makeCanvas){
 const k=patterns(),getHead=headViews(art,makeCanvas)
 const outside=path('M0 0H960V395L898 394Q735 384 629 392L477 397L399 405L341 400Q244 393 191 406Q183 371 107 392L89 368L61 271L38 208L0 131Z')
 const rails=path('M-100 -100H1100V650H-100Z M188 273L189 275L75 317L74 313Z M764 272L920 314L920 318L763 275Z')
 for(const [x,y,w] of [[185,275,5],[165,282,3],[145,289,3],[121,299,3],[103,306,5],[764,275,4],[773,277,2],[786,280,3],[799,283,3]])rails.rect(x,y,w,334-y)
 const sprite=makeCanvas(300,400),b=sprite.getContext('2d')
 function throughGlass(c,m,marks=0){
  c.save()
  const bg=art.emptyMon
  c.drawImage(bg,0,0,960,540)
  c.save();c.clip(outside)
  const scale=530/(530-m.car),hx=480,hy=192
  // Project wheel travel onto the ground plane. The dashboard and windscreen stay fixed.
  if(Math.abs(m.car)>.01){
    const wall=2040/(2040-m.car)
    c.save();c.beginPath();c.rect(0,0,960,hy+(240-hy)*wall);c.clip()
    c.translate(hx,hy);c.scale(wall,wall);c.drawImage(bg,-hx,-hy,960,540);c.restore()
    const middle=hy+48*wall
    // Separate the vertical garage plane from the horizontal road and foreground fence.
    const bottom=hy+134*scale
    const width=960*(1+(scale-1)*.63)
    c.drawImage(bg,0,239.8*bg.height/540,bg.width,86.6*bg.height/540,(960-width)/2,middle-.4,width,bottom-middle+.8)
    c.drawImage(bg,0,326*bg.height/540,bg.width,108*bg.height/540,(960-width)/2,bottom-.05,width,108*scale)
  }
  c.translate(hx,hy);c.scale(scale,scale);c.translate(-hx,-hy)
  c.save()
  // The left lamppost is closer to the eye than the first steps.
  if(m.x<195){
   c.beginPath();c.rect(-50,-60,1100,660);c.rect(131,36,12,270);c.clip('evenodd')
  }
  if(m.x<248||m.x>696)c.clip(rails,'evenodd')
  const x=m.x
  shadow(c,x+6,317,52,6,'#110f0d88')
  for(const p of m.legs){
    const toe=p.x+18*cos(p.angle)+7*sin(p.angle)
    const heel=p.x-9*cos(p.angle)+7*sin(p.angle)
    const ground=316-.21*p.z
    shadow(c,(heel+toe)*.5+3,ground,21,3.5,'#261d1355')
    if(p.clearance<4){
      c.save();c.globalAlpha=1-p.clearance/4
      shadow(c,lerp(heel,toe,unit(.50+p.angle*1.6)),ground+.6,16-8*Math.abs(p.angle),2.3,'#100d0ae6')
      c.restore()
    }
  }
  b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,300,400)
  b.setTransform(2,0,0,2,150-x*2,-248)
  drawMan(b,art,m,k,getHead)
  // Broken, weak wet-pavement reflection, attached to ground, strongest at contact.
  c.save()
  for(let i=0;i<62;i+=2){
   c.globalAlpha=.23*(1-i/62)*(.72+.28*cos(i*3.4))
   c.drawImage(sprite,0,380-i*2.7,300,6,x-75+sin(i*1.53)*i*.09,316+i,150,2.35)
  }
  c.restore();c.drawImage(sprite,x-75,124,150,200)
  c.restore();c.restore()
  if(marks)guide(c,480,316,marks,179)
  c.restore()
 }
 function above(c,m,marks=0){
  c.save()
  c.translate(480,291);c.scale(1.116,1.116);c.translate(-480,-316)
  c.drawImage(art.court,0,0,960,540)
  const scale=.455,px=480+scale*(m.x-480),py=266
  const y=325-m.car*scale,l=447*scale,w=184*scale
  if(marks)guide(c,480,py,marks,215)
  drawWagon(c,art.wagon,480,y,l,w,m.car===0||m.car>108)
  // Same foot coordinates and weight shift as seen through the windscreen.
  if(marks&&Math.abs(px-480)>42){
   c.save();c.translate(px,py)
   c.globalAlpha=marks
   for(const [color,w] of [['#172b2bc4',5],['#ffefc0',2]]){
    c.strokeStyle=color;c.lineWidth=w
    for(const phase of [-.7,.3]){
     c.beginPath();c.arc(0,0,21,phase*PI,(phase+.4)*PI);c.stroke()
    }
   }
   c.restore()
  }
  c.save();c.translate(px,py);c.scale(scale,scale)
  shadow(c,7,m.sway+2,37,35,'#201715ae',-.24)
  const texture=(x,y,r,colors)=>{
   const g=c.createRadialGradient(x-4,y-5,0,x,y,r)
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
  }
  for(const p of m.legs){
    const ankle=p.x-m.x,z=-p.z,side=p.near?1:-1
    const toe=ankle+16*cos(p.angle)+7*sin(p.angle)
    const heel=ankle-7*cos(p.angle)+7*sin(p.angle)
    shadow(c,(heel+toe)*.5+3,z+1,19,8,p.clearance<1?'#25160eaf':'#25160e60')
    line(c,heel,z,toe,z+side*1.35,11,'#211d1a')
    line(c,ankle,z-2,toe-1,z+side-2,5,'#3e3932')
    line(c,p.kx-m.x,p.kz,ankle,z,13,'#1d2228')
    line(c,p.hx-m.x,p.hz,p.kx-m.x,p.kz,16,'#292d33')
    line(c,p.hx-m.x,p.hz-3,p.kx-m.x,p.kz-3,6,'#36383a')
  }
  const a=m.arms[1],bx=a.wx-m.x-26*sin(m.bag),bz=a.wz+3
  shadow(c,bx+4,bz+3,18,10,'#2c1c18af')
  c.save();c.translate(bx,bz);c.rotate(-.05-.058*m.arm)
  c.fillStyle='#77462a';c.fillRect(-12,-5,24,12)
  c.fillStyle='#ab8053';c.fillRect(-11,-5.5,22,10)
  line(c,-10,-4,9,-4,1.5,'#e1ba86');line(c,-8,-1,8,2,2.1,'#674526')
  c.restore()
  for(const s of [-1,1])line(c,bx+s*7,bz,a.wx-m.x,a.wz,1.35,'#d7b584')
  for(const p of m.arms){
    const wx=p.wx-m.x,ex=p.ex-m.x,sx=p.sx-m.x
    oval(c,wx,p.wz,5.2,4.4,'#a1765b')
    line(c,wx,p.wz,ex,p.ez,11,'#4e3023')
    line(c,wx,p.wz-2,ex,p.ez-2,6,'#825033')
    line(c,ex,p.ez,sx,p.sz,14,'#5b3324')
    line(c,ex-1,p.ez-2,sx,p.sz-2,9,'#895038')
    oval(c,sx,p.sz,9.4,8.5,texture(sx,p.sz,12,['#af6340','#79402b','#422017']))
  }
  c.save();c.translate(m.chest-m.x,m.cz);c.rotate(-Math.atan2(m.shoulder,19))
  oval(c,-1,0,16.5,25,texture(-1,0,27,['#bd7145','#7f452d','#452218']))
  line(c,-11,-14,-13,13,1.7,'#ad7050')
  line(c,-9,-18,-12,-12,1.7,'#d08c58')
  oval(c,-1,0,13,15,'#4a281b');c.restore()
  c.translate(m.head.x-m.x,m.head.z);c.rotate(1.05*m.look-.045*m.arm)
  oval(c,4,0,8.8,9.1,'#97664b');oval(c,12.5,0,2.5,2,'#bd8865')
  oval(c,0,0,11.8,10.5,texture(0,0,13,['#54514c','#363431','#191919']))
  line(c,7,-6,8.5,5,1.25,'#635e53')
  c.restore();c.restore()
 }
 return {throughGlass,above,render(c,take,t,plan=false,marks=0){
  const m=pose(take,t)
  if(plan)above(c,m,marks);else throughGlass(c,m,marks)
 }}
}
