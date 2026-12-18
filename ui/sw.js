// Cache the public application shell and individual public editions only.
const shell='nur-shell-9.0', library='nur-passages-3';
const assets=['./','styles.css?v=9','content.js?v=6','library.js?v=6','routine.js?v=6','motion.js?v=9','app.js?v=9','private.js?v=6','listening.js?v=9','storybook.js?v=6','family.js?v=9','kids-recitation.js?v=8','kids-recitation.css?v=8','assets/nur-illustrations.webp','experience.css?v=7','voice-data.js?v=6','narration.js?v=6','companion.js?v=9','icon.svg','manifest.webmanifest','assets/dawn-courtyard.webp',
 'assets/activities.webp','assets/lattice.svg','assets/amiri-quran.ttf?v=1','design.css?v=9',
 'fonts/NotoNaskhArabic-Bold.woff','fonts/NotoSansArabic-Bold.woff','fonts/NotoSansArabic-Regular.woff','fonts/dm-sans-bold.woff','fonts/dm-sans-regular.woff','fonts/fraunces-bold.woff','fonts/fraunces-regular.woff'];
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
 // Load the full text only when needed. Amiri is now used on Today.
 if(url.origin===location.origin&&new URL('assets/tanzil-uthmani.xml?v=1.1',self.registration.scope).href===r.url){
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
