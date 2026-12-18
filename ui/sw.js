// Cache the public application shell and individual public editions only.
const shell='nur-shell-8.0', library='nur-passages-3';
const assets=['./','styles.css?v=6','content.js?v=6','library.js?v=6','routine.js?v=6','motion.js?v=2','app.js?v=6','private.js?v=6','listening.js?v=6','storybook.js?v=6','family.js?v=8','kids-recitation.js?v=8','kids-recitation.css?v=8','assets/nur-illustrations.webp','experience.css?v=7','voice-data.js?v=6','narration.js?v=6','companion.js?v=6','icon.svg','manifest.webmanifest','assets/dawn-courtyard.webp'];
self.addEventListener('install',evt=>evt.waitUntil(caches.open(shell).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('nur-shell-')&&name!==shell)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request,url=new URL(r.url);
 if(r.method!=='GET')return;
 if(url.origin==='https://api.alquran.cloud'&&/^\/v1\/surah\/\d+\/editions\//.test(url.pathname)){
   event.respondWith((async()=>{
    const c=await caches.open(library),cached=await c.match(r);if(cached)return cached;
    const res=await fetch(r);
    if(res.ok)try{
      const payload=await res.clone().json();
      const [a,b]=payload.data;
      if(payload.code===200&&a?.ayahs?.length&&a.ayahs.length===b?.ayahs?.length)await c.put(r,res.clone());
    }catch{}
    return res
   })());return
 }
 // Load the Arabic text and typeface only when a child opens recitation.
 if(url.origin===location.origin&&['assets/tanzil-uthmani.xml?v=1.1','assets/amiri-quran.ttf?v=1'].some(a=>new URL(a,self.registration.scope).href===r.url)){
  event.respondWith((async()=>{
   const c=await caches.open(library),cached=await c.match(r);if(cached)return cached;
   const res=await fetch(r);
   if(res.status===200&&!res.redirected)await c.put(r,res.clone()).catch(()=>{});
   return res
  })());return
 }
 if(url.origin!==location.origin||!assets.some(a=>new URL(a,self.registration.scope).href===r.url))return;
 event.respondWith((async()=>{
  const c=await caches.open(shell);
  try{const res=await fetch(r);if(res.ok&&!res.redirected)await c.put(r,res.clone()).catch(()=>{});return res}
  catch{return await c.match(r)||Response.error()}
 })())
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();event.waitUntil((async()=>{
  const pages=await clients.matchAll({type:'window'});if(pages[0])return pages[0].focus();
  return clients.openWindow(self.registration.scope)
 })())
});
