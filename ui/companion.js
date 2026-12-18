'use strict';
const nowMin=()=>{const d=new Date();return 60*d.getHours()+d.getMinutes()};
const logged=d=>(p.plans[d]||[]).filter(x=>x.done).reduce((n,x)=>n+(x.actual??x.minutes),0);
const timeOn=d=>logged(d)+p.activity.filter(a=>a.date===d).reduce((s,x)=>s+(x.actual||0),0);
let lastDay=localDate(),timed=null,reviewing=false,readingQuery='',awaitVerse=null,feedKey='',feedOwner='',sessionTimer;
const field=(id,label,body)=>`<div class="field"><label for="${id}">${label}</label>${body}</div>`;
function select(id,choices,val){
 return `<select id="${id}">`+choices.map(([v,label])=>`<option value="${esc(v)}" ${v===val?'selected':''}>${esc(label)}</option>`).join('')+'</select>'
}
const attr=(k,v)=>'data-'+k+'="'+esc(v)+'"';
function configMore(){
 return `<label class="switch"><input id="auto-fit" type="checkbox" ${p.config.autoFit?'checked':''}>${t('Move missed sessions into my next free time','انقل الجلسات الفائتة إلى وقت فراغي التالي')}</label>
 <p class="small">${t('Beginners spend more time on lessons. Returning learners focus on reading. Regular learners give more time to revision. Your focus areas always come first.','للمبتدئ وقت أطول للدروس، وللعائد وقت أكبر للقراءة، وللمواظب وقت إضافي للمراجعة. الأولوية لاختياراتك دائماً.')}</p>`;
}
function refit(){
 if(!p.config.autoFit)return false;
 const day=localDate(),list=plan(day),now=nowMin(),move=list.filter(x=>!x.done&&x.time!=null&&x.time+x.minutes<=now&&
   !(timed?.type===x.type&&timed.date===day)&&!p.notified[x.id+'@'+x.time]?.snoozeUntil);
 if(!move.length)return false;
 const stay=list.filter(x=>!move.includes(x));assignTimes(move,day,now,stay);
 for(const x of move)x.adjusted=true;
 save();return true
}
function pulse(){
 if(familyActive())return;
 const changed=lastDay!==localDate();
 if(changed){lastDay=localDate();plannerDay=lastDay;clearTimer()}
 const moved=refit();
 if((changed||moved)&&['today','planner','progress'].includes(page)&&!$('.modal'))render();
 if(moved)toast(t('I moved unfinished sessions into free time where possible.','أعدت توزيع الجلسات المتبقية حسب الوقت المتاح.'));
 updateClock();notifyTick();if(cloudDirty)flushCloud()
}
function busyPanel(){
 const day=plannerDay,items=p.config.busy.filter(b=>b.date===day);
 return `<section class="card"><h3>${t('A change of plans?','تغيّر في الخطة؟')}</h3>
 <p class="subtle">${t('Block time on this date. Your other sessions will adjust around it.','حدّد فترة انشغال لهذا اليوم وسنعيد ترتيب الجلسات حولها.')}</p>
 ${items.map(x=>`<div class="split"><b dir="ltr">${esc(x.start)} – ${esc(x.end)}</b>${btn(t('Remove','احذف'),'free-up','btn sm secondary',attr('id',x.id))}</div>`).join('')}
 <form id="busy-form" class="slot-form">${field('busy-from',t('From','من'),'<input type="time" id="busy-from" required>')}${field('busy-to',t('Until','إلى'),'<input type="time" id="busy-to" required>')}
 <button type="submit" class="btn secondary">${t('Block time','احجز الوقت')}</button></form></section>`;
}
function changeBusy(items){
 p.config.busy=items;replan(plannerDay,plannerDay===localDate(),true);renderContent();toast(t('Timetable updated.','تم تعديل الجدول.'))
}
function reminderMore(){
 return field('tone',t('Reminder style','أسلوب التذكير'),select('tone',[['warm',t('Encouraging','مشجّع')],['brief',t('Short and simple','مختصر')],['reflect',t('Reflective','تأملي')]],p.config.tone))+
 `<label class="switch"><input type="checkbox" id="discreet" ${p.config.discreet?'checked':''}>${t('Hide activity names in device and calendar alerts','أخفِ أسماء الأنشطة في تنبيهات الجهاز والتقويم')}</label>`;
}
function encouragement(a,tone=p.config.tone){
 const what=loc(actions[a.type].label),min=a.minutes;
 if(tone==='brief')return t(what+' • '+min+' min. Start or choose another time.',what+' • '+min+' د. ابدأ أو اختر وقتاً آخر.');
 if(tone==='reflect')return t('What would you like to take away from these '+min+' minutes? '+what+' is ready.','ماذا تودّ أن تتعلّم في هذه الدقائق؟ حان وقت '+what+'.');
 const messages={
  quran:t('Even one ayah is a good beginning. Pick up where you left off.','آية واحدة بداية طيبة. تابع من حيث توقفت.'),
  lesson:t('One idea to carry into your day. Your next lesson is ready.','فكرة واحدة لتطبّقها اليوم. درسك التالي جاهز.'),
  hifz:t('Try one verse from memory. Take your time and listen again.','جرّب أن تسترجع آية واحدة. خذ وقتك ثم استمع إليها.'),
  listen:t('A short story is waiting. Take a quiet moment to listen.','قصة قصيرة بانتظارك. خذ لحظة هادئة للاستماع.'),
  journal:t('What stayed with you today? A single sentence is enough.','ما الذي بقي في ذهنك اليوم؟ جملة واحدة تكفي.')
 };
 return messages[a.type]+' '+t('Have '+min+' minutes?', 'هل لديك '+min+' دقائق؟')
}
async function sendDeviceAlert(n){
 const options={body:p.config.discreet?t('Your learning time is here.','حان وقت التعلّم.'):n.body,tag:n.task||n.id,icon:'icon.svg'};
 try{const reg=await navigator.serviceWorker?.getRegistration();if(reg?.active&&reg.showNotification)return await reg.showNotification(n.title,options);
 new Notification(n.title,options)}catch{toast(t('Your browser did not display this alert. Try calendar alerts.','تعذّر عرض تنبيه الجهاز. جرّب التقويم.'))}
}
function calendarCenter(enabled=null){
 const key=feedOwner===p.id?feedKey:'',live=cloudReady&&!syncConflict;
 const url=key?new URL(key,location.origin).href:'';
 openModal(t('Calendar & alerts','التقويم والتنبيهات'),`<p>${t('Use your calendar for reminders when Nūr Daily is closed. Choose one method to avoid duplicates.','استخدم تقويمك للتذكير أثناء إغلاق التطبيق. اختر طريقة واحدة لتفادي التكرار.')}</p>
 <div class="notice">${p.config.reminders?t('Alerts follow your lead time and quiet hours. Check your calendar’s own default alerts.','تراعي التنبيهات وقت التذكير وساعات الهدوء. راجع إعدادات تنبيهات تقويمك.'):t('Reminders are off. Exports contain events without alarms.','التذكيرات متوقفة. سيحتوي التقويم على المواعيد فقط.')}</div>
 <h3 class="space-top">${t('One-time import','استيراد لمرة واحدة')}</h3>
 <p class="small">${t('Open the downloaded file with your calendar. Later changes require a new import. Remove the previous events first.','افتح الملف في تقويمك. بعد أي تعديل احذف المواعيد القديمة ثم استورد الملف الجديد.')}</p>
 <div class="filters">${btn(t('7 days','٧ أيام'),'export-calendar','btn secondary')}${btn(t('30 days','٣٠ يوماً'),'calendar-month','btn secondary')}</div>
 <h3 class="space-top">${t('Subscribe to 6 weeks of upcoming sessions','اشترك في جدول الأسابيع الستة القادمة')}</h3>
 <p class="small">${t('Your calendar controls refresh times and alarm support. Anyone with the link sees session times and labels. No journal or scores appear. Keep it private.','يتحكم تطبيق التقويم بوقت التحديث والتنبيهات. يرى حامل الرابط المواعيد وأسماء الأنشطة فقط دون تأملاتك أو نتائجك. احتفظ بسرّية الرابط.')}</p>
 ${!live?(syncConflict?btn(t('Resolve sync conflict','حل تعارض المزامنة'),'go','btn',attr('page','settings')):authLink()):key?`<input class="input" id="feed-link" readonly aria-label="Calendar URL" dir="ltr" value="${esc(url)}"><div class="filters space-top"><a class="btn" href="${esc(url.replace(/^https?:/,'webcal:'))}">${t('Subscribe','اشترك')}</a>${btn(t('Copy link','انسخ الرابط'),'feed-copy','btn secondary')}</div>`:btn(enabled?t('Replace existing private link','استبدل الرابط الخاص الحالي'):t('Create private link','أنشئ رابطاً خاصاً'),'feed-create','btn',enabled?'data-replace="yes"':'')}
 ${live&&(key||enabled)?btn(t('Revoke link','ألغِ الرابط'),'feed-revoke','btn ghost'):''}
 <p id="feed-info" class="small" role="status"></p><div class="modal-actions">${btn(t('Reminder settings','إعدادات التذكير'),'reminder-settings','btn secondary')}${btn(t('Done','تم'),'close-modal')}</div>`);
 if(live&&enabled===null&&!key)feedRequest('status')
}
async function feedRequest(op){
 const owner=p.id,info=$('#feed-info');
 if(!info)return;
 try{
   if(op==='create'){
    if(cloudDirty&&!cloudBusy)await flushCloud();
    if(cloudDirty||cloudBusy||syncConflict)throw Error();
   }
   const r=await fetch('/api/calendar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({profile:owner,zone:p.config.zone,op})});
   if(!r.ok)throw Error();const data=await r.json();
   if(owner!==p.id||!info.isConnected)return;
   if(op!=='status'){feedOwner=owner;feedKey=data.path||''}
   calendarCenter(data.enabled);
   if(op==='revoke')toast(t('Link revoked. Remove the subscription from your calendar.','تم إلغاء الرابط. احذف الاشتراك من تقويمك.'))
 }catch{info.textContent=t('Check your connection and cloud save status, then try again.','تحقق من الاتصال وحالة المزامنة ثم أعد المحاولة.')}
}

function course(){
 const order={returning:[2,3,4,0,1,5,10,11,7,9,6,8],regular:[10,9,8,6,7,11,4,3,5,2,1,0]};
 return (order[p.config.level]||lessons.map((v,i)=>i)).map(i=>lessons[i]);
}
function learningMonth(){
 const route=course(),result=[];
 for(let i=0;i<6;i++)result.push(route[2*i],stories[3+3*i],route[2*i+1],stories[4+3*i],stories[5+3*i]);
 return result
}
function finished(v){return v.pages?p.mastery[v.id]?.passed:p.applied[v.id]}
function pathBlock(){
 const sequence=learningMonth(),next=sequence.find(x=>!finished(x)),n=sequence.filter(finished).length;
 const tagline={beginner:t('Start with the foundations','ابدأ بالأساسيات'),returning:t('Return through reflection','العودة بالتأمل'),regular:t('Practise and review','تطبيق ومراجعة')};
 return `<section class="card journey"><div class="split"><h3>${tagline[p.config.level]}</h3>${pill(n+' / 30')}</div><p class="subtle">${t('A 30-day path with 12 lessons and 18 real-life exercises. Work at your own pace.','مسار من ٣٠ يوماً يجمع ١٢ درساً و١٨ تطبيقاً من الحياة. تقدّم حسب وقتك.')}</p>
 <div class="path-dots">${sequence.map((x,i)=>btn(finished(x)?'✓':String(i+1),'path-step','step '+(finished(x)?'past':x===next?'here':''),attr('ix',i),'aria-label="'+t('Day ','اليوم ')+(i+1)+' '+esc(loc(x.title))+'" title="'+esc(loc(x.title))+'"')).join('')}</div>
 <div class="split"><strong>${next?esc(loc(next.title)):t('Your path is complete. Revisit any day.','أتممت المسار. راجع أي يوم.')}</strong>${next?btn(t('Continue','تابع'),'path-step','btn sm',attr('ix',sequence.indexOf(next))):''}</div></section>`
}
const stage=old=>old?.date===localDate()&&old.level?old.level:Math.min((old?.level||0)+1,5);
const nextReview=old=>addDays(localDate(),[0,1,3,7,14,30][stage(old)]);
function dueList(){
 const due=x=>x.review||addDays(x.date||localDate(),1);
 return [...Object.entries(p.hifz).map(([id,x])=>({id,at:due(x),label:titleSurah(+id.split(':')[0])+' '+id,kind:'recall'})),
 ...lessons.filter(l=>p.mastery[l.id]?.attempts).map(l=>({id:l.id,at:due(p.mastery[l.id]),label:loc(l.title),kind:'open-lesson'}))]
 .sort((a,b)=>a.at.localeCompare(b.at));
}
function duePanel(onlyHifz=false){
 const entries=dueList().filter(x=>!onlyHifz||x.kind==='recall'),due=entries.filter(x=>x.at<=localDate());
 return `<section class="card review-queue">${sectionTitle(t('Ready to review','حان وقت المراجعة'),pill(String(due.length)))}
 <p class="subtle">${t('Successful recall schedules another review after 1, 3, 7, 14 and 30 days. A difficult verse returns tomorrow.','بعد التذكّر الناجح تتكرر المراجعة بعد ١ ثم ٣ ثم ٧ ثم ١٤ ثم ٣٠ يوماً. تعود الآية الصعبة غداً.')}</p>
 ${entries.length?entries.slice(0,8).map(x=>`<div class="list-item"><div class="detail"><strong>${esc(x.label)}</strong><p class="desc">${x.at<=localDate()?t('Due now','الآن'):dateLabel(x.at)}</p></div>${btn(t('Review','راجع'),x.kind,'btn sm secondary',attr('id',x.id))}</div>`).join(''):`<p class="small">${t('Review a verse or finish a quiz to begin.','راجع آية أو أكمل اختباراً للبدء.')}</p>`}</section>`
}
function dailyLaunch(){
 const due=dueList().filter(x=>x.at<=localDate()),ref=resumeRef();
 const tile=(art,title,detail,action,data='')=>btn(
  `<span class="launch-image image-${art}" aria-hidden="true"></span><span class="launch-text"><b>${title}</b><small>${detail}</small></span>`,
  action,'launch launch-'+art,data);
 return `<nav class="launch-grid" aria-label="${t('Quick access','وصول سريع')}">
  ${tile('book',t('Read Quran','قراءة القرآن'),`${esc(titleSurah(resumeSurah()))} <bdi dir="ltr">${esc(ref)}</bdi>`,'verse-jump',attr('ref',ref))}
  ${tile('audio',t('Listen','استمع'),t('Quran & stories','القرآن والقصص'),'go',attr('page','listen'))}
  ${tile('time',t('5 minutes','٥ دقائق'),t('Quick session','جلسة قصيرة'),'quick-time')}
  ${tile('kids',t('Nūr Kids','نور للأطفال'),t('Stories & recitation','قصص وتلاوة'),'kids-open')}
  ${due.length?btn(navArt('hifz')+t('Ready for review','جاهز للمراجعة')+' ('+due.length+')','go','btn secondary due-review',attr('page','progress')):''}
 </nav>`
}

function lessonSupport(l,index){
 const story=stories.find(s=>s.ref===l.ref||s.ref.split('-')[0]===l.ref.split('-')[0]);
 const ref=l.ref.split('-')[0];
 if(index===0)return `<aside class="study-prompt"><strong>${t('Read the passage','اقرأ المقطع')}</strong><p>${t('Read the cited verses in context. Identify one word you would like to ask a teacher about.','اقرأ الآيات في سياقها وحدد كلمة تود أن تسأل المعلّم عنها.')}</p>${btn(t('Open in reader','افتح في القارئ')+' '+l.ref,'lesson-verse','btn sm secondary',attr('ref',ref))}</aside>`;
 if(index===1&&story)return `<aside class="study-prompt"><strong>${t('Everyday example','مثال من الحياة')}</strong><p>${esc(loc(story.body))}</p></aside>`;
 return `<aside class="study-prompt"><strong>${t('Pause and think','توقّف وتأمّل')}</strong><p>${esc(loc(index===2?l.reflection:l.questions[3].question))}</p></aside>`;
}
function answerReview(l){
 return `<div class="lesson-layout">${heading(t('Your answers','إجاباتك'),esc(loc(l.title)),btn(t('Back to results','عُد إلى النتيجة'),'back-results','btn secondary'))}
 ${l.questions.map((q,i)=>`<section class="card review-answer"><h3>${i+1}. ${esc(loc(q.question))}</h3><p>${t('Your answer','إجابتك')} <b>${esc(loc(q.options[quizAnswers[i]]))}</b> ${quizAnswers[i]===q.correct?'✓':''}</p>${quizAnswers[i]!==q.correct?'<p>'+t('Correct answer','الإجابة الصحيحة')+' <strong>'+esc(loc(q.options[q.correct]))+'</strong></p>':''}<div class="notice">${esc(loc(q.explanation))}</div></section>`).join('')}
 ${btn(t('Back to results','عُد إلى النتيجة'),'back-results')}</div>`;
}
function markVerse(row,status){
 const ref=hifzSurah+':'+row.number,old=p.hifz[ref],ok=status==='recalled';
 p.hifz[ref]={date:localDate(),status,level:ok?stage(old):0,review:ok?nextReview(old):addDays(localDate(),1)};
 save();toast(t('Next review on ','المراجعة التالية ')+dateLabel(p.hifz[ref].review));renderContent();
}
function storyPractice(s){
 return `<aside class="study-prompt"><strong>${esc(loc(s.prompt))}</strong>
 <div class="filters space-top">${btn(t('Write a reflection','اكتب تأملاً'),'story-journal','btn secondary sm')+btn(p.applied[s.id]?t('Completed ✓','مكتمل ✓'):t('Finish exercise','أتمّ التطبيق'),'finish-story','btn sm','',p.applied[s.id]?'disabled':'')}</div></aside>`;
}
function clearTimer(){
 timed=null;clearInterval(sessionTimer);$('#timer-strip')?.remove();
}
function paintTimer(){
 if(!timed)return;
 let el=$('#timer-strip');
 if(!el){$('#main')?.insertAdjacentHTML('afterbegin','<div id="timer-strip" class="split"><b></b><div>'+btn(t('Finish','إنهاء'),'timer-finish','btn sm')+btn(t('Cancel','إلغاء'),'timer-cancel','btn sm ghost')+'</div></div>');el=$('#timer-strip')}
 if(!el)return;
 const left=Math.max(0,300-Math.floor((Date.now()-timed.start)/1000));
 el.querySelector('b').textContent=loc(actions[timed.type].label)+' • '+(left?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):t('Five minutes complete','انتهت خمس دقائق'));
 if(!left)clearInterval(sessionTimer);
}
function startQuick(type){
 clearTimer();timed={type,start:Date.now(),date:localDate(),profile:p.id};
 openActivity(type);paintTimer();sessionTimer=setInterval(paintTimer,1000);
}
function weeklySummary(){
 const days=Array.from({length:7},(_,i)=>addDays(localDate(),-i)),amount=days.reduce((s,k)=>s+timeOn(k),0);
 const act=days.filter(d=>timeOn(d)>0||p.activity.some(x=>x.date===d)||p.plans[d]?.some(x=>x.done)).length;
 return `<p class="space-top">${t('You studied on ','تعلّمت في ')}<b>${act} / 7</b> ${t('days and logged ','أيام وسجلت ')}<b>${amount}</b> ${t('minutes.','دقيقة.')}</p><p class="small">${t('A checkmark logs the scheduled duration. The five-minute timer logs elapsed minutes rounded to the nearest minute. Other unscheduled activity counts toward active days.','تسجّل علامة الإتمام الوقت المحدّد للجلسة. يسجّل المؤقت الوقت الفعلي لأقرب دقيقة. تُحتسب الأنشطة الحرة ضمن أيام التعلّم.')}</p>`
}

let returnLesson=false;
const titleSurah=n=>t(surahNames[n-1],arabicSurahs[n-1])||'';
const reciters=()=>[['ar.alafasy',t('Mishary Alafasy','مشاري العفاسي')],['ar.husary',t('Mahmoud Khalil Al-Husary','محمود خليل الحصري')],['ar.abdulbasitmurattal',t('Abdul Basit (Murattal)','عبد الباسط عبد الصمد (مرتّل)')]];
const editions=[['en.pickthall','Pickthall'],['en.asad','Muhammad Asad'],['en.sahih','Sahih International']];
const voiceId=()=>reciters().find(x=>x[0]===p.config.voice)?.[0]||'ar.alafasy';
const editionId=()=>editions.find(x=>x[0]===p.config.translation)?.[0]||'en.pickthall';
const reciterName=()=>reciters().find(x=>x[0]===voiceId())[1];
const translationName=()=>editions.find(x=>x[0]===editionId())[1];
function readingPrefs(){
 return field('reciter',t('Reciter','القارئ'),select('reciter',reciters(),voiceId()))+
 field('translation',t('English translation','الترجمة الإنجليزية'),select('translation',editions,editionId()))+
 btn(t('Saved passages on this device','السور المحفوظة على هذا الجهاز'),'saved-library','btn secondary sm')
}
function normalized(s){return String(s).toLowerCase().normalize('NFD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0300-\u036f]/g,'').replace(/[ٱأإآ]/g,'ا').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))}
function verseResults(){
 const n=readerSurah,rows=getRows(n),q=normalized(readingQuery).trim();
 if(quranFilter==='bookmarks')return p.bookmarks.length?p.bookmarks.slice().reverse().map(ref=>`<div class="verse-row split">${btn(esc(titleSurah(+ref.split(':')[0]))+' '+esc(ref),'verse-jump','btn secondary',attr('ref',ref))}${btn(t('Remove','حذف'),'bookmark-verse','btn ghost',attr('ref',ref))}</div>`).join(''):'<div class="card empty">'+t('Use the star beside any verse to save it here.','استخدم النجمة قرب الآية لحفظها هنا.')+'</div>';
 const warning=quranErrors[n]?`<div class="warning">${t('Online edition unavailable. Showing local text where available.','تعذّر تحميل النسخة المطلوبة. يظهر النص المحلي إن توفر.')} ${btn(t('Retry','أعد المحاولة'),'reload-quran','btn sm secondary')} <a href="${sourceLink(n)}" target="_blank" rel="noopener">Quran.com</a></div>`:'';
 if(!rows.length)return warning||'<p role="status" class="card">'+t('Loading verses…','جارٍ تحميل الآيات…')+'</p>';
 const shown=q?rows.filter(x=>/^\d+$/.test(q)?x.number===+q:normalized(x.arabic+' '+x.meaning).includes(q)):rows;
 if(!shown.length)return '<p class="card">'+t('No matches in this surah.','لا نتائج في هذه السورة.')+'</p>';
 return warning+shown.map(x=>{
  const ref=n+':'+x.number,star=p.bookmarks.includes(ref),saved=p.readAt[n]===x.number;
  return `<article id="ayah-${x.number}" class="verse-row ${audioVerse?.ref===ref||saved?'active':''}">
   <div class="verse-tools"><b class="pill" dir="ltr">${ref}</b><div class="tool-buttons">
   ${btn('▶','play-verse','bookmark',attr('surah',n)+' '+attr('number',x.number),'aria-label="'+t('Recite ','استمع إلى ')+ref+'"')}
   ${btn(star?'★':'☆','bookmark-verse','bookmark '+(star?'active':''),attr('ref',ref),'aria-pressed="'+star+'" aria-label="'+t('Bookmark ','إشارة مرجعية ')+ref+'"')}</div></div>
   <p class="arabic" lang="ar" dir="rtl" style="font-size:${quranFont}px">${esc(x.arabic)}</p>
   ${quranShowMeanings?'<p class="verse-meaning" lang="en" dir="ltr">'+esc(x.meaning)+'</p>':''}
   <div class="split"><a class="small-link" target="_blank" rel="noopener" href="${sourceLink(ref)}">${t('Source & Tafsir','المصدر والتفسير')}</a>
   ${btn(t('Play from here','استمع من هنا'),'stream','btn secondary sm',attr('surah',n)+' '+attr('verse',x.number))}
   ${btn(saved?t('Place saved ✓','تم حفظ الموضع ✓'):t('Save my place','احفظ موضعي'),'save-place','btn ghost sm',attr('num',x.number))}
   ${btn(t('Practise','تدرّب'),'recall','btn ghost sm',attr('id',ref))}</div></article>`
 }).join('')
}
function jump(ref){
 const [n,num]=ref.split(':').map(Number);
 if(n<1||n>114||!num)return;
 readerSurah=p.lastSurah=n;awaitVerse=num;readingQuery='';quranFilter='all';save();navigate('quran')
}
function afterPaint(){
 if(timed)paintTimer();
 if(page==='quran'&&awaitVerse){
  const target=$('#ayah-'+awaitVerse);
  if(target){requestAnimationFrame(()=>target.scrollIntoView({block:'center'}));if(quranCache[readerSurah]||quranErrors[readerSurah])awaitVerse=null}
 }
 if(page==='journal'&&$('#journal-search'))filterEntries();
}
function openStory(id){
 chosenStory=stories.find(x=>x.id===id);navigate('listen');
 requestAnimationFrame(()=>$('#story-text')?.scrollIntoView({block:'start'}));
}
function resetLibrary(){quranErrors={};quranCache={};quranLoading={};audioVerse=null;readingQuery='';quranFilter='all';awaitVerse=null}
function restorePrefs(){
 narration.stop();
 resetLibrary();returnLesson=false;readerSurah=p.lastSurah;quranFont=p.config.font||30;quranShowMeanings=p.config.meaning!==false;
 journalPrompt=null;journalMood='';journalEdit=null;chosenStory=null;learningFilter='all';learningSearch='';explore=false;hifzIndex=0;hifzSurah=112;hifzRevealed=false;
 feedOwner=feedKey='';document.documentElement.classList.toggle('large-text',!!p.config.large)
}
async function savedLibrary(){
 const keys=await window.caches?.keys().catch(()=>[])||[];
 const records=new Set(Object.keys(offlineQuran).map(Number));
 for(const k of keys.filter(k=>k==='nur-passages-3')){
   const c=await caches.open(k);
   for(const r of await c.keys()){const m=r.url.match(/\/surah\/(\d+)\/editions\/quran-uthmani,([^/]+)$/);
   if(m&&m[2]===editionId()+','+voiceId())records.add(+m[1])}
 }
 openModal(t('Offline reading','القراءة دون إنترنت'),`<p>${t('These surahs are bundled or saved for this edition on this device. Recitation requires internet. Your browser might clear stored passages.','هذه السور مضمّنة أو محفوظة لهذه النسخة على الجهاز. تحتاج التلاوة إلى اتصال. قد يمسح المتصفّح البيانات المحفوظة.')}</p><div class="filters">${[...records].sort((a,b)=>a-b).map(n=>btn(titleSurah(n),'verse-jump','filter',attr('ref',n+':1'))).join('')}</div>`);
}

document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b)return;const d=b.dataset;
 switch(d.action){
 case 'smart-start':{
  const task=nextScheduled()||plan().find(x=>!x.done);
  if(task)openActivity(task.type);else goNextDay();break
 }
 case 'quick-time':openModal(t('Five quiet minutes','خمس دقائق هادئة'),
  '<p>'+t('Choose one activity. Finish when ready to log the time you spent.','اختر نشاطاً. اضغط على إنهاء لتسجيل الوقت الفعلي.')+'</p><div class="flex-col">'+
  ['quran','hifz','listen','journal'].map(k=>btn(loc(actions[k].label),'quick-start','btn secondary full',attr('type',k))).join('')+'</div>');break;
 case 'quick-start':startQuick(d.type);break;
 case 'timer-finish':if(timed){completeActivity(timed.type);navigate('today');toast(t('Study time recorded.','تم تسجيل وقت التعلّم.'))}break;
 case 'timer-cancel':clearTimer();break;
 case 'free-up':changeBusy(p.config.busy.filter(x=>x.id!==d.id));break;
 case 'calendar-center':calendarCenter();break;
 case 'calendar-month':exportCalendar(30);break;
 case 'feed-create':if(!b.dataset.replace||confirm(t('Stop the previous calendar link and replace it?','هل تريد إلغاء الرابط السابق واستبداله؟'))){b.disabled=true;await feedRequest('create');b.disabled=false}break;
 case 'feed-revoke':if(confirm(t('Stop future updates for this calendar link?','إيقاف تحديث هذا الرابط؟')))await feedRequest('revoke');break;
 case 'feed-copy':{const input=$('#feed-link');input.select();try{await navigator.clipboard.writeText(input.value);toast(t('Link copied.','نُسخ الرابط.'))}catch{toast(t('Copy the selected address.','انسخ العنوان المحدد.'))}break}
 case 'path-step':goStep(learningMonth()[+d.ix]);break;
 case 'finish-story':if(chosenStory&&!p.applied[chosenStory.id]){p.applied[chosenStory.id]=localDate();completeActivity('listen');navigate('learn');toast(t('Exercise complete.','تمّ التطبيق.'))}break;
 case 'story-journal':journalPrompt=loc(chosenStory.prompt);navigate('journal');break;
 case 'back-results':reviewing=false;renderContent();window.scrollTo(0,0);break;
 case 'lesson-verse':returnLesson=true;jump(d.ref);break;
 case 'return-lesson':returnLesson=false;page='lesson';audioVerse=null;render();window.scrollTo(0,0);break;
 case 'verse-jump':jump(d.ref);break;
 case 'save-place':p.resume=readerSurah;p.readAt[readerSurah]=+d.num;p.lastSurah=readerSurah;save();renderContent();toast(t('You’ll resume here next time.','ستتابع من هنا في المرة القادمة.'));break;
 case 'night':p.config.night=!p.config.night;save();renderContent();break;
 case 'large-text':p.config.large=!p.config.large;document.documentElement.classList.toggle('large-text',p.config.large);save();renderContent();break;
 case 'saved-library':await savedLibrary();break;
 case 'recall':{const [s,v]=d.id.split(':').map(Number);hifzSurah=s;hifzIndex=v-1;hifzRevealed=false;navigate('hifz');break}
 case 'journal-lock':if(p.vault)lockJournal(true);else openModal(t('Journal privacy','خصوصية الدفتر'),journalGate());break;
 case 'guest-list':guestCopies();break;
 case 'copy-guest':{const x=JSON.parse(localStorage.getItem(STORAGE))?.profiles?.[+d.ix];if(x)restoreBackup(JSON.stringify(x));break}
 case 'review-packet':{
  const record=(v)=>({...v,source:sourceLink(v.ref),reviewStatus:'Pending qualified review',reviewer:'',findings:'',reviewDate:''});
  downloadFile('nur-daily-editorial-review.json',JSON.stringify({lessons:lessons.map(l=>({...record(l),myNote:p.reviewNotes[l.id]||''})),exercises:stories.map(record),daily:verses.map(record),kids:kidStories.map(([n,v,title,question,correct,alternative,explanation,followUp,opening,ending,hint,illustration],index)=>record({earlyReader:earlyStories[index],ref:n+":"+v,title,simpleMeaning:companionMeanings[n+":"+v],opening,ending,question,correct,alternative,explanation,followUp,hint,illustration}))},null,2),'application/json');break}
 }
});
function goStep(x){if(!x)return;if(x.pages)openLesson(x.id);else openStory(x.id)}
function goNextDay(){const x=learningMonth().find(v=>!finished(v));if(x)goStep(x);else navigate('progress')}
document.addEventListener('submit',e=>{
 const f=e.target;
 if(f.id==='unlock-form'){e.preventDefault();openVault(f)}
 if(f.id==='busy-form'){
  e.preventDefault();const start=$('#busy-from').value,end=$('#busy-to').value;
  if(start>=end||plannerDay<localDate())return toast(t('Choose a valid time range.','اختر فترة زمنية صحيحة.'));
  changeBusy([...p.config.busy,{id:uid(),date:plannerDay,start,end}]);
 }
});
document.addEventListener('input',e=>{
 switch(e.target.id){
  case 'verse-search':readingQuery=e.target.value;$('#verse-results').innerHTML=verseResults();break;
  case 'journal-title':case 'journal-text':saveDraft();break;
  case 'journal-search':filterEntries();lockLater();break;
 }
});
document.addEventListener('change',async e=>{
 const el=e.target;
 if(el.id==='reciter'||el.id==='translation'){
  p.config[el.id==='reciter'?'voice':'translation']=el.value;save();resetLibrary();renderContent()
 }
 if(el.id==='restore-file'&&el.files[0]){
  const file=el.files[0];el.value='';
  if(file.size>2800000)return toast(t('File too large.','الملف كبير جداً.'));
  try{restoreBackup(await file.text())}catch{toast(t('Unable to read file.','تعذّر فتح الملف.'))}
 }
});


function resumeSurah(){return Number.isInteger(p.resume)&&p.resume>=1&&p.resume<=114?p.resume:p.lastSurah}
function resumeRef(){const n=resumeSurah();return n+':'+(p.readAt[n]||1)}
function prayerPanel(){
 const item=p.config.anchors.find(x=>x.date===plannerDay);
 const prayers=[t('Fajr','الفجر'),t('Dhuhr','الظهر'),t('Asr','العصر'),t('Maghrib','المغرب'),t('Isha','العشاء')];
 return `<section class="card prayer-card">
 <details ${item?'open':''}><summary>${t('Study after a prayer','تعلّم بعد الصلاة')}</summary>
 <p class="subtle">${t('Use the local prayer time you follow on this date. Choose when you will be free. Busy periods take priority.','أدخل موعد الصلاة المعتمد لديك لهذا اليوم وحدد متى تتفرغ. الأولوية لفترات الانشغال.')}</p>
 ${item?`<div class="split"><strong>${prayers[item.prayer]} <bdi>${minTime(item.start)} – ${minTime(item.end)}</bdi></strong>${btn(t('Remove','حذف'),'detach-prayer','btn ghost sm')}</div>`:''}
 <form id="prayer-form"><div class="field-grid">
 ${field('prayer-name',t('Prayer','الصلاة'),select('prayer-name',prayers.map((v,i)=>[i,v]),item?.prayer||0))}
 ${field('prayer-time',t('Prayer time','موعد الصلاة'),'<input type="time" id="prayer-time" required value="'+(item?esc(item.time):'')+'">')}
 ${field('prayer-lag',t('Minutes after prayer time','دقائق بعد الموعد'),select('prayer-lag',[10,15,20,30,45,60].map(v=>[v,String(v)]),item?.lag||30))}
 ${field('prayer-length',t('Minutes available','الدقائق المتاحة'),select('prayer-length',[5,10,15,20,30,45,60].map(v=>[v,String(v)]),item?item.end-item.start:20))}
 </div><button class="btn secondary" type="submit">${t('Prioritize this time','أعطِ هذا الوقت الأولوية')}</button></form></details></section>`
}
function setPrayer(item){
 p.config.anchors=p.config.anchors.filter(x=>x.date!==plannerDay);if(item)p.config.anchors.push(item);
 changeBusy(p.config.busy)
}
document.addEventListener('click',e=>{if(e.target.closest('[data-action="detach-prayer"]'))setPrayer(null)});
document.addEventListener('submit',e=>{
 if(e.target.id!=='prayer-form')return;
 e.preventDefault();
 const time=$('#prayer-time').value,lag=+$('#prayer-lag').value,prayer=+$('#prayer-name').value;
 const start=timeMin(time)+lag,end=start+Number($('#prayer-length').value);
 if(end>1439||plannerDay<localDate()||(plannerDay===localDate()&&start<nowMin()))return toast(t('Choose a future window within the selected day.','اختر وقتاً قادماً ضمن اليوم المحدد.'));
 const available=Routine.windows({...p.config,windows:[],anchors:[{date:plannerDay,start,end}]},plannerDay);
 if(!available.some(x=>x.end-x.start>=Math.min(...allocTasks(plannerDay).map(y=>y.minutes))))return toast(t('No session fits here. Increase the time or check busy periods.','لا تتسع الفترة لجلسة. زد مدّتها أو راجع أوقات الانشغال.'));
 setPrayer({prayer,date:plannerDay,time,lag,start,end})
});
document.addEventListener('change',e=>{
 if(e.target.id==='pick-ayah'){hifzIndex=Number(e.target.value)-1;hifzRevealed=false;audioVerse=null;renderContent()}
});


function nudgeCard(){
 if(!p.config.reminders||Routine.quiet(p.config,nowMin()))return '';
 const day=localDate(),n=p.notifications.find(r=>r.day===day&&!r.read&&r.task&&plan().some(x=>x.id===r.task&&!x.done&&!x.muted&&x.time===r.slot));
 if(!n)return '';
 const a=plan().find(x=>x.id===n.task);
 return `<aside class="nudge-card"><div class="split"><strong>${loc(actions[a.type].label)} • ${minTime(a.time)}</strong>
 ${btn('×','dismiss-nudge','icon-btn',attr('id',n.id),'aria-label="'+t('Dismiss','إغلاق')+'"')}</div>
 <p>${esc(encouragement(a))}</p>
 <div class="filters">${btn(t('Start now','ابدأ الآن'),'begin-nudge','btn sm',attr('id',n.id))}
 ${btn(t('In 10 min','بعد ١٠ دقائق'),'snooze','btn secondary sm',attr('id',n.id))}
 ${btn(t('Choose time','اختر وقتاً'),'move-task','btn ghost sm',attr('day',day)+' '+attr('id',n.task))}</div></aside>`
}
document.addEventListener('click',e=>{
 const d=e.target.closest('[data-action]')?.dataset;
 if(!d||!['dismiss-nudge','begin-nudge'].includes(d.action))return;
 const n=p.notifications.find(r=>r.id===d.id);if(!n)return;
 n.read=true;save();const task=plan().find(x=>x.id===n.task);
 if(d.action==='begin-nudge'&&task)openActivity(task.type);else render()
});
document.addEventListener('change',e=>{
 if(e.target.id==='tone'&&$('#tone-example'))$('#tone-example').textContent=encouragement(nextScheduled()||plan().find(x=>!x.done)||{type:'quran',minutes:5},e.target.value)
});
function weeklyRecord(){
 const first=addDays(localDate(),-6);
 const all=Object.entries(p.plans).filter(([k])=>k>=first&&k<=localDate()).flatMap(([k,rows])=>rows.filter(x=>x.done).map(x=>({...x,date:k})));
 const extra=p.activity.filter(x=>x.date>=first&&x.date<=localDate()),list=[...all,...extra].sort((a,b)=>b.date.localeCompare(a.date));
 if(!list.length)return '';
 return `<details class="log-list"><summary>${t('Study history','سجل التعلّم')} (${list.length})</summary>${list.map(s=>{
  const label=s.lesson?loc(lessons.find(x=>x.id===s.lesson)?.title):loc(actions[s.type]?.label);
  const minutes=s.actual??s.minutes;
  return `<div class="list-item"><div class="detail"><strong>${esc(label)} ${esc(s.ref||'')}</strong><p class="desc">${dateLabel(s.date,{weekday:'short',day:'numeric',month:'short'})}</p></div>
  <span class="small">${minutes!=null?minutes+' '+t('min','د')+' • '+(s.actual!=null?t('timed','بالمؤقت'):t('planned','مخطط')):t('Extra practice','تدريب إضافي')}</span></div>`
 }).join('')}</details>`
}

function navArt(name){
 const path={
  today:'M3 10l9-7 9 7v10h-6v-6H9v6H3z',
  planner:'M3 6h18v15H3zM3 10h18M8 3v5m8-5v5M7 14h2m3 0h2m3 0h.01M7 17h2m3 0h2',
  learn:'M2 8l10-5 10 5-10 5zM6 10v7q6 5 12 0v-7M22 9v7',
  lesson:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',
  quran:'M12 7Q8 4 2 5v14q6-1 10 2 4-3 10-2V5q-6-1-10 2v14M6 9l3 1m6 0l3-1',
  listen:'M3 16v-4a9 9 0 0118 0v4M3 14h4v7H5q-2 0-2-2zM21 14h-4v7h2q2 0 2-2z',
  hifz:'M3 12a9 9 0 1 1 2.5 6M3 6v6h6M9 13l2 2 5-6',
  journal:'M11 5H4v16h16v-7M9 16l4-1 9-9-4-4-9 9zM15 5l4 4',
  progress:'M4 20h16M6 16v-5m6 5V4m6 12V8',
  sources:'M12 2l8 4v6q0 6-8 10-8-4-8-10V6zM8 12l3 3 5-6',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
  more:'M3 6h18M3 12h18M3 18h18',
  person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4.5 20a7.5 6 0 0 1 15 0',
  profiles:'M8 9l4-4 4 4m-8 6 4 4 4-4',
  bell:'M18 9a6 6 0 0 0-12 0c0 5-2 6-2 8h16c0-2-2-3-2-8M10 20q2 2 4 0M12 2v1',
  globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3Q4 12 12 21Q20 12 12 3',
  close:'M6 6l12 12M6 18 18 6',
  edit:'M4 16L16 4q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4M13 20h8',
  play:'M6 4l13 8-13 8z',
  external:'M14 4h6v6M20 4 10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  refresh:'M20 5v5h-5M4 19v-5h5M20 10a8 8 0 0 0-15-2m-1 6a8 8 0 0 0 15 2'
 };
 return `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path[name]||path.learn}"/></svg>`;
}

boot();
