import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';
import {createMouseLook,createTouchControls,createLookSettings,lookScale,clampLookDelta} from '../dist/game-input.js';

function fixture(t,{grant=()=>true}={}){
 const dom=new JSDOM('<body><canvas></canvas><output></output></body>',{pretendToBeVisual:true});t.after(()=>dom.window.close());
 const win=dom.window,doc=win.document,canvas=doc.querySelector('canvas'),status=doc.querySelector('output'),state={requests:0,orbits:[],taps:[],blocked:false,enabled:true,handled:false,time:10000};
 canvas.requestPointerLock=async()=>{state.requests++;if(!grant(state))throw Error('Denied');doc.pointerLockElement=canvas;doc.dispatchEvent(new win.Event('pointerlockchange'));};
 doc.exitPointerLock=()=>{doc.pointerLockElement=null;doc.dispatchEvent(new win.Event('pointerlockchange'));};
 const control=createMouseLook({canvas,status,doc,win,now:()=>state.time,locked:()=>state.blocked,enabled:()=>state.enabled,onOrbit:(x,y)=>state.orbits.push([x,y]),onTap:(point,info)=>{state.taps.push(info);return state.handled;}});
 t.after(()=>control.dispose());
 const pointer=(type,x,y)=>canvas.dispatchEvent(Object.assign(new win.Event(type,{bubbles:true}),{clientX:x,clientY:y,pointerType:'mouse'}));
 const move=(x,y)=>doc.dispatchEvent(Object.assign(new win.Event('mousemove'),{movementX:x,movementY:y}));
 const click=async()=>{canvas.click();await Promise.resolve();await Promise.resolve();};
 return{win,doc,canvas,status,state,control,pointer,move,click};
}

test('look scale and delta limits follow the documented sensitivity range',()=>{
 assert.equal(lookScale('drag',100),1);assert.equal(lookScale('mouse',100),.6);assert.equal(lookScale('mouse',200),1.2);
 assert.equal(lookScale('drag',10),.4);assert.equal(lookScale('drag',900),2);assert.equal(lookScale('drag','x'),1);
 assert.equal(clampLookDelta(40),40);assert.equal(clampLookDelta(9000),200);assert.equal(clampLookDelta(-9000),-200);assert.equal(clampLookDelta(NaN),0);assert.equal(clampLookDelta(undefined),0);
});

test('look settings default by pointer type, persist, and ignore corrupt saved values',()=>{
 const memory=new Map(),storage={getItem:k=>memory.has(k)?memory.get(k):null,setItem:(k,v)=>memory.set(k,String(v))};
 const first=createLookSettings({storage,finePointer:true});assert.equal(first.mode,'mouse');assert.equal(first.sensitivity,100);
 assert.equal(createLookSettings({storage,finePointer:false}).mode,'drag');
 assert.equal(first.setSensitivity(137.4),137);assert.equal(first.setSensitivity(900),200);assert.equal(first.setSensitivity(1),40);assert.equal(first.setSensitivity('abc'),40);
 assert.equal(first.setMode('drag'),'drag');assert.equal(first.setMode('fly'),'drag');
 const second=createLookSettings({storage,finePointer:true});assert.equal(second.mode,'drag');assert.equal(second.sensitivity,40);
 memory.set('winter-look-mode','<script>');memory.set('winter-look-sensitivity','9999');
 const repaired=createLookSettings({storage,finePointer:true});assert.equal(repaired.mode,'mouse');assert.equal(repaired.sensitivity,100);
 const broken=createLookSettings({storage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}},finePointer:true});assert.equal(broken.mode,'mouse');assert.equal(broken.setSensitivity(80),80);
});

test('a click starts mouse look, movement orbits, and a blocked world releases the cursor instead of turning',async t=>{
 const f=fixture(t);await f.click();assert.equal(f.doc.pointerLockElement,f.canvas);assert.equal(f.control.active,true);assert.ok(f.doc.body.classList.contains('mouse-look'));assert.deepEqual(f.state.taps,[{locked:false}]);
 f.move(4,2);assert.deepEqual(f.state.orbits,[[4,2]]);
 f.state.blocked=true;f.move(50,50);assert.deepEqual(f.state.orbits,[[4,2]]);assert.equal(f.doc.pointerLockElement,null);assert.ok(!f.doc.body.classList.contains('mouse-look'));
});

test('a click while looking acts on the screen centre and never asks for the lock again',async t=>{
 const f=fixture(t);f.canvas.getBoundingClientRect=()=>({left:0,top:0,width:1000,height:600});await f.click();
 let centre=null;f.control.dispose();
 const again=createMouseLook({canvas:f.canvas,status:f.status,doc:f.doc,win:f.win,onOrbit(){},onTap:(point,info)=>{centre={x:point.clientX,y:point.clientY,...info};return false;}});t.after(()=>again.dispose());
 f.canvas.requestPointerLock=async()=>{f.state.requests++;f.doc.pointerLockElement=f.canvas;f.doc.dispatchEvent(new f.win.Event('pointerlockchange'));};
 await f.click();await f.click();assert.deepEqual(centre,{x:500,y:300,locked:true});assert.equal(f.state.requests,2);
});

test('an interactive target, the drag mode and a drag gesture never start mouse look',async t=>{
 const f=fixture(t);f.state.handled=true;await f.click();assert.equal(f.state.requests,0);
 f.state.handled=false;f.state.enabled=false;await f.click();assert.equal(f.state.requests,0);assert.equal(f.state.taps.length,1);
 f.state.enabled=true;f.pointer('pointerdown',100,100);f.pointer('pointermove',140,100);await f.click();assert.equal(f.state.requests,0);
 f.pointer('pointerdown',100,100);f.pointer('pointermove',103,102);await f.click();assert.equal(f.state.requests,1);
});

test('a refusal right after release is not a failure; two real refusals fall back to dragging',async t=>{
 const f=fixture(t,{grant:s=>s.allow});f.state.allow=true;await f.click();assert.equal(f.control.active,true);
 f.win.dispatchEvent(new f.win.KeyboardEvent('keydown',{code:'Escape',cancelable:true}));assert.equal(f.control.active,false);
 f.state.allow=false;f.state.time+=300;await f.click();await f.click();await f.click();assert.equal(f.canvas.dataset.mouseDrag,undefined);
 f.state.allow=true;f.state.time+=2000;await f.click();assert.equal(f.control.active,true);f.control.exit();
 f.state.allow=false;f.state.time+=5000;await f.click();assert.equal(f.canvas.dataset.mouseDrag,undefined);
 f.doc.dispatchEvent(new f.win.Event('pointerlockerror'));assert.equal(f.canvas.dataset.mouseDrag,undefined,'the error event of an already counted request is not counted twice');
 await f.click();assert.equal(f.canvas.dataset.mouseDrag,'true');assert.match(f.status.textContent,/드래그/);
 const before=f.state.requests;await f.click();assert.equal(f.state.requests,before);
});

test('mouse taps travel only while the click handler does not own them; touch taps always travel',t=>{
 const dom=new JSDOM('<canvas></canvas><div id="joy"><span class="joystick-stick"></span></div><button id="jump"></button><button id="brake"></button><button id="run"></button>',{pretendToBeVisual:true}),w=dom.window,d=w.document,oldWindow=globalThis.window,oldDocument=globalThis.document;
 Object.assign(globalThis,{window:w,document:d});w.HTMLElement.prototype.setPointerCapture=()=>{};w.HTMLElement.prototype.hasPointerCapture=()=>false;w.HTMLElement.prototype.releasePointerCapture=()=>{};
 const canvas=d.querySelector('canvas'),taps=[];let owned=true;
 const controls=createTouchControls({canvas,joystick:d.querySelector('#joy'),jumpButton:d.querySelector('#jump'),brakeButton:d.querySelector('#brake'),runButton:d.querySelector('#run'),onMove(){},onOrbit(){},onZoom(){},onJump(){},onTap:e=>taps.push(e.pointerType),mouseTap:()=>!owned});
 t.after(()=>{controls.dispose();w.close();if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;});
 const tap=(pointerType,id)=>{for(const type of ['pointerdown','pointerup']){const event=Object.assign(new w.Event(type,{bubbles:true,cancelable:true}),{pointerId:id,pointerType,button:0,buttons:type==='pointerup'?0:1,clientX:50,clientY:50});Object.defineProperty(event,'timeStamp',{value:type==='pointerup'?120:100});canvas.dispatchEvent(event);}};
 tap('mouse',1);assert.deepEqual(taps,[]);tap('touch',2);assert.deepEqual(taps,['touch']);owned=false;tap('mouse',3);assert.deepEqual(taps,['touch','mouse']);
});
