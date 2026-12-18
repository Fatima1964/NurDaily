'use strict';
// Surah lengths checked against the Al Quran Cloud metadata and every index in
// Tanzil Uthmani 1.1. The recitation CDN uses a single 1-based ayah number.
const kidPractice=(()=>{
 const counts=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
 const offset=[0];for(const size of counts)offset.push(offset.at(-1)+size);
 const valid=(n,i)=>Number.isInteger(n)&&Number.isInteger(i)&&i>0&&i<=counts[n-1];
 const url=(n,i,quality=128)=>valid(n,i)?'https://cdn.islamic.network/quran/audio/'+quality+'/ar.alafasy/'+(offset[n-1]+i)+'.mp3':'';
 let s=null,texts=null,reading=false,unavailable=false;
 let audio=null,nextAudio=null,generation=0;
 const active=()=>s!==null;
 const numbered=(low,high)=>Array.from({length:high-low+1},(_,i)=>[i+low,String(i+low)]);
 async function readText(){
  if(texts||reading)return;
  reading=true;unavailable=false;
  try{
   const response=await fetch('assets/tanzil-uthmani.xml?v=1.1',{signal:AbortSignal.timeout(16000)});
   if(!response.ok)throw Error();
   const data=new DOMParser().parseFromString(await response.text(),'application/xml');
   const chapters=Array.from(data.getElementsByTagName('sura'));
   if(chapters.length!==counts.length)throw Error();
   texts=chapters.map((chapter,index)=>{
    const ayahs=Array.from(chapter.getElementsByTagName('aya'));
    if(+chapter.getAttribute('index')!==index+1||ayahs.length!==counts[index])throw Error();
    return ayahs.map((ayah,j)=>{
     const text=ayah.getAttribute('text');
     if(!text||+ayah.getAttribute('index')!==j+1)throw Error();
     return text
    })
   })
  }catch{unavailable=true}
  finally{reading=false;if(s)paintVerse()}
 }
 function release(){
  generation++;if(s)s.resume=null;
  if(audio){
   audio.onplaying=audio.onpause=audio.onended=audio.onerror=audio.ontimeupdate=null;
   audio.pause();audio.removeAttribute('src');audio.load();audio=null
  }
  if(nextAudio){nextAudio.removeAttribute('src');nextAudio.load();nextAudio=null}
 }
 function silence(){
  if(!s)return;
  release();s.phase='ready';s.round=1;s.manual=false;paintControls()
 }
 function close(){release();s=null}
 function open(n=1,i=1){
  if(!valid(n,i))return;
  close();
  s={n,first:i,last:i,i,kind:'one',turn:true,repeat:1,round:1,phase:'ready',hidden:false,manual:false};
  readText()
 }
 function choices(){
  const size=counts[s.n-1];
  const groups=[['one',t('One ayah','آية واحدة')],['range',t('Range','عدّة آيات')],['all',t('Full surah','السورة كاملة')]];
  const range=s.kind==='range';
  return `<div class="practice-config">
   ${field('practice-surah',t('Surah','السورة'),surahSelect('practice-surah',s.n))}
   <div class="practice-group" role="group" aria-label="${t('Passage length','عدد الآيات')}">
    ${groups.map(([id,label])=>btn(label,'passage-kind','passage-tab',attr('kind',id),'aria-pressed="'+(s.kind===id)+'"')).join('')}
   </div>
   <div class="practice-numbers">
   ${s.kind==='all'?'<p>'+t('All ayahs','جميع الآيات')+' · <bdi dir="ltr">1 – '+size+'</bdi></p>':
    field('practice-from',range?t('From ayah','من الآية'):t('Ayah','الآية'),select('practice-from',numbered(1,size-(range?1:0)),s.first))+
    (range?field('practice-to',t('To ayah','إلى الآية'),select('practice-to',numbered(s.first+1,size),s.last)):'')}
   </div>
   ${field('practice-repeats',t('Hear each ayah','تكرار كل آية'),select('practice-repeats',[[1,t('Once','مرة واحدة')],[2,t('Twice','مرّتين')],[3,t('3 times','٣ مرّات')],[5,t('5 times','٥ مرّات')]],s.repeat))}
   <label class="practice-check"><input type="checkbox" id="practice-wait" ${s.turn?'checked':''}><span>${t('Pause for my turn','توقّف لأتلو بنفسي')}</span></label>
   <p id="practice-hint">${guide()}</p>
  </div>`
 }
 function guide(){
  if(s.turn)return t('Recite aloud at your own pace.','اتلُ الآية بصوتك وخذ وقتك.');
  return s.kind==='one'?t('Listen without a practice pause.','استمع دون توقّف للتدريب.'):t('Listen through the last ayah you chose.','استمع حتى نهاية آخر آية اخترتها.')
 }
 function words(){
  if(!texts){
   if(unavailable)return `<div class="verse-retry">${t('The Arabic text did not load.','تعذّر تحميل نص الآية.')} ${btn(t('Try again','حاول مجدداً'),'passage-retry','btn secondary sm')}</div>`;
   return `<p role="status">${t('Loading the ayah…','جارٍ تحميل الآية…')}</p>`
  }
  if(s.hidden)return `<p class="memory-prompt">${t('Try reciting from memory.','جرّب التلاوة من ذاكرتك.')}</p>`;
  return `<p class="practice-ayah" dir="rtl" lang="ar" tabindex="0">${esc(texts[s.n-1][s.i-1])}</p>`
 }
 function verse(){
  const intro=s.last===s.first?'':`<span class="passage-progress" dir="ltr">${s.i-s.first+1} / ${s.last-s.first+1}</span>`;
  return `<div class="passage-heading"><h2 id="passage-title">${verseLabel(s.n,s.i)}</h2>${intro}</div>
   <div class="practice-words">${words()}</div>
   ${texts?btn(s.hidden?t('Show ayah','أظهر الآية'):t('Hide ayah','أخفِ الآية'),'passage-hide','btn ghost passage-hide','','aria-pressed="'+s.hidden+'"'):''}`
 }
 function status(){
  switch(s.phase){
   case 'loading':return t('Loading recitation…','جارٍ تحميل التلاوة…');
   case 'playing':return t('Listen closely','استمع بتركيز')+(s.repeat>1?' · '+s.round+' / '+s.repeat:'');
   case 'paused':return t('Paused','توقّفت التلاوة مؤقتًا');
   case 'turn':return t('Your turn. Recite aloud.','دورك الآن. اتلُ بصوتك.');
   case 'done':return t('You reached the end of your passage.','وصلتَ إلى نهاية المقطع.');
   case 'error':return t('Check your connection and try again.','تحقّق من الاتصال بالإنترنت وحاول مجدّدًا.');
   default:return t('Listen first or recite on your own.','استمع أولًا أو اتلُ بنفسك.')
  }
 }
 function playLabel(){
  switch(s.phase){
   case 'loading':case 'playing':return t('Pause','إيقاف مؤقّت');
   case 'paused':return t('Resume','متابعة');
   case 'error':return t('Try audio again','أعِد المحاولة');
   case 'turn':return t('Listen again','استمع مجدّدًا');
   case 'done':return t('Start again','ابدأ من جديد');
   default:return t('Listen','استمع')
  }
 }
 function turnLabel(){
  if(s.phase==='turn')return s.i===s.last?t('I’m done','انتهيت'):t('Next ayah','الآية التالية');
  return t('Recite now','أتلو الآن')
 }
 function controls(){
  return `<div class="practice-actions">
   <div role="status" id="passage-state" aria-atomic="true">${status()}</div>
   <div class="passage-buttons">
   ${btn(navArt('listen')+'<span id="passage-play-text">'+playLabel()+'</span>','passage-play','btn')}
   ${btn(turnLabel(),'passage-turn','btn secondary','','id="passage-turn"')}
   </div>
   <div class="passage-controls">
   ${btn(t('Previous','السابق'),'passage-previous','btn ghost','','id="passage-previous"'+(s.i===s.first?' disabled':'')+(s.first===s.last?' hidden':''))}
   ${btn(t('Stop','إيقاف'),'passage-stop','btn ghost','','id="passage-stop"'+(s.phase==='ready'?' hidden':''))}
   ${btn(t('Next','التالي'),'passage-next','btn ghost','','id="passage-next"'+(s.i===s.last?' disabled':'')+(s.first===s.last||s.phase==='turn'?' hidden':''))}
   </div>
  </div>`
 }
 function page(){
  const back=kidMode==='recite'?btn(gardenMark()+t('Illustrated stories','قصص مصوّرة'),'kids-open','btn secondary'):
   btn(gardenMark()+(kidIndex<0?t('My garden','حديقتي'):t('Back to story','العودة إلى القصة')),'kids-return','btn secondary');
  return `<section class="kids-practice" aria-labelledby="practice-title">
   <div class="practice-title"><h1 id="practice-title">${t('Listen & recite','أستمع وأتلو')}</h1>${back}</div>
   <div class="practice-spread">
    <div id="practice-settings">${choices()}</div>
    <div class="practice-reader">
     <div id="practice-verse">${verse()}</div>
     ${controls()}
     <p class="practice-source">${t('Recited by Mishary Alafasy','تلاوة مشاري العفاسي')} · ${t('Text','النص')} <a href="https://tanzil.net/" target="_blank" rel="noopener noreferrer">${t('Tanzil Project','مشروع تنزيل')}</a></p>
    </div>
   </div>
  </section>`
 }
 function paintVerse(){
  const place=$('#practice-verse');
  if(s&&place)place.innerHTML=verse()
 }
 function paintControls(){
  const message=$('#passage-state');if(!s||!message)return;
  message.textContent=status();message.dataset.phase=s.phase;
  $('#passage-play-text').textContent=playLabel();
  $('#passage-turn').textContent=turnLabel();
  $('#passage-stop').hidden=s.phase==='ready';
  const prev=$('#passage-previous'),next=$('#passage-next');
  prev.hidden=s.last===s.first;next.hidden=prev.hidden||s.phase==='turn';
  prev.disabled=s.i===s.first;next.disabled=s.i===s.last
 }
 function changeSelection(n,kind,first,last,focus){
  if(!valid(n,first)||!valid(n,last)||first>last||!['one','range','all'].includes(kind))return;
  release();
  Object.assign(s,{n,kind,first,last,i:first,phase:'ready',round:1,manual:false,hidden:false});
  const settings=$('#practice-settings');
  if(settings)settings.innerHTML=choices();
  paintVerse();paintControls();
  if(focus)$(focus)?.focus({preventScroll:true})
 }
 function chooseKind(kind){
  const max=counts[s.n-1];
  let first=kind==='all'?1:s.first,last=first;
  if(kind==='range'){first=Math.min(first,max-1);last=s.kind==='range'?s.last:first+1}
  if(kind==='all')last=max;
  if(kind!==s.kind&&['one','range','all'].includes(kind))
   changeSelection(s.n,kind,first,last,'[data-kind="'+kind+'"]')
 }

 function go(i){
  if(!s||!Number.isInteger(i)||i<s.first||i>s.last)return false;
  release();s.i=i;s.round=1;s.phase='ready';s.manual=false;
  paintVerse();paintControls();return true
 }
 function turn(manual){
  release();s.manual=manual;s.phase='turn';paintControls()
 }
 function ended(){
  if(s.round<s.repeat){s.round++;start();return}
  if(s.turn){turn(false);return}
  if(s.i<s.last){s.i++;s.round=1;paintVerse();start();return}
  release();s.phase='done';paintControls()
 }
 function start(quality=128){
  // Reuse the gesture-authorized element for every verse, including on phones.
  const src=url(s.n,s.i,quality);
  if(!src||s.i<s.first||s.i>s.last)return;
  const ticket=++generation;
  if(!audio)audio=new Audio();
  const player=audio;
  if(nextAudio){nextAudio.removeAttribute('src');nextAudio.load();nextAudio=null}
  s.phase='loading';s.manual=false;paintControls();
  const current=()=>!!s&&ticket===generation&&audio===player;
  function fail(){
   if(!current()||s.phase==='error')return;
   if(quality===128){start(64);return}
   release();s.phase='error';paintControls()
  }
  player.onplaying=()=>{
   if(!current()||player.paused)return;
   s.phase='playing';paintControls();
   if(!s.turn&&s.i<s.last&&s.round===s.repeat&&!nextAudio){
    nextAudio=new Audio();nextAudio.preload='auto';nextAudio.src=url(s.n,s.i+1,quality)
   }
  };
  player.onpause=()=>{if(current()&&player.paused&&!player.ended&&s.phase==='playing'){s.phase='paused';paintControls()}};
  player.onerror=()=>{if(current()&&player.error)fail()};
  player.onended=()=>{if(current()&&player.ended)ended()};
  player.src=src;
  const request=()=>{
   player.play().catch(e=>{
    if(!current()||e.name==='AbortError')return;
    if(e.name==='NotAllowedError'){s.phase='paused';paintControls()}else fail()
   })
  };
  s.resume=request;request()
 }
 function toggle(){
  if(['playing','loading'].includes(s.phase)&&audio){
   s.phase='paused';audio.pause();paintControls();return
  }
  if(s.phase==='paused'&&audio){s.phase='loading';paintControls();s.resume();return}
  if(s.phase==='done')go(s.first);
  s.round=1;start()
 }
 function recite(){
  if(s.phase!=='turn'){
   if(s.phase==='done')go(s.first);
   turn(true);return
  }
  if(s.i===s.last){s.phase='done';paintControls();return}
  const manual=s.manual;
  if(go(s.i+1)){if(manual)turn(true);else start()}
 }
 function move(delta){
  const playing=['playing','loading'].includes(s.phase),manual=s.phase==='turn'&&s.manual;
  if(go(s.i+delta)){if(playing)start();else if(manual)turn(true)}
 }
 document.addEventListener('change',e=>{
  if(!s||!familyActive())return;
  const el=e.target,value=+el.value;
  switch(el.id){
   case 'practice-surah':
    if(valid(value,1))changeSelection(value,s.kind,1,s.kind==='all'?counts[value-1]:s.kind==='range'?2:1,'#practice-surah');
    break;
   case 'practice-from':
    if(s.kind==='one')changeSelection(s.n,'one',value,value,'#practice-from');
    else if(s.kind==='range')changeSelection(s.n,'range',value,Math.max(value+1,s.last),'#practice-from');
    break;
   case 'practice-to':
    if(s.kind==='range'&&value>s.first)changeSelection(s.n,'range',s.first,value,'#practice-to');
    break;
   case 'practice-repeats':if([1,2,3,5].includes(value)){s.repeat=value;s.round=1;paintControls()}break;
   case 'practice-wait':s.turn=!!el.checked;$('#practice-hint').textContent=guide();break
  }
 });
 document.addEventListener('click',e=>{
  if(!s||!familyActive())return;
  const d=e.target.closest('[data-action]')?.dataset;
  switch(d?.action){
   case 'passage-kind':chooseKind(d.kind);break;
   case 'passage-hide':s.hidden=!s.hidden;paintVerse();$('.passage-hide')?.focus({preventScroll:true});break;
   case 'passage-retry':readText();paintVerse();break;
   case 'passage-play':toggle();break;
   case 'passage-turn':recite();break;
   case 'passage-stop':silence();break;
   case 'passage-previous':move(-1);break;
   case 'passage-next':move(1);break
  }
 });
 window.addEventListener('pagehide',silence);
 if(kidMode==='recite')open();
 return {active,open,page,close,silence,url}
})();

