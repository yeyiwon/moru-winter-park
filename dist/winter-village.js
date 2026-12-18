import * as T from './vendor/three.module.js';
import {skiRunCenter,alpineHeight,skiStarts,skiArrival} from './resort-layout.js';

// Static local scenery, shared buffers for whole clusters.
export function scenery(parent,meadow=false){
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
 // Radially scalloped snow skirts, dark boughs visible from below.
 const pts=[],idx=[];
 for(let i=0;i<=16;i++){
  const a=i*Math.PI/8,r=(i%2?.83:1)*(.96+.08*Math.sin(3*a));
  for(const [w,h] of [[.02,1],[.66,.46],[1,(i%2?.096:0)+.052*Math.sin(a*3)],[.83,-.04],[.02,.05]])pts.push(Math.cos(a)*w*r,h,Math.sin(a)*w*r);
  if(i)for(let j=0;j<4;j++){const k=(i-1)*5+j;idx.push(k,k+5,k+1,k+1,k+5,k+6)}
 }
 // Rounded snow lips over uneven radial branch fans, shared by every meadow tree.
 if(meadow){
  pts.length=idx.length=0;
  const profile=[[.018,1],[.39,.63],[.77,.36],[.97,.22],[1,.12],[.9,.05],[.04,.08]];
  for(let i=0;i<=32;i++){
   const a=i*Math.PI/16,fan=.52*Math.sin(5*a)+.32*Math.cos(8*a+.8)+.16*Math.sin(13*a);
   for(const [w,h] of profile){
    const r=w*(1+w*(.2*fan+.085*Math.cos(3*a)));
    pts.push(Math.cos(a)*r,h-w*w*(.14*fan+.06*Math.sin(4*a)),Math.sin(a)*r);
   }
   if(i)for(let j=0;j<6;j++){const k=(i-1)*7+j;idx.push(k,k+7,k+1,k+1,k+7,k+8)}
  }
 }
 const fir=new T.BufferGeometry();fir.setAttribute('position',new T.Float32BufferAttribute(pts,3));fir.setIndex(idx);fir.computeVertexNormals();
 function tree(x,y,z,h){
  put(box,0x513a32,x,y+h*.23,z,h*.044,h*.65,h*.044);
  const shade=rand()<.45?0xc9d9eb:0xf2f6ff;
  for(let i=0;i<6;i++){
   const w=h*(.245-i*.03)*(.9+rand()*.19),b=y+h*(.095+i*.137+rand()*.034),turn=rand()*6;
   if(meadow){
    const depth=.024+rand()*.017;
    put(fir,0x385961,x,b,z,w,h*.29,w,turn);
    put(fir,shade,x,b+h*depth,z,w*.955,h*.287,w*.955,turn+.08);
    continue;
   }
   put(fir,0x355960,x,b,z,w,h*.26,w,turn);
   put(fir,shade,x,b+h*(.018+rand()*.024),z,w*.98,h*.253,w*.98,turn);
  }
 }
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
 }
 return {tree,cabin,put,finish,box,ball,rand}
}
export function village(group){
 const {tree,cabin,put,finish,ball,rand}=scenery(group,true);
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

// Two folded snow ridges beyond the playable archipelago. One static buffer.
export function valleyBackdrop(scene){
 const points=[],tints=[],faces=[];
 for(let layer=1;layer>=0;layer--){
  const base=points.length/3;
  for(let i=0;i<=512;i++){
   const u=(i-256)/256,phase=u*14+layer*8;
   const fold=Math.sin(phase*3.7)+.48*Math.cos(phase*9)+.24*Math.sin(phase*18);
   const peak=45+layer*110+50*Math.sin(phase)+34*Math.cos(phase*1.84)+22*fold;
   for(let j=0;j<=8;j++){
    const t=j/8,x=u*2600+Math.sin(phase)*110*t;
    const spur=Math.sin(phase*4+t*5)+.48*Math.cos(phase*9-t*7);
    const z=1250+layer*820-t*490+fold*18+spur*24;
    points.push(x,peak-(peak+230)*t+16*Math.sin(t*Math.PI)*spur,z);
    const c=new T.Color(layer?'#b4cae1':'#92b1cd').multiplyScalar(1.12+.13*spur+.32*(1-t));
    tints.push(c.r,c.g,c.b);
    if(i&&j){const k=base+i*9+j;faces.push(k-10,k-1,k,k-10,k,k-9)}
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 geo.setIndex(faces);geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,transparent:true,depthWrite:false});
 const ridge=new T.Mesh(geo,mat);ridge.name='meadow-distant-ranges';ridge.renderOrder=-20;scene.add(ridge);
 return z=>{mat.opacity=T.MathUtils.smoothstep(-z,145,355);ridge.visible=mat.opacity>0};
}
