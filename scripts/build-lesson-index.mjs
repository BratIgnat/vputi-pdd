import {readFile,writeFile} from 'node:fs/promises';
import {chapters} from '../content/chapters.mjs';

// Build offline. The browser only requests the lesson fields on first use.
const index=[];
for(const chapter of Object.values(chapters)){
  const file=chapter.file.split('?')[0];
  const text=await readFile(new URL('../content/'+file,import.meta.url),'utf8');
  const {lessons}=JSON.parse(text.replace(/^\uFEFF/,''));
  for(const {id,title,clauses,objective,explanation,source} of lessons){
    index.push({id,title,clauses,objective,explanation,source});
  }
}
await writeFile(new URL('../content/lesson-index.json',import.meta.url),
  '[\n'+index.map(item=>JSON.stringify(item)).join(',\n')+'\n]\n');
