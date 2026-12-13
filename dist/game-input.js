export const isTextInput=element=>!!element?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
export function worldInputBlocked(doc=document){
 return doc.hidden||doc.body.matches('.invite-gate,.quiz-open,.studio-open,.chat-typing,.menu-open')||isTextInput(doc.activeElement)||!!doc.querySelector('dialog[open]:not([data-nonmodal])');
}
// Look input is expressed in drag pixels: the camera policy turns .004 rad per
// pixel, so relative mouse movement is scaled down to about .0024 rad per count.
const lookRange=value=>Math.max(40,Math.min(200,value));
export const clampLookDelta=value=>Number.isFinite(value)?Math.max(-200,Math.min(200,value)):0;
export function lookScale(source,sensitivity=100){const percent=Number(sensitivity),amount=lookRange(Number.isFinite(percent)?percent:100)/100;return source==='mouse'?.6*amount:amount;}
export function createLookSettings({storage,finePointer=true}={}){
 const read=key=>{try{return storage?.getItem(key)??null;}catch{return null;}},write=(key,value)=>{try{storage?.setItem(key,value);}catch{}};
 const modes=['mouse','drag'],savedMode=read('winter-look-mode'),saved=Number(read('winter-look-sensitivity'));
 let mode=modes.includes(savedMode)?savedMode:finePointer?'mouse':'drag',sensitivity=Number.isInteger(saved)&&saved>=40&&saved<=200?saved:100;
 return{
  get mode(){return mode;},get sensitivity(){return sensitivity;},
  setMode(value){if(modes.includes(value)){mode=value;write('winter-look-mode',mode);}return mode;},
  setSensitivity(value){const next=Math.round(Number(value));if(Number.isFinite(next)){sensitivity=lookRange(next);write('winter-look-sensitivity',String(sensitivity));}return sensitivity;}
 };
}
// A click on the game starts relative mouse look; UI and Escape always release it.
// onTap(point,{locked}) returns true when the click was spent on a world target.
export function createMouseLook({canvas,status,locked=()=>false,enabled=()=>true,onOrbit,onTap=()=>false,doc=document,win=window,now=()=>performance.now()}){
 const bindings=[],listen=(target,type,fn,options)=>{target.addEventListener(type,fn,options);bindings.push([target,type,fn,options]);};
 let failures=0,released=-Infinity,pending=false,press=null,dragged=false;
 const active=()=>doc.pointerLockElement===canvas;
 const exit=()=>{if(active())doc.exitPointerLock?.();};
 // Browsers refuse a lock for about a second after Escape. That is not a
 // missing capability, so only repeated refusals outside it switch to dragging.
 function refused(){if(!pending)return;pending=false;if(now()-released<1500){status.textContent='잠시 후 다시 클릭해 주세요.';return;}if(++failures<2)return;canvas.dataset.mouseDrag='true';status.textContent='드래그로 시점을 돌릴 수 있어요.';}
 const update=()=>{const on=active();doc.body.classList.toggle('mouse-look',on);if(on){pending=false;failures=0;delete canvas.dataset.mouseDrag;status.textContent='마우스로 둘러보기 · Esc로 커서 해제';}else released=now();};
 // Releasing a drag also produces a click; it must not capture the cursor.
 listen(canvas,'pointerdown',e=>{press={x:e.clientX,y:e.clientY};dragged=false;});
 listen(canvas,'pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)dragged=true;});
 listen(canvas,'click',async e=>{
  const wasDrag=dragged;press=null;dragged=false;
  if(e.pointerType==='touch'||e.pointerType==='pen'||wasDrag||!enabled()||locked()||!canvas.requestPointerLock||canvas.dataset.mouseDrag)return;
  const on=active(),r=canvas.getBoundingClientRect(),point=on?{clientX:r.left+r.width/2,clientY:r.top+r.height/2}:e;
  if(onTap(point,{locked:on})||on)return;
  canvas.focus({preventScroll:true});pending=true;
  try{await canvas.requestPointerLock();}catch{refused();}
 });
 listen(doc,'mousemove',e=>{if(!active())return;if(locked()){exit();return;}onOrbit(e.movementX,e.movementY);});
 listen(doc,'pointerlockchange',update);listen(doc,'pointerlockerror',refused);
 listen(win,'keydown',e=>{if(e.code==='Escape'&&active()){e.preventDefault();e.stopImmediatePropagation();exit();}},{capture:true});
 for(const event of ['lab:pause','lab:open','lab:tree-open','blur','pagehide'])listen(win,event,exit);
 listen(doc,'visibilitychange',()=>{if(doc.hidden)exit();});listen(doc,'focusin',e=>{if(isTextInput(e.target))exit();});
 return{exit,get active(){return active();},dispose(){exit();for(const args of bindings)args[0].removeEventListener(...args.slice(1));}};
}
// The touch HUD recedes while no finger is on the screen and returns on the next
// touch. Held pointers are counted so a joystick in use never fades.
export function createHudIdle({doc=document,win=window,delay=4000,setTimer=(fn,ms)=>win.setTimeout(fn,ms),clearTimer=id=>win.clearTimeout(id)}={}){
 const held=new Set(),bindings=[],listen=(type,fn)=>{win.addEventListener(type,fn,true);bindings.push([type,fn]);};let timer=null;
 const wake=()=>{clearTimer(timer);timer=null;doc.body.classList.remove('hud-idle');};
 const rest=()=>{clearTimer(timer);timer=setTimer(()=>{timer=null;if(!held.size)doc.body.classList.add('hud-idle');},delay);};
 const release=e=>{held.delete(e.pointerId);if(!held.size)rest();};
 listen('pointerdown',e=>{held.add(e.pointerId);wake();});listen('pointerup',release);listen('pointercancel',release);
 listen('keydown',()=>{wake();if(!held.size)rest();});listen('blur',()=>{held.clear();rest();});
 rest();
 return{dispose(){clearTimer(timer);timer=null;for(const [type,fn]of bindings)win.removeEventListener(type,fn,true);bindings.length=0;}};
}
// Portrait stays playable. The hint suggests landscape once per session and
// never locks the orientation, which iOS Safari does not allow anyway.
export function createRotateHint({element,portrait,coarse=true,storage,delay=7000,setTimer=setTimeout,clearTimer=clearTimeout}){
 const key='winter-rotate-hint';let timer=null;
 const seen=()=>{try{return storage?.getItem(key)==='seen';}catch{return false;}};
 const hide=()=>{clearTimer(timer);timer=null;element.hidden=true;};
 const dismiss=()=>{try{storage?.setItem(key,'seen');}catch{}hide();};
 function update(){if(!coarse||!portrait.matches||seen()){hide();return;}element.hidden=false;clearTimer(timer);timer=setTimer(dismiss,delay);}
 portrait.addEventListener?.('change',update);element.querySelector('button')?.addEventListener('click',dismiss);update();
 return{update,dismiss};
}
// Pointer ownership keeps camera drags, joystick movement and UI taps independent.
export function joystickVector(dx,dy,radius=42,deadZone=.08){
 const length=Math.hypot(dx,dy),amount=Math.min(1,Math.max(0,(length/radius-deadZone)/(1-deadZone)));
 return length?{x:dx/length*amount,y:dy/length*amount}:{x:0,y:0};
}
export function createTouchControls({canvas,joystick,jumpButton,brakeButton,runButton,onMove,onOrbit,onZoom,onTap,onJump,locked=()=>false,onCancel=()=>{},mouseTap=()=>true}){
 const bindings=[];function listen(target,type,fn,options){if(!target)return;target.addEventListener(type,fn,options);bindings.push([target,type,fn,options]);}
 const stick=joystick.querySelector('.joystick-stick'),pointers=new Map();
 let joyId=null,jumpId=null,runId=null,brakeId=null,originX=0,originY=0,radius=42,knobRadius=28,mode='walk',pinch=0,moved=false,tapStart=null,braking=false,sprinting=false;
 const blocked=()=>locked()||['lift','ride'].includes(mode);
 const own=e=>{e.preventDefault();e.stopPropagation();};
 function releaseCapture(target,id){if(id!==null&&target?.hasPointerCapture?.(id))target.releasePointerCapture(id);}
 function releaseJoy(){const id=joyId;joyId=null;releaseCapture(joystick,id);onMove(0,0);stick.style.transform='translate(-50%,-50%)';joystick.classList.remove('active');joystick.style.removeProperty('--joy-x');joystick.style.removeProperty('--joy-y');}
 function releaseBrake(){const id=brakeId;brakeId=null;releaseCapture(brakeButton,id);braking=false;brakeButton.classList.remove('active');}
 function setRunning(value){sprinting=value;runButton?.setAttribute('aria-pressed',String(value));runButton?.classList.toggle('active',value);}
 function reset(){const captured=[...pointers.keys()],jump=jumpId,run=runId;pointers.clear();jumpId=runId=null;pinch=0;tapStart=null;moved=false;releaseJoy();releaseBrake();releaseCapture(jumpButton,jump);releaseCapture(runButton,run);for(const id of captured)releaseCapture(canvas,id);setRunning(false);jumpButton.classList.remove('active');onCancel();}
 // Measure the fixed ring once per gesture; pointer capture keeps tracking
 // beyond its edge while only the knob moves.
 function moveJoy(e){const dx=e.clientX-originX,dy=e.clientY-originY,length=Math.hypot(dx,dy),v=joystickVector(dx,dy,radius);onMove(v.x,v.y);const scale=length>knobRadius?knobRadius/length:1;stick.style.transform=`translate(calc(-50% + ${dx*scale}px),calc(-50% + ${dy*scale}px))`;}
 listen(joystick,'pointerdown',e=>{own(e);if(blocked()||joyId!==null)return;const r=joystick.getBoundingClientRect(),knob=stick.offsetWidth||30,size=Math.min(r.width,r.height),cx=r.left+r.width/2,cy=r.top+r.height/2;radius=parseFloat(window.getComputedStyle(joystick).getPropertyValue('--joystick-radius'))||size*.36;knobRadius=Math.max(8,radius-knob/2);originX=cx;originY=cy;joyId=e.pointerId;joystick.setPointerCapture(joyId);joystick.classList.add('active');moveJoy(e);});
 listen(joystick,'pointermove',e=>{if(e.pointerId===joyId){own(e);if(blocked()){reset();return;}moveJoy(e);}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(joystick,event,e=>{if(e.pointerId===joyId)releaseJoy();});
 listen(jumpButton,'pointerdown',e=>{own(e);if(!blocked()&&['walk','ski'].includes(mode)&&jumpId===null){jumpId=e.pointerId;jumpButton.setPointerCapture(e.pointerId);jumpButton.classList.add('active');onJump();}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(jumpButton,event,e=>{if(e.pointerId===jumpId){jumpId=null;releaseCapture(jumpButton,e.pointerId);jumpButton.classList.remove('active');}});
 listen(jumpButton,'click',e=>{if(e.detail===0&&!e.pointerType&&jumpId===null&&!blocked()&&['walk','ski'].includes(mode))onJump();});
 // Toggle sprint so two thumbs can still steer and jump without holding a third button.
 listen(runButton,'pointerdown',e=>{own(e);if(blocked()||mode!=='walk'||runId!==null)return;runId=e.pointerId;runButton.setPointerCapture(runId);setRunning(!sprinting);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(runButton,event,e=>{if(e.pointerId===runId){runId=null;releaseCapture(runButton,e.pointerId);if(event==='pointercancel')setRunning(false);}});
 listen(runButton,'click',e=>{own(e);if(e.detail===0&&!e.pointerType&&runId===null&&!blocked()&&mode==='walk')setRunning(!sprinting);});
 listen(brakeButton,'pointerdown',e=>{own(e);if(!['ski','skate'].includes(mode)||blocked()||brakeId!==null)return;brakeId=e.pointerId;brakeButton.setPointerCapture(brakeId);braking=true;brakeButton.classList.add('active');});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(brakeButton,event,e=>{if(e.pointerId===brakeId)releaseBrake();});
 // A short primary tap travels. Dragging the world always orbits; right-mouse
 // gestures never travel. Only world-owned pointers participate in a pinch, so
 // the joystick and jump can remain held by other fingers.
 const tapSlop=7,tapDuration=500;
 listen(canvas,'pointerdown',e=>{
  if(locked()){reset();return;}
  const button=e.button??0;if(pointers.has(e.pointerId)||button!==0&&button!==2)return;
  const secondary=button===2;if(secondary&&e.pointerType&&e.pointerType!=='mouse')return;
  e.preventDefault();document.activeElement?.blur();canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,secondary});
  if(pointers.size===1){tapStart={x:e.clientX,y:e.clientY,time:e.timeStamp};moved=false;pinch=0;}
  else{moved=true;tapStart=null;pinch=distance();}
 });
 function distance(){const [a,b]=[...pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;}
 function cancelWorldPointer(e){if(!pointers.delete(e.pointerId))return;tapStart=null;moved=true;pinch=distance();releaseCapture(canvas,e.pointerId);}
 listen(canvas,'pointermove',e=>{
  const previous=pointers.get(e.pointerId);if(!previous)return;
  if(locked()){reset();return;}
  // Capture normally delivers pointerup, but losing a mouse release must not
  // turn later hover movement into an orbit.
  if(e.pointerType==='mouse'&&e.buttons===0){cancelWorldPointer(e);return;}
  e.preventDefault();const dx=e.clientX-previous.x,dy=e.clientY-previous.y;
  pointers.set(e.pointerId,{...previous,x:e.clientX,y:e.clientY});
  if(pointers.size>1){const next=distance();if(pinch>0&&next!==pinch)onZoom((pinch-next)*.07);pinch=next;moved=true;}
  else{if(tapStart&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)>tapSlop)moved=true;if(moved&&(dx||dy))onOrbit(dx,dy);}
 });
 listen(canvas,'pointerup',e=>{
  const previous=pointers.get(e.pointerId);if(!previous)return;
  if(locked()){reset();return;}
  const tap=pointers.size===1&&!moved&&!previous.secondary&&tapStart&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)<=tapSlop&&e.timeStamp-tapStart.time<=tapDuration;
  pointers.delete(e.pointerId);pinch=distance();tapStart=null;releaseCapture(canvas,e.pointerId);
  // In mouse-look mode the click handler owns mouse taps; touch taps always travel.
  if(tap&&(e.pointerType!=='mouse'||mouseTap()))onTap(e);
 });
 for(const event of ['pointercancel','lostpointercapture'])listen(canvas,event,cancelWorldPointer);
 listen(canvas,'wheel',e=>{
  if(locked()){reset();return;}
  // Keep browser zoom shortcuts available. World wheel events use the same
  // bounded delta for pixel, line and page devices, including Windows mice.
  if(e.ctrlKey||e.metaKey||!Number.isFinite(e.deltaY)||!e.deltaY)return;
  e.preventDefault();moved=true;tapStart=null;
  const scale=e.deltaMode===1?16:e.deltaMode===2?(canvas.clientHeight||window.innerHeight||800):1;
  onZoom(Math.max(-3,Math.min(3,e.deltaY*scale*.02)));
 },{passive:false});
 listen(canvas,'contextmenu',e=>e.preventDefault());
 listen(window,'blur',reset);listen(document,'visibilitychange',reset);listen(window,'lab:pause',reset);listen(window,'lab:open',reset);listen(window,'lab:close',reset);listen(window,'lab:camera-reset',reset);listen(window,'orientationchange',reset);listen(window,'resize',reset);listen(window,'pagehide',reset);listen(window.visualViewport,'resize',reset);
 return{reset,dispose(){reset();for(const [target,type,fn,options]of bindings)target.removeEventListener(type,fn,options);bindings.length=0;},get braking(){return braking;},get sprinting(){return sprinting;},setMode(next){next=['carousel','ferris','bath','sauna','lie','tea','dining','view','rest'].includes(next)?'ride':['ski','skate','lift','wade'].includes(next)?next:'walk';if(next===mode)return;reset();mode=next;document.body.dataset.controls=mode;joystick.setAttribute('aria-disabled',String(mode==='lift'));jumpButton.disabled=!['walk','ski'].includes(mode);if(runButton)runButton.hidden=mode!=='walk';brakeButton.hidden=!['ski','skate'].includes(mode);}};
}
