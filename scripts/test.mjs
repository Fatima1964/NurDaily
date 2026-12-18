import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const rows=new Map();
const DB={prepare(sql){return {bind(...args){return {async first(){return rows.get(args[0])??null},async run(){if(sql.startsWith('INSERT')){const [id,state]=args;if(rows.has(id))return {meta:{changes:0}};rows.set(id,{revision:1,state_json:state})}else{const [state,updated,id,rev]=args;if(rows.get(id)?.revision!==rev)return {meta:{changes:0}};rows.set(id,{revision:rev+1,state_json:state})}return {meta:{changes:1}}}}}}}};
const req=(path,method='GET',id,body,origin)=>worker.fetch(new Request('https://example.test'+path,{method,headers:{...(id?{'oai-authenticated-user-id':id}:{}),...(body?{'Content-Type':'application/json'}:{}),...(origin?{Origin:origin}:{})},...(body?{body:JSON.stringify(body)}:{})}),{DB});
const state={active:'p1',profiles:[{id:'p1',name:'Test'}]};
assert.equal((await req('/api/state')).status,401);
assert.equal((await (await req('/api/state','GET','one')).json()).revision,0);
assert.equal((await req('/api/state','PUT','one',{revision:0,state})).status,200);
assert.equal((await (await req('/api/state','GET','one')).json()).state.profiles[0].name,'Test');
assert.equal((await req('/api/state','PUT','one',{revision:0,state})).status,409);
assert.equal((await (await req('/api/state','GET','two')).json()).state,null);
assert.equal((await req('/api/state','PUT','one',{revision:1,state},'https://other.test')).status,403);
assert.equal((await req('/api/state','PUT','one',{revision:1,state})).status,200);
assert.equal((await (await req('/api/state','GET','one')).json()).revision,2);
assert.match(await (await req('/')).text(),/Nūr Daily/);
assert.equal((await req('/assets/dawn-courtyard.webp')).headers.get('content-type'),'image/webp');
console.log('PASS: authorization, account isolation, revision controls, origin check, and assets');

for(const [path,mime] of [['tanzil-uthmani.xml','application/xml'],['amiri-quran.ttf','font/ttf']]){
 const asset=await req('/assets/'+path+'?v=1');
 assert.equal(asset.status,200);assert(asset.headers.get('Content-Type').startsWith(mime));
 assert.deepEqual(Buffer.from(await asset.arrayBuffer()),readFileSync(new URL('../ui/assets/'+path,import.meta.url)))
}
console.log('PASS: verbatim Uthmani XML and Quran font delivery');
