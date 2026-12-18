'use strict';
const STORAGE='nur-daily-v1'; let storageKey=STORAGE; const $=(q,root=document)=>root.querySelector(q);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const localDate=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const fromDate=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(k,n)=>{const d=fromDate(k);d.setDate(d.getDate()+n);return localDate(d)};
const timeMin=s=>{const [h,m]=String(s).split(':').map(Number);return 60*h+m};
const minTime=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const defaultConfig=()=>({name:'',level:'beginner',minutes:20,types:['quran','lesson','journal'],windows:[{id:uid(),start:'07:00',end:'08:00',days:[0,1,2,3,4,5,6]},{id:uid(),start:'13:00',end:'14:00',days:[0,1,2,3,4,5,6]},{id:uid(),start:'19:30',end:'21:00',days:[0,1,2,3,4,5,6]}],autoFit:true,discreet:false,tone:'warm',busy:[],custom:false,reminders:true,desktop:false,lead:5,quietStart:'22:00',quietEnd:'06:00',lang:'en'});
const makeProfile=name=>({id:uid(),config:{...defaultConfig(),name:name||''},plans:{},mastery:{},journal:[],bookmarks:[],hifz:{},notifications:[],notified:{},lastSurah:112,reviewNotes:{},activity:[]});
let state;
try{state=JSON.parse(localStorage.getItem(STORAGE));if(!state||!Array.isArray(state.profiles)||!state.profiles.length)throw 0;}catch{let p=makeProfile('');state={active:p.id,profiles:[p]};}
let p=state.profiles.find(x=>x.id===state.active)||state.profiles[0];state.active=p.id;
function normalize(){p.config={...defaultConfig(),...p.config};for(let k of ['plans','mastery','notified','hifz','reviewNotes'])p[k]||={};for(let k of ['journal','bookmarks','notifications','activity'])p[k]||=[];p.lastSurah||=112;p.config.anchors=(p.config.anchors||[]).filter(x=>x.date>=localDate());p.config.busy=(p.config.busy||[]).filter(x=>x.date>=localDate());p.config.zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';p.readAt||={};p.applied||={};}
normalize();
function save(){try{localStorage.setItem(storageKey,JSON.stringify(state));if(cloudReady){cloudDirty=true;localStorage.setItem(storageKey+':pending',String(cloudRevision));queueCloud();cloudStatus();}}catch{toast(t('Could not save on this device. Export your data from Settings.','تعذّر الحفظ على هذا الجهاز. صدّر بياناتك من الإعدادات.'));}}
const t=(en,ar)=>(typeof familyLanguage==='function'?familyLanguage():p.config.lang)==='ar'?ar:en;const loc=x=>x?.[p.config.lang]??x?.en??'';
function dateLabel(k,opts={weekday:'long',month:'long',day:'numeric'}){return fromDate(k).toLocaleDateString(p.config.lang==='ar'?'ar-LB':'en-GB',opts);}
const actions={quran:{label:L('Quran reading','قراءة القرآن'),desc:L('Read and reflect on a verse','اقرأ آية وتأملها'),icon:'▤',route:'quran'},lesson:{label:L('Guided lesson','درس موجّه'),desc:L('Learn one new concept','تعلّم مفهوماً جديداً'),icon:'◇',route:'learn'},journal:{label:L('Reflection journal','دفتر التدبر'),desc:L('Write one meaningful thought','دوّن فكرة نافعة'),icon:'✎',route:'journal'},listen:{label:L('Listen & reflect','استمع وتأمل'),desc:L('Listen to a surah or a story','استمع إلى سورة أو قصة'),icon:'♫',route:'listen'},hifz:{label:L('Hifz practice','مراجعة الحفظ'),desc:L('Review a verse at your pace','راجع آية بوتيرتك'),icon:'◈',route:'hifz'}};
const nav=[['today','⌂','Today','اليوم'],['planner','◷','My timetable','جدولي'],['learn','◇','Learning paths','مسارات التعلم'],['quran','▤','Quran reader','قارئ القرآن'],['listen','♫','Listen','استمع'],['hifz','◈','Memorization','الحفظ'],['journal','✎','Reflection journal','دفتر التدبر'],['progress','▥','My progress','تقدمي'],['sources','◎','Sources & integrity','المصادر والمراجعة'],['settings','⚙','Settings','الإعدادات']];
const navName=x=>{let n=nav.find(v=>v[0]===x)||nav[0];return t(n[2],n[3])};
let page='today', plannerDay=localDate(), selectedLesson=null, lessonPage=0, quizIdx=0, quizAnswers=[], quizSelected=null, quizChecked=false, quizResult=false, learningFilter='all', learningSearch='', explore=false, journalEdit=null, journalMood='', chosenStory=null, readerSurah=p.lastSurah, quranCache={}, quranLoading={}, quranErrors={}, quranShowMeanings=p.config.meaning!==false, quranFilter='all', quranFont=p.config.font||30, audioVerse=null, audioRepeat=1, hifzSurah=112,hifzIndex=0,hifzRevealed=false, hifzRepeat=3, sidebarOpen=false, toastTimer;
let modalAfter=null;
const btn=(label,action,cls='btn',data='',extra='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" '+data+' '+extra+'>'+label+'</button>';
const pill=(s,cls='')=>'<span class="pill '+cls+'">'+esc(s)+'</span>';
function toast(s){const node=$('#toast');if(!node)return;node.className='toast';node.textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{node.className='';node.textContent=''},3800);}
function nextLesson(){return course().find(x=>!p.mastery[x.id]?.passed)||course()[0]}
function availableWindows(key){return Routine.windows(p.config,key)}
function allocTasks(key){return Routine.tasks(p.config,key)}



function assignTimes(tasks,key,limit=0,existing=[]){return Routine.fit(p.config,key,tasks,limit??0,existing)}





function plan(key=localDate()){
 if(!p.plans[key]){p.plans[key]=Routine.daily(p.config,key,key===localDate()&&p.config.autoFit?nowMin():0);save()}
 return p.plans[key];
}
function sortTasks(arr){return arr.slice().sort((a,b)=>(a.time??9999)-(b.time??9999))}
function replan(key=localDate(),catchup=false,configChanged=false){let old=p.plans[key]||[],done=old.filter(x=>x.done),tasks=configChanged?allocTasks(key).filter(x=>!done.some(d=>d.type===x.type)):old.filter(x=>!x.done);
 if(!old.length&&!configChanged)tasks=allocTasks(key);
 if(!availableWindows(key).length&&!p.config.windows.some(w=>w.days.includes(fromDate(key).getDay()))&&!p.config.anchors.some(w=>w.date===key))tasks=[];
 for(const a of tasks)if(old.find(x=>x.type===a.type)?.muted)a.muted=true;
 let nowLimit=catchup&&key===localDate()?nowMin():null;p.plans[key]=[...done,...assignTimes(tasks,key,nowLimit,done)];save();
}
function planStats(key=localDate()){let a=plan(key);return {total:a.length,done:a.filter(x=>x.done).length,minutes:a.filter(x=>x.done).reduce((s,x)=>s+x.minutes,0),goal:p.config.minutes}}
function totalMinutes(){return Object.entries(p.plans).filter(([d])=>d<=localDate()).reduce((s,[d])=>s+logged(d),0)+p.activity.filter(x=>x.date<=localDate()).reduce((s,x)=>s+(x.actual||0),0)}
function streak(){let k=localDate(),n=0;let completed=k=>p.plans[k]?.some(x=>x.done)||p.activity.some(a=>a.date===k);if(!completed(k))k=addDays(k,-1);while(completed(k)){n++;k=addDays(k,-1)}return n}
function doneCount(){return Object.values(p.mastery).filter(x=>x.passed).length}
function notificationCount(){return p.notifications.filter(n=>!n.read).length}
function currentVerse(){return verses[Math.floor(Date.parse(localDate()+'T00:00:00Z')/86400000)%verses.length]}
function sessionStatus(task,key){if(task.done)return 'done';if(task.time==null)return 'flex';let now=new Date();if(key<localDate()||(key===localDate()&&now.getHours()*60+now.getMinutes()>task.time+task.minutes))return 'overdue';return 'upcoming'}
function nextScheduled(){return sortTasks(plan()).find(x=>!x.done&&x.time!=null&&sessionStatus(x,localDate())==='upcoming')||null}
function remainingText(task){if(!task)return t('No upcoming sessions','لا جلسات قادمة');let d=new Date();let m=task.time-(d.getHours()*60+d.getMinutes());if(m<=0)return t('Now','الآن');if(m<60)return m+' '+t('min','د');return Math.floor(m/60)+' '+t('h','س')+' '+(m%60)+' '+t('min','د')}
function friendlyTime(m){if(m==null)return t('Flexible','مرن');let h=Math.floor(m/60),mi=m%60;return minTime(m)}
function activityTitle(type,a){
 if(type==='lesson'){
   if(a?.done)return loc(lessons.find(l=>l.id===a.lesson)?.title)||loc(actions.lesson.label);
   return loc(nextLesson().title)
 }
 if(type==='quran')return a?.done?loc(actions.quran.label):titleSurah(resumeSurah())+' '+resumeRef();
 return loc(actions[type].label);
}
function toggleTask(key,id,force){
 if(key>localDate())return;
 const task=plan(key).find(x=>x.id===id);if(!task)return;
 task.done=force===undefined?!task.done:force;
 task.completedAt=task.done?new Date().toISOString():null;
 if(task.done&&task.type==='quran')task.ref=resumeRef();if(!task.done)delete task.ref;
 if(task.done&&task.type==='lesson')task.lesson=nextLesson().id;
 if(!task.done){delete task.actual;delete task.lesson}
 save();if(task.done)toast(t('A meaningful step completed. Well done!','أتممت خطوة نافعة، أحسنت!'));
 render();window.nurMotion?.taskChanged(id)
}
function completeActivity(type){
 const task=plan().find(x=>x.type===type&&!x.done);
 const extra=task||{id:uid(),type,date:localDate()};
 if(task){task.done=true;task.completedAt=new Date().toISOString()}else p.activity.push(extra);
 if(type==='lesson')extra.lesson=selectedLesson?.id;
 if(type==='quran')extra.ref=p.lastSurah+':'+(p.readAt[p.lastSurah]||1);
 if(timed?.profile===p.id&&timed.type===type&&timed.date===localDate()){
   extra.actual=Math.round((Date.now()-timed.start)/60000);timed=null;clearTimer();
 }
 save()
}
function openActivity(type){closeModal();if(type==='lesson')openLesson(nextLesson().id);else if(type==='quran')jump(resumeRef());else navigate(actions[type].route)}
function nextBox(){let task=nextScheduled();return '<div class="next-card" data-current="'+esc(task?.id||'')+'"><span class="live-dot" '+(task?'':'hidden')+'></span><div><div class="next-label">'+t('Next session','الجلسة القادمة')+'</div><div class="next-title">'+(task?esc(activityTitle(task.type)):t('Your time is yours','وقتك لك'))+'</div></div><div class="next-clock" id="next-clock">'+remainingText(task)+'</div></div>';}
function sessionsHTML(key,full=false){let tasks=sortTasks(plan(key));if(!tasks.length)return '<div class="empty">'+t('No sessions scheduled. Take a day off or add a free window.','لا جلسات مجدولة لهذا اليوم. استمتع بالراحة أو عدّل أوقات فراغك.')+'</div>';
return '<div class="schedule-list">'+tasks.map((a)=>{let s=sessionStatus(a,key);return '<div class="session '+(s==='done'?'done':s==='overdue'?'overdue':'')+'"><div class="time">'+esc(friendlyTime(a.time))+'<small>'+a.minutes+' '+t('min','د')+'</small></div><div class="task-icon '+a.type+'">'+navArt(a.type)+'</div><div><div class="task-title">'+esc(a.done&&a.ref?loc(actions.quran.label)+' '+a.ref:activityTitle(a.type,a))+'</div><div class="task-meta">'+(s==='done'?t('Completed','مكتملة'):s==='overdue'?t('Ready when you are','جاهزة حين تتفرغ'):s==='flex'?t('Fit in when free','حين تتفرغ'):a.adjusted?t('Moved to fit your day','نُقلت لتناسب يومك'):loc(actions[a.type].desc))+'</div></div><div class="task-actions">'+(key<=localDate()&&!a.done?btn(t('Start','ابدأ'),'start-task','btn sm secondary','data-type="'+a.type+'"'):'')+(key>localDate()?'':btn(a.done?'✓':'○','toggle-task','check-btn','data-day="'+key+'" data-id="'+a.id+'"','aria-label="'+esc(a.done?t('Undo completion','إلغاء الإكمال'):t('Mark complete','تحديد كمكتملة'))+'"'))+(full&&!a.done?btn('⋯','move-task','icon-btn','data-day="'+key+'" data-id="'+a.id+'"','aria-label="'+t('Move session','نقل الجلسة')+'" style="width:32px;height:32px;font-size:17px"'):'')+'</div></div>'}).join('')+'</div>';}
function heading(title,sub,action=''){return '<div class="page-heading"><div><h1>'+title+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>'+action+'</div>'}
function sectionTitle(title,action=''){return '<div class="section-head"><h2>'+title+'</h2>'+action+'</div>';}
function chartDay(k){
  const label=esc(dateLabel(k,{weekday:'short'}));
  if(page!=='today'||p.config.lang!=='ar')return '<span>'+label+'</span>';
  const short=loc(weekdays[fromDate(k).getDay()]);
  return '<span class="day-full">'+label+'</span><span class="day-compact" title="'+label+'" aria-label="'+label+'">'+esc(short)+'</span>';
}
function weeklyChart(){let dates=Array.from({length:7},(_,i)=>addDays(localDate(),i-6));let values=dates.map(k=>timeOn(k));let max=Math.max(p.config.minutes,...values,10);return '<div class="chart">'+dates.map((k,i)=>'<div class="bar-col"><strong>'+values[i]+'</strong><div class="bar" style="height:'+Math.max(3,values[i]/max*100)+'px"></div>'+chartDay(k)+'</div>').join('')+'</div>'}
function statCards(){return '<div class="stats"><div class="stat"><span class="val">'+doneCount()+'</span><span class="label">'+t('Lessons mastered','دروس متقنة')+'</span></div><div class="stat"><span class="val">'+streak()+'</span><span class="label">'+t('Day streak','أيام متتالية')+'</span></div><div class="stat"><span class="val">'+totalMinutes()+'</span><span class="label">'+t('Minutes logged','دقائق مسجّلة')+'</span></div></div>'}
function dashboard(){
 const v=currentVerse(),s=planStats(),pct=s.total?Math.round(s.done/s.total*100):0;
 const sequence=learningMonth(),lesson=sequence.find(x=>!finished(x))||sequence[0],count=sequence.filter(finished).length;
 const personalized=p.config.custom;
 const name=p.config.name?`<bdi>${esc(p.config.name)}</bdi>`:'';
 const action=personalized?t('Start next session','ابدأ الجلسة التالية'):t('Personalize my routine','خصّص روتيني');
 const ref=`<bdi dir="ltr">${esc(v.ref)}</bdi>`;
 const source=`${v.excerpt?t('Verse excerpt','جزء من آية')+' · ':''}${esc(titleSurah(Number(v.ref.split(':')[0])))} ${ref}`;
 return `<div class="dashboard-grid">
  <section class="hero">
   <div class="invocation"><span lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span></div>
   <h1>${t('Assalamu alaykum','السلام عليكم')}${name?t(', ','، ')+name:''}</h1>
   <p>${t('A little time each day to read, listen and reflect.','لحظات يومية للقراءة والاستماع والتدبّر.')}</p>
   ${btn(navArt(personalized?'play':'settings')+action,personalized?'smart-start':'configure','btn gold hero-action')}
  </section>
  ${dailyLaunch()}
  <div class="main-col">
   <section class="card day-plan">
    ${sectionTitle(t('Today’s timetable','جدول اليوم'),btn(navArt('edit')+t('Edit timetable','عدّل الجدول'),'go','btn ghost edit-plan',attr('page','planner')))}
    <div id="attention" aria-live="polite">${nudgeCard()}</div>
    ${nextBox()}${sessionsHTML(localDate())}
    <div class="plan-foot"><span class="small">${p.config.custom?t('Based on your availability','وفق أوقات فراغك'):t('Starter timetable','جدول مبدئي')}</span>${btn(navArt('refresh')+t('Adapt to now','كيّف الجدول الآن'),'replan','btn sm secondary',attr('day',localDate()))}</div>
   </section>
   <section class="card next-lesson">
    ${sectionTitle(t('Your 30-day path','مسارك في ٣٠ يوماً'),btn(t('View all','عرض الكل'),'go','btn ghost',attr('page','learn')))}
    <div class="lesson-preview"><span class="lesson-badge">${navArt('learn')}</span><div class="detail">
     <strong>${esc(loc(lesson.title))}</strong><p class="desc">${esc(loc(lesson.description||lesson.prompt))}</p>
     <p class="source-ref">${lesson.minutes||3} ${t('min','د')} · ${esc(loc(lesson.topic))}</p></div>
     ${btn(lesson.pages?t('Study','ادرس'):t('Practise','طبّق'),'path-step','btn sm',attr('ix',sequence.indexOf(lesson)))}
    </div>
    <div class="split space-top"><div class="progressbar"><span style="width:${count/sequence.length*100}%"></span></div><bdi dir="ltr" class="small">${count} / ${sequence.length}</bdi></div>
   </section>
   <section class="card journal-link">
    <div>${navArt('journal')}<h2>${t('Reflection journal','دفتر التدبّر')}</h2></div>
    <p>${t('Which thought from today’s reading would you like to remember?','أيّ فكرة من قراءة اليوم تودّ أن تتذكّرها؟')}</p>
    ${btn(t('Open journal','افتح الدفتر'),'go','btn secondary',attr('page','journal'))}
   </section>
   <section class="card daily-reminders">
    ${sectionTitle(t('A gentle nudge','تذكير لطيف'))}
    <p class="muted">${t('If today gets busy, move a session to a quieter moment.','إذا ازدحم يومك، اختر لجلسة التعلّم وقتاً أكثر هدوءاً.')}</p>
    ${btn(p.config.reminders?t('Reminder settings','إعدادات التذكير'):t('Turn on reminders','فعّل التذكير'),'reminder-settings','btn secondary')}
   </section>
  </div>
  <div class="right-col">
   <section class="card verse-card">
    <h2>${t('Ayah of the day','آية اليوم')}</h2>
    <p class="arabic" dir="rtl" lang="ar">${esc(v.arabic)}</p>
    <p class="verse-meaning">${esc(loc(v.meaning))}</p>
    <div class="verse-source"><a href="https://quran.com/${esc(v.ref)}" target="_blank" rel="noopener" aria-label="${t('Read source on Quran.com','اقرأ المصدر على Quran.com')} ${esc(v.ref)}">${source}${navArt('external')}</a></div>
    <div class="verse-thought"><strong>${esc(loc(v.theme))}</strong><p>${esc(loc(v.prompt))}</p></div>
    <div class="verse-actions">${btn(navArt('quran')+t('Read in context','اقرأ في السياق'),'verse-jump','btn secondary',attr('ref',v.ref))}
    ${btn(navArt('journal')+t('Reflect','تدبّر'),'daily-reflection','btn')}</div>
   </section>
   <section class="card day-progress">
    ${sectionTitle(t('Today’s progress','تقدّم اليوم'))}
    <div class="progress-ring-wrap"><div class="ring" style="--p:${pct}"><div>${pct}%</div></div>
    <div><strong>${s.done} ${t('of','من')} ${s.total} ${t('sessions','جلسات')}</strong><p class="subtle"><bdi dir="ltr">${timeOn(localDate())} / ${s.goal}</bdi> ${t('minutes logged','دقائق مسجّلة')}</p></div></div>
    <div class="subtle-divider"></div>${statCards()}
   </section>
   <section class="card my-week">${sectionTitle(t('Your week','أسبوعك'))}${weeklyChart()}</section>
  </div>
 </div>`
}

function planner(){let start=localDate();let dates=Array.from({length:7},(_,i)=>addDays(start,i));return heading(t('My timetable','جدولي الشخصي'),t('A flexible routine built around the time you actually have.','روتين مرن مبني وفق وقتك المتاح.'),btn(t('Personalize timetable','خصص الجدول'),'configure','btn'))+'<div class="planner-grid"><div><section class="card">'+sectionTitle(dateLabel(plannerDay),pill(esc(p.config.zone)))+'<div class="week-strip">'+dates.map(k=>'<button class="day-btn '+(k===plannerDay?'active':'')+'" data-action="pick-day" data-day="'+k+'"><span>'+dateLabel(k,{weekday:'short'})+'</span><strong>'+fromDate(k).getDate()+'</strong><span class="dot"></span></button>').join('')+'</div>'+sessionsHTML(plannerDay,true)+'<div class="split space-top">'+btn(t('Rebuild remaining plan','أعد بناء الخطة المتبقية'),'replan','btn secondary','data-day="'+plannerDay+'"')+btn(t('Calendar & alerts','التقويم والتنبيهات'),'calendar-center','btn ghost')+'</div></section>'+busyPanel()+prayerPanel()+'<section class="card"><h3>'+t('Fit your learning around life','اجعل التعلم يناسب حياتك')+'</h3><p class="subtle">'+t('Your timetable is generated from available windows. Move a session to another available time or rebuild remaining sessions after a busy day. Completed sessions stay in your record.','يُنشأ جدولك حسب أوقات الفراغ. انقل جلسة إلى وقت آخر متاح أو أعد بناء المتبقي بعد يوم مزدحم. تبقى الجلسات المكتملة في سجلك.')+'</p></section></div><div><section class="card">'+sectionTitle(t('Your routine','روتينك'))+'<div class="stats"><div class="stat"><span class="val">'+p.config.minutes+'</span><span class="label">'+t('Daily minutes','دقائق يومية')+'</span></div><div class="stat"><span class="val">'+p.config.types.length+'</span><span class="label">'+t('Focus areas','مجالات التركيز')+'</span></div><div class="stat"><span class="val">'+p.config.windows.length+'</span><span class="label">'+t('Free windows','فترات فراغ')+'</span></div></div><div class="subtle-divider"></div><div class="compact-gap">'+p.config.windows.map(w=>'<div class="list-item"><div><strong>'+esc(w.start)+'–'+esc(w.end)+'</strong><p class="desc">'+w.days.map(d=>loc(weekdays[d])).join(' · ')+'</p></div><span class="pill">'+t('Available','متاح')+'</span></div>').join('')+'</div><div class="space-top">'+btn(t('Edit my availability','عدّل وقت فراغي'),'configure','btn full secondary')+'</div></section><section class="card"><h3>'+t('Gentle reminders','تذكيرات لطيفة')+'</h3><p class="subtle">'+t('Reminders are gentle. Snooze them, choose a quiet period, or export your plan to your calendar for device-level alerts. No missed-day penalties.','التذكيرات لطيفة. أجّلها أو اختر أوقات الهدوء أو صدّر خطتك إلى تقويم جهازك للتنبيهات. لا عقوبة لأيام الفوات.')+'</p><div class="space-top">'+btn(t('Reminder settings','إعدادات التذكير'),'reminder-settings','btn full secondary')+'</div></section></div></div>'}
function lessonEmblem(id){
 // Paired with a text title, each drawing follows its lesson even in a reordered path.
 const icons={
  seek:'M3 16v3l9 2 9-2v-3M4 13l8-2 8 2v3l-8 2-8-2zM12 2v5M5 4l3 4M19 4l-3 4M12 18v-3',
  fatihah:'M12 7Q7 4 2 6v13q5-2 10 1 5-3 10-1V6q-5-2-10 1v13M6 10l2 .5M6 13l2 .5M16 7v7l1.5-1.5L19 14V6',
  hope:'M2 17h20M6 17a6 6 0 1 1 12 0M12 3v4M3 7l3 3M21 7l-3 3M6 21h12',
  remembrance:'M19 14A8 8 0 0 1 10 4a8.5 8.5 0 1 0 9 10ZM17 3l1.3 3.7L22 8l-3.7 1.3L17 13l-1.3-3.7L12 8l3.7-1.3z',
  gratitude:'M12 21C9 18 2 14 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-7 10-10 13zM9 12l2 2 4-4',
  patience:'M5 3h14M5 21h14M7 3v4q0 2 5 5-5 3-5 5v4M17 3v4q0 2-5 5 5 3 5 5v4M9 18h6M10 8h4',
  dignity:'M12 21v-9M8 7q-2 5 4 9 6-4 4-9l-4-4zM8 11 2 8q0 10 10 10 10 0 10-10l-6 3M8 21h8',
  parents:'M2 11l10-8 10 8M5 9v12h14V9M12 17q-5-4-3-6 1-1 3 1 2-2 3-1 2 2-3 6z',
  justice:'M12 3v18M8 21h8M3 6h18M5 6 1.5 15h7L5 6zM19 6l-3.5 9h7L19 6zM2 15q3 5 6 0M16 15q3 5 6 0',
  speech:'M3 6q0-2 2-2h14q2 0 2 2v10q0 2-2 2H10l-5 4v-4q-2 0-2-2zM7 9h10M7 13h7',
  time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM12 7v5l4 2M12 3v1M3 12h1M20 12h1M12 20v1',
  mercy:'M12 21v-7M12 17Q1 17 2 7q9 0 10 10M12 13Q11 3 22 3q0 10-10 10M6 21h12'
 };
 return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]||icons.seek}"/></svg>`
}
function lessonCards(){let cats=[...new Set(lessons.map(x=>x.topic.en))],arr=course().filter(l=>(learningFilter==='all'||l.topic.en===learningFilter)&&(!learningSearch||(loc(l.title)+' '+loc(l.description)+' '+loc(l.topic)).toLowerCase().includes(learningSearch.toLowerCase())));return heading(t('Learning paths','مسارات التعلم'),t('Small, thoughtful lessons with real knowledge checks.','دروس قصيرة مدروسة مع تقييم الفهم.'),pill(doneCount()+'/'+lessons.length+' '+t('mastered','متقنة')))+'<section class="section-illustrated"><h2>'+t('Learn with understanding','تعلّم بفهم')+'</h2><p>'+t('Read, listen, apply, and check your understanding. Each lesson includes a Quran reference and a personal reflection.','اقرأ واستمع وطبّق وتحقق من فهمك. في كل درس مرجع قرآني وتأمل شخصي.')+'</p></section>'+pathBlock()+'<div class="toolbar"><input id="learning-search" class="input" aria-label="'+t('Search lessons','ابحث في الدروس')+'" placeholder="'+t('Search lessons…','ابحث في الدروس…')+'" value="'+esc(learningSearch)+'"><div class="filters">'+btn(t('Guided path','مسار موجّه'),'set-explore','filter '+(!explore?'active':''),'data-value="false"')+btn(t('Explore all','استكشف الكل'),'set-explore','filter '+(explore?'active':''),'data-value="true"')+'</div></div><div class="filters" style="margin-bottom:19px">'+btn(t('All topics','كل الموضوعات'),'filter-lessons','filter '+(learningFilter==='all'?'active':''),'data-value="all"')+cats.map(c=>btn(loc(lessons.find(l=>l.topic.en===c).topic),'filter-lessons','filter '+(learningFilter===c?'active':''),'data-value="'+esc(c)+'"')).join('')+'</div><div class="lesson-grid" id="lesson-grid">'+(arr.length?arr.map(l=>{let ix=course().indexOf(l),master=p.mastery[l.id],locked=!explore&&ix>0&&!p.mastery[course()[ix-1].id]?.passed&&l.id!==nextLesson().id&&!master?.passed;return '<article class="card lesson-card"><div class="lesson-art art-'+ix%4+'"><span class="glyph">'+lessonEmblem(l.id)+'</span><span>'+esc(loc(l.topic))+'</span></div><div class="lesson-content">'+(master?.passed?pill(t('Mastered','متقن')):locked?pill(t('Path locked','المسار مغلق'),'gray'):pill(t('Ready to study','جاهز للتعلم'),'gold'))+'<h3>'+esc(loc(l.title))+'</h3><p>'+esc(loc(l.description))+'</p><div class="source-ref">'+t('Quran','القرآن')+' '+l.ref+' · '+l.minutes+' '+t('min','د')+'</div><div class="lesson-footer"><span class="small">'+(master?.attempts?t('Best: ','الأفضل: ')+master.score+'%':t('3 pages + 5 questions','3 صفحات واختبار'))+'</span>'+btn(locked?t('Preview','معاينة'):master?.passed?t('Review','راجع'):t('Start','ابدأ'),'open-lesson','btn sm '+(locked?'secondary':''),'data-id="'+l.id+'"')+'</div></div></article>'}).join(''):'<div class="empty">'+t('No matching lessons.','لا دروس مطابقة.')+'</div>')+'</div><div class="notice space-top">'+t('Learning explanations are original educational drafts awaiting qualified scholarly review. Follow the Quran references for authoritative text and consult a qualified teacher for rulings.','الشروح مسودات تعليمية أصلية بانتظار مراجعة أهل العلم. راجع المراجع القرآنية للنص الموثوق واستشر أهل العلم في الأحكام.')+'</div>'}
function openLesson(id){narration.stop();selectedLesson=lessons.find(x=>x.id===id);if(!selectedLesson)return;if(!explore&&course().indexOf(selectedLesson)>0&&id!==nextLesson().id&&!p.mastery[course()[course().indexOf(selectedLesson)-1].id]?.passed&&!p.mastery[id]?.passed){openModal(t('Explore this topic?','هل تريد استكشاف الموضوع؟'),'<p>'+t('The guided path unlocks lessons after mastery. You are also free to study any topic independently.','يفتح المسار الموجه الدروس بعد الإتقان. ويمكنك دراسة أي موضوع بشكل مستقل.')+'</p><div class="modal-actions">'+btn(t('Study independently','ادرس بشكل مستقل'),'unlock-explore','btn','data-id="'+id+'"')+btn(t('Stay on path','ابق في المسار'),'close-modal','btn secondary')+'</div>');return}
 lessonPage=0;reviewing=false;quizIdx=0;quizAnswers=[];quizSelected=null;quizChecked=false;quizResult=false;page='lesson';render();window.scrollTo(0,0);
}
function lessonScreen(){let l=selectedLesson;if(!l){page='learn';return lessonCards()}let inQuiz=lessonPage>=l.pages.length;if(reviewing)return answerReview(l);if(quizResult){let score=Math.round(quizAnswers.filter((a,i)=>a===l.questions[i].correct).length/l.questions.length*100),passed=score>=80;return '<div class="lesson-layout">'+btn(t('Learning paths','مسارات التعلم'),'go','btn ghost','data-page="learn"')+'<section class="card result-hero"><div class="result-medal">'+(passed?'✓':'◇')+'</div><h1>'+t(passed?'Lesson passed':'Every attempt helps you learn',passed?'تم إتقان الدرس':'كل محاولة تساعدك على التعلم')+'</h1><h2>'+score+'%</h2><p class="muted">'+(passed?t('A meaningful step forward. Continue at your own pace.','خطوة نافعة إلى الأمام. تابع بوتيرتك الخاصة.'):t('Review the feedback, then try again to reach 80% mastery.','راجع التغذية الراجعة ثم حاول مجدداً للوصول إلى إتقان 80٪.'))+'</p><div class="source-box">'+esc(loc(l.reflection))+'</div><div class="split">'+btn(t('Write a reflection','اكتب تأملاً'),'lesson-reflection','btn secondary')+btn(passed?t('Next lesson','الدرس التالي'):t('Retry quiz','أعد الاختبار'),passed?'next-lesson':'retry-quiz','btn')+'</div>'+btn(t('Review answers','راجع الإجابات'),'review-answers','btn ghost')+'</section></div>'}
let current=inQuiz?l.questions[quizIdx]:l.pages[lessonPage];let total=l.pages.length+l.questions.length;let progress=inQuiz?l.pages.length+quizIdx:lessonPage;return '<div class="lesson-layout"><div class="lesson-header">'+btn(t('Back to learning','العودة للتعلم'),'go','btn secondary','data-page="learn"')+'<span class="small">'+(inQuiz?t('Question','سؤال')+' '+(quizIdx+1)+' / '+l.questions.length:t('Page','صفحة')+' '+(lessonPage+1)+' / '+l.pages.length)+'</span></div><div class="progressbar" style="margin-bottom:15px"><span style="width:'+((progress+1)/total*100)+'%"></span></div><section class="card lesson-view"><div class="split"><div class="eyebrow">'+esc(loc(l.title))+'</div>'+(!inQuiz?btn(t('Listen','استمع'),'speak-lesson','btn secondary sm'):'')+'</div>'+(inQuiz?'<h2>'+esc(loc(current.question))+'</h2><div class="answers">'+current.options.map((o,i)=>'<button class="answer '+(quizChecked?(i===current.correct?'correct':i===quizSelected?'wrong':''):quizSelected===i?'selected':'')+'" data-action="choose-answer" data-value="'+i+'" '+(quizChecked?'disabled':'')+'><span class="answer-icon">'+t(String.fromCharCode(65+i),'أبج'[i])+'</span>'+esc(loc(o))+'</button>').join('')+'</div>'+(quizChecked?'<div class="quiz-feedback '+(quizSelected===current.correct?'':'wrong')+'"><strong>'+(quizSelected===current.correct?t('Well done!','أحسنت!'):t('Keep learning.','واصل التعلم.'))+'</strong><br>'+esc(loc(current.explanation))+'</div>':''):'<h1>'+esc(loc(current.title))+'</h1><div class="source-box"><a href="https://quran.com/'+l.ref+'" target="_blank" rel="noopener">'+t('Read the Quran reference','اقرأ المرجع القرآني')+' '+l.ref+'</a> · '+t('Original learning reflection','تأمل تعليمي أصلي')+'</div><p class="body-copy">'+esc(loc(current.body))+'</p>'+lessonSupport(l,lessonPage)+'<div style="margin-top:auto" class="small">'+t('Educational draft · scholarly review pending','مسودة تعليمية · بانتظار المراجعة العلمية')+'</div>')+'</section><div class="lesson-bottom">'+btn(t('Previous','السابق'),'prev-lesson-page','btn secondary','',lessonPage===0&&!inQuiz?'disabled':'')+'<div class="navdots">'+l.pages.map((_,i)=>'<i class="'+(!inQuiz&&i===lessonPage?'active':'')+'"></i>').join('')+'</div>'+(inQuiz?btn(quizChecked?(quizIdx===l.questions.length-1?t('See results','اعرض النتيجة'):t('Next question','السؤال التالي')):t('Check answer','تحقق من الإجابة'),quizChecked?'next-question':'check-answer','btn','',quizSelected===null?'disabled':''):btn(lessonPage===l.pages.length-1?t('Check my understanding','تحقق من فهمي'):t('Continue','تابع'),'next-lesson-page','btn'))+'</div></div>'}
function lessonScore(){let l=selectedLesson,score=Math.round(quizAnswers.filter((a,i)=>a===l.questions[i].correct).length/l.questions.length*100),old=p.mastery[l.id]||{score:0,attempts:0,passed:false};p.mastery[l.id]={score:Math.max(old.score,score),attempts:old.attempts+1,passed:old.passed||score>=80,date:localDate(),last:score,review:score>=80?nextReview(old):localDate(),level:score>=80?stage(old):0};if(score>=80)completeActivity('lesson');save();quizResult=true;render()}
function sourceLink(ref){return 'https://quran.com/'+ref}
const offlineStarts={1:1,94:6091,103:6177,112:6222,113:6226,114:6231};
function fallbackRows(n){return (offlineQuran[n]||[]).map((a,i)=>({arabic:a[0],meaning:a[1],number:i+1,global:offlineStarts[n]+i,audio:'https://cdn.islamic.network/quran/audio/128/ar.alafasy/'+(offlineStarts[n]+i)+'.mp3',source:'fallback'}))}
function getRows(n){return quranCache[n]?.rows||fallbackRows(n)}
async function loadSurah(n){
 const reciter=voiceId(),english=editionId(),key=reciter+'/'+english;
 if(quranCache[n]?.key===key||quranLoading[n]===key)return;
 quranLoading[n]=key;delete quranErrors[n];
try{const res=await fetch('https://api.alquran.cloud/v1/surah/'+n+'/editions/quran-uthmani,'+english+','+reciter,{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('API unavailable');const data=await res.json();if(data.code!==200||!Array.isArray(data.data))throw Error('Invalid data');let [ar,en,au]=data.data;if(!ar?.ayahs?.length||ar.ayahs.length!==en?.ayahs?.length)throw Error('Incomplete response');
 if(key!==voiceId()+'/'+editionId())return;if(ar.number!==n||en.number!==n||!ar.ayahs.every((a,i)=>a.numberInSurah===i+1&&a.number===en.ayahs[i].number&&a.text&&en.ayahs[i].text))throw Error('Incomplete surah');quranCache[n]={key,name:ar.name,rows:ar.ayahs.map((a,i)=>({arabic:a.text,meaning:en.ayahs[i]?.text||'',number:a.numberInSurah,global:a.number,audio:au?.ayahs?.[i]?.number===a.number?String(au.ayahs[i].audio||'').replace(/^http:/,'https:'):'',source:'api'}))};
}catch(e){if(quranLoading[n]===key)quranErrors[n]=true}finally{if(quranLoading[n]===key){delete quranLoading[n];if(!audioVerse&&((page==='quran'&&readerSurah===n)||(page==='hifz'&&hifzSurah===n)))renderContent()}}
}
function surahSelect(id,n){return '<select id="'+id+'" aria-label="'+t('Select surah','اختر السورة')+'">'+surahNames.map((s,i)=>'<option value="'+(i+1)+'" '+(n===i+1?'selected':'')+'>'+(i+1)+'. '+esc(titleSurah(i+1))+'</option>').join('')+'</select>'}
function reader(){
 const ret=returnLesson?btn(t('Return to lesson','عُد للدرس'),'return-lesson','btn secondary'):'';
 const n=readerSurah,loaded=quranCache[n];
 return heading(t('Quran reader','قارئ القرآن'),t('Read at your own pace. Save your place in any surah.','اقرأ على مهل واحفظ موضعك في أي سورة.'),ret+btn(t('Complete reading','أتممت القراءة'),'complete-reading','btn','',getRows(n).length?'':'disabled'))+
 listening.panel(n)+'<div class="reader-grid"><div class="reader-main"><section class="card"><div class="reader-controls">'+field('reader-surah',t('Surah','السورة'),surahSelect('reader-surah',n))+field('quran-display',t('Display','العرض'),select('quran-display',[['meaning',t('Arabic + English','العربية والإنجليزية')],['arabic',t('Arabic only','العربية فقط')]],quranShowMeanings?'meaning':'arabic'))+'</div>'+
 '<div class="split verse-filters"><div class="filters">'+btn(t('All verses','كل الآيات'),'quran-filter','filter '+(quranFilter==='all'?'active':''),attr('value','all'))+btn(t('All bookmarks','كل الإشارات')+' ('+p.bookmarks.length+')','quran-filter','filter '+(quranFilter==='bookmarks'?'active':''),attr('value','bookmarks'))+'</div><div class="filters">'+
 btn('A−','font-size','filter',attr('value',-2),'aria-label="'+t('Smaller text','خط أصغر')+'"')+btn('A+','font-size','filter',attr('value',2),'aria-label="'+t('Larger text','خط أكبر')+'"')+'</div></div>'+
 (quranFilter==='all'?'<div class="reader-search"><input type="search" class="input" id="verse-search" value="'+esc(readingQuery)+'" placeholder="'+t('Search this surah or enter a verse number','ابحث في السورة أو اكتب رقم الآية')+'" aria-label="'+t('Search within this surah','ابحث في هذه السورة')+'">'+btn(t('My place','موضعي'),'verse-jump','btn sm secondary',attr('ref',n+':'+(p.readAt[n]||1)))+'</div>':'')+
 '<div class="split space-top"><p class="small">'+(loaded?t('Uthmani Arabic','الرسم العثماني')+' • '+translationName():quranLoading[n]?t('Loading…','جارٍ التحميل…'):t('Local text and brief English meanings','نص محلي ومعانٍ إنجليزية مختصرة'))+'</p>'+btn(p.config.night?t('Light pages','صفحات فاتحة'):t('Night reading','القراءة الليلية'),'night','btn ghost sm')+'</div></section>'+
 '<div class="verse-list space-top '+(p.config.night?'night':'')+'" id="verse-results">'+verseResults()+'</div>'+audioPlayerHTML()+'</div><div class="flex-col"><section class="card">'+sectionTitle(t('Reading preferences','تفضيلات القراءة'))+readingPrefs()+
 '<p class="subtle">'+t('The six bundled surahs use brief English meanings. Online editions and recitations come from Al Quran Cloud. Visited passages are saved for offline reading when supported.','للسور الست المضمّنة معانٍ موجزة بالإنجليزية. النصوص والتسجيلات عبر الإنترنت من Al Quran Cloud. تُحفظ السور التي تفتحها للقراءة بلا اتصال حيث يتاح ذلك.')+'</p><a class="text-link" target="_blank" rel="noopener" href="'+sourceLink(n)+'">'+t('Quran.com and Tafsir','القرآن والتفسير')+'</a></section></div></div>'
}
function audioPlayerHTML(){if(!audioVerse)return '';return '<section class="player"><div class="split"><div><strong>'+esc(audioVerse.ref+' · '+titleSurah(audioVerse.surah))+'</strong><div class="small">'+t('Recitation','تلاوة')+' • '+reciterName()+'</div></div>'+btn('×','close-audio','btn secondary sm','','aria-label="'+t('Close audio','أغلق الصوت')+'"')+'</div><audio id="quran-audio" controls preload="none" src="'+esc(audioVerse.audio)+'"></audio><div class="small" id="audio-help">'+t('Audio streams from Al Quran Cloud.','الصوت من Al Quran Cloud.')+'</div></section>'}
function playVerse(surah,num,repeat=1){narration.stop();listening.close();let row=getRows(surah).find(x=>x.number===num);if(row?.source==='fallback'&&voiceId()!=='ar.alafasy')row.audio=row.audio.replace('ar.alafasy',voiceId());if(!row?.audio){toast(t('Audio unavailable for this verse. Open the source to listen.','التلاوة غير متوفرة للآية. افتح المصدر للاستماع.'));return}
 audioVerse={surah,ref:surah+':'+num,audio:row.audio};audioRepeat=repeat;renderContent();let audio=$('#quran-audio');if(audio){audio.addEventListener('ended',()=>{if(audioRepeat>1){audioRepeat--;audio.currentTime=0;audio.play().catch(()=>{})}});audio.addEventListener('error',()=>{let el=$('#audio-help');if(el)el.textContent=t('Audio unavailable. Try the Quran.com source.','الصوت غير متوفر. جرّب مصدر Quran.com.')});audio.play().catch(()=>{let el=$('#audio-help');if(el)el.textContent=t('Press play to start recitation.','اضغط تشغيل لبدء التلاوة.')})}}
function hifz(){let rows=getRows(hifzSurah),index=Math.min(hifzIndex,Math.max(0,rows.length-1)),a=rows[index],ref=a?hifzSurah+':'+a.number:'';return heading(t('Memorization studio','استوديو الحفظ'),t('Choose a verse, listen, recall, and review with confidence.','اختر آية واستمع واسترجع وراجع بثقة.'))+'<div class="reader-grid"><div><section class="card"><div class="reader-controls"><div><label for="hifz-surah">'+t('Surah','السورة')+'</label>'+surahSelect('hifz-surah',hifzSurah)+'</div><div><label for="hifz-repeat">'+t('Audio repetition','تكرار التلاوة')+'</label><select id="hifz-repeat">'+[1,3,5,10].map(n=>'<option value="'+n+'" '+(hifzRepeat===n?'selected':'')+'>'+n+' ×</option>').join('')+'</select></div></div><div class="split"><span class="pill">'+(a?ref:t('Select a surah','اختر سورة'))+'</span><span class="small">'+(rows.length?(index+1)+' / '+rows.length:'')+'</span></div>'+(rows.length?field('pick-ayah',t('Verse','الآية'),select('pick-ayah',rows.map(r=>[r.number,String(r.number)]),index+1)):'')+'<div class="progressbar space-top"><span style="width:'+(rows.length?(index+1)/rows.length*100:0)+'%"></span></div>'+(a?'<div class="hifz-card">'+(hifzRevealed?'<div class="arabic">'+esc(a.arabic)+'</div><p class="muted" dir="ltr">'+esc(a.meaning)+'</p>':'<div class="hifz-hidden">••••••</div><p class="muted">'+t('Try to recall this verse before revealing it.','حاول استرجاع الآية قبل إظهارها.')+'</p>')+'<div class="split" style="justify-content:center">'+btn(hifzRevealed?t('Hide verse','أخف الآية'):t('Reveal verse','أظهر الآية'),'hifz-reveal','btn secondary')+btn(t('Listen & repeat','استمع وكرر'),'hifz-listen','btn')+'</div><div class="split" style="justify-content:center">'+btn(t('Needs practice','تحتاج مراجعة'),'hifz-mark','btn secondary','data-value="practice"')+btn(t('I recalled it','استرجعتها'),'hifz-mark','btn','data-value="recalled"')+'</div><span class="small">'+(p.hifz[ref]?t('Last review: ','آخر مراجعة: ')+dateLabel(p.hifz[ref].date,{month:'short',day:'numeric'}):t('Self-assessment, not recitation verification.','تقييم ذاتي وليس تحققاً من صحة التلاوة.'))+'</span></div>':'<div class="empty">'+(quranLoading[hifzSurah]?t('Loading verses…','جار تحميل الآيات…'):t('Unable to load this surah. Choose Al-Fatihah or Al-Ikhlas, or open Quran.com.','تعذر تحميل السورة. اختر الفاتحة أو الإخلاص أو افتح Quran.com.'))+'</div>')+'<div class="split">'+btn(t('Previous verse','الآية السابقة'),'hifz-prev','btn secondary','',index===0?'disabled':'')+btn(t('Next verse','الآية التالية'),'hifz-next','btn','',index>=rows.length-1?'disabled':'')+'</div></section>'+audioPlayerHTML()+'</div><div><section class="card"><h3>'+t('Your review record','سجل المراجعة')+'</h3><div class="stats space-top"><div class="stat"><span class="val">'+Object.keys(p.hifz).length+'</span><span class="label">'+t('Reviewed','مراجعة')+'</span></div><div class="stat"><span class="val">'+Object.values(p.hifz).filter(x=>x.status==='recalled').length+'</span><span class="label">'+t('Recalled','مسترجعة')+'</span></div><div class="stat"><span class="val">'+Object.values(p.hifz).filter(x=>x.status==='practice').length+'</span><span class="label">'+t('To practise','للمراجعة')+'</span></div></div><div class="space-top">'+btn(t('Complete practice','أكمل المراجعة'),'complete-hifz','btn full','',a?'':'disabled')+'</div></section>'+duePanel(true)+'<section class="card space-top"><h3>'+t('A careful approach','نهج متأنٍ')+'</h3><p class="subtle">'+t('Listen to a qualified reciter, repeat thoughtfully, and recite to a qualified teacher for pronunciation feedback. This tool tracks your self-assessment; it does not judge Tajwid.','استمع إلى قارئ متقن، وكرر بتأنٍ، واعرض تلاوتك على معلم مؤهل لتصحيح النطق. هذه الأداة تسجل تقييمك الذاتي ولا تحكم على التجويد.')+'</p></section></div></div>'}
function listen(){
 const cards=stories.map((s,i)=>`<div class="list-item audio-tile">
  <div class="audio-art ${['','gold','teal'][i%3]}">${navArt('listen')}</div>
  <div class="detail"><strong>${esc(loc(s.title))}</strong>
  <p class="desc">${esc(loc(s.topic))} · <bdi dir="ltr">${narration.duration('listen-'+i)}</bdi></p></div>
  ${btn(p.applied[s.id]?t('Review','راجع'):t('Open','افتح'),'story-open','btn sm secondary',attr('id',s.id))}
 </div>`).join('');
 const story=chosenStory?`<section id="story-text" class="card story-detail">
  <div class="split">${pill(t('Original reflection story','قصة تأمل أصلية'),'gold')}
  ${btn('×','story-close','icon-btn','','aria-label="'+t('Close story','أغلق القصة')+'"')}</div>
  <h2 class="space-top">${esc(loc(chosenStory.title))}</h2>
  <p class="subtle">${esc(loc(chosenStory.body))}</p>
  <div class="space-top"><a class="text-link" href="${sourceLink(chosenStory.ref)}" target="_blank" rel="noopener">${t('Quran reference','المرجع القرآني')} ${chosenStory.ref}</a></div>
  <div class="split space-top">${btn(navArt('listen')+t('Listen to story','استمع إلى القصة'),'story-speak','btn')+btn(t('Mark listened','حدد كمستمع إليه'),'complete-listen','btn secondary')}</div>
  ${storyPractice(chosenStory)}</section>`:'';
 const lessonList=lessons.map(l=>`<div class="list-item">
  <div class="detail"><strong>${esc(loc(l.title))}</strong><p class="desc">${esc(loc(l.topic))}</p></div>
  ${btn(t('Listen','استمع'),'narrate-full','btn sm secondary',attr('id',l.id),'aria-label="'+esc(t('Listen to ','استمع إلى ')+loc(l.title))+'"')}
 </div>`).join('');
 return heading(t('Listen & reflect','استمع وتأمل'),t('Choose a reciter and starting surah, or listen to a short story.','اختر القارئ والسورة التي تبدأ منها، أو استمع إلى قصة قصيرة.'))+
 listening.catalog()+narration.settings()+story+`<div class="reader-grid narration-catalog">
  <section class="card story-catalog">${sectionTitle(t('Everyday stories','قصص يومية'))}
  <p class="subtle">${t('These short stories are fictional.','هذه القصص القصيرة من وحي الخيال.')}</p><div class="list">${cards}</div></section>
  <section class="card">${sectionTitle(t('Lesson audio','صوت الدروس'))}<div class="list">${lessonList}</div></section></div>`
}
let journalPrompt=null;
function journal(){if(p.vault&&unlocked?.owner!==p)return journalGate();const draft=drafts()[draftId()],v=currentVerse(),entry=journalRows().find(x=>x.id===journalEdit),prompt=draft?.prompt||entry?.prompt||journalPrompt||loc(v.prompt);return heading(t('Reflection journal','دفتر التدبر'),t('A private space for your own thoughts and intentions.','مساحة خاصة لأفكارك ونواياك.'))+''+journalControls()+'<div class="journal-grid"><section class="card"><div class="eyebrow">'+t('Today’s prompt','سؤال اليوم')+'</div><h2>'+esc(prompt)+'</h2><p class="subtle">'+t('Write in your own words. There is no score for reflection.','اكتب بأسلوبك. لا درجات للتدبر.')+'</p><form id="journal-form" class="space-top"><div class="field"><label for="journal-title">'+t('Title','العنوان')+'</label><input id="journal-title" type="text" maxlength="100" placeholder="'+t('Optional title','عنوان اختياري')+'" value="'+esc(draft?.title??entry?.title??'')+'"></div><div class="field"><label for="journal-text">'+t('Your reflection','تأملك')+'</label><textarea id="journal-text" required maxlength="8000" placeholder="'+t('Take a quiet moment…','خذ لحظة هادئة…')+'">'+esc(draft?.text??entry?.text??'')+'</textarea></div>'+feelingChoices(draft,entry)+'<button type="submit" class="btn full">'+t(entry?'Update reflection':'Save reflection',entry?'حدّث التأمل':'احفظ التأمل')+'</button>'+ (entry?btn(t('Cancel edit','إلغاء التعديل'),'cancel-edit','btn full ghost'):'')+'<div id="draft-state" class="small" role="status"></div></form><p class="small space-top">'+(cloudReady?t('Private to your signed-in account. Export or delete entries in Settings.','خاص بحسابك المسجل. صدّر أو احذف المدخلات من الإعدادات.'):t('Saved in this browser. Export or delete entries in Settings.','محفوظ في هذا المتصفح. صدّر أو احذف المدخلات من الإعدادات.'))+'</p></section><section class="card">'+sectionTitle(t('Past reflections','تأملات سابقة'),pill(String(journalRows().length)))+'<input type="search" id="journal-search" class="input" aria-label="'+t('Search entries','بحث في التدوينات')+'" placeholder="'+t('Search your reflections','ابحث في تأملاتك')+'"><p hidden id="search-empty">'+t('No reflections found.','لا توجد نتائج.')+'</p>'+(journalRows().length?journalRows().slice().reverse().map(e=>'<div class="entry"><div class="split"><span class="small">'+dateLabel(e.date,{month:'short',day:'numeric',year:'numeric'})+'</span><span>'+esc(feelingName(e.mood))+'</span></div><strong>'+esc(e.title||t('Untitled reflection','تأمل دون عنوان'))+'</strong><p class="space-top">'+esc(e.text)+'</p><div class="split space-top">'+btn(t('Edit','عدّل'),'journal-edit','btn ghost sm','data-id="'+e.id+'"')+btn(t('Delete','احذف'),'journal-delete','btn ghost sm','data-id="'+e.id+'"')+'</div></div>').join(''):'<div class="empty">'+t('Your saved reflections will appear here.','ستظهر تأملاتك المحفوظة هنا.')+'</div>')+'</section></div>'}
function progress(){let mastered=doneCount();return heading(t('My progress','تقدمي'),t('Meaningful learning, measured by understanding and consistency.','تعلم نافع يقاس بالفهم والاستمرار.'))+'<div class="reader-grid"><div class="flex-col"><section class="card">'+sectionTitle(t('Your learning record','سجل تعلمك'))+statCards()+'<div class="space-top"><div class="split"><strong>'+t('Knowledge mastery','إتقان المعرفة')+'</strong><span>'+mastered+'/'+lessons.length+'</span></div><div class="progressbar space-top"><span style="width:'+mastered/lessons.length*100+'%"></span></div><p class="subtle">'+t('Pass the knowledge checks at 80% or above to master a lesson. Review and retake whenever needed.','اجتز اختبارات المعرفة بنسبة 80٪ أو أكثر لإتقان الدرس. راجع وأعد الاختبار عند الحاجة.')+'</p></div></section><section class="card">'+sectionTitle(t('Last seven days','آخر سبعة أيام'))+weeklyChart()+weeklySummary()+weeklyRecord()+'</section><section class="card">'+sectionTitle(t('Lesson mastery','إتقان الدروس'))+'<div class="list">'+lessons.map(l=>{let m=p.mastery[l.id];return '<div class="list-item"><div class="detail"><strong>'+esc(loc(l.title))+'</strong><p class="desc">'+(m?t('Best score: ','أفضل نتيجة: ')+m.score+'% · '+m.attempts+' '+t('attempts','محاولات'):t('Not yet assessed','لم يُقيّم بعد'))+'</p></div>'+pill(m?.passed?t('Mastered','متقن'):t('Continue','تابع'),m?.passed?'':'gray')+'</div>'}).join('')+'</div></section></div><div class="flex-col">'+duePanel()+'<section class="card verse-card"><div class="eyebrow">'+t('Your pace matters','وتيرتك مهمة')+'</div><h2>'+t('A missed day is not a failure.','فوات يوم ليس فشلاً.')+'</h2><p class="subtle">'+t('Your record is here to help you, not judge your faith. Begin again whenever life allows.','سجلك هنا ليعينك لا ليحكم على إيمانك. ابدأ من جديد متى سمحت ظروفك.')+'</p></section><section class="card"><h3>'+t('Learning milestones','محطات التعلم')+'</h3><div class="list space-top">'+[[1,t('First mastered lesson','أول درس متقن')],[3,t('Three lessons mastered','ثلاثة دروس متقنة')],[6,t('Halfway through the path','منتصف المسار')],[12,t('All 12 lessons passed','إكمال الأسس')]].map(([n,label])=>'<div class="list-item"><div class="audio-art '+(mastered>=n?'gold':'')+'" style="width:37px;height:37px;font-size:18px">'+(mastered>=n?'✓':'◇')+'</div><div style="flex:1"><strong>'+label+'</strong></div>'+pill(mastered>=n?t('Earned','محققة'):n+' '+t('lessons','دروس'),mastered>=n?'gold':'gray')+'</div>').join('')+'</div></section></div></div>'}
function sources(){return heading(t('Sources & integrity','المصادر والمراجعة'),t('Traceable references and clear distinctions between Quranic text and educational commentary.','مراجع قابلة للتتبع وتمييز واضح بين النص القرآني والتعليق التعليمي.'))+'<div class="reader-grid"><div class="flex-col"><section class="card"><h2>'+t('Editorial principles','مبادئ التحرير')+'</h2><div class="note-list space-top"><p>✓ '+t('Quran references accompany every lesson and reflection.','كل درس وتأمل مرتبط بمرجع قرآني.')+'</p><p>✓ '+t('Quran text, translation, and original reflection are separately identified.','تمييز النص القرآني والترجمة والتأمل الأصلي.')+'</p><p>✓ '+t('Fictional everyday stories are labelled as fictional.','تمييز القصص اليومية الخيالية بوضوح.')+'</p><p>✓ '+t('No AI-generated religious rulings, unsupported Hadith, or invented prophetic dialogue.','لا فتاوى مولدة بالذكاء الاصطناعي ولا أحاديث غير موثقة ولا حوارات مختلقة للأنبياء.')+'</p></div><div class="warning space-top">'+t('The twelve modules are educational drafts. A qualified Islamic scholar or educator must review and approve them before use as an official religious curriculum.','الوحدات الاثنتا عشرة مسودات تعليمية. يجب مراجعتها واعتمادها من عالم أو مربّ إسلامي مؤهل قبل استخدامها كمنهج ديني رسمي.')+'</div></section><section class="card">'+sectionTitle(t('Lesson reference register','سجل مراجع الدروس'))+'<div class="list">'+lessons.map(l=>'<div class="list-item"><div class="detail"><strong>'+esc(loc(l.title))+'</strong><p class="desc"><a href="'+sourceLink(l.ref)+'" target="_blank" rel="noopener">'+t('Quran','القرآن')+' '+l.ref+'</a> · '+t('Review pending','المراجعة معلّقة')+'</p>'+(p.reviewNotes[l.id]?'<p class="desc">'+esc(p.reviewNotes[l.id])+'</p>':'')+'</div>'+btn(t('Add note','أضف ملاحظة'),'review-note','btn sm secondary','data-id="'+l.id+'"')+'</div>').join('')+'</div></section></div><div><section class="card"><h3>'+t('Reference library','المكتبة المرجعية')+'</h3><div class="list space-top"><a href="https://quran.com" target="_blank" rel="noopener" class="list-item"><div><strong>Quran.com</strong><p class="desc">'+t('Arabic, translations and Tafsir','النص والترجمات والتفسير')+'</p></div>↗</a><a href="https://alquran.cloud" target="_blank" rel="noopener" class="list-item"><div><strong>Al Quran Cloud</strong><p class="desc">'+t('Online Quran data and recitation','بيانات القرآن والتلاوة')+'</p></div>↗</a><a href="https://quranicaudio.com/" target="_blank" rel="noopener" class="list-item"><div><strong>QuranicAudio</strong><p class="desc">'+t('Backup full-surah recordings','تلاوات بديلة للسور الكاملة')+'</p></div>↗</a></div></section><section class="card space-top"><h3>'+t('Content review workflow','آلية مراجعة المحتوى')+'</h3><p class="subtle">'+t('A reviewer should check each cited passage, translation, interpretation, quiz, audio script, and Arabic language. Notes here are local drafts, not verified approvals.','ينبغي للمراجع التحقق من الآيات والترجمة والتأمل والاختبار والنص الصوتي واللغة العربية. الملاحظات هنا مسودات محلية وليست موافقات موثقة.')+'</p>'+btn(t('Export review packet','تصدير ملف المراجعة'),'review-packet','btn secondary')+'</section></div></div>'}
function settings(){return heading(t('Settings','الإعدادات'),t('Keep your learning routine, preferences, and data under your control.','تحكم في روتين تعلمك وتفضيلاتك وبياناتك.'))+'<div class="settings-grid"><div><section class="card">'+sectionTitle(t('Your profile','ملفك الشخصي'))+'<div class="profile"><div class="avatar">'+esc((p.config.name||'ن').slice(0,1).toUpperCase())+'</div><div><div class="profile-name">'+esc(p.config.name||t('My learning space','مساحتي التعليمية'))+'</div><div class="profile-sub">'+(cloudReady?t('Secure account profile','ملف حساب آمن'):t('Local device profile','ملف محلي على الجهاز'))+'</div></div></div><div class="split space-top">'+btn(t('Edit profile & timetable','عدّل الملف والجدول'),'configure','btn secondary')+btn(t('Switch profiles','بدّل الملفات'),'profiles','btn secondary')+'</div></section><section class="card">'+sectionTitle(t('Encouraging reminders','تذكيرات مشجعة'))+'<p class="muted">'+t('In-app reminders follow the local timetable while this app is open. Desktop alerts require browser permission. Calendar export supplies independent calendar reminders, depending on your calendar app.','تتبع التذكيرات داخل التطبيق الجدول المحلي أثناء فتحه. تحتاج تنبيهات سطح المكتب إلى إذن المتصفح. يتيح تصدير التقويم تذكيرات مستقلة بحسب تطبيق التقويم.')+'</p><div class="space-top">'+btn(t('Customize reminders','خصص التذكيرات'),'reminder-settings','btn')+' '+btn(t('Calendar alerts','تنبيهات التقويم'),'calendar-center','btn secondary')+'</div></section><section class="card">'+sectionTitle(t('Language & text size','اللغة وحجم الخط'),btn(p.config.large?t('Standard size','حجم قياسي'):t('Larger text','نص أكبر'),'large-text','btn sm secondary'))+'<p class="small">'+t('Choose your preferred language for navigation, lessons, and journal prompts.','اختر لغتك المفضلة للتنقل والدروس وأسئلة التدبر.')+'</p><div class="filters space-top">'+btn('English','set-lang','filter '+(p.config.lang==='en'?'active':''),'data-value="en"')+btn('العربية','set-lang','filter '+(p.config.lang==='ar'?'active':''),'data-value="ar"')+'</div></section></div><div><section class="card">'+sectionTitle(t('Privacy & data','الخصوصية والبيانات'))+'<p class="subtle">'+(cloudReady?t('Your profiles, journal, progress and timetable sync to your authenticated account. A device cache supports temporary connectivity loss. The Quran reader connects to public Quran services.','تتزامن ملفاتك ودفترك وتقدمك وجدولك مع حسابك المسجل. يدعم التخزين المؤقت انقطاع الاتصال. يتصل قارئ القرآن بخدمات القرآن العامة.'):t('This device is working in local mode. Sign in through the hosted app for authenticated cloud storage. The Quran reader connects to public Quran services.','يعمل الجهاز محلياً. سجل الدخول من التطبيق المستضاف للتخزين السحابي. يتصل قارئ القرآن بخدمات القرآن العامة.'))+'</p><div class="flex-col space-top">'+btn(t('Export my data','صدّر بياناتي'),'export-data','btn secondary')+(cloudReady?btn(t('Reload cloud record','أعد تحميل السجل السحابي'),'retry-sync','btn secondary'):'')+btn(t('Calendar & alerts','التقويم والتنبيهات'),'calendar-center','btn secondary')+btn(t('Delete this profile’s data','احذف بيانات هذا الملف'),'reset-profile','btn danger')+'</div></section>'+privacyBlock()+'</div></div>'}
function renderContent(){if(familyActive()){renderFamily();return}let main=$('#main');if(!main)return;let fn={today:dashboard,planner,learn:lessonCards,lesson:lessonScreen,quran:reader,hifz,listen,journal,progress,sources,settings}[page]||dashboard;main.innerHTML=fn();afterPaint();window.nurMotion?.mount();document.title='Nūr Daily | '+navName(page==='lesson'?'learn':page);
 if(page==='quran'&&!quranCache[readerSurah]&&!quranLoading[readerSurah]&&!quranErrors[readerSurah]){loadSurah(readerSurah);if(!getRows(readerSurah).length)$('#verse-results').innerHTML=verseResults()}
 if(page==='hifz'&&!quranCache[hifzSurah]&&!quranLoading[hifzSurah]&&!quranErrors[hifzSurah]){loadSurah(hifzSurah);if(!getRows(hifzSurah).length)main.innerHTML=hifz()}
}
function render(){
 if(familyActive()){renderFamily();return}
 document.body.classList.remove('family');
 document.documentElement.lang=p.config.lang;
 document.documentElement.dir=p.config.lang==='ar'?'rtl':'ltr';
 const active=page==='lesson'?'learn':page;
 const navButton=([id,,en,ar])=>`<button class="nav-item ${active===id?'active':''}" data-action="go" data-page="${id}" ${active===id?'aria-current="page"':''}><span class="nav-icon" aria-hidden="true">${navArt(id)}</span>${t(en,ar)}</button>`;
 const avatar=p.config.name?esc(Array.from(p.config.name)[0].toUpperCase()):navArt('person');
 const mark='<img class="brand-mark" width="44" height="44" src="icon.svg" alt=""><span class="brand-name" lang="en">Nūr Daily</span>';
 const mob=[['today','Today','اليوم'],['planner','Schedule','جدولي'],['learn','Learn','تعلّم'],['quran','Quran','القرآن'],['more','More','المزيد']];
 const alerts=notificationCount();
 $('#app').innerHTML=`<div class="app-shell">
  <div class="mobile-overlay ${sidebarOpen?'open':''}" data-action="menu"></div>
  <aside class="sidebar ${sidebarOpen?'open':''}" id="nur-menu" aria-label="${t('Main navigation','القائمة الرئيسية')}">
   <div class="brand-line">${btn(mark,'go','brand',attr('page','today'))}${btn(navArt('close'),'menu','icon-btn menu-close','',`aria-label="${t('Close menu','إغلاق القائمة')}"`)}</div>
   <div class="nav-heading">${t('My space','مساحتي')}</div>
   ${nav.slice(0,8).map(navButton).join('')}
   ${btn(gardenMark()+t('Nūr Kids','نور للأطفال'),'kids-open','nav-item kids-nav')}
   <div class="nav-heading nav-break">${t('Preferences','التفضيلات')}</div>
   ${nav.slice(8).map(navButton).join('')}
   <div class="sidebar-foot">
    <button class="profile" data-action="profiles">
     <span class="avatar">${avatar}</span>
     <span class="profile-caption"><span class="profile-name">${esc(p.config.name||t('My profile','ملفّي'))}</span><span class="profile-sub">${t('Switch profile','بدّل الملف')}</span></span>
     ${navArt('profiles')}
    </button>
   </div>
  </aside>
  <div class="main-area">
   <header class="topbar">
    <div class="top-left">
     ${btn(navArt('more'),'menu','icon-btn menu-btn','',`aria-label="${t('Open navigation','افتح القائمة')}" aria-controls="nur-menu" aria-expanded="${sidebarOpen}"`)}
     <div class="top-title">${navName(active)}</div>
     ${btn('<span class="brand-name" lang="en">Nūr Daily</span>','go','mini-brand',attr('page','today'))}
     <span class="date-tag" id="live-date">${navArt('planner')}<span>${dateLabel(localDate())}</span><span id="live-clock"></span></span>
    </div>
    <div class="top-right">
     <span id="sync-status" role="status"></span>
     ${btn(navArt('globe')+t('العربية','English'),'switch-lang','lang-btn','',`aria-label="${t('Switch language to Arabic','تغيير اللغة إلى الإنجليزية')}"`)}
     ${btn(navArt('bell')+(alerts?`<span class="notification-count">${alerts}</span>`:''),'notifications','icon-btn alert-btn','',`aria-label="${t('Reminders','التذكيرات')}"`)}
     ${btn(avatar,'profiles','avatar','',`aria-label="${t('Profiles','الملفات')}"`)}
    </div>
   </header>
   <main id="main" class="content" tabindex="-1"></main>
  </div>
  <nav class="mobile-nav" aria-label="${t('Mobile navigation','قائمة التنقل')}">${mob.map(([id,en,ar])=>btn(`<span class="nav-icon">${navArt(id)}</span>${t(en,ar)}`,id==='more'?'menu':'go',active===id?'active':'',attr('page',id),active===id?'aria-current="page"':'')).join('')}</nav>
 </div>`;
 renderContent();updateClock();cloudStatus();listening.measure();
 if(sidebarOpen){$('.mobile-nav').inert=$('.main-area').inert=true}
}

globalThis.matchMedia?.('(min-width:711px)')?.addEventListener?.('change',event=>{
 if(event.matches&&sidebarOpen)toggleMenu()
});
function toggleMenu(){
 sidebarOpen=!sidebarOpen;
 $('#nur-menu').classList.toggle('open',sidebarOpen);
 $('.mobile-overlay').classList.toggle('open',sidebarOpen);
 $('.menu-btn').setAttribute('aria-expanded',String(sidebarOpen));
 const nav=$('.mobile-nav'),area=$('.main-area');
 nav.inert=area.inert=sidebarOpen;
 $(sidebarOpen?'.menu-close':'.menu-btn')?.focus({preventScroll:true});
 window.nurMotion?.syncScene?.()
}
function navigate(newPage){if(!nav.some(n=>n[0]===newPage))return;narration.stop();audioVerse=null;if(page==='journal'&&newPage!=='journal')lockJournal();if(newPage!=='quran')returnLesson=false;page=newPage;sidebarOpen=false;closeModal();render();$('#main')?.classList?.add('page-enter');window.scrollTo({top:0,behavior:'instant'});$('#main')?.focus({preventScroll:true})}
function updateClock(){let x=$('#live-clock');if(x)x.textContent=new Date().toLocaleTimeString(p.config.lang==='ar'?'ar-LB':'en-GB',{hour:'2-digit',minute:'2-digit'});let n=$('#next-clock');if(n){const task=nextScheduled(),card=n.closest('.next-card');if(card.dataset.current!==(task?.id||'')){card.outerHTML=nextBox();$('.next-card')?.classList.add('nur-next')}else n.textContent=remainingText(task)}}
let retryAt=0,modalFocus=null,formWindows=[],cloudRevision=null,cloudReady=false,cloudDirty=false,cloudBusy=false,cloudTimer=null,syncConflict=false;
function closeModal(){let root=$('#modal-root');if(root)root.innerHTML='';if(modalFocus?.isConnected)modalFocus.focus();modalFocus=null;}
function openModal(title,html){modalFocus=document.activeElement;$('#modal-root').innerHTML='<div class="modal-overlay" data-action="modal-bg"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="section-head"><h2 id="modal-title">'+title+'</h2>'+btn('×','close-modal','close','','aria-label="'+t('Close','أغلق')+'"')+'</div>'+html+'</section></div>';setTimeout(()=>$('.modal button')?.focus(),30)}
const weekdays=[L('Sun','أحد'),L('Mon','اثن'),L('Tue','ثلا'),L('Wed','أربع'),L('Thu','خميس'),L('Fri','جمعة'),L('Sat','سبت')];
function windowsMarkup(){return formWindows.map(w=>'<div class="availability-row" data-window="'+w.id+'"><div class="window-times"><div><label class="small">'+t('From','من')+'</label><input type="time" class="win-start" aria-label="'+t('Available from','متاح من')+'" value="'+esc(w.start)+'" required></div><div><label class="small">'+t('Until','إلى')+'</label><input type="time" class="win-end" aria-label="'+t('Available until','متاح إلى')+'" value="'+esc(w.end)+'" required></div>'+btn('×','remove-window','icon-btn','data-id="'+w.id+'"','aria-label="'+t('Remove window','احذف الفترة')+'"')+'</div><div class="day-checks">'+weekdays.map((d,i)=>'<label class="chip"><input type="checkbox" class="win-day" value="'+i+'" '+(w.days.includes(i)?'checked':'')+'>'+loc(d)+'</label>').join('')+'</div></div>').join('')}
function readWindows(){return [...document.querySelectorAll('[data-window]')].map(el=>({id:el.dataset.window,start:$('.win-start',el).value,end:$('.win-end',el).value,days:[...el.querySelectorAll('.win-day:checked')].map(a=>Number(a.value))}))}
function configure(){formWindows=JSON.parse(JSON.stringify(p.config.windows));openModal(t('Make your routine personal','خصص روتينك'),'<p class="muted">'+t('Choose the learning areas you want and the times you actually have free. Your planner avoids occupied time.','اختر مجالات التعلم التي تريدها وأوقات فراغك الفعلية. يتجنب الجدول الأوقات المشغولة.')+'</p><form id="config-form"><div class="field-grid"><div class="field"><label for="profile-name">'+t('Your preferred name','اسمك المفضل')+'</label><input type="text" id="profile-name" maxlength="40" value="'+esc(p.config.name)+'" placeholder="'+t('Your name','اسمك')+'"></div><div class="field"><label for="profile-level">'+t('Learning level','مستوى التعلم')+'</label><select id="profile-level">'+[['beginner','Beginning','مبتدئ'],['returning','Returning learner','عائد للتعلم'],['regular','Regular learner','متعلم منتظم']].map(x=>'<option value="'+x[0]+'" '+(p.config.level===x[0]?'selected':'')+'>'+t(x[1],x[2])+'</option>').join('')+'</select></div></div><div class="field"><label for="daily-min">'+t('Daily learning goal (minutes)','هدف التعلم اليومي (دقائق)')+'</label><input id="daily-min" type="number" min="5" max="90" step="1" required value="'+p.config.minutes+'"><span class="input-help">'+t('Start small. Your available time is more important than a fixed target.','ابدأ بوقت قصير. وقتك المتاح أهم من هدف ثابت.')+'</span></div><div class="field"><span class="field-label">'+t('Focus areas','مجالات التركيز')+'</span><div class="chips">'+Object.keys(actions).map(k=>'<label class="chip"><input name="focus" type="checkbox" value="'+k+'" '+(p.config.types.includes(k)?'checked':'')+'>'+esc(loc(actions[k].label))+'</label>').join('')+'</div></div><div class="field"><span class="field-label">'+t('Available windows (choose days)','فترات الفراغ (اختر الأيام)')+'</span><div id="windows">'+windowsMarkup()+'</div>'+btn(t('Add another time window','أضف فترة أخرى'),'add-window','btn secondary full')+''+configMore()+'<p id="config-error" class="small" role="alert" style="color:#9a422d"></p></div><div class="modal-actions">'+btn(t('Cancel','إلغاء'),'close-modal','btn secondary')+'<button type="submit" class="btn">'+t('Create my timetable','أنشئ جدولي')+'</button></div></form>')}
function reminderSettings(){openModal(t('Encouraging reminders','تذكيرات مشجعة'),'<p>'+t('Choose when your reminders arrive. Quiet hours suppress notifications, and missed sessions never carry a penalty.','اختر وقت وصول التذكيرات. ساعات الهدوء توقف التنبيهات، ولا عقوبة للجلسات الفائتة.')+'</p><form id="reminder-form"><label class="switch"><input id="reminder-on" type="checkbox" '+(p.config.reminders?'checked':'')+'>'+t('Enable session reminders','فعّل تذكيرات التطبيق')+'</label><div class="field"><label for="reminder-lead">'+t('Remind me before a session','ذكرني قبل الجلسة')+'</label><select id="reminder-lead">'+[0,5,10,15,30].map(n=>'<option value="'+n+'" '+(p.config.lead===n?'selected':'')+'>'+n+' '+t('minutes','دقائق')+'</option>').join('')+'</select></div><div class="field-grid"><div class="field"><label for="quiet-start">'+t('Quiet hours start','بداية الهدوء')+'</label><input id="quiet-start" type="time" required value="'+esc(p.config.quietStart)+'"></div><div class="field"><label for="quiet-end">'+t('Quiet hours end','نهاية الهدوء')+'</label><input id="quiet-end" type="time" required value="'+esc(p.config.quietEnd)+'"></div></div>'+reminderMore()+'<div class="notice">'+t('Reminders appear when the app is open. Import the calendar export for alerts even when the app is closed, if your calendar supports them.','تظهر التذكيرات أثناء فتح التطبيق. استورد التقويم لتلقي تنبيهات عند إغلاق التطبيق إذا كان تقويمك يدعمها.')+'</div><div id="tone-example" class="study-prompt">'+esc(encouragement(nextScheduled()||plan().find(x=>!x.done)||{type:'quran',minutes:5}))+'</div><div class="split space-top">'+btn(p.config.desktop?t('Disable browser alerts','عطّل تنبيهات المتصفح'):t('Enable browser alerts','فعّل تنبيهات المتصفح'),'desktop-notify','btn secondary')+btn(t('Test reminder','اختبر تذكيراً'),'test-notify','btn secondary')+'</div><div class="modal-actions">'+btn(t('Close','أغلق'),'close-modal','btn secondary')+'<button class="btn" type="submit">'+t('Save preferences','احفظ التفضيلات')+'</button></div></form>')}
function notifyMsg(title,body,task=null,desktop=false){let n={id:uid(),title,body,created:new Date().toISOString(),task:task?.id||null,slot:task?.time??null,day:localDate(),read:false};p.notifications.unshift(n);p.notifications=p.notifications.slice(0,70);save();if($('#attention'))$('#attention').innerHTML=nudgeCard();else toast(body);if(!task)toast(body);if(desktop&&p.config.desktop&&typeof Notification!=='undefined'&&Notification.permission==='granted'){sendDeviceAlert(n)}
 let count=$('.notification-count');if(count)count.textContent=notificationCount();else{let button=document.querySelector('[data-action="notifications"]');if(button)button.insertAdjacentHTML('beforeend','<span class="notification-count">'+notificationCount()+'</span>')}}
function notifyTick(){if(familyActive())return;
 if(!p.config.reminders||Routine.quiet(p.config,nowMin()))return;
 const now=nowMin();
 for(const task of plan()){
  if(task.time==null||task.done||task.muted)continue;
  const key=task.id+'@'+task.time,r=p.notified[key];
  if(r&&!r.snoozeUntil)continue;
  if(r?.snoozeUntil?Date.now()<r.snoozeUntil:(now<task.time-p.config.lead||now>task.time+task.minutes||Routine.quiet(p.config,task.time)))continue;
  p.notified[key]={time:Date.now()};
  notifyMsg(t('A moment for you','لحظة لك'),encouragement(task),task,true)
 }
}
function notifications(){p.notifications.forEach(n=>n.read=true);save();render();openModal(t('Your reminders','تذكيراتك'),(p.notifications.length?p.notifications.map(n=>'<div class="list-item align-start"><div class="detail"><strong>'+esc(n.title)+'</strong><p class="desc">'+esc(n.body)+'</p><p class="small">'+new Date(n.created).toLocaleString()+'</p>'+(n.day===localDate()&&n.task&&plan().some(x=>x.id===n.task&&!x.done&&!x.muted&&x.time===n.slot)?'<div class="filters space-top">'+btn(t('Start','ابدأ'),'start-task','btn sm','data-type="'+plan().find(x=>x.id===n.task).type+'"')+btn(t('Snooze 10 min','أجّل 10 دقائق'),'snooze','btn sm secondary','data-id="'+n.id+'"')+btn(t('Pick a new time','اختر وقتاً آخر'),'move-task','btn sm secondary',attr('day',n.day)+' '+attr('id',n.task))+'</div>':'')+'</div></div>').join(''):'<p class="muted">'+t('No reminders yet. Your upcoming sessions appear here at the time you choose.','لا تذكيرات بعد. ستظهر جلساتك القادمة هنا في الوقت الذي تختاره.')+'</p>')+'<div class="modal-actions">'+btn(t('Calendar alerts','تنبيهات التقويم'),'calendar-center','btn secondary')+btn(t('Reminder settings','إعدادات التذكير'),'reminder-settings','btn secondary')+btn(t('Close','أغلق'),'close-modal','btn')+'</div>')}
function profiles(){openModal(t('Learning profiles','ملفات التعلم'),'<p class="small">'+t('Each profile keeps independent learning records. Signed-in cloud storage is scoped to your account.','لكل ملف سجل مستقل. التخزين السحابي مربوط بحسابك المسجل.')+'</p><div class="profile-list">'+state.profiles.map(x=>'<div class="list-item"><div class="avatar">'+esc((x.config.name||'ن').slice(0,1).toUpperCase())+'</div><div style="flex:1"><strong>'+esc(x.config.name||t('My learning space','مساحتي التعليمية'))+'</strong><p class="desc">'+(x.id===p.id?t('Active profile','الملف النشط'):t('Saved profile','ملف محفوظ'))+'</p></div>'+btn(x.id===p.id?t('Active','نشط'):t('Open','افتح'),'switch-profile','btn secondary sm','data-id="'+x.id+'"',x.id===p.id?'disabled':'')+'</div>').join('')+'</div><form id="new-profile-form" class="space-top"><div class="field"><label for="new-profile-name">'+t('Add another profile','أضف ملفاً آخر')+'</label><input id="new-profile-name" type="text" maxlength="40" required placeholder="'+t('Name','الاسم')+'"></div><button type="submit" class="btn full">'+t('Create profile','أنشئ ملفاً')+'</button></form>')}
function switchProfile(id){narration.stop();let x=state.profiles.find(x=>x.id===id);if(!x)return;listening.close();state.active=id;p=x;normalize();lockJournal();clearTimer();restorePrefs();journalEdit=null;journalPrompt=null;plannerDay=localDate();save();navigate('today')}
function moveTask(key,id){let task=plan(key).find(x=>x.id===id);if(!task)return;openModal(t('Move this session','انقل الجلسة'),'<form id="move-form" data-day="'+key+'" data-id="'+id+'"><p>'+esc(activityTitle(task.type))+' · '+task.minutes+' '+t('minutes','دقائق')+'</p><div class="field"><label for="move-time">'+t('New start time','وقت البدء الجديد')+'</label><input id="move-time" type="time" required value="'+(task.time!=null?minTime(task.time):'')+'"></div><label class="switch"><input type="checkbox" id="mute-one" '+(task.muted?'checked':'')+'>'+t('Skip reminders for this session','أوقف التذكير لهذه الجلسة')+'</label><p id="move-error" class="small" role="alert" style="color:#9a422d"></p><div class="modal-actions">'+btn(t('Cancel','إلغاء'),'close-modal','btn secondary')+'<button class="btn" type="submit">'+t('Save time','احفظ الوقت')+'</button></div></form>')}
function downloadFile(name,content,mime){let a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:mime}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportCalendar(count=7){
 const text=Routine.calendar(p,localDate(),count,cloudRevision||0,nowMin(),p.id.replace(/[^a-z0-9]/gi,'').slice(0,12));
 downloadFile('nur-daily-'+count+'d.ics',text,'text/calendar;charset=utf-8');
 toast(t('Open the file in your calendar.','افتح الملف في تطبيق التقويم.'))
}
function confirmModal(title,body,yesAction,data=''){openModal(title,'<p>'+body+'</p><div class="modal-actions">'+btn(t('Cancel','إلغاء'),'close-modal','btn secondary')+btn(t('Confirm','تأكيد'),yesAction,'btn danger',data)+'</div>')}
function reviewNotes(id){let l=lessons.find(x=>x.id===id);openModal(t('Reviewer note','ملاحظة المراجع'),'<p>'+esc(loc(l.title))+' · '+l.ref+'</p><form id="review-form" data-id="'+id+'"><div class="field"><label for="review-note">'+t('Editorial note (not approval)','ملاحظة تحريرية (ليست اعتماداً)')+'</label><textarea id="review-note" maxlength="2000">'+esc(p.reviewNotes[id]||'')+'</textarea></div><button class="btn full" type="submit">'+t('Save note','احفظ الملاحظة')+'</button></form>')}
document.addEventListener('click',async e=>{let b=e.target.closest('[data-action]');if(!b)return;let a=b.dataset.action,d=b.dataset;switch(a){
case 'modal-bg':if(e.target===b)closeModal();break;
case 'close-modal':closeModal();break;case 'go':navigate(d.page);break;case 'menu':toggleMenu();break;case 'configure':configure();break;
case 'add-window':formWindows=readWindows();formWindows.push({id:uid(),start:'16:00',end:'17:00',days:[1,2,3,4,5]});$('#windows').innerHTML=windowsMarkup();break;
case 'remove-window':formWindows=readWindows().filter(w=>w.id!==d.id);$('#windows').innerHTML=windowsMarkup();break;
case 'replan':replan(d.day,d.day===localDate());closeModal();render();window.nurMotion?.refitted();toast(t('Remaining sessions fitted into available time.','تم توزيع الجلسات المتبقية على أوقات الفراغ.'));break;
case 'pick-day':plannerDay=d.day;renderContent();break;
case 'toggle-task':toggleTask(d.day,d.id);break;case 'start-task':openActivity(d.type);break;case 'move-task':moveTask(d.day,d.id);break;
case 'filter-lessons':learningFilter=d.value;renderContent();break;case 'set-explore':explore=d.value==='true';renderContent();break;case 'unlock-explore':explore=true;closeModal();openLesson(d.id);break;case 'open-lesson':openLesson(d.id);break;
case 'next-lesson-page':narration.stop();lessonPage++;quizSelected=null;quizChecked=false;renderContent();break;
case 'prev-lesson-page':narration.stop();if(lessonPage>=selectedLesson.pages.length){if(quizIdx>0){quizIdx--;quizSelected=quizAnswers[quizIdx]??null;quizChecked=quizSelected!==null;quizAnswers=quizAnswers.slice(0,quizIdx+1)}else{lessonPage=selectedLesson.pages.length-1;quizSelected=null;quizChecked=false}}else lessonPage=Math.max(0,lessonPage-1);renderContent();break;
case 'choose-answer':quizSelected=Number(d.value);renderContent();break;
case 'check-answer':if(quizSelected===null)break;quizChecked=true;quizAnswers[quizIdx]=quizSelected;renderContent();break;
case 'next-question':if(quizIdx===selectedLesson.questions.length-1)lessonScore();else{quizIdx++;quizSelected=null;quizChecked=false;renderContent()}break;
case 'retry-quiz':quizIdx=0;quizAnswers=[];quizSelected=null;quizChecked=false;quizResult=false;lessonPage=selectedLesson.pages.length;renderContent();break;
case 'review-answers':reviewing=true;renderContent();window.scrollTo(0,0);break;
case 'next-lesson':{const c=course(),next=c[c.indexOf(selectedLesson)+1];if(!next)navigate('learn');else openLesson(next.id);break;}
case 'lesson-reflection':journalPrompt=loc(selectedLesson.reflection);navigate('journal');break;
case 'daily-reflection':journalPrompt=loc(currentVerse().prompt);navigate('journal');break;
case 'speak-lesson':{
 const l=selectedLesson,part=l?.pages[lessonPage];
 if(part)narration.play(['page-'+lessons.indexOf(l)+'-'+lessonPage],loc(part.title));break
}
case 'story-open':openStory(d.id);break;
case 'story-close':chosenStory=null;narration.stop();renderContent();break;
case 'story-speak':if(chosenStory)narration.play(['listen-'+stories.indexOf(chosenStory)],loc(chosenStory.title));break;
case 'narrate-full':{
 const i=lessons.findIndex(x=>x.id===d.id);
 if(i>=0)narration.play(narration.lessonKeys(i),loc(lessons[i].title));break
}
case 'complete-listen':completeActivity('listen');toast(t('Listening session completed.','تمت جلسة الاستماع.'));render();break;
case 'quran-filter':readingQuery='';quranFilter=d.value;renderContent();break;case 'font-size':quranFont=Math.max(22,Math.min(46,quranFont+Number(d.value)));p.config.font=quranFont;save();renderContent();break;case 'bookmark-verse':p.bookmarks=p.bookmarks.includes(d.ref)?p.bookmarks.filter(x=>x!==d.ref):[...p.bookmarks,d.ref];save();renderContent();break;case 'play-verse':playVerse(Number(d.surah),Number(d.number));break;case 'close-audio':audioVerse=null;renderContent();break;case 'reload-quran':delete quranErrors[readerSurah];delete quranCache[readerSurah];renderContent();break;
case 'complete-reading':completeActivity('quran');toast(t('Reading session completed.','تمت جلسة القراءة.'));render();break;
case 'hifz-reveal':hifzRevealed=!hifzRevealed;renderContent();break;case 'hifz-listen':{let row=getRows(hifzSurah)[hifzIndex];if(row)playVerse(hifzSurah,row.number,hifzRepeat);break;}
case 'hifz-next':hifzIndex=Math.min(getRows(hifzSurah).length-1,hifzIndex+1);hifzRevealed=false;audioVerse=null;renderContent();break;case 'hifz-prev':hifzIndex=Math.max(0,hifzIndex-1);hifzRevealed=false;audioVerse=null;renderContent();break;case 'hifz-mark':{let row=getRows(hifzSurah)[hifzIndex];if(row)markVerse(row,d.value);break;}
case 'complete-hifz':completeActivity('hifz');toast(t('Practice session completed.','تمت جلسة المراجعة.'));render();break;
case 'mood':chooseFeeling(d.value);break;case 'journal-edit':journalEdit=d.id;journalMood=journalRows().find(x=>x.id===d.id)?.mood||'';renderContent();$('#journal-title')?.focus();break;
case 'cancel-edit':delete drafts()[draftId()];persistJournal();journalEdit=null;journalMood='';renderContent();break;
case 'journal-delete':confirmModal(t('Delete reflection?','حذف التأمل؟'),t('This entry will be removed from your profile.','سيتم حذف هذا المدخل من ملفك.'),'delete-entry','data-id="'+d.id+'"');break;
case 'delete-entry':{const rows=journalRows(),i=rows.findIndex(x=>x.id===d.id);if(i>=0)rows.splice(i,1);delete drafts()[d.id];persistJournal();journalEdit=null;closeModal();render();break;}
case 'profiles':profiles();break;case 'switch-profile':closeModal();switchProfile(d.id);break;case 'switch-lang':narration.stop();p.config.lang=p.config.lang==='en'?'ar':'en';save();render();break;case 'set-lang':narration.stop();p.config.lang=d.value;save();render();break;
case 'reminder-settings':reminderSettings();break;case 'notifications':notifications();break;
case 'desktop-notify':if(p.config.desktop){p.config.desktop=false;save();b.textContent=t('Enable browser alerts','فعّل تنبيهات المتصفح');break}if(typeof Notification==='undefined'){toast(t('Browser notifications are unavailable.','تنبيهات المتصفح غير متاحة.'));break}try{const perm=await Notification.requestPermission();p.config.desktop=perm==='granted';if(p.config.desktop)b.textContent=t('Disable browser alerts','عطّل تنبيهات المتصفح');save();toast(perm==='granted'?t('Browser alerts enabled.','تم تفعيل تنبيهات المتصفح.'):t('Permission not granted. In-app reminders remain available.','لم يُمنح الإذن. تظل التذكيرات داخل التطبيق متاحة.'))}catch{toast(t('Use in-app or calendar reminders.','استخدم تذكيرات التطبيق أو التقويم.'))}break;
case 'test-notify':{let demo=nextScheduled()||plan().find(x=>!x.done)||{type:'quran',minutes:5};notifyMsg(t('Sample reminder','تجربة التذكير'),encouragement(demo,$('#tone')?.value),null,false);break;}
case 'snooze':{let n=p.notifications.find(x=>x.id===d.id),task=n&&plan(n.day).find(x=>x.id===n.task);if(task){p.notified[task.id+'@'+task.time]={snoozeUntil:Date.now()+600000};n.read=true;save();closeModal();render();toast(t('Reminder snoozed for 10 minutes.','تم تأجيل التذكير عشر دقائق.'))}break;}
case 'export-calendar':exportCalendar();break;case 'export-data':await writePending;downloadFile('nur-daily-profile.json',JSON.stringify(p,null,2),'application/json');toast(t('Profile backup downloaded.','تم تنزيل نسخة احتياطية.'));break;
case 'reset-profile':confirmModal(t('Delete profile data?','حذف بيانات الملف؟'),t('This clears learning records, journal, bookmarks, and timetable for this profile. Export your data first if needed.','سيحذف سجلات التعلم والدفتر والعلامات والجدول لهذا الملف. صدّر بياناتك أولاً إذا احتجت.'),'confirm-reset');break;
case 'confirm-reset':{narration.stop();let replacement=makeProfile(p.config.name);if(cloudReady){try{const r=await fetch('/api/calendar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'revoke',profile:p.id})});if(!r.ok)throw Error()}catch{toast(t('Reconnect to revoke the calendar before deletion.','أعد الاتصال لإلغاء التقويم قبل الحذف.'));break}}listening.close();try{localStorage.removeItem('nur-audio-'+p.id)}catch{}replacement.id=p.id;replacement.config.lang=p.config.lang;state.profiles=state.profiles.map(x=>x.id===p.id?replacement:x);state.active=replacement.id;p=replacement;normalize();lockJournal();clearTimer();restorePrefs();save();closeModal();navigate('today');break;}
case 'review-note':reviewNotes(d.id);break;case 'retry-sync':if(!confirm(t('Reload the cloud record? Unsynced local changes may be replaced.','إعادة تحميل السجل السحابي؟ قد تُستبدل التغييرات المحلية غير المتزامنة.')))break;await initCloud(true);restorePrefs();render();break;
}});
document.addEventListener('change',e=>{let id=e.target.id,v=e.target.value;if(id==='reader-surah'){readingQuery='';readerSurah=Number(v);awaitVerse=p.readAt[readerSurah]||null;p.lastSurah=readerSurah;audioVerse=null;quranFilter='all';save();renderContent()}else if(id==='quran-display'){quranShowMeanings=v==='meaning';p.config.meaning=quranShowMeanings;save();renderContent()}else if(id==='hifz-surah'){hifzSurah=Number(v);hifzIndex=0;hifzRevealed=false;audioVerse=null;renderContent()}else if(id==='hifz-repeat'){hifzRepeat=Number(v)}});
let searchTimer;document.addEventListener('input',e=>{if(e.target.id==='learning-search'){let val=e.target.value;learningSearch=val;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{renderContent();let field=$('#learning-search');field?.focus();field?.setSelectionRange(val.length,val.length)},230)}});
document.addEventListener('submit',e=>{let form=e.target;if(!form.id)return;e.preventDefault();switch(form.id){
case 'config-form':{let windows=readWindows(),types=[...form.querySelectorAll('[name=focus]:checked')].map(x=>x.value),error=$('#config-error');if(!types.length){error.textContent=t('Choose at least one focus area.','اختر مجال تركيز واحداً على الأقل.');return}if(!windows.length||windows.some(w=>!w.days.length||timeMin(w.end)<=timeMin(w.start))){error.textContent=t('Choose valid windows with at least one day and an end time after the start.','اختر فترات صالحة مع يوم واحد على الأقل ووقت نهاية بعد البدء.');return}for(let i=0;i<windows.length;i++)for(let j=i+1;j<windows.length;j++){let a=windows[i],b=windows[j];if(a.days.some(d=>b.days.includes(d))&&timeMin(a.start)<timeMin(b.end)&&timeMin(b.start)<timeMin(a.end)){error.textContent=t('Available windows overlap. Please adjust them.','فترات الفراغ متداخلة. عدّلها.');return}}p.config={...p.config,name:$('#profile-name').value.trim(),level:$('#profile-level').value,minutes:Number($('#daily-min').value),types,windows,custom:true,autoFit:$('#auto-fit').checked};for(let k in p.plans)if(k>localDate()&&!p.plans[k].some(x=>x.done))delete p.plans[k];replan(localDate(),true,true);save();closeModal();navigate('planner');toast(t('Your personal timetable is ready.','جدولك الشخصي جاهز.'));break;}
case 'reminder-form':p.config.tone=$('#tone').value;p.config.discreet=$('#discreet').checked;p.config.reminders=$('#reminder-on').checked;p.config.lead=Number($('#reminder-lead').value);p.config.quietStart=$('#quiet-start').value;p.config.quietEnd=$('#quiet-end').value;save();closeModal();render();toast(t('Reminder preferences saved.','تم حفظ تفضيلات التذكير.'));break;
case 'move-form':{let day=form.dataset.day,task=plan(day).find(x=>x.id===form.dataset.id),m=timeMin($('#move-time').value);if(!task||!Number.isFinite(m))return;let valid=(day!==localDate()||m>=nowMin())&&availableWindows(day).some(w=>m>=w.start&&m+task.minutes<=w.end)&&!plan(day).some(x=>x.id!==task.id&&x.time!=null&&m<x.time+x.minutes&&m+task.minutes>x.time);if(!valid){$('#move-error').textContent=t('Choose a free window without overlapping another session.','اختر فترة فراغ لا تتداخل مع جلسة أخرى.');return}task.time=m;task.adjusted=false;task.muted=$('#mute-one').checked;save();closeModal();render();toast(t('Session moved.','تم نقل الجلسة.'));break;}
case 'journal-form':{let content=$('#journal-text').value.trim();if(!content)return;let rows=journalRows(),draft=drafts()[draftId()],old=rows.find(x=>x.id===journalEdit);let entry={id:old?.id||uid(),date:old?.date||localDate(),title:$('#journal-title').value.trim(),text:content,mood:journalMood,prompt:draft?.prompt||old?.prompt||journalPrompt||loc(currentVerse().prompt)};if(old)rows[rows.indexOf(old)]=entry;else{rows.push(entry);completeActivity('journal')}delete drafts()[draftId()];persistJournal();journalEdit=null;journalMood='';journalPrompt=null;render();toast(t('Reflection saved.','تم حفظ التأمل.'));break;}
case 'new-profile-form':{let name=$('#new-profile-name').value.trim();if(!name)return;if(state.profiles.length>=20){toast(t('Profile limit reached.','بلغت الحدّ الأقصى للملفات.'));break}let np=makeProfile(name);np.config.lang=p.config.lang;state.profiles.push(np);switchProfile(np.id);configure();break;}
case 'review-form':p.reviewNotes[form.dataset.id]=$('#review-note').value.trim();save();closeModal();render();toast(t('Editorial note saved.','تم حفظ الملاحظة التحريرية.'));break;
}});
document.addEventListener('keydown',e=>{let m=$('.modal');if(e.key==='Escape'){if(m)closeModal();else if(sidebarOpen)toggleMenu()}if(e.key==='Tab'&&m){let el=[...m.querySelectorAll('button:not(:disabled),a[href],input,select,textarea')].filter(x=>x.offsetParent!==null);if(el.length){if(e.shiftKey&&document.activeElement===el[0]){e.preventDefault();el[el.length-1].focus()}else if(!e.shiftKey&&document.activeElement===el[el.length-1]){e.preventDefault();el[0].focus()}}}});
function installState(next){if(!next?.profiles?.length)return false;state=next;p=state.profiles.find(x=>x.id===state.active)||state.profiles[0];state.active=p.id;normalize();readerSurah=p.lastSurah;saveLocal();return true}
function saveLocal(){try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{}}
function cloudStatus(){let el=$('#sync-status');if(el){el.textContent=syncConflict?t('Sync conflict','تعارض المزامنة'):cloudReady?(cloudDirty||cloudBusy?t('Saving…','جار الحفظ…'):t('Cloud saved','محفوظ سحابياً')):t('Device storage','تخزين الجهاز');el.className='pill '+(syncConflict?'red':cloudReady?'':'gray')}}
async function initCloud(force=false){
 try{
  const res=await fetch('/api/state',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!res.ok)return;const data=await res.json();if(!data.account||!Number.isInteger(data.revision))return;
  storageKey=STORAGE+':'+data.account;cloudRevision=data.revision;cloudReady=true;syncConflict=cloudDirty=false;
  let pending=null,cached;
  try{cached=JSON.parse(localStorage.getItem(storageKey));pending=localStorage.getItem(storageKey+':pending')}catch{}
  if(force){try{localStorage.removeItem(storageKey+':pending')}catch{}}
  if(!force&&pending!==null&&cached?.profiles?.length){
   installState(cached);cloudDirty=true;syncConflict=Number(pending)!==data.revision;
   if(!syncConflict)queueCloud()
  }else if(data.state){installState(data.state)}
  else{
    if(!cached?.profiles?.length){const np=makeProfile('');cached={active:np.id,profiles:[np]}}
    installState(cached);save()
  }
  cloudStatus()
 }catch{}
}
function queueCloud(){if(!cloudReady||syncConflict)return;clearTimeout(cloudTimer);cloudTimer=setTimeout(flushCloud,Math.max(650,retryAt-Date.now()))}
async function flushCloud(){if(!cloudReady||cloudBusy||!cloudDirty||syncConflict)return;cloudBusy=true;cloudDirty=false;cloudStatus();let snapshot=JSON.stringify(state);try{let res=await fetch('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({revision:cloudRevision,state:JSON.parse(snapshot)}),signal:AbortSignal.timeout(8000)});if(res.status===409){syncConflict=true;cloudDirty=true;toast(t('Another device changed this profile. Export local changes or reload the cloud record in Settings.','غيّر جهاز آخر هذا الملف. صدّر تغييراتك المحلية أو أعد تحميل السجل السحابي من الإعدادات.'));return}if(!res.ok)throw Error('save');let data=await res.json();cloudRevision=data.revision;try{if(cloudDirty)localStorage.setItem(storageKey+':pending',String(cloudRevision));else localStorage.removeItem(storageKey+':pending')}catch{}}catch{cloudDirty=true;retryAt=Date.now()+10000}finally{cloudBusy=false;cloudStatus();if(cloudDirty&&!syncConflict&&Date.now()>=retryAt)queueCloud()}}
async function boot(){
 await initCloud();restorePrefs();if(!familyActive())refit();
 const hearVoices=!familyActive()&&location.hash==='#narrators';
 if(hearVoices)page='listen';
 render();
 const focusSamples=()=>requestAnimationFrame(()=>$('#narrators')?.scrollIntoView({block:'start'}));
 if(hearVoices)focusSamples();
 window.addEventListener('hashchange',()=>{
  if(!familyActive()&&location.hash==='#narrators'){navigate('listen');focusSamples()}
 });
 if(!familyActive()&&syncConflict)toast(t('Local changes kept. Review sync options in Settings.','تم الاحتفاظ بتعديلاتك. راجع المزامنة في الإعدادات.'));notifyTick();setInterval(pulse,15000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)pulse();else{if(unlocked)lockJournal(true);if(cloudDirty)flushCloud()}});
 window.addEventListener('online',()=>{if(cloudDirty)flushCloud()});
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
