/* Test the lifetime of the drawing loop without a DOM or a graphics driver. */
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src = readFileSync(new URL('../ui/motion.js', import.meta.url),'utf8');
const pending = new Map();
let nextFrame = 0, onView, onChange, onVisibility, button, reduced = true, active = true;
let paused = 'no', modal = false, onModal;
let draws=0,depth=0;
const brush={
 setTransform(){},clearRect(){draws++},save(){depth++},restore(){assert(depth>0);depth--},
 createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),
 fill(){},fillRect(){},rotate(){},translate(){},scale(){},beginPath(){},arc(){},clip(){},
 moveTo(){},lineTo(){},closePath(){},quadraticCurveTo(){}
};
const elem = () => ({
  classList:{toggle(){},add(){}},setAttribute(){},
  append(node){button=node},prepend(){},insertAdjacentHTML(){},
  addEventListener(name,fn){this[name]=fn},
  querySelector:()=>({getContext:()=>brush})
});
const hero=elem(), root=elem();
root.querySelector=s=>s==='.hero'?hero:s==='.ring'?null:elem();
root.querySelectorAll=()=>[];
const document={
  hidden:false,
  addEventListener(name,f){onVisibility=f},
  getElementById:elem,createElement:elem,
  querySelector:s=>s==='.dashboard-grid'?(active?root:null):modal
};
const scope={
  document,
  localStorage:{getItem:()=>paused,setItem(k,v){paused=v}},
  matchMedia:()=>({get matches(){return reduced},addEventListener(name,f){onChange=f}}),
  IntersectionObserver:class {
    constructor(f){this.f=f}
    observe(node){if(node===hero) onView=v=>this.f([{target:hero,isIntersecting:v}])}
    disconnect(){}
  },
  MutationObserver:class {constructor(f){onModal=f} observe(){}},
  requestAnimationFrame(callback){pending.set(++nextFrame,callback);return nextFrame},
  cancelAnimationFrame(frame){pending.delete(frame)},
  t:s=>s
};
scope.window=scope;
vm.runInNewContext(src,scope);
scope.nurMotion.mount();onView(true);
assert.equal(button.hidden,true);
assert.equal(pending.size,0,'Reduced motion must not run a frame loop');
reduced=false;onChange();assert.equal(pending.size,1);
onView(true);assert.equal(pending.size,1,'One running loop at most');
// Simulate a complete flock passage and ensure canvas state is balanced.
const before=draws;
for(let tick=0;tick<170;tick++){
 const [[id,fn]]=pending;pending.delete(id);fn(tick*80);
 assert.equal(depth,0);assert.equal(pending.size,1)
}
assert.equal(draws-before,170);
button.click();assert.equal(paused,'yes');assert.equal(pending.size,0);
button.click();assert.equal(paused,'no');assert.equal(pending.size,1);
onView(false);assert.equal(pending.size,0);
onView(true);document.hidden=true;onVisibility();assert.equal(pending.size,0);
document.hidden=false;onVisibility();assert.equal(pending.size,1);
modal=true;onModal();assert.equal(pending.size,0);
modal=false;onModal();assert.equal(pending.size,1);
reduced=true;onChange();assert.equal(pending.size,0);
reduced=false;onChange();active=false;scope.nurMotion.mount();assert.equal(pending.size,0);
console.log('PASS: reduced motion, pause/resume, hidden tabs, offscreen, modal and navigation cleanup');
