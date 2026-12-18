'use strict';
// Optional supervised sessions in this tab. No child identity, writing or recordings.
let kidMode='',kidLang='',kidIndex=-1,kidChoice='',kidSwap=false,gateAnswer=0;
// A Kids visit belongs to its own history entry. Opening the main URL always
// opens Nūr Daily, even in a tab used for an earlier supervised session.
function kidsRoute(){
 const value=window.history?.state?.nurKids;
 if(window.location?.hash==='#recite')return value?.level==='recite'?value:{level:'recite',lang:p.config.lang,homeBefore:false};
 if(window.location?.hash!=='#kids')return null;
 return ['together','explore','recite'].includes(value?.level)?value:null
}
const initialKids=kidsRoute();
if(initialKids){kidMode=initialKids.level;kidLang=initialKids.lang==='ar'?'ar':'en'}
try{sessionStorage.removeItem('nur-family-session')}catch{}
function familyActive(){return !!kidMode}
function familyLanguage(){return kidMode?kidLang:p.config.lang}
const kidWord=pair=>t(...pair);
function kidSession(enter=false){
 try{
  const old=kidsRoute();
  const homeBefore=enter?!window.location.hash:old?.homeBefore;
  const state={nurKids:{level:kidMode,lang:kidLang,homeBefore}};
  const hash=kidMode==='recite'?'#recite':'#kids';
  if(enter)window.history.pushState(state,'',hash);
  else if(old)window.history.replaceState(state,'',hash)
 }catch{} // Embedded previews sometimes restrict history. Home still works.
}
function kidStars(){
 try{const found=JSON.parse(sessionStorage.getItem('nur-story-garden-'+kidMode));if(Array.isArray(found))return [...new Set(found.filter(i=>Number.isInteger(i)&&!!kidStories[i]))]}catch{}
 return []
}
function gardenMark(){return '<svg class="garden-mark" width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 15v4l9 3 9-3v-4l-9 3z" fill="currentColor"/><path d="M12 18C13 9 6 6 4 6m8 9c1-3 2-6 6-8" stroke="currentColor" stroke-width="1.7"/><path d="M12 12C2 13 1 5 1 3q12 0 11 9M13 10Q13 1 23 1q0 11-10 9" fill="currentColor"/></svg>'}
function practiceEntry(direct=false){
 const title=t('Listen & recite','أستمع وأتلو');
 const detail=t('Choose your own surah and ayahs','اختر السورة والآيات التي تودّ تلاوتها');
 return btn('<span class="practice-icon launch-image image-audio" aria-hidden="true"></span><span><b>'+title+'</b><span>'+detail+'</span></span>',direct?'kids-enter':'kids-practice','practice-entry',direct?attr('level','recite'):'')
}
function openFamily(){
 openModal(t('Nūr Kids','نور للأطفال'),`${kidPractice.active()?'':practiceEntry(true)}
 <h3 class="kid-story-label">${t('Illustrated stories','قصص مصوّرة')}</h3>
 <div class="kid-levels">${[['together',t('Listen together','نستمع معاً'),t('Ages 5–7 • Read together with a slower voice and guided choices','٥–٧ سنوات • قراءة مشتركة مع سرد أبطأ وخيارات موجّهة')],['explore',t('Read and think','نقرأ ونفكّر'),t('Ages 8–12 • Read an ayah and discuss an extra question','٨–١٢ سنة • تلاوة آية وسؤال إضافي للنقاش')]].map(([level,label,info])=>btn('<span class="level-art" aria-hidden="true">'+storyPicture(level==='together'?0:1)+'</span><span class="level-copy"><b>'+label+'</b><span>'+info+'</span></span>','kids-enter','kid-level',attr('level',level))).join('')}</div>
 <p class="small">${t('Stay with your child. Garden progress stays in this tab. Recitation practice uses no microphone.','رافق طفلك أثناء النشاط. تبقى أزهار الحديقة في علامة التبويب هذه. لا يتطلب التدريب على التلاوة ميكروفونًا.')}</p>
 <p class="small">${t('These stories are fiction. The short meanings are teaching notes awaiting review. Recitation streams online. Stories and explanations use AI narration. Quran recitation uses recordings of a human reciter.','القصص من الخيال. المعاني المبسّطة ملاحظات تعليمية بانتظار المراجعة. القصص والشروح بأصوات مولّدة بالذكاء الاصطناعي، أمّا التلاوة فهي تسجيلات لقارئ القرآن عبر الإنترنت.')}</p>`);
}
function gardenArt(stars){
 const colors=['#faad63','#f4ce5a','#e88278'];
 const blooms=kidStories.map((_,i)=>{
  const tall=i%3===1?62:41+(i%2)*20,done=stars.includes(i);
  return `<g transform="translate(${37+i*42} ${200+Math.round(Math.cos(i)*9)})">
   <path d="M0 0 Q8 -18 0 -${done?tall:18}M3 -10Q-17 -8 -16 -25Q-2 -25 3 -10M3 -15Q21 -13 20 -30Q6 -30 3 -15" fill="#286647" stroke="#235638" stroke-width="3"/>
   ${done?'<g transform="translate(0 -'+tall+')"><g class="petal">'+[0,60,120,180,240,300].map(a=>'<ellipse cy="-10" rx="7" ry="11" transform="rotate('+a+')" fill="'+colors[i%3]+'"/>').join('')+'<circle r="7" fill="#fff2b7"/></g></g>':''}</g>`
 }).join('');
 return `<svg class="garden-art" aria-hidden="true" viewBox="0 0 410 222"><defs>
 <linearGradient id="kidSun" x2="0" y2="1"><stop stop-color="#ffe798"/><stop offset="1" stop-color="#f4b962"/></linearGradient></defs>
 <circle cx="276" cy="78" r="53" fill="#fff4c9" opacity=".65"/><circle cx="276" cy="78" r="42" fill="url(#kidSun)"/>
 <path class="kid-cloud" d="M35 75q4-15 23-14 29-45 62-3 23-5 32 17zM290 100q5-18 24-16 27-42 55-5 24-1 27 21z" fill="white" opacity=".87"/>
 <path class="kid-birds" d="M160 43q12 1 15 10 5-10 16-9M200 26q9 1 12 8 4-8 12-8" stroke="#54817a" stroke-linecap="round" stroke-width="3" fill="none"/>
 <path d="M25 212Q205 20 405 173L405 222H25" fill="#93c5a6"/>
 <path d="M0 158Q82 85 210 162T409 150L409 222H0" fill="#66a880"/>
 <path d="M0 204Q120 155 243 186T410 178V222H0Z" fill="#b1d576"/>${blooms}</svg>`
}

let kidStep=0;
function storyPicture(i){
 return `<span class="story-picture" aria-label="${esc(kidWord(kidStories[i][11]))}" role="img"><span style="--tile-x:${(i%3)*50}%;--tile-y:${Math.floor(i/3)*50}%"></span></span>`;
}
const verseLabel=(n,v)=>esc(titleSurah(n))+' <bdi dir="ltr">'+n+':'+v+'</bdi>';
function gardenPage(){
 const stars=kidStars(),all=stars.length===kidStories.length;
 return `<section class="kid-hero"><div><small>${t('My learning garden','حديقة تعلّمي')}</small><h1>${all?t('Your garden is in bloom!','أزهرت حديقتك!'):t('Stories with the Quran','قصص مع القرآن')}</h1><p>${t('Listen to an ayah. Read a story. Find the connection.','استمع إلى آية، واقرأ قصة، واكتشف الصلة بينهما.')}</p><span class="garden-count">${t('Flowers','الأزهار')} <b dir="ltr">${stars.length} / ${kidStories.length}</b></span></div>${gardenArt(stars)}</section>
 ${practiceEntry()}
 <div class="kids-shelf">${kidStories.map(([n,v,name],i)=>btn(`${storyPicture(i)}<span class="shelf-info"><small>${verseLabel(n,v)}</small><b>${esc(kidWord(name))}</b>${stars.includes(i)?'<span class="story-finished">✓ '+t('Read again','اقرأ مجدداً')+'</span>':''}</span>`,'kids-story','story-cover',attr('index',i),'aria-label="'+esc(kidWord(name)+' · '+titleSurah(n)+' '+n+':'+v+(stars.includes(i)?t(' · Completed',' · مكتملة'):''))+'"')).join('')}</div>
 ${stars.length?'<div class="garden-reset">'+btn(t('Clear garden','مسح الحديقة'),'kids-clear','btn ghost')+'</div>':''}`
}
function readStoryButton(){
 const label=kidStep===0?t('Read the meaning','اقرأ المعنى'):kidStep===1?t('Read the story aloud','اقرأ القصة بصوت عالٍ'):kidChoice==='yes'?t('Read the reflection','اقرأ التأمّل'):t('Read the question','اقرأ السؤال');
 return btn(navArt('listen')+label,'kids-read','btn secondary kid-say',attr('read',label))
}
function kidActivity(){
 const [n,v,title,question,yes,no,reason,extra,opening,ending,hint]=storyForAge(kidIndex,kidMode),older=kidMode==='explore',ok=kidChoice==='yes';
 const order=kidSwap?[no,yes]:[yes,no],key=n+':'+v;
 const next=kidStories.findIndex((_,i)=>!kidStars().includes(i));
 const sections=[t('Ayah','الآية'),t('Story','القصة'),t('Reflect','نتأمّل')];
 const tabs=sections.map((s,i)=>btn('<span aria-hidden="true">'+(i+1)+'</span>'+s,'kids-step','book-tab',attr('step',i),i===kidStep?'aria-current="step"':'')).join('');
 let pageBody='';
 if(kidStep===0)pageBody=`<p class="verse-credit">${verseLabel(n,v)}</p>
 <p class="kid-ayah" lang="ar" dir="rtl">${esc(offlineQuran[n][v-1][0])}</p>
 <div class="family-recordings">
 ${btn(t('Listen to this ayah','استمع إلى الآية'),'kids-verse','btn primary')}
 ${btn(t('Play full surah','استمع للسورة كاملة'),'stream','btn ghost',attr('surah',n))}
 ${btn(navArt('quran')+t('Choose an ayah to recite','اختر آية لتلاوتها'),'kids-practice','btn secondary practice-from-story')}
 </div><small class="voice-credit">${t('Recited by Mishary Alafasy','بصوت مشاري العفاسي')}</small>
 <div class="book-meaning"><b>${t('A simple meaning','المعنى بأسلوب مبسّط')}</b><p>${esc(kidWord(companionMeanings[key]))}</p></div>
 <div class="book-actions">${readStoryButton()}${btn(t('Open the story','افتح القصة'),'kids-step','btn',attr('step',1))}</div>`;
 if(kidStep===1)pageBody=`<div class="verse-credit">${t('An original story','قصة من تأليفنا')}</div>
 <div class="story-text"><p>${esc(kidWord(opening))}</p><p>${esc(kidWord(ending))}</p></div>
 <div class="book-actions">${readStoryButton()}${btn(t('Let’s reflect','لنتأمّل'),'kids-step','btn',attr('step',2))}</div>`;
 if(kidStep===2)pageBody=`<p class="verse-credit">${verseLabel(n,v)}</p>
 <h2>${esc(kidWord(question))}</h2>
 <div class="book-options">${order.map(x=>btn(esc(kidWord(x)),'kids-pick','kid-answer '+(kidChoice===(x===yes?'yes':'no')?(ok?'correct':'retry'):''),attr('choice',x===yes?'yes':'no'),ok?'disabled':'')).join('')}</div>
 <div id="kid-feedback" tabindex="-1" role="status">${ok?'<b>'+t('The story and the ayah','القصة والآية')+'</b><p>'+esc(kidWord(reason))+'</p>'+(older?'<b>'+t('Talk together','نتحدّث معاً')+'</b><p>'+esc(kidWord(extra))+'</p>':'')+'<div class="earned">'+gardenMark()+t('A flower for your garden','زهرة لحديقتك')+'</div>':kidChoice?esc(kidWord(hint)):''}</div>
 <div class="book-actions">${readStoryButton()}${ok?(next>=0?btn(t('Next story','القصة التالية'),'kids-story','btn',attr('index',next)):btn(t('See my garden','شاهد حديقتي'),'kids-home','btn')):btn(t('Hear the ayah again','اسمع الآية مجدداً'),'kids-verse','btn secondary')}</div>`;
 return `<div class="kid-crumb">${btn(gardenMark()+t('My garden','حديقتي'),'kids-home','btn secondary')}<small>${t('Story','قصة')} <bdi dir="ltr">${kidIndex+1} / ${kidStories.length}</bdi></small></div>
 <article class="story-spread"><div class="book-art">${storyPicture(kidIndex)}<div class="cover-label"><small>${verseLabel(n,v)}</small><h1>${esc(kidWord(title))}</h1></div></div>
 <section class="book-leaf"><nav class="book-tabs" aria-label="${t('Story pages','صفحات القصة')}">${tabs}</nav>
 <div class="book-body">${pageBody}</div></section></article>`;
}

function renderFamily(){
 const lang=familyLanguage();document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 document.title=kidPractice.active()?t('Nūr Kids | Listen & recite','نور للأطفال | أستمع وأتلو'):t('Nūr Kids | My garden','نور للأطفال | حديقتي');document.body.classList.add('family');
 $('#app').innerHTML=`<main id="main" class="family-space" tabindex="-1"><header class="kid-header">
 <b><span class="launch-image image-kids" aria-hidden="true"></span>${t('Nūr Kids','نور للأطفال')}</b>
 ${btn(t('العربية','English'),'kids-lang','btn ghost kid-language')}
 ${btn(navArt('today')+t('Back to Nūr Daily','العودة إلى نور اليومي'),'kids-exit','btn kid-daily-home')}
 </header>
 ${kidPractice.active()?kidPractice.page():kidIndex<0?gardenPage():kidActivity()}</main>`;
 window.nurMotion?.mount();
}

function stopStory(){narration.stop()}
function kidRead(){
 if(kidIndex<0)return;
 if(narration.active()){stopStory();return}
 const heading=kidStep===0?t('A simple meaning','المعنى بأسلوب مبسّط'):kidStep===1?kidWord(kidStories[kidIndex][2]):t('Reflect','نتأمّل');
 narration.play(narration.kidKeys(),heading)
}

function enterFamily(level,lang,record=true){
 if(!['together','explore','recite'].includes(level))return;
 const wasChild=familyActive();kidPractice.close();
 if(page==='journal')saveDraft();
 closeModal();lockJournal();clearTimer();listening.close();stopStory();$('#quran-audio')?.pause();
 audioVerse=null;sidebarOpen=false;page='today';kidIndex=-1;kidStep=0;kidChoice='';kidSwap=false;
 kidLang=lang==='ar'?'ar':'en';kidMode=level;
 if(level==='recite')kidPractice.open();
 if(record)kidSession(!wasChild);
 renderFamily();window.scrollTo(0,0);$('#main')?.focus({preventScroll:true})
}
function backToDaily(){
 if(!familyActive())return;
 // Close the child players before switching profiles so adult resume positions stay intact.
 kidPractice.close();listening.close();stopStory();
 kidMode=kidLang=kidChoice='';gateAnswer=0;kidIndex=-1;kidStep=0;kidSwap=false;
 const current=kidsRoute();
 if(current)try{
  if(current.homeBefore&&window.history.length>1)window.history.back();
  else window.history.replaceState(null,'',window.location.pathname+window.location.search)
 }catch{}
 navigate('today');pulse()
}
window.addEventListener('popstate',()=>{
 const route=kidsRoute();
 if(!route&&familyActive())backToDaily();
 else if(route&&route.level!==kidMode)enterFamily(route.level,route.lang,false)
});
function kidGate(){
 const a=11+Math.floor(Math.random()*11),b=3+Math.floor(Math.random()*6);gateAnswer=a*b;
 openModal(t('For grown-ups','للكبار'),`<p>${t('To remove all flowers from this reading level, solve the question.','لمسح جميع أزهار هذا المستوى، أجب عن السؤال.')}</p>
 <form id="kid-clear-form"><label for="grown-answer" dir="ltr">${a} × ${b} = ?</label>
 <input type="text" inputmode="numeric" required maxlength="3" autocomplete="off" id="grown-answer" class="input">
 <p id="grown-response" role="status"></p>
 <button type="submit" class="btn full">${t('Clear garden','مسح الحديقة')}</button></form>`);
}
document.addEventListener('submit',e=>{
 if(e.target.id!=='kid-clear-form'||!familyActive())return;
 e.preventDefault();
 if(!gateAnswer||+normalized($('#grown-answer').value)!==gateAnswer){$('#grown-response').textContent=t('Ask a grown-up for help.','استعن بأحد الكبار.');return}
 closeModal();listening.close();stopStory();
 try{sessionStorage.removeItem('nur-story-garden-'+kidMode)}catch{}
 gateAnswer=0;renderFamily();window.scrollTo(0,0);$('#main')?.focus({preventScroll:true})
});
document.addEventListener('click',e=>{
 const d=e.target.closest('[data-action]')?.dataset;
 if(d?.action==='stream'&&familyActive())stopStory();
 if(!d?.action?.startsWith('kids-'))return;
 switch(d.action){
  case 'kids-open':kidPractice.silence();openFamily();return;
  case 'kids-practice':{
   if(!familyActive())return;
   listening.close();stopStory();
   const [n,v]=kidStories[kidIndex]||[1,1];kidPractice.open(n,v);break
  }
  case 'kids-return':kidPractice.close();break;
  case 'kids-enter':enterFamily(d.level,familyLanguage());return;
  case 'kids-home':listening.close();kidStep=0;kidIndex=-1;kidChoice='';break;
  case 'kids-story':if(!kidStories[+d.index])return;listening.close();kidStep=0;kidIndex=+d.index;kidSwap=Math.random()>.5;kidChoice='';break;
  case 'kids-step':if(!['0','1','2'].includes(d.step)||kidIndex<0)return;kidStep=+d.step;break;
  case 'kids-verse':{const [n,v]=kidStories[kidIndex];stopStory();listening.start(n,v);return}
  case 'kids-read':kidRead();return;
  case 'kids-lang':kidLang=kidLang==='en'?'ar':'en';kidSession();break;
  case 'kids-exit':backToDaily();return;
  case 'kids-clear':stopStory();kidGate();return;
  case 'kids-pick':{
   kidChoice=d.choice;
   if(kidChoice==='yes')try{sessionStorage.setItem('nur-story-garden-'+kidMode,JSON.stringify([...new Set([...kidStars(),kidIndex])]))}catch{}
   break;
  }
 }
 stopStory();renderFamily();
 if(d.action==='kids-pick'){$('#kid-feedback')?.focus();$('#kid-feedback')?.scrollIntoView?.({block:'nearest'})}else{window.scrollTo(0,0);$('#main')?.focus({preventScroll:true})}
});
