const names=Object.freeze(['single','start','exit','wheels','bike','stop','pass','short','walk','approach','belt']);
const audioCache=new Map();
const walkCues=new Set(['mIntro','mPass','mHalt']);
export const audioNames=names;
export function loadAudioBytes(name){
 if(!names.includes(name)&&!walkCues.has(name))return Promise.reject(new Error('Unknown audio cue'));
 if(!audioCache.has(name)){
  const folder=walkCues.has(name)?'scenes/walk':'audio';
  const url=new URL('../assets/'+folder+'/'+name+'.mp3',import.meta.url);
  const pending=fetch(url).then(response=>{
   if(!response.ok)throw new Error('Audio HTTP '+response.status);
   return response.arrayBuffer();
  }).catch(error=>{audioCache.delete(name);throw error});
  audioCache.set(name,pending);
 }
 return audioCache.get(name);
}
// Warm the same byte cache without delaying first paint or requiring audio permissions.
export function preloadAudio(){return Promise.allSettled(names.map(loadAudioBytes))}
