import assert from 'node:assert/strict';
import {createEnergyScene} from '../src/app/energy-scene.js';

// Verify animation lifecycle with a deterministic clock, including pause and cleanup.
const frames=new Map(), intersections=[], listeners=new Map();
let nextFrame=0, now=0, draws=0;
globalThis.requestAnimationFrame=callback=>{frames.set(++nextFrame,callback);return nextFrame;};
globalThis.cancelAnimationFrame=id=>frames.delete(id);
globalThis.window={devicePixelRatio:1};
globalThis.getComputedStyle=()=>({fontFamily:'Arial'});
globalThis.document={hidden:false,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);}};
globalThis.ResizeObserver=class {observe(){} disconnect(){}};
globalThis.IntersectionObserver=class {
 constructor(callback){this.callback=callback;intersections.push(this);}
 observe(){}
 disconnect(){this.disconnected=true;}
};
function advance(milliseconds){
 for(let passed=0;passed<milliseconds;passed+=50){
  now+=50;const pending=[...frames.values()];frames.clear();pending.forEach(callback=>callback(now));
 }
}
function fixture(width=420){
 const events=new Map();
 const button={disabled:false,addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
 const status={textContent:''};
 const steps=Array.from({length:3},()=>({attributes:new Map(),classList:{toggle(){}},setAttribute(name,value){this.attributes.set(name,value);},removeAttribute(name){this.attributes.delete(name);}}));
 const scene={dataset:{},querySelector:selector=>selector==='[data-energy-replay]'?button:status,querySelectorAll:()=>steps};
 const context=new Proxy({}, {get(target,key){
  if(key==='clearRect')return ()=>draws++;
  if(['moveTo','lineTo','arc','fillRect','setTransform'].includes(key))return (...values)=>values.forEach(value=>assert.ok(Number.isFinite(value),`Non-finite canvas coordinate in ${key}`));
  return target[key]??(()=>{});
 }});
 const canvas={getContext:()=>context,closest:()=>scene,getBoundingClientRect:()=>({width,height:230})};
 return {scene,button,status,steps,events,canvas};
}
const f=fixture();
const controller=createEnergyScene(f.canvas);
controller.setPaused(false);
assert.equal(frames.size,0,'Must not animate before entering viewport');
const observer=intersections.at(-1);
const visible=value=>observer.callback([{isIntersecting:value,intersectionRatio:value?.7:0}]);
visible(true);advance(3500);
assert.equal(f.scene.dataset.phase,'1','Should reach the fault phase');
controller.setPaused(true);
assert.equal(frames.size,0,'Reduced-motion pause must cancel animation');
assert.equal(f.button.disabled,true);
const pausedDraws=draws;advance(1000);assert.equal(draws,pausedDraws);
controller.setPaused(false);
document.hidden=true;listeners.get('visibilitychange')();
assert.equal(frames.size,0,'Hidden browser tab must not animate');
document.hidden=false;listeners.get('visibilitychange')();advance(6000);
assert.equal(f.scene.dataset.phase,'2');
assert.equal(f.scene.dataset.playback,'complete');
assert.equal(frames.size,1,'Completed scenario must schedule automatic repetition');
assert.equal(f.steps[2].attributes.get('aria-current'),'step');
assert.equal(f.status.textContent,'Отключение · событие записано');
advance(1000);
assert.equal(f.scene.dataset.phase,'0','Animation must restart after the completed-event hold');
assert.equal(f.scene.dataset.playback,'playing');
advance(3000);
assert.equal(f.scene.dataset.phase,'1','The next cycle must reach the fault phase');
f.events.get('click')();
assert.equal(f.scene.dataset.phase,'0','Replay must reset the event');
visible(false);
assert.equal(frames.size,0,'Offscreen scenario must stop');
visible(true);advance(500);controller.destroy();
assert.equal(frames.size,0);assert.equal(f.events.size,0);assert.equal(listeners.size,0);assert.equal(observer.disconnected,true);

const reduced=fixture(280);
const staticController=createEnergyScene(reduced.canvas);
staticController.setPaused(true);
intersections.at(-1).callback([{isIntersecting:true,intersectionRatio:1}]);
assert.equal(reduced.scene.dataset.phase,'2','Reduced motion must show the completed diagram');
assert.equal(frames.size,0);assert.equal(reduced.button.disabled,true);
staticController.setPaused(false);advance(9000);
assert.equal(reduced.scene.dataset.playback,'complete');
advance(2000);
assert.equal(reduced.scene.dataset.playback,'playing','Turning reduced motion off must resume automatic cycles');
staticController.destroy();
console.log('PASS: automatic cycles with completed-event hold, fault/trip phases, reduced-motion pause/resume, hidden tab, replay, narrow canvas, and cleanup.');
