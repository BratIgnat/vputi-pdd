import {readFileSync} from "node:fs";
import {createSimulationEngine} from "../src/simulation-engine.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
function runTests(data,content,make){
 const e=make(data,content),p="s01.ch01.sim.",checks=[],ok=(name,pass)=>{if(!pass)throw Error(name);checks.push(name)},ev=(id,a)=>e.evaluate(p+id,a);
 ok("six labs",e.labs.length===6);
 ok("sixteen distinct scenarios",data.cases.length===16);
 ok("riding bicycle",ev("role-bike",["driver"]).correct);
 ok("walking bicycle",ev("role-walk",["pedestrian"]).correct);
 ok("boarding passenger",ev("role-passenger",["passenger"]).correct);
 for(const [suffix,part] of [["whole","road"],["carriage","carriageway"],["lane","lane"],["sidewalk","sidewalk"]])ok("road "+part,ev("road-"+suffix,[part]).correct);
 ok("yield brake",!ev("yield-brake",["now"]).correct&&ev("yield-brake",["wait"]).correct);
 ok("yield no universal stop",ev("yield-clear",["yes"]).correct);
 ok("exit both",ev("access-yard",["car","pedestrian"]).correct);
 ok("omission rejected",!ev("access-yard",["car"]).correct&&ev("access-yard",["car"]).missing.includes("pedestrian"));
 ok("order independent",ev("access-yard",["pedestrian","car"]).correct);
 ok("SIM included",ev("access-station",["sim","car"]).correct);
 ok("entry crossing participants",ev("access-entry",["bike","pedestrian"]).correct);
 ok("irrelevant actor rejected",!ev("access-entry",["opposite","bike","pedestrian"]).correct);
 ok("all occupied unbelted seats",ev("belt-four",["seat1","seat2","seat3"]).correct);
 ok("only occupied seats offered",e.get(p+"belt-two").options.length===2);
 ok("already belted driver not selected",!ev("belt-two",["seat0","seat1"]).correct);
 ok("passenger belt",ev("belt-two",["seat1"]).correct);
 ok("advantage not immunity",ev("trip-caution",["no"]).correct);
 ok("parking not junction",ev("trip-place",["no"]).correct);
 ok("trip seven stops",e.lab("s01.ch01.lab.trip").cases.length===7);
 ok("guided credit only",ev("belt-two",["seat1"]).credit==="guided-practice-only");
 for(const [name,mutate] of [["duplicate case rejected",v=>v.cases.push(v.cases[0])],["unknown lesson rejected",v=>v.cases[0].lessonId="bad"],["unknown scene rejected",v=>v.cases[0].type="bad"],["invalid role rejected",v=>v.cases[0].config.action="bad"],["broken lab rejected",v=>v.labs[0].caseIds=["bad"]],["invalid seat rejected",v=>v.cases.find(s=>s.type==="belts").config.fastened=[9]]]){
  const v=JSON.parse(JSON.stringify(data));mutate(v);let rejected=false;try{make(v,content)}catch{rejected=true}ok(name,rejected)
 }
 let rejected=false;try{ev("access-yard",["car","car"])}catch{rejected=true}ok("duplicate choice rejected",rejected);
 return checks;
}
const checks=runTests(read("../content/simulations-01.json"),read("../content/chapter-01.json"),createSimulationEngine);for(const t of checks)console.log("PASS",t);console.log(checks.length+" tests passed");
