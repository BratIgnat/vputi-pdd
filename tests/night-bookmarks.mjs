// Local acceptance check. Needs the editorial base in the clone's Git history.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {loadChapter} from '../src/chapter-registry.mjs';

const read=async file=>JSON.parse(await readFile(file,'utf8'));
const root=new URL('../',import.meta.url);
const base=file=>JSON.parse(execFileSync('git',['show','6362576:content/'+file],{cwd:root,encoding:'utf8'}));
let checked=0, updated=0;
for(let n=3;n<=16;n++){
  const num=String(n).padStart(2,'0');
  const {store,course,content,points}=await loadChapter('s01.ch'+num,read);
  const old=base('chapter-'+num+'.json');
  const state=store.restore(null,null,1);
  state.story.readIds=old.episodes.map(e=>e.id);
  course.record(state.course,points[0].id,0,false);
  course.recordSceneReview(state.course,points[0].id,0,true);
  course.submit(state.course,2,false,1);
  for(const episode of old.episodes){
    const {id,body}=episode;
    const current=content.episodes.find(e=>e.id===id);
    const lines=current.body.split('\n\n');
    if(current.body!==body)updated++;
    const restore=(text,paragraph)=>store.clean({...state,lastEpisode:id,positions:{[id]:{body:text,paragraph}}});
    const oldLines=body.split('\n\n');
    let previous=-1;
    for(const [index,line] of oldLines.entries()){
      const migrated=restore(body,index);
      const position=migrated.positions[id];
      assert.equal(position?.body===current.body,true,id+' '+index);
      assert.ok(position.paragraph>previous,id+' '+index);
      previous=position.paragraph;
      if(lines.includes(line)&&lines.indexOf(line)===lines.lastIndexOf(line)&&oldLines.indexOf(line)===oldLines.lastIndexOf(line)){
        assert.equal(lines[position.paragraph],line,id+' '+index);
      }
      assert.equal(migrated.lastEpisode,id);
      assert.deepEqual(migrated.course,state.course);
      assert.deepEqual(migrated.story.readIds,state.story.readIds);
      assert.equal(store.clean(migrated).positions[id].paragraph,position.paragraph);
      checked++;
    }
    assert.equal(restore(body+'?',0).positions[id],undefined);
    assert.equal(restore(body,oldLines.length).positions[id],undefined);
  }
}
console.log('PASS 6362576 ·',updated,'revised episodes,',checked,'positions, first attempts, reviews, progress, reload and unknown revisions');
