import * as T from './vendor/three.module.js';
import {parkLamps,parkBenches} from './park-layout.js';

// A strand hanging right in front of the lens dissolves instead of slicing the visitor in half.
export function clearOfLens(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying float vLens;').replace('#include <project_vertex>','#include <project_vertex>\nvLens=-mvPosition.z;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLens;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(smoothstep(2.2,4.2,vLens)<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;');
 };
 material.customProgramCacheKey=()=>'plaza-strand-lens-1';return material;
}

// Span real lamp posts, leaving the walking plane and portal clear.
export function dressPlaza(scene){
 const root=new T.Group();root.name='plaza-winter-evening';scene.add(root);
 const copper=clearOfLens(new T.MeshStandardMaterial({color:0x785137,roughness:.67}));
 const wire=[],bulbs=[],stars=[];
 const segment=(a,b)=>wire.push([a,b]);
 function span(a,b,drop,pendants){
  const count=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*3.1);
  let prev;
  for(let k=0;k<=count;k++){
   const t=k/count,p=new T.Vector3(a.x+(b.x-a.x)*t,4.51-4*t*(1-t)*drop,a.z+(b.z-a.z)*t);
   if(prev)segment(prev,p);prev=p;
   if(k===0||k===count)continue;
   const big=pendants&&k%6===0;
   const socket=p.clone();socket.y-=big?.23:.05+.045*Math.cos(2*k);
   segment(p,socket);
   if(big)stars.push(socket);else bulbs.push(socket);
  }
 }
 const anchors=parkLamps.filter(p=>Math.abs(p.x)===3.8&&[28,9].includes(p.z));
 for(const z of [28,9])span(...anchors.filter(p=>p.z===z),z===28?.57:.48,true);
 for(const sign of [-1,1])span(...anchors.filter(p=>p.x*sign>0),.77,false);
 const dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
 function batch(name,geometry,material,list,pose){
  const mesh=new T.InstancedMesh(geometry,material,list.length);mesh.name=name;
  list.forEach((p,i)=>{dummy.position.setScalar(0);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);pose(p,i);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});
  root.add(mesh);return mesh;
 }
 batch('lamp-wire',new T.CylinderGeometry(.009,.009,1,5),copper,wire,([a,b])=>{
  dummy.position.lerpVectors(a,b,.5);dummy.scale.y=a.distanceTo(b);dummy.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());
 });
 const gold=clearOfLens(new T.MeshBasicMaterial({color:0xffdf99,toneMapped:false}));
 batch('lamp-beads',new T.SphereGeometry(.034,8,6),gold,bulbs,(p,i)=>{dummy.position.copy(p);dummy.scale.y=1.25+.2*Math.sin(i)});
 const star=new T.Shape();
 for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,r=i%2?.049:.112;star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}star.closePath();
 batch('little-stars',new T.ExtrudeGeometry(star,{depth:.022,bevelEnabled:false}),gold,stars,p=>{dummy.position.copy(p);dummy.position.y-=.11});
 const dots=[...bulbs,...stars.map(p=>p.clone().add(new T.Vector3(0,-.11,0)))];
 const geo=new T.BufferGeometry().setFromPoints(dots);
 const sparks=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying float vLens;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vLens=smoothstep(2.2,4.2,-p.z);gl_Position=projectionMatrix*p;gl_PointSize=clamp(302./max(1.,-p.z),2.,69.);}`,
  fragmentShader:`varying float vLens;void main(){vec2 q=gl_PointCoord-.5;float a=exp(-dot(q,q)*24.);gl_FragColor=vec4(1.,.51,.14,a*.35*vLens);}`}));
 sparks.name='warm-festoon-glow';root.add(sparks);
 // A single soft contact pass at object footprints, independent of the real shadow map.
 const shadow=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 q;void main(){float d=dot(q,q);gl_FragColor=vec4(.027,.054,.13,.57*exp(-19.*d));}`});
 batch('plaza-contacts',new T.PlaneGeometry(),shadow,[...parkLamps,...parkBenches],(p,i)=>{
  dummy.position.set(p.x,.099,p.z);dummy.rotation.order='YXZ';dummy.rotation.set(-Math.PI/2,p.yaw||0,0);dummy.scale.set(i<parkLamps.length?2:5.2,i<parkLamps.length?1.8:2.35,1);
 });
}
