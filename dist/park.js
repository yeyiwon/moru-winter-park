import {createLake} from './lake.js';
import {createHorizonRange} from './horizon-range.js';
import {festivalLight} from './show-reflection.js';
import {fourFrames} from './four.js';
import {winterStays} from './winter-stays.js';
import {tide} from './moon-tide.js';
import {bathLanterns} from './bath-lanterns.js';
import {fireworkConfig} from './firework-score.js';
import {createSkiCamera} from './ski-camera.js';
import {createSkiHud} from './ski-hud.js';
import {starlitRun} from './starlit-run.js';
import {velvet} from './nap.js';
import {dressPlaza} from './plaza-evening.js';
import {serverNow} from './server-clock.js';
import {createLuminousLoading} from './luminous-loading.js';
import {createWinterFireworks} from './winter-fireworks.js';
import {onsenEntrances} from './onsen-layout.js';
import {createLightingThemeManager} from './lighting-theme.js';
import './world-settings.js';
import {interiorDoors,museumGalleries} from './district-layout.js';
import {createCameraTransition,cameraDefaults,createCameraPolicy,smoothCameraAngle,followCameraHeight,cameraSubjectFocus,cameraOrbitPosition,cameraOrbitFocus,constrainCameraFocusToRoom,constrainCameraToRoom,constrainCameraToTerrain,clearSkiCameraTerrain} from './camera-policy.js';
import {createNavigationClient} from './navigation-client.js';
import {createFrameMetrics} from './frame-metrics.js';
import {disposeOwnedScene} from './scene-resources.js';
import {createSimulationClock} from './simulation-clock.js';
import {createPlayerState} from './player-state.js';
import {createLocalLights} from './local-lights.js';
import {createShadowCasterCulling,steadyShadowTarget} from './shadow-casters.js';
import {createRenderBudget,projectedCharacterHeight} from './render-budget.js';
import {treeLayout,treeOrnamentPoint} from './tree-layout.js';
import {skiStarts as snowGates,alpineShift} from './resort-layout.js';
import {createCameraClearance} from './camera-clearance.js';
import {createGlowPass} from './glow-pass.js';
import {createFantasyVFX} from './fantasy-vfx.js';
import {buildInteriors} from './interior-world.js';
import {interiorRooms,interiorAt,interiorInteractions} from './interior-layout.js';
import {surfaceAt} from './audio-world.js';
import {createTouchControls,createMouseLook,createLookSettings,createHudIdle,createRotateHint,lookScale,clampLookDelta,worldInputBlocked,isTextInput} from './game-input.js';
import {createActivityReactions} from './activity-reactions.js';
import {createParkGuides} from './park-guides.js';
import {createMoveMarker} from './move-marker.js';
import {createPreviewOrbit} from './preview-orbit.js';
import {createLabelLayout} from './world-labels.js';
import {createSkiTrails} from './ski-trails.js';
import {createOrnamentPreviews} from './ornament-preview.js';
import {createSharedTree} from './shared-tree.js';
import {createFootprints} from './footprints.js';
import {createWinterSky} from './winter-sky.js';
import {createWinterExperience} from './winter-experience.js';
import {pickSharedSeat} from './ride-seats.js';
import {nearestCameraSurface} from './camera-raycast.js';
import {createVisitors} from './visitors.js';
import * as T from './vendor/three.module.js';
import {moveVector,moveOnGround,approachVelocity,canStandAt} from './movement.js?v=winter27';
import {findPath} from './navigation.js?v=winter27';
import {rooms,islands,islandAt,surfaceHeight} from './world-layout.js';
import {createCompanion} from './companion.js?v=winter27';
import {buildWorldAsync} from './themepark-world.js?v=winter27';
import {createDiscoveryGate} from './discovery.js';
import {reuseStillMatrices,skipInvisibleDetail} from './render-savings.js';
const canvas=document.querySelector('#park-canvas'),status=document.querySelector('#park-status');
function compactRenderer(){return innerWidth<650||matchMedia('(pointer: coarse)').matches;}
let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch{document.body.classList.add('no-webgl');window.labLoading?.error('3D 화면을 사용할 수 없습니다.');status.textContent='3D 화면을 사용할 수 없습니다. 바로 학습하기는 계속 이용할 수 있어요.';}
if(renderer){
await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<650?1.25:1.5));renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.info.autoReset=false;
// A lamp whose falloff has reached zero still paid for its whole BRDF on every pixel; three.js does not skip it.
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );','getPointLightInfo( pointLight, geometryPosition, directLight );\n\t\tif ( directLight.visible ) {').replace('RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t}','RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t\t}\n\t}');
reuseStillMatrices();skipInvisibleDetail();
const scene=new T.Scene();scene.background=new T.Color('#34304b');scene.fog=new T.Fog('#8b9aaa',150,2600);const camera=new T.PerspectiveCamera(cameraDefaults.fov,innerWidth/innerHeight,.1,9000);
const hemi=new T.HemisphereLight('#fff1e8','#697d74',1.5);scene.add(hemi);const moon=new T.DirectionalLight('#f4e7ff',2.1);moon.position.set(-13,25,12);moon.castShadow=true;moon.shadow.mapSize.set(compactRenderer()?1024:2048,compactRenderer()?1024:2048);Object.assign(moon.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:210});moon.shadow.normalBias=.04;moon.shadow.bias=-.0002;scene.add(moon,moon.target);const fill=new T.DirectionalLight('#ffe6c8',.8);fill.position.set(15,5,20);scene.add(fill);
const world=await buildWorldAsync(scene),lightingTheme=createLightingThemeManager(scene);window.labLoading?.complete('world');world.winter.destinations.push(...[{id:'view-park',name:'놀이공원 전망',x:-34,z:26,kind:'photo',view:{distance:14,yaw:-1.0,pitch:.17}},{id:'view-mountain',name:'설산 전망',x:-15,z:-146+alpineShift,kind:'photo',view:{distance:14,yaw:.2,pitch:.1}},{id:'view-tree',name:'트리 전망',x:treeLayout.x-14,z:treeLayout.z+21,kind:'photo',view:{distance:16,yaw:-.55,pitch:.06}}]);

world.experiment({kind:'bridge',key:true,lantern:false});const companion=createCompanion({world:true}),fluff=companion.group;fluff.position.set(0,.95,24);fluff.rotation.y=-.15;scene.add(fluff);const updatePile=velvet(companion);dressPlaza(scene);
const lake=createLake(scene),horizonRange=createHorizonRange(scene),winterSky=createWinterSky(scene,hemi,moon,fill,world),visitors=createVisitors(scene,{rideChair:world.winter.rideChair,occluders:()=>activeInterior?interiors.occluders:world.occluders});
const exteriorVisibility=new Map();const exteriorNodes=scene.children.filter(o=>![hemi,moon,moon.target,fill,fluff].includes(o));const interiors=buildInteriors(scene,{lazy:true,onLoad:root=>localLights.register(root),onRelease:root=>{cameraClearance.reset();localLights.unregister(root);}});window.labLoading?.complete('interiors');let activeInterior=null,transitioning=false,returnPosition=null;const roomFade=document.createElement('div');roomFade.id='room-transition';roomFade.setAttribute('aria-hidden','true');roomFade.setAttribute('role','status');document.body.append(roomFade);const roomLoader=createLuminousLoading(roomFade);window.labInterior=null;
const experience=createWinterExperience(world.winter,companion,(id,show=true)=>window.travelToPlace(id,show));window.labWinter=world.winter;window.dispatchEvent(new Event('lab:winter-ready'));
const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;const gc=glowCanvas.getContext('2d'),gradient=gc.createRadialGradient(32,32,3,32,32,32);gradient.addColorStop(0,'#141627ad');gradient.addColorStop(.48,'#18233c46');gradient.addColorStop(1,'#00000000');gc.fillStyle=gradient;gc.fillRect(0,0,64,64);
const shadow=new T.Mesh(new T.PlaneGeometry(2.2,1.8),new T.MeshBasicMaterial({map:new T.CanvasTexture(glowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.105;scene.add(shadow);
// The resolved app preference honors an explicit full-motion choice on every OS.
let still=()=>document.body.classList.contains('still'),paused=()=>transitioning||worldInputBlocked();
const cameraPolicy=createCameraPolicy(),cameraTransition=createCameraTransition();
let target=new T.Vector3(fluff.position.x,fluff.position.y+cameraDefaults.focusHeight,fluff.position.z),yaw=cameraDefaults.yaw,pitch=cameraDefaults.pitch,distance=cameraDefaults.distance,route=[],destination=null,phase=0,velocity=new T.Vector2(),jump=0,jumpVelocity=0,land=0,time=0,nearby=null,regionTimer,region='';
const keys=new Set(),directions={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]},joy=new T.Vector2(),gate=createDiscoveryGate(750);let shown=null;
const navigation=createNavigationClient(findPath),physics=createSimulationClock(),playerState=createPlayerState();let simulationView=null;
let running=false;function clear(){window.labAudio?.stopFootsteps?.();navigation.cancel();physics.reset();simulationView=null;playerState.reset();running=false;keys.clear();joy.set(0,0);route=[];destination=null;velocity.set(0,0);}
document.addEventListener('focusin',event=>{if(isTextInput(event.target)&&event.target.id!=='chat-input')clear();});window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);window.addEventListener('lab:open',()=>{clear();window.dismissParkDiscovery();});window.addEventListener('lab:pause',clear);window.addEventListener('lab:close',clear);
function startJump(){if(!paused()&&experience.rides.mode==='ski'){window.dispatchEvent(new Event('lab:ski-jump'));window.labSound?.('jump');return;}if(!paused()&&!experience.active&&playerState.canJump()&&jump===0&&jumpVelocity===0){jumpVelocity=4.6;window.labSound?.('jump');}}
window.addEventListener('keydown',e=>{if(paused()||e.metaKey||e.ctrlKey||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)||e.target.isContentEditable)return;if(e.code==='ShiftLeft'||e.code==='ShiftRight')running=true;if(directions[e.code]){e.preventDefault();keys.add(e.code);route=[];navigation.cancel();}if(e.code==='Space'&&!e.target.closest?.('button,a,summary,[role=button]')){e.preventDefault();startJump();}});window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='ShiftLeft'||e.code==='ShiftRight')running=false;});
const joystick=document.querySelector('#joystick');
joystick.querySelectorAll('button').forEach(b=>b.onclick=e=>{if(e.detail)return;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[b.dataset.move];const v=moveVector(...d,yaw);moveTo(fluff.position.x+v.x*1.5,fluff.position.z+v.z*1.5);});
const plane=new T.Plane(new T.Vector3(0,1,0),-.15),point=new T.Vector3(),ray=new T.Raycaster();let pointer=null,lastX=0,lastY=0,dragged=0;
function tapSeat(e){
 if(paused()||experience.active&&!['bench','dining'].includes(window.labRideReservation?.kind))return false;
 const bounds=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-bounds.left)/bounds.width*2-1,-(e.clientY-bounds.top)/bounds.height*2+1),camera);
 const chosen=pickSharedSeat(ray.ray,fluff.position,activeInterior||'outdoors');if(!chosen)return false;
 // Exact chair hit planes never bypass a wall. The existing triangle BVH avoids
 // a second renderer or per-frame picking pass; work happens only on this tap.
 ray.far=chosen.distance+.1;let blocked=false;
 for(const object of activeInterior?interiors.occluders:world.occluders){let visible=true;for(let p=object;p;p=p.parent)if(!p.visible){visible=false;break;}if(!visible)continue;const materials=Array.isArray(object.material)?object.material:[object.material];if(materials.every(m=>m.isShaderMaterial||m.opacity<.1))continue;const hit=nearestCameraSurface(object,ray);if(hit&&hit.distance<chosen.distance-.9){blocked=true;break;}}
 ray.far=Infinity;if(blocked)return false;clear();void experience.selectSeat(chosen.placeId,chosen.seat);return true;
}
// Returns true when the tap was spent on a seat, ornament, fixture or route.
// travel:false (mouse look) keeps nearby interactions and never walks anywhere.
function tapWorld(e,{travel=true}={}){
 pointer=null;if(tapSeat(e))return true;if(paused())return false;
 const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);
 const go=(x,z)=>{if(travel)moveTo(x,z);return travel;};
 if(activeInterior){const floor=new T.Plane(new T.Vector3(0,1,0),-surfaceHeight(fluff.position.x,fluff.position.z));return ray.ray.intersectPlane(floor,point)?go(point.x,point.z):false;}
 if(sharedTree.readAt(ray))return true;
 const fixtureHit=ray.intersectObjects(world.interactive.concat(world.winter.treeTargets),false)[0];
 if(fixtureHit){
  const hit=fixtureHit.object.userData;
  if(!hit.winter){if(hit.action==='sound')window.openSoundExperiment?.();else window.openWorldExperiment?.();return true;}
  if(hit.action==='tree'&&window.treeDecorationActive?.()){window.placeTreeDecoration(fixtureHit.point);return true;}
  const bath=hit.action==='onsen'?onsenEntrances[hit.activity||'bath']:null,p=bath?{id:'onsen',...bath.access}:world.winter.destinations.find(p=>p.id===hit.action);
  if(!p)return false;
  if(p.id==='tree'?Math.hypot(fluff.position.x-treeLayout.x,fluff.position.z-treeLayout.z)<30:Math.hypot(p.x-fluff.position.x,p.z-fluff.position.z)<5){experience.show(p.id,hit.activity);return true;}
  return go(p.x,p.z);
 }
 if(ray.intersectObject(fluff,true).length){if(experience.useHeldItem())return true;if(travel)startJump();return travel;}
 const fixture=world.markers.find(m=>ray.intersectObject(m.root,true).length);
 if(fixture)return go(fixture.door.x,fixture.door.z);
 return ray.ray.intersectPlane(plane,point)?go(point.x,point.z):false;
}
let lookStorage=null;try{lookStorage=localStorage;}catch{}
const lookSettings=createLookSettings({storage:lookStorage,finePointer:matchMedia('(hover: hover) and (pointer: fine)').matches}),mouseLookOwnsClicks=()=>lookSettings.mode==='mouse'&&canvas.dataset.mouseDrag!=='true';
const touchControls=createTouchControls({canvas,joystick,jumpButton:document.querySelector('#jump-button'),brakeButton:document.querySelector('#brake-button'),runButton:document.querySelector('#run-button'),locked:paused,onMove:(x,y)=>{joy.set(x,y);if(x||y){route=[];navigation.cancel();}},onOrbit:(dx,dy)=>orbitCamera(dx,dy),onZoom:zoomCamera,onTap:e=>{tapWorld(e);},onJump:startJump,mouseTap:()=>!mouseLookOwnsClicks()});
// Manual turns reach the screen in the frame they arrive; only automatic
// view changes (ski heading, rooms, tree framing) keep their eased follow.
function orbitCamera(dx,dy,source='drag'){interruptTreeCamera();const scale=lookScale(source,lookSettings.sensitivity),turned=cameraPolicy.orbit(clampLookDelta(dx)*scale,clampLookDelta(dy)*scale,yaw);yaw+=turned.yaw;pitch+=turned.pitch;}
// Mouse look turns the view without a held button. While the cursor is free a
// click still uses a nearby seat, ornament or fixture; anything else captures
// the cursor. Travel stays on WASD so a look click never walks the visitor away.
const mouseLook=createMouseLook({canvas,status,locked:paused,enabled:()=>lookSettings.mode==='mouse',onOrbit:(dx,dy)=>orbitCamera(dx,dy,'mouse'),onTap:(point,{locked})=>!locked&&tapWorld(point,{travel:false})});
let lookHintShown=false;document.addEventListener('pointerlockchange',()=>{if(lookHintShown||!mouseLook.active)return;lookHintShown=true;window.labToast?.('마우스로 둘러보기 · Esc로 커서 해제');});
const lookModeControl=document.querySelector('#look-mode'),lookSensitivityControl=document.querySelector('#look-sensitivity'),lookSensitivityValue=document.querySelector('#look-sensitivity-value');
function showLookSettings(){if(lookModeControl){lookModeControl.value=lookSettings.mode;lookModeControl.dispatchEvent(new Event('lab:select-sync'));}if(lookSensitivityControl)lookSensitivityControl.value=lookSettings.sensitivity;if(lookSensitivityValue)lookSensitivityValue.textContent=lookSettings.sensitivity+'%';}
createHudIdle();
lookModeControl?.addEventListener('change',e=>{lookSettings.setMode(e.target.value);showLookSettings();});lookSensitivityControl?.addEventListener('input',e=>{lookSettings.setSensitivity(e.target.value);showLookSettings();});showLookSettings();
function zoomCamera(amount){interruptTreeCamera();cameraPolicy.zoom(amount,distance);}
// From behind, the guest's own back hides the meal: look across the counter instead. Dragging still turns the view.
window.addEventListener('lab:dining-view',()=>{if(activeInterior==='ryokan')cameraPolicy.adopt({yaw:2.28,pitch:.2,distance:8})});
window.addEventListener('frost:aim',e=>{if(activeInterior==='museum')cameraPolicy.adopt(e.detail)});
window.resetWinterCamera=()=>{cameraPolicy.reset();endTreeFrame();backgroundDirty=true;};
window.addEventListener('lab:camera-reset',()=>window.resetWinterCamera());
window.addEventListener('keydown',event=>{
 if(event.code!=='KeyR'||event.repeat||event.isComposing||event.metaKey||event.ctrlKey||event.altKey||event.defaultPrevented||paused()||document.querySelector('dialog[open]:not([data-nonmodal])')||event.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
 event.preventDefault();window.resetWinterCamera();
});
window.getWinterCameraState=()=>({...cameraPolicy.snapshot(),rendered:{yaw,pitch,distance,fov:camera.fov},focus:{x:target.x,y:target.y,z:target.z},eye:{x:camera.position.x,y:camera.position.y,z:camera.position.z},aim:{x:orbitFocus.x,y:orbitFocus.y,z:orbitFocus.z}});
const moveMarker=createMoveMarker(scene);
function ripple(x,z){moveMarker.show(x,surfaceHeight(x,z),z);}
async function moveTo(x,z){if(experience.active&&!experience.wake())return;route=[];destination=null;velocity.set(0,0);const next=await navigation.request({x:fluff.position.x,z:fluff.position.z},{x,z});if(!next)return;if(!next.length){status.textContent='그곳에는 길이 없습니다. 산책로를 눌러 주세요.';return;}route=next;destination=route.at(-1);ripple(destination.x,destination.z);window.labSound?.('move');}
window.travelToIsland=id=>{const island=islands.find(r=>r.id===id);if(!island||island.hidden)return;experience.cancel();setInterior(null);placePlayer(island.spawn,Math.atan2(island.x-island.spawn.x,island.z-island.spawn.z));window.dismissParkDiscovery();ripple(island.spawn.x,island.spawn.z);window.labSound?.('travel');document.body.classList.add('has-walked');};
function publishPlayerPose(){window.labPlayerState={x:fluff.position.x,y:fluff.position.y,z:fluff.position.z,yaw:fluff.rotation.y,mode:'',speed:0};}
function setInterior(id){if(id!=='ryokan')fill.position.set(15,5,20);{const view=moon.shadow.camera,size=id==='ryokan'?28:48;if(view.right!==size){view.left=view.bottom=-size;view.right=view.top=size;view.updateProjectionMatrix();}shadowElapsed=Infinity;}cameraClearance.reset();cameraPolicy.setContext(id);if(id&&!activeInterior)for(const o of exteriorNodes)exteriorVisibility.set(o,o.visible);const leaving=activeInterior&&!id;activeInterior=id;window.labInterior=id;interiors.setActive(id);for(const o of exteriorNodes){if(id)o.visible=false;else if(leaving)o.visible=exteriorVisibility.get(o)??true;}document.body.classList.toggle('inside-room',!!id);window.dispatchEvent(new Event('lab:interior-change'));}
function placePlayer(p,yawValue){endTreeFrame(false);cameraTransition.cancel();cameraClearance.reset();clear();jump=jumpVelocity=0;fluff.position.set(p.x,.86+surfaceHeight(p.x,p.z),p.z);fluff.rotation.y=yawValue;publishPlayerPose();cameraPolicy.setMode('',yaw);snapCameraToPlayer();}
// Compiling is not enough: the driver builds each pipeline on the first draw, which froze the opening bursts.
// Draw one hidden frame with every show object on, while the loading cover is still up.
async function warmScene(){const roots=[fireworks.root,fireworks.castle.root],kept=[];for(const root of roots)root.traverse(o=>{kept.push([o,o.visible,o.frustumCulled,o.count]);o.visible=true;o.frustumCulled=false;if(o.isInstancedMesh)o.count=Math.max(1,o.count);});
 scene.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.transparent&&m.side===T.DoubleSide)m.forceSinglePass=true;});
 try{if(glowPass){await glowPass.prepare(scene,camera);const {quality,samples,ultra}=renderBudget.settings;
  // Pipelines are built per sample count, so draw the emergency level once too, or stepping down to it would freeze.
  if(renderBudget.mode==='auto'&&!warmScene.done){warmScene.done=true;glowPass.setQuality(quality,{samples:samples?0:2,ultra});glowPass.render(scene,camera);glowPass.setQuality(quality,{samples,ultra});}glowPass.render(scene,camera);}else await renderer.compileAsync?.(scene,camera);}finally{for(const [o,visible,culled,count]of kept){o.visible=visible;o.frustumCulled=culled;if(o.isInstancedMesh)o.count=count;}roots.forEach(o=>o.visible=false);}}
async function transitionRoom(change,name='겨울 공원'){if(transitioning)return;transitioning=true;document.body.classList.add('room-transitioning');clear();experience.cancel();roomFade.setAttribute('aria-label',name+' 준비 중');roomLoader.start();roomFade.setAttribute('aria-hidden','false');roomFade.classList.add('active');try{
 // Give the overlay a paint before building an uncached room; no invented progress/delay.
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));await change();
 // Hidden show shaders are prepared with the world, avoiding a first-burst compile stall.
await warmScene();transitioning=false;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 }catch(e){status.textContent=e.message;window.labToast?.(e.message);}finally{roomLoader.stop();roomFade.classList.remove('active');roomFade.setAttribute('aria-hidden','true');document.body.classList.remove('room-transitioning');transitioning=false;window.dispatchEvent(new Event('lab:close'));}}
window.enterInterior=id=>{const room=interiorRooms[id],door=interiorDoors[id];if(!room||!door||activeInterior)return;if(window.worldContentEnabled?.(id)===false){status.textContent='지금은 점검 중입니다.';return;}if(Math.hypot(fluff.position.x-door.x,fluff.position.z-door.z)>6){window.labToast?.('입구에 가까이 와 주세요.');return;}return transitionRoom(async()=>{interiors.ensure(id);const approved=await window.changeWinterRegion(id);returnPosition={x:door.x,z:door.z};window.labInteriorExit=returnPosition;setInterior(id);placePlayer(approved.position,approved.yaw);},room.name);};
// Exhibit feedback belongs to the object; opening a card never takes over the user's camera.
window.addEventListener('lab:exhibit-focus',e=>{if(activeInterior==='museum')interiors.react(e.detail,time);});
window.addEventListener('lab:exhibit-correct',e=>{interiors.react(e.detail,time);const g=museumGalleries.find(g=>g.id===e.detail);if(g&&!document.body.classList.contains('reduce-flash')&&!still())fantasy.burst({x:600+g.x,y:3.5,z:g.z,kind:'correct',color:g.color,strength:.7});});
window.addEventListener('lab:puzzle-turn',e=>interiors.puzzle(e.detail));
window.exitInterior=()=>{if(!activeInterior)return;return transitionRoom(async()=>{const approved=await window.changeWinterRegion('outdoors');setInterior(null);placePlayer(approved.position,approved.yaw);});};

window.travelToPlace=(id,show=true)=>{const p=world.winter.destinations.find(p=>p.id===id);if(!p)return;experience.cancel();setInterior(null);if(p.region==='ski'&&p.view)cameraPolicy.adopt(p.view);placePlayer(p,Math.PI);document.body.classList.add('has-walked');window.dismissParkDiscovery();if(show)experience.show(id);};
window.dismissParkDiscovery=()=>{gate.dismiss();shown=null;window.showParkDiscovery?.(null);};window.parkCelebrate=()=>{land=.5;window.labSound?.('correct');};window.parkNearbyCategory=()=>nearby?.id;
window.addEventListener('lab:simulation',e=>world.experiment(e.detail));window.addEventListener('lab:content-ready',()=>{shown=null;gate.update(null,performance.now());});
let lightColor=new T.Color('#ffd5a1'),brightness=1;function appearance(o){companion.customize(o);if(!window.labDraftAppearance)portrait?.customize(o);lightColor.set(o.light||'#ffd5a1');brightness=(o.brightness||100)/100;lightingTheme.set(lightColor,brightness);}window.addEventListener('lab:appearance',e=>appearance(e.detail));
let portrait=null,portraitRenderer,portraitScene,portraitCamera,portraitOrbit,portraitWidth=0,portraitHeight=0;
function ensurePortrait(){if(portraitRenderer)return;try{const pc=document.querySelector('#fluff-preview');portraitRenderer=new T.WebGLRenderer({canvas:pc,antialias:true,alpha:true});portraitRenderer.setPixelRatio(2);portraitRenderer.outputColorSpace=T.SRGBColorSpace;portraitRenderer.toneMapping=T.ACESFilmicToneMapping;portraitScene=new T.Scene();portraitScene.background=null;portraitCamera=new T.PerspectiveCamera(32,1,.1,10);portraitCamera.position.set(0,.05,3.8);portraitCamera.lookAt(0,0,0);portrait=createCompanion();portraitScene.add(portrait.group);portraitScene.add(new T.HemisphereLight('#fff5eb','#6b7285',2));const key=new T.DirectionalLight('#fff0dd',2.5);key.position.set(-3,4,4);portraitScene.add(key);portraitOrbit=createPreviewOrbit(pc);}catch{document.querySelector('#fluff-preview').hidden=true;}portrait?.customize(window.labDraftAppearance||window.labAppearance||{});}

window.addEventListener('lab:preview-appearance',e=>portrait?.customize(e.detail));
window.addEventListener('lab:preview-front',()=>portraitOrbit?.reset());
appearance(window.labAppearance||{});
let prev=performance.now();const frameMetrics=createFrameMetrics(renderer);window.labPerformance=frameMetrics;
const trial=new URL(performance.getEntriesByType('navigation')[0]?.name||location.href).searchParams.get('run');
let trialOpened=false;
window.startSnowRun=gear=>{
 if(activeInterior||!['ski','board'].includes(gear)||!window.labSocialJoined)return;
 const gate=snowGates.find(g=>g.id==='easy');
 experience.cancel();cameraPolicy.reset();placePlayer(gate,0);window.dismissParkDiscovery?.();
 experience.proximity(gate.x,gate.z);experience.practice(gear);
};
const booth=fourFrames(canvas,fluff,camera,visitors);
const stays=winterStays({scene,companion,updatePile,experience,renderer,clear,placePlayer,cameraPolicy,still});
window.enterWinterLodge=stays.enter;
const skiHud=createSkiHud({restart:()=>window.restartSnowRun?.()});
// Back to the gate of the run being skied, or of the one just finished.
window.restartSnowRun=()=>{const run=experience.lastRun;if(!run||activeInterior||experience.rides.mode&&experience.rides.mode!=='ski')return;experience.cancel();placePlayer(run,0);experience.proximity(run.x,run.z);experience.again();};
window.addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!paused()&&!document.querySelector('#ski-again').hidden&&!e.target.closest?.('input,textarea,select,[contenteditable=true]')){e.preventDefault();window.restartSnowRun();}});
// Joining clears the query from the address, so read the URL this page was opened with.
if(new URL(performance.getEntriesByType?.('navigation')[0]?.name||location.href).searchParams.get('tune')==='ski')import('./ski-tuning.js').then(m=>m.createSkiTuningPanel());
let rideBefore={};
// Sounds follow state changes, so they stay in step with the physics at any frame rate.
function skiFeedback(ride){
 const now=ride||{},was=rideBefore;rideBefore={air:now.air,boost:now.boost,crash:now.crash,charge:now.charge};
 window.labSkiSound?.({active:now.mode==='ski',speed:now.speed,lean:now.lean,brake:now.brake,drift:now.drift,air:now.air});skiHud.update(ride,ride?.best);
 if(now.mode!=='ski')return;
 if(was.air>0&&!now.air)window.labSound?.('ski-land',{gain:now.impact});if(now.crash&&!was.crash)window.labSound?.('ski-crash');
 if(now.charge>(was.charge||0))window.labSound?.('ski-charge',{tier:now.charge});if(now.boost>(was.boost||0)+.2)window.labSound?.('ski-boost');
}
const runStars=starlitRun(scene);
let tideStart=null;
window.localPalaceLights=()=>tideStart!==null;
window.togglePalaceLights=()=>{
 if(tideStart!==null){tideStart=null;return false}
 const live=window.labFireworks;
 if(privateShow||live&&['scheduled','playing'].includes(live.state)&&serverNow()<(live.endsAt??live.startsAt+fireworkConfig.duration*1000)){
  window.labToast?.('불꽃 공연이 끝난 뒤 일반 광장에서 시작해 주세요.');return false
 }
 tideStart=serverNow();return true
};
 const privateShow=new URL(performance.getEntriesByType('navigation')[0]?.name||location.href).searchParams.get('preview')==='fireworks';
let rehearsal=null;
const fireworks=createWinterFireworks(scene,{light:fill}),fantasy=createFantasyVFX(scene),glowPass=renderer.getDrawingBufferSize?createGlowPass(renderer):null;
const updateLanterns=bathLanterns(scene);
window.addEventListener('lab:vfx',e=>{if(document.body.classList.contains('reduce-flash')&&['correct','wrong'].includes(e.detail?.kind))return;const p=window.labPlayerState;if(p)fantasy.burst({...p,...e.detail});});
const parkGuides=createParkGuides(scene);
const qualityControl=document.querySelector('#vfx-quality');let renderMode='auto';try{renderMode=localStorage.getItem('winter-render-mode')||(localStorage.getItem('winter-vfx-quality')==='low'?'low':'auto');}catch{}
const renderBudget=createRenderBudget({pixelRatio:devicePixelRatio,mobile:compactRenderer(),mode:renderMode}),localLights=createLocalLights(scene,{limit:compactRenderer()?4:6}),shadowCasters=createShadowCasterCulling(scene,moon);let shadowElapsed=Infinity,backgroundDirty=true;
function applyRenderBudget(){backgroundDirty=true;const settings=renderBudget.settings;document.documentElement.dataset.renderQuality=settings.quality;if(moon.shadow.mapSize.x!==settings.shadowSize){moon.shadow.map?.dispose();moon.shadow.map=null;moon.shadow.mapSize.set(settings.shadowSize,settings.shadowSize);}parkGuides.setQuality(settings.quality);fantasy.setQuality(settings.quality);fireworks.setQuality(settings.quality);glowPass?.setQuality(settings.quality,{samples:settings.samples,ultra:settings.ultra});lake.setQuality(settings.quality,settings.ultra);interiors.setQuality(settings.quality);world.winter.setQuality?.(settings.quality);world.setQuality?.(settings.quality);winterSky.setQuality?.(settings.ultra?'ultra':settings.quality);renderer.setPixelRatio(settings.pixelRatio);renderer.setSize(innerWidth,innerHeight,false);shadowElapsed=Infinity;if(qualityControl)qualityControl.value=renderBudget.mode;try{localStorage.setItem('winter-render-mode',renderBudget.mode);localStorage.setItem('winter-vfx-quality',settings.quality);}catch{}}
renderBudget.setMode(renderMode);applyRenderBudget();qualityControl?.addEventListener('change',()=>{renderBudget.setMode(qualityControl.value);applyRenderBudget();});
const reactions=createActivityReactions(scene);
const skiTrails=createSkiTrails(scene),footprints=createFootprints(scene),sharedTree=createSharedTree(scene,fantasy),ornamentPreviews=createOrnamentPreviews(renderer,sharedTree.ornaments);localLights.register(scene);
window.addEventListener('lab:interaction-end',()=>{touchControls.setMode('');});
window.addEventListener('lab:stand',e=>{if(e.detail?.position){const p=e.detail.position;fluff.position.set(p.x,.86+surfaceHeight(p.x,p.z),p.z);}if(!canStandAt(fluff.position.x,fluff.position.z)){let found=false;for(let r=.4;r<=3&&!found;r+=.3)for(let a=0;a<Math.PI*2;a+=Math.PI/8){const x=fluff.position.x+Math.sin(a)*r,z=fluff.position.z+Math.cos(a)*r;if(canStandAt(x,z)){fluff.position.x=x;fluff.position.z=z;found=true;break;}}}publishPlayerPose();});
const selfLabel=document.querySelector('#self-label'),bubble=document.querySelector('#self-bubble'),selfLayout=createLabelLayout(selfLabel);
const treeCameraOccluders=world.occluders.filter(o=>!o.userData.treeFraming);
const cameraClearance=createCameraClearance(),screen=new T.Vector3(),soundForward=new T.Vector3(),cameraAim=new T.Vector3(),orbitFocus=new T.Vector3(),rideFocusPrevious=new T.Vector3();let followingRide='',frameServerTime=serverNow();let nextRegionCheck=0,nextProximityCheck=0,interiorPrefetch=null;let frame=0,wasPaused=false,cameraRideMode='';
const skiCamera=createSkiCamera(cameraDefaults.fov);
function positionCamera(mode='',dt=0){
 if(activeInterior)constrainCameraFocusToRoom(target,interiorRooms[activeInterior]);
 cameraOrbitFocus(target,{pitch,distance},orbitFocus);if(mode==='ski'){orbitFocus.x+=Math.cos(yaw)*skiCamera.state.x;orbitFocus.z-=Math.sin(yaw)*skiCamera.state.x;orbitFocus.y+=skiCamera.state.y;}
 if(activeInterior)constrainCameraFocusToRoom(orbitFocus,interiorRooms[activeInterior]);
 cameraOrbitPosition(orbitFocus,{yaw,pitch,distance},camera.position);
 if(activeInterior)constrainCameraToRoom(orbitFocus,camera.position,interiorRooms[activeInterior]);
 else if(mode==='ski'||mode==='summit'||!mode&&target.z< -300)clearSkiCameraTerrain(orbitFocus,camera.position,surfaceHeight);
 else constrainCameraToTerrain(orbitFocus,camera.position,surfaceHeight,8);
 scene.updateMatrixWorld();
 cameraClearance.update(camera,orbitFocus,activeInterior?interiors.occluders:wishShot||cameraTransition.active?treeCameraOccluders:world.occluders.concat(world.winter.rideOccluders||[]),dt,{mode:activeInterior||(wishShot||cameraTransition.active?'tree':mode)||'walk',maxRecoverySpeed:wishShot||cameraTransition.active?24:3.5,minDistance:mode==='ferris'?4:['carousel','lift'].includes(mode)?4.2:2.5});
 if(activeInterior)interiors.setCamera(camera.position,camera,renderer.getPixelRatio());
 camera.up.set(0,1,0);camera.lookAt(orbitFocus);if(mode==='ski'&&skiCamera.state.roll)camera.rotateZ(skiCamera.state.roll);
}
function snapCameraToPlayer(){
 cameraSubjectFocus(fluff.position,{groundY:.86+surfaceHeight(fluff.position.x,fluff.position.z),interior:!!activeInterior},target);
 const view=cameraPolicy.view({mode:'',renderedYaw:yaw});yaw=view.yaw;pitch=view.pitch;distance=view.distance;positionCamera('',0);
}
function simulatePlayer(dt){
 let ix=joy.x,iz=joy.y;for(const k of keys){ix+=directions[k]?.[0]||0;iz+=directions[k]?.[1]||0;}let input=moveVector(ix,iz,yaw),speed=(running||touchControls.sprinting)?8:4.3;if(!ix&&!iz&&route.length){let p=route[0],d=Math.hypot(p.x-fluff.position.x,p.z-fluff.position.z);if(d<.18){route.shift();p=route[0];}if(p){d=Math.hypot(p.x-fluff.position.x,p.z-fluff.position.z);input={x:(p.x-fluff.position.x)/d,z:(p.z-fluff.position.z)/d};speed=Math.min(4.3,d*7);}else{destination=null;velocity.set(0,0);}}
 const eased=approachVelocity({x:velocity.x,z:velocity.y},{x:input.x*speed,z:input.z*speed},dt);velocity.set(eased.x,eased.z);const ride=experience.update(dt,{steer:ix,throttle:-iz,drift:running||touchControls.sprinting||touchControls.braking,handbrake:touchControls.braking,push:iz<-.25||iz<.25&&joy.lengthSq()>.02,brake:iz>.25,x:input.x,z:input.z,running:running||touchControls.sprinting},frameServerTime),before={x:fluff.position.x,z:fluff.position.z},next=ride||moveOnGround(before,{x:velocity.x,z:velocity.y},dt),travel=Math.hypot(next.x-before.x,next.z-before.z),walking=travel>.001&&(!ride||ride.mode==='summit'||ride.walking);fluff.position.x=next.x;fluff.position.z=next.z;
 if(walking){phase+=travel*5.4;const facing=Math.atan2(velocity.x,velocity.y),diff=Math.atan2(Math.sin(facing-fluff.rotation.y),Math.cos(facing-fluff.rotation.y));fluff.rotation.y+=diff*(1-Math.exp(-dt*10));document.body.classList.add('has-walked');if(!jump&&!jumpVelocity&&Math.floor(phase/Math.PI)!==Math.floor((phase-travel*5.4)/Math.PI))window.labSound?.('step',{surface:surfaceAt(next.x,next.z,ride?.mode),running:running||touchControls.sprinting});}
 if(!walking||jump||jumpVelocity)window.labAudio?.stopFootsteps?.();
 if(!ride&&experience.facing!==null){const angle=experience.facing-fluff.rotation.y;fluff.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*8));}
 if(jumpVelocity||jump){jumpVelocity-=13*dt;jump+=jumpVelocity*dt;if(jump<0){jump=0;jumpVelocity=0;land=1;window.labSound?.('jump-land',{surface:surfaceAt(next.x,next.z,ride?.mode)});}}
 land=Math.max(0,land-dt*4.2);fluff.position.y=ride?ride.y:.86+surfaceHeight(next.x,next.z)+jump;
 if(cameraRideMode&&!ride?.mode)velocity.set(0,0);if(ride)fluff.rotation.y=ride.yaw;
 cameraRideMode=ride?.mode||'';cameraPolicy.setMode(cameraRideMode,yaw);
 touchControls.setMode(cameraRideMode==='bath'&&!activeInterior?'wade':cameraRideMode);window.labPlayerState={x:fluff.position.x,y:fluff.position.y,z:fluff.position.z,yaw:fluff.rotation.y,mode:ride?.mode||'',lean:ride?.lean||0,tilt:ride?.tilt||0,brake:!!ride?.brake,air:ride?.air||0,speed:ride?.speed||travel/Math.max(dt,.001),gesture:experience.gesture,heldItem:experience.heldItem,balloonTone:experience.balloonTone,balloonStyle:experience.balloonStyle,roast:experience.roast};playerState.update({mode:ride?.mode,jump,moving:walking,running:running||touchControls.sprinting,gesture:experience.focusGesture,room:activeInterior});if(ride&&ride.mode!=='summit'){jump=jumpVelocity=0;}const gaze=destination?destination.x-next.x:velocity.x;
 return{ride,next,walking,travel,gaze};
}
window.addEventListener('lab:onsen-start',()=>{clear();jump=jumpVelocity=0;});
window.addEventListener('lab:onsen-end',clear);
let wishShot=null,treeCameraSession=null;
function frameTree(){
 if(activeInterior||treeCameraSession)return;
 treeCameraSession=true;
 if(still())return;
 cameraTransition.begin(target,{yaw,pitch,distance});
 // Fit the real canopy above the compact decoration dock, keeping the player's
 // viewing side. The same orbit control remains available throughout editing.
 wishShot={aim:new T.Vector3(treeLayout.x,15.2,treeLayout.z)};
 const aspect=innerWidth/innerHeight,halfFov=Math.tan(cameraDefaults.fov*Math.PI/360);
 cameraPolicy.beginTree({yaw,pitch:.10,distance:Math.max(17/(halfFov*.78),10.5/(halfFov*aspect*.88))});clear();
}
function endTreeFrame(restore=true){if(!restore||still())cameraTransition.cancel();if(treeCameraSession&&restore&&!still())cameraTransition.begin(target,{yaw,pitch,distance});wishShot=null;treeCameraSession=null;cameraPolicy.endTree();}
function interruptTreeCamera(){if(!cameraTransition.active)return;if(wishShot){cameraPolicy.beginTree({yaw,pitch,distance});wishShot.aim.copy(target);}cameraTransition.cancel();}
window.addEventListener('lab:tree-open',frameTree);
window.addEventListener('lab:tree-frame',frameTree);
// Arriving ornaments leave the editing view alone; only closing the dock ends it.
window.addEventListener('lab:wish-submitted',()=>{
 if(!wishShot)return;
 cameraTransition.cancel();
 // Hold the visible distance, including collision recovery, not the wider goal.
 distance=camera.position.distanceTo(orbitFocus);
 cameraPolicy.beginTree({yaw,pitch,distance});wishShot.aim.copy(target);
});
window.addEventListener('lab:tree-closed',e=>endTreeFrame(e.detail?.restore!==false));
window.addEventListener('lab:room',()=>{endTreeFrame(false);});
window.addEventListener('lab:session-ended',()=>{experience.cancel();clear();endTreeFrame(false);});
let animationFrame;function animate(now){animationFrame=requestAnimationFrame(animate);const raw=now-prev;prev=now;if(document.hidden)return;frameServerTime=serverNow();
 // A callback queued before synchronous world construction can carry an older timestamp.
 const dt=Math.max(0,Math.min(.05,raw/1000)),isPaused=frame>0&&transitioning;time+=isPaused?0:dt;
 if(stays.draw(dt,time)){booth.hide();if(renderBudget.sample(raw,now))applyRenderBudget();return;}
 // Only room transitions suspend the visible world; panels own input, not time.
 // Resizing clears the drawing buffer even during that transition.
 if(isPaused&&backgroundDirty){if(glowPass)glowPass.render(scene,camera,{mist:activeInterior?0:1});else renderer.render(scene,camera);backgroundDirty=false;}
 // Audio always follows the shared clock, including room transitions.
 window.labAudio?.show?.(window.labFireworks,serverNow());
 ornamentPreviews.update();
 if(isPaused&&!window.labPreviewVisible){physics.reset();wasPaused=true;return;}
 if(!isPaused){frameMetrics.begin();if(activeInterior)interiors.update(time,still());else world.update(time,still(),frameServerTime);let travelled=0;
  // Typing owns the controls, but ongoing motion and shared seats keep advancing.
  // Shared seats are sampled every display frame, including 90/120 Hz frames
  // with no 60 Hz physics step; their cabin uses this exact server timestamp.
  if(['lift','ferris','carousel'].includes(cameraRideMode)){physics.reset();simulationView=simulatePlayer(dt);travelled=simulationView.travel;}
  else physics.advance(dt,step=>{simulationView=simulatePlayer(step);travelled+=simulationView.travel;});
  if(!simulationView)simulationView=simulatePlayer(0);const {ride,next,walking,gaze}=simulationView,travel=travelled;
  // Animate the final simulated pose once per display frame, even after catch-up steps.
  companion.pose({phase,walking,time,room:activeInterior,mode:ride?.walking?'':ride?.mode,diningStartedAt:ride?.diningStartedAt,diningNow:serverNow(),lean:ride?.lean,cross:ride?.cross,tilt:(ride?.tilt||0)+(ride?.crash>0&&!still()?2*Math.PI*T.MathUtils.smootherstep(1-ride.crash/.8,0,.8):0),speed:ride?.speed??window.labPlayerState.speed,brake:ride?.brake,gesture:experience.gesture||(!ride&&!walking&&!experience.heldItem?booth.gesture:''),photoPose:!ride&&!walking&&!experience.heldItem&&!experience.gesture?booth.gesture:'',heldItem:experience.heldItem,balloonTone:experience.balloonTone,balloonStyle:experience.balloonStyle,roast:experience.roast,landing:ride?.landing??land,still:still(),look:still()?0:Math.max(-.02,Math.min(.02,gaze*.005))});updatePile();shadow.visible=!['bath','sauna','lie','tea','dining'].includes(ride?.mode)&&!(ride?.air>.3);shadow.position.set(next.x,surfaceHeight(next.x,next.z)+.015,next.z);shadow.scale.setScalar(1-jump*.12);shadow.material.opacity=1-jump*.3;
 const skiing=ride?.mode==='ski',heading=ride?.course??ride?.heading??ride?.yaw??0;
 cameraSubjectFocus(fluff.position,{groundY:.86+surfaceHeight(next.x,next.z),mode:ride?.mode,view:ride?.view,heading,interior:!!activeInterior},cameraAim);
 if(wishShot){if(walking||ride||still())endTreeFrame();else cameraAim.copy(wishShot.aim);}
 // Carry the camera with the vehicle before easing the user's view.
 // Chasing a moving seat with independent horizontal/vertical lag looked like sway.
 const followMode=['lift','ferris','carousel'].includes(ride?.mode)?ride.mode:'';
 if(followMode&&followingRide===followMode){target.x+=cameraAim.x-rideFocusPrevious.x;target.y+=cameraAim.y-rideFocusPrevious.y;target.z+=cameraAim.z-rideFocusPrevious.z;}
 followingRide=followMode;rideFocusPrevious.copy(cameraAim);
 const chase=skiCamera.update(ride,dt,still(),skiing?Math.atan((surfaceHeight(next.x,next.z)-surfaceHeight(next.x+Math.sin(heading)*26,next.z+Math.cos(heading)*26))/26):0),view={...cameraPolicy.view({mode:ride?.mode,heading:heading+chase.yaw,renderedYaw:yaw,settle:dt})},followBlend=1-Math.exp(-dt*9);
 if(skiing){view.distance*=chase.distance;view.pitch+=chase.pitch;}if(Math.abs(camera.fov-chase.fov)>.01){camera.fov=chase.fov;camera.updateProjectionMatrix();}
 if(cameraTransition.step(cameraAim,view,dt)){target.copy(cameraAim);yaw=view.yaw;pitch=view.pitch;distance=view.distance;}else{
 for(const axis of ['x','z']){const change=(cameraAim[axis]-target[axis])*followBlend;target[axis]+=wishShot?T.MathUtils.clamp(change,-dt*14,dt*14):change;}
 target.y=wishShot?target.y+T.MathUtils.clamp((cameraAim.y-target.y)*(1-Math.exp(-dt*4)),-dt*10,dt*10):followCameraHeight(target.y,cameraAim.y,dt,ride?.mode);
 if(!ride&&!wishShot)target.y=Math.max(target.y,surfaceHeight(target.x,target.z)+.7);
 yaw=smoothCameraAngle(yaw,view.yaw,dt,{automatic:view.automaticYaw});
 pitch+=T.MathUtils.clamp((view.pitch-pitch)*(1-Math.exp(-dt*9)),-dt*.8,dt*.8);
 distance+=T.MathUtils.clamp((view.distance-distance)*(1-Math.exp(-dt*7)),-dt*(wishShot?16:8),dt*(wishShot?16:8));
 }
 positionCamera(ride?.mode,dt);
 camera.getWorldDirection(soundForward);window.labAudio?.updateWorld({...window.labPlayerState,speed:ride?.speed||0,lean:ride?.lean,brake:ride?.brake},{x:camera.position.x,y:camera.position.y,z:camera.position.z,fx:soundForward.x,fy:soundForward.y,fz:soundForward.z});

 frame++;
 steadyShadowTarget(target,96/moon.shadow.mapSize.x,moon.target.position);moon.position.set(moon.target.position.x-40,moon.target.position.y+70,moon.target.position.z+40);winterSky.duck(fireworks.active,time);winterSky.update(time,still(),target,brightness,false,camera.position);lightingTheme.update(dt);const mountainAtmosphere=T.MathUtils.smoothstep(-next.z,80,400);const plazaAir=1-T.MathUtils.smoothstep(Math.hypot(next.x,next.z-12),32,74);scene.fog.near=130+55*mountainAtmosphere-119*plazaAir;scene.fog.far=500+2650*mountainAtmosphere-342*plazaAir;if(activeInterior){scene.background.set(activeInterior==='ryokan'?'#292921':'#152b2b');scene.fog.color.copy(scene.background);scene.fog.near=50;scene.fog.far=110;hemi.intensity=activeInterior==='ryokan'?.36:1.2;moon.intensity=activeInterior==='ryokan'?.12:.55;fill.intensity=activeInterior==='ryokan'?.18:.45;
  // Visual revision: indoors the moon never reached the floor, so nothing was grounded. Reuse the one
  // shadow-casting light as a warm overhead key fixed to the room (no new light, no extra shadow pass).
  if(activeInterior==='ryokan'){const room=interiors.rooms.ryokan.root.position;moon.position.set(room.x-8,room.y+24,room.z-14);moon.target.position.copy(room);moon.color.set('#ffe2c4');moon.intensity=.85;hemi.intensity=.24;
   // The fill becomes cold daylight from the window wall, so warm lantern light has something to play against.
   fill.position.set(-20,7,5);fill.color.set('#a9c8ff');fill.intensity=.34;}}
 stays.update(ride,activeInterior,time);updateLanterns(activeInterior);runStars(ride,time,still(),activeInterior,fantasy);
 skiFeedback(ride);skiTrails.update({quality:renderBudget.settings.quality,x:next.x,z:next.z,yaw:fluff.rotation.y,speed:ride?.speed||0,lean:ride?.lean||0,brake:ride?.brake,course:ride?.course,drift:ride?.drift,charge:ride?.charge,boost:ride?.boost,crash:ride?.crash,impact:ride?.impact,gear:companion.gear,air:ride?.air||0,active:skiing,time,dt,still:still()});sharedTree.update(next.x,next.z,time,still());reactions.update({gesture:experience.gesture,mode:ride?.mode,x:next.x,y:fluff.position.y,z:next.z,yaw:fluff.rotation.y,time,dt,still:still()});parkGuides.update(time,still(),next,{interior:!!activeInterior,blocked:paused()||fireworks.active||!!window.treeDecorationActive?.()});if(!activeInterior)parkGuides.clearSightline(camera.position,fluff.position);footprints.update(time,still()||!!activeInterior);if(walking&&!jump&&!activeInterior)footprints.walk(next.x,next.z,fluff.rotation.y,travel,time,still());moveMarker.update(dt,still());
 camera.updateMatrixWorld();companion.setViewDetail(projectedCharacterHeight(camera,fluff.position,innerHeight)*(compactRenderer()?1.08:1.32));
 if(!bubble.hidden){const remaining=Number(bubble.dataset.until)-performance.now();bubble.style.opacity=String(Math.max(0,Math.min(1,remaining/700)));if(remaining<=0)bubble.hidden=true;}screen.copy(fluff.position).add(new T.Vector3(0,companion.nameHeight??1.05,0)).project(camera);selfLabel.hidden=screen.z>1||screen.z< -1||!document.querySelector('#self-name').textContent;const ownScreen=selfLayout.fit((screen.x*.5+.5)*innerWidth,(-screen.y*.5+.5)*innerHeight-6,innerWidth,innerHeight);selfLabel.style.transform=`translate(${ownScreen.x}px,${ownScreen.y}px) translate(-50%,-100%)`;const selfBounds=selfLabel.hidden?null:ownScreen.bounds;visitors.update(dt,time,camera,selfBounds,frameServerTime);
 if(now>=nextProximityCheck){experience.proximity(next.x,next.z);nextProximityCheck=now+100;}const hint=experience.anchor,prompt=document.querySelector('#place-card');if(hint&&!prompt.hidden)prompt.style.visibility='visible';
 const close=experience.active||!prompt.hidden||window.treeDecorationActive?.()?null:world.markers.reduce((best,r)=>{const d=Math.hypot(next.x-r.door.x,next.z-r.door.z);return d<2.8&&(!best||d<best.d)?{r,d}:best;},null);nearby=close?.r||null;const eligible=gate.update(nearby?.id||null,now);if(eligible!==shown){shown=eligible;window.showParkDiscovery?.(eligible?{...nearby,cat:nearby.id}:null);}
 if(nearby){screen.set(nearby.door.x,2.2,nearby.door.z).project(camera);const card=document.querySelector('#discovery-card');card.style.setProperty('--anchor-x',T.MathUtils.clamp((screen.x*.5+.5)*innerWidth,165,innerWidth-165)+'px');card.style.setProperty('--anchor-y',T.MathUtils.clamp((-screen.y*.5+.5)*innerHeight-45,135,innerHeight-150)+'px');}
 if(now>=nextRegionCheck){nextRegionCheck=now+1000;const door=world.winter.destinations.find(p=>p.id==='sauna'),near=door&&Math.hypot(next.x-door.x,next.z-door.z)<38;interiors.maintain(now,near);if(near&&!interiors.rooms.ryokan&&!interiorPrefetch){const prepare=()=>{interiorPrefetch=null;interiors.ensure('ryokan');};interiorPrefetch=window.requestIdleCallback?window.requestIdleCallback(prepare,{timeout:1500}):setTimeout(prepare,0);}}
 const currentIsland=islandAt(next.x,next.z)?.id;if(currentIsland&&region!==currentIsland){region=currentIsland;window.dispatchEvent(new CustomEvent('lab:region',{detail:region}));}
 if(!trialOpened&&trial&&window.labSocialJoined&&!document.querySelector('#world-loading')?.getClientRects().length){
  trialOpened=true;
  if(trial==='cabin')queueMicrotask(stays.enter);else if(trial==='bath')queueMicrotask(stays.soak);else if(trial==='lights'){
   if(window.togglePalaceLights())cameraPolicy.adopt({yaw:0,pitch:-.32,distance:14});
  }else if(['ski','board'].includes(trial))window.startSnowRun(trial);
  else if(['museum','ryokan','stars'].includes(trial)&&!activeInterior){
    const destination=trial==='stars'?'museum':trial;
    placePlayer(interiorDoors[destination],0);window.dismissParkDiscovery?.();
    // Allow the ordinary presence update to publish the new door position.
    setTimeout(async()=>{
     if(activeInterior||transitioning)return;
     await window.enterInterior(destination);
     if(trial==='stars'&&activeInterior==='museum'){
      const station=interiorInteractions.find(p=>p.id==='observatory-quiz');
      placePlayer(station,0);experience.proximity(station.x,station.z);
     }
    },900);
  }
 }
 const liveShow=window.labFireworks;
 const booked=liveShow&&['scheduled','playing'].includes(liveShow.state)&&serverNow()<(liveShow.endsAt??liveShow.startsAt+fireworkConfig.duration*1000);
 if(privateShow&&!rehearsal&&window.labSocialJoined&&!activeInterior&&!document.querySelector('#world-loading:not([hidden])')?.getClientRects().length&&!booked){
   fireworks.setShow(null);
   rehearsal={id:'rehearsal',seed:148,state:'playing',startsAt:serverNow()};
   cameraPolicy.adopt({yaw:0,pitch:-.51,distance:17});
 }
 if(rehearsal&&booked){fireworks.setShow(null);rehearsal=null}
 fireworks.setShow(rehearsal||liveShow,!!rehearsal);fireworks.update(serverNow(),{still:still(),reduceFlash:document.body.classList.contains('reduce-flash'),interior:!!activeInterior,listener:camera.position,pixelRatio:renderer.getPixelRatio()});
 tide.tideAmount.value=0;
 if(tideStart!==null&&!activeInterior&&!booked&&!rehearsal&&Math.hypot(next.x,next.z+14)<95){
  const calm=still()||document.body.classList.contains('reduce-flash');
  const age=(serverNow()-tideStart)/1000;
  tide.tideAge.value=calm?21:age%48;
  tide.tideAmount.value=Math.min(1,Math.max(0,age/2))*(calm?.42:renderBudget.settings.quality==='low'?.7:1);
  tide.tideFeet.value.set(next.x,next.z);
  fireworks.castle.update(calm?21:5+age%48,{active:true,still:calm,quality:renderBudget.settings.quality,duration:74});
 }
 if(rehearsal&&fireworks.active&&!still()&&!document.body.classList.contains('reduce-flash')){
  const age=(serverNow()-rehearsal.startsAt)/1000;
  tide.tideAge.value=age*.65;tide.tideFeet.value.set(next.x,next.z);
  tide.tideAmount.value=.34*Math.min(1,age/3,Math.max(0,(74-age)/5));
 }
 fantasy.update({time,dt,still:still(),reduceFlash:document.body.classList.contains('reduce-flash'),camera,peers:visitors.effectStates(),player:{...window.labPlayerState,id:'self',speed:window.labPlayerState.speed||Math.hypot(velocity.x,velocity.y),jump,accessory:window.labAppearance?.accessory,emote:experience.gesture}});
 localLights.update(dt,camera,target);shadowElapsed+=dt;if(shadowElapsed>=renderBudget.settings.shadowInterval){shadowCasters.update(camera,time,330);renderer.shadowMap.needsUpdate=true;shadowElapsed=0;}renderer.info.reset?.();if(!activeInterior&&!window.labWorldCovered)winterSky.prepare(renderer);lake.update(time,still(),festivalLight.value,camera.position);
 // The guide map hides the whole view: the world keeps its time, rides included, but draws nothing until it is seen again.
 if(!window.labWorldCovered){if(glowPass)glowPass.render(scene,camera,{mist:activeInterior?0:1});else renderer.render(scene,camera);}booth.frame();backgroundDirty=false;window.labLoading?.complete('frame',canvas);frameMetrics.end(wasPaused?0:raw,now);if(!wasPaused&&frame>10&&renderBudget.sample(raw,now,glowPass?.gpuMs??null))applyRenderBudget();wasPaused=false;
 }
 if(window.labPreviewVisible)ensurePortrait();
 if(window.labPreviewVisible&&portraitRenderer){const c=document.querySelector('#fluff-preview');if(portraitWidth!==c.clientWidth||portraitHeight!==c.clientHeight){portraitWidth=c.clientWidth;portraitHeight=c.clientHeight;portraitRenderer.setSize(Math.max(1,portraitWidth),Math.max(1,portraitHeight),false);portraitCamera.aspect=Math.max(1,portraitWidth)/Math.max(1,portraitHeight);portraitCamera.updateProjectionMatrix();}const orbit=portraitOrbit.update(dt,still());portrait.pose({time:now/1000,still:still()});portrait.group.rotation.set(orbit.pitch,orbit.angle,0);const displayHeight=portrait.displayHeight??portrait.nameHeight,center=(displayHeight-.85)/2;portraitCamera.position.set(0,center,Math.max(3.8,Math.max((displayHeight+.95)/2,(portrait.gear==='none'?.93:1.3)/portraitCamera.aspect)/Math.tan(16*Math.PI/180)*1.15));portraitCamera.lookAt(0,center,0);portraitRenderer.render(portraitScene,portraitCamera);}

}
function resize(){if(document.body.classList.contains('chat-typing'))return;const w=innerWidth,h=innerHeight;renderBudget.viewport(devicePixelRatio,compactRenderer());applyRenderBudget();camera.aspect=w/h;camera.fov=cameraDefaults.fov;camera.updateProjectionMatrix();}
resize();snapCameraToPlayer();
// Compile available programs while the lightweight loading animation is still visible.
// Hidden show shaders are prepared with the world, avoiding a first-burst compile stall.
await warmScene();
window.addEventListener('resize',resize);window.addEventListener('lab:viewport-restored',resize);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();window.labLoading?.error('3D 화면을 사용할 수 없습니다.');status.textContent='3D 화면 연결이 끊겼습니다. 학습은 계속할 수 있어요. 새로고침하면 화면을 다시 엽니다.';document.body.classList.add('no-webgl');});status.textContent=mouseLookOwnsClicks()?'WASD로 이동하고, 화면을 클릭하면 마우스로 둘러볼 수 있어요.':'WASD 또는 터치로 이동하고, 화면을 잡아 돌려 둘러보세요.';document.body.classList.add('world-ready');{const element=document.querySelector('#rotate-hint');let hintStorage=null;try{hintStorage=sessionStorage;}catch{}if(element)createRotateHint({element,portrait:matchMedia('(orientation: portrait)'),coarse:matchMedia('(pointer: coarse)').matches,storage:hintStorage});}window.labCameraReady=true;window.dispatchEvent(new Event('lab:camera-ready'));animationFrame=requestAnimationFrame(animate);
window.addEventListener('pagehide',event=>{if(event.persisted)return;window.labCameraReady=false;cancelAnimationFrame(animationFrame);if(interiorPrefetch){if(window.cancelIdleCallback)window.cancelIdleCallback(interiorPrefetch);else clearTimeout(interiorPrefetch);}navigation.dispose();selfLayout.dispose();frameMetrics.dispose();touchControls.dispose?.();visitors.dispose?.();ornamentPreviews.dispose();sharedTree.dispose?.();cameraClearance.reset();localLights.dispose();interiors.dispose();parkGuides.dispose();glowPass?.dispose();fireworks.dispose();roomLoader.dispose();world.winter.mountainTerrain?.dispose();companion.dispose();portrait?.dispose();disposeOwnedScene(scene);if(portraitScene)disposeOwnedScene(portraitScene);portraitRenderer?.dispose();renderer.dispose();},{once:false});
}
