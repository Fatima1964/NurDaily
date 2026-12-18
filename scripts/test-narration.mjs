import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import worker from '../dist/server/index.js';
const path=f=>new URL('../'+f,import.meta.url);
const text=f=>readFileSync(path(f),'utf8');
const env=vm.createContext({document:{addEventListener(){}},window:{addEventListener(){}},Audio:class{addEventListener(){}}});
for(const f of ['content','library','storybook','voice-data','narration']){
 vm.runInContext(text('ui/'+f+'.js'),env,{filename:f+'.js'})
}
const {aliases,seconds}=vm.runInContext('voiceFiles',env);
const scripts=vm.runInContext('narrationScripts()',env);
const content=JSON.stringify(Object.fromEntries(Object.keys(scripts).sort().map(k=>[k,scripts[k]])));
assert.equal(createHash('sha256').update(content).digest('hex'),text('scripts/narration.sha256').trim(),'The text no longer matches the script used to generate audio.');
assert.equal(Object.keys(scripts).length,352);
assert.equal(Object.keys(seconds).length,345);
assert.equal(readdirSync(path('ui/voice')).length,345);
for(const [id,lines] of Object.entries(scripts)){
 assert.deepEqual(scripts[aliases[id]||id],lines);
 assert(seconds[aliases[id]||id]>.4);
 assert(lines.every(line=>typeof line==='string'&&line.trim()))
}
for(const id of Object.keys(seconds)){
 const filename='voice/'+id+'.mp3',source=readFileSync(path('ui/'+filename));
 const request=(method='GET',range='')=>worker.fetch(new Request('https://nur.test/'+filename+'?v=6',{method,headers:range?{Range:range}:{}}),{});
 const res=await request();
 assert.equal(res.status,200);
 assert.equal(res.headers.get('Content-Type'),'audio/mpeg');
 assert.equal(res.headers.get('Accept-Ranges'),'bytes');
 assert.equal(+res.headers.get('Content-Length'),source.length);
 assert.equal(source.subarray(0,3).toString(),'ID3');
 assert.deepEqual(Buffer.from(await res.arrayBuffer()),source);
 const head=await request('HEAD');
 assert.equal(+head.headers.get('Content-Length'),source.length);
 assert.equal(head.body,null);
 for(const [spec,a,b] of [['bytes=0-1',0,2],['bytes=7-12',7,13],['bytes=223-',223,source.length],['bytes=-5',source.length-5,source.length]]){
  const r=await request('GET',spec);
  assert.equal(r.status,206);
  assert.equal(r.headers.get('Content-Range'),'bytes '+a+'-'+(b-1)+'/'+source.length);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()),source.subarray(a,b))
 }
 assert.equal((await request('GET','bytes='+source.length+'-')).status,416)
}
console.log('PASS: 352 bilingual scripts, 345 separate voice files, exact body and byte-range delivery');

