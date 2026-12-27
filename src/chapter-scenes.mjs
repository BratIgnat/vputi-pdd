import {variants,takes,takeAt} from './scene-notes.mjs?v=80';
import {crossingStage,streetWeather,duration as metroDuration,positions,road} from './metro-stage.mjs?v=blind1';
import {streetArt,blindSpot,blindFrame,parkedVan,cafeFrame} from './street-art.mjs?v=traffic1';
import {ruleCard} from "./rules.mjs?v=80rc2";
import {loadAudioBytes} from "./audio-files.mjs?v=walk1";
import {createWalkStage,walkArt,drawWagon,guide} from './walk-stage.mjs';
import {bikeMotion} from './bike-motion.mjs';
import {seconds as walkSeconds} from './walk-motion.mjs';
// Shared by the scene shadow root and the chapter's regular feedback panels.
export function answerStatus(correct,label=correct?'Верно':'Неверно'){
 const status=document.createElement('strong')
 status.className='answer-status'
 status.dataset.result=correct?'right':'wrong'
 const path=correct?'M5 12l5 5L19 7':'M6 6l12 12M18 6L6 18'
 status.innerHTML='<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
 status.append(label)
 return status
}
export function renderScene(dialog,options){
 const controller=new AbortController();
 const listen=fn=>document.addEventListener('visibilitychange',fn,{signal:controller.signal});
 const host=document.createElement("div");
 dialog.append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML="<style>.paper{color-scheme:light;--bg:#f6f2e9;--ink:#21332d;--muted:#526256;--line:#cfcbbd;--hot:#9b401d;--p:#2d5a48;--on:#fffdf6;--panel:#ece6da;--ser:Lora,Georgia,serif}\n*{box-sizing:border-box}\n.paper{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif;transition:background .38s,color .38s;-webkit-text-size-adjust:100%}\n.paper.dark{color-scheme:dark;--bg:#17231f;--ink:#f7efdb;--muted:#c0c6b7;--line:#4b5e52;--hot:#ffc494;--p:#cce2c4;--on:#1b3529;--panel:#22362c}\n#book{max-width:670px;padding:calc(6px + env(safe-area-inset-top)) 21px calc(38px + env(safe-area-inset-bottom));margin:auto}\nheader,.row{display:flex;align-items:center;justify-content:space-between;gap:6px}\nheader{border-bottom:1px solid var(--line);margin:0 0 16px}\n.logo{font:700 22px/1.2 var(--ser);letter-spacing:-.8px;padding:0}\nbutton,summary{cursor:pointer;min-height:44px;background:transparent;border:0;color:inherit;font:inherit;touch-action:manipulation}\nbutton:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid var(--hot);outline-offset:3px}\n#head:focus{outline:none}\nheader button{font-size:14px;padding:6px 3px}\n#sound{display:flex;align-items:center;gap:6px}\n#sound svg{width:20px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}\n#sound[aria-pressed=true]{color:var(--hot)}\n#sound[aria-pressed=true] .no,#sound[aria-pressed=false] .yes{display:none}\n#head,.tag,.small{font-size:12px;line-height:1.4;letter-spacing:.115em;text-transform:uppercase;font-weight:650;color:var(--hot)}\n#head{margin:19px 0 9px}\nh1,h2{font:700 clamp(26px,6.6vw,36px)/1.2 var(--ser);letter-spacing:-.04em;margin:0 0 17px;text-wrap:balance}\nh1{font-size:clamp(34px,9vw,54px);}\n#media{position:relative;overflow:hidden;border-radius:6px;isolation:isolate;line-height:0}\n#media:empty{display:none}\n#media>img,canvas{width:100%;height:auto;object-fit:contain;display:block}\n#media .dissolve{position:absolute;inset:0;pointer-events:none;animation:blend .55s forwards}\n@keyframes blend{to{opacity:0}}\n#media.tap{cursor:crosshair;touch-action:manipulation}\n#copy{font:400 clamp(18px,4.7vw,21px)/1.59 var(--ser);margin:18px 0;text-wrap:pretty}\n#copy p{margin:0 0 .45em}\n#copy p:last-child{margin:0}\n#copy .tag{font-family:system-ui,sans-serif;margin:1.4em 0 9px;}\n#copy .help,.help{font:400 15px/1.54 system-ui,sans-serif;color:var(--muted);margin:11px 0}\n#copy .fact{font:400 17px/1.5 system-ui,sans-serif;margin:13px 0;border-left:2px solid var(--hot);padding-left:13px}\n#actions{display:grid;gap:9px}\n.btn,summary{border:1px solid var(--line);border-radius:8px;font-size:16px;line-height:1.38;padding:13px 15px;font-weight:530;min-height:49px;text-align:left;background:var(--panel)}\n.btn.main{display:flex;align-items:center;justify-content:space-between;gap:10px;color:var(--on);background:var(--p);border-color:transparent}\n.btn.main:after{content:\"→\";font:22px/1 Georgia,serif}\n.btn.bare{background:transparent;text-align:center;border-color:transparent;color:var(--muted);font-size:15px}\n.btn:active,.entry:active{opacity:.68}\n.entry{display:flex;align-items:center;border-bottom:1px solid var(--line);text-align:left;padding:10px 0;gap:18px}\n.entry b{font:700 20px/1.25 var(--ser);letter-spacing:-.035em}\n.entry i{color:var(--hot);font:400 18px var(--ser)}\n.entry span{font-size:13px;color:var(--muted)}\n.entry:after{content:'›';font:24px/1 Georgia,serif;margin-left:auto}\ndetails button{display:block;width:100%;text-align:left;padding:10px 16px;border-bottom:1px solid var(--line)}\nsummary{background:none;color:var(--muted)}\n#foot{border-top:1px solid var(--line);margin-top:24px;padding-top:9px;display:flex;justify-content:space-between;align-items:center;gap:10px}\n#foot button{color:var(--muted);font-size:14px;padding:0 3px}\n#foot span{font-variant-numeric:tabular-nums;color:var(--muted);font-size:13px}\na{color:inherit}\n#copy .msg{padding:10px 14px;max-width:89%;width:fit-content;border-radius:14px 14px 14px 2px;background:var(--panel);margin:10px 0 10px 0;font:17px/1.4 system-ui,sans-serif}\n#copy .msg.mine{margin-left:auto;border-radius:14px 14px 2px 14px;background:var(--p);color:var(--on)}\n.msg small{display:block;font:12px/1.35 system-ui,sans-serif;margin-bottom:3px;opacity:.85}\n#copy .end{font:700 40px/1.1 var(--ser);padding:30px 0 18px}\n#actions .mont{width:100%;height:2px;background:var(--line);margin:20px 0;overflow:hidden}\n.mont div{height:2px;width:100%;background:var(--hot);transform-origin:left}\n#notice{font:14px system-ui;color:var(--hot)}\n@media(max-width:450px){#book{padding-inline:17px}#media{margin-inline:-17px;border-radius:0}header{margin-bottom:13px}#head{margin-top:15px}h2{margin-bottom:14px}}\n@media(max-width:359px){.logo{font-size:19px}header button{font-size:13px}#head{font-size:11px}#copy{font-size:17px}}\n@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}\n\n#book{max-width:740px}\n#head{letter-spacing:.085em}\n#media>img{aspect-ratio:16/9;object-fit:contain}\n#media.tap{cursor:crosshair}\n#copy{max-width:59ch}\n#actions,.row{min-width:0}\n.btn{border-color:var(--line)}\n.btn.bare,#foot .btn{border:none;background:none;min-height:44px}\n#foot .btn{padding:0 6px}\n#type[aria-pressed=true],#motion[aria-pressed=true]{color:var(--hot)}\n#type{font-family:var(--ser);font-weight:700;font-size:17px}\n#settings{border-top:1px solid var(--line);margin-top:17px;display:flex;justify-content:space-between;align-items:center;color:var(--muted);gap:10px;font:14px system-ui}\n#settings span{font-size:13px}\n#settings button{padding:2px 0}\n#foot{border:0}\n.controlstrip{display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap}\n.controlstrip button.btn{flex:1;background:none;color:var(--ink);font:500 15px system-ui;text-align:center;padding:9px 5px}\n.row{gap:11px}\n.larger #copy{font-size:clamp(23px,5vw,26px)}\n.larger .btn,.larger #copy .fact,.larger .msg{font-size:19px}\n#actions .mont{margin:8px 0}\n@media(max-width:365px){.row{gap:6px}header{gap:3px}#settings span{font-size:12px}#type{font-size:15px}.controlstrip button.btn{font-size:14px}}\n@media(min-width:740px) and (max-height:850px){#book{max-width:658px}#head{margin:12px 0 6px}#copy{font-size:18px;margin-block:12px}h2{font-size:28px;margin-bottom:12px}}\n .paper{min-height:100dvh}.logo{font-size:17px}.paper #book{padding-inline:clamp(14px,4vw,25px)}</style><div class=\"paper\"><main id=\"book\"><header><button class=\"logo\" id=\"dismiss\">‹ Назад</button>\n<div class=\"row\"><button id=\"type\" aria-pressed=\"false\" aria-label=\"Увеличить шрифт\">Аа</button>\n<button id=\"sound\" aria-pressed=\"false\" aria-label=\"Звук дорожных сцен\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 9h4l5-4v14l-5-4H3z\"/><path class=\"no\" d=\"M16 9l6 6m0-6-6 6\"/><path class=\"yes\" d=\"M16 9q3 3 0 6m3-9q6 6 0 12\"/></svg><span id=\"snd\">Звук</span></button></div></header>\n<div id=\"notice\" role=\"status\"></div><div id=\"head\" tabindex=\"-1\"></div><div id=\"title\"></div>\n<div id=\"media\"></div><section id=\"copy\" aria-live=\"polite\"></section><div id=\"actions\"></div><div id=\"foot\"></div><div id=\"settings\"><span>В пути · Первая глава</span><button id=\"motion\" aria-pressed=\"false\">С движением</button></div></main>\n\n</div>";
 const styles=document.createElement('style');
styles.textContent=`
 .rule-card{margin:14px 0 0;font:16px/1.5 system-ui,sans-serif}
 .rule-card summary{color:var(--ink);font-weight:600}
 .rule-card section{padding:14px 0;border-bottom:1px solid var(--line)}
 #copy .rule-card p{margin:6px 0}
 .rule-card blockquote{margin:10px 0;border-left:2px solid var(--hot);padding-left:12px;color:var(--muted)}
 .rule-card a{display:inline-flex;align-items:center;min-height:44px;color:var(--hot)}
 .larger .rule-card,.larger .rule-card summary{font-size:19px}
 .paper #book{padding-top:calc(6px + var(--vp-safe-top, 0px));padding-bottom:calc(24px + var(--vp-safe-bottom, 0px))}
 .paper #media{margin-inline:0}
 .answer-status{display:inline-flex;align-items:center;gap:8px;padding:5px 10px;border-radius:6px;color:var(--vp-success);background:var(--vp-success-bg);font:700 16px/1.35 system-ui}
 .answer-status[data-result=wrong]{color:var(--vp-error);background:var(--vp-error-bg)}
 .answer-status svg{display:block;flex:none;width:1.2em;height:1.2em}
 #title>.answer-status{margin:0 0 12px}
 #title h2:has(.answer-status){line-height:1;font-size:inherit;margin-bottom:12px}
 .photo-number{display:grid;place-items:center;flex:none;font:700 15px/1 system-ui;font-variant-numeric:tabular-nums;width:26px;height:26px;border-radius:50%;background:#21332d;color:#fff8df;border:2px solid #fff4d6}
 #media .photo-number{position:absolute;transform:translate(-50%,-50%);width:clamp(29px,9vw,48px);height:clamp(29px,9vw,48px);font-size:clamp(15px,4vw,23px);box-shadow:0 1px 5px #0009;pointer-events:none}
 .photo-number.correct{background:#236448;border-color:#defbe4}
 .photo-number.selected:not(.correct){background:#943522;border-color:#fff1e0}
 #media .photo-number.selected{outline:2px solid white;outline-offset:3px;box-shadow:0 0 0 5px #142720}
 #copy .photo-key{display:grid;gap:7px;list-style:none;padding:0;margin:0 0 15px;font:500 15px/1.4 system-ui}
 .photo-key li{display:flex;gap:7px;align-items:center;flex-wrap:wrap}
 .photo-key li>span:nth-child(2){flex:1;min-width:9em}
 .photo-key b{font-size:.92em;color:var(--vp-success)}
 .photo-key .selected:not(.correct)~b{color:var(--vp-error)}
 .larger .answer-status,.larger #copy .photo-key{font-size:18px}
 @media(max-width:450px){.paper #media{margin-inline:calc(-1 * clamp(14px,4vw,25px))}}
.metro-time{display:grid;grid-template-columns:1fr auto;align-items:center;margin-top:14px;column-gap:12px;color:var(--ink);font:500 16px/1.35 system-ui}
 .metro-time span{font-variant-numeric:tabular-nums;color:var(--hot)}
 #metro-seek{grid-column:1/-1;width:100%;margin:0;min-height:44px;accent-color:var(--p);cursor:ew-resize}
 .larger .metro-time{font-size:19px}
 .scene button:focus-visible,.scene input:focus-visible,.scene summary:focus-visible,.scene a:focus-visible{outline:2px solid var(--hot);outline-offset:2px}
 .scene #head:focus-visible{text-decoration:underline;text-underline-offset:4px}
 .scene #head{line-height:1.55}
 .scene #dismiss,.scene #sound,.scene #type,.scene #motion{min-height:44px}
 .scene #type{min-width:44px}
 .scene .controlstrip button.btn{min-height:44px}
 .scene #media .dissolve{animation-duration:.32s}
 #scene-time{grid-column:1/-1;width:100%;margin:0;min-height:44px;accent-color:var(--p);cursor:ew-resize}
 .take-buttons{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
 .take-buttons .btn{flex:1 1 auto;padding:10px 8px;min-height:44px;text-align:center;font-size:15px}
 .take-buttons .btn[aria-pressed=true]{color:var(--on);background:var(--p);border-color:transparent}
 #copy .take-caption{font:400 17px/1.45 system-ui;min-height:3em}
 .larger #copy .take-caption{font-size:20px}
 .take-status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
 .open-listing{position:absolute;inset:0;padding:0;cursor:zoom-in}
 .open-listing:focus-visible{outline:3px solid white;outline-offset:-4px;box-shadow:inset 0 0 0 6px #18372e}
 .open-listing span{position:absolute;left:10px;bottom:10px;display:flex;align-items:center;gap:8px;
   padding:7px 12px;border:1px solid #fff7;border-radius:20px;color:white;background:#101a18e6;font:600 14px/1.35 system-ui}
 .open-listing span:before{content:'';width:10px;height:10px;border:2px solid currentColor;border-radius:50%}
 .open-listing span:after{content:'';position:absolute;left:23px;top:21px;width:6px;height:2px;background:currentColor;transform:rotate(45deg)}
 .listing{width:min(440px,92vw);max-height:88dvh;overflow:auto;overscroll-behavior:contain;border:0;
   padding:0;border-radius:14px;color:var(--ink);background:var(--bg);font:16px/1.4 system-ui}
 .listing::backdrop{background:#080f0ed4}
 .listing header{margin:0;padding:6px 16px;gap:8px}
 .listing header button{font-weight:600;color:var(--p);font-size:1em}
 .listing img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;background:var(--panel)}
 .listing .no-photo{margin:0;padding:24px 18px;background:var(--panel)}
 .listing h2{margin:18px 18px 6px;font-size:1.55em}
 .listing .price{margin:0 18px 22px;font-size:1.9em;font-weight:700;line-height:1.2}
 .larger .listing{font-size:19px}
 #foot{flex-wrap:wrap}
 #foot .btn{font-size:14px}
`;
root.append(styles);
const paperEl=root.querySelector('.paper');
 dialog.addEventListener('close',()=>{
   controller.abort();cancelAnimationFrame(frame);++paintSerial;++stamp;silence(0);
   if(ctx)ctx.close().catch(()=>{});
 },{once:true});

paperEl.classList.add('scene');
const photos={...walkArt,street:'./assets/scenes/courtyard-street.webp',passenger:'./assets/scenes/traffic/wife.webp',metroCurb:'./assets/scenes/metro-curb.webp',metroWheel:'./assets/scenes/metro-wheel.webp',courtyard:'./assets/scenes/yard.webp',listing:'./assets/scenes/photo.webp',"inside-the-focus": "./assets/chapter-01/inside-the-focus.webp", "kitchen-conversation": "./assets/chapter-01/kitchen-conversation.webp", "school-photo": "./assets/chapter-01/school-photo.webp", "driving-school-hallway": "./assets/chapter-01/driving-school-hallway.webp", "return": "./assets/autumn/return.webp", "passedBike": "./assets/autumn/passedBike.webp", "haltBike": "./assets/autumn/haltBike.webp", "emptySat": "./assets/autumn/emptySat.webp", "sat": "./assets/autumn/sat.webp"};
const streetLayers={blind:['van','drive','sedan','child','paving'],cafe:['sedan','nose','amber','drive','courier','paving']};
for(const name of new Set(['phone','latch',...Object.values(streetLayers).flat()]))photos[name]='./assets/scenes/traffic/'+name+'.webp';
const $=id=>root.getElementById(id);
let c,seed=12,cache={};
const random=()=>((seed=seed*16807%2147483647)/2147483647), mix=(a,b,t)=>a+(b-a)*t, unit=t=>Math.max(0,Math.min(t,1)), ease=t=>(t=unit(t),t*t*(3-2*t)), tau=Math.PI*2;
function linear(y,z,...colors){let g=c.createLinearGradient(0,y,0,z);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function box(x,y,w,h,fill,r=0){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()}
function ov(x,y,a,b,f,s=0){c.beginPath();c.ellipse(x,y,a,b,s,0,tau);c.fillStyle=f;c.fill()}
function line(f,w,...xy){c.beginPath();for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);c.lineWidth=w;c.lineJoin=c.lineCap='round';c.strokeStyle=f;c.stroke()}
function poly(f,...xy){c.beginPath();for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);c.closePath();c.fillStyle=f;c.fill()}
function shape(d,color,w=0){let a=new Path2D(d);if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke(a)}else{c.fillStyle=color;c.fill(a)}}
function at(x,y,s,fn,v=s){c.save();c.translate(x,y);c.scale(s,v);fn();c.restore()}
const dark='#243435',iron='#3a4948',paper='#f7eed4',black='#172121',sepia='#8d462b',sand='#d6ac6f';
function text2(t,x,y,size,color=paper,font='Arial',bold=400){c.fillStyle=color;c.font=(bold===700?'bold ':'')+size+'px '+(font==='serif'?'Georgia, Liberation Serif, serif':'Arial, Liberation Sans, sans-serif');c.textAlign='center';c.fillText(t,x,y)}
function cached(id,draw){
 if(!cache[id]){let cs=document.createElement("canvas");cs.width=1440;cs.height=810;let old=c;c=cs.getContext("2d");c.scale(1.5,1.5);seed=536;draw();cache[id]=cs;c=old} c.drawImage(cache[id],0,0,960,540);
}
function grit(n){for(let i=0;i<n;i++)box(random()*960,random()*540,random()*2+.4,1,random()>.5?'#fffbd71c':'#100c0314')}
function tree(x,y,s,near=false){at(x,y,s,()=>{
 let f=near?'#4b4033':'#534d41';
 poly(f,-9,0,-4,-112,-19,-199,2,-133,19,-245,5,-122,9,0);
 for(let i=0;i<15;i++){let ax=random()*180-90,ay=-140-random()*135;line(f,random()*4+1,0,-68-i*5,ax*.55,-120-i*4,ax,ay);for(let j=0;j<20;j++){
 let m=['#916331','#b9843c','#d6a245','#d9b560','#eda944','#c77036','#8b6036'][Math.floor(random()*7)];
 ov(ax+random()*77-38,ay+random()*55-22,random()*9+2,random()*6+1,m+(near?'de':'ac'),random()*3)
 }}
 line('#e5b46d73',2,-4,-3,-1,-57,-4,-114);
})}
function house(x,y,w,h,tone,sz=42){
 box(x,y,w,h,tone);box(x-3,y-5,w+6,7,'#6d6c5e');
 for(let i=x+9;i+19<x+w;i+=sz){line('#4c4a3e26',1,i-5,y,i-5,y+h);
 for(let j=y+10;j+21<y+h;j+=sz*.88){
 let l=random()>.79;box(i,j,sz*.54,sz*.49,'#c8beaa');box(i+1,j+1,sz*.49,sz*.43,l?'#f2cd84':random()>.5?'#627373':'#4a5b5b');box(i+2,j+2,sz*.46,3,'#222b2e44');box(i+sz*.18,j,2,sz*.47,'#d7c6a9');box(i-1,j+sz*.47,sz*.57,2,'#696756');
 if(random()>.87){box(i-1,j+sz*.3,sz*.59,sz*.28,'#857f71');box(i-2,j+sz*.28,sz*.62,2,'#e1cfb1')}
 }}
}
function yard(sat){
 box(0,0,960,300,linear(0,224,sat?'#a7c7cf':'#818f91','#eddec2'));
 house(226,51,290,185,'#a4a9a0',30);house(500,24,280,212,'#bbb09b',30);
 house(0,-32,241,266,'#be9c7d');house(693,-10,268,237,'#b3a68e');
 poly('#ffe3af44',0,0,357,0,12,227,0,227);
 box(0,211,960,33,'#6a6856');box(0,240,960,25,'#aaa089');
 for(let i=0;i<16;i++)tree(i*76+2,234,.5+random()*.36);
 for(let i=0;i<5;i++){let x=i*102+256;box(x,176,103,63,i===2?'#994b37':'#5b6966');box(x-2,172,105,6,'#424e4b');box(x+6,183,91,56,'#12211d2e');line('#282b2677',2,x+51,183,x+51,239);box(x+58,204,8,2,'#ceb68e')}
 box(0,0,960,250,sat?'#f3d9b72a':'#dbc6a72c');
 box(0,251,960,289,linear(251,540,'#646662','#7f8075','#555d58'));box(0,250,960,6,'#d6c4a3');
 for(let i=0;i<960;i+=148)box(i,276,88,2,'#cabb98');
 box(0,320,960,64,linear(320,384,'#afa28f','#c6b8a0'));box(0,319,960,5,'#dbcaac');
 for(let x=-70;x<=1000;x+=65)line('#827b6e80',1,x,323,x+(x-480)*.35,384);
 line('#7e725e7a',1,0,346,960,346);line('#ebd8b558',2,0,348,960,348);
 for(let x of [0,960])at(x,0,x? -1:1,()=>{
 poly('#717453',0,384,294,384,107,540,0,540);poly('#ceb796',0,381,304,381,120,540,105,540,286,391,0,391);
 for(let i=0;i<4;i++){let px=64*i+52;line('#364747',6,px,391,px,339);box(px-4,350,8,6,'#d6ad65')}
 line('#485756',5,0,341,245,341);line('#d4be91',1,0,339,245,339);
 },1);
 for(let i=0;i<1800;i++){let x=random()*960,y=258+random()*282;box(x,y,random()*9+1,1,'#291c101c')}
 for(let i=0;i<330;i++){let x=random()*960,y=320+random()*220;if(x>285&&x<650&&random()>.12)continue;ov(x,y,1+random()*6,1+random()*2,['#d5a255','#a26538','#daa945','#8f6233'][i%4],random()*2-1)}
 tree(134,401,1.73,true);tree(902,433,1.88,true);
 for(let x of [199,774]){line('#3e4842',7,x,381,x,107,x+26,82,x+45,82);line('#dfbb7a',2,x-3,379,x-3,165);box(x+24,80,40,9,dark,5);box(x+28,87,32,5,'#ffe7a4',3);box(x-5,249,10,26,'#d6a74d');box(x-5,260,10,4,iron)}
 poly('#44392224',0,388,250,387,598,540,408,540);poly('#ffe7aa25',160,540,350,384,492,384,402,540);
 if(!sat){box(0,0,960,540,linear(0,540,'#1b303a5e','#172d3638','#16263156'));for(let x of [242,818]){let g=c.createRadialGradient(x,93,0,x,93,60);g.addColorStop(0,'#ffde97a8');g.addColorStop(1,'#ffdf9c00');ov(x,93,60,60,g)}}grit(17000);
}
function wheel(x,y,r,turn=0,bike=false){
 ov(x,y,r,r,black);ov(x,y,r*.88,r*.88,bike?'#b9b19d':'#374140');
 if(!bike)ov(x,y,r*.61,r*.61,'#b3b0a1');
 for(let i=0;i<10;i++){let a=tau*i/10+turn,q=r*(bike?.83:.51);line(bike?'#59605c':'#606963',bike?1:3,x,y,x+q*Math.sin(a),y-q*Math.cos(a))}
 ov(x,y,r*.22,r*.22,bike?dark:'#dbd5c3')
}
function wagon(x,y,s,turn=0,brake=true){
 at(x,y,s,()=>{
 const a=turn*Math.PI/2,dx=227*Math.sin(a),z=78*Math.cos(a),rx=-dx/2,ux=dx/2;
 ov(0,-4,dx/2+z+9,13,'#232a2877');
 for(let side of [-1,1]){box(rx+side*z-11,-32,22,32,black,6)}
 if(turn>0){
 poly('#a5ada6',rx+z,-26,rx+z-6,-116,ux*.38+z,-117,ux+z*.8,-66,ux+z+21,-52,ux+z+26,-22);
 poly('#30474c',rx+z+2,-108,ux*.4+z,-108,ux+z*.81,-68,rx+z,-67);line('#d7d4be',4,z+rx*.15,-111,z+rx*.15,-68);line('#d7d4be',4,z+rx*.7,-111,z+rx*.7,-68);
 line('#677574',6,rx+z,-33,ux+z+18,-33);
 for(let wx of [rx+z+.13*dx,ux+z-.10*dx])at(wx,-25,Math.sin(a),()=>wheel(0,0,25,x*.02),1);
 box(ux+z+5,-53,16,9,'#fce5a1',3)
 }
 if(turn<.995)at(rx,0,Math.cos(a),()=>{
 box(-79,-117,158,105,linear(-120,-12,'#dad6c8','#a6afaa','#d9d3be','#7d8988'),14);
 box(-62,-124,124,10,'#4e5853',5);box(-71,-119,142,8,'#e3decc',4);
 shape('M-61 -65 L-54 -108 H54 L61 -65Z',linear(-109,-65,'#536968','#243536'));
 poly('#e3d8ba44',-54,-107,19,-107,-29,-67,-61,-67);
 line('#192c2c',3,-40,-76,5,-70,13,-64);box(-20,-112,40,4,brake?'#fe603d':'#963932',2);
 for(let side of [-1,1]){let xx=side*69;box(xx-6,-110,13,63,'#7c3023',5);box(xx-5,-99,11,29,brake?'#ff5734':'#af412e',4);box(xx-4,-67,9,9,'#f6d2a3',2)}
 ov(0,-57,10,5,'#234055');box(-25,-47,50,14,paper,2);box(-80,-28,160,11,'#515e5c',4);line('#fff2d875',2,-59,-49,-59,-30,59,-30,59,-49)
 },1)
 },s)
}
function ring(x,y,r){
 c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=8;c.strokeStyle='#17362e';c.stroke();c.lineWidth=4;c.strokeStyle='#ffe898';c.stroke();ov(x,y,6,6,'#ffe6a3')
}

// Overhead blocking. Geometry independent of the narrative paintings.
function light(x,y,r,colour){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colour);g.addColorStop(1,colour.slice(0,7)+'00');ov(x,y,r,r,g)}
function drawStreet(sat){
 seed=429;box(0,0,960,540,'#474e4b');box(0,221,960,319,'#494c40');
 const asphalt=linear(40,510,sat?'#6a6c68':'#535859',sat?'#575e5c':'#414b4d','#394648');
 box(0,33,960,198,asphalt);box(338,218,285,325,asphalt);
 for(let i=0;i<5;i++){let x=i*196-10;box(x,0,195,36,'#98836b');box(x+7,0,177,30,'#464341');box(x+9,21,173,10,i===2?'#a1462b':'#627579');box(x+9,30,173,3,'#211d1a');box(x+94,22,3,7,'#4e3e32')}
 box(0,36,960,17,'#918370');box(0,50,960,3,'#c7b497');
 for(let i=0;i<4;i++){let y=73+i*42;box(0,y,960,12,'#25353a20')}
 box(0,227,960,82,linear(227,309,'#84786b',sat?'#d1b998':'#afa390','#928774'));
 for(let j=0;j<4;j++){let y=227+j*20;line('#39403966',1,0,y,960,y);for(let x=j%2*20;x<960;x+=42){line('#4a423969',1,x,y,x,y+19);if(random()>.6)box(x+1,y+1,41,18,'#ffecbe14')}}
 line('#f8ebca',2,0,228,960,228);
 for(let x of [0,623]){
 box(x,307,338,10,'#c2af91');box(x===0?331:623,307,9,233,'#b5a385');
 box(x+18,327,302,4,'#1b2d26');box(x===0?316:640,328,4,212,'#1b2d26');
 for(let j=0;j<5;j++){box(x+18+j*73,325,8,7,'#837555',2);box(x===0?314:638,325+j*74,8,7,'#837555',2)}
 }
 for(let i=0;i<800;i++){
 let x=random()*960,y=random()*540;if(x>279&&x<640&&random()<.86)continue;
 ov(x,y,random()*4+1,random()*1.7+.8,['#d99d45','#b38959','#f6c372','#c17a3b'][i%4]+'88',random()*3)}
 for(let x of [51,206,742,897]){
 let y=418+random()*80;
 ov(x+23,y+17,112,100,'#17231949');
 for(let j=0;j<8;j++){
 let a=j/8*tau,dx=x+53*Math.sin(a),dy=y+64*Math.cos(a);
 line('#59482e',4,x,y,dx,dy);
 let hu=['#74603d','#845c31','#9f7a43','#b87d2c','#bb8741','#c7893b','#b49663','#a16e36'][j];
 for(let k=0;k<45;k++){let ax=dx+random()*80-40,ay=dy+random()*80-40;ov(ax,ay,10,7,hu+'db',random()*tau);ov(ax-4,ay-4,6,3,'#fcbd5266',random()*3)}
 }}
 if(sat)saturdayDetails();
 ov(265,348,9,9,'#292d29');line('#282b26',5,265,348,265,326);ov(265,317,8,15,'#edc473');light(265,317,68,'#ffcb6852');
 grit(32000)
}
function saturdayDetails(){
 poly('#ffdea41c',-1,143,125,0,421,0,8,509);poly('#ffdea41c',63,540,470,0,678,0,261,540);
 box(669,355,253,120,'#22241f55',16);box(663,345,248,112,'#c0ab87',15);box(677,350,181,99,'#d7c8ad',8);
 for(let y=362;y<445;y+=14)line('#a6977b',3,686,y,836,y);
 box(861,352,29,95,'#3f514f',7);box(664,353,7,16,'#a04c2b');box(664,435,7,16,'#a04c2b')
}
function saturdayCourt(){
 const court=paintings.court;
 // Register the existing curb and fence edges to Saturday's sidewalk
 // and driveway. Do not move the actors or the crossing to fit the art.
 const columns=[[0,574,0,338],[574,523,338,285],[1097,575,623,337]];
 const rows=[[0,383,0,227],[383,155,227,82],[538,403,309,231]];
 for(const [sx,sw,x,w] of columns)for(const [sy,sh,y,h] of rows){
  c.drawImage(court,sx,sy,sw,sh,x,y,w,h)
 }
 // No separate Saturday overhead plate. Use the same wet paving inside
 // the right fence, where Monday has shrubs instead of the parked van.
 c.drawImage(court,578,552,514,380,645,327,315,213);
 saturdayDetails()
}
function roadCar(x,y,a,tone,brakes=false,signal=false){
 c.save();c.translate(x,y);c.rotate(a);
 let col=[['#bcbfb9','#eef0e5','#939a97'],['#b04b2b','#df8652','#8a371e'],['#354f5a','#7894a4','#263941']][tone];
 box(-36,-79,84,171,'#151c1c81',24);box(-39,-82,78,164,'#1e2d2e',17);
 box(-38,-81,76,161,linear(-81,80,...col),14);
 const glass=linear(-56,60,'#566364','#19272b','#354548');
 box(-35,-54,70,118,glass,11);
 poly('#b2c8c20e',-30,-47,30,-47,22,-24,-27,-24);
 poly('#c4cebe53',-30,-49,21,-49,-8,-24,-29,-24);
 line(col[2],4,-30,-24,-37,-59);line(col[2],4,30,-24,37,-59);
 box(-28,-20,56,66,linear(-20,46,col[1],col[0],col[2]),7);
 for(let s of [-1,1]){
 let k=27*s;
 box(s*38-5,-35,10,10,col[0],4);line(col[2],2,k,-69,k*.78,-56);
 line('#1f292a',2,k*.82,-16,k*.82,42);line('#fffbe05e',1,k*.76,-16,k*.76,42);
 line('#1d2c2d',3,s*35,2,s*28,2);
 box(k-8,-79,16,6,'#ffe9ba',3);box(k-7,73,14,7,brakes?'#ff6439':'#7f3020',3);
 if(brakes){light(k,78,21,'#fd3816ba');box(k-6,75,12,2,'#ffcab1',1)}
 }
 if(signal){box(25,-79,10,6,'#ffa83e',2);box(27,73,9,6,'#ffb431',1);light(34,-76,20,'#ffc347b8');light(31,76,20,'#ffa836b8')}
 line('#faf4d5a5',1,-22,-71,22,-71);line('#151c1e',3,-17,58,14,58);box(-14,77,28,2,'#eae4cf',1);c.restore();
}
function roadPerson(x,y,bike=false,pose=null){
 const step=Math.sin(x/8)*9;
 light(x,y,bike?55:48,'#fff4c18c');at(x,y,bike?-1.18:1.28,()=>{
 ov(7,3,19,14,'#171c1b66');
 const coat=bike?'#395542':'#ac5231';
 for(let i of [-1,1]){
 let a=pose?(pose.legs[Number(i>0)].x-pose.x)*.34:i*step;
 line('#273439',8,0,5*i,a,6*i);line('#151c1d',6,a-1,6*i,a+7,6*i);
 let ax=bike&&i===1?26:4-a;
 line(coat,7,0,i*9,ax,15*i);ov(ax+3,15*i,3,3,'#daba90')
 }
 if(bike){
 line('#141d20',5,-20,19,43,19);line('#736355',2,-19,19,42,19);
 line('#1a2425',3,29,10,29,29);box(-1,15,12,8,'#202b28',3);box(45,17,3,5,'#faf1c6',1)
 }else{box(-4-step,10,17,14,'#dbad73',2);box(-2-step,12,13,9,'#8e6241',1)}
 box(-10,-13,22,25,coat,7);ov(6,0,8,7,'#d0a47d');ov(1,0,9,9,bike?'#614f3c':'#242a2e');ov(-2,-2,6,5,'#fff5b619')
 },1.2)
}
function bikePlan(t,bad){
 const draw=()=>plan(t,'bike',bad,true);
 if(paintings.court.complete)plate('wagon',draw);
 else plate('court',court=>court?.complete?plate('wagon',draw):draw())
}
function plan(t=0,mode='walk',bad=false,show=false){
 let bike=mode==='bike',walk=mode==='walk',lane=mode==='car';
 if(bike&&paintings.court?.naturalWidth)cached('satCourt',saturdayCourt);
 else cached(bike?'upperSat':'upperMon',()=>drawStreet(bike));
 const j=mode==='traffic';
 if(show&&bike)guide(c,485,268,1,250,190);
 else if(show){
 const h=lane?176:268;
 c.setLineDash([12,10]);for(let q of [['#172d2a96',8],['#fff4c9',4]]){line(...q,8,h,952,h);line(...q,485,458,485,h-48)}
 c.setLineDash([]);ring(485,h,37)
 }
 const u=unit(t*1.52),stop=1-(1-u)*(1-u),a=bad?stop:t;
 if(mode==='traffic'){roadCar(-160+1840*t,176,Math.PI/2,1);roadCar(-746+1840*t,176,Math.PI/2,2)}
 if(lane){
  // Constant approach speed, followed by uniform deceleration to a stop.
  const x=1280*t, z=unit((t-.12)/.18);
  const braking=70+1280*(Math.min(t,.12)+.18*(z-z*z/2));
  roadCar(bad?braking:70+x,176,Math.PI/2,1,bad&&t>.12);
  roadCar(bad?braking-248:-178+x,176,Math.PI/2,2,bad&&t>.17);
 }
 let yy=bad?mix(418,lane?246:332,ease(t*(lane?3.5:1.57))):418;
 if(bike){
  const m=bikeMotion(bad?'sHalt':'sPass',t);
  const center=bad?mix(418,332,ease(unit(t/.79))):418;
  const brakes=!bad||t>.48||t===0;
  if(paintings.wagon?.naturalWidth)drawWagon(c,paintings.wagon,485,center-82,164,68,brakes);
  else roadCar(485,center,0,0,brakes,false);
  roadPerson(m.topX,262,true,m.step);
  return
 }
 roadCar(485,yy,0,0,!bad||t>(lane?.28:.62),!j&&t<1&&(t*3)%1<.5);
 if(walk)roadPerson(mix(300,bad?414:745,a),267);
}
// Illustrations stay at native aspect ratio. Animated layers use independent drawing coordinates.
const paintings={};
let paintSerial=0;
function warm(...names){
 names.forEach(name=>{if(paintings[name]||!photos[name])return;
 const im=new Image();paintings[name]=im;im.src=photos[name]})
}
function fittedStill(im){
 const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
 const s=Math.min(960/w,540/h);
 box(0,0,960,540,'#192621');c.drawImage(im,(960-w*s)/2,(540-h*s)/2,w*s,h*s);
}
function still(name,overlay){
 warm(name);
 const im=paintings[name], target=c;
 const token=++paintSerial;
 function paint(){
  if(token!==paintSerial||target!==c)return;
  fittedStill(im);
  if(overlay)overlay()
 }
 if(im.complete&&im.naturalWidth)paint();else if(im.decode)im.decode().then(paint).catch(()=>{if(token===paintSerial)$('notice').textContent='Кадр не открылся. Можно продолжить по тексту.'});else im.onload=paint
}
function spotSat(show=false,point=null){
 picture('sIntro',1,show,point)
}
function stagePoint(x,y){
 return x>=295&&x<=484&&y>=276&&y<=348
}
function movement(t,kind,wrong=false,mark=false){
 ++paintSerial; plan(t,kind,wrong,mark)
}

const eps=['Второй комплект','Зимняя резина','Свободные места','Сорок тысяч','Триста','Одиннадцать'],days=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Суббота'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const alt={'inside-the-focus':'Отец за рулём. Макс сидит справа.','kitchen-conversation':'Макс и Антон за кухонным столом.','driving-school-hallway':'Макс на лестничной площадке автошколы.','school-photo':'Макс и Антон, ещё школьники, на капоте универсала.','winter-wheel':'Отец и Макс грузят колёса в багажник.','vera':'Вера у Макса в автошколе.'};
let ctx=null,sound=false,source,gain,cacheS={},currentCue=null,frame,scene=0,stamp=0,mistakes={},seen=[];
let horn=[];
function silence(fade=.09){
 for(const node of horn){node.disconnect();try{node.stop()}catch{}}
 horn=[];
 if(source){const s=source,g=gain,t=ctx.currentTime;try{g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,Math.max(fade/4,.004));s.stop(t+fade)}catch{}source=null}currentCue=null
}
function hornAt(offset,output){
 // Short dual-diaphragm signal. No sound is started by the review slider.
 const delay=.32-offset,remaining=delay+.28;
 if(remaining<=0)return;
 const t=ctx.currentTime,begin=t+Math.max(0,delay),end=t+remaining;
 const envelope=ctx.createGain();
 envelope.gain.setValueAtTime(0,begin);
 envelope.gain.linearRampToValueAtTime(.065,Math.min(begin+.013,end));
 envelope.gain.setTargetAtTime(0,Math.max(begin,end-.065),.016);
 envelope.connect(output);
 horn=[410,505].map(freq=>{
  const osc=ctx.createOscillator();osc.frequency.value=freq;osc.type='sawtooth';
  osc.connect(envelope);osc.start(begin);osc.stop(end);return osc
 })
}
// The dry signal remains available on older WebViews without StereoPanner.
// Rebuild the remaining envelope from the original playback offset on resume.
function connectSceneSound(output,clip,offset){
 if(!ctx.createStereoPanner){output.connect(ctx.destination);return}
 const moves={
   walk:{walk:[-.68,.83,3.65],short:[-.58,-.26,1.65]},
   car:{pass:[-.82,.92,2.85],stop:[-.82,-.2,1.5]},
   bike:{bike:[.88,.5,2.2],wheels:[.6,-.84,4.47],short:[.5,.27,1.65]},
   cafe:{bike:[-.6,.64,2.5],short:[-.48,-.08,1.15],single:[-.82,.9,2.5]},
   blind:{stop:[-.63,-.25,1.85],single:[-.63,.05,1.85],pass:[-.63,.15,1.85]},
   metro:{
  approach:[-.78,-.44,1.85],wheels:[.12,.28,1.9],
  stop:[-.84,.04,metroDuration/1000],pass:[-.84,.90,metroDuration/1000]
 }};
 const move=moves[options.id]?.[clip];
 if(!move){output.connect(ctx.destination);return}
 const [left,right,seconds]=move;
 const p=ctx.createStereoPanner(),now=ctx.currentTime;
 p.pan.setValueAtTime(left+(right-left)*unit(offset/seconds),now);
 if(seconds>offset)p.pan.linearRampToValueAtTime(right,now+seconds-offset);
 if(clip==='single'&&options.id==='blind')hornAt(offset,output);
 if(clip==='wheels'&&options.id==='metro'){
  const cabin=ctx.createBiquadFilter();cabin.type='lowpass';cabin.frequency.value=1700;
  output.connect(cabin);cabin.connect(p)
 }else output.connect(p);
 p.connect(ctx.destination)
}
function cue(name,offset=0){
 const ref={name,start:performance.now()-offset*1000};currentCue=ref;
 if(!sound||!ctx)return;
 let promise=cacheS[name] ||= loadAudioBytes(name).then(bytes=>ctx.decodeAudioData(bytes.slice(0))).catch(err=>{delete cacheS[name];throw err});
 promise.then(buf=>{if(!sound||currentCue!==ref||document.hidden)return;
 let sec=(performance.now()-ref.start)/1000;if(sec>=buf.duration)return;
 source=ctx.createBufferSource();source.buffer=buf;gain=ctx.createGain();gain.gain.value=.57;source.connect(gain);connectSceneSound(gain,name,sec);source.start(0,Math.max(0,sec))
 }).catch(()=>{if(sound&&currentCue===ref&&!controller.signal.aborted)noAudio()})
}
function stateSound(){ $('sound').setAttribute('aria-pressed',String(sound));$('snd').textContent=sound?'Вкл.':'Звук'}
function noAudio(){silence();sound=false;stateSound();$('notice').textContent='Звук недоступен. Все действия видны в кадре.'}
function toggleSound(){if(sound){const ref=currentCue;silence();currentCue=ref;sound=false;stateSound();return}
 try{ctx ||= new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(noAudio);sound=true;stateSound();$('notice').textContent='';if(currentCue)cue(currentCue.name,(performance.now()-currentCue.start)/1000)}catch{noAudio()}}
listen(()=>{if(document.hidden){silence(0);if(ctx)ctx.suspend().catch(()=>{})}else if(sound&&ctx)ctx.resume().catch(noAudio)});
function btn(label,action,type='',where=$('actions')){
 const b=document.createElement('button');b.className='btn '+type;b.textContent=label;
 b.onclick=event=>{if(dialog.open&&b.isConnected)action(event)};
 where.append(b);return b
}
const go=(t,f)=>btn(t,f,'main'),ghost=(t,f)=>btn(t,f,'bare');
function view(label,title,media,body='',dark=false,desc='',smooth=false,hold=false){
 cancelAnimationFrame(frame);active=null;stamp++;paintSerial++;if(!hold)silence();paperEl.classList.toggle('dark',options.dark);$('head').textContent=label;
 $('title').innerHTML=title?(scene===0?'<h1>':'<h2>')+title+(scene===0?'</h1>':'</h2>'):'';
 if(options.id==='metro')root.querySelector('.metro-time')?.remove();
 const m=$('media');let prev=m.firstElementChild;m.onclick=m.ontouchstart=m.ontouchend=null;m.style.cursor='';m.className='';m.replaceChildren();if(media){
 let el;if(typeof media==='string'){el=new Image();el.alt=alt[media];el.src=photos[media];el.decoding='sync'}else{el=document.createElement('canvas');el.width=1440;el.height=810;el.setAttribute('role','img');el.setAttribute('aria-label',desc);c=el.getContext('2d');c.scale(1.5,1.5);media(0)}
 m.append(el);if(prev&&smooth&&!skipMotion){prev.className='dissolve';m.append(prev);prev.onanimationend=()=>prev.remove()}
 }
 $('copy').setAttribute('aria-live','polite');
 $('copy').innerHTML=body.split('|').filter(Boolean).map(s=>s[0]==='<'?s:'<p>'+s+'</p>').join('');
 $('actions').replaceChildren();$('foot').replaceChildren();$('foot').style.display=scene?'flex':'none';
 if(scene)ghostRestart();
 $('head').focus({preventScroll:true});dialog.scrollTop=0
}
function verdict(correct,label){
 const title=$('title'),heading=title.querySelector('h2')
 const status=answerStatus(correct,label)
 status.setAttribute('role','status')
 if(heading&&['Верно','Что важно заметить'].includes(heading.textContent))heading.replaceChildren(status)
 else title.prepend(status)
}
let active=null,skipMotion=options.motion===null?reduced:!options.motion;
function controlLabel(){ $('motion').setAttribute('aria-pressed',String(skipMotion));$('motion').textContent=skipMotion?'Без движения':'С движением'}
function toggleMotion(){
 skipMotion=!skipMotion;controlLabel();options.onMotion(!skipMotion);
 if(active&&skipMotion){const a=active;silence();a.seekEnd()}
}
function play(ms,draw,end,clip,skipLabel='К исходу',alternate,returnView='Из машины'){
 if(skipMotion){draw(1);end();return}
 const s=stamp,where=$('actions'),progress=document.createElement('div'),bar=document.createElement('div');progress.className='mont';progress.append(bar);where.append(progress);
 let elapsed=0,prev=null,paused=false,done=false;
 const slider=document.createElement('div');slider.className='controlstrip';where.append(slider);
 const pause=btn('Пауза',()=>setPause(!paused),'',slider);
 const cycling=options.id==='bike'&&(clip==='wheels'||clip==='short');
 if(alternate||cycling||walkStage&&Object.hasOwn(walkSeconds,clip)){
  let overhead=false;
  const driverLabel=c.canvas.getAttribute('aria-label'),driverHeading=$('head').textContent;
  const driver=draw;
  draw=t=>!overhead?driver(t):alternate?alternate(t):cycling?bikePlan(t,clip==='short'):walkStage.render(c,clip,t,true,clip==='mIntro'?0:1);
  const angle=btn('Вид сверху',()=>{
   overhead=!overhead;
   angle.textContent=overhead?(alternate?returnView:cycling?'У подъезда':'Из салона'):'Вид сверху';
   $('head').textContent=overhead?driverHeading.split('/')[0].trim()+'   /   Вид сверху':driverHeading;
   c.canvas.setAttribute('aria-label',overhead?'Вид сверху. '+driverLabel:driverLabel);
   draw(unit(elapsed/ms))
  },'',slider)
 }
 btn('Сначала',()=>{if(done)return;cancelAnimationFrame(frame);silence();elapsed=0;prev=null;paused=false;pause.textContent='Пауза';draw(0);if(clip)cue(clip);frame=requestAnimationFrame(animate)},'',slider);
 btn(skipLabel,()=>{silence();seekEnd()},'',slider);
 function finish(){
 if(done||s!==stamp)return;done=true;active=null;progress.remove();slider.remove();end()
 }
 function seekEnd(){if(done||s!==stamp)return;cancelAnimationFrame(frame);draw(1);finish()}
 function setPause(on){
 if(done||s!==stamp||paused===on)return;
 paused=on;cancelAnimationFrame(frame);prev=null;silence();
 if(!paused){if(clip)cue(clip,elapsed/1000);frame=requestAnimationFrame(animate)}
 pause.textContent=paused?'Продолжить':'Пауза'
 }
 active={seekEnd,setPause};
 if(clip&&!skipMotion)cue(clip);
 function animate(time){
 if(stamp!==s||done||paused)return;
 if(document.hidden){setPause(true);return}
 if(prev!==null)elapsed+=Math.max(0,time-prev);prev=time;
 let t=skipMotion?1:unit(elapsed/ms);draw(t);bar.style.transform='scaleX('+t+')';
 if(t<1)frame=requestAnimationFrame(animate);else finish()
 }
 frame=requestAnimationFrame(animate)
}
listen(()=>{if(document.hidden)active?.setPause(true)});
function markControls(){
 const a=$('type');a.onclick=()=>{const on=a.getAttribute('aria-pressed')!=='true';a.setAttribute('aria-pressed',String(on));paperEl.classList.toggle('larger',on)};
 $('motion').onclick=toggleMotion;controlLabel()
}
function hit(test,done,items){
 let m=$('media');m.className='tap';m.onclick=e=>{let b=m.getBoundingClientRect();const x=(e.clientX-b.left)/b.width*960,y=(e.clientY-b.top)/b.height*540;done(test(x,y),[x,y])};
 verbalChoices(items,done)
}
function verbalChoices(items,done){
 let d=document.createElement('details');let s=document.createElement('summary');s.textContent='Выбрать словами';d.append(s);items.forEach(([a,b])=>btn(a,()=>done(b), '', d));$('actions').append(d)
}
function spot(fn){$('media').onclick=fn;$('media').style.cursor='pointer'}
const help=s=>'<p class="help">'+s+'</p>', tag=s=>'<p class="tag">'+s+'</p>',fact=s=>'<p class="fact">'+s+'</p>',message=(who,txt,mine=false)=>'<div class="msg'+(mine?' mine':'')+'"><small>'+who+'</small>'+txt+'</div>';
const law=ruleCard('1.2, 8.3',options.id);
const refRule='При выезде со двора нужно уступить тем, кто движется по дороге, в том числе пешеходам на тротуаре.';
function count(key,ok){if(!ok)mistakes[key]=(mistakes[key]||0)+1;return ok||mistakes[key]>=2}
function carStart(){
 warm('emptyMon','return');
 const draw=t=>picture('mYield',.12+.17*t);
 view('Понедельник   /   Из машины','Слева приближается машина',draw,'— Как думаешь, Макс, успеем?',true,'Рыжая машина движется слева направо по ближайшей полосе.');
 play(1250,draw,askCar)
}
function askCar(){
 view('Понедельник   /   У выезда','Что посоветуешь отцу?',()=>picture('mYield',.29),'— Как думаешь, Макс, успеем?|Рыжая машина уже у выезда. За ней едет ещё одна.',true,'Рыжая машина приближается слева.');
 btn('Выехать перед рыжей машиной',()=>carRun(false));
 btn('Подождать, пока обе проедут',()=>carRun(true));
 ghost('Посмотреть ещё раз',carStart)
}
function carRun(wait,compare=false){
 if(!compare){options.mark(0,wait);options.onCar(wait)}
 const draw=t=>picture(wait?'mTraffic':'mStop',t);
 view(compare?'Как было   /   Из машины':'Твой вариант   /   Из машины',wait?'Отец ждёт':'Отец трогается',draw,'Следи за рыжей машиной слева.',true,'Вид через лобовое стекло на выезд со двора.',true);
 play(2850,draw,()=>{
  if(compare)return carResult(wait);
  if(!wait)return carWhy(false);
  view('Понедельник   /   Твой выбор','Отец пропустил обе машины',()=>draw(1),'Обе проехали, не меняя скорости.',true,'Отец остался у выезда. Дорога свободна.');
  verdict(true)
  go('А если бы выехали первыми?',()=>carWhy(true))
 },wait?'pass':'stop')
}
function carResult(wait,identified=false){
 const result=wait?'Обе машины проехали, не меняя скорости.':'Машина отца заняла часть полосы. Водителю рыжей машины пришлось резко затормозить.';
 view('Понедельник   /   Разбор',wait?'Дорога свободна':'Помеха уже возникла',()=>plan(1,'car',!wait,true),result+'|'+fact('Выезжая со двора, нужно уступить. Если из-за твоего манёвра водитель с преимуществом может быть вынужден изменить скорость или направление, начинать движение нельзя.')+law,true,result);
 if(identified)verdict(true,'Верно · признак помехи')
 if(wait)go('Вернуться к разговору',talk);
 else go('Посмотреть, как поступил отец',()=>carRun(true,true));
 reviewLink('car',wait?0:1,()=>carResult(wait,identified));
 ghost('Решить ещё раз',askCar)
}
// All choreography is evaluated from distance, including reverse playback.
const co=Math.cos,si=Math.sin,pi=Math.PI;
function ramp(x,y,X,Y,...stops){let g=c.createLinearGradient(x,y,X,Y);stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g}
function stampOval(x,y,w,h,tone,tilt=0){c.save();c.translate(x,y);c.rotate(tilt);c.scale(w,h);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,tone);g.addColorStop(.58,tone.slice(0,7)+'57');g.addColorStop(1,tone.slice(0,7)+'00');ov(0,0,1,1,g);c.restore()}
function walker(x,y,s,bike,d,rest,step){
 shadowAt(x,y,36,bike);
 painted('costume',x-115,y-203,231,214,.88,()=>pedestrian(x,y,s,bike,d,rest,step));
}
function face(bike,look){
 c.rotate(.05-look*.18);
 const warm=bike?'#d8a171':'#bd845f',edge=bike?'#ffcf89':'#d6996b';
 // Cheek, brow, jaw and reflected edge of the neck.
 shape('M-8 9 L-7 -4 L-8 -15 L6 -19 L13 -14 L13 -9 L12 -8 L15.6 -3 L13.2 -1.6 L13 1 L12 1.5 L12.5 3.5 Q11 7 6.4 6 L4 14 Z',ramp(-2,3,14,-8,'#54342a','#8e563d',warm,edge));
 shape('M-4 -5 L8 -11 L12 -10 L13 -7 L8 -5 L4 0 L3 5 L-3 1Z','#712f213f');
 shape('M-12 -7 Q-16 -23 -3 -25 Q13 -29 15 -14 L6 -13 L3 -5 L1 -7 L-2 -1 L-9 0Z',ramp(-6,1,2,-24,'#1c1915','#40332b','#5b4735'));
 ov(1,-4,2.4,3.8,'#b07554');ov(1,-4,.9,2.3,'#894b34');line('#e3a06a',.65,0,-6,2,-6.8,2.3,-4.8);
 line('#43291c',1.45,8,-9,12.4,-8.6);line('#8c5434',.9,8.5,-6,11.8,-5.7);ov(11.45,-6.8,.93,.8,'#251915');
 poly('#7845319c',6,-4,10,-4,7,-.9,5,0);
 line('#673729',.89,12,-2,14,-2);line('#653c2d',.94,9,1,12.6,.8);
 shape('M2 -4 L5 0 L10 3 L12.5 2 L12 5 L10 6.7 L6 6.8 L2 2Z',bike?'#3c291dec':'#432f23a3');
 if(look>.01){
  c.save();c.globalAlpha=look;
  shape('M1 -9 L12 -10 L14 -5 L12 3 Q7 9 2 4Z',ramp(0,0,13,-4,'#74452f',warm,'#a56543'));
  line('#523326',1.35,2,-6,6,-6.5,8,-5,12,-7);
  ov(5,-4,1.1,.95,'#422a1b');ov(11.5,-4.7,1,.95,'#37251b');line('#a06144',1,9,-4,10,-1,8,0);line('#703f2e',1.4,6,2,11,1);c.restore()
 }
 if(!bike){
  shape('M-13 -6 Q-16 -27 1 -28 Q14 -28 15 -14 L16 -11 L-13 -4Z',linear(-27,-5,'#4a4543','#2c292b','#161719'));
  line('#262423',6.4,-11,-6,2,-9,14,-11);line('#726454',.9,-12,-9,12,-15);
  for(let i=-11;i<14;i+=2)line('#8d7a674c',.7,i,-.21*i-11,i+.5,-.21*i-6);
  line('#7f6a56',.85,-13,-13,-11,-21,-8,-24,0,-27)
 }else{
  const r=rng(529);
  for(let i=0;i<36;i++){
   let a=r()*pi+pi*.09,x=1+13*co(a),y=-12-12*si(a);
   line(i%4?'#513929':'#906242',1.4,x,y,x-3+r()*6,y+3,x-2,y+5)
  }
  line(edge,1.22,0,-25,7,-24,10,-22,13,-18,14,-15);
  line('#ffe5a0',.7,13,-12,13,-9,15.4,-4)
 }
}
function coat(bike,pal){
 let [deep,mid,base,hi]=pal;
 let cloth=ramp(-18,-110,19,-102,hi,mid,deep,mid,base,mid,deep);
 shape('M-15 -144 Q-7 -150 11 -148 Q20 -145 19 -127 L18 -117 L16 -107 L17 -104 L15 -100 L18 -93 L18 -84 L20 -75 L13 -72 L-14 -73 L-20 -75 L-21 -81 L-19 -95 L-21 -98 L-18 -108 L-19 -117 Q-22 -140 -15 -144Z',cloth);
 shape('M-18 -124 L-8 -118 L3 -114 L-16 -103 L-10 -110 L-14 -114 Z',deep+'9f');
 shape('M4 -131 L10 -118 L15 -123 L11 -105 L15 -101 L5 -96 L7 -103 L1 -105Z',deep+'8a');
 shape('M8 -136 L11 -123 L7 -119 L9 -109 L5 -114 L7 -119Z',hi+'69');
 line(hi+'85',1,-18,-121,-17,-110,-19,-102,-16,-98,-19,-79);
 line(deep,1.8,13,-144,17,-125,14,-99,17,-76);
 line(hi,.82,14,-144,18,-122,15,-98,18,-77);
 line('#17151698',2,-19,-78,5,-76,18,-78);
 line(base,1,-17,-77,14,-76);
 poly(deep+'c7',-11,-97,6,-102,6,-99,-10,-94);
 line(hi+'96',1,-11,-98,4,-102);
 line(hi+'80',.86,5,-94,8,-91,12,-90);
 for(let y=-132;y<-78;y+=12)ov(12,y,.79,1.16,'#b39d6ca8');
 shape('M-20 -149 L-7 -154 L14 -151 L16 -145 Q-2 -144 -14 -133 L-23 -138 Z',linear(-154,-134,base,mid,deep));
 line(deep,2,-19,-144,-9,-145,8,-150);
 line(hi,1,-20,-149,-5,-154,12,-151);
 line('#f4ba795f',.68,-20,-149,-22,-143,-20,-140);
 if(bike)line('#f9c387bf',1,14,-151,17,-146,15,-143,18,-139,19,-128,18,-123);
}
function folds(w,h,near){
 const rnd=rng(Math.round(w*3+h*.065));
 for(let j=0;j<6;j++){
  const dir=j%2?1:-1,y=(.34+.1*j)*h,l=w*dir;
  poly(near?'#15131977':'#100f114d',l*.85,y,-l*.28,y-3,l*.36,y+.8,l*.89,y+1);
  line(near?'#e4ad7652':'#aa805047',.83,l*.81,y-1,l*.21,y-2,l*.03,y-2.6)
 }
}
function kraft(){
 shape('M-7 11 Q-4 -9 3 1 Q8 2 9 11','#553825',1.8);
 shape('M-11 13 Q-6 -3 0 0 L6 11','#af9160',1.15);
 poly(ramp(-10,14,9,40,'#8e653e','#c29a62','#a67f50','#785133'),-11,10,-7,11,5,9,8,10,9,29,11,43,-12,43,-11,28,-13,15);
 poly('#60442e',8,10,13,13,14,39,11,43,9,28);
 line('#dfb073',.82,-12,10,-7,11,8,9,9,29,11,41);
 poly('#d7b67865',-8,20,2,33,-7,31,-10,37,-9,27);
 poly('#58402c67',-6,11,4,11,-1,24,-2,16);
 line('#6439149a',1,-11,42,-5,35,10,38);
 line('#d1b07c',.75,9,39,-4,37,-8,40);
 line('#c29665',.56,-8,26,-6,20,4,17);
}
// Cached dry pigment and a reflection environment. No per-frame random noise.
const boards=new Map();
function board(k,w,h,fn){
 if(!boards.has(k)){
  const a=document.createElement('canvas');a.width=w;a.height=h;boards.set(k,a);
  if(fn){const save=c;c=a.getContext('2d');fn();c=save}
 }
 return boards.get(k)
}
function rng(s){return ()=>((s=s*48271%2147483647)/2147483647)}
function pigment(){
 return board('tooth',768,512,()=>{
 const r=rng(5543),data=c.createImageData(768,512),layers=[2,4,9,24,57].map(z=>({z,w:Math.ceil(768/z)+4,noise:Float32Array.from({length:(Math.ceil(768/z)+4)*(Math.ceil(512/z)+4)},()=>r()-.5)}))
 for(let i=0;i<768*512;i++){
  const x=i%768,y=i/768|0;
  let n=(r()-.5)*1.62;
  for(let f of layers){
   const u=(x+.42*si(y*.25))/f.z+1,v=y/f.z*.84;
   const j=(v|0)*f.w+(u|0),a=u%1,b=v%1,ls=f.noise;
   n+=(mix(mix(ls[j],ls[j+1],a),mix(ls[j+f.w],ls[j+f.w+1],a),b))*(f.z<=4?1.13:.64)
  }
  let color=n>0?[235,204,163]:[19,13,16];
  for(let j=0;j<3;j++)data.data[4*i+j]=color[j];data.data[4*i+3]=Math.min(86,Math.abs(n)*37)
 }
 c.putImageData(data,0,0);
 for(let i=0;i<17600;i++){
  let x=r()*768,y=r()*512,w=r()**3*8+1,angle=si(y*.35)*.6-.25;
  line(r()>.6?'#ffe7b92c':'#100d102e',r()*1.7+.35,x,y,x+w*co(angle),y+w*si(angle));
 }
 })
}
function treetops(){
 return board('branches',720,240,()=>{
  const r=rng(9817);
  box(0,0,720,240,linear(0,240,'#7e8d9c','#4f5c62','#3f4140','#252529'));
  for(let i=0;i<34;i++){
   let x=r()*780-30,y=192+r()*44,dx=r()*145-44,w=r()**3*9+.65;
   let ink=['#29201fd2','#242120c3','#211d1abb','#5f514146'][i%4];
   for(let j=0;j<5;j++){
    let nx=x+dx/5+(r()-.5)*10,ny=y-48;
    line(ink,w,x,y,nx,ny);
    let ex=nx+80*(r()-.54),ey=ny-r()*76;
    line(ink,w*.38,x,y,ex,ey,ex+22,ey-23);
    line(ink,w*.25,nx,ny,ex-22,ey-10);
    x=nx;y=ny;w*=.79
   }
  }
  for(let j=0;j<137;j++){
   let x=r()*720,y=r()*191;
   const col=['#c49547bd','#826638b1','#b38037ad','#805126a5','#795c30ae','#251e18a9'][j%6];
   for(let k=0;k<37;k++)ov(x+33*(r()-r()),y+23*(r()-r()),.3+r()*3,r()*1.9,col,r()*pi);
  }
  c.drawImage(pigment(),0,0)
 })
}
function glazing(pts,shift,opacity,width=370){
 const xs=pts.filter((_,i)=>!(i%2)),ys=pts.filter((_,i)=>i%2);
 const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 if(w<1||h<1)return;
 c.save();c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);c.closePath();c.clip();
 c.globalAlpha=opacity;c.drawImage(treetops(),150+si(shift*.32)*140,0,width,240,x-1,y-1,w+2,h+2);c.restore();
}
function painted(k,x,y,w,h,amount,fn,reflection=0,transit=false){
 const sceneCtx=c,sub=board(k,Math.ceil(w*1.5),Math.ceil(h*1.5)),sx=Math.floor(x*1.5)/1.5,sy=Math.floor(y*1.5)/1.5;
 c=sub.getContext('2d');c.save();c.clearRect(0,0,sub.width,sub.height);c.scale(1.5,1.5);c.translate(-sx,-sy);fn();
 c.globalCompositeOperation='source-atop';c.globalAlpha=amount;
 c.drawImage(pigment(),sx,sy,512,341.333);
 c.restore();c=sceneCtx;
 if(reflection>0){
  c.save();
  const range=transit?31:96,edge=reflection-sy;
  for(let n=0;n<range;n+=2){
    let u=n*(transit?1.8:1.04)+si(n*16)*3;
    c.globalAlpha=(transit?.22:.37)*(1-n/range)*(.7+.24*co(n*3.73));
    c.drawImage(sub,0,Math.max(0,(edge-u-4)*1.5),sub.width,5.6,sx+si(n*18.6)*6,reflection+n,w,2.4)
  }
  c.restore()
 }
 c.drawImage(sub,sx,sy,w,h)
}
function shadowAt(x,y,w,bike){
 c.save();c.translate(x,y);
 stampOval(0,1,w*1.1,bike?5:3.3,'#21160f92');
 if(bike){
  stampOval(38,4,98,5.3,'#2a231c77',.059);stampOval(72,7,48,3,'#3b302385',.035);
  stampOval(13,2,43,4,'#352f2bb7',.1)
 }else{
  c.globalAlpha=.32;
  for(let n=0;n<33;n++){
   const h=n*1.66;
   ov(si(n*152)*4,h,8+si(n*4.2)*7,.55+si(n*2)*.38,n<22?'#241f1b9c':'#7d4e309b')
  }
 }
 c.restore()
}
function glimmer(x,y,z,bright){
 c.save();c.translate(x,y);c.scale(z,z);c.globalAlpha=bright?.81:.27;
 const r=rng(483);let grad=c.createLinearGradient(0,-29,0,141);
 grad.addColorStop(0,'#ff371a00');grad.addColorStop(.33,'#f943214f');grad.addColorStop(1,'#ff281000');
 poly(grad,-6,-29,5,-29,10,141,-15,141);
 for(let j=0;j<112;j++){
  const sy=r()*158-18,sx=(r()-r())*(10+sy*.055);
  c.globalAlpha=(bright?.82:.13)*(1-Math.max(sy,0)/161)*(.3+.68*r());
  ov(sx,sy,1+r()*6,.22+r()*.68,['#fa6b34','#d2300e','#ffad54','#f14417'][j%4],.06*si(j))
 }
 c.restore()
}
function motor(X,Z,A,dist,kind=0,braked=false,lightR=false,steer=0,view=0){
 const k=(view?860:790)/Z;
 let cx=480+(X+si(A)*1.13)*k/(1+co(A)*1.13/Z),y=(view?148:143)+k*(view?2.05:2.43);
 let screenY=y+(view?3:12*co(A));
 const span=view?380:456,ht=view?192:310;
 if(!view){
  stampOval(cx-13,y-8,k*1.87,k*.41,'#292321b7',.056);
  stampOval(cx+57,y-1,k*1.33,k*.29,'#31251467',-.033);
  for(let p of [-.78,.78]){
    let depth=Z-.91*co(A)-p*si(A),x=480+(X+p*co(A)-.91*si(A))*790/depth;
    if(A<1.17)glimmer(x,143+1840/depth,Math.min(1.3,7.3/Z),braked)
  }
 }
 painted(view?'trafficPanel':'focusPanel',cx-span/2,y-(view?147:250),span,ht,view?.68:.16,()=>vehicleBody(X,Z,A,dist,kind,braked,lightR,steer,view),screenY,view)
}
function breeze(seconds,sat){
 // Parallel trajectories and different fall speeds for leaves at different depths.
 for(let j=0;j<(sat?13:6);j++){
  const depth=1+(j%3)*.52,v=(seconds+3.19*j),w=v*(2.85+.22*(j%3))+j;
  const x=(j*337+v*12+16*si(w*.62)+8*co(w*.95))%1042-23;
  const y=(j*43+v*(36+depth*7)+4*si(w))%(sat?397:347)-37;
  const squash=.2+.8*Math.abs(si(w*1.35));
  if(y<-4||x<-5||x>965)continue;
  c.save();c.translate(x,y);c.rotate(.66*si(w)-.58);
  c.globalAlpha=unit((sat?354-y:306-y)/18)*.9;
  c.scale(depth,squash*depth);
  poly(['#dd9b36','#b25b25','#d6a53c','#8c531c'][j%4],-2,0,-.8,-1.26,.5,-1,2.1,-.38,1.3,.51,-.26,1.2);
  line('#ffeabc9b',.42,-1.44,.2,.9,-.45);c.restore();
 }
}

const bodyPal=[
['#dfd6c6','#948c83','#554a41','#a69c90','#756a61','#322f2c','#fff3ce'],
['#c28460','#8b4630','#572c20','#985437','#81432c','#47291c','#ffc39a'],
['#728da2','#485f71','#202f3b','#516b7c','#2e4454','#1d2730','#b1c6d0']];

// Saturday only shows the straight approach. Anchor the painted Focus
// at the projected rear bumper in both outcomes.
function focusExterior(p,rear,braked,dist){
 const art=paintings.sat;
 const [x,y]=p(-.89,rear,.20),[right,bottom]=p(.89,rear,.20);
 const body=board('satFocus',426,372,()=>{
  c.translate(-347,-422);
  c.clip(new Path2D('M352 660Q355 608 362 586L390 513Q405 478 431 466Q441 429 490 428L635 429Q670 425 679 446Q710 453 733 524L737 523L739 510Q771 507 767 529Q765 537 739 534L755 568Q766 584 759 647L756 685Q753 703 731 704L726 771Q725 794 675 785L664 753L419 754Q415 794 370 785Q359 780 359 727Z'));
  c.drawImage(art,0,0);
  c.globalCompositeOperation='destination-out';
  shape('M446 451Q471 426 627 436L622 443Q511 433 446 451Z M634 448Q654 427 671 444Z','#000')
 });
 const cx=(x+right)/2,cy=(y+bottom)/2,scale=(right-x)/400;
 at(cx,cy,scale,()=>{
  c.translate(-522,-754);
  stampOval(538,771,225,45,'#14110efe');
  stampOval(554,784,193,17,'#110e0bef');
  c.drawImage(body,347,422);
  // Rotate just the visible hub within the foreshortened wheel.
  at(718,713,7,()=>{
   c.beginPath();c.arc(0,0,1,0,tau);c.clip();c.rotate(dist/.315);
   c.drawImage(art,711,677,14,72,-1,-1,2,2)
  },36);
  // The source is painted with the brakes on. Shade the lenses on release.
  if(!braked)for(const u of [377,665]){
   ov(u,586,11,17,'#912313');
   light(u,586,34,'#751b0deb')
  }
 })
}
function vehicleBody(X,Z,A,dist,kind=0,braked=false,lightR=false,steer=0,view=0){
 const sn=si(A),cs=co(A),H=view?148:143,Y=view?2.05:2.43,F=view?860:790;
 // World axes are lateral position, longitudinal distance and elevation in metres.
 function p(x,z,h=0){
  let k=F/(Z+z*cs-x*sn);return [480+(X+x*cs+z*sn)*k,H+(Y-h)*k]
 }
 const project=p, pts=a=>a.flatMap(v=>p(...v));
 const patch=(f,...a)=>poly(f,...pts(a)), edge=(f,w,...a)=>line(f,w*px,...pts(a));
 const [ice,base,shade,rim,mid,deep,shine]=bodyPal[kind],px=F/Z/100;
 const paint=(x,z,a,b,...colors)=>ramp(...p(x,z,a),...p(x,z,b),...colors);
 const rear=-.95,front=3.47,top=kind===1?1.46:1.52;
 if(!view&&kind===0&&paintings.sat?.naturalWidth)return focusExterior(p,rear,braked,dist);
 let [u,v]=p(0,1.21),za=F/(Z+cs*1.21),x0=p(0,rear),x1=p(0,front),ang=Math.atan2(x1[1]-x0[1],x1[0]-x0[0]);
 // Contact shadow over the wet surface.
 c.save();c.globalAlpha=.93;
 if(!view){
  const [rx,ry]=p(0,-.96);
  stampOval(rx,ry-8,1.24*F/Z,19*px,'#191517e6');
  stampOval(rx,ry-15,F/Z,12*px,'#100d0dec');
  for(let direction of [-1,1]){
    let [tx,ty]=p(.762*direction,-.354);
    stampOval(tx,ty,24*px,7*px,'#141212ef')
  }
 }
 for(let j=0;j<4;j++){
  const w=.855+.055*j;
  patch('#15171a3d',[-w,rear-j*.1],[w,rear-j*.1],[w,front+j*.09],[-w,front+j*.09])
 }
 c.restore();
 if(braked&&view===0)for(let side of [-.79,.79]){let [bx,by]=p(side,-.9);c.save();c.globalAlpha=.42;stampOval(bx,by+px,12*px,37*px,"#ed481eaf");for(let j=0;j<10;j++)ov(bx+si(j*9)*px*2,by+(j*3-9)*px,(3+3*co(j*5))*px,.68*px,"#e27038aa");c.restore()}
 const left=cs*X-sn*Z>0?1:-1; // the flank facing the lens
 const near=-left;
 let far=-near;
 let wheelRot=dist/.315;
 function tire(s,z,detail){
  let turn=z>0?steer:0;
  let wp=(r,a,l=0)=>p(s*.85+si(turn)*r*co(a)+l*s,z+co(turn)*r*co(a),.316+r*si(a));
  function circle(rad,n,l=0){return Array.from({length:n},(_,i)=>wp(rad,tau*i/n,l)).flat()}
  let a=wp(.317,-pi/2);stampOval(a[0],a[1],za*.37,za*.067,'#0e1114d9');
  for(let l=-.148;l<.018;l+=.024)poly('#161819',...circle(.32,22,l));
  if(!detail)return;
  poly(paint(.85*s,z,.63,.01,'#101114','#2c2927','#131517'),...circle(.319,32,.02));
  poly(paint(.85*s,z,.49,.09,ice,'#726f65','#c9c4af'),...circle(.207,30,.024));
  poly('#353638',...circle(.177,24,.026));
  for(let i=0;i<9;i++){
   let a=tau*i/9-wheelRot;
   poly(i%2?'#9d9a8d':'#bcb7aa',...wp(.046,a-.32,.032),...wp(.19,a-.105,.032),...wp(.19,a+.105,.032),...wp(.046,a+.30,.032))
  }
  poly('#7d7a72',...circle(.07,16,.036));poly('#424240',...circle(.024,12,.039))
 }
 for(let s of [far,near])for(let z of [0,2.64])tire(s,z,false);
 patch('#171818',[-.825,rear,.21],[.825,rear,.21],[.825,front,.21],[-.825,front,.21]);
 function flank(s){
 let f=(z,h,x=.879)=>[s*x,z,h],d=kind===1?.28:-.55;
 const body=paint(s*.86,1.12,1.55,.14,ice,base,mid,rim,shade,deep);
 patch(body,f(rear,.21),f(rear,.96),f(-.79,1.21,.83),f(d,top-.04,.718),f(1.59,top-.035,.71),f(1.8,top-.07,.738),f(2.58,.954,.84),f(3.22,.84,.83),f(3.45,.65,.82),f(3.45,.25,.83),f(3.2,.19),f(.31,.17));
 let glass=paint(s*.82,1,1.44,.89,'#6a7271','#434b4c','#263236','#1e282d');
 const win=[f(d-.12,.981,.855),f(d+.02,top-.106,.753),f(1.61,top-.097,.748),f(1.76,top-.125,.755),f(2.48,.943,.862)];
 patch(glass,...win);glazing(pts(win),dist+2*A,.71,500);edge('#20272a',2.2,...win,win[0]);
 patch('#b4b4a934',f(d+.024,1.386,.76),f(.81,1.41,.76),f(.36,1.25,.78),f(d,1.18,.812));
 for(let z of [.32,1.43]){if(d>0&&z<.4)continue;edge('#181d1e',6.5,f(z,.955,.866),f(z-.045,top-.096,.749));edge('#c4c0af55',.9,f(z+.041,.965,.866),f(z+.006,top-.095,.749))}
 edge('#ddd8cc94',1.25,f(-.7,.926),f(2.5,.9),f(3.15,.82,.86));
 edge(shade,1.5,f(.05,.81),f(2.87,.76));
 for(let z of [1.34,2.38]){
 edge('#181b1c99',.95,f(z,.917),f(z+.028,.59),f(Math.min(z,2.28),.25));
 edge(shade,2.8,f(z-.84,.80),f(z-.64,.8));edge(ice,1.45,f(z-.84,.816),f(z-.64,.816))
 }
 edge('#151a1bba',2.1,f(.31,.222),f(2.33,.222));
 for(let z of [0,2.64]){
  let arch=Array.from({length:21},(_,i)=>f(z-.354*co(i*pi/20),.302+.364*si(i*pi/20),.888));
  patch('#131416',f(z-.34,.17),...arch,f(z+.34,.17));edge(mid,3,...arch);edge(ice,.74,...arch);
  tire(s,z,true)
 }
 patch('#20282b',f(2.28,.97),f(2.31,1.07,1.015),f(2.16,1.08,1.026),f(2.13,.97,1.02),f(2.23,.944,.99));
 edge(ice,1.8,f(2.31,1.066,1.016),f(2.15,1.06,1.032));
 patch('#8d261a',f(-.942,.67),f(-.82,1.28,.83),f(-.704,1.21,.84),f(-.74,.684));
 edge(braked?'#ff6439':'#c2462a',3,f(-.918,.745),f(-.735,.75));
 patch('#e7d8ac',f(3.11,.805,.85),f(3.41,.686,.834),f(3.43,.57,.843),f(3.16,.65,.866));
 edge('#22272b',1.6,f(3.12,.31),f(3.44,.29,.80));
 edge('#aaa89886',.93,f(3.093,.811),f(3.39,.716));
 edge('#bcae9778',.8,f(2.136,.986,1.014),f(2.243,.968,1.024));
 }
 function roof(){
 let d=kind===1?.28:-.55;
 patch(paint(0,2.12,top,.9,'#35454c','#717a79','#374349'),[-.72,1.64,top-.05],[.72,1.64,top-.05],[.832,2.57,.96],[-.832,2.57,.96]);
 patch(paint(0,3.1,.99,.68,ice,rim,mid),[-.83,2.58,.959],[.83,2.58,.959],[.817,3.4,.74],[-.817,3.4,.74]);
 patch(paint(0,0,top+.036,top-.046,ice,rim,base),[-.724,d,top-.04],[-.665,d+.09,top+.001],[.657,d+.09,top+.001],[.724,d,top-.04],[.714,1.7,top-.034],[-.71,1.7,top-.034]);
 if(kind!==1)for(let s of [-1,1]){
 let a=s*.591;
 edge('#222728',3.85,[a,-.416,top-.018],[a,-.34,top+.035],[a,1.42,top+.035],[a,1.56,top-.028]);
 edge('#d6d3c5',1.39,[a,-.34,top+.05],[a,1.43,top+.05])
 }
 }
 function rearView(){
 let r=(x,h,d=0)=>[x,rear+d,h],l=kind===1?.81:.158;
 const g=paint(0,rear,1.56,.19,ice,mid,base,shade,mid,deep);
 patch(g,r(-.84,.21),r(-.89,.349),r(-.865,.87),r(-.734,1.39,l+.024),r(-.64,top-.04,l+.11),r(.64,top-.04,l+.11),r(.734,1.39,l+.024),r(.865,.87),r(.89,.349),r(.84,.21));
 let wind=[r(-.683,.865),r(-.624,1.347,l),r(-.561,1.398,l+.01),r(.561,1.398,l+.01),r(.624,1.347,l),r(.683,.865)];
 patch(paint(0,-.8,1.37,.85,'#343c42','#4d5453','#2c3131','#1c2528'),...wind);
 glazing(pts(wind),dist+2*A,.8);edge('#151c1c',2.16,...wind,wind[0]);
 // Bands of rear-window heater wires and moving highlights.
 for(let i=0;i<9;i++)edge('#e8d2b826',.51,r(-.62,.92+i*.048,l*i*.093),r(.62,.92+i*.048,l*i*.093));
 patch('#a2afb019',r(-.59,1.34,l),r(-.23,1.37,l),r(-.493,.9),r(-.652,.905));
 for(let i=0;i<23;i++){
 let x=-.57+i*.05,z=.015*si(i*41+dist*.1);
 edge('#181c1d48',.75,r(x,1.366,l),r(x+.04+z,1.21,l*.61),r(x+.022+z,1.02,l*.35))
 }
 edge('#161b1a',2.1,r(.02,.902),r(-.435,.95,.011));
 edge(shine,.81,r(-.72,.814),r(.72,.814));
 edge('#3a3532',1.8,r(-.68,.78),r(-.652,.383),r(.659,.383),r(.68,.78));
 patch(paint(0,rear,.75,.48,shade,rim,mid),r(-.507,.698),r(.507,.698),r(.448,.469),r(-.448,.469));
 edge('#2c2823',3,r(-.434,.68),r(.434,.68));edge(ice,1.2,r(-.425,.697),r(.425,.697));
 patch('#60584d',r(-.298,.632),r(.289,.632),r(.283,.495),r(-.298,.495));
 patch('#a09889',r(-.289,.622),r(.281,.622),r(.279,.51),r(-.282,.51));
 edge('#ded4bda9',.85,r(-.275,.613),r(.273,.613));
 let [xx,yy]=p(...r(0,.775));ov(xx,yy,7*px,3*px,'#bdbaad');ov(xx,yy,6*px,2.45*px,'#243545');
 ov(xx-1.6*px,yy-.5*px,3*px,.61*px,'#ede7d3b8',-.19);
 edge('#252622',2.3,r(-.842,.323),r(.84,.323));
 edge('#2c2622',1.8,r(-.84,.85),r(-.815,.4),r(-.783,.32),r(-.55,.29),r(.64,.29),r(.814,.331),r(.863,.55));
 edge('#f7deb88f',1,r(-.8,.386),r(-.55,.358),r(.43,.354),r(.8,.38));
 edge('#f7ebd8',1.4,r(-.832,.944),r(-.7,1.376,l+.02),r(-.617,1.428,l+.11),r(-.29,1.435,l+.11));
 edge('#e7c796a8',.86,r(-.79,.396),r(-.75,.734),r(-.706,.785));
 edge('#352f2a',.91,r(-.47,.66),r(.48,.66));
 for(let j=0;j<20;j++){
 let x=-.77+j*.078;
 edge('#4a3b2b45',1+(j%3)*1.3,r(x,.34),r(x+.044,.38+.059*co(j)))
 }
 edge('#eee7dd88',1.1,r(-.817,.298),r(.815,.298));
 for(let s of [-1,1]){
 let k=(x,h,z=0)=>r(x*s,h,z);
 patch(paint(0,rear,1.39,.61,'#7f271e','#ab3b27','#781d13','#ce4121','#591916'),k(.746,.662),k(.69,1.367,l),k(.751,1.326,l*.85),k(.857,.776),k(.835,.656));
 edge('#e5875a',.91,k(.75,.697),k(.705,1.34,l));
 edge('#ead5b6',2.9,k(.742,.813),k(.834,.813));
 edge('#ffc788',.97,k(.765,1.28,l*.7),k(.84,.828));
 for(let j=0;j<7;j++)edge('#e6784f70',1.22,k(.727+j*.004,.9+j*.047,l*.12*j),k(.824-j*.01,.897+j*.047,l*.12*j));
 edge('#792515',2.7,k(.66,.254),k(.804,.254));
 let [x,y]=p(...k(.788,.742)),turn=s===1&&lightR;
 ov(x,y,4.35*px,5.1*px,braked?'#fc7745':'#ad3827');
 if(braked||turn){
 light(x,y,22*px,turn?'#ffa72ac4':'#ff421ab8');
 ov(x,y,2.55*px,2.07*px,turn?'#ffed82':'#ffdba2');
 }
 }
 edge(braked?'#ed6337':'#6a342b',2.2,r(-.169,1.421,l+.045),r(.169,1.421,l+.045))
 }
 function nose(){
 let g=(x,h)=>[x,3.45,h];patch(paint(0,3.45,.73,.21,rim,mid,shade),g(-.806,.732),g(.806,.732),g(.833,.23),g(-.833,.23));edge('#151a1b',11,g(-.44,.432),g(.44,.432));
 for(let s of [-1,1]){edge('#fee2a4',5,g(s*.47,.665),g(s*.823,.68));let [x,y]=p(...g(s*.74,.664));light(x,y,16*px,'#ffe7a982')}
 }
 // Painter order switches as the wagon turns.
 const fwd=Z*cs+X*sn;
 roof();
 if(fwd< -1.5)nose();
 if(fwd>-.95&&fwd<=2.8)rearView();
 if(Math.abs(cs*X-sn*Z)>.84)flank(near);
 if(fwd>2.8)rearView();
}
function cycle(d){
 const rim='#222423',metal='#c1bba8',tube='#495957';
 for(let x of [-43,63]){
  at(x,-34,1,()=>{
   for(let j=0;j<20;j++){
    const a=j*pi/10+d/34;line('#393b379c',.66,0,0,31*co(a),31*si(a))
   }
   for(let [r,col,w] of [[32,rim,4.7],[29.5,'#c7bfad',1.45],[28.6,'#665941',.65],[3.3,'#212729',3]]){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }
   ov(23*co(d/34),23*si(d/34),3,1.3,'#da9a46',d/34+pi/2)
  })
 }
 line(rim,1.35,-43,-38,0,-43,3,-24,-43,-29,-43,-38);
 for(let pts of [[-43,-34,-10,-78,2,-33,-43,-34],[-9,-72,40,-78,2,-33],[63,-34,47,-60,37,-95]]){
 line('#212828',4.4,...pts);line(tube,2.8,...pts);line('#b9c3aa',.85,...pts.map((v,i)=>v-1))
 }
 line(rim,3,-10,-77,-14,-89);shape("M-26 -91 Q-23 -94 -16 -92 L-2 -90 Q2 -87 -3 -87 L-19 -85 Q-25 -85 -26 -91Z",rim);
 line('#1d2321',3.7,37,-96,46,-101,40,-104,33,-105);line('#181b19',5,31,-105,39,-104);
 line('#292e2d',1.3,36,-96,30,-93,35,-79,45,-69);
 line('#33302b',1.5,35,-105,52,-83,49,-69);
 line('#aa946f',.75,35,-105,51,-83,48,-69);
 ov(43,-93,2.4,2.6,'#ffe9c9');
 ov(1,-33,10,10,rim);ov(1,-33,6,6,'#827c71');line('#282b29',3,1,-33,14,-22);line(rim,3,9,-22,19,-22);
 box(-17,-83,5,4,'#a64428',1)
}
function pedestrian(xx,yy,s,bike,d,rest=0,step){
 const stride=139,gait=d/stride+(bike?.38:.176);
 at(xx,yy,bike?-s:s,()=>{
 const low=si(gait*4*pi+.75),hy=step?-step.hip:-90+2.25*low*(1-rest),u=hy+90;
 const cloth=bike?['#171d18','#2e3529','#454c3c','#81805c']:['#2d1f1b','#563324','#794630','#ad7350'];
 const skin=ramp(-3,-155,19,-163,'#563828','#aa6949','#e4ac79');
 if(bike)cycle(d)
 function leg(front){
 const a=(gait+(front?0:.5))%1,f=unit((a-.6)/.4);
 // The bicycle is on the far side. The visible leg opposes the free arm.
 const p=step?.legs[front?0:1];
 const ax=p?p.x-step.x:mix((a<=.6?.30-a:(ease(f)-.5)*.6)*stride,front?10:-12,rest);
 const ay=p?-p.y:-7-16*si(f*pi)*(1-rest),dy=ay-hy,len=Math.hypot(ax,dy),off=Math.sqrt(Math.max(0,44.7**2-len**2/4));
 const kx=p?p.kx-step.x:ax*.5+dy/len*off,ky=p?-p.ky:hy+dy*.5-ax/len*off;
 const jean=front?['#1b2024','#313237','#45464a','#272628']:['#19191b','#222327','#282a2b','#1c191a'];
 stampOval(ax+4,.3,18,2.7,'#1c1514a3');
 at(ax,ay,1,()=>{c.rotate(p?p.angle:(si(pi*f)*.57-.14*(ax>22))*(1-rest));
 shape("M-9 -5 L6 -6 L10 -1 Q21 0 20 5 L18 7 L-10 7 Z",linear(-5,7,'#453a2f','#2a231c','#151313'));
 line('#8b7b63',1,-10,5,14,5,19,4);line('#776453',1,5,-2,10,-3)});
 function piece(x,y,X,Y,r,k){
 let h=Math.hypot(X-x,Y-y);
 at(x,y,1,()=>{c.rotate(-Math.atan2(X-x,Y-y));
 const fill=ramp(-r,0,r,0,...jean);
 poly(fill,-r,0,r,0,k+1,h*.49,k-1,h-7,k,h,-k,h,-k-1,h-4,-k,h-7,-r-1,h*.4);
 ov(0,0,r,r*.75,fill);folds(r,h,false);line('#9e968340',.9,r-2,0,k-2,h-5);line('#11121463',1.7,-k,h-8,k*.7,h-4,-k,h-2)
 })
 }
 piece(kx,ky,ax,ay,8.35,8.3);piece(p?p.hx-step.x:0,p?-p.hy:hy,kx,ky,11.3,8.6);
 return ax
 }
 const far=leg(false);
 function sleeve(x,y,X,Y,w,back=false){
 let h=Math.hypot(X-x,Y-y);
 at(x,y,1,()=>{c.rotate(-Math.atan2(X-x,Y-y));let g=ramp(-w,0,w,0,...(back?[cloth[0],cloth[1],cloth[0]]:cloth));
 poly(g,-w,0,w,0,w*.85,h*.5,w*.9,h*.67,w*.72,h,-w*.72,h,-w*.85,h*.75,-w*.7,h*.72,-w,h*.64);ov(0,0,w,w,g);
 folds(w,h,!back);line('#241c1677',1.6,-w*.83,h*.7,w*.6,h*.82,-w*.6,h*.86);line('#ffc88a47',1,w*.78,0,w*.6,h*.58)})
 }
 let backX=bike?36:4-far*.69;
 sleeve(7,-137+u,backX*.57,-110+u,9,true);sleeve(backX*.57,-110+u,backX,bike?-105:-82+u,7,true);
 ov(backX,bike?-105:-81+u,5,5,skin);
 let nearX=leg(true);
 at(0,u,1,()=>{
 at(step?step.head.x-step.x:6+1.6*si(gait*tau)*(1-rest),-151,1,()=>face(bike,rest));
 coat(bike,cloth);
 const x=step?step.arms[0].wx-step.x:2-nearX*.31,y=-81-Math.abs(x)*.16;
 const elbow=x*.47-7;
 sleeve(-4,-135,elbow,-108,9);sleeve(elbow,-108,x,y,7.8);
 ov(x+1,y+4,4.1,5.4,ramp(x-3,y,x+4,y,'#563726','#aa6848','#c98e61'));line('#543124',.9,x-1,y+4,x+2,y+7);
 line('#271f1a',2.4,x-5,y-1,x+5,y-1);
 line(cloth[3],.8,x-5,y-3,x+4,y-2);
 if(!bike)at(x,y+5,.92,()=>{
 c.rotate(.04+.14*si(gait*tau-1.6)*(1-rest));kraft()
 })
 })
 },s)
}

function picture(take,t,marked=false,point=null){
 if(walkStage&&Object.hasOwn(walkSeconds,take))return walkStage.render(c,take,t,false,marked?1:0);
 const sat=take[0]==='s',name=sat?'emptySat':'emptyMon';
 function action(){
 const halt=take.endsWith('Halt'),intro=take.endsWith('Intro'),pass=take.endsWith('Pass'),e=unit(t/.82),slow=1-(1-e)**2;
 c.save();
 c.beginPath();c.rect(0,0,960,540);
 // Fixed foreground objects between the viewer and the sidewalk.
 c.rect(132,28,10,290);
 if(sat){
 c.moveTo(960,136);c.lineTo(881,145);c.lineTo(866,153);c.lineTo(852,210);c.lineTo(846,271);c.lineTo(853,281);c.lineTo(884,285);c.lineTo(886,294);c.lineTo(960,294);c.closePath()
 }else{
 c.moveTo(0,131);c.lineTo(23,180);c.lineTo(76,318);c.lineTo(88,347);c.lineTo(0,347);c.closePath()
 }
 c.clip('evenodd');
 let sec=intro?t*(sat?2.2:1.97):(sat?2.2:1.97)+(pass?t*(sat?4.47:3.65):halt?t*1.65:(sat?4.47:3.65)+t*(sat?3.32:3.01));
 breeze(sec,sat);
 if(!sat){
 if(take==='mStop'||take==='mYield'){
 const brake=take==='mStop',time=unit(t/.77),d=brake?(.29*20.8+(1-(1-time)**2)*3.9):t*20.8;
 motor(-13.04+d,12.85,pi/2,d,1,brake&&t>.08,false,0,1)
 }else if(take==='mTraffic'){
 for(let j=0;j<2;j++){
 let q=-13.04+.29*20.8+(t*2.85-j*1.04)*10.9;
 if(q>-14&&q<12)motor(q,12.85,pi/2,q,j+1,false,false,0,1)
 }}
 let d=intro?261*t:261+(halt?89*slow:pass?470*t:470+388*t);
 if(take==='mIntro'||take==='mPass'||take==='mHalt')walker(17+d,316,1,false,d,halt?ease((t-.39)*1.95):0)
 }else{
 const m=bikeMotion(take,t);
 if(m.x>-118)walker(m.x,310,m.scale,true,m.wheel,m.step.look,m.step)
 }
 c.restore();
 if(!sat&&marked){
  c.save();c.setLineDash([12,10]);
  for(const [color,w] of [['#172b2bc4',7],['#ffefc0',3]]){line(color,w,290,316,672,316);line(color,w,480,399,480,260)}
  c.restore();ring(480,316,42)
 }
 if(sat){
 const d=intro?-1.42*(1-t)**2:halt?1.65*ease(unit(t/.79)):0,angle=.083;
 motor(-1.29+d*si(angle),6.96+d*co(angle),angle,d,0,!halt||t>.48||t===0);
 if(point)ring(...point,24);
 if(marked){
 c.save();c.setLineDash([12,10]);
 for(const [color,w] of [['#172b2bc4',7],['#ffefc0',3]]){line(color,w,656,311,328,311);line(color,w,339,377,398,266)}
 c.restore();ring(375,311,26)
 }
 }
 }
 if(typeof films!=='undefined'){c.drawImage(films[name],0,0,960,540);action()}else still(name,action)
}

Object.assign(alt,{
 emptyMon:'Мокрый выезд со двора из машины отца. За тротуаром дорога, напротив рыжие ворота.',
 mon:'Мужчина с бумажным пакетом идёт слева направо по тротуару перед машиной.',
 passed:'Мужчина уже справа. Он прошёл мимо, не меняя шага.',
 halt:'Мужчина остановился, повернулся и смотрит на водителя.',
 return:'Отец у руля. Макс смотрит на телефон у себя на коленях.',
 sat:'Вид от подъезда. Справа к выезду подходит человек и ведёт велосипед. Серебристый универсал перед тротуаром.',
 haltBike:'Универсал подался вперёд. Человек остановился и придерживает велосипед.',
 passedBike:'Универсал ждёт. Человек с велосипедом проходит мимо фонаря слева.',
 emptySat:'Пустой выезд из двора. Справа остался припаркованный фургон.'
});
let walkStage=null;
function startWalk(){
 if(walkStage)return approach();
 const names=Object.keys(walkArt);
 warm(...names);
 view('Понедельник   /   В машине','У выезда','emptyMon','Отец сбавляет скорость.');
 const ticket=stamp;
 // Start the clock only after both views are ready. Keep RC3 as the
 // fallback if a texture is unavailable, including offline on a partial cache.
 Promise.all(names.map(name=>paintings[name].decode())).then(()=>{
  if(ticket!==stamp||controller.signal.aborted)return;
  walkStage=createWalkStage(paintings,(width,height)=>Object.assign(document.createElement('canvas'),{width,height}))
 }).catch(()=>{ /* The existing picture and plan renderers remain available. */ })
 .then(()=>{if(ticket===stamp&&dialog.open&&!controller.signal.aborted)approach()})
}
function approach(){
 view('Понедельник   /   В машине','У выезда',t=>picture('mIntro',t),'Отец сбавляет скорость.',true,alt.mon,true);
 play(walkSeconds.mIntro*1000,t=>picture('mIntro',t),()=>miniStep('walk'),walkStage?'mIntro':'approach')
}
function askMon(){
 view('Понедельник   /   На месте водителя','Что сделаешь сейчас?',()=>picture('mIntro',1),'Мужчина с пакетом идёт по тротуару поперёк выезда.',true,alt.mon,false,true);
 btn('Медленно подам машину на тротуар',()=>tryMon(false));btn('Подожду перед тротуаром',()=>tryMon(true));ghost('Посмотреть ещё раз',approach)
}
function tryMon(ok,real=false){
 if(!real){options.mark(1,ok);options.onWalk(ok)}
 const take=ok?'mPass':'mHalt',draw=t=>picture(take,t);
 view(real&&ok?'Понедельник   /   Как было':'Твой вариант   /   Из машины',ok?'Ждём':'Двигаемся вперёд',draw,ok?'Посмотри, как идёт мужчина.':'Что произойдёт с его шагом?',true,alt.mon);
 play(walkSeconds[take]*1000,draw,()=>monEffect(ok,real),walkStage?take:ok?'walk':'short')
}
function monEffect(ok,example=false){
 const line=ok?'Отец подождал перед тротуаром. Мужчина прошёл, не меняя шага.':'Из-за капота мужчина прервал шаг. Ему уже помешали.';
 const overhead=()=>walkStage?walkStage.render(c,ok?'mPass':'mHalt',ok?.37:1,true,1):plan(ok?.37:1,'walk',!ok,true);
 view('Понедельник   /   Вид сверху',ok?'Он не сбился с шага':'Он остановился',overhead,line+'|'+fact(refRule)+law,true,'Пути машины и пешехода пересекаются на тротуаре.',true);
 if(!example)verdict(ok)
 if(ok)go('Вернуться к поездке',done);
 else {go('Посмотреть, как поступил отец',()=>tryMon(true,true));ghost('Решить ещё раз',rewMon)}
 reviewLink('walk',ok?0:1,()=>monEffect(ok,example));
 if(ok)variantLink('walk',()=>monEffect(ok,example));
 ghost('Повторить движение',()=>tryMon(ok,true))
}
function rewMon(){
 const draw=t=>picture('mHalt',1-t);view('Понедельник   /   Повтор','Перед тротуаром',draw,'',true,alt.mon);play(690,draw,askMon)
}
function talk(){
 view('Понедельник   /   В машине','','return','— Успеть-то мы бы успели, — сказал отец. — Только ему пришлось бы тормозить.',false,'Отец за рулём, Макс рядом.',true);
 go('Продолжить чтение',done);variantLink('car',talk)
}
function satStart(){
 warm('sat','passedBike','haltBike','emptySat','wagon','court');
 view('Суббота   /   У подъезда','Взгляд Макса',t=>picture('sIntro',t),'Универсал медленно покатился к выезду.',true,alt.sat,true);
 play(2200,t=>picture('sIntro',t),askSat,'bike')
}
function askSat(){
 view('Суббота   /   Последний выезд','Кто перед машиной?',()=>picture('sIntro',1),'Человек катит велосипед за руль. Какую роль он сейчас выполняет по ПДД?',true,alt.sat);
 function role(ok){
  options.mark(0,ok);
  if(ok)return findSat();
  view('Суббота   /   Последний выезд','Присмотрись к ногам',()=>picture('sIntro',1),'Он идёт по тротуару, держась за руль. По ПДД человек, который ведёт велосипед, считается пешеходом.|'+ruleCard('1.2','bike'),true,alt.sat);
  verdict(false)
  go('К выезду',findSat);ghost('Ответить ещё раз',askSat)
 }
 btn('К велосипедистам',()=>role(false));btn('К пешеходам',()=>role(true))
}
function findSat(){
 view('Суббота   /   У подъезда','Путь через выезд',()=>spotSat(true),'До машины ещё несколько шагов. Андрей собирается повернуть направо. Как ему проехать через тротуар?',true,alt.sat);
 btn('Подождать перед тротуаром',()=>satChoice(true));btn('Медленно выехать первым',()=>satChoice(false))
}
function satChoice(ok){
 options.mark(1,ok);
 if(ok)satSafe();
 else satHalt(false)
}
function satHalt(compare){
 const draw=t=>picture('sHalt',t);
 view(compare?'Суббота   /   Другой вариант':'Суббота   /   Твой выбор','Машина тронулась',draw,'Следи за передним колесом велосипеда.',true,alt.sat);
 play(1650,draw,()=>haltResult(compare),'short')
}
function haltResult(compare){
  view('Суббота   /   Вид сверху','Колесо остановилось',()=>bikePlan(1,true),'Машина перекрыла путь. Человек придержал велосипед перед капотом.|'+fact('Тот, кто ведёт велосипед, считается пешеходом. Андрей должен был ему уступить.')+law,true,'Человек с велосипедом остановился перед машиной.');
  if(!compare)verdict(false)
  if(compare)go('Вернуться к своему решению',()=>satResult(false));
  else {go('Посмотреть, как поступил Андрей',()=>satSafe(true));ghost('Решить ещё раз',findSat)}
  reviewLink('bike',1,()=>haltResult(compare))
}
function satSafe(example=false){
 const draw=t=>picture('sPass',t);
 view(example?'Суббота   /   Как было':'Суббота   /   Твой выбор','Андрей подождал',draw,'Машина стоит перед тротуаром.',true,alt.sat);
 play(4470,draw,()=>satResult(example),'wheels')
}
function satResult(example){
 view('Суббота   /   У подъезда','Человек прошёл',skipMotion?'passedBike':()=>picture('sPass',1),'Андрей дождался, пока человек с велосипедом пройдёт.|'+fact('Человек ведёт велосипед пешком. На выезде Андрей уступил ему, и тому не пришлось останавливаться.')+law,true,alt.passedBike);
 if(!example)verdict(true)
 go('Проводить машину',depart);
 if(!example)ghost('А если бы Андрей выехал первым?',()=>satHalt(true));
 reviewLink('bike',0,()=>satResult(example));variantLink('bike',()=>satResult(example));
 ghost('Посмотреть ещё раз',()=>satSafe(example))
}
function depart(){
 view('Суббота   /   У подъезда','','emptySat','Универсал скрылся за углом.',false,'',true);
 go('Вернуться к Антону',done)
}

// The same uncontrolled crossing, viewed from the pavement and the left lane.
function metroBackdrop(driver){
 cached(driver?'mStreetD':'mStreetP',()=>{
  box(0,0,960,540,linear(0,255,'#83979d','#ffe3b9'));
  for(let i=0;i<6;i++)house(i*185-45,24+random()*84,185,193,['#b7a990','#937966','#8a9592'][i%3],28);
  for(let i=0;i<13;i++)tree(i*91-40,230,.38+random()*.46);
  box(0,0,960,222,linear(0,224,'#ffd9a32e','#d1d1b377'));
  box(0,221,960,319,linear(221,540,'#848889','#424b50','#303838'));
  if(driver){
   poly('#ab967d',0,221,396,221,0,526);poly('#b29c81',437,221,960,221,960,356);
   line('#e3d3b6',6,0,526,396,221);line('#d4c6a9',6,437,221,960,356);
   for(let x of [58,196,835,947])tree(x,264,.91);
  }else{
   poly('#c0b49c',0,220,960,220,960,258,0,234);
   line('#efe2c8',4,0,234,960,258);
   poly('#867969',0,376,960,526,960,540,0,540);
   line('#d2c2a3',10,0,376,960,526);
   for(let i=0;i<8;i++)line('#393b396b',2,i*140,378+i*22,i*140-158,540);
   for(let i=0;i<8;i++)poly('#e3dcc7',538-i*25,248+i*29,620+i*34,250+i*31,635+i*34,266+i*32,524-i*25,263+i*29);
   line('#f5eaceaa',3,0,292,191,303);line('#f5eaceaa',3,259,307,420,317);
  }
  for(let j=0;j<1150;j++){let x=random()*960,y=226+random()*312;line(random()<.5?'#151d2422':'#ffedcd1c',.4+random()*1.7,x,y,x+random()*34,y)}
  for(let i=0;i<260;i++){let x=random()*960,y=240+random()*285;if(driver?Math.abs(x-480)>100+y*.55:y>396+x*.155)ov(x,y,1+random()*5,2,['#bd692b','#e6af47','#ffc977'][i%3],random()*3)}
  grit(4000)
 })
}
function zebraSign(x,y,s){
 at(x,y,s,()=>{
  box(-4,-189,8,189,'#434e4b');box(-2,-189,2,188,'#dad1bf');
  box(-44,-219,88,88,'#dcd95b',3);box(-39,-214,78,78,'#f8f6df',4);box(-36,-211,72,72,'#285d97',3);
  poly('#fdfaf0',0,-207,32,-145,-32,-145);
  for(let i=-2;i<3;i++)line('#203034',3,i*9,-150,i*9-2,-147);
  ov(5,-187,4,4,'#1f2729');line('#1f2729',5,4,-181,-2,-168);line('#1f2729',3,-11,-154,-2,-168,8,-155);line('#1f2729',3,-11,-171,0,-179,11,-170)
 })
}
function panelVan(rear){
 ov(1,1,145,16,'#111a1db0');
 for(let x of [-85,85])box(x-15,-55,30,57,'#12191a',8);
 for(let x of [-1,1])at(0,0,x,()=>{line('#242a2c',7,104,-115,130,-124);box(120,-148,21,39,'#272d30',6)},1);
 const shell=linear(-226,-15,'#fff3d4','#c9c7bc','#918f86');
 shape('M-110 -37 L-107 -155 Q-102 -213 -91 -222 Q0 -236 91 -222 Q102 -213 107 -155 L110 -37 Q110 -16 97 -16 L-97 -16 Q-110 -16 -110 -37',shell);
 if(rear){
  for(let i of [-1,1])at(0,0,i,()=>{
   box(4,-209,86,159,'#6f736d',8);box(6,-207,82,154,shell,7);
   box(11,-201,71,77,'#adafa8',6);box(13,-200,68,73,'#c7c6bb',5);
   box(11,-93,22,6,'#333b3d',3);
   box(93,-110,13,72,'#761e14',4);box(94,-101,11,26,'#ff5531',3);box(94,-70,11,9,'#fcddad');light(98,-90,26,'#ff512da0')
  },1);
  box(-25,-219,50,5,'#ff5432');
 }else{
  shape('M-95 -111 L-83 -180 Q0 -187 83 -180 L95 -111 Z',linear(-185,-110,'#79898a','#303e42','#242b2b'));
  poly('#f3e3b82a',-80,-179,56,-181,-38,-113,-92,-113);
  ov(48,-143,13,16,'#202829');ov(48,-119,26,13,'#202829');
  line('#182328',3,-84,-113,-23,-120);line('#182328',3,1,-113,75,-120);
  box(-60,-84,120,44,'#1d2526',11);
  for(let i=0;i<5;i++)line('#747b76',2,-55,-77+7*i,55,-77+7*i);
  for(let x of [-1,1])at(0,0,x,()=>{poly('#ffefbb',61,-81,104,-95,99,-65,67,-64);light(82,-76,39,'#ffdc87c9')},1)
 }
 box(-111,-39,222,23,'#272d2c',8);box(-29,-46,58,14,'#efe8d6',2);line('#333b39',2,-22,-39,16,-39);
}
function pavement(t){
 metroBackdrop(false);
 zebraSign(703,249,.79);
 const z=ease(t);
 at(229+52*z,365+20*z,.84+.14*z,()=>{
  // The passenger side recedes to the left along the kerb.
  ov(-78,-8,176,19,'#111a1d99');
  poly(linear(-228,-8,'#dedace','#98998e','#676c65'),-60,-225,-222,-190,-229,-52,-65,-15);
  poly('#565952',-227,-70,-66,-42,-67,-15,-229,-49);
  poly('#2f4040',-95,-179,-118,-172,-119,-118,-81,-111);
  poly('#6b7875',-97,-177,-115,-171,-115,-141,-90,-149);
  line('#61615b',2,-125,-195,-127,-45);line('#696c65',2,-206,-169,-132,-182,-133,-108,-206,-114,-206,-169);
  line('#eee9d897',3,-222,-190,-61,-225);
  line('#2c3334',5,-117,-98,-106,-97);
  for(const [x,y,r] of [[-195,-56,20],[-93,-31,28]]){
   ov(x,y,r*.54,r,'#172020');ov(x,y,r*.36,r*.68,'#84847a');ov(x,y,r*.22,r*.48,'#484e49')
  }
  at(0,0,.68,()=>panelVan(false),1)
 });
 for(let i=0;i<7;i++)line('#ffd79544',2,235+i*4,396+i*2,264+i*3,398+i*2);
}
function windshield(distance){
 metroBackdrop(true);
 const d=distance;
 // Project markings on the road plane. Camera height 1.35 m.
 let xy=(x,z)=>[406+630*(x+1.75)/(z+d),213+850/(z+d)];
 for(let i=0;i<10;i++){
  const x=-3.48+i*.7;
  poly('#efe7d2',...xy(x,0),...xy(x+.38,0),...xy(x+.38,4),...xy(x,4))
 }
 for(let z of [5,10,15,-5,-10,-15])if(z+d>1)line('#ede1cb',Math.max(1,29/(z+d)),...xy(0,z),...xy(0,z+2));
 const [x,y]=xy(-4,4);zebraSign(x,y,4.7/(d+4));
 const [u,v]=xy(4,0);zebraSign(u,v,4.7/d);
 if(d>6.5){const [a,b]=xy(1.75,-6);at(a,b,5.9/(d-6),()=>panelVan(true))}
 shape('M0 427 Q400 378 960 425 L960 540 H0 Z',linear(405,540,'#344042','#141c1e','#101617'));
 shape('M0 0 L70 0 L184 415 L0 452 Z',linear(0,430,'#363838','#1d2323'));line('#c9b492',6,73,0,184,403);
 shape('M0 540 Q214 233 468 540', '#101414',32);shape('M0 528 Q214 228 463 532','#725c46',4);
 box(628,-20,273,81,'#1b2323',22);box(640,-16,248,66,linear(0,54,'#b3afa2','#536368'),13);
 line('#141b1c',7,507,404,807,399);line('#141b1c',5,634,407,892,423)
}
const metroPlan=crossingStage({context:()=>c,box,ov,poly,line,at,light,linear,cached,random,grit,roadCar,roadPerson});
function cafePlan(i,t,answer){
 const m=cafeFrame(i,t,answer),x=m.drive;
 plate('court',art=>{
  cached('cafePlan'+i+!!art,()=>{
   if(art){
    c.drawImage(art,0,0,1672,383,0,0,960,300);
    c.drawImage(art,0,383,1672,155,0,300,960,240);
    c.drawImage(art,578,552,514,380,x-135,366,270,174)
   }else{
    box(0,0,960,540,'#41474a');box(0,300,960,240,'#988877');box(x-135,366,270,174,'#41474a')
   }
   for(let j=0;j<960;j+=165)line('#ede3cba6',5,j,145,j+84,145);
   box(0,302,960,64,'#894738d4');
   for(const y of [305,363])for(let j=0;j<960;j+=34)box(j,y,21,3,'#ece2c9');
   for(const side of [-1,1])line('#e0ceaf',4,x+side*135,366,x+side*135,540)
  });
  c.save();c.setLineDash([12,10]);
  for(const [color,width] of [['#172b2bc4',7],['#ffefc0',3]]){
   line(color,width,56,i?220:334,904,i?220:334);
   c.beginPath();c.strokeStyle=color;c.lineWidth=width;
   if(i){c.moveTo(x,470);c.lineTo(x,180)}
   else{c.moveTo(364,220);c.arc(x-126,346,126,-pi/2,0);c.lineTo(x,506)}
   c.stroke()
  }
  c.restore();
  if(i){
   at(m.streetX,220,1.57,()=>roadCar(0,0,pi/2,1,answer===false&&t>0),1.37);
   at(x,m.nose+123,1.36,()=>roadCar(0,0,0,0,answer!==false),1.5);
   if(answer===false&&t>.35)ring(m.streetX+128,251,23)
  }else{
   at(m.x,m.y,1.45,()=>{c.rotate(m.angle);metroPlan.vehicle(0,m.waiting,false,0)});
   // A plan symbol for a mounted rider, centred on the two wheels.
   at(m.riderX,334,1,()=>{
    line('#111d22',9,-83,0,83,0);line('#dcb365',4,-33,0,48,0);
    line('#17252d',5,34,-19,34,19);
    for(const side of [-1,1])line('#1a583f',10,0,side*13,34,side*17);
    box(-25,-17,40,34,'#1d6b52',9);box(-32,-15,21,30,'#263f3a',5);
    ov(14,0,14,13,'#ec8b33');line('#643c28',2,9,-10,12,10)
   });
   if(m.stopped&&t>.55)ring(m.riderX+84,334,23)
  }
 })
}
function blindPlan(i,t,answer,action){
 const m=blindFrame(i,t,answer,action),v=parkedVan;
 plate('court',art=>{
  if(art){
   c.drawImage(art,0,383,1672,155,0,0,960,v.far);
   c.drawImage(art,0,98,1672,284,0,v.far,960,540-v.far)
  }else{
   box(0,0,960,v.far,'#928473');box(0,v.far,960,540-v.far,'#45484b')
  }
  line('#c5b99d',5,0,v.far,960,v.far);
  for(let x=0;x<960;x+=170)line('#ede3cba6',5,x,488,x+85,488);
  // Tangents from the driver's eye to the two limiting corners of the van.
  const backY=m.eyeX<v.rear?v.far:v.near;
  const edge=m.eyeX+(v.rear-m.eyeX)*m.eyeY/(m.eyeY-backY);
  poly('#ffb34455',edge,0,960,0,960,m.sightY(960),v.front,v.near,v.rear,v.near,v.rear,backY);
  c.save();c.setLineDash([12,8]);
  line('#ffcd75',3,m.eyeX,m.eyeY,v.front,v.near,960,m.sightY(960));
  line('#ffcd75',3,m.eyeX,m.eyeY,v.rear,backY,edge,0);c.restore();
  at(v.front,(v.far+v.near)/2,(v.front-v.rear)/191,()=>metroPlan.van(0,0),(v.near-v.far)/78);
  at(m.car,395,148/82,()=>metroPlan.vehicle(0,!!i&&answer===true,false,0),1.53);
  ov(m.eyeX,m.eyeY,7,7,'#ffe0a2');
  light(v.front,v.near,26,'#ffb537c4');ov(v.front,v.near,5,5,'#ffda84');
  if(m.revealed){
   c.save();c.setLineDash([8,8]);c.beginPath();
   for(let j=0;j<=30;j++){
    const point=blindFrame(0,j/30,true);
    c.lineTo(point.childX,point.childY)
   }
   c.lineTo(m.childX,m.childY);c.strokeStyle='#ffdb90';c.lineWidth=3;c.stroke();c.restore()
  }
  if(m.revealed)at(m.childX,m.childY,1.16,()=>{
   c.rotate(Math.PI/2);
   const step=12*si(m.phase);
   stampOval(4,4,34,26,'#10100fd4');
   for(const side of [-1,1]){
    line('#25384b',10,0,side*6,step*side,side*8);
    line('#ef942d',9,0,side*13,-step*side,side*18)
   }
   ov(0,0,13,18,'#ee962a');ov(6,0,10,10,'#da9a68');ov(1,0,11,11,'#223f53')
  });
  ov(m.ballX,m.ballY,11,11,'#ec642b');ov(m.ballX-3,m.ballY-4,4,4,'#ffd3a0');
  if(i&&answer!==null&&t>.6){
   const nose=m.childX-m.gap;
   line('#ffda84',4,nose,449,m.childX,449);
   for(const x of [nose,m.childX])line('#ffda84',4,x,440,x,458)
  }
 })
}
const curbDescription='С тротуара виден белый фургон слева от зебры. За ним не видно второй полосы. Напротив вход в метро.';
const driverDescription='За рулём синей машины. Впереди зебра. Справа горят стоп-сигналы белого фургона. Он закрывает правый тротуар.';
function metroView(driver){
 const name=driver?'metroWheel':'metroCurb',im=paintings[name];
 // Decode once. An old load event must never paint over a later question.
 let ready=false,last=0;
 function paint(t){
  last=t;
  if(im.complete&&im.naturalWidth){
   still(name,()=>streetWeather(c,t,driver));return
  }
  cached('fallback-'+name,()=>driver?windshield(15):pavement(1));
  streetWeather(c,t,driver);
  if(!ready&&!im.complete){
   ready=true;
   const frameStamp=stamp;
   im.addEventListener('load',()=>{
    if(stamp===frameStamp&&dialog.open)paint(last)
   },{once:true,signal:controller.signal})
  }
 }
 return paint
}
function metroIntro(ms,draw,next,replay,clip){
 play(ms,draw,()=>{
  const forward=go('К вопросу',next);
  if(!skipMotion)ghost('Посмотреть ещё раз',replay);
  if(!root.activeElement)forward.focus({preventScroll:true})
 },clip,'Пропустить движение')
}
function metroStart(){
 warm('metroCurb','metroWheel');
 const draw=metroView(false);
 view('Вторник   /   К метро','Перед переходом',draw,'До метро осталась одна улица. Слева у самой зебры остановился белый фургон.',false,curbDescription,true);
 metroIntro(1850,draw,askFoot,metroStart,'approach')
}
function askFoot(){
 const draw=metroView(false);
 view('К метро   /   1 из 2   ·   Макс','Можно идти?',()=>draw(1),'Здесь нет светофора. Из-за фургона Максу не видно второй полосы. Как поступишь на его месте?',false,curbDescription);
 btn('Выйти на зебру и проверить дальнюю полосу',()=>footChoice(false));
 btn('Остаться на тротуаре, пока не видны обе полосы',()=>footChoice(true))
}
function footChoice(ok){
 options.mark(0,ok);options.onMetro('foot',ok);
 const draw=t=>metroPlan(t,'foot',ok);
 const title=ok?'Макс ждёт':'Макс вышел на зебру';
 const result=ok?'Синяя машина показалась из-за фургона. Макс всё ещё на тротуаре. Теперь он видит, как она останавливается.':'Макс заметил синюю машину, когда уже вышел на дорогу. В этот раз водитель успел остановиться.';
 const desc=ok?'Макс остался на тротуаре. Синяя машина остановилась во второй полосе.':'Макс вышел в первую полосу вслепую. Во второй остановилась синяя машина.';
 view('К метро   /   Вид сверху',ok?title:'Шаг с тротуара',draw,'Макс в светлом круге. Янтарным отмечено то, что скрывает фургон.',false,'За белым фургоном к зебре приближается синяя машина.',true);
 play(metroDuration,draw,()=>{
  view('К метро   /   Вид сверху',title,()=>draw(1),result+'|'+fact('Прежде чем выйти, оцени расстояние до машин и их скорость. Если обзор закрыт, подожди, пока сможешь убедиться, что идти безопасно.')+ruleCard('4.5'),false,desc);
  verdict(ok)
  go('За руль синей машины',driverStart);ghost('Решить ещё раз',askFoot)
 },'stop')
}
function driverStart(){
 const draw=metroView(true);
 view('Несколькими секундами раньше','Теперь ты за рулём',draw,'Вернёмся к началу. Макс ещё на тротуаре. Ты едешь в левой полосе. Справа у фургона загорелись стоп-сигналы.',false,driverDescription,true);
 metroIntro(1900,draw,askDriver,driverStart,'wheels')
}
function askDriver(){
 const draw=metroView(true);
 view('К метро   /   2 из 2   ·   Водитель','Как проедешь переход?',()=>draw(1),'Обе полосы ведут в одну сторону. Справа перед зеброй остановился фургон. За ним никого не видно.',false,driverDescription);
 btn('Снижу скорость или остановлюсь перед зеброй',()=>driverChoice(true));
 btn('Сохраню скорость, пока не вижу пешехода',()=>driverChoice(false))
}
function driverChoice(ok,replay=false){
 if(!replay){options.mark(1,ok);options.onMetro('driver',ok)}
 const draw=t=>metroPlan(t,'driver',ok);
 const title=ok?'Остановились до зебры':'Машина миновала зебру';
 const result=ok?'Ты остановился до перехода. Макс всё это время стоял за фургоном.':'Ты проехал переход без замедления. Макс остался на тротуаре. Даже если его не видно, сохранить скорость здесь нельзя.';
 const desc=ok?'Синяя машина остановилась перед зеброй. Макс на тротуаре.':'Синяя машина за переходом. Макс по-прежнему на тротуаре.';
 view('К метро   /   Вид сверху',ok?'Плавное торможение':'Без замедления',draw,'Следи за синей машиной. В светлом круге — Макс.',false,'Синяя машина приближается к переходу по соседней полосе.',true);
 play(metroDuration,draw,()=>{
  view('К метро   /   Разбор',title,()=>draw(1),result+'|'+fact('Перед нерегулируемым переходом остановилась или замедлилась попутная машина? Тоже снизь скорость или остановись. Уступи людям, которые переходят дорогу или уже ступили на неё, чтобы перейти.')+ruleCard('14.1–14.2'),false,desc);
  verdict(ok)
  metroExit();
  if(!ok)ghost('Попробовать ещё раз',askDriver);
  if(ok&&options.test)btn('Задача о переходе в другой полосе',metroTransfer);
  ghost('Сравнить оба варианта',()=>compareMetro(ok))
 },ok?'stop':'pass')
}
function metroExit(){
 go(options.test?'К дорожным сценам':'Продолжить путь к метро',done)
}
function metroTransfer(){
 view('К метро   /   Проверка',options.transfer.title,null,options.transfer.purpose+'|'+options.transfer.prompt);
 for(const [label,correct,reason] of options.transfer.choices)btn(label,()=>{
  view('К метро   /   Проверка',correct?'Верно':'Сохранять скорость нельзя',null,[reason,options.transfer.explanation,ruleCard('14.1–14.2')].filter(Boolean).join('|'));
  verdict(correct)
  go('К дорожным сценам',done)
 })
}
function compareMetro(ok){
 const draw=t=>metroPlan(t,'compare',true);
 view('К метро   /   Сравнение','Один и тот же момент',()=>draw(1),'Синяя машина тормозит. Пунктир показывает, где она была бы с прежней скоростью.',false,'Два положения одной машины. С торможением она осталась перед зеброй, без торможения проехала переход.');
 const controls=document.createElement('div');
 controls.className='metro-time';
 controls.innerHTML='<label for="metro-seek">Сравни движение</label><span aria-hidden="true"></span><input id="metro-seek" type="range" min="0" max="100" step="1" value="100">';
 $('copy').before(controls);
 const input=controls.querySelector('input'),elapsed=controls.querySelector('span');
 function seek(){
  const t=Number(input.value)/100, time=(t*metroDuration/1000).toFixed(2).replace('.',',')+' с';
  elapsed.textContent=time;
  const {coast}=positions(t);
  const mark=coast+road.halfCar<road.zebra?'до перехода':coast-road.halfCar>road.far?'за переходом':'на переходе';
  input.setAttribute('aria-valuetext',time+(t?', с торможением до перехода, без торможения '+mark:', машины в одной точке'));
  draw(t)
 }
 input.oninput=seek;seek();
 metroExit();
 ghost(ok?'Повторить торможение':'Решить ещё раз',ok?()=>driverChoice(true,true):askDriver)
}
// Short scenes reuse the same draw, playback and answer pipeline.
// Cues are drawn in the same coordinate system as the full, uncropped illustrations.
// The same coordinates drive hit testing, the question and its explanation.
// Choice indexes follow the original words (curb, wheels, outer edge).
const photoPoints=[
 {number:1,choice:2,x:873,y:246,label:'Граница дороги'},
 {number:2,choice:0,x:91,y:319,label:'Тротуар у бордюра'},
 {number:3,choice:1,x:476,y:368,label:'Проезжая часть'}
]
function photoMarkers(selected,correct,explain=false){
 const key=document.createElement('ol')
 key.className='photo-key'
 key.setAttribute('aria-label','Разбор меток на фотографии')
 for(const point of photoPoints){
  const chosen=point.choice===selected,right=point.choice===correct
  const badge=document.createElement('span')
  badge.className='photo-number'+(chosen?' selected':'')+(right?' correct':'')
  badge.textContent=point.number
  if(explain){
   const item=document.createElement('li'),label=document.createElement('span')
   label.textContent=point.label
   item.append(badge.cloneNode(true),label)
   if(chosen||right){
    const tag=document.createElement('b')
    tag.textContent=chosen?(right?'Твой ответ верный':'Твой ответ'):'Верный ответ'
    item.append(tag)
   }
   key.append(item)
  }
  badge.style.left=point.x/960*100+'%';badge.style.top=point.y/540*100+'%'
  badge.setAttribute('aria-hidden','true')
  $('media').append(badge)
 }
 if(explain)$('copy').prepend(key)
}
function photoFrame(t,reveal){
 still('listing',()=>{
  if(!reveal)return
  const edge=247,curb=318
  c.save()
  c.beginPath();c.rect(0,0,960*ease(t),540);c.clip()
  // Keep the car, wheels and the centre of the photo unobscured.
  for(const [x,w] of [[0,168],[802,158]]){
   box(x,edge,w,curb-edge,'#ffc66680')
   line('#ffdc8a',5,x,edge,x+w,edge)
   line('#fff0ce',2,x,curb,x+w,curb)
  }
  box(0,382,960,158,'#4994a663')
  c.restore()
 })
}
function courtyardFrame(i,t,reveal){
 still('courtyard',()=>{
  const x=i?741:249,y=i?295:318,rx=i?151:96,ry=i?148:174;
  c.save();
  const g=c.createRadialGradient(x,y,rx*.74,x,y,465);
  g.addColorStop(0,'#05141100');g.addColorStop(1,'#0415107a');
  box(0,0,960,540,g);
  if(reveal){
   const z=ease(t);
   c.beginPath();c.ellipse(x,y,rx,ry,0,-pi/2,-pi/2+z*tau);
   c.lineWidth=8;c.strokeStyle='#1b302c99';c.stroke();c.lineWidth=4;c.strokeStyle='#ffe2a3';c.stroke();
   if(z>.62) {
    c.globalAlpha=(z-.62)/.38;
    const px=i?501:364,py=i?369:418;
    box(px-105,py,210,56,'#122923ee',10);
    c.textAlign='center';text2('Пешеход',px,py+38,32,'#fff8df','Arial',700)
   }
  }
  c.restore()
 })
}
// Practice, scrubbing and changing the viewpoint never write to the score.
function variantLink(id,back){
 const item=variants[id];
 if(!item)return;
 const [title,prompt,answers,correct,why,rule,context]=item;
 const open=()=>{
  view('Другая ситуация   /   Без оценки',title,null,prompt);
  answers.forEach((text,n)=>btn(text,()=>{
   view('Другая ситуация   /   Разбор',n===correct?'Верно':'Что изменилось',null,prompt+'|Выбрано — '+text+'.|'+fact(why)+ruleCard(rule,context));
   verdict(n===correct)
   go('К основной сцене',back);
   if(n!==correct)ghost('Решить ещё раз',open)
  }));
  ghost('К основной сцене',back)
 };
 ghost('А если изменить условия?',open)
}
function reviewLink(key,selected,back){
 const take=takes[key];
 if(!take)return;
 const {title,choices}=take;
 ghost('Разобрать по кадрам',()=>{
  let index=selected,overhead=false;
  view('Сравнение   /   Без оценки',title,()=>{},'',false,title);
  const target=$('media').firstElementChild;
  const panel=$('copy'),rail=document.createElement('div'),choicesBar=document.createElement('div');
  rail.className='metro-time';
  rail.innerHTML='<label for="scene-time">Движение по кадрам</label><span aria-hidden="true"></span><input id="scene-time" type="range" min="0" max="100" step="1" value="100">';
  panel.removeAttribute('aria-live');
  panel.append(rail,choicesBar);
  choicesBar.className='take-buttons';
  choicesBar.setAttribute('role','group');choicesBar.setAttribute('aria-label','Вариант движения');
  const range=rail.querySelector('input'),time=rail.querySelector('span');
  const caption=document.createElement('p');caption.className='take-caption';panel.append(caption);
  const announcement=document.createElement('span');announcement.className='take-status';announcement.setAttribute('role','status');panel.append(announcement);
  const buttons=choices.map(([name],i)=>btn(name,()=>{index=i;render();announcement.textContent=caption.textContent},'',choicesBar));
  if(key.startsWith('cafe')||key==='blind1'||key==='bike'||key==='walk'&&walkStage){
   const angle=btn('Вид сверху',()=>{
    overhead=!overhead;angle.textContent=overhead?({cafe0:'Из окна',cafe1:'Из машины',blind1:'Из машины',bike:'У подъезда'}[key]||'Из салона'):'Вид сверху';render()
   },'',choicesBar)
  }
  function render(){
   const {t,action,elapsed,caption:note}=takeAt(choices,index,range.valueAsNumber/100);
   const elapsedText=(elapsed/1000).toFixed(2).replace('.',',')+' с';
   time.textContent=elapsedText;
   caption.textContent=note;range.setAttribute('aria-valuetext',elapsedText+' · '+note);
   target.setAttribute('aria-label',overhead?'Вид сверху. '+note:note);
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)));
   if(overhead&&key.startsWith('cafe'))cafePlan(Number(key.at(-1)),t,action);
   else if(overhead&&key==='blind1')blindPlan(1,t,index===0,action);
   else if(overhead&&key==='bike')bikePlan(t,action==='sHalt');
   else if(overhead)walkStage.render(c,action,t,true,1);
   else if(key==='blind1')courseFrame('blind',1,t,index===0,action);
   else if(key.startsWith('cafe'))courseFrame('cafe',Number(key.at(-1)),t,action);
   else picture(action,t)
  }
  let start=range.value;
  range.onpointerdown=()=>{start=range.value};
  range.onpointercancel=()=>{range.value=start;render()};
  range.oninput=render;render();
  go('К разбору',back)
 })
}
function plate(name,render,layers=[]){
 const base=paintings[name],token=++paintSerial,target=c;
 // Fast local fallback. Late loads may repaint only the current frame.
 const paint=()=>render(base?.naturalWidth?base:null);
 paint();
 for(const key of [name,...layers]){
  const im=paintings[key];
  if(!im||im.complete)continue;
  if(!im.waiting){
   im.waiting=true;
   im.addEventListener('load',()=>im.redraw?.(),{once:true,signal:controller.signal})
  }
  im.redraw=()=>{if(token===paintSerial&&target===c&&dialog.open)paint()}
 }
}
const focusPrice='660 000 ₽';
function listingButton(){
 const open=document.createElement('button');
 open.type='button';
 open.className='open-listing';
 open.setAttribute('aria-haspopup','dialog');
 open.setAttribute('aria-label','Увеличить объявление Ford Focus II');
 open.innerHTML='<span>Увеличить</span>';
 $('media').append(open);
 open.onclick=()=>{
  const card=document.createElement('dialog');
  card.className='listing';
  card.setAttribute('aria-labelledby','listing-model');
  card.setAttribute('aria-describedby','listing-price');
  card.innerHTML=`
   <header>Объявление<button type="button" autofocus>Закрыть</button></header>
   <img alt="Серебристый универсал Ford Focus II у тротуара">
   <h2 id="listing-model">Ford Focus II</h2>
   <p class="price" id="listing-price">${focusPrice}</p>`;
  const image=card.querySelector('img');
  image.onerror=()=>{
   const fallback=document.createElement('p');
   fallback.className='no-photo';
   fallback.setAttribute('role','status');
   fallback.textContent='Фото недоступно. Серебристый универсал Ford Focus II.';
   image.replaceWith(fallback)
  };
  image.src=photos.listing;
  card.querySelector('button').onclick=()=>card.close();
  card.onclick=e=>{if(e.target===card)card.close()};
  card.onclose=()=>{
   card.remove();
   if(dialog.open&&open.isConnected)open.focus({preventScroll:true})
  };
  paperEl.append(card);
  card.showModal()
 }
}
function courseFrame(id,i,t,answer,action){
 const reveal=answer!==null;
 const u=reveal?ease(t):0;
 if(id==='yard')return courtyardFrame(i,t,reveal);
 if(id==='photo')return photoFrame(t,reveal);
 if(streetLayers[id])return plate('street',bg=>streetArt(c,id,i,t,answer,action,bg,id==='blind'&&i===1,paintings),streetLayers[id]);
 if(id==='owner'&&!reveal)return still('passenger');
 if(id==='walk'){
  if(!reveal)return picture('mIntro',1);
  // A highlighted path on the driver's view connects the decision to the overhead explanation.
  return picture('mIntro',1,true)
 }
 if(id==='belt'&&i===1){
  return plate('inside-the-focus',bg=>{
   if(!bg)return;
   fittedStill(bg);
   const {phone,listing}=paintings;
   if(!phone?.naturalWidth)return;
   const lift=answer===false?u:0,lower=answer===true?u:0;
   c.save();
   // The near shoulder and upper arm of Max occlude his forearm.
   c.clip(new Path2D('M0 0H840V290L748 298Q687 323 665 358L646 390L641 411'+
                    'Q624 420 624 453L604 470L588 511L574 540H0Z'));
   at(552-132*lift+20*lower,269-56*lift+369*lower,.425-.045*lower,()=>{
    c.rotate(.10-.29*lift-.57*lower);
    c.drawImage(phone,-262,-335);
    // High-contrast lettering within the existing bezel, in handset pixels.
    c.fillStyle='#fffcf2';
    c.fillRect(-82,-165,166,90);
    c.fillRect(-82,21,166,83);
    c.fillStyle='#0a1612';
    c.textAlign='center';
    c.font='700 44px Arial, sans-serif';
    c.fillText('Focus II',1,-105,156);
    if(listing?.naturalWidth)c.drawImage(listing,-83,-75,168,96);
    c.fillText(focusPrice,1,77,159)
   })
   c.restore()
  },['phone','listing'])
 }
 if(id==='belt'||id==='owner')return plate('latch',image=>beltFrame(image,u,answer))
}
function beltFrame(image,u,answer){
  cached('cloth',()=>{
   box(0,0,960,540,linear(0,540,'#141a1a','#544942','#171c1b'));
   for(let x of [-140,210,585,829]){
    at(x,0,1,()=>{
     c.rotate(.23);
     box(0,-265,329,945,linear(-120,610,'#181f20','#575552','#292d2c'),68);
     for(let j=0;j<3200;j++)box(9+random()*304,random()*880-230,1.7,3,random()>.5?'#e1cbaa20':'#0e111321');
     c.setLineDash([6,5]);line('#bbae8b99',2,14,-185,14,641);c.setLineDash([])
    })
   }
   light(110,40,526,'#ffb75155');grit(9500)
  });
  at(505,302,1,()=>{
   c.rotate(-.63);
   const offset=-146+(answer===false?0:153*u);
   if(image){
    // Both parts share the original 1.62× artwork scale. The slot hides the tongue.
    const k=1.62;
    c.scale(1/k,1/k);
    c.drawImage(image,0,550,704,410,-352,-40,704,410);
    c.drawImage(image,250,915,203,40,-102,366,203,310);
    c.beginPath();c.rect(-352,-1200,704,1228);c.clip();
    c.translate(-352,offset*k-354);
    c.drawImage(image,235,0,234,120,235,-600,234,601);
    c.drawImage(image,0,0,704,490,0,0,704,490);
    return
   }
   box(-64,138,128,292,'#101717',21);box(-52,166,104,309,'#2c3030',23);
   box(-94,-16,188,208,'#0b1114',38);box(-87,-11,174,197,linear(-8,173,'#676661','#21282a','#121819'),34);
   box(-81,-12,162,58,'#141819',16);
   box(-67,-1,134,48,'#070d0e',11);box(-66,45,132,83,linear(40,130,'#fb643b','#b6261e','#871815'),14);
   for(let i=0;i<4;i++)line('#690e1080',3,-45,72+i*9,45,72+i*9);
   at(0,offset,1,()=>{
    box(-43,-45,86,111,linear(-45,64,'#555f62','#d5d7cf','#8d9394'),9);
    box(-23,10,46,33,'#20282a',5);
    box(-120,-127,240,121,'#141819',29);
    box(-111,-121,222,107,linear(-120,-16,'#65635a','#242a2c'),24);
    box(-91,-103,182,52,'#0c1114',8);
    box(-73,-750,146,682,'#252828');
    for(let i=-69;i<=70;i+=3)line(i%2?'#8a877c77':'#101719a6',1.5,i,-750,i,-68);
    line('#d8b48477',3,-71,-750,-71,-70)
   });
   box(-78,39,156,9,'#171b1e',4)
  })
  if(answer&&u>.84)light(522,291,80,'#fbd9916c');
}
const mini={
 yard:[
 ['Антон захлопнул дверь','Ещё секунду назад Антон парковался. Теперь он идёт к подъезду с ключами в руке. Кто он сейчас по ПДД?',['Водитель','Пешеход'],1,'Ключи по-прежнему у Антона, но сейчас он идёт пешком. На тротуаре он пешеход.','1.2'],
 ['Курьер у дома','Курьер слез с велосипеда и катит его за руль. К кому его теперь приравнивают?',['К пешеходам','К велосипедистам','К пассажирам'],0,'Пока курьер управляет велосипедом, он велосипедист. Когда ведёт велосипед рядом с собой, его приравнивают к пешеходу.','1.2']],
 photo:[['Где заканчивается дорога?','Коснись номера на снимке. Где проходит граница дороги со стороны домов?',['2 · У бордюра, по краю проезжей части','3 · У колёс припаркованной машины','1 · По дальнему краю тротуара'],2,'Граница дороги со стороны домов проходит за тротуаром. При выезде со двора проверь, нет ли пешеходов, ещё до выезда на проезжую часть.','1.2']],
 belt:[
 ['Даже сзади?','До гаража пятнадцать минут. Представь, что Макс пересел назад. Ремень исправен. Нужно ли пристегнуться до выезда со стоянки?',['Да, до начала движения','Нет, сзади можно без ремня'],0,'Пристегнуться должен и задний пассажир. Водитель не должен везти непристёгнутого пассажира.','2.1.2, 5.1'],
 ['Объявление на экране','Представь, что вы уже едете. Отец спрашивает, сколько теперь стоит машина. Когда показать ему объявление?',['Поднести экран к рулю','Показать, как только загорится зелёный','Дождаться, когда отец припаркуется'],2,'Пассажиру запрещено отвлекать водителя от управления во время движения. Цену можно назвать вслух, если это не помешает ему вести машину.','5.2']],
 cafe:[
 ['Поворот во двор','Синяя машина поворачивает во двор. По велодорожке прямо едет курьер. Их пути пересекутся. Кто должен уступить?',['Велосипедист','Водитель машины'],1,'При повороте во двор водитель пересекает путь велосипедиста. Сначала нужно пропустить его.','8.3'],
 ['А если наоборот?','Теперь ты выезжаешь со двора. На улице слева машина. Антон говорит, что ты для неё помеха справа. Ты поедешь первым?',['Нет, пропускаем машину на улице','Да, мы справа'],0,'Выезд со двора не образует перекрёстка. При выезде с прилегающей территории нужно уступить тем, кто движется по дороге.','1.2, 8.3']],
 blind:[
 ['Что скрывает фургон?','Синяя машина едет вправо. На дорогу выкатился мяч. Коснись участка тротуара, который водитель пока не видит.',['Перед капотом синей машины','За фургоном, у дальнего края справа','Позади синей машины'],1,'За фургоном может быть человек. Выбирай скорость с учётом обзора, чтобы сохранять контроль над машиной.','10.1'],
 ['Секунда на решение','Из-за фургона выбежал ребёнок. Он бежит за мячом к полосе синей машины. Как действовать водителю?',['Снижать скорость вплоть до остановки','Только посигналить','Ускориться, пока он далеко'],0,'При обнаружении опасности водитель должен принять возможные меры к снижению скорости вплоть до остановки.','10.1']],
 owner:[['Перед стартом','Андрей пристегнулся. «Трогайся, я пока сумку уберу», — говорит жена. У неё ремень ещё не застёгнут. Можно ехать?',['Да, если ехать медленно по двору','Сначала должна пристегнуться пассажирка'],1,'Обязанности есть у обоих. Пассажирка пристёгивается, Андрей проверяет это до начала движения.','2.1.2, 5.1']],
 walk:[['Где пересекутся пути?','Коснись места, где путь мужчины с пакетом пересечётся с путём машины.',['На тротуаре перед машиной','На дальней полосе','За багажником'],0,'Тротуар продолжается поперёк выезда. Проверять нужно и его, и проезжую часть.','1.2, 8.3']]
};
function miniStep(id,i=0){
 const q=mini[id][i], [title,copy,choices,correct,why,rule]=q;
 const draw=(t,answer=null,action)=>courseFrame(id,i,t,answer,action);
 const description={
  yard:'Вечерний двор. Антон идёт от машины, курьер рядом с велосипедом держит его за руль.',
  photo:'Улица на фото. Метка 1 за тротуаром, 2 у бордюра, 3 у колёс автомобиля.',
  walk:'Слева перед капотом по тротуару идёт мужчина с пакетом.',
  cafe:i?'Вид из машины на выезде из двора. Рыжая машина едет слева.':'Вид из кафе. Машина пересекает путь велосипедиста при повороте направо.',
  blind:i?'Ребёнок бежит за мячом.':'Синяя машина едет слева, у тротуара стоит белый фургон. Впереди мяч.'
 }[id]||copy;
 const label=options.day+'   /   '+options.title+(mini[id].length>1?'   ·   '+(i+1)+' из 2':'');
 function angleButton(answer,action,normal){
  let top=false;
  const button=ghost('Вид сверху',()=>{
   top=!top;
   button.textContent=top?(i?'Из машины':'Из окна'):'Вид сверху';
   const canvas=$('media').firstElementChild;
   canvas.setAttribute('aria-label',top?(id==='cafe'?'Вид сверху. '+copy:'Вид сверху. Фургон закрывает часть тротуара. Ребёнок выходит из-за его переднего края.'):description);
   if(!top)normal();
   else if(id==='cafe')cafePlan(i,1,answer);
   else blindPlan(i,1,answer,action)
  })
 }
 view(label,title,()=>draw(0),copy,true,description,true);
 if(id==='belt'&&i===1)listingButton();
 const seenStamp=stamp;
 function choose(n,point){
  if(seenStamp!==stamp)return;
  const right=n===correct;
  options.mark(i,right);
  const key=id+i;
  const action=key==='blind1'?['brake','horn','accelerate'][n]:undefined;
  const outcome=({
   yard0:['Ключи в руке, а машина уже припаркована. Антон идёт по тротуару.','Антон оставил машину и идёт к подъезду.'],
   yard1:['Курьер идёт пешком, обе ноги на земле.','Курьер спешился. Посмотри, как он держит руль.','Курьер рядом с велосипедом. Его никто не везёт.'],
   photo0:['У метки 2 заканчивается проезжая часть. Тротуар за бордюром тоже входит в дорогу.','У метки 3 стоят колёса. Если машину убрать, граница дороги останется на том же месте.','Метка 1 стоит у внешнего края тротуара. Здесь заканчивается дорога.'],
   belt0:['Ремень защёлкнулся до того, как машина тронулась.','Макс остался без ремня. При резком торможении его ничто не удержит.'],
   belt1:['Экран перетягивает внимание отца на себя в момент движения.','Загорелся зелёный. Отец трогается, а перед глазами у него телефон.','Макс убрал телефон. Объявление подождёт до парковки.'],
   owner0:['Пассажирка ещё не пристегнулась. Даже во дворе начинать движение рано.','Андрей дождался щелчка второго ремня. Можно проверить обстановку перед выездом.'],
   blind1:['Машина остановилась. Между ребёнком и капотом осталось место.','Водитель подал сигнал, но скорость осталась прежней. Машина всё ещё движется.','Водитель нажал на газ. Кадр остановлен в момент, когда запаса места почти не осталось.'],
   cafe0:['Велосипедисту пришлось затормозить перед капотом.','Курьер проехал прямо. Только после этого машина повернула во двор.'],
   cafe1:['Машина слева проехала без помех.','Из-за твоего выезда водителю на улице пришлось затормозить.'],
   walk0:point?null:['Пути пересекаются на тротуаре перед капотом.','Мужчине не нужно выходить на дальнюю полосу. Он пересечёт выезд по тротуару.','Мужчина проходит перед капотом. За багажник он не заходит.'],
   blind0:point?null:['Участок перед капотом открыт взгляду водителя. Фургон закрывает тротуар справа.','Фургон закрывает участок тротуара, откуда может выбежать ребёнок.','Позади машины нет фургона. Он закрывает от водителя участок тротуара впереди справа.'],
  })[key]?.[n] || (right?'Ты заметил нужный участок.':id==='walk'?'В точке касания пути не пересекаются. Мужчина проходит по тротуару прямо перед капотом.':'Касание вне скрытой зоны. Фургон закрывает тротуар справа, за его дальним краем.');
  const show=t=>{
   draw(t,right,action);
   if(point&&!right&&t>.6&&id==='blind')ring(point[0],point[1],19)
  };
  const result=()=>{
   view(label,right?'Верно':'Что важно заметить',()=>show(1),outcome+'|'+fact(why)+ruleCard(rule,id),true,outcome);
   verdict(right)
   if(key==='belt1'&&!right)listingButton();
   if(id==='photo')photoMarkers(n,correct,true)
   if(mini[id][i+1])go('Дальше',()=>miniStep(id,i+1));
   else if(id==='walk')go('Решить за водителя',askMon);
   else go(options.test?'К сценам':'Продолжить чтение',done);
   if(id==='blind'||id==='cafe')angleButton(right,action,()=>show(1));
   reviewLink(key,key==='blind1'?n:right?0:1,result);
   if(!right)ghost('Решить ещё раз',()=>miniStep(id,i));
   if(!mini[id][i+1]&&id!=='walk')variantLink(id,result)
  };
  if(skipMotion)return result();
  view(label,right?'Как это выглядит':'Твой выбор',show,outcome,true,outcome);
  if(id==='photo')photoMarkers(n,correct)
  const clip=right&&(id==='belt'||id==='owner')&&!i?'belt':id==='cafe'?(right?(i?'single':'bike'):'short'):id==='blind'&&i?(right?'stop':n===2?'pass':'single'):undefined;
  const alternate=id==='cafe'?t=>cafePlan(i,t,right):id==='blind'&&i?t=>blindPlan(i,t,right,action):null;
  play(id==='cafe'?2500:id==='blind'?1850:1350,show,result,clip,'К исходу',alternate,i?'Из машины':'Из окна')
 }
 if(id==='photo'){
  photoMarkers()
  verbalChoices(choices.map((s,n)=>[s,n]),choose);
  $('media').className='tap';
  $('media').onclick=e=>{
   const r=$('media').getBoundingClientRect();
   const x=(e.clientX-r.left)*960/r.width,y=(e.clientY-r.top)*540/r.height;
   const point=photoPoints.find(p=>(x-p.x)**2+(y-p.y)**2<=72**2);
   if(point)choose(point.choice);
   else if(!$('copy').querySelector('.tap-tip')){
    const tip=document.createElement('p');tip.className='help tap-tip';tip.setAttribute('role','status');
    tip.textContent='Коснись одной из трёх меток или выбери ответ словами.';$('copy').append(tip)
   }
  }
 }else if(id==='walk'||(id==='blind'&&!i)){
  hit(id==='walk'?((x,y)=>x>298&&x<660&&y>239&&y<370):blindSpot,
   (value,point)=>choose(point?(value?correct:(correct+1)%choices.length):value,point),choices.map((s,n)=>[s,n]))
 }else choices.forEach((s,n)=>btn(s,()=>choose(n)))
 if(id==='cafe'||id==='blind'&&i)angleButton(null,null,()=>draw(0))
}
function carWhy(wait){
 view(wait?'Понедельник   /   Другой вариант':'Понедельник   /   Твой выбор','Без столкновения',()=>plan(1,'car',true,true),'Отец тронулся. Между машинами осталось полметра. По какому признаку можно понять, что он помешал другому водителю?',true,'Рыжая машина остановилась перед капотом.');
 if(!wait)verdict(false,'Неверно · выезд перед машиной')
 function select(ok){
  options.mark(1,ok);
  if(ok)return carResult(wait,true);
  view('Понедельник   /   Разбор','Контакта может и не быть',()=>plan(1,'car',true,true),fact('Учитывай, пришлось ли другому водителю из-за нас менять скорость или направление.')+law,true,'Машины остановились на пересекающихся траекториях.');
  verdict(false)
  go('К разбору выезда',()=>carResult(wait)); ghost('Ответить ещё раз',()=>carWhy(wait))
 }
 btn('Машины остановились рядом, почти вплотную',()=>select(false));btn('Из-за нас водитель вынужден тормозить',()=>select(true))
}

function start(){
 mistakes={};scene=1;
 if(options.id==='owner')warm('passenger');
 if(options.id==='owner'||options.id==='belt')warm('latch');
 if(streetLayers[options.id])warm('street','court',...streetLayers[options.id]);
 if(options.id==='yard')warm('courtyard');
 if(options.id==='photo'||options.id==='belt')warm('listing');
 if(options.id==='belt')warm('phone','inside-the-focus');
 if(mini[options.id]&&options.id!=="walk")return miniStep(options.id);
 switch(options.id){
  case "walk":startWalk();break;
  case "car":carStart();break;
  case "metro":metroStart();break;
  case "bike":satStart();break;
 }
}
function ghostRestart(){btn('С начала сцены',start,'bare',$('foot'));btn(options.test?'К списку сцен':'Выйти к тексту',()=>dialog.close(),'bare',$('foot'))}
function done(){if(dialog.open)dialog.close('done')}
markControls();
$('dismiss').onclick=()=>dialog.close();
$('sound').onclick=()=>{toggleSound();options.onSound(sound)};
if(options.large)$('type').click();
if(options.sound)toggleSound();
start();

}
