import {readFileSync} from "node:fs";
import {createContentEngine} from "../src/content-engine.mjs";
const content=JSON.parse(readFileSync(new URL("../content/chapter-01.json",import.meta.url),"utf8"));
function runTests(content,make){
  const tests=[],check=(name,ok)=>{if(!ok)throw Error(name);tests.push(name)},e=make(content),z=e.clean({}),p="s01.ch01.";
  check("6 episodes, 8 lessons, 24 questions",content.episodes.length===6&&content.lessons.length===8&&content.questions.length===24);
  check("12 artwork slots",content.assets.length===12);
  const old=e.migrate({mode:"live",elapsed:12345,anchor:1000,read:[0,1,2],seen:["m1","m6"],learn:[0,1]});
  check("legacy Триста maps to ep05",old.readIds.join(",")===[p+"ep01",p+"ep02",p+"ep05"].join(","));
  check("legacy mode, clock, messages and tasks preserved",old.mode==="live"&&old.elapsed===12345&&old.anchor===1000&&old.seenIds.includes(p+"msg06")&&old.legacyYardIds.length===2);
  check("new episode 3 remains unread",e.nextEpisode(old).id===p+"ep03");
  check("already read legacy ep05 remains accessible",e.canRead(old,p+"ep05"));
  check("new unread finale locked by transitive prerequisites",!e.canRead(old,p+"ep06"));
  check("fresh reader starts at first episode",e.nextEpisode(z).id===p+"ep01");
  check("no message spoiler for fresh reader at deadline",e.availableMessages({...z,elapsed:486000000},0).length===1);
  check("malformed progress cleaned",e.clean({readIds:[p+"ep01",p+"ep01","bad"],answers:{"bad":"opt1"},elapsed:-1}).readIds.length===1&&e.clean({elapsed:-1}).elapsed===0);
  const started=e.changeMode(z,"live",1000),paused=e.changeMode(started,"novel",1000+3600000);
  check("mode switch preserves elapsed time",paused.elapsed===3600000&&paused.anchor===0);
  check("device clock reversal does not create negative time",e.elapsed(started,0)===0);
  check("live elapsed capped at deadline",e.elapsed(started,1e15)===486000000);
  let s=z;for(let i=0;i<7;i++)s=e.advance(s);check("novel clock reaches Saturday deadline",s.elapsed===486000000);
  let r=z;for(const ep of content.episodes)r=e.markRead(r,ep.id);
  check("reading sequence completes",e.progress(r).read===6&&e.nextEpisode(r)===null);
  check("all 12 messages unlocked at deadline",e.availableMessages(r,0).length===12);
  check("all available marked seen",e.markSeen(r,0).seenIds.length===12);
  const q=content.questions[0],x=e.answer(z,q.id,q.correctOptionId);
  check("study accessible without story progress",x.correct&&e.progress(x.state).correct===1&&x.state.readIds.length===0);
  const wrong=q.options.find(o=>o.id!==q.correctOptionId);
  check("wrong answer replaces current result",!e.answer(x.state,q.id,wrong.id).correct&&e.progress(e.answer(x.state,q.id,wrong.id).state).correct===0);
  check("lesson exposure not mastery",e.progress(e.markLesson(z,content.lessons[0].id)).lessonsRead===1&&e.progress(e.markLesson(z,content.lessons[0].id)).correct===0);
  for(const [name,mutate] of [["duplicate IDs rejected",v=>v.questions[0].id=v.episodes[0].id],["broken link rejected",v=>v.messages[0].requires=["missing"]],["lesson cycle rejected",v=>v.lessons[0].requires=[v.lessons[0].id]],["wrong answer key rejected",v=>v.questions[0].correctOptionId="bad"],["episode order rejected",v=>v.episodes.reverse()],["message outside deadline rejected",v=>v.messages[0].atMinute=999999],["missing ready asset rejected",v=>v.assets[0].src=null],["missing artwork anchor rejected",v=>delete v.assets[0].afterParagraph]]){const v=JSON.parse(JSON.stringify(content));mutate(v);let rejected=false;try{make(v)}catch{rejected=true}check(name,rejected)}
  return tests;
}
const results=runTests(content,createContentEngine);for(const t of results)console.log("PASS",t);console.log(results.length+" tests passed");
