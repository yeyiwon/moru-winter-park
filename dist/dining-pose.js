import * as T from './vendor/three.module.js';
import {createRyokanMeal,updateRyokanMeal} from './ryokan-meal.js';
import {diningBite} from './ryokan-service.js';
// Chopsticks lift one piece at a time from the plate to the mouth; tea follows. Both characters use this, and the
// shared service clock drives it, so guests see each other eat without extra traffic.
const PLATE=new T.Vector3(-.03,-.4,.87),MOUTH=new T.Vector3(0,-.13,.775),REST=new T.Vector3(.3,-.33,.86),SIZE=.42;
export function createDiningPose(shape,armPose,teaCup){
 let meal=null,sticks=null;const tip=new T.Vector3(),grip=new T.Vector3(),piece=new T.Vector3(),up=new T.Vector3(0,1,0);
 const smooth=T.MathUtils.smoothstep;
 function build(){
  meal=createRyokanMeal();meal.scale.setScalar(SIZE);shape.add(meal);
  sticks=new T.Group();sticks.name='held-chopsticks';const lacquer=new T.MeshPhysicalMaterial({color:'#4a1d1a',roughness:.3,clearcoat:.7}),stick=new T.CylinderGeometry(.0085,.0045,.5,8).translate(0,.25,0);
  for(const side of [-1,1]){const one=new T.Mesh(stick,lacquer);one.rotation.z=side*-.035;one.position.x=side*.012;sticks.add(one);}shape.add(sticks);
 }
 return{update({dining,startedAt,time,still}){
  if(dining?.holding&&!meal)build();
  if(!meal)return 0;
  meal.visible=!!dining?.holding;sticks.visible=meal.visible&&!dining.finished;if(!meal.visible)return 0;
  updateRyokanMeal(meal,startedAt);
  const bite=diningBite(still?0:dining.elapsed);meal.position.copy(PLATE);if(!still)meal.position.y+=Math.sin(time*1.3)*.004;
  tip.copy(REST);
  for(const part of meal.children){
   if(part.userData.sticks)part.visible=false;const index=part.userData.piece;if(index===undefined)continue;
   part.visible=index>=(dining.finished?2:bite.eaten);part.position.copy(part.userData.rest);part.rotation.set(0,0,0);
   if(index!==bite.piece)continue;
   piece.copy(part.userData.rest).multiplyScalar(SIZE).add(meal.position);
   // Reach over the piece, close, then carry it in an arc to the mouth.
   tip.lerpVectors(REST,piece,smooth(bite.reach,0,1));tip.y+=Math.sin(bite.reach*Math.PI)*.07*(bite.lift?0:1);
   if(bite.lift>0&&part.visible){const u=smooth(bite.lift,0,1);piece.lerp(MOUTH,u);piece.y+=Math.sin(u*Math.PI)*.05;tip.copy(piece);part.position.copy(piece).sub(meal.position).divideScalar(SIZE);part.rotation.x=-.35*u;}
   if(bite.back>0)tip.lerpVectors(MOUTH,REST,smooth(bite.back,0,1));
  }
  grip.copy(tip).add(piece.set(.2,.09,.09).normalize().multiplyScalar(.27));
  sticks.position.copy(tip);sticks.quaternion.setFromUnitVectors(up,piece.set(.2,.09,.09).normalize());sticks.children[0].rotation.z=.035+.05*(1-bite.grip);
  sticks.visible&&=!bite.tea;
  armPose(0,[-.3,-.42,.84]);
  if(bite.tea){teaCup.visible=true;const sip=bite.tea;teaCup.position.set(.05*(1-sip),-.33+sip*.12,.93-sip*.03);teaCup.rotation.set(sip*.3,0,0);armPose(1,[.2,-.33+sip*.12,.9]);armPose(0,[-.12,-.36+sip*.12,.92]);}
  else if(dining.finished)armPose(1,[.3,-.42,.84]);else armPose(1,[grip.x,grip.y,grip.z]);
  shape.rotation.x+=bite.lift*.05*(bite.back?0:1)+bite.chew*Math.abs(Math.sin(bite.time*8.5))*.022+(bite.tea||0)*.03;
  return Math.max(bite.chew,bite.tea>.7?1:0);
 }};
}
