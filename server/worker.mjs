const security = {'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
const json = (body,status=200) => new Response(JSON.stringify(body),{status,headers:{...security,'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store'}});
const error = (status,message) => json({error:message},status);
async function accountFor(request) {
  const id=request.headers.get('oai-authenticated-user-id');
  if(!id)return null;
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
function validState(state) {
  if(!state||!Array.isArray(state.profiles)||state.profiles.length<1||state.profiles.length>20||typeof state.active!=='string')return false;
  const ids=new Set();
  for(const profile of state.profiles){
    if(!profile||typeof profile.id!=='string'||profile.id.length>128||ids.has(profile.id))return false;
    ids.add(profile.id);
  }
  return ids.has(state.active);
}
async function handleState(request,env,url){
  const account=await accountFor(request);
  if(!account)return error(401,'Sign in required');
  if(!env.DB)return error(503,'Database unavailable');
  try {
    if(request.method==='GET'){
      const row=await env.DB.prepare('SELECT revision,state_json FROM user_state WHERE account_id=?').bind(account).first();
      return json({account,revision:row?.revision??0,state:row?JSON.parse(row.state_json):null});
    }
    if(request.method!=='PUT')return error(405,'Method not allowed');
    const origin=request.headers.get('Origin');
    if(origin&&origin!==url.origin)return error(403,'Origin not permitted');
    if(!request.headers.get('Content-Type')?.includes('application/json'))return error(415,'JSON required');
    const body=await request.text();
    if(body.length>1000000)return error(413,'Profile data too large');
    let data;try{data=JSON.parse(body)}catch{return error(400,'Invalid JSON')}
    if(!Number.isSafeInteger(data?.revision)||data.revision<0||!validState(data.state))return error(400,'Invalid profile state');
    const state=JSON.stringify(data.state),updated=new Date().toISOString();
    let result;
    if(data.revision===0)result=await env.DB.prepare('INSERT INTO user_state (account_id,revision,state_json,updated_at) VALUES (?,1,?,?) ON CONFLICT(account_id) DO NOTHING').bind(account,state,updated).run();
    else result=await env.DB.prepare('UPDATE user_state SET revision=revision+1,state_json=?,updated_at=? WHERE account_id=? AND revision=?').bind(state,updated,account,data.revision).run();
    if(result.meta.changes!==1)return error(409,'Revision conflict');
    return json({revision:data.revision+1});
  }catch(err){console.error('State operation failed',err?.name);return error(503,'State storage temporarily unavailable')}
}
// Mobile media players probe with a small initial byte range before playback.
function serveVoice(request,asset){
 const b64=asset.body;
 const size=b64.length/4*3-(b64.endsWith('==')?2:b64.endsWith('=')?1:0);
 const headers={...security,'Content-Type':asset.type,'Accept-Ranges':'bytes','Cache-Control':'public, max-age=604800'};
 let start=0,end=size-1,status=200;
 const range=request.method==='GET'&&request.headers.get('Range');
 if(range){
  const m=/^bytes=(\d*)-(\d*)$/i.exec(range);
  if(m){
   start=m[1]?Number(m[1]):Math.max(size-Number(m[2]),0);
   if(m[1]&&m[2])end=Math.min(Number(m[2]),end)
  }
  if(!m||start>end||start>=size)return new Response(null,{status:416,headers:{...headers,'Content-Range':'bytes */'+size}});
  status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+size
 }
 headers['Content-Length']=String(end-start+1);
 if(request.method==='HEAD')return new Response(null,{headers});
 const block=Math.floor(start/3),encoded=b64.slice(block*4,Math.ceil((end+1)/3)*4);
 const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 return new Response(bytes.subarray(start%3,start%3+end-start+1),{headers,status})
}
export default {async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==='/api/calendar'||url.pathname.startsWith('/calendar/'))return calendarRoutes(request,env,url);
  if(url.pathname==='/api/state')return handleState(request,env,url);
  if(url.pathname==='/api/health')return json({status:'ok',storage:!!env.DB});
  if(request.method!=='GET'&&request.method!=='HEAD')return error(405,'Method not allowed');
  const asset=ASSETS[url.pathname];
  if(!asset||!Object.hasOwn(ASSETS,url.pathname))return error(404,'Not found');
  if(asset.type==='audio/mpeg')return serveVoice(request,asset);
  const value=asset.binary?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body;
  return new Response(request.method==='HEAD'?null:value,{headers:{...security,'Content-Type':asset.type,'Cache-Control':['/sw.js','/manifest.webmanifest'].includes(url.pathname)||asset.type.startsWith('text/html')?'private, no-store':'public, max-age=600'}});
}};
