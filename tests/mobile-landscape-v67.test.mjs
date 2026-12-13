import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {JSDOM} from 'jsdom';
import {createHudIdle,createRotateHint} from '../dist/game-input.js';

function timers(){let next=1;const pending=new Map();return{set:(fn,ms)=>{pending.set(next,{fn,ms});return next++;},clear:id=>pending.delete(id),get count(){return pending.size;},get delays(){return[...pending.values()].map(t=>t.ms);},run(){const all=[...pending.values()];pending.clear();all.forEach(t=>t.fn());}};}
const pointer=(win,type,id)=>win.dispatchEvent(Object.assign(new win.Event(type,{bubbles:true}),{pointerId:id}));

test('the touch HUD dims only after every finger has been off the screen for the delay',t=>{
 const dom=new JSDOM('<body></body>',{pretendToBeVisual:true}),win=dom.window,doc=win.document,clock=timers();t.after(()=>win.close());
 const idle=createHudIdle({doc,win,delay:4000,setTimer:clock.set,clearTimer:clock.clear});
 assert.deepEqual(clock.delays,[4000]);clock.run();assert.ok(doc.body.classList.contains('hud-idle'));
 pointer(win,'pointerdown',1);assert.ok(!doc.body.classList.contains('hud-idle'),'a touch restores the controls at once');assert.equal(clock.count,0,'a held joystick never dims');
 pointer(win,'pointerdown',2);pointer(win,'pointerup',1);assert.equal(clock.count,0,'the camera finger is still down');
 pointer(win,'pointercancel',2);assert.equal(clock.count,1);clock.run();assert.ok(doc.body.classList.contains('hud-idle'));
 win.dispatchEvent(new win.KeyboardEvent('keydown',{code:'KeyW'}));assert.ok(!doc.body.classList.contains('hud-idle'));assert.equal(clock.count,1);
 pointer(win,'pointerdown',7);win.dispatchEvent(new win.Event('blur'));assert.equal(clock.count,1,'a lost release cannot keep the HUD awake forever');
 idle.dispose();assert.equal(clock.count,0);pointer(win,'pointerdown',9);pointer(win,'pointerup',9);assert.equal(clock.count,0);
});

function hintFixture(t,{matches=true,coarse=true,seen=false}={}){
 const dom=new JSDOM('<div id="rotate-hint" hidden><span></span><button type="button"></button></div>',{pretendToBeVisual:true}),win=dom.window,element=win.document.querySelector('#rotate-hint'),clock=timers(),memory=new Map(seen?[['winter-rotate-hint','seen']]:[]),listeners=[];t.after(()=>win.close());
 const portrait={matches,addEventListener:(type,fn)=>listeners.push(fn)},storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
 const hint=createRotateHint({element,portrait,coarse,storage,delay:7000,setTimer:clock.set,clearTimer:clock.clear});
 return{element,clock,memory,hint,rotate(value){portrait.matches=value;listeners.forEach(fn=>fn());}};
}
test('portrait shows a landscape suggestion that never blocks play and leaves by itself',t=>{
 const f=hintFixture(t);assert.equal(f.element.hidden,false);assert.deepEqual(f.clock.delays,[7000]);
 f.rotate(false);assert.equal(f.element.hidden,true,'landscape needs no hint');assert.equal(f.memory.size,0,'turning the phone is not a dismissal');
 f.rotate(true);assert.equal(f.element.hidden,false);f.clock.run();assert.equal(f.element.hidden,true);assert.equal(f.memory.get('winter-rotate-hint'),'seen');
 f.rotate(false);f.rotate(true);assert.equal(f.element.hidden,true,'once per session');
});
test('the hint closes on its button and stays away on pointer devices or after it was seen',t=>{
 const f=hintFixture(t);f.element.querySelector('button').click();assert.equal(f.element.hidden,true);assert.equal(f.memory.get('winter-rotate-hint'),'seen');assert.equal(f.clock.count,0);
 assert.equal(hintFixture(t,{coarse:false}).element.hidden,true);assert.equal(hintFixture(t,{seen:true}).element.hidden,true);assert.equal(hintFixture(t,{matches:false}).element.hidden,true);
});
test('touch HUD markup and styles: rotate hint, authored glass without default blur, safe areas',()=>{
 const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'),css=fs.readFileSync(new URL('../dist/mobile-ui.css',import.meta.url),'utf8');
 assert.match(html,/<div id="rotate-hint" role="status" hidden>/);
 const hud=css.slice(css.indexOf('/* v67 touch HUD'));assert.ok(hud.length>200);
 assert.match(hud,/body\.hud-idle/);assert.match(hud,/prefers-reduced-transparency:reduce/);assert.match(hud,/prefers-reduced-motion:reduce/);
 const blur=[...hud.matchAll(/backdrop-filter:blur/g)].length,gated=[...hud.matchAll(/data-render-quality=high\][^{]*\{[^}]*backdrop-filter:blur/g)].length;
 assert.ok(blur>0&&gated>0,'real blur exists');assert.ok(!/\{[^}]*backdrop-filter:blur[^}]*\}/.test(hud.replace(/:root\[data-render-quality=high\][^{]*\{[^}]*\}/g,'')),'and only for the high render tier');
 assert.match(hud,/#rotate-hint\{[^}]*env\(safe-area-inset-top\)/);assert.match(hud,/orientation:landscape\)\{#rotate-hint\{display:none/);
});
