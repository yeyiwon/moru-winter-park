import {skiTuning as tune} from './ski-tuning.js';
// Speed, landings and boosts are read through the camera: it drops lower, lets the rider run ahead,
// widens the lens, and dips on a spring when the skis hit the snow. Reduced motion keeps the framing
// and skips the lens, bank and shake. The view tilts with the fall line, so the run ahead fills the frame.
export function createSkiCamera(baseFov){
 const s={fov:baseFov,x:0,y:0,distance:1,pitch:0,yaw:0,roll:0};let dip=0,dipSpeed=0,wasAir=0,wasCrash=0,shake=0,clock=0,grade=0,trim=0;
 return{state:s,
  update(ride,dt,still,slope=0){
   dt=Math.max(0,Math.min(.05,dt));clock+=dt;const on=ride?.mode==='ski',speed=on?ride.speed:0,pace=Math.min(1,speed/32),boosting=on&&ride.boost>0,ease=(from,to,rate)=>from+(to-from)*(1-Math.exp(-dt*rate));
   if(on&&wasAir&&!ride.air)dipSpeed-=(2.2+5*ride.impact)*tune.camShake;if(on&&ride.crash&&!wasCrash)shake=1;
   wasAir=on?ride.air:0;wasCrash=on?ride.crash:0;
   dipSpeed+=(-dip*95-dipSpeed*13)*dt;dip+=dipSpeed*dt;shake=Math.max(0,shake-dt*1.6);
   s.fov=ease(s.fov,baseFov+(still||!on?0:tune.camFov*(17*pace**1.35+(boosting?7:0)+3*(ride.snap||0))),boosting?7:3.2);
   s.distance=ease(s.distance,on?(.62-.13*pace+(boosting?.07:0))*tune.camDistance:1,2.6);
   grade=ease(grade,on?Math.max(-.1,Math.min(.62,slope)):0,ride?.air>0?1.2:2.4);trim=ease(trim,on?-.03-.03*pace+(ride.air>2?.06:0):0,2.6);s.pitch=trim+grade*.62;
   // Bank into the turn like a chase pilot: the horizon answers the edge before the heading does.
   s.roll=ease(s.roll,on&&!still&&!ride.air?-(ride.lean*.045*pace+(ride.drift||0)*.035)*tune.camShake:0,ride?.drift?5:4);
   s.yaw=on?ride.slip*.28-ride.lean*.05*pace:0;
   const rumble=still||!on?0:tune.camShake*(shake*.16+(boosting?.022:0)+(ride.recovery>0?.05:0)+(ride.air?0:.012*pace*pace));
   s.x=rumble*Math.sin(clock*47)*Math.sin(clock*31+1);s.y=(still?0:dip)+rumble*Math.sin(clock*53+2);
   return s;
  }};
}
