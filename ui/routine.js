/* Schedule and calendar rules run in the browser and on the calendar feed. */
const Routine=(()=>{
 const mm=s=>{const [h,m]=s.split(':').map(Number);return h*60+m};
 const day=(key,i=0)=>new Date(Date.parse(key+'T00:00:00Z')+86400000*i);
 const date=(key,i)=>day(key,i).toISOString().slice(0,10);
 const quiet=(c,m)=>{
   const a=mm(c.quietStart), b=mm(c.quietEnd);m=(m+1440)%1440;
   return a===b?false:a<b?m>=a&&m<b:m>=a||m<b;
 };
 function windows(c,k){
   const dow=day(k).getUTCDay();
   let free=c.windows.filter(x=>x.days.includes(dow)).map(x=>({start:mm(x.start),end:mm(x.end)}));
   for(const a of c.anchors||[])if(a.date===k)free.push({start:a.start,end:a.end,anchor:true});
   for(const x of c.busy||[]){
     if(x.date!==k)continue;
     const start=mm(x.start),end=mm(x.end);
     free=free.flatMap(w=>end<=w.start||start>=w.end?[w]:[{...w,end:start},{...w,start:end}]);
   }
   return free.filter(w=>w.end>w.start).sort((a,b)=>Number(!!b.anchor)-Number(!!a.anchor)||a.start-b.start);
 }
 const ratios={beginner:[2,3,1,1,1],returning:[3,2,1,2,1],regular:[3,1,1,1,3]};
 const types=['quran','lesson','journal','listen','hifz'];
 function tasks(c,k){
   const goal=Math.min(90,Math.max(5,Math.floor(+c.minutes||20))),weights=ratios[c.level]||ratios.beginner;
   const list=types.filter(t=>c.types.includes(t));
   if(!list.length)list.push('quran');
   const n=Math.min(list.length,Math.max(1,Math.floor(goal/4))),offset=n===list.length?0:Math.floor(day(k)/86400000)%list.length;
   const picked=Array.from({length:n},(_,i)=>list[(i+offset)%list.length]);
   const weight=t=>weights[types.indexOf(t)];
   let sum=picked.reduce((s,t)=>s+weight(t),0),left=goal;
   return picked.map((type,i)=>{
     const minutes=Math.max(3,Math.min(left-3*(n-i-1),Math.round(left*weight(type)/sum)));
     left-=minutes;sum-=weight(type);
     return {id:k+'-'+type+'-'+i,type,minutes,time:null,done:false};
   });
 }
 function fit(c,k,items,limit=0,kept=[]){
   const slots=windows(c,k), busy=kept.filter(x=>x.time!=null).map(x=>[x.time,x.time+x.minutes]);
   let cursor=0;
   function place(item){
     for(let step=0;step<slots.length;step++){
       const i=(step+cursor)%slots.length,w=slots[i];let start=Math.max(limit,w.start);
       for(const [a,b] of busy.sort((a,b)=>a[0]-b[0]))if(start<b&&start+item.minutes>a)start=b;
       if(start+item.minutes<=w.end){
         item.time=start;busy.push([start,start+item.minutes]);cursor=(i+1)%slots.length;return;
       }
     }
     item.time=null;
   }
   items.forEach(place);
   // Try longest first when short sessions have occupied the only long gap.
   if(items.some(x=>x.time===null)&&items.length>1){
     const backup=items.map(x=>x.time),sum=()=>items.reduce((s,x)=>s+(x.time===null?0:x.minutes),0),initial=sum();
     busy.length=0;
     kept.filter(x=>x.time!=null).forEach(x=>busy.push([x.time,x.time+x.minutes]));
     cursor=0;[...items].sort((a,b)=>b.minutes-a.minutes).forEach(place);
     if(sum()<=initial)items.forEach((x,i)=>x.time=backup[i]);
   }
   return items;
 }
 function daily(c,k,limit=0){return (c.windows.some(w=>w.days.includes(day(k).getUTCDay()))||(c.anchors||[]).some(w=>w.date===k))?fit(c,k,tasks(c,k),limit):[]}
 const pad=n=>String(n).padStart(2,'0');
 const stamp=(d,m)=>d.replaceAll('-','')+'T'+pad(Math.floor(m/60))+pad(m%60)+'00';
 const escape=s=>s.replace(/\\/g,'\\\\').replace(/[;,]/g,x=>'\\'+x).replace(/\r?\n/g,'\\n');
 function fold(line){
   let n=0,s='';
   for(const ch of line){const len=new TextEncoder().encode(ch).length;if(n+len>74){s+='\r\n ';n=1}n+=len;s+=ch}
   return s;
 }
 function calendar(profile,start,count,revision=0,cutoff=0,ns='local'){
   const c=profile.config,ar=c.lang==='ar',dt=new Date().toISOString().replace(/[-:]/g,'').replace(/\..*/,'Z');
   const labels=ar?['قراءة القرآن','درس قصير','تأمل','استماع','مراجعة الحفظ']:['Quran reading','Guided lesson','Reflection','Listening','Memorization'];
   const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Nur Daily//Learning timetable//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Nūr Daily','REFRESH-INTERVAL;VALUE=DURATION:PT1H','X-PUBLISHED-TTL:PT1H'];
   for(let i=0;i<count;i++){
     const k=date(start,i),plan=profile.plans?.[k]||daily(c,k);
     for(const a of plan){
       const m=a.time,ix=types.indexOf(a.type);
       if(a.done||ix<0||!Number.isInteger(m)||m<0||!Number.isInteger(a.minutes)||a.minutes<1||m+a.minutes>1439||(!i&&m<cutoff))continue;
       const name=c.discreet?(ar?'وقت للتعلّم':'Learning time'):'Nūr Daily • '+labels[ix];
       const desc=ar?'لحظات هادئة للتعلّم. ابدأ حين يناسبك.':'A quiet moment to learn. Start when you’re ready.';
       lines.push('BEGIN:VEVENT','UID:'+k+'-'+ix+'-'+ns+'@nur-daily','DTSTAMP:'+dt,'SEQUENCE:'+revision,'DTSTART:'+stamp(k,m),'DTEND:'+stamp(k,m+a.minutes),'TRANSP:TRANSPARENT','SUMMARY:'+escape(name),'DESCRIPTION:'+escape(desc));
       const lead=[0,5,10,15,30].includes(+c.lead)?+c.lead:0;
       if(c.reminders&&!a.muted&&!quiet(c,m-lead)&&!quiet(c,m)&&(i||m-lead>=cutoff)){
         lines.push('BEGIN:VALARM','TRIGGER:'+(lead?'-PT'+lead+'M':'PT0M'),'ACTION:DISPLAY','DESCRIPTION:'+escape(desc),'END:VALARM');
       }
       lines.push('END:VEVENT');
     }
   }
   return [...lines,'END:VCALENDAR',''].map(fold).join('\r\n');
 }
 return {date,windows,tasks,fit,daily,calendar,quiet};
})();
