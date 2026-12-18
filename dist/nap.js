import * as T from './vendor/three.module.js';

// Seeded, area-weighted surface samples. Keep inner ear panels unobstructed.
function napGeometry(g,n,length,width,outerOnly=false){
 const p=g.attributes.position,normal=g.attributes.normal,index=g.index;
 const vertex=k=>index?index.getX(k):k;
 let seed=11219;
 const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 const triangles=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 let area=0;
 const ranges=outerOnly&&g.groups.length?g.groups.filter(x=>!x.materialIndex):[{start:0,count:index?.count??p.count}];
 for(const range of ranges)for(let i=range.start;i<range.start+range.count;i+=3){
  const u=vertex(i),v=vertex(i+1),w=vertex(i+2);
  a.fromBufferAttribute(p,u);b.fromBufferAttribute(p,v);c.fromBufferAttribute(p,w);
  const size=b.sub(a).cross(c.sub(a)).length();
  if(size>1e-12)triangles.push({u,v,w,end:area+=size});
 }
 const pos=[],norm=[],colors=[],point=new T.Vector3(),dir=new T.Vector3(),side=new T.Vector3();
 for(let j=0;j<n&&area>0;j++){
  const t=rand()*area;let lo=0,hi=triangles.length-1;
  while(lo<hi){const mid=(lo+hi)>>1;if(triangles[mid].end<t)lo=mid+1;else hi=mid}
  const {u,v,w}=triangles[lo],s=Math.sqrt(rand()),r=rand();
  function interpolate(attr,out){return out.copy(a.fromBufferAttribute(attr,u)).multiplyScalar(1-s).addScaledVector(b.fromBufferAttribute(attr,v),s*(1-r)).addScaledVector(c.fromBufferAttribute(attr,w),s*r)}
  interpolate(p,point);interpolate(normal,dir).normalize();
  side.set(rand()-.5,rand()-.5,rand()-.5).cross(dir).normalize();
  const l=length*(.48+rand()*.66),lean=rand()-.5;
  for(const k of [-1,1,0]){
   a.copy(point).addScaledVector(dir,k?-length*.06:l).addScaledVector(side,k?k*width:l*lean);
   if(!k)a.y-=l*.26;
   const value=k?.79:1.1;pos.push(a.x,a.y,a.z);norm.push(dir.x,dir.y,dir.z);colors.push(value,value,value);
  }
 }
 const geometry=new T.BufferGeometry();
 for(const [key,data] of [['position',pos],['normal',norm],['color',colors]])geometry.setAttribute(key,new T.Float32BufferAttribute(data,3));
 return geometry;
}
const cache=new WeakMap();
function attach(parent,source,material,args){
 let geo=cache.get(source);
 if(!geo){geo=napGeometry(source,...args);cache.set(source,geo)}
 const mesh=new T.Mesh(geo,material);mesh.name='studio-nap';parent.add(mesh);return mesh;
}
export function velvet(actor){
 const arms=actor.group.getObjectByName('plush-arms'),ear=actor.group.getObjectByName('plush-ear-headband');
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
 material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')};
 const earMat=material.clone();earMat.onBeforeCompile=material.onBeforeCompile;
 const hands=[0,1].map(()=>attach(arms.parent,arms.geometry,material,[2700,.021,.0019]));
 const feet=actor.feet.map(f=>attach(f,f.geometry,material,[3900,.137,.013]));
 let ears,source;
 return ()=>{
  material.color.copy(arms.material.color);
  hands.forEach((m,i)=>{m.matrixAutoUpdate=false;arms.getMatrixAt(i,m.matrix);m.matrixWorldNeedsUpdate=true;m.visible=arms.visible});
  for(const m of feet)m.visible=!['ski','board'].includes(actor.gear);
  if(ear.visible&&source!==ear.geometry){
   if(ears)ear.remove(ears);
   source=ear.geometry;ears=attach(ear,source,earMat,[13000,.026,.002,true]);
  }
  earMat.color.copy(ear.material[0].color);
 };
}
