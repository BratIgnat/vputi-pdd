import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {audioNames,loadAudioBytes,preloadAudio} from '../src/audio-files.mjs'
const folder=new URL('../assets/audio/',import.meta.url)
const manifest=JSON.parse(readFileSync(new URL('manifest.json',folder)))
for(const name of audioNames)test('original MP3 '+name,()=>{
 const bytes=readFileSync(new URL(name+'.mp3',folder))
 assert.equal(bytes.length,manifest[name].bytes)
 assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest[name].sha256)
})
test('audio inventory and source size guard',()=>{
 assert.deepEqual(Object.keys(manifest).sort(),[...audioNames].sort())
 assert.equal(readdirSync(folder).filter(n=>n.endsWith('.mp3')).length,11)
 for(const name of ['chapter-scenes.mjs','audio-files.mjs','app.mjs']){
  const source=readFileSync(new URL('../src/'+name,import.meta.url),'utf8')
  assert.ok(!/[A-Za-z0-9+/]{1024,}={0,2}/.test(source),'Encoded payload: '+name)
 }
})
test('cache, concurrent fetch, retry, preload and buffer copy',async()=>{
 const original=globalThis.fetch
 let calls=0
 globalThis.fetch=async url=>{
  calls++
  assert.ok(url.pathname.endsWith('.mp3'))
  if(calls===1)return {ok:false,status:503}
  const b=readFileSync(url)
  return new Response(b)
 }
 try{
  await assert.rejects(loadAudioBytes('single'),/503/)
  const a=loadAudioBytes('single'),b=loadAudioBytes('single')
  assert.equal(a,b)
  const bytes=await a
  assert.equal(calls,2)
  const copy=bytes.slice(0)
  structuredClone(copy,{transfer:[copy]})
  assert.equal(bytes.byteLength,manifest.single.bytes)
  await preloadAudio()
  assert.equal(calls,12)
  await preloadAudio()
  assert.equal(calls,12)
  await assert.rejects(loadAudioBytes('../bad'),/Unknown/)
 }finally{globalThis.fetch=original}
})
