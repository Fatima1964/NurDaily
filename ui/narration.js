'use strict';
// Only authored learning text belongs here. Quran recordings stay in listening.js.
function narrationScripts(){
 const lines={};
 for(const lang of ['en','ar']){
  const label=x=>Array.isArray(x)?x[lang==='ar'?1:0]:x[lang];
  const put=(key,...items)=>{lines[lang+'-'+key]=items.map(label)};
  kidStories.forEach(([n,v,title,q,yes,no,why,talk,a,b,hint],i)=>{
   const young=storyForAge(i,'together');
   put('meaning-'+n+'-'+v,companionMeanings[n+':'+v]);
   put('story-'+i,title,a,b);put('early-'+i,title,young[8],young[9]);
   put('why-'+i,why);put('talk-'+i,talk);put('hint-'+i,hint);
   [q,yes,no].forEach((s,j)=>put('more-'+i+'-'+j,s));
   young.slice(3,6).forEach((s,j)=>put('first-'+i+'-'+j,s))
  });
  stories.forEach((s,i)=>put('listen-'+i,s.title,s.body));
  lessons.forEach((l,i)=>{
   put('lesson-'+i,l.title);
   l.pages.forEach((s,j)=>put('page-'+i+'-'+j,s.title,s.body))
  })
 }
 return lines
}
const narration=(()=>{
 const audio=new Audio(),scripts=narrationScripts(),rates=[.75,.9,1,1.1,1.2];
 audio.preload='none';
 let current=null,kidsSpeed=1,attempt=0;
 const keyFor=id=>voiceFiles.aliases[id]||id;
 const length=id=>voiceFiles.seconds[keyFor(id)]||0;
 const rate=()=>familyActive()?kidsSpeed:(rates.includes(p.config.speed)?p.config.speed:1);
 const clock=time=>Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0');
 const pretty=s=>clock(Math.max(1,Math.round(s)));
 const speedOptions=()=>rates.map(v=>`<option value="${v}" ${v===rate()?'selected':''}>${v}×</option>`).join('');
 const playIcon='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 2a1 1 0 011.5-.86l10 6a1 1 0 010 1.72l-10 6A1 1 0 013 14Z"/></svg>';
 const labelFor=lang=>lang==='ar'?t('Kareem · Arabic','كريم · العربية'):t('Heart · American English','هارت · الإنجليزية الأميركية');
 function settings(){
  const sample=(lang,title)=>btn(playIcon+'<span lang="'+lang+'">'+title+'</span><bdi dir="ltr">'+pretty(length(lang+'-early-0'))+'</bdi>','sample-voice','btn secondary sample-voice',attr('lang',lang));
  return `<section class="card voice-card" id="narrators" aria-labelledby="narrator-title">
   <div><h2 id="narrator-title">${t('Story and lesson voices','أصوات القصص والدروس')}</h2>
   <p>${t('Listen to Lina’s story in either language. Stories and lessons use AI narration.','استمع إلى قصة لينا بإحدى اللغتين. نستخدم أصواتًا مولّدة بالذكاء الاصطناعي للقصص والدروس.')}</p></div>
   <div class="voice-samples">${sample('en','English')}${sample('ar','العربية')}</div>
   <label class="voice-speed">${t('Speed','السرعة')}<select id="speech-rate" dir="ltr">${speedOptions()}</select></label>
  </section>`
 }
 function lessonKeys(i){
  return ['lesson-'+i,...lessons[i].pages.map((_,j)=>'page-'+i+'-'+j)]
 }
 function kidKeys(){
  const [n,v]=kidStories[kidIndex],older=kidMode==='explore',i=kidIndex;
  if(kidStep===0)return ['meaning-'+n+'-'+v];
  if(kidStep===1)return [(older?'story-':'early-')+i];
  if(kidChoice==='yes')return ['why-'+i,...(older?['talk-'+i]:[])];
  const prefix=(older?'more-':'first-')+i+'-';
  return [prefix+0,prefix+(kidSwap?2:1),prefix+(kidSwap?1:2),...(kidChoice==='no'?['hint-'+i]:[])]
 }
 const dock=()=>$('#narration-dock');
 function occupied(){
  if(!current||!dock())return;
  const style=document.documentElement.style,nav=$('.mobile-nav');
  if(nav)style.setProperty('--nav-height',nav.offsetHeight+'px');
  style.setProperty('--narration-height',dock().offsetHeight+'px')
 }
 function syncButtons(){
  const child=$('.kid-say');
  if(child?.dataset?.read)child.innerHTML=navArt('listen')+(current?t('Stop reading','إيقاف القراءة'):esc(child.dataset.read));
  for(const button of document.querySelectorAll('.sample-voice')){
   const selected=current?.sample&&current.lang===button.dataset.lang;
   button.setAttribute('aria-pressed',String(!!selected))
  }
 }
 function show(){
  const el=dock();if(!el||!current)return;
  const s=current;
  const fallback=s.failed&&window.speechSynthesis&&typeof SpeechSynthesisUtterance!=='undefined'&&!s.device;
  const info=s.failed?t('Audio unavailable. Check your connection.','تعذّر تشغيل الصوت. تحقق من الاتصال.'):s.device?t('Device voice','صوت الجهاز'):labelFor(s.lang);
  el.hidden=false;
  el.setAttribute('aria-label',t('Narration player','مشغّل السرد'));
  el.innerHTML=`<div class="voice-info"><strong dir="auto">${esc(s.title)}</strong><span role="status">${info}</span></div>
   ${s.failed?(fallback?btn(t('Use device voice','استخدم صوت الجهاز'),'voice-device','btn sm secondary'):''):s.device?'':`<div class="voice-track" dir="ltr"><span id="voice-clock">0:00</span><input type="range" id="voice-seek" min="0" max="${s.total}" value="0" step=".1" aria-label="${t('Seek in narration','موضع السرد')}"><span>${pretty(s.total)}</span></div>`}
   <div class="voice-actions">
    ${s.failed||s.device?'':`<select id="voice-rate" dir="ltr" aria-label="${t('Narration speed','سرعة السرد')}">${speedOptions()}</select>`}
    ${btn(s.failed?t('Retry','أعد المحاولة'):t('Pause','إيقاف مؤقت'),'voice-toggle','btn sm gold','','id="voice-toggle"')}
    ${btn(t('Stop','أوقف'),'voice-stop','btn sm secondary')}
   </div>`;
  document.body.classList.add('narrating');syncButtons();update();occupied()
 }
 function update(){
  if(!current||current.failed)return;
  const pos=Math.min(current.total,current.offsets[current.i]+(audio.currentTime||0));
  const toggle=$('#voice-toggle'),clockEl=$('#voice-clock'),seek=$('#voice-seek');
  if(clockEl)clockEl.textContent=clock(pos);
  if(seek)seek.value=pos;
  if(toggle){
   const text=current.paused?t('Resume','متابعة'):t('Pause','إيقاف مؤقت');
   if(toggle.textContent!==text)toggle.textContent=text
  }
 }
 function stop(){
  if(!current)return;
  const prev=current;current=null;attempt++;
  if(prev.device)window.speechSynthesis?.cancel();
  audio.pause();audio.removeAttribute('src');audio.load();
  const el=dock();
  if(el){el.hidden=true;el.innerHTML=''}
  document.body.classList.remove('narrating');syncButtons()
 }
 function fail(ticket){
  if(!current||ticket!==attempt||current.failed)return;
  current.failed=true;audio.pause();show()
 }
 function speakOnDevice(){
  if(!current?.failed||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return;
  const s=current,ticket=++attempt;
  const text=s.ids.slice(s.i).flatMap(id=>scripts[id]).map(part=>/[.!?؟]$/.test(part)?part:part+'.').join(' ');
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang=s.lang==='ar'?'ar':'en-US';utterance.rate=rate();
  const options=window.speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith(s.lang));
  const voice=options.find(v=>v.localService)||options[0];if(voice)utterance.voice=voice;
  s.failed=false;s.device=utterance;s.paused=false;
  utterance.onend=()=>{if(attempt===ticket)stop()};
  utterance.onerror=()=>fail(ticket);
  show();window.speechSynthesis.speak(utterance)
 }
 function resume(){
  const ticket=attempt;
  audio.play().catch(e=>{if(e.name!=='AbortError')fail(ticket)})
 }
 function load(i,seek=0,paused=false){
  const s=current;
  attempt++;s.i=i;s.failed=false;s.device=null;s.paused=paused;
  audio.src='voice/'+keyFor(s.ids[i])+'.mp3?v=6';
  audio.preload='auto';audio.defaultPlaybackRate=rate();audio.playbackRate=rate();
  if(seek>0)audio.currentTime=seek;
  if(!paused)resume();
  update()
 }
 function play(keys,title,lang=familyLanguage(),sample=false){
  if(!keys.length)return;
  const ids=keys.map(k=>lang+'-'+k);
  if(ids.some(id=>!scripts[id]||!length(id)))return toast(t('Audio unavailable.','الصوت غير متاح.'));
  stop();listening.close();$('#quran-audio')?.pause();
  let total=0;
  const offsets=ids.map(id=>{const start=total;total+=length(id);return start});
  current={ids,title,lang,sample,offsets,total,i:0};
  load(0);show()
 }
 function toggle(){
  const s=current;if(!s)return;
  if(s.failed){load(s.i);show();return}
  if(s.device){
   if(s.paused)window.speechSynthesis.resume();else window.speechSynthesis.pause();
   s.paused=!s.paused
  }else if(audio.paused){s.paused=false;resume()}else{audio.pause();s.paused=true}
  update()
 }
 function seekTo(pos){
  const s=current;if(!s||s.failed||s.device||!Number.isFinite(pos))return;
  pos=Math.max(0,Math.min(pos,s.total-.05));
  let i=s.offsets.length-1;while(i&&s.offsets[i]>pos)i--;
  if(i===s.i)audio.currentTime=pos-s.offsets[i];
  else load(i,pos-s.offsets[i],s.paused);
  update()
 }
 function setSpeed(v){
  if(!rates.includes(v))return;
  if(familyActive())kidsSpeed=v;
  else{p.config.speed=v;save()}
  audio.defaultPlaybackRate=v;audio.playbackRate=v;
  for(const id of ['#voice-rate','#speech-rate']){const el=$(id);if(el)el.value=String(v)}
 }
 audio.addEventListener('timeupdate',update);
 audio.addEventListener('playing',()=>{if(current&&!current.device&&!audio.paused){current.paused=false;update()}});
 audio.addEventListener('pause',()=>{if(current&&!current.device&&audio.paused&&!audio.ended){current.paused=true;update()}});
 audio.addEventListener('error',()=>{if(audio.error&&current&&!current.device)fail(attempt)});
 audio.addEventListener('ended',()=>{
  if(!current||current.device||current.failed||!audio.ended)return;
  if(current.i+1<current.ids.length)load(current.i+1);else stop()
 });
 document.addEventListener('click',e=>{
  const d=e.target.closest('[data-action]')?.dataset;
  switch(d?.action){
   case 'sample-voice':
    if(d.lang!=='en'&&d.lang!=='ar')break;
    if(current?.sample&&current.lang===d.lang){stop();break}
    play(['early-0'],scripts[d.lang+'-early-0'][0],d.lang,true);break;
   case 'voice-stop':stop();break;
   case 'voice-toggle':toggle();break;
   case 'voice-device':speakOnDevice();break;
   case 'kids-enter':kidsSpeed=1;break
  }
 });
 document.addEventListener('change',e=>{
  if(['speech-rate','voice-rate'].includes(e.target.id))setSpeed(+e.target.value)
 });
 document.addEventListener('input',e=>{if(e.target.id==='voice-seek')seekTo(+e.target.value)});
 window.addEventListener('resize',occupied);
 window.addEventListener('pagehide',stop);
 return {play,stop,kidKeys,lessonKeys,settings,active:()=>!!current,duration:key=>pretty(length(familyLanguage()+'-'+key))}
})();

