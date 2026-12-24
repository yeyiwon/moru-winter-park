// Looking through the hall's reflector. A dialog with its own small WebGL view: it exists only while someone is looking.
import {starCatalog} from './observatory-catalog.js';
import {observatoryLayout} from './observatory-layout.js';
import {projectPlate} from './observatory-gallery.js';
import {serverNow} from './server-clock.js';
import {lunarPhase} from './lunar-phase.js';
import {telescopeTargets,targetAltitude,targetPosition,ringTilt,galileanMoons} from './telescope-targets.js';
import {vertex,skyFragment,eyeFragment} from './telescope-shader.js';
const key='winterlight.scope.v1',site=observatoryLayout.site,seen=new Set();
try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))if(telescopeTargets.some(t=>t.id===id))seen.add(id);}catch{}
let dialog=null,view=null;
export function focusError(value,target){return Math.abs(value-target.focus);}
function place(target,ms){const up=targetAltitude(target,ms,site);return up>=0?`지금 서울 하늘 높이 ${Math.round(up)}°에 떠 있어요.`:'지금 서울에서는 지평선 아래에 있어, 떠 있을 때의 모습을 보여 드려요.';}
function createView(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});if(!gl)return null;
 const program=fragment=>{const p=gl.createProgram();for(const [type,text]of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('telescope shader: '+gl.getShaderInfoLog(s));gl.attachShader(p,s);}gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);const names={};return{use(){gl.useProgram(p);},at:name=>names[name]??=gl.getUniformLocation(p,name)};};
 const sky=program(skyFragment),eye=program(eyeFragment);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const texture=(unit,w,h)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);return t;};
 texture(1,1,1);const image=new Image();image.onload=()=>{if(gl.isContextLost())return;gl.activeTexture(gl.TEXTURE1);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);dirty=true;};image.src='textures/moon-lroc.jpg';
 let size=0,buffer=null,stage=null,dirty=true,last='';
 function resize(){const next=Math.min(1280,Math.max(240,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio||1))));if(next===size)return;size=canvas.width=canvas.height=next;if(stage)gl.deleteTexture(stage);stage=texture(0,size,size);buffer??=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,stage,0);dirty=true;}
 return{size:()=>size,touch(){dirty=true;},draw(s){
  resize();gl.viewport(0,0,size,size);
  // The sky itself barely changes, so it is redrawn only when the view does; focus and air work on the stored picture.
  const state=[s.target.id,s.field.toFixed(4),s.pan[0].toFixed(3),s.pan[1].toFixed(3),s.target.kind===1?Math.floor(s.time*2):0].join();
  if(dirty||state!==last){dirty=false;last=state;gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);sky.use();const f=(name,v)=>gl.uniform1f(sky.at(name),v);f('field',s.field);f('time',s.time);f('phase',s.phase);f('tilt',s.tilt);gl.uniform1i(sky.at('kind'),s.target.kind);gl.uniform1i(sky.at('moonMap'),1);gl.uniform2fv(sky.at('pan'),s.pan);gl.uniform4fv(sky.at('moons'),s.moons);gl.uniform4fv(sky.at('stars'),s.stars);gl.drawArrays(gl.TRIANGLES,0,3);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);eye.use();gl.uniform1i(eye.at('sky'),0);for(const name of ['blur','time','air','slew','open'])gl.uniform1f(eye.at(name),s[name]);gl.uniform1f(eye.at('pixel'),2/size);gl.drawArrays(gl.TRIANGLES,0,3);
 },dispose(){gl.getExtension('WEBGL_lose_context')?.loseContext();}};
}
function fieldStars(target,position){const out=new Float32Array(96).fill(9);if(target.kind<3)return out;const near=[];for(const [,ra,dec,mag,bv]of starCatalog){const p=projectPlate(ra,dec,position.ra,position.dec);if(p){const x=p[0]*180/Math.PI,y=-p[1]*180/Math.PI;if(Math.hypot(x,y)<target.fields[0]*1.6)near.push([x,y,mag,bv??0]);}}near.sort((a,b)=>a[2]-b[2]).slice(0,24).forEach((s,i)=>out.set(s,i*4));return out;}
function build(){
 dialog=document.createElement('dialog');dialog.id='telescope-view';dialog.setAttribute('aria-labelledby','scope-name');
 dialog.innerHTML=`<canvas aria-label="망원경으로 본 모습"></canvas>
 <div class="scope-words"><h2 id="scope-name"></h2><p class="scope-place"></p><p class="scope-note" aria-live="polite"></p></div>
 <div class="scope-hands"><label for="scope-focus">초점<input id="scope-focus" type="range" min="0" max="1" step=".002"></label><button type="button" class="scope-power"></button></div>
 <div class="scope-list" role="group" aria-label="볼 천체"></div><button type="button" class="scope-close">눈 떼기</button>`;
 document.body.append(dialog);const $=s=>dialog.querySelector(s),canvas=$('canvas'),slider=$('#scope-focus'),note=$('.scope-note'),power=$('.scope-power');
 const s={target:telescopeTargets[0],field:1,time:0,phase:0,tilt:0,moons:[0,0,0,0],stars:new Float32Array(96).fill(9),pan:[0,0],blur:0,air:1,slew:0,open:0};
 let frame=0,start=0,moved=0,sharp=false,near=0,drag=null;
 const chips=telescopeTargets.map(target=>{const b=document.createElement('button');b.type='button';b.onclick=()=>choose(target);$('.scope-list').append(b);return b;});
 const still=()=>document.body.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches;
 function chipState(){telescopeTargets.forEach((t,i)=>{chips[i].textContent=t.name;chips[i].classList.toggle('seen',seen.has(t.id));chips[i].setAttribute('aria-pressed',String(t===s.target));if(seen.has(t.id))chips[i].setAttribute('aria-label',t.name+', 관측함');});}
 function magnify(value){near=value;power.textContent=near?'넓게 보기':'크게 보기';}
 function choose(target){
  const ms=serverNow();s.target=target;s.phase=lunarPhase(ms).phase;s.tilt=ringTilt(ms);s.moons=galileanMoons(ms);s.stars=fieldStars(target,targetPosition(target,ms));s.pan=[0,0];magnify(target.kind===1||target.kind===2?1:0);s.field=target.fields[near];
  // Every new target arrives out of focus, always on the far side of the last turn.
  slider.value=target.focus>.5?.12:.9;sharp=false;moved=performance.now();$('#scope-name').textContent=target.name;$('.scope-place').textContent=place(target,ms);note.textContent='초점을 천천히 돌려 또렷하게 맞춰 보세요.';chipState();window.labSound?.('scope-slew');
 }
 function focused(){sharp=true;note.textContent=s.target.fullNote&&Math.abs(s.phase-.5)<.09?s.target.fullNote:s.target.note;window.labSound?.('scope-focus');if(!seen.has(s.target.id)){seen.add(s.target.id);try{localStorage.setItem(key,JSON.stringify([...seen]));}catch{}chipState();}}
 function tick(now){
  if(!dialog.open)return;frame=requestAnimationFrame(tick);const quiet=still(),k=quiet?1:.09;s.time=quiet?0:(now-start)/1000;s.open=quiet?1:Math.min(1,1-Math.pow(1-Math.min(1,(now-start)/900),3));s.air=quiet?0:1;s.slew=quiet?0:Math.max(0,1-(now-moved)/1150)**2;s.field+=(s.target.fields[near]-s.field)*k;const error=focusError(+slider.value,s.target);s.blur=error<.018?0:Math.min(.17,(error-.018)*.3);
  if(!sharp&&error<.018&&s.slew===0)focused();view.draw(s);
 }
 const limit=()=>{const reach=s.target.kind===0&&near?.55:.35;for(const i of [0,1])s.pan[i]=Math.max(-reach,Math.min(reach,s.pan[i]));};
 slider.oninput=()=>{if(!sharp)window.labSound?.('scope-turn');else if(focusError(+slider.value,s.target)>.05)sharp=false;};
 power.onclick=()=>{magnify(near?0:1);if(!near)s.pan=[0,0];};
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
 canvas.onpointermove=e=>{if(!drag)return;const w=canvas.clientWidth/2;s.pan[0]-=(e.clientX-drag[0])/w;s.pan[1]+=(e.clientY-drag[1])/w;drag=[e.clientX,e.clientY];limit();};
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
 canvas.addEventListener('wheel',e=>{e.preventDefault();slider.value=+slider.value+Math.sign(e.deltaY)*.008;slider.oninput();},{passive:false});
 $('.scope-close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{cancelAnimationFrame(frame);view?.dispose();view=null;canvas.replaceWith(canvas.cloneNode());dialog.remove();dialog=null;document.body.classList.remove('quiz-open');window.dispatchEvent(new Event('lab:close'));window.labSound?.('cup-down');});
 return{open(){try{view=createView(canvas);}catch(error){console.error(error);view=null;}if(!view){dialog.remove();dialog=null;window.labToast?.('이 기기에서는 망원경 화면을 열 수 없어요.');return false;}
  document.exitPointerLock?.();dialog.showModal();document.body.classList.add('quiz-open');start=performance.now();const ms=serverNow();choose([...telescopeTargets].filter(t=>t.kind<3||!seen.has(t.id)).find(t=>targetAltitude(t,ms,site)>12)||telescopeTargets[0]);frame=requestAnimationFrame(tick);return true;}};
}
export function openTelescope(){if(dialog)return false;return build().open();}
