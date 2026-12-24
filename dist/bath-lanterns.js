import * as T from './vendor/three.module.js';
import {scenery} from './winter-village.js';
// Paper lanterns around the ryokan footbath, shown only indoors.
export function bathLanterns(scene){
 const rack=new T.Group();rack.name='ryokan-bath-lanterns';rack.position.set(400,5,-6.4);rack.visible=false;scene.add(rack);
 const {put,box,finish,rand}=scenery(rack),ball=new T.SphereGeometry(1,32,20);
 const wood=0x502e1c,paper=0xffbe78;
 const stem=new T.CylinderGeometry(1,1,1,7);
 for(const side of [-1,1]){
  const x=side*5.6;
  // Satin paper, ribs, cedar framing and a small brass tassel.
  for(let k=0;k<2;k++){
   const u=x+side*k*1.25,v=-1.4+k*.75,z=-.45-k*.3;
   put(stem,wood,u,(6.5+v)/2,z,.018,6.5-v,.018);
   put(ball,paper,u,v,z,.52,.85,.52,0,0,true);
   for(let i=-4;i<=4;i++){
    const w=.52*Math.sqrt(1-(i*.205)**2);
    put(stem,i%4?0xb27645:wood,u,v+i*.17,z,w,.029,w);
   }
   put(stem,wood,u,v-.95,z,.04,.39,.04);put(stem,0x9d3421,u,v-1.28,z,.08,.41,.08);
  }
  for(const z of [-2.7,-6.4]){
   const u=side*4.77;
   put(box,wood,u,-4.8,z,.82,.29,.82);
   put(box,paper,u,-4.13,z,.62,1.06,.62,0,0,true);
   for(const dx of [-.32,.32])for(const dz of [-.32,.32])put(box,wood,u+dx,-4.12,z+dz,.06,1.16,.06);
   put(box,wood,u,-3.55,z,.83,.11,.83);
  }
 }
 finish();
 return room=>{rack.visible=room==='ryokan'};
}
