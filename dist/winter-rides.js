import {skiArrival,skiJumps,skiJumpCoordinates,mountainGroundHeight,mountainTerraces,alpineHeight,skiRunCenter,skiRunHalfWidth,skiRuns,skiRunAt,skiRunouts,summitPositionValid} from './resort-layout.js';
import {skiTuning as tune} from './ski-tuning.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
function onTerrace(x,z){return mountainTerraces.some(a=>Math.hypot((x-a.x)/a.rx,(z-a.z)/a.rz)<=1.25);}
function onPiste(x,z){return skiRuns.some(r=>z>=r.startZ-10&&z<=r.finish+14&&Math.abs(x-skiRunCenter(z,r.id))<=skiRunHalfWidth(z,r.id))||onTerrace(x,z)||skiRunouts.some(a=>Math.hypot((x-a.x)/a.rx,(z-a.z)/a.rz)<1);}
// Arc length is cached once per shared route. Index interpolation caused cable
// pitches to change speed at supports and amplified the camera's tracking jitter.
const routeLengths=new WeakMap();
export function sampleRide(route,progress){
 let cache=routeLengths.get(route);if(!cache){const lengths=[0];for(let i=1;i<route.points.length;i++){const a=route.points[i-1],b=route.points[i];lengths.push(lengths.at(-1)+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));}cache={lengths,total:lengths.at(-1)};routeLengths.set(route,cache);}
 const distance=Math.max(0,Math.min(1,progress))*cache.total;let lo=0,hi=cache.lengths.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(cache.lengths[m]<=distance)lo=m;else hi=m;}
 const i=Math.min(route.points.length-2,lo),t=(distance-cache.lengths[i])/(cache.lengths[i+1]-cache.lengths[i]||1),a=route.points[i],b=route.points[i+1];
 // Gondola return lanes are offset from the heading. A stepwise heading at a
 // route vertex made the cabin jump sideways even at constant cable speed.
 let yaw=Math.atan2(b[0]-a[0],b[2]-a[2]);
 if(route.smoothHeading){const before=route.points[Math.max(0,i-1)],after=route.points[Math.min(route.points.length-1,i+2)],ya=Math.atan2(b[0]-before[0],b[2]-before[2]),yb=Math.atan2(after[0]-a[0],after[2]-a[2]);yaw=ya+angle(yb-ya)*t;}
 return{x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t+(route.bodyOffset??(route.heightMode==='seat'?.55:.86)),z:a[2]+(b[2]-a[2])*t,yaw};
}

// A short station dwell and an integrated velocity ramp share exactly the same clock on every client.
export function sampleCableRide(route,elapsed){
 if(!route.boardingSeconds)return {...sampleRide(route,elapsed/route.duration),arrived:elapsed>=route.duration,doors:0};
 const door=route.doorSeconds||2,dwell=route.boardingSeconds,travel=route.duration,ramp=6,topDwell=route.arrivalSeconds||12,turn=route.turnSeconds||9.5,cycle=dwell+travel*2+topDwell+turn*2;
 const t=((elapsed%cycle)+cycle)%cycle,topAt=dwell+travel,returnAt=topAt+topDwell+turn;
 const travelProgress=t=>{t=clamp(t,0,travel);return(t<ramp?t*t/(2*ramp):t>travel-ramp?travel-ramp-(travel-t)**2/(2*ramp):t-ramp/2)/(travel-ramp);};
 const smooth=t=>t*t*(3-2*t);let p,doors=0,arrived=false,station='';
 if(t<dwell){p=sampleRide(route,0);doors=Math.min(clamp(t/door,0,1),clamp((dwell-t)/door,0,1));station='base';arrived=elapsed>=cycle;}
 else if(t<topAt)p=sampleRide(route,travelProgress(t-dwell));
 else if(t<topAt+topDwell){p=sampleRide(route,1);station='summit';arrived=true;doors=Math.min(clamp((t-topAt)/door,0,1),clamp((topAt+topDwell-t)/door,0,1));}
 else if(t<returnAt){p=sampleRide(route,1);const a=smooth((t-topAt-topDwell)/turn)*Math.PI,c=Math.cos(p.yaw),s=Math.sin(p.yaw);p.x+=-c*6*(1-Math.cos(a))+s*6*Math.sin(a);p.z+=s*6*(1-Math.cos(a))+c*6*Math.sin(a);p.yaw+=a;}
 else if(t<returnAt+travel){p=sampleRide(route,1-travelProgress(t-returnAt));p.x-=Math.cos(p.yaw)*12;p.z+=Math.sin(p.yaw)*12;p.yaw+=Math.PI;}
 else{p=sampleRide(route,0);const a=smooth((t-returnAt-travel)/turn)*Math.PI,c=Math.cos(p.yaw),s=Math.sin(p.yaw);p.x-=c*6*(1+Math.cos(a))+s*6*Math.sin(a);p.z+=s*6*(1+Math.cos(a))-c*6*Math.sin(a);p.yaw+=Math.PI+a;}
 return {...p,arrived:arrived&&doors>=.99,doors,station,cycle,dwellRemaining:station==='base'?dwell-t:station==='summit'?topAt+topDwell-t:0};
}
// turn: rad/s at a standstill, easing with speed. grip: how fast travel follows the edges (1/s); a drift lowers it,
// so the rider points into the bend and keeps sliding outward. Skis are quick on edge and fastest in linked
// carves; the board is slower to roll over but slides wider, charges sooner and flies higher.
export const skiPhysics={ski:{drag:.0030,friction:.035,turn:2.25,edgeResponse:11,brake:18,maxSpeed:50,grip:9,drift:2.3,charge:1,jump:1,carve:1},board:{drag:.0031,friction:.032,turn:2.1,edgeResponse:7.5,brake:17,maxSpeed:48,grip:6.8,drift:2.15,charge:1.3,jump:1.18,carve:.7}};
// Heavier than life: a kicker is about two seconds of flight, short enough to stay in charge of the landing.
const AIR_GRAVITY=17;
// Holding a drift stores one of two boosts; letting go releases it.
export const driftTiers=[[.75,.8],[1.7,1.5]];
// Where the run goes from here, keeping the rider's own line across it.
const flowAngle=(z,id,look)=>Math.atan2(skiRunCenter(z+look,id)-skiRunCenter(z,id),look);
const trackAngle=(z,id)=>Math.atan2(skiRunCenter(z+5,id)-skiRunCenter(z-5,id),10);
export function createRideController(routes){
 let mode='',elapsed=0,last=null,speed=0,x=0,z=0,heading=0,launched=false,steer=0,recovery=0,runId='main',activeRoute='',crossed=false,equipment='ski',air=0,vertical=0,jumpHeld=false,checkpoint=null,checkpointTime=0,landing=0;
 let origin=null,course=0,drift=0,charge=0,boost=0,carve=0,crash=0,spin=0,impact=0,load=0,snap=0,pop=0,stance=0;
 function reset(){stance=pop=speed=steer=recovery=air=vertical=landing=drift=charge=boost=carve=crash=spin=impact=load=snap=0;course=heading;launched=crossed=jumpHeld=false;}
 function summitPose(){const route=routes[activeRoute],[x,y,z]=last?.station==='base'&&route.baseExit?route.baseExit:route.exit;mode='summit';last={x,y:y+.86,z,yaw:0,arrivalYaw:route.arrivalYaw??.6};return {...last,mode};}
 return{get mode(){return mode;},get equipment(){return equipment;},get routeKind(){return activeRoute;},get arrived(){return mode==='lift'&&last?.arrived;},syncElapsed(seconds){if(mode==='lift')elapsed=Math.max(0,seconds);},
  disembark(pose){if(mode!=='lift'||!last?.arrived&&!pose)return null;if(pose){mode='summit';last={...pose,mode,arrivalYaw:pose.yaw};return last;}return summitPose();},
  get origin(){return origin;},
  recover(){if(mode!=='ski'||!checkpoint)return false;({x,z,heading}=checkpoint);reset();return true;},
  start(kind,position,gear='ski'){
   const valid=position&&onPiste(position.x,position.z);if(!routes[kind]||kind==='ski'&&mode!=='summit'&&!valid)return false;
   const launch=valid?position:mode==='summit'?last:null;activeRoute=kind;mode=kind==='ski'?'ski':'lift';elapsed=0;reset();last=kind==='ski'&&launch?launch:sampleCableRide(routes[kind],0);
   if(kind==='ski'){equipment=gear==='board'?'board':'ski';x=last.x;z=last.z;origin={x,z};runId=skiRunAt(x,z).id;heading=course=Math.atan2(skiRunCenter(z+6,runId)-x,6);checkpoint={x,z,heading};checkpointTime=0;}
   return true;
  },stop(){const was=mode;mode='';last=null;elapsed=0;reset();activeRoute='';return was;},update(dt,input={}){
   if(!mode)return null;
   if(mode==='summit'){const step=clamp(dt,0,.1),vx=input.x||0,vz=input.z||0,pace=input.running?6:3;let x=last.x+vx*pace*step,z=last.z+vz*pace*step;
    if(!onPiste(x,z)||!summitPositionValid(x,z)){x=last.x;z=last.z;}last={...last,x,z,y:alpineHeight(x,z)+.86,yaw:Math.hypot(vx,vz)>.01?Math.atan2(vx,vz):last.yaw};return {...last,mode};}
   dt=clamp(dt,0,120);
   if(mode==='lift'){elapsed+=dt;last=sampleCableRide(routes[activeRoute],elapsed);if(last.arrived&&activeRoute!=='gondola')return summitPose();return {...last,mode,routeKind:activeRoute};}
   const model=skiPhysics[equipment],finish=skiArrival.finishZ;let remaining=dt;
   // A jump pressed just before a lip is kept for it instead of being spent on the way up.
   if(input.jump&&!jumpHeld)pop=.45;
   if(input.jump&&!jumpHeld&&air===0&&launched&&!skiJumps.some(j=>{const p=skiJumpCoordinates(j,x,z);return p.along>-.45*speed&&p.along<0&&Math.abs(p.side)<j.width/2;})){const slope=alpineHeight(x,z)-alpineHeight(x+Math.sin(heading),z+Math.cos(heading));pop=0;vertical=5.8*model.jump-speed*slope/Math.sqrt(1+slope*slope);air=.001;}jumpHeld=!!input.jump;
   while(remaining>0){const step=Math.min(.025,remaining);remaining-=step;if(launched&&!crossed)elapsed+=step;recovery=Math.max(0,recovery-step);landing=Math.max(0,landing-step*4);pop=Math.max(0,pop-step);
    const guided=input.guide==='easy';
    if(input.push||guided&&!input.brake)launched=true;
    const oldX=x,oldZ=z,oldGround=alpineHeight(x,z),slope=air>0?0:oldGround-alpineHeight(x+Math.sin(course),z+Math.cos(course)),manual=crash>0?0:clamp(input.steer||0,-1,1);
    crash=Math.max(0,crash-step);boost=Math.max(0,boost-step);
    if(!drift&&input.drift&&launched&&!crossed&&!crash&&air===0&&speed>7&&Math.abs(manual)>.3){drift=Math.sign(manual);charge=0;}
    if(drift&&(!input.drift||input.brake||crash||crossed||air>0||speed<5)){
     const tier=input.drift?null:driftTiers.findLast(t=>charge>=t[0]);if(tier)boost=Math.max(boost,tier[1]);drift=charge=0;
    }
    // The touch brake doubles as the drift button: it only brakes while the stick is centred.
    const braking=!!input.brake||crossed||!!input.handbrake&&!drift&&Math.abs(manual)<.3;
    // A hard stop throws the skis across the line of travel, towards the side being steered.
    const across=braking&&air===0&&!crash&&speed>2.5?(Math.abs(stance)>.05?Math.sign(stance):-(Math.sign(manual)||Math.sign(steer)||1))*1.2:0;stance+=(across-stance)*(1-Math.exp(-step*(across?8:6)));
    // With no key held the skis settle on the direction of the run, never on its middle: the line is the rider's.
    // Heading out of the piste is resisted before the net, and a drift may use more of the width.
    // Someone already heading for a kicker is lined up with it; its place beside the net is no reason to turn them away.
    const ramp=skiJumps.find(j=>{const p=skiJumpCoordinates(j,x,z);return p.along>-110&&p.along<12&&Math.abs(p.side)<j.width*1.4&&Math.abs(angle(course-j.yaw))<.9;});
    const look=6+.6*speed,flow=ramp?Math.atan2(ramp.x+Math.sin(ramp.yaw)*30-x,ramp.z+Math.cos(ramp.yaw)*30-z):flowAngle(z,runId,look);let turn=drift?drift*(.9+.55*drift*manual):manual;
    if(!crossed&&!crash&&air===0){
     turn+=clamp(angle(heading-flow)*2.6,-1,1)*Math.max(0,1-Math.abs(manual)*2)*(drift?0:guided?1:.8);
     // At a fork the net to respect is the one of whichever run lies ahead, so every branch stays a free choice.
     const px=x+Math.sin(course)*speed*.75,pz=z+Math.cos(course)*speed*.75,share=id=>(px-skiRunCenter(pz,id))/skiRunHalfWidth(pz,id);
     const side=skiRuns.filter(r=>r.id===runId||pz>=r.startZ&&pz<=r.finish).map(r=>share(r.id)).reduce((a,b)=>Math.abs(b)<Math.abs(a)?b:a);
     const guard=clamp((Math.abs(side)-(drift?.7:.68))/.3,0,1);if(guard&&!ramp)turn=turn*(1-guard*.85)+Math.sign(side)*guard*1.15;
    }
    turn=clamp(turn,-1.45,1.45);
    steer+=((Math.abs(turn)<.04?0:turn)-steer)*(1-Math.exp(-step*model.edgeResponse));
    // Arcade gravity and stronger launch help keep the compact course near one minute.
    // Gravity still follows the terrain; braking and optional ramp bypasses remain under player control.
    const gravity=15.2*tune.accel*slope/Math.sqrt(1+slope*slope),push=input.push&&!crossed&&!crash?6*tune.accel*Math.max(0,1-speed/12):0;
    const slip=angle(heading-course),thrust=boost>0&&!crossed?13*tune.boost:0;
    // A clean carve glides; a skidded ski scrubs speed.
    carve+=((air>0||drift||braking?0:Math.abs(steer)*clamp((speed-5)/12,0,1))-carve)*(1-Math.exp(-step*7));
    // Holding an edge loads the ski and tightens the arc; rolling onto the other edge gives that load back
    // as speed. Linked turns are therefore faster than a straight schuss, which is the whole fun of carving.
    snap=Math.max(0,snap-step*2.2);const gripped=Math.abs(manual)>.1&&air===0&&!drift&&!braking&&!crash&&!crossed;
    if(Math.sign(steer)===-Math.sign(load)&&Math.abs(steer)>.12){if(gripped&&Math.abs(load)>.3){snap=Math.abs(load);speed+=2.6*snap*tune.carve*model.carve;}load=0;}
    load=gripped&&carve>.18?load+(Math.sign(steer)-load)*(1-Math.exp(-step*3*Math.abs(steer))):load*Math.exp(-step*3);
    const scrub=speed*Math.sin(slip)**2*(drift?.16:.4),limit=guided?Math.min(boost>0?25:19,tune.topSpeed):Math.min(model.maxSpeed,tune.topSpeed+(boost>0?12*tune.boost:snap*4));
    speed=launched?clamp(speed+(gravity+push+thrust+carve*.9*tune.carve-model.friction*tune.friction-model.drag*speed*speed-scrub-(crash>0?speed*1.6:0)-(braking?(crossed?Math.max(model.brake,speed*speed/(2*Math.max(.5,finish-z))):model.brake):0))*step,0,Math.max(limit,speed-9*step)):0;
    heading=angle(heading-steer*step*model.turn*tune.turn*(drift?1.25:1+(.12*carve+.24*Math.abs(load))*tune.carve*model.carve)/(1+speed*.05)*(air>0?.25:1));
    // In the air the skis turn but the flight path does not.
    if(air===0)course=angle(course+angle(heading-course)*(1-Math.exp(-step*(drift?model.drift/tune.driftHold:model.grip/tune.inertia))));
    if(drift)charge+=step*model.charge*(.45+1.3*Math.min(.7,Math.abs(slip)));
    // Drift held in the air is a spin; let go and it settles on the nearest full turn.
    if(air>0){if(input.drift&&air>.35)spin+=step*8.5*(manual<0?1:-1);else spin+=(Math.round(spin/(2*Math.PI))*2*Math.PI-spin)*(1-Math.exp(-step*9));}
    const travel=speed*step/Math.sqrt(1+slope*slope),nx=x+Math.sin(course)*travel,nz=z+Math.cos(course)*travel;
    if(launched){if(onPiste(nx,nz)&&summitPositionValid(nx,nz)){x=nx;z=nz;runId=skiRunAt(x,z).id;}
     else{
      // The piste edge is a soft bank: it turns the rider back along the run and always lets go of them.
      const along=trackAngle(z,runId),inward=Math.sign(skiRunCenter(z,runId)-x)||1,hit=Math.abs(Math.sin(angle(course-along)))*speed;
      if(hit>27&&!crash&&air===0&&!guided){crash=.8;speed*=.6;drift=charge=boost=0;}
      speed*=Math.exp(-step*Math.min(2.2,hit*.12));recovery=.2;
      const out=angle(along+inward*.3),shift=Math.max(1.5,speed*.5)*step,slideX=x+Math.sin(out)*speed*step*.8+inward*shift,slideZ=z+Math.cos(out)*speed*step*.8;
      if(onPiste(slideX,slideZ)&&summitPositionValid(slideX,slideZ)){x=slideX;z=slideZ;runId=skiRunAt(x,z).id;}
      // Where two runs merge there is a wedge outside both: a step towards the middle is always allowed there.
      else if(summitPositionValid(x+inward*shift,z))x+=inward*shift;
      const bend=1-Math.exp(-step*9);heading=angle(heading+angle(out-heading)*bend);course=angle(course+angle(out-course)*bend);
     }
    }
    // Crossing a kicker lip launches once; slow/braking riders can roll over it.
    if(air===0&&speed>10&&!braking)for(const jump of skiJumps){if(Math.abs(z-jump.z)>3)continue;const a=skiJumpCoordinates(jump,oldX,oldZ),b=skiJumpCoordinates(jump,x,z);if(a.along<0&&b.along>=0&&Math.abs(b.side)<jump.width/2-1.5){const down=(mountainGroundHeight(x-Math.sin(course),z-Math.cos(course))-mountainGroundHeight(x+Math.sin(course),z+Math.cos(course)))/2;
     // Carry the downhill velocity through take-off; an absolute upward impulse
     // on a steep piste sent riders tens of metres above the safe landing zone.
     const takeoffSlope=down-2*jump.height/jump.length;const popped=pop>0;pop=0;vertical=(Math.min(8,4.6+speed*.09)+(popped?2.4:0))*model.jump-speed*takeoffSlope/Math.sqrt(1+takeoffSlope*takeoffSlope);air=.001;break;}}
    // Integrate height in world space, so a falling slope does not drag airborne skiers down.
    if(air>0||vertical){vertical-=AIR_GRAVITY*step;air+=vertical*step+oldGround-alpineHeight(x,z);if(air<=0){
      const turns=Math.round(Math.abs(spin)/(2*Math.PI)),off=Math.abs(angle(spin));impact=clamp((-vertical-speed*.25)/9,.15,1);air=vertical=spin=0;landing=1;
      // A finished spin earns a boost; landing sideways only costs speed.
      if(off>.9)speed*=.72;else{speed*=.985;if(turns)boost=Math.max(boost,.7+.4*Math.min(2,turns));}
     }}
    checkpointTime+=step;if(checkpointTime>5&&onPiste(x,z)&&air===0&&!crash){checkpoint={x,z,heading:course};checkpointTime=0;}
    // End on the flat arrival apron, before the food stalls and lift queues.
    if(launched&&z>=skiArrival.startZ)crossed=true;if(crossed&&(speed<.3||z>=finish))break;
   }
   const facing=angle(heading+stance),ux=Math.sin(facing)*.4,uz=Math.cos(facing)*.4,cross=air>0?0:clamp(Math.atan((alpineHeight(x+uz,z-ux)-alpineHeight(x-uz,z+ux))/.8),-.6,.6),tilt=clamp(Math.atan((alpineHeight(x-ux,z-uz)-alpineHeight(x+ux,z+uz))/.8),-.72,.72);
   last={x,y:alpineHeight(x,z)+.88/Math.cos(tilt)+air,z,yaw:angle(facing+spin),tilt,cross,speed,lean:clamp(steer-stance*.75,-1,1),course,slip:angle(heading-course),drift,charge:drift?driftTiers.filter(t=>charge>=t[0]).length:0,chargeRatio:drift?Math.min(1,charge/driftTiers.at(-1)[0]):0,boost,carve,load:Math.abs(load),snap,crash,impact,guided:input.guide==="easy",raceTime:elapsed,recovery,heading,launched,brake:!!input.brake||!!input.handbrake&&!drift&&Math.abs(input.steer||0)<.3,runId,equipment,air,landing};
   if(crossed&&(speed<.3||z>=finish)){mode='';return {...last,mode:'',finished:true};}return {...last,mode};
  }};
}
