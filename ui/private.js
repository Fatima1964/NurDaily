'use strict';
const bytes64=buf=>{let out='',arr=new Uint8Array(buf);for(let i=0;i<arr.length;i+=4096)out+=String.fromCharCode(...arr.subarray(i,i+4096));return btoa(out)};
const un64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
let unlocked=null,editVersion=0,lockTimer,writePending=Promise.resolve();
const journalRows=()=>p.vault?(unlocked?.owner===p?unlocked.rows:[]):p.journal;
const drafts=()=>p.vault?unlocked.drafts:(p.drafts||={});
const draftId=()=>journalEdit||'new';
async function keyFor(secret,salt){
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:un64(salt),iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function seal(key,salt,txt){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(txt));
 return {version:1,salt,iv:bytes64(iv),data:bytes64(data)}
}
function lockJournal(refresh=false){
 clearTimeout(lockTimer);unlocked=null;journalEdit=null;journalPrompt=null;journalMood='';
 if(refresh&&page==='journal'){closeModal();renderContent()}
}
function lockLater(){
 clearTimeout(lockTimer);if(unlocked)lockTimer=setTimeout(()=>lockJournal(true),300000)
}
function persistJournal(){
 if(!p.vault){save();return Promise.resolve()}
 const target=p,context=unlocked,revision=++editVersion;
 if(context?.owner!==target)return;
 const text=JSON.stringify({rows:context.rows,drafts:context.drafts});lockLater();
 writePending=seal(context.key,target.vault.salt,text).then(v=>{
  if(context.revision!==revision)return;
  target.vault=v;if(state.profiles.includes(target))save()
 }).catch(()=>toast(t('Unable to save the encrypted journal. Please try again.','تعذّر حفظ الدفتر المشفّر. أعد المحاولة.')));
 context.revision=revision;return writePending
}
function journalGate(){
 const existing=!!p.vault;
 return `<form id="unlock-form" class="card lock-form"><h2>${existing?t('Open your journal','افتح دفترك'):t('Protect your journal','احمِ دفترك')}</h2>
 <p>${t('Use a private passphrase. It protects entries and drafts in this profile. It does not protect previously exported copies. Keep your passphrase safe. There is no reset.','استخدم عبارة سرية خاصة لحماية التأملات والمسودات في هذا الملف. لا تشمل الحماية النسخ المصدّرة سابقاً. احتفظ بالعبارة فلا تتوفر إمكانية استعادتها.')}</p>
 ${field('journal-key',existing?t('Passphrase','العبارة السرية'):t('New passphrase, at least 12 characters','عبارة سرية جديدة من ١٢ حرفاً على الأقل'),'<input id="journal-key" type="password" autocomplete="off" minlength="12" required>')}
 ${existing?'':field('journal-confirm',t('Repeat passphrase','أعد إدخال العبارة'),'<input id="journal-confirm" type="password" autocomplete="off" required>')}
 <p role="alert" id="lock-error"></p><button type="submit" class="btn">${existing?t('Open journal','افتح الدفتر'):t('Enable journal lock','فعّل القفل')}</button></form>`
}
async function openVault(form){
 const secret=$('#journal-key').value,err=$('#lock-error'),profile=p;
 if(!profile.vault&&secret!==$('#journal-confirm').value){err.textContent=t('Passphrases differ.','العبارتان مختلفتان.');return}
 form.querySelector('button').disabled=true;
 try{
  const salt=profile.vault?.salt||bytes64(crypto.getRandomValues(new Uint8Array(16))),key=await keyFor(secret,salt);
  const record=profile.vault?JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(profile.vault.iv)},key,un64(profile.vault.data)))):{rows:profile.journal,drafts:profile.drafts||{}};
  if(!Array.isArray(record.rows)||!record.rows.every(x=>/^[\w-]+$/.test(x.id))||!record.drafts)throw Error();
  const vault=profile.vault||await seal(key,salt,JSON.stringify(record));
  if(p!==profile||!form.isConnected)return;
  profile.vault=vault;profile.journal=[];delete profile.drafts;
  unlocked={...record,key,owner:profile};lockLater();closeModal();save();renderContent()
 }catch{err.textContent=t('Unable to open the journal. Check your passphrase and try again.','تعذّر فتح الدفتر. تأكد من العبارة السرية.');form.querySelector('button').disabled=false}
}
function journalControls(){
 return '<div class="split journal-privacy"><span class="small">'+(p.vault?t('Locks when you leave or after five inactive minutes.','يُقفل عند المغادرة أو بعد خمس دقائق من الخمول.'):t('Anyone using this profile sees unprotected entries.','يرى مستخدمو هذا الملف التدوينات غير المحمية.'))+'</span>'+btn(p.vault?t('Lock now','أقفل الآن'):t('Protect journal','احمِ الدفتر'),'journal-lock','btn sm secondary')+'</div>'
}
function saveDraft(){
 if(!$('#journal-text')||(p.vault&&!unlocked))return;
 const title=$('#journal-title').value,text=$('#journal-text').value;
 if(title||text||journalMood)drafts()[draftId()]={title,text,mood:journalMood,prompt:journalPrompt||loc(currentVerse().prompt)};
 else delete drafts()[draftId()];
 const note=$('#draft-state');
 if(note)note.textContent=t('Saving…','جارٍ الحفظ…');
 persistJournal()?.then(()=>{if(note)note.textContent=t('Draft kept in this profile.','تم حفظ المسودّة في هذا الملف.')})
}
function filterEntries(){
 const q=normalized($('#journal-search').value);
 let count=0;for(const el of document.querySelectorAll('.entry')){el.hidden=!normalized(el.textContent).includes(q);if(!el.hidden)count++}
 $('#search-empty').hidden=!!count||!q;
}
function authLink(){return cloudReady?'<a class="btn secondary" target="_top" href="/signout-with-chatgpt?return_to=%2F">'+t('Sign out','تسجيل الخروج')+'</a>':'<a class="btn" target="_top" href="/signin-with-chatgpt?return_to=%2F">'+t('Sign in with ChatGPT','سجّل الدخول بحساب ChatGPT')+'</a>'}
function privacyBlock(){
 return `<section class="card"><h3>${t('Account and device','الحساب والجهاز')}</h3><p class="subtle">${t('The site is public. Guest profiles stay in this browser. Signed-in records sync to your account. Profiles sharing one account or browser are easy to switch between. Lock your journal for privacy.','الموقع متاح للجميع. تبقى ملفات الضيف في هذا المتصفح، وتتزامن ملفات الحساب عند تسجيل الدخول. يسهل التنقل بين الملفات المشتركة. اقفل دفترك لحماية خصوصيتك.')}</p>
 <div class="flex-col space-top">${authLink()}${cloudReady?btn(t('Copy a guest profile','انسخ ملف ضيف'),'guest-list','btn secondary'):''}
 <label class="btn secondary import-btn">${t('Restore backup as a new profile','استعادة نسخة في ملف جديد')}<input id="restore-file" type="file" accept=".json,application/json"></label></div></section>`
}
function guestCopies(){
 let guest;try{guest=JSON.parse(localStorage.getItem(STORAGE))}catch{}
 const list=guest?.profiles||[];
 openModal(t('Local guest records','ملفات الضيوف المحلية'),'<p>'+t('Copy only your own profile into this account. The original stays in this browser.','انسخ ملفك فقط إلى هذا الحساب. يبقى الأصل في هذا المتصفح.')+'</p>'+list.map((x,i)=>btn(esc(x.config.name||t('My learning space','مساحتي التعليمية')),'copy-guest','btn secondary full',attr('ix',i))).join('')+(!list.length?t('No guest data saved.','لا توجد بيانات ضيف.'):''))
}
function safeBackup(o){
 if(!o||!o.config||!Array.isArray(o.journal)||!Array.isArray(o.bookmarks)||typeof o.plans!=='object')throw Error();
 const c=o.config,re=/^[\w-]{1,100}$/,ref=/^(?:[1-9]\d?|10\d|11[0-4]):[1-9]\d{0,2}$/,date=/^\d{4}-\d\d-\d\d$/,clock=/^([01]\d|2[0-3]):[0-5]\d$/;
 if(!['beginner','returning','regular'].includes(c.level)||!['en','ar'].includes(c.lang)||!Number.isInteger(c.minutes)||c.minutes<5||c.minutes>90||!clock.test(c.quietStart)||!clock.test(c.quietEnd)||![0,5,10,15,30].includes(c.lead)||!c.types.length||!c.types.every(k=>Object.hasOwn(actions,k)))throw Error();
 if(!(c.anchors||[]).every(v=>date.test(v.date)&&Number.isInteger(v.start)&&Number.isInteger(v.end)&&v.start>=0&&v.end<=1439&&v.end>v.start&&Number.isInteger(v.prayer)&&v.prayer>=0&&v.prayer<5))throw Error();
 if(!c.windows.length||!c.windows.every(w=>clock.test(w.start)&&clock.test(w.end)&&w.start<w.end&&re.test(w.id)&&w.days.every(x=>Number.isInteger(x)&&x>=0&&x<=6)))throw Error();
 if(!(c.busy||[]).every(v=>clock.test(v.start)&&clock.test(v.end)&&v.start<v.end&&date.test(v.date)&&re.test(v.id)))throw Error();
 if(!o.journal.every(x=>typeof x.text==='string'&&re.test(x.id)&&date.test(x.date))||!o.bookmarks.every(x=>ref.test(x)))throw Error();
 for(const [k,rows] of Object.entries(o.plans))if(!date.test(k)||!rows.every(v=>re.test(v.id)&&Object.hasOwn(actions,v.type)&&Number.isInteger(v.minutes)&&v.minutes>=1&&v.minutes<=90&&(v.time===null||Number.isInteger(v.time)&&v.time>=0&&v.time+v.minutes<=1439)&&(v.actual==null||Number.isFinite(v.actual))&&(!v.ref||ref.test(v.ref))))throw Error();
 for(const [key,obj] of Object.entries(o.hifz||{}))if(!ref.test(key)||!date.test(obj.date)||(obj.review&&!date.test(obj.review)))throw Error();
 for(const [key,obj] of Object.entries(o.mastery||{}))if(!lessons.some(l=>l.id===key)||!Number.isInteger(obj.score)||!Number.isInteger(obj.attempts)||!date.test(obj.date)||(obj.review&&!date.test(obj.review)))throw Error();
 if(!Number.isInteger(o.lastSurah)||o.lastSurah<1||o.lastSurah>114||!Object.values(o.readAt||{}).every(x=>Number.isInteger(x)&&x>0&&x<=286))throw Error();
 if(!(o.activity||[]).every(x=>date.test(x.date)&&(!x.actual||Number.isInteger(x.actual))))throw Error();
 if(o.vault&&(!o.vault.salt||!o.vault.iv||typeof o.vault.data!=='string'))throw Error();
 c.desktop=false;c.name=String(c.name||t('My learning space','مساحتي التعليمية')).slice(0,32)+t(' (copy)',' (نسخة)');
 c.font=Number(c.font)||30;c.speed=Number(c.speed)||.9;
 return {...makeProfile(''),...o,id:uid(),config:c,notifications:[],notified:{}}
}
function restoreBackup(raw){
 try{
  if(state.profiles.length>=20||raw.length+JSON.stringify(state).length>970000)throw Error();
  const vetted=safeBackup(JSON.parse(raw,(k,v)=>['__proto__','constructor','prototype'].includes(k)?undefined:v));
  state.profiles.push(vetted);switchProfile(vetted.id);toast(t('Restored as a separate profile.','تمت الاستعادة في ملف مستقل.'))
 }catch{toast(t('Backup is invalid or too large. No existing records were replaced.','النسخة غير صالحة أو كبيرة جداً. لم تُستبدل سجلاتك.'))}
}

// Keep legacy symbol values readable without recoding a person's earlier entries.
const feelings=[
 ['happy','Happy','سعيد'],['calm','Calm','هادئ'],['grateful','Grateful','ممتن'],
 ['hopeful','Hopeful','متفائل'],['thoughtful','Thoughtful','متأمّل'],['tired','Tired','متعب'],
 ['worried','Worried','قلق'],['sad','Sad','حزين'],['upset','Upset','منزعج']
];
const feelingCode=v=>({'☀':'hopeful','♡':'grateful','☁':'thoughtful','🌱':'growing','☾':'calm'})[v]||v||'';
function feelingName(v){
 const key=feelingCode(v),f=feelings.find(i=>i[0]===key);
 return f?t(f[1],f[2]):key==='growing'?t('Growing','في طور النمو'):'';
}
function feelingChoices(draft,entry){
 journalMood=feelingCode(draft?.mood??entry?.mood??'');
 const list=journalMood==='growing'?[...feelings,['growing','Growing','في طور النمو']]:feelings;
 return `<fieldset class="feelings"><legend>${t('How do you feel?','كيف تشعر؟')} <small>${t('(optional)','(اختياري)')}</small></legend>
 <div class="mood-row">${list.map(([key,en,ar])=>btn(t(en,ar),'mood','mood',attr('value',key),'aria-label="'+t(en,ar)+'" aria-pressed="'+(key===journalMood)+'"')).join('')}</div>
 <div class="feeling-footer"><small id="feeling-status" role="status">${feelingStatus()}</small>
 <button type="button" class="clear-feeling" data-action="mood" data-value="" ${journalMood?'':'hidden'}>${t('Clear','إلغاء الاختيار')}</button></div></fieldset>`;
}
function feelingStatus(){return journalMood?t('I feel ','أشعر أنني ')+feelingName(journalMood).toLocaleLowerCase()+'.':t('Choose one or skip this step.','اختر شعوراً واحداً أو تخطَّ هذه الخطوة.')}
function chooseFeeling(value){
 journalMood=journalMood===value?'':value;
 document.querySelectorAll('.mood').forEach(el=>el.setAttribute('aria-pressed',el.dataset.value===journalMood));
 $('#feeling-status').textContent=feelingStatus();$('.clear-feeling').hidden=!journalMood;saveDraft();
}
