// User intent is kept separate from collision clearance and temporary framing.
// v67 outdoor view: low enough to keep the horizon, sky and landmarks in frame,
// aimed just above the visitor's head. Rooms keep their v44 framing and focus.
export const cameraDefaults=Object.freeze({yaw:.33,pitch:.22,distance:11,fov:55,focusHeight:1.3,interiorFocusHeight:.45,interiorYaw:.5,interiorPitch:.65,interiorDistance:15});
export const observatoryCameraDefaults=Object.freeze({yaw:-Math.PI/2,pitch:-.16,distance:12});
// From beside the cabin, across the wheel plane: castle, plaza and lake open up behind the riders
// and the neighbouring cabins (6.9 m along the rim) never cross the viewing ray.
export const ferrisPanorama=Object.freeze({yaw:-.80,pitch:.22,distance:11});
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const angleDelta=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

// A temporary composition must move its focus and lens together. Independent
// easing made the view pivot around the tree while the zoom was still catching up.
export function createCameraTransition(){
 let from=null,elapsed=0;
 return{
  get active(){return !!from;},
  begin(focus,view){from={focus:{...focus},view:{...view}};elapsed=0;},
  cancel(){from=null;},
  step(focus,view,dt){
   if(!from)return false;
   elapsed+=Math.max(0,dt);const t=Math.min(1,elapsed/2),blend=t*t*t*(t*(t*6-15)+10);
   for(const key of ['x','y','z'])focus[key]=from.focus[key]+(focus[key]-from.focus[key])*blend;
   for(const key of ['pitch','distance'])view[key]=from.view[key]+(view[key]-from.view[key])*blend;
   view.yaw=from.view.yaw+angleDelta(view.yaw,from.view.yaw)*blend;
   if(t===1)from=null;
   return true;
  }
 };
}

export function createCameraPolicy(){
 let requested={yaw:cameraDefaults.yaw,pitch:cameraDefaults.pitch,distance:cameraDefaults.distance},manualYaw=false,context=null,outside=null,mode='',skiAuto=false,treeOffset=0,treeView=null,treeSaved=null,revision=0,rideManual=false,idle=0,settled=false;
 const indoorViews=new Map(),resolved={...cameraDefaults,automaticYaw:false};
 const copy=()=>({view:{...requested},manualYaw});
 function restore(saved){requested={...saved.view};manualYaw=saved.manualYaw;}
 function endTree(){if(treeSaved)restore(treeSaved);treeSaved=null;treeOffset=0;treeView=null;}
 function setMode(next,renderedYaw=requested.yaw){
  next=next||'';if(next===mode)return;
  // An automatic ski heading becomes the neutral viewing side on dismount.
  // Explicit user yaw is never rewritten by an activity transition.
  if(mode==='ski'&&skiAuto&&(!manualYaw||settled)&&Number.isFinite(renderedYaw))requested.yaw=renderedYaw;
  mode=next;idle=0;settled=false;rideManual=false;skiAuto=mode==='ski'&&!manualYaw;
 }
 // The first drag continues from the authored ride view instead of jumping back to the walking one.
 function adoptRideView(){if(rideManual||mode!=='carousel'&&mode!=='ferris')return;if(mode==='ferris')requested={...ferrisPanorama};else{requested.distance=Math.max(24,requested.distance);requested.pitch=Math.min(.16,requested.pitch);}rideManual=true;}
 return {
  restoreView(saved){requested={yaw:saved.yaw,pitch:saved.pitch,distance:saved.distance};manualYaw=saved.manualYaw;skiAuto=mode==='ski'&&!manualYaw;revision++;},
  adopt(view){requested={yaw:view.yaw,pitch:clamp(view.pitch,context==='museum'?-1.42:-.95,1.08),distance:clamp(view.distance,8,500)};manualYaw=true;skiAuto=false;rideManual=true;revision++;},
  // Returns the angle this call applied, measured from the view that was on
  // screen, so the caller can turn the rendered camera in the same frame.
  orbit(dx,dy,renderedYaw=requested.yaw){
   if(!Number.isFinite(dx)||!Number.isFinite(dy))return{yaw:0,pitch:0};adoptRideView();
   if(treeView){requested={...requested,...treeView};treeView=null;treeOffset=0;}
   if(dx)idle=0;if(dx&&skiAuto)requested.yaw=renderedYaw;
   const fromYaw=requested.yaw,fromPitch=requested.pitch;
   if(dx){manualYaw=true;skiAuto=false;requested.yaw-=dx*.004;}
   requested.pitch=clamp(requested.pitch+dy*.003,context==='museum'?-1.42:-.95,1.08);revision++;
   return{yaw:requested.yaw-fromYaw,pitch:requested.pitch-fromPitch};
  },
  zoom(amount,renderedDistance){
   if(!Number.isFinite(amount))return;adoptRideView();
   if(treeView){requested={...requested,...treeView};treeView=null;treeOffset=0;}
   if(treeOffset){requested.distance=Number.isFinite(renderedDistance)?renderedDistance:requested.distance+treeOffset;treeOffset=0;}
   requested.distance=clamp(requested.distance+amount,context?5.5:8,context?24:Math.max(64,requested.distance));revision++;
  },
  reset(){treeSaved=null;requested=context==='museum'?{...observatoryCameraDefaults}:{yaw:context?cameraDefaults.interiorYaw:cameraDefaults.yaw,pitch:context?cameraDefaults.interiorPitch:cameraDefaults.pitch,distance:context?cameraDefaults.interiorDistance:cameraDefaults.distance};manualYaw=false;rideManual=false;skiAuto=mode==='ski';treeOffset=0;treeView=null;revision++;},
  setContext(next){
   next=next||null;if(next===context)return;endTree();
   if(context)indoorViews.set(context,copy());else outside=copy();
   if(next){const saved=indoorViews.get(next);if(saved)restore(saved);else{requested=next==='museum'?{...observatoryCameraDefaults}:{yaw:cameraDefaults.interiorYaw,pitch:cameraDefaults.interiorPitch,distance:cameraDefaults.interiorDistance};manualYaw=false;}}
   else if(outside){restore(outside);outside=null;}
   context=next;mode='';rideManual=false;skiAuto=false;treeOffset=0;treeView=null;
  },
  setMode,
  beginTree(framing){if(!context){if(!treeSaved)treeSaved=copy();if(framing)treeView={yaw:framing.yaw,pitch:framing.pitch,distance:clamp(framing.distance,8,64)};else treeOffset=Math.min(3,requested.distance*.16);}},
  endTree,
  view({mode:next=mode,heading=0,renderedYaw=requested.yaw,settle=0}={}){
   setMode(next,renderedYaw);
   // On the slope a glance to the side is temporary: the chase view returns once the look input rests.
   if(mode==='ski'&&settle&&!skiAuto){idle+=settle;if(idle>1.4)skiAuto=settled=true;}
   Object.assign(resolved,requested,{distance:requested.distance+treeOffset,fov:cameraDefaults.fov,automaticYaw:mode==='ski'&&skiAuto});
   if(mode==='ferris'&&!rideManual)Object.assign(resolved,ferrisPanorama,{automaticYaw:true});
   if(mode==='carousel'&&!rideManual){resolved.distance=Math.max(24,requested.distance);resolved.pitch=Math.min(.16,requested.pitch);}
   if(treeView)Object.assign(resolved,treeView);
   if(mode==='ski'&&resolved.automaticYaw&&Number.isFinite(heading))resolved.yaw=heading+Math.PI;
   return resolved;
  },
  snapshot(){return {...requested,fov:cameraDefaults.fov,context,manualYaw,revision,treeOffset};}
 };
}

export function smoothCameraAngle(current,wanted,dt,{automatic=false}={}){
 const step=angleDelta(wanted,current)*(1-Math.exp(-Math.max(0,dt)*9));
 return current+(automatic?clamp(step,-dt*1.6,dt*1.6):step);
}

export function followCameraHeight(current,wanted,dt,mode=''){
 if(!Number.isFinite(current))return wanted;
 const delta=wanted-current,deadZone=['lift','ferris','ski'].includes(mode)?.015:.08;
 if(Math.abs(delta)<=deadZone)return current;
 // Fast descents can fall over 20m/s. A walking-speed cap leaves the view
 // permanently above the player; damping still removes frame-to-frame vibration.
 const rate=mode==='ski'?60:mode==='lift'?30:mode==='ferris'?7:3;
 const step=(delta-Math.sign(delta)*deadZone)*(1-Math.exp(-Math.max(0,dt)*(mode==='ski'?8:5)));
 return current+clamp(step,-rate*dt,rate*dt);
}

export function cameraSubjectFocus(position,{groundY=position.y,mode='',view=null,interior=false}={},out={}){
 const paired=mode==='ferris'||mode==='lift';
 out.x=paired&&Number.isFinite(view?.focus?.x)?view.focus.x:position.x;
 out.z=paired&&Number.isFinite(view?.focus?.z)?view.focus.z:position.z;
 out.y=(mode&&mode!=='summit'?position.y:groundY)+(interior?cameraDefaults.interiorFocusHeight:cameraDefaults.focusHeight);
 // The carousel's authored focus height cancels the horse's vertical bob only.
 if(mode==='carousel'&&Number.isFinite(view?.lookHeight))out.y=position.y+1.2+view.lookHeight;
 // A look-ahead focus can put the camera in front of the skier when terrain
 // retracts the viewing ray. Keep the rider centred and use yaw for direction.
 return out;
}

export function cameraOrbitFocus(subject,view,out={}){
 out.x=subject.x;out.z=subject.z;out.y=subject.y+Math.max(0,-Math.sin(view.pitch)*view.distance);return out;
}

export function cameraOrbitPosition(focus,view,out={}){
 const horizontal=Math.cos(view.pitch)*view.distance;
 out.x=focus.x+Math.sin(view.yaw)*horizontal;out.y=focus.y+Math.sin(view.pitch)*view.distance;out.z=focus.z+Math.cos(view.yaw)*horizontal;
 return out;
}

export function constrainCameraFocusToRoom(focus,room){
 if(!room)return focus;
 // Walkable avatar origins can be closer to walls than the camera's near plane.
 // A small inward focus margin leaves room for the ray without tilting it.
 focus.x=clamp(focus.x,room.x-room.rx+1.4,room.x+room.rx-1.4);
 focus.z=clamp(focus.z,room.z-room.rz+1.4,room.z+room.rz-1.4);
 focus.y=clamp(focus.y,(room.floor||0)+.65,room.ceiling-.7);return focus;
}

// Shorten the same viewing ray at room boundaries. Do not tilt the view or edit
// requested zoom when a low ceiling or wall requires less physical camera room.
export function constrainCameraToRoom(focus,position,room){
 if(!room)return position;
 const dx=position.x-focus.x,dy=position.y-focus.y,dz=position.z-focus.z;let scale=1;
 const lower={x:room.x-room.rx+1,y:(room.floor||0)+.55,z:room.z-room.rz+1},upper={x:room.x+room.rx-1,y:room.ceiling-.45,z:room.z+room.rz-1};
 for(const key of ['x','y','z']){const delta=position[key]-focus[key];if(delta>0)scale=Math.min(scale,(upper[key]-focus[key])/delta);else if(delta<0)scale=Math.min(scale,(lower[key]-focus[key])/delta);}
 scale=clamp(scale,0,1);
 // The observatory has a curved roof below its rectangular room ceiling near
 // the edge. Resolve that existing roof on the same ray before final clamping.
 if(room.id==='museum'){
  const aboveRoof=along=>{const r=Math.hypot(focus.x+dx*along-room.x,focus.z+dz*along-room.z);return focus.y+dy*along>5.5+Math.sqrt(Math.max(0,21.6**2-r*r));};
  if(aboveRoof(scale)){let low=0,high=scale;for(let i=0;i<16;i++){const mid=(low+high)/2;if(aboveRoof(mid))high=mid;else low=mid;}scale=low;}
 }
 position.x=focus.x+dx*scale;position.y=focus.y+dy*scale;position.z=focus.z+dz*scale;return position;
}

// Terrain can retract a camera, but never raises it into a new automatic pitch.
export function constrainCameraToTerrain(focus,position,heightAt,samples=10){
 const dx=position.x-focus.x,dy=position.y-focus.y,dz=position.z-focus.z,length=Math.hypot(dx,dy,dz),startClearance=clamp(focus.y-heightAt(focus.x,focus.z)-.05,.02,.6);let previous=0;
 // A low seated focus is allowed to begin below the full camera clearance.
 // Grow the margin gradually; otherwise even flat ground collapses a low view.
 const blocked=along=>focus.y+dy*along<heightAt(focus.x+dx*along,focus.z+dz*along)+Math.min(.6,startClearance+along*length*.04);
 for(let i=1;i<=samples;i++){
  const along=i/samples;
  if(blocked(along)){
   let low=previous,high=along;
   for(let j=0;j<5;j++){const middle=(low+high)/2;if(blocked(middle))high=middle;else low=middle;}
   position.x=focus.x+dx*low;position.y=focus.y+dy*low;position.z=focus.z+dz*low;break;
  }
  previous=along;
 }
 return position;
}

// Uphill terrain must not retract the chase camera into the rider at racing speed.
// Raise the viewing ray just above the snow, keeping its horizontal distance/yaw.
export function clearSkiCameraTerrain(focus,position,heightAt){
 const dx=position.x-focus.x,dy=position.y-focus.y,dz=position.z-focus.z;let lift=0;
 for(let i=1;i<=16;i++){const t=i/16;lift=Math.max(lift,(heightAt(focus.x+dx*t,focus.z+dz*t)+.7-focus.y-dy*t)/t);}
 position.y+=Math.max(0,lift);return position;
}
