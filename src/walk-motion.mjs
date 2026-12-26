// Approved Walk-Gait-B-01 choreography. World coordinates in cm, time in seconds.
const {sin,cos,hypot,PI}=Math, unit=t=>Math.max(0,Math.min(1,t)),ease=t=>(t=unit(t),t*t*(3-2*t)),lerp=(a,b,t)=>a+(b-a)*t
const seconds={mIntro:1.97,mPass:3.65,mHalt:1.65}
const contacts={mIntro:[3,2,1].map(i=>1.97*(1-i*66/261)),mPass:Array.from({length:7},(_,i)=>(i+1)*66*3.65/470),mHalt:[.55,1.04]}
// Hermite segments: time, value and velocity. All distances are centimetres.
function curve(t,keys){
 if(t<=keys[0][0])return keys[0][1]
 for(let i=1;i<keys.length;i++){
  const [a,v,p=0]=keys[i-1],[b,w,q=0]=keys[i]
  if(t<=b){
   const u=(t-a)/(b-a)
   return lerp(v,w,ease(u))+(b-a)*u*(1-u)*((1-u)*p-u*q)
  }
 }
 return keys[keys.length-1][1]
}
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const heel=-.213
// Ankle above a sole extending 9 cm behind and 18 cm in front.
// Rotate about the heel on landing, about the toe when pushing off.
function shoe(flat,angle,near,clearance=0,swing=0){
 const pivot=angle<0?-9:18
 const x=flat+pivot*(1-cos(angle))-7*sin(angle)
 const y=pivot*sin(angle)+7*cos(angle)+clearance
 const z=(near?-1:1)*(8+1.6*swing)
 return {x,y,z,angle,clearance,flat,near}
}
function support(flat,q,near,roll=.78){
 const angle=heel*(1-ramp(q,0,.097))+roll*ramp(q,.405,.60)
 return shoe(flat,angle,near)
}
function swingFoot(from,to,u,near,short=false){
 const a=unit(u),arc=sin(PI*a)**2
 // The heel rises first. The foot then passes low under the knee and
 // extends in front, with an almost level toe just before contact.
 const angle=short
  ?curve(a,[[0,.54],[.17,.60],[.65,.045,-.82],[.86,-.075],[1,-.058]])
  :curve(a,[[0,.78],[.137,.94],[.465,.40,-2.62],[.68,-.04,-.96],[.955,heel],[1,heel]])
 const height=short
  ?curve(a,[[0,14.57],[.28,16],[.73,10.1,-13],[1,7.51]])
  :curve(a,[[0,17.64],[.205,22.4],[.555,13,-24],[.73,10.9],[.855,11.35],[1,8.74]])
 const a0=shoe(from,short?.54:.78,near),a1=shoe(to,short?-.058:heel,near)
 const p=shoe(lerp(from,to,ease(a)),angle,near,0,arc)
 const key=a<.5?a0:a1
 const progression=short?ease(a):curve(a,[[0,0],[.44,.376,1.58],[.795,.91,.94],[1,1]])
 p.x=lerp(a0.x,a1.x,progression)
 p.clearance=Math.max(.001*arc,height-p.y,0)*ramp(a,0,.09)*(1-ramp(a,.94,1))
 p.y+=p.clearance
 if(a===0||a===1)return key
 return p
}
function foot(d,near,brake,sec){
 if(brake){
  if(near){
   if(sec<.65){
    const roll=.54*ramp(sec,.41,.65)
    return shoe(311,heel*(1-ramp(sec,0,.099))+roll,true)
   }
   if(sec<1.04)return swingFoot(311,343,(sec-.65)/.39,true,true)
   return shoe(343,-.058*(1-ramp(sec,1.04,1.12)),true)
  }
  if(sec<.102)return support(245,.5+.1*sec/.102,false)
  if(sec<.55)return swingFoot(245,369,(sec-.102)/.448,false)
  return shoe(369,heel*(1-ramp(sec,.55,.666)),false)
 }
 const stride=d/132+(near?0:.5),n=Math.floor(stride),q=stride-n
 const station=(near?311:245)+132*n
 return q<.6?support(station,q,near):swingFoot(station,station+132,(q-.60)/.4,near)
}
function pose(take,t){
 t=unit(t)
 const time=t*seconds[take],brake=take==='mHalt',intro=take==='mIntro'
 const d=intro?261*(t-1):brake?curve(time,[[0,0,129],[.255,32,120],[.55,61,73],[.84,74,16.5],[1.16,76]]):470*t
 const phase=brake?PI*curve(time,[[0,0,1.96],[.55,1,1.58],[1.04,1.64]]):d*PI/66
 const rest=brake?ramp(time,.37,1.16):0
 const footfall=cos(phase),drive=1-rest
 const x=278+d-.64*sin(2*phase)*drive*(brake?1-ramp(time,.64,.99):1)
 const legs=[foot(d,false,brake,time),foot(d,true,brake,time)]
 const look=brake?ramp(time,.392,.844):0
 const turn=brake?ramp(time,.549,1.11):0
 const check=brake?curve(time,[[0,0],[.26,0],[.54,-1.7],[.78,1.45],[1.22,0]]):0
 const sway=2.65*sin(phase-.11)*drive-1.6*rest
 // Slight counter-rotation at the pelvis and shoulder girdle.
 const hipYaw=3.35*cos(phase-.085)*drive-2.25*turn
 const tilt=1.1*sin(phase-.16)*drive
 let hip=lerp(92.1-2.04*cos(2*phase-.54),94,rest)
 if(brake)hip-=1.75*Math.exp(-((time-.628)**2)/.005)+.65*Math.exp(-((time-1.09)**2)/.006)
 for(const p of legs){
   const side=p.near?1:-1
   p.hx=x+side*hipYaw;p.hz=side*9.5+sway;p.rise=side*tilt
   const gap=(p.x-p.hx)**2+(-p.z-p.hz)**2
   hip=Math.min(hip,p.y+Math.sqrt(88.72**2-gap)-p.rise)
 }
 // Solve two equal segments in the plane from hip to ankle. A slight
 // outward knee track provides clearance as the feet pass one another.
 for(const p of legs){
   const dx=p.x-p.hx,dy=hip+p.rise-p.y,dz=-p.z-p.hz
   const len=hypot(dx,dy),off=Math.sqrt(Math.max(0,44.5**2-(len*len+dz*dz)/4))
   Object.assign(p,{hy:hip+p.rise,kx:p.hx+dx*.5+dy/len*off,ky:p.y+dy*.5+dx/len*off,kz:(p.hz-p.z)/2})
 }
 const car=brake?140*ease(time/1.13):intro&&t<1?-9*(1-t)**2:0
 const arm=-cos(phase-.18)*drive
 const lean=.027+.018*sin(2*phase-.5)*drive+.011*check-.057*turn
 const chest=x+2.55+lean*45,cz=.78*sway+1.5*turn
 const shoulder=4.25*arm-7.9*turn
 const arms=[-1,1].map(s=>{
   const laden=s===1
   const sx=chest+s*shoulder,sy=hip+47.8-s*(.8+.65*sin(phase)*drive),sz=cz+19*s
   const wave=-s*cos(phase-.10)
   const bend=(laden?.17:.32)+(.064*wave+.045*sin(phase-.23))*drive
   const upper=(laden?.155:.31)*wave*drive-(laden?.098:.144)+.014*check+.03*turn
   const lower=upper+bend+.045*sin(phase-.64)*drive
   const ex=sx+31.5*sin(upper),ey=sy-31.5*cos(upper),ez=sz+s*4
   const wx=ex+29*sin(lower),wy=ey-29*cos(lower),wz=ez+s*2.7
   return {sx,sy,sz,ex,ey,ez,wx,wy,wz,upper,lower}
 })
 const bag=.151*cos(phase-.84)*drive+(brake?curve(time,[[0,0],[.39,0],[.685,-.14],[.994,.067],[1.316,-.026],[1.63,0]]):0)
 const nod=.024*sin(2*phase-.98)*drive-.021*look+.022*check
 const head={x:chest+8.9+lean*15-3.1*look,y:hip+64+.65*cos(2*phase-.54)*drive,z:.55*sway+4.4*look,nod}
 return {x,hip,legs,arm,arms,bag,car,look,rest,phase,time,sway,lean,chest,cz,turn,shoulder,head}
}

export {pose,seconds,contacts,unit,lerp,ramp}
