import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const channels=[],listen={},local=new Map(),session=new Map();
const storage=map=>({setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k)});
const target={setAttribute(){},removeAttribute(){},classList:{toggle(){},remove(){},add(){}},querySelector(){return {}},style:{setProperty(){}},focus(){},offsetHeight:130};
const dom=Object.fromEntries(['#app','#narration-dock','#voice-seek','#voice-clock','#voice-rate','#voice-toggle','#stream-dock','#stream-clock','#stream-total','#stream-order','#stream-message','#stream-seek','.pause-btn','#main','#kid-feedback','#feeling-status','.clear-feeling','#grown-answer','#grown-response','#modal-root'].map(k=>[k,{...target}]));
class Media {
 constructor(){channels.push(this);this.callbacks={};this.paused=true;this.duration=45;this.currentTime=0}
 addEventListener(name,fn){this.callbacks[name]=fn}
 async play(){this.paused=false;this.callbacks.playing?.();this.onplaying?.()}
 pause(){this.paused=true;this.callbacks.pause?.();this.onpause?.()}
 removeAttribute(k){delete this[k]}
 getAttribute(k){return this[k]}
 load(){}
}
// Simulate a previous session in the same tab when visiting the main URL.
session.set('nur-family-session', JSON.stringify({level:'explore',lang:'ar'}));
const location={hash:'',pathname:'/',search:''};
const winEvents={};
const history={
 state:null,length:1,
 pushState(state,_,url){this.length++;this.state=state;location.hash=url},
 replaceState(state,_,url){this.state=state;location.hash=url.startsWith('#')?url:''},
 back(){this.length--;this.state=null;location.hash='';winEvents.popstate()}
};
const env=vm.createContext({console,Date,Intl,assert,crypto,URL,setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},
 document:{addEventListener(k,fn){(listen[k]??=[]).push(fn)},querySelector:q=>dom[q]||null,querySelectorAll:()=>[],documentElement:target,body:target},
 window:{history,location,scrollTo(){},addEventListener(type,fn){winEvents[type]=fn}},Audio:Media,navigator:{},sessionStorage:storage(session),localStorage:storage(local)
});
const run=code=>vm.runInContext(code,env);
for(const f of ['content','library','routine','app','private','listening','storybook','family','voice-data','narration','kids-recitation','companion']){
 const code=readFileSync(new URL('../ui/'+f+'.js',import.meta.url),'utf8').replace(/\nboot\(\);\s*$/,'');
 vm.runInContext(code,env,{filename:f+'.js'});
}
function handle(action,data={}){
 for(const fn of listen.click)fn({target:{closest(sel){return sel==='[data-action]'?{dataset:{action,...data}}:null}}})
}
assert.equal(run('familyActive()'),false);
assert.equal(session.has('nur-family-session'),false);
const [audio,,voice]=channels;
const finishVoice=()=>{voice.ended=true;voice.callbacks.ended();voice.ended=false};
const checkVoice=id=>assert.equal(voice.src,'voice/'+id+'.mp3?v=6');
run(`
 p.config.lang='en';p.config.voice='ar.alafasy';
 assert.deepEqual(['☀','♡','☁','🌱','☾'].map(feelingName),['Hopeful','Grateful','Thoughtful','Growing','Calm']);
 assert.equal(feelings.length,9);
 assert(feelingChoices(null,{mood:'🌱'}).includes('Growing'));
 assert(feelingChoices({mood:''},{mood:'♡'}).includes('Choose one'));
 chooseFeeling('sad');assert.equal(journalMood,'sad');chooseFeeling('sad');assert.equal(journalMood,'');
 for(const lang of ['en','ar']){
   kidLang=lang;
   for(const mode of ['together','explore']){
     kidMode=mode;assert(!gardenPage().includes('undefined'));
     for(let i=0;i<kidStories.length;i++){
      kidIndex=i;kidStep=0;
      const screen=kidActivity();
      assert(!screen.includes('undefined')&&!screen.includes('href=')&&!screen.includes('journal')&&!screen.includes('<input'));
      assert(screen.includes('kid-ayah')&&screen.includes('story-picture'));
      const data=storyForAge(i,mode);assert.equal(data.length,12);
      assert(screen.includes(esc(kidWord(companionMeanings[data[0]+':'+data[1]]))));
      for(const x of data.slice(2))assert(x[0]&&x[1]);
      assert(screen.includes(esc(offlineQuran[data[0]][data[1]-1][0])));
      kidStep=1;const story=kidActivity();assert(story.includes(esc(kidWord(data[8])))&&story.includes(esc(kidWord(data[9]))));
      kidStep=2;kidChoice='no';const retry=kidActivity();assert(retry.includes(esc(kidWord(data[10]))));
      kidChoice='yes';const done=kidActivity();assert(done.includes(esc(kidWord(data[6]))));
      assert.equal(done.includes(esc(kidWord(data[7]))),mode==='explore');
      kidChoice='';kidStep=0;
      const [n,v]=kidStories[i];assert(offlineQuran[n][v-1][0]);
     }
   }
 }
 kidMode='';kidIndex=-1;listening.start(112,3);
`);
assert(audio.src.endsWith('ar.alafasy/6224.mp3'));audio.callbacks.ended();
assert(audio.src.endsWith('ar.alafasy/6225.mp3'));audio.callbacks.ended();
assert(audio.src.endsWith('ar.alafasy/113.mp3'));audio.callbacks.ended();
assert(audio.src.endsWith('ar.alafasy/114.mp3'));audio.callbacks.ended();
assert.equal(dom['#stream-message'].textContent,'Recitation complete');
run('listening.start(1)');
for(const fn of listen.change)fn({target:{id:'stream-order',value:'repeat'}});
audio.callbacks.ended();assert(audio.src.endsWith('ar.alafasy/1.mp3'));
handle('stream-pause');assert.equal(audio.paused,true);handle('stream-pause');assert.equal(audio.paused,false);
audio.currentTime=11;handle('stream-stop');assert(run('listening.panel(1)').includes('0:11'));
handle('stream-resume');audio.callbacks.loadedmetadata();assert.equal(audio.currentTime,11);
run('listening.close();page="today"');
const adult=JSON.stringify(run('p')),saved=JSON.stringify([...local]);
handle('kids-enter',{level:'explore'});
assert.equal(location.hash,'#kids');
assert(dom['#app'].innerHTML.includes('Back to Nūr Daily'));
handle('kids-story',{index:'0'});
handle('kids-read');checkVoice('en-meaning-1-5');
handle('kids-verse');assert(!run('narration.active()'));assert(voice.paused);assert(audio.src.endsWith('ar.alafasy/5.mp3'));audio.callbacks.ended();
assert.equal(dom['#stream-message'].textContent,'Recitation complete');assert(audio.src.endsWith('ar.alafasy/5.mp3'));
handle('stream-pause');assert(audio.src.endsWith('ar.alafasy/5.mp3'));
for(const fn of listen.change)fn({target:{id:'stream-order',value:'repeat'}});
audio.callbacks.ended();assert(audio.src.endsWith('ar.alafasy/5.mp3'));handle('stream-stop');
handle('kids-step',{step:'1'});assert(dom['#app'].innerHTML.includes('Her knees'));
handle('kids-read');checkVoice('en-story-0');assert(!voice.paused);
for(const fn of listen.change)fn({target:{id:'voice-rate',value:'0.75'}});
assert.equal(voice.playbackRate,.75);
handle('voice-toggle');assert(voice.paused);handle('voice-toggle');assert(!voice.paused);
handle('kids-step',{step:'2'});assert(!run('narration.active()'));run('kidSwap=true');
handle('kids-pick',{choice:'no'});
handle('kids-read');
for(const id of ['en-more-0-0','en-more-0-2','en-more-0-1','en-hint-0']){checkVoice(id);finishVoice()}
assert(!run('narration.active()'));assert.equal(run('kidStars().length'),0);
handle('kids-pick',{choice:'yes'});handle('kids-pick',{choice:'yes'});assert.equal(run('kidStars().length'),1);
handle('kids-lang');assert.equal(run('familyLanguage()'),'ar');
assert(dom['#app'].innerHTML.includes('العودة إلى نور اليومي'));
assert.equal(history.state.nurKids.lang,'ar');
handle('kids-read');checkVoice('ar-why-0');finishVoice();checkVoice('ar-talk-0');
handle('stream',{surah:'112'});audio.callbacks.ended();assert(audio.src.endsWith('ar.alafasy/112.mp3'));
assert(!dom['#stream-dock'].innerHTML.includes('value="continue"'));
assert.equal(dom['#stream-message'].textContent,'انتهت التلاوة');handle('stream-stop');
assert.equal(JSON.stringify(run('p')),adult);assert.equal(JSON.stringify([...local]),saved);
run('render=()=>{};pulse=()=>{}');
handle('kids-read');assert(!voice.paused);
handle('kids-exit');
assert(!run('familyActive()'));assert.equal(run('page'),'today');assert(!run('narration.active()'));
assert(voice.paused);assert.equal(run('familyLanguage()'),'en');assert.equal(location.hash,'');
assert.equal(JSON.parse(session.get('nur-story-garden-explore')).length,1);
assert(!dom['#modal-root'].innerHTML);assert.equal(JSON.stringify(run('p')),adult);
handle('kids-enter',{level:'explore'});
assert.equal(run('kidStars().length'),1);
handle('kids-clear');
const clearGarden=()=>listen.submit.forEach(fn=>fn({target:{id:'kid-clear-form'},preventDefault(){}}));
dom['#grown-answer'].value='0';clearGarden();assert.equal(run('kidStars().length'),1);
dom['#grown-answer'].value=String(run('gateAnswer'));clearGarden();
assert(run('familyActive()'));assert.equal(session.size,0);
handle('kids-exit');assert.equal(run('page'),'today');assert.equal(location.hash,'');
handle('kids-enter',{level:'together'});handle('kids-story',{index:'0'});
handle('kids-verse');assert(!audio.paused);
const kidsEntry=history.state;
history.back();assert(audio.paused);assert(!run('familyActive()'));assert.equal(run('page'),'today');
history.pushState(kidsEntry,'','#kids');winEvents.popstate();
assert(run('familyActive()'));assert.equal(run('kidMode'),'together');assert.equal(run('kidIndex'),-1);
handle('kids-exit');
location.hash='#narrators';
handle('kids-enter',{level:'together'});handle('kids-story',{index:'2'});handle('kids-step',{step:'1'});
assert(dom['#app'].innerHTML.includes('Back to Nūr Daily'));
handle('kids-exit');assert(!run('familyActive()'));assert.equal(location.hash,'');assert.equal(run('page'),'today');
assert.equal(JSON.stringify(run('p')),adult);assert.equal(JSON.stringify([...local]),saved);
console.log('PASS: direct bilingual Home, browser navigation, previous sessions, clear garden guard, audio cleanup and isolated progress');
// The same mapping drives every verse selector and the CDN. Verify all
// chapter boundaries independently against the exact licensed text.
const source=readFileSync(new URL('../ui/assets/tanzil-uthmani.xml',import.meta.url),'utf8');
const toAudio=run('kidPractice.url');
let chapterCount=0,ayahCount=0;
for(const chapter of source.matchAll(/<sura index="(\d+)"[^>]*>([\s\S]+?)<\/sura>/g)){
 const n=+chapter[1];assert.equal(n,++chapterCount);let last=0;
 for(const verse of chapter[2].matchAll(/<aya index="(\d+)" text="([^"]+)"/g)){
  const i=+verse[1];assert.equal(i,++last);
  assert.equal(toAudio(n,i),'https://cdn.islamic.network/quran/audio/128/ar.alafasy/'+(++ayahCount)+'.mp3')
 }
 assert.equal(toAudio(n,last+1),'');assert.equal(toAudio(n,0),'')
}
assert.equal(chapterCount,114);assert.equal(ayahCount,6236);
assert.equal(toAudio(115,1),'');assert.equal(toAudio(2,1.5),'');
for(const id of ['passage-state','passage-turn','passage-stop','passage-previous','passage-next','passage-play-text','practice-hint','practice-verse','practice-settings']){
 dom['#'+id]={...target,dataset:{}}
}
const changePractice=(field,value)=>listen.change.forEach(fn=>fn({target:{id:'practice-'+field,value,checked:value===true}}));
const action=(name,data)=>handle('passage-'+name,data);
const currentPlayer=()=>channels.find(el=>el.onended&&!el.paused);
const played=n=>{const player=currentPlayer();assert(player?.src.endsWith('/ar.alafasy/'+n+'.mp3'),player?.src);return player};
function ended(n){
 const player=played(n);player.ended=player.paused=true;player.onended();player.ended=false
}
const practicePage=()=>run('kidPractice.page()');
const practiceStatus=()=>dom['#passage-state'].textContent;
handle('kids-open');assert(dom['#modal-root'].innerHTML.includes('Choose your own surah'));
handle('kids-enter',{level:'recite'});assert.equal(location.hash,'#recite');
assert(run('kidPractice.active()'));assert(practicePage().includes('Al-Fatihah'));
changePractice('surah',2);changePractice('from',255);
assert(practicePage().includes('2:255'));
action('play');const old=played(262),late=old.onended;
action('play');assert(old.paused);action('play');played(262);
changePractice('surah',112);assert(old.paused);late();assert(!currentPlayer());
action('kind',{kind:'range'});changePractice('from',2);changePractice('to',3);
changePractice('repeats',2);action('play');ended(6223);ended(6223);
assert(!currentPlayer());assert.match(practiceStatus(),/Your turn/);
action('turn');ended(6224);ended(6224);assert(!currentPlayer());
assert.equal(dom['#passage-turn'].textContent,'I’m done');action('turn');
assert.match(practiceStatus(),/end of your passage/);
changePractice('repeats',1);changePractice('wait',false);action('play');
ended(6223);ended(6224);assert(!currentPlayer());assert.match(practiceStatus(),/end of your passage/);
assert.equal(channels.filter(c=>c.src?.endsWith('/6225.mp3')&&!c.paused).length,0);
action('kind',{kind:'all'});changePractice('surah',114);action('play');
for(let i=6231;i<=6236;i++)ended(i);
assert(!currentPlayer());assert.match(practiceStatus(),/end of your passage/);
action('turn');assert(!currentPlayer());action('turn');assert(practicePage().includes('114:2'));assert(!currentPlayer());
action('previous');action('play');const broken=played(6231);broken.error={code:2};broken.onerror();
assert(played(6231).src.includes('/64/'));broken.onerror();assert.match(practiceStatus(),/Check your connection/);
action('play');played(6231);handle('kids-lang');assert(practicePage().includes('الناس'));played(6231);
handle('kids-exit');assert(!currentPlayer());assert.equal(location.hash,'');assert(!run('kidPractice.active()'));
for(const level of ['together','explore']){
 handle('kids-enter',{level});handle('kids-story',{index:'0'});handle('kids-verse');assert(!audio.paused);
 handle('kids-practice');assert(audio.paused);assert(practicePage().includes('1:5'));
 changePractice('surah',2);action('play');played(8);handle('kids-return');
 assert(!currentPlayer());assert(dom['#app'].innerHTML.includes('Al-Fatihah'));assert.equal(run('kidStep'),0);
 handle('kids-home');handle('kids-practice');action('play');played(1);history.back();
 assert(!currentPlayer());assert(!run('familyActive()'))
}
assert.equal(JSON.stringify(run('p')),adult);assert.equal(JSON.stringify([...local]),saved);assert.equal(session.size,0);
console.log('PASS: all 6,236 recitation IDs, 114 boundaries, range limits, listen-through, repeat, turn-taking, failures, stories and home');
run('p.config.lang="en";kidMode="";page="listen"');
handle('sample-voice',{lang:'ar'});checkVoice('ar-early-0');assert.equal(voice.playbackRate,1);
handle('sample-voice',{lang:'en'});checkVoice('en-early-0');
handle('narrate-full',{id:run('lessons[0].id')});checkVoice('en-lesson-0');
for(let j=0;j<3;j++){finishVoice();checkVoice('en-page-0-'+j)}
finishVoice();assert(!run('narration.active()'));
run('chosenStory=stories[2]');handle('story-speak');checkVoice('en-listen-2');
handle('voice-stop');assert(voice.paused);
run('p.config.lang="ar";selectedLesson=lessons[5];lessonPage=2');
handle('speak-lesson');checkVoice('ar-page-5-2');
let utterance;
env.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
env.window.speechSynthesis={speak(u){utterance=u},getVoices(){return []},cancel(){},pause(){},resume(){}};
voice.error={code:2};voice.callbacks.error();assert(!utterance);
assert(dom['#narration-dock'].innerHTML.includes('voice-device'));
handle('voice-device');assert.equal(utterance.lang,'ar');
assert(utterance.text.includes(run('lessons[5].pages[2].body.ar')));
voice.error=null;
handle('sample-voice',{lang:'en'});utterance.onend();checkVoice('en-early-0');
handle('voice-stop');
run(`
 const scripts=narrationScripts();
 for(const lang of ['en','ar'])for(const level of ['together','explore']){
  kidLang=lang;kidMode=level;
  for(let i=0;i<kidStories.length;i++){
   kidIndex=i;const [n,v,title,q,yes,no,why,extra,a,b,hint]=storyForAge(i,level);
   const lines=()=>narration.kidKeys().flatMap(key=>scripts[lang+'-'+key]);
   kidStep=0;assert.deepEqual(lines(),[kidWord(companionMeanings[n+':'+v])]);
   kidStep=1;assert.deepEqual(lines(),[title,a,b].map(kidWord));
   kidStep=2;
   for(const swap of [false,true])for(const choice of ['','yes','no']){
    kidSwap=swap;kidChoice=choice;
    const wanted=choice==='yes'?[why,...(level==='explore'?[extra]:[])]:[q,...(swap?[no,yes]:[yes,no]),...(choice==='no'?[hint]:[])];
    assert.deepEqual(lines(),wanted.map(kidWord))
   }
  }
 }
`);
console.log('PASS: narrated questions in both orders, child reflection, voice controls, playback transitions, error fallback and four-part lesson');
console.log('PASS: five legacy feelings, nine text choices, 108 illustrated story screens and bilingual feedback, individual ayah playback, voluntary exit, isolated progress, audio resume, repeat, pause, chapter and verse transitions and end-of-Quran stop');
