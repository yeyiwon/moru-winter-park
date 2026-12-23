import * as T from './vendor/three.module.js';
import {plantSpruces} from './conifer.js';
import {skiRunCenter,alpineHeight,skiStarts,skiArrival} from './resort-layout.js';

// Static local scenery, shared buffers for whole clusters.
export function scenery(parent){
 const batches=new Map(),o=new T.Object3D(),paint=new T.Color(),box=new T.BoxGeometry(),ball=new T.SphereGeometry(1,9,6);
 const matte=new T.MeshStandardMaterial({roughness:.95}),lit=new T.MeshBasicMaterial();
 let state=287;
 function rand(){state=(state*16807)%2147483647;return state/2147483647}
 function put(geo,c,x,y,z,w,h,d,ry=0,rz=0,light=false){
  const key=geo.id+'-'+light;
  if(!batches.has(key))batches.set(key,{geo,mat:light?lit:matte,items:[]});
  o.position.set(x,y,z);o.rotation.set(0,ry,rz,'YXZ');o.scale.set(w,h,d);o.updateMatrix();
  batches.get(key).items.push([o.matrix.clone(),c])
 }
 const firs=[];
 function tree(x,y,z,h){firs.push({x,y,z,h,w:1.1});rand();}
 function cabin(x,y,z,yaw){
  function part(c,u,v,w,a,b,d,rz=0,l=false){
   put(box,c,x+u*Math.cos(yaw)+w*Math.sin(yaw),y+v,z-u*Math.sin(yaw)+w*Math.cos(yaw),a,b,d,yaw,rz,l)
  }
  part(0x4d3228,0,1,0,10,7,7);
  for(let i=0;i<13;i++)part(0x74442b,0,i*.35,-3.54,10.2,.31,.18);
  for(let i=0;i<11;i++)part(0x653925,0,4.48+i*.31,0,10-i*.89,.33,7.15);
  for(const s of [-1,1]){
   part(0x432622,s*2.89,5.9,0,7.2,.32,8.6,-s*.56);
   part(0xf3f7ff,s*2.89,6.23,0,7.34,.48,8.72,-s*.56);
   part(0xffaf54,s*5.03,2,0,.13,2,4,0,true);
   for(let j=-2;j<=2;j++)part(0x422822,s*5.12,2,j,.16,2.3,.1);
   for(let j=0;j<9;j++)part(0xffc169,s*(j+.5)*.65,7.36-j*.41,-4.31,.13,.16,.12,0,true)
  }
  part(0x483433,3,6.6,1.4,.93,4,.95);part(0xe6efff,3,8.7,1.4,1.2,.28,1.2);
  for(const u of [-3.2,0,3.2]){
   const v=u===0?5.62:2.4;
   part(0xffb45a,u,v,-3.7,1.9,1.92,.11,0,true);
   part(0x39202a,u,v,-3.8,.11,2,.13);part(0x39202a,u,v,-3.8,2,.11,.13);
   part(0xe5f0ff,u,v-1,-3.82,2.25,.15,.39)
  }
  part(0x281b21,0,1.38,-3.66,1.55,2.82,.21);
  part(0xffdc94,0,1.89,-3.8,.97,1.02,.15,0,true);
  part(0xe8f1ff,0,.16,-4.25,10.7,.32,1.66)
 }
 function finish(){
  for(const {geo,mat,items} of batches.values()){
   const mesh=new T.InstancedMesh(geo,mat,items.length);
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,paint.set(c))});
   mesh.name='winter-village';mesh.userData.cameraIgnore=true;parent.add(mesh)
  }
  plantSpruces(parent,firs,{detail:.3,name:'winter-village-firs',cast:false});
 }
 return {tree,cabin,put,finish,box,ball,rand}
}
export function village(group){
 const {tree,cabin,put,finish,ball,rand}=scenery(group);
 const start=skiStarts.find(s=>s.id==='easy').z;
 const cottages=[[1,58],[-1,134],[1,209],[-1,291],[1,344]].map(([s,d])=>{
  const z=start+d,x=skiRunCenter(z,'easy')+s*18;
  cabin(x,alpineHeight(x,z),z,.48*s);return {x,z}
 });
 for(let z=start+5;z<skiArrival.startZ;z+=5+rand()*5){
  for(const side of [-1,1]){
   if(rand()<.23)continue;
   for(let j=0;j<3;j++){
    const zz=z+rand()*5,x=skiRunCenter(zz,'easy')+side*(11+rand()*3+j*5);
    if(cottages.some(c=>Math.hypot(c.x-x,c.z-zz)<8))continue;
    const h=3+rand()*5.8+j*2,y=alpineHeight(x,zz);
    tree(x,y-.48,zz,h);
    put(ball,0xe1eeff,x,y-.1,zz,2+rand(),.55+rand(),2)
   }
  }
 }
 finish()
}
