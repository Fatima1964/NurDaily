'use strict';
// One audio element stays outside the page renderer. Reuse it for every track.
const listening=(()=>{
 const audio=new Audio(),ahead=new Audio();
 audio.preload='auto';ahead.preload='auto';
 let track=null,chain='continue',stopAt=0,stopTimer,mode='idle',playlist=[],failed=false,previous=0,lastRemember=0;
 const names=n=>t(surahNames[n-1],arabicSurahs[n-1]);
 const displayTime=s=>{s=Math.max(0,Math.floor(s)||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
 function saved(){
  try{const v=JSON.parse(localStorage.getItem('nur-audio-'+p.id));if(v&&Number.isInteger(v.n)&&v.n>0&&v.n<=114&&Number.isFinite(v.pos)&&v.pos>=0&&v.reciter===voiceId())return v}catch{}
 }
 function remember(){
  if(!track||familyActive()||track.i||!Number.isFinite(audio.currentTime)||audio.currentTime<1||mode==='error')return;
  try{localStorage.setItem('nur-audio-'+p.id,JSON.stringify({n:track.n,pos:audio.ended?0:audio.currentTime,reciter:track.voice}))}catch{}
 }
 function chooseVoice(){return familyActive()?'ar.alafasy':voiceId()}
 function chapter(n,voice){
   return 'https://cdn.islamic.network/quran/audio-surah/128/'+voice+'/'+n+'.mp3'
 }
 const verseURL=(n,i)=>{
  const row=playlist[i-1];if(!row)return;
  return row.global?'https://cdn.islamic.network/quran/audio/128/'+track.voice+'/'+row.global+'.mp3':row.audio
 };
 function panel(n){
  const resume=saved();
  return `<section class="listen-ribbon"><div class="ribbon-info"><span class="equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><div>
   <h3>${t('Continuous recitation','تلاوة متواصلة')}</h3>
   <p>${esc(names(n))} • ${reciterName()}</p></div></div>
   <div class="filters">${btn(t('Play full surah','استمع للسورة كاملة'),'stream','btn gold sm',attr('surah',n))}
   ${resume&&resume.pos>3&&!track?btn(t('Resume ','تابع ')+esc(names(resume.n))+' '+displayTime(resume.pos),'stream-resume','btn sm secondary'):''}</div></section>`
 }
 function catalog(){
  return `<section class="card recite-catalog"><h2>${t('Listen to the Quran','الاستماع للقرآن')}</h2>
    <div class="reader-controls">${field('stream-chapter',t('Starting surah','أول سورة'),surahSelect('stream-chapter',track?.n||resumeSurah()))}
    ${field('stream-voice',t('Reciter','القارئ'),select('stream-voice',reciters(),voiceId()))}</div>
    <div id="recite-options">${panel(track?.n||resumeSurah())}</div></section>`
 }
 function html(){
  if(!track)return '';
  const name=names(track.n)+(track.i?' '+track.n+':'+track.i:'');
  const voice=reciters().find(v=>v[0]===track.voice)?.[1]||'';
  const items=[[t('Previous','السابق'),'stream-prev','‹'],[t('Pause','إيقاف مؤقت'),'stream-pause','Ⅱ'],[t('Next','التالي'),'stream-next','›']];
  const oneAyah=familyActive()&&track.i&&!track.fallback;
  const choices=oneAyah?[['single',t('Play once','مرة واحدة')],['repeat',t('Repeat ayah','تكرار الآية')]]:[[ 'single',t('Stop at surah end','توقّف عند نهاية السورة')],['repeat',t('Repeat surah','تكرار السورة')]];
  if(!familyActive())choices.unshift(['continue',t('Continue to next surah','تابع إلى السورة التالية')]);
  return `<div class="stream-info"><b id="stream-title">${esc(name)}</b><small>${voice}</small></div>
   <div class="transport" dir="ltr">${items.map(([label,key,icon],ix)=>btn(icon,key,'round '+(ix===1?'pause-btn':''),'','aria-label="'+label+'" title="'+label+'"')).join('')}</div>
   <div class="elapsed" dir="ltr"><span id="stream-clock">0:00</span><input id="stream-seek" aria-label="${t('Seek','تقديم أو تأخير')}" type="range" step="1" min="0" max="1" value="0" disabled><span id="stream-total">–:––</span></div>
   <div class="stream-end">${select('stream-order',choices,chain)}${btn('◷','stream-timer','round', '', 'aria-label="'+t('Sleep timer','مؤقت النوم')+'" title="'+t('Sleep timer','مؤقت النوم')+'"')}
   ${btn('×','stream-stop','round','','aria-label="'+t('Stop recitation','إيقاف التلاوة')+'"')}</div>
   <div id="stream-message" role="status"></div>`
 }
 function paint(){
   const dock=$('#stream-dock');if(!dock)return;
   dock.hidden=!track;if(!track)document.body.classList.remove('quran-playing');document.body.classList.toggle('listening',!!track);dock.innerHTML=html();
   if(!track)return;
   dock.setAttribute('aria-label',t('Quran audio','صوت التلاوة'));
   $('#stream-order').setAttribute('aria-label',familyActive()&&track.i&&!track.fallback?t('After this ayah','بعد هذه الآية'):t('After this surah','بعد هذه السورة'));
   const prev=dock.querySelector('[data-action="stream-prev"]'),next=dock.querySelector('[data-action="stream-next"]');
   prev.hidden=next.hidden=!!(familyActive()&&track.i&&!track.fallback);prev.disabled=!!(track.n===1&&track.i<=1);next.disabled=track.n===114&&(!track.i||track.i>=playlist.length);
   refresh();setSpace()
 }
 function setSpace(){const nav=$('.mobile-nav');if(nav)document.documentElement.style.setProperty('--nav-height',nav.offsetHeight+'px');const el=$('#stream-dock');if(el)document.documentElement.style.setProperty('--player-height',el.offsetHeight+'px')}
 function refresh(){
   if(!track||!$('#stream-clock'))return;
   const play=$('.pause-btn'),paused=audio.paused||mode==='error'||mode==='done';
   document.body.classList.toggle('quran-playing',!paused&&mode==='playing');
   play.textContent=paused?'▶':'Ⅱ';play.title=paused?t('Play','تشغيل'):t('Pause','إيقاف مؤقت');play.setAttribute('aria-label',play.title);
   const seek=$('#stream-seek'),dur=audio.duration;
   $('#stream-clock').textContent=displayTime(audio.currentTime);
   $('#stream-total').textContent=Number.isFinite(dur)?displayTime(dur):'–:––';
   if(dur&&Number.isFinite(dur)){seek.disabled=false;seek.max=dur;if(document.activeElement!==seek)seek.value=audio.currentTime}
   const msg=$('#stream-message'),timer=stopAt?t('Timer • ','المؤقت • ')+Math.ceil((stopAt-Date.now())/60000)+t(' min',' د'):'';
   const text=mode==='error'?t('Audio unavailable. Press play to retry.','التلاوة غير متاحة. اضغط للتجربة مجدداً.'):mode==='blocked'?t('Press play to continue.','اضغط للتشغيل.'):mode==='loading'?t('Loading recitation…','تحميل التلاوة…'):mode==='done'?t('Recitation complete','انتهت التلاوة'):timer;
   if(msg.textContent!==text){msg.textContent=text;setSpace()}
 }
 async function play(){
  const token=track;
  try{await audio.play()}catch(e){
    if(token!==track||e.name==='AbortError')return;
    if(e.name==='NotAllowedError'){mode='blocked';refresh()}
    else if(e.name!=='NotSupportedError'||!audio.error){mode='error';refresh()}
  }
 }
 function source(url){
  mode='loading';audio.src=url;audio.playbackRate=1;paint();play();
  if(navigator.mediaSession&&typeof MediaMetadata!=='undefined')try{
    navigator.mediaSession.metadata=new MediaMetadata({title:names(track.n)+(track.i?' '+track.i:''),artist:reciters().find(x=>x[0]===track.voice)?.[1],album:'Nūr Daily'});
    for(const [action,fn] of Object.entries({play:()=>play(),pause:()=>audio.pause(),previoustrack:()=>skip(-1),nexttrack:()=>skip(1),stop:()=>close()}))navigator.mediaSession.setActionHandler(action,fn)
  }catch{}
 }
 function start(n,i=0,pos=0,series=false,voice=chooseVoice(),fallback=false){
  if(!(n>=1&&n<=114))return;
  if(!series){
   $('.verse-row.reciting')?.classList.remove('reciting');
   remember();chain=familyActive()?'single':'continue';setTimer(0);
   narration.stop();
   const old=$('#quran-audio');if(old){old.pause();old.closest('.player')?.remove()}audioVerse=null
  }
  if(i&&(!series||!track?.i||track.n!==n))playlist=getRows(n);
  if(!i)playlist=[];
  track={n,i,voice,fallback};failed=false;previous=pos;clearPreload();
  const url=i?verseURL(n,i):chapter(n,voice);
  if(!url){audio.pause();mode='error';paint();return}
  source(url);
  if(!i)$('.verse-row.reciting')?.classList.remove('reciting');
  if(i&&page==='quran'&&readerSurah===n&&!familyActive()){
   $('.verse-row.reciting')?.classList.remove('reciting');const row=$('#ayah-'+i);
   if(row){row.classList.add('reciting');if(series&&!document.hidden)row.scrollIntoView({block:'center'})}
  }
 }
 function clearPreload(){if(ahead.getAttribute('src')){ahead.removeAttribute('src');ahead.load()}}
 function preload(){
  if(!track||ahead.getAttribute('src')||(familyActive()&&track.i&&!track.fallback))return;
  const {n,i,voice}=track,following=i?verseURL(n,i+1):null;
  if(following)ahead.src=following;
  else if(chain==='continue'&&n<114&&Number.isFinite(audio.duration)&&audio.duration-audio.currentTime<12)ahead.src=chapter(n+1,voice)
 }
 function skip(dir){
  if(!track||(familyActive()&&track.i&&!track.fallback))return;
  const {n,i,voice}=track;
  if(i&&i+dir>0&&playlist[i+dir-1]){start(n,i+dir,0,true,voice);return}
  if(n+dir>=1&&n+dir<=114)start(n+dir,0,0,true,voice)
 }
 function finish(){
   if(!track)return;
   const {n,i,voice}=track;
   if(familyActive()&&i&&!track.fallback){
    if(chain==='repeat')return start(n,i,0,true,voice);
    mode='done';setTimer(0);refresh();return
   }
   if(i&&playlist[i])return start(n,i+1,0,true,voice,track.fallback);
   if(chain==='repeat')return start(n,0,0,true,voice);
   if(chain==='continue'&&n<114)return start(n+1,0,0,true,voice);
   mode='done';remember();setTimer(0);refresh()
 }
 async function fallback(){
   if(!track||!audio.getAttribute('src'))return;
   const item=track;
   if(!item.i&&!failed){
    failed=true;previous=0;
    const folders={'ar.alafasy':'mishaari_raashid_al_3afaasee','ar.husary':'mahmood_khaleel_al-husaree','ar.abdulbasitmurattal':'abdul_basit_murattal'};
    source('https://download.quranicaudio.com/quran/'+folders[item.voice]+'/'+String(item.n).padStart(3,'0')+'.mp3');return
   }
   if(!item.i){
     if(!getRows(item.n).length&&!familyActive())await loadSurah(item.n);
     if(track!==item)return;
     if(getRows(item.n).length)return start(item.n,1,0,true,item.voice,true)
   }
   mode='error';refresh()
 }
 function setTimer(min){
   clearTimeout(stopTimer);stopAt=min?Date.now()+min*60000:0;
   if(min)stopTimer=setTimeout(()=>{audio.pause();stopAt=0;remember();refresh()},min*60000);
   refresh()
 }
 function close(){
   if(!track)return;
   remember();track=null;playlist=[];setTimer(0);audio.pause();audio.removeAttribute('src');audio.load();clearPreload();paint();
   $('.verse-row.reciting')?.classList.remove('reciting');
   if(navigator.mediaSession)try{navigator.mediaSession.metadata=null;['play','pause','stop','previoustrack','nexttrack'].forEach(a=>navigator.mediaSession.setActionHandler(a,null))}catch{}
 }
 audio.addEventListener('playing',()=>{if(track){mode='playing';refresh();preload()}});
 audio.addEventListener('loadedmetadata',()=>{if(previous&&Number.isFinite(audio.duration)){audio.currentTime=Math.min(previous,Math.max(0,audio.duration-1));previous=0}refresh()});
 audio.addEventListener('pause',()=>{if(track){remember();refresh()}});
 audio.addEventListener('ended',finish);
 audio.addEventListener('error',fallback);
 audio.addEventListener('timeupdate',()=>{if(!track)return;refresh();preload();if(Date.now()-lastRemember>5000){remember();lastRemember=Date.now()}});
 window.addEventListener('pagehide',remember);window.addEventListener('resize',setSpace);
 document.addEventListener('input',e=>{if(e.target.id==='stream-seek'&&Number.isFinite(audio.duration))audio.currentTime=+e.target.value});
 document.addEventListener('change',e=>{
  const target=e.target;
  if(target.id==='stream-order'){chain=target.value;clearPreload();preload()}
  if(target.id==='stream-chapter'||target.id==='stream-voice'){
    if(target.id==='stream-voice'){p.config.voice=target.value;save();resetLibrary()}
    $('#recite-options').innerHTML=panel(+$('#stream-chapter').value)
  }
 });
 document.addEventListener('click',e=>{
  const d=e.target.closest('[data-action]')?.dataset;if(!d)return;
  switch(d.action){
   case 'stream':start(+d.surah,+d.verse||0);break;
   case 'stream-resume':{const s=saved();if(s)start(s.n,0,s.pos);break}
   case 'stream-pause':if(mode==='error'||mode==='done')start(track.n,mode==='done'&&!(familyActive()&&track.i&&!track.fallback)?0:track.i,0,true,track.voice);else if(audio.paused)play();else audio.pause();break;
   case 'stream-prev':skip(-1);break;
   case 'stream-next':skip(1);break;
   case 'stream-stop':close();break;
   case 'stream-timer':openModal(t('Sleep timer','مؤقت النوم'),'<div class="filters">'+[5,10,15,30,60,0].map(m=>btn(m?m+t(' minutes',' دقيقة'):t('No timer','بلا مؤقت'),'sleep-after','btn secondary',attr('minutes',m))).join('')+'</div>');break;
   case 'sleep-after':setTimer(+d.minutes);closeModal();break;
   case 'switch-lang':case 'set-lang':case 'kids-lang':if(track)queueMicrotask(paint);break;
  }
 });
 return {panel,catalog,close,start,measure:setSpace};
})();
