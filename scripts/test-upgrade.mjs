import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import vm from 'node:vm';
import worker from '../dist/server/index.js';
const file=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const storage=new Map(),dom={};
const box=vm.createContext({
 console,TextEncoder,TextDecoder,btoa,atob,crypto,Date,Intl,URL,setTimeout:()=>1,clearTimeout(){},setInterval(){},clearInterval(){},assert,
 document:{addEventListener(){},querySelector:q=>dom[q]||null,querySelectorAll:()=>[],documentElement:{classList:{toggle(){}}}},
 window:{scrollTo(){},addEventListener(){}},Audio:class{addEventListener(){}},navigator:{},localStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)??null,removeItem:k=>storage.delete(k)}
});
for(const f of ['content','library','routine','app','private','listening','storybook','family','voice-data','narration','kids-recitation','companion'])vm.runInContext(file('ui/'+f+'.js').replace(/\nboot\(\);\s*$/,''),box,{filename:f+'.js'});
const run=code=>vm.runInContext(code,box);
run(`
 assert.equal(lessons.length,12);assert.equal(stories.length,21);
 assert.equal(new Set(verses.map(v=>v.ref)).size,30);assert.equal(arabicSurahs.length,114);
 assert.equal(learningMonth().length,30);assert.equal(new Set(learningMonth().map(x=>x.id)).size,30);
 for(const lang of ['ar','en']){
  p.config.lang=lang;
  for(const l of lessons){assert.equal(l.questions.length,5);for(const q of l.questions){
   assert(q.options[q.correct][lang]&&q.explanation[lang]&&q.question[lang]);
   assert.equal(new Set(q.options.map(loc)).size,3)
  }}
  for(const s of stories)assert(loc(s.title)&&loc(s.prompt)&&loc(s.body));
  const home=dashboard();
  assert.equal(home.split('class="launch launch-').length-1,4);
  for(const action of ['verse-jump','kids-open','quick-time','daily-reflection','replan','path-step']){
   assert(home.includes('data-action="'+action+'"'),action)
  }
  assert(home.includes('data-ref="'+resumeRef()+'"'));
  assert(home.includes(esc(currentVerse().arabic)));
  assert.equal(new Set(lessons.map(l=>lessonEmblem(l.id))).size,12);
  for(const fn of [dashboard,planner,lessonCards,reader,hifz,journal,settings,sources,progress,listen]){
   const html=fn();assert(!html.includes('undefined')&&!html.includes('NaN'),fn.name)
  }
 }
 assert.equal(normalized('٢٥٥'),'255');
 const dayTest='2026-12-18',config={...defaultConfig(),windows:[{start:'08:00',end:'08:20',days:[0,1,2,3,4,5,6]}]};
 const sample={config,plans:{},journal:[{title:'Should never appear'}]};
 const timetables=new Set(),firstLessons=new Set();
 for(const level of ['beginner','returning','regular']){
  config.level=p.config.level=level;const arr=Routine.daily(config,dayTest);
  assert.equal(arr.length,3);assert.equal(arr.reduce((s,a)=>s+a.minutes,0),20);
  assert(arr.every(a=>a.time>=480&&a.time+a.minutes<=500));
  timetables.add(arr.map(a=>a.minutes).join(','));firstLessons.add(nextLesson().id)
 }
 assert.equal(timetables.size,3);assert.equal(firstLessons.size,3);
 for(let goal=5;goal<=90;goal++){
  const c={...config,types:Object.keys(actions),minutes:goal,windows:[{days:[5],start:'08:00',end:'11:00'}],busy:[{date:dayTest,start:'08:45',end:'09:00'}]};
  const arr=Routine.daily(c,dayTest).sort((a,b)=>a.time-b.time);
  assert.equal(arr.reduce((s,x)=>s+x.minutes,0),goal);
  arr.forEach((x,i)=>{assert(x.time>=480&&x.time+x.minutes<=660&&x.minutes>=3);assert(x.time>=540||x.time+x.minutes<=525);if(i)assert(arr[i-1].time+arr[i-1].minutes<=x.time)})
 }
 let ics=()=>Routine.calendar(sample,dayTest,7);
 assert.equal(ics().match(/BEGIN:VEVENT/g).length,21);assert.equal(ics().match(/BEGIN:VALARM/g).length,21);
 config.reminders=false;assert(!ics().includes('VALARM'));
 config.reminders=true;config.quietStart='21:00';config.quietEnd='08:30';assert(!ics().includes('VALARM'));
 config.quietEnd='07:00';config.discreet=true;config.lang='ar';
 assert(ics().split('\\r\\n').every(x=>new TextEncoder().encode(x).length<=75));assert(!ics().includes('Should never appear'));
 assert.equal(Routine.date('2028-02-28',1),'2028-02-29');
 p.config.lang='en';p.config.level='beginner';p.plans[localDate()]=Routine.daily(config,dayTest);
 render=()=>{};renderContent=()=>{};selectedLesson=lessons[0];quizAnswers=selectedLesson.questions.map(q=>q.correct);
 quizAnswers[0]=(quizAnswers[0]+1)%3;lessonScore();assert.equal(p.mastery.seek.score,80);assert(p.mastery.seek.passed);
 const first=plan().find(x=>x.type==='lesson');
 assert.equal(first.lesson,'seek');assert.equal(nextLesson().id,'fatihah');
 assert.equal(activityTitle('lesson',first),'Begin with knowledge');assert(!sessionsHTML(localDate()).includes('Understanding Al-Fatihah'));
 const saved=JSON.stringify(p.mastery);reviewing=true;assert.equal(lessonScreen().match(/review-answer/g).length,5);assert.equal(JSON.stringify(p.mastery),saved);
 const tomorrow=addDays(localDate(),1);p.plans[tomorrow]=Routine.daily(config,tomorrow);const future=plan(tomorrow)[0];
 toggleTask(tomorrow,future.id);assert(!future.done);
 assert(!sessionsHTML(tomorrow,true).includes('toggle-task'));
 const oldTitle=first.lesson;replan();assert.equal(first.lesson,oldTitle);
 markVerse({number:1},'recalled');assert.equal(p.hifz['112:1'].review,tomorrow);
 markVerse({number:1},'recalled');assert.equal(p.hifz['112:1'].level,1);
 markVerse({number:1},'practice');assert.equal(p.hifz['112:1'].level,0);
 p.journal.push({id:'entry-1',title:'note',text:'test draft',date:localDate()});
 const backup=safeBackup(JSON.parse(JSON.stringify(p)));assert.notEqual(backup.id,p.id);assert.equal(backup.journal[0].text,p.journal[0].text);
 assert.throws(()=>safeBackup({config:{}}));
`);
console.log('PASS: both languages, 30 days, 60 questions, completion history, 86 time budgets, 3 levels, quiet hours, reminder consent, backup validation and spaced review');
await run(`(async()=>{
 const salt=bytes64(crypto.getRandomValues(new Uint8Array(16)));
 const key=await keyFor('temporary-local-test',salt),txt=JSON.stringify({rows:p.journal,drafts:{}});
 const protectedRecord=await seal(key,salt,txt),second=await seal(key,salt,txt);
 assert.notEqual(protectedRecord.iv,second.iv);assert(!protectedRecord.data.includes('test draft'));
 const decrypt=async k=>new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(protectedRecord.iv)},k,un64(protectedRecord.data)));
 assert.equal(await decrypt(key),txt);await assert.rejects(decrypt(await keyFor('wrong-passphrase',salt)));
 p.vault=protectedRecord;unlocked={key,owner:p,rows:p.journal,drafts:{}};p.journal=[];await persistJournal();lockJournal();
 assert.equal(journalRows().length,0);assert(!JSON.stringify(state).includes('test draft'));
})()`);
console.log('PASS: journal encryption, passphrase verification, locking and serialization');
const db=new DatabaseSync(':memory:');
for(const f of ['0000_user_state','0001_calendar_links'])db.exec(file('drizzle/'+f+'.sql'));
const DB={prepare(sql){return {bind(...args){const stmt=db.prepare(sql);return{first:async()=>stmt.get(...args),run:async()=>({meta:stmt.run(...args)})}}}}};
const origin='https://example.test',request=(path,id,body,method='POST')=>worker.fetch(new Request(origin+path,{method:body?method:'GET',headers:{origin,'Content-Type':'application/json',...(id?{'oai-authenticated-user-id':id}:{})},body:body?JSON.stringify(body):undefined}),{DB});
const s=run('JSON.parse(JSON.stringify(state))'),profile=s.active,options={profile,op:'create',zone:'Asia/Beirut'};
const put=revision=>request('/api/state','tester',{revision,state:s},'PUT');
assert.equal((await put(0)).status,200);
const link=id=>request('/api/calendar',id,options);
assert.equal((await link(null)).status,401);assert.equal((await link('other')).status,409);
const {path}=await(await link('tester')).json();assert.match(path,/\.ics$/);
const get=()=>request(path);
const before=await(await get()).text();
assert.match(before,/BEGIN:VALARM/);assert.doesNotMatch(before,/entry-1|test draft|salt|vault/);
s.profiles[0].config.reminders=false;assert.equal((await put(1)).status,200);
assert.doesNotMatch(await(await get()).text(),/BEGIN:VALARM/);
assert.equal((await request('/api/calendar','tester',{op:'revoke',profile})).status,200);
assert.equal((await get()).status,404);
console.log('PASS: SQLite migrations, calendar permissions, opt-out propagation, feed revocation and privacy');


run(`
 const busyDay={...config,busy:[{date:dayTest,start:'07:00',end:'22:00'}]};
 assert(Routine.daily(busyDay,dayTest).every(x=>x.time===null));
 assert(!Routine.calendar({config:busyDay},dayTest,1).includes('VEVENT'));
 const anchor={...config,anchors:[{date:dayTest,start:650,end:680}]};
 assert.equal(Routine.daily(anchor,dayTest)[0].time,650);
 assert(Routine.daily(anchor,Routine.date(dayTest,1)).every(x=>x.time<650));
 const muted=Routine.daily(config,dayTest);muted[1].muted=true;
 assert.equal(Routine.calendar({config,plans:{[dayTest]:muted}},dayTest,1).match(/BEGIN:VALARM/g).length,2);
 p=makeProfile('Sample');state={active:p.id,profiles:[p]};normalize();
 p.config.quietStart=p.config.quietEnd='00:00';p.config.lead=0;
 p.plans[localDate()]=[{id:'alert',time:nowMin(),minutes:10,type:'journal',done:false}];
 notifyTick();notifyTick();assert.equal(p.notifications.length,1);assert(nudgeCard().includes('begin-nudge'));assert(nudgeCard().includes('In 10 min'));
 p.plans[localDate()][0].done=true;assert.equal(nudgeCard(),'');assert(weeklyRecord().includes('planned'));
 p.plans[localDate()][0].actual=4;assert.equal(timeOn(localDate()),4);assert(weeklyRecord().includes('timed'));
 p.plans[localDate()][0].done=false;p.plans[localDate()][0].muted=true;p.notified={};notifyTick();assert.equal(p.notifications.length,1);
 p.config.reminders=false;p.plans[localDate()][0].muted=false;notifyTick();assert.equal(p.notifications.length,1);
`);
console.log('PASS: fully booked day, dated prayer time, muted sessions, duplicate suppression, reminder actions and timed history');
