import {roadAudio} from "./road-audio.mjs";

export const yardEpisode = "s01.ch01.ep02";
export const approach = "Они остановились перед выездом из двора.";

function paint(canvas, final, progress, mistake, overhead, traffic) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(2,0,0,2,0,0);
  const rect = (x,y,w,h,color,r=0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  };
  const line = (x,y,u,v,color,width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.stroke();
  };
  function car(x,y,angle,color,braking) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    rect(-20,-34,44,80,"#1d262945",10);
    rect(-20,-40,40,80,color,9);
    rect(-17,-25,34,48,"#243c46",7);
    rect(-15,-13,30,27,color,5);
    for(const side of [-16,9]) {
      rect(side,-39,8,4,"#fff5c3",2);
      rect(side,35,8,4,braking?"#ff402b":"#963630",2);
    }
    ctx.restore();
  }
  rect(0,0,400,300,"#83907b");
  rect(142,120,116,180,"#565e60");
  rect(0,28,400,114,"#454e52");
  for(let i=0;i<400;i+=49) rect(i,83,27,3,"#ddd9c5");
  rect(0,142,400,47,"#c9bda6");
  for(let i=0;i<400;i+=36) rect(i,142,1,47,"#b4a893");
  for(const x of [0,268]) {
    rect(x,201,132,99,"#63745d",8);
    for(const offset of [26,67,108]) {
      rect(x+offset-19,219,38,38,"#405c4c",19);
      rect(x+offset-16,215,32,32,"#849666",16);
    }
  }
  if(overhead) {
    ctx.setLineDash([6,5]);
    line(200,265,200,112,"#ffe5a0",4);
    line(200,112,400,112,"#ffe5a0",4);
    line(0,final?112:165,400,final?112:165,"#faf7ed",3);
    ctx.setLineDash([]);
    ctx.strokeStyle="#ef8c45";ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(200,final?112:165,24,0,Math.PI*2);ctx.stroke();
  }
  const motion = Math.max(0,progress);
  const approachOffset = Math.min(0,progress);
  const cross = (final?83:139) + approachOffset*75 + (mistake ? Math.min(1,motion*2)*(final?57:32) : motion*335);
  const carY = 236 - approachOffset*45 - (mistake ? Math.min(1,motion*2)*(final?86:46) : 0);
  car(200,carY,0,"#dfdfd6",mistake && motion>0.35);
  if(traffic!==undefined) {
    car(traffic*660-46,112,Math.PI/2,"#b96b49",false);
    car(traffic*660-216,112,Math.PI/2,"#45667c",false);
  }
  if(final) car(cross,112,Math.PI/2,"#b96b49",mistake && motion>0.35);
  else {
    const stride = Math.sin(progress*22)*4;
    rect(cross-8,157+stride,6,14,"#34302d",3);
    rect(cross+2,157-stride,6,14,"#34302d",3);
    rect(cross-11,157,22,15,"#8c4c32",6);
    rect(cross+8,169,10,10,"#b6844d",2);
    rect(cross-6,156,12,12,"#332b27",6);
  }
}

export function startYard({final, question, onAnswer, onPedestrian, onDone, sound, onSound}) {
  const dialog = document.createElement("dialog");
  dialog.className = "yard";
  dialog.setAttribute("aria-label","Выезд со двора");
  dialog.innerHTML = `
    <div class="yard-bar"><button type="button">‹ К тексту</button><button type="button"></button></div>
    <div class="yard-stage">
      <canvas width="800" height="600" role="img"></canvas>
      <img src="./assets/chapter-01/inside-the-focus.webp" alt="Макс с отцом в машине">
    </div>
    <div class="yard-copy" aria-live="polite"></div>`;
  document.body.append(dialog);
  const [back,toggle] = dialog.querySelectorAll("button");
  const canvas = dialog.querySelector("canvas");
  const copy = dialog.querySelector(".yard-copy");
  const audio = roadAudio();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame, attempts=0, enabled=false;
  const draw = (t,bad=false,top=false) => paint(canvas,final,t,bad,top);
  canvas.setAttribute("aria-label",final ? "Белый автомобиль выезжает со двора. Слева по дороге приближается рыжая машина." : "Белый автомобиль перед тротуаром. Слева к выезду подходит пешеход с пакетом.");
  function setSound(value) {
    enabled = value && audio.start();
    if (!enabled) audio.stop();
    toggle.textContent = enabled ? "Звук включён" : value ? "Звук недоступен" : "Включить звук";
    toggle.setAttribute("aria-pressed",String(enabled));
  }
  toggle.onclick = () => { setSound(!enabled); onSound(enabled); };
  const hide = () => { if(document.hidden) setSound(false); };
  document.addEventListener("visibilitychange",hide);
  function cleanup() {
    cancelAnimationFrame(frame);
    audio.stop();
    document.removeEventListener("visibilitychange",hide);
    dialog.remove();
  }
  back.onclick = () => dialog.close();
  dialog.onclose = cleanup;
  function prompt(title,body) {
    copy.replaceChildren();
    const h = document.createElement("h2");
    h.textContent=title; h.tabIndex=-1;
    const p = document.createElement("p");p.textContent=body;
    copy.append(h,p);dialog.scrollTop=0;h.focus({preventScroll:true});
  }
  function choice(label,fn,primary=false) {
    const b = document.createElement("button");
    b.className="vp-btn vp-btn--full"+(primary?" vp-btn--primary":"");
    b.textContent=label;b.onclick=fn;copy.append(b);
  }
  function animate(from,to,bad,done) {
    const start=performance.now();
    function step(time) {
      if(!dialog.open)return;
      const t=reduced ? 1 : Math.min(1,(time-start)/1400);
      draw(from+(to-from)*t,bad);
      if(t<1)frame=requestAnimationFrame(step);
      else done();
    }
    frame=requestAnimationFrame(step);
  }
  function passTraffic() {
    prompt("Ещё две машины","Мужчина уже прошёл. Отец ждёт, пока освободится дорога.");
    const start=performance.now();
    let second=false;
    audio.play("pass");
    function step(time) {
      if(!dialog.open)return;
      const t=reduced ? 1 : Math.min(1,(time-start)/2100);
      if(t>0.26&&!second){audio.play("pass");second=true}
      paint(canvas,false,1,false,false,t);
      if(t<1)frame=requestAnimationFrame(step);
      else {dialog.close();onDone()}
    }
    frame=requestAnimationFrame(step);
  }
  function ask() {
    dialog.classList.remove("overhead");
    draw(0);
    if(final) {
      prompt("Теперь ты пассажир","Водитель выехал со двора. Рыжей машине пришлось резко затормозить. Уступил ли он дорогу?");
      for(const option of question.options)choice(option.text,()=>answer(option.id));
    } else {
      prompt("Ты за рулём","Мужчина с пакетом идёт по тротуару поперёк выезда. Что сделаешь?");
      choice("Подъеду ближе, чтобы он остановился",()=>answer(false));
      choice("Подожду перед тротуаром",()=>answer(true));
    }
  }
  function answer(value) {
    attempts++;
    const correct=final ? onAnswer(value) : value;
    if(!final)onPedestrian(correct);
    const bad=final || !correct;
    prompt("Выезд со двора",final?"Смотри на рыжую машину.":"Смотри, как движется пешеход.");
    audio.play(bad?"brake":"steps");
    animate(0,1,bad,()=>{
      dialog.classList.add("overhead");
      draw(1,bad,true);
      const message=final ? "Рыжая машина была вынуждена замедлиться. Значит, водитель не уступил. Поворотник предупреждает о манёвре, но преимущества не даёт." :
        (correct?"Мужчина прошёл в своём темпе.":"Мужчине пришлось остановиться перед капотом.")+" При выезде со двора уступи пешеходу на тротуаре. Затем проверь дорогу в обе стороны.";
      prompt(correct?"Верно": "Что произошло",message);
      const ref=document.createElement("a");
      ref.href="https://base.garant.ru/1305770/";ref.target="_blank";ref.rel="noopener noreferrer";
      ref.textContent="ПДД РФ · пункты 1.2 и 8.3";copy.append(ref);
      if(!correct)choice("Отмотать назад",()=>animate(1,0,bad,ask));
      if(correct || attempts>=2) {
        choice(final?"Завершить эпизод":"Вернуться в машину",()=>{
          if(final){dialog.close();onDone()}else passTraffic();
        },true);
      }
    });
  }
  dialog.showModal();
  setSound(sound);
  draw(-1);
  prompt("Зимняя резина",final?"Представь другой выезд из двора.":"Отец сбавляет скорость перед тротуаром.");
  audio.play("approach");
  requestAnimationFrame(()=>dialog.classList.add("moving"));
  animate(-1,0,false,()=>{
    if(!final){ask();return}
    audio.play("brake");
    animate(0,1,true,()=>{ask();draw(1,true)});
  });
}
