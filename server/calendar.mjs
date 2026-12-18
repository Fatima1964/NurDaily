// Only the signed-in owner creates or revokes a feed. The calendar gets time slots only.
async function digestToken(str){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(str));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
async function calendarRoutes(request,env,url){
 try{
  const db=env.DB;if(!db)return error(503,'Storage unavailable');
  const match=/^\/calendar\/([0-9a-f]{64})\.ics$/.exec(url.pathname);
  if(match){
   if(!['GET','HEAD'].includes(request.method))return error(405,'Method not allowed');
   const digest=await digestToken(match[1]);
   const row=await db.prepare('SELECT l.profile_id,l.time_zone,u.revision,u.state_json FROM calendar_links l JOIN user_state u ON u.account_id=l.account_id WHERE l.digest=?').bind(digest).first();
   if(!row)return error(404,'Calendar unavailable');
   const profile=JSON.parse(row.state_json).profiles.find(v=>v.id===row.profile_id);
   if(!profile?.config)return error(404,'Calendar unavailable');
   const zone=profile.config.zone||row.time_zone;
   const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
   const key=parts.year+'-'+parts.month+'-'+parts.day;
   const body=Routine.calendar(profile,key,42,row.revision,+parts.hour*60+Number(parts.minute),digest.slice(0,12));
   return new Response(request.method==='HEAD'?null:body,{headers:{...security,'Content-Type':'text/calendar; charset=utf-8','Content-Disposition':'inline; filename="nur-daily.ics"','Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'}});
  }
  const account=await accountFor(request);if(!account)return error(401,'Sign in required');
  if(url.pathname!=='/api/calendar')return error(404,'Unknown path');
  if(request.method!=='POST'||request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.includes('application/json'))return error(403,'A same-origin request is required');
  const {profile,op,zone}=await request.json();
  if(typeof profile!=='string'||profile.length>128)return error(400,'Invalid profile');
  if(op==='revoke'){
   await db.prepare('DELETE FROM calendar_links WHERE account_id=? AND profile_id=?').bind(account,profile).run();
   return json({enabled:false});
  }
  if(op==='status'){
   const row=await db.prepare('SELECT 1 AS enabled FROM calendar_links WHERE account_id=? AND profile_id=?').bind(account,profile).first();
   return json({enabled:!!row});
  }
  if(op!=='create'||typeof zone!=='string')return error(400,'Invalid request');
  try{new Intl.DateTimeFormat('en',{timeZone:zone})}catch{return error(400,'Invalid time zone')}
  const row=await db.prepare('SELECT state_json FROM user_state WHERE account_id=?').bind(account).first();
  if(!row||!JSON.parse(row.state_json).profiles.some(p=>p.id===profile))return error(409,'Save profile first');
  const secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
  await db.prepare('INSERT INTO calendar_links (digest,account_id,profile_id,time_zone) VALUES (?,?,?,?) ON CONFLICT(account_id,profile_id) DO UPDATE SET digest=excluded.digest,time_zone=excluded.time_zone').bind(await digestToken(secret),account,profile,zone).run();
  return json({enabled:true,path:'/calendar/'+secret+'.ics'});
 }catch{return error(503,'Calendar unavailable')}
}
