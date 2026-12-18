import * as T from './vendor/three.module.js';
import {buildLodge,snowfall} from './lodge.js';
import {createRetreatAtmosphere} from './retreat-atmosphere.js';
import {spaToWorld} from './spa-transform.js';
import {onsenEntrances} from './onsen-layout.js';
export function winterStays({scene,companion,updatePile,experience,renderer,clear,placePlayer,cameraPolicy,still}){
 const hero=companion.group,basin=onsenEntrances.bath,center=spaToWorld(basin);
 const steam=new T.Group();scene.add(steam);steam.position.set(center.x,.15,center.z);steam.visible=false;
 const snow=snowfall(steam,22,20,14,0,1050);
 const mist=createRetreatAtmosphere(steam,{name:'hot-spring',vapour:[
  {x:0,y:0,z:0,rx:7,rz:6,rise:2.9,size:3.55,count:198,opacity:.31},
  {x:-2,y:0,z:1,rx:4,rz:4,rise:1.28,size:2,count:68,opacity:.21}]});
 const cocoa=hero.getObjectByName('tea-cup'),topping=new T.Group();cocoa.add(topping);topping.visible=false;
 const cream=new T.MeshStandardMaterial({color:0xffebcb});
 for(let i=0;i<3;i++){const m=new T.Mesh(new T.CylinderGeometry(.034,.034,.04,9),cream);m.position.set(.055*Math.cos(2.1*i),.084,.055*Math.sin(2.1*i));m.rotation.z=i*.21;topping.add(m)}
 let lodge,saved,elapsed=0,sip=-10,close=0,guide=false;
 const style=document.createElement('style');style.textContent=`
 body.at-hearth>:not(#park-canvas):not(#hearth-controls):not(script):not(style){visibility:hidden!important}
 `;document.head.append(style);
 const bar=document.createElement('div');bar.id='hearth-controls';bar.hidden=true;document.body.append(bar);
 function button(parent,name,fn){const b=document.createElement('button');b.textContent=name;b.onclick=fn;parent.append(b);return b}
 const cabin=button(document.querySelector('#ride-hud'),'산장 들르기',enter),bath=button(document.body,'눈 내리는 노천탕',async()=>{
  if(window.labInterior==='ryokan')await window.exitInterior();
  if(!window.labInterior)soak()
 });
 bath.id='bath-entry';
 for(const b of [cabin,bath]){b.className='stay-entry';b.hidden=true}
 const drink=button(bar,'코코아 한 모금',()=>{sip=elapsed;window.labSound?.('drink')});
 button(bar,'밖으로',leave);
 function enter(){
  if(saved||window.labInterior)return;
  lodge??=buildLodge();
  saved={pos:hero.position.clone(),rotation:hero.rotation.clone(),gear:experience.rides.mode==='ski'?experience.rides.equipment:companion.gear};
  clear();document.exitPointerLock?.();window.labAudio?.ski({active:false,immediate:true});
  elapsed=0;sip=-10;close=0;bar.hidden=false;document.body.classList.add('at-hearth');lodge.room.add(hero);
  topping.visible=true;cocoa.scale.setScalar(1.13);companion.equip('none');companion.setViewDetail(420);window.labSound?.('sliding-door')
 }
 function leave(){
  if(!saved)return;
  topping.visible=false;cocoa.scale.setScalar(1);scene.add(hero);hero.position.copy(saved.pos);hero.rotation.copy(saved.rotation);companion.equip(saved.gear);
  bar.hidden=true;document.body.classList.remove('at-hearth');saved=null;clear();window.labSound?.('sliding-door')
 }
 for(const type of ['pointerdown','mousedown','click','wheel','touchstart']){
  window.addEventListener(type,e=>{if(saved&&e.target===renderer.domElement)e.stopImmediatePropagation()},true)
 }
 window.addEventListener('keydown',e=>{if(!saved)return;if(e.key==='Escape')leave();if(!['Enter','Tab',' '].includes(e.key))e.stopImmediatePropagation()},true);
 window.addEventListener('lab:session-ended',leave);
 function soak(){
  experience.cancel();placePlayer(basin.access,0);window.dismissParkDiscovery?.();
  experience.proximity(basin.access.x,basin.access.z);experience.bathe();
  cameraPolicy.adopt({yaw:1.05,pitch:.32,distance:8.5})
 }
 return {enter,soak,update(ride,room,t){
  guide=!!ride?.guided&&ride.mode==='ski';cabin.hidden=!guide;bath.hidden=room!=='ryokan';
  steam.visible=!room&&hero.position.distanceTo(steam.position)<36;
  if(steam.visible){mist.update(t*1.45,still());if(!still())snow.value=t}
 },draw(dt,time){
  if(!saved)return false;
  elapsed+=dt;const calm=still(),u=calm?1:T.MathUtils.smoothstep(elapsed,0,1.55),age=elapsed-sip;
  drink.disabled=u<1||age<2.9;drink.textContent=age<2.9?'따뜻해…':'코코아 한 모금';
  close+=((age<2.5&&!calm?1:0)-close)*(1-Math.exp(-dt*3.3));
  hero.position.set(.86,.86+u*.37,.44+2.88*(1-u));hero.rotation.set(0,Math.PI*(1-u)-.28*u,0);
  companion.pose({time,phase:elapsed*9,walking:u<1,mode:u===1?'rest':'',room:'lodge',heldItem:u===1?'cocoa':'',gesture:age<2.85?'drink':'',still:calm});
  updatePile();const size=renderer.domElement;lodge.render(time,size.width/size.height,calm,close);
  renderer.info.reset();renderer.render(lodge.room,lodge.cam);return true
 }}
}
