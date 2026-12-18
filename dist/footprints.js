import * as T from './vendor/three.module.js';
import {terrainAt,surfaceHeight,bridges,segmentDistance,bridgeHalfWidth} from './world-layout.js';
import {spaToLocal} from './spa-transform.js';
export function createFootprints(scene){
 const limit=40,geometry=new T.PlaneGeometry(1,1),fade=new T.InstancedBufferAttribute(new Float32Array(limit),1);geometry.setAttribute('footFade',fade);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,vertexShader:'attribute float footFade; varying float opacity; varying vec2 coord; void main(){opacity=footFade;coord=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}',fragmentShader:'varying float opacity; varying vec2 coord; void main(){vec2 q=(coord-.5)*2.;float d=length(q);float edge=1.-smoothstep(.75,1.,d);float lip=smoothstep(.44,.77,d)*max(0.,dot(q,vec2(.51,-.86)));gl_FragColor=vec4(mix(vec3(.065,.105,.195),vec3(.90,.94,1.),lip),opacity*edge);}',toneMapped:false});
 const marks=new T.InstancedMesh(geometry,material,limit);marks.name='temporary-snow-footprints';marks.frustumCulled=false;scene.add(marks);
 const stamps=Array.from({length:limit},()=>-99),matrix=new T.Object3D(),paths=[];scene.traverse(o=>{for(const p of o.userData.snowPathSamples||[]){const point=o.localToWorld(new T.Vector3(p.x,0,p.z));paths.push({...p,x:point.x,z:point.z});}});let cursor=0,side=1,distance=0;
 function snowy(x,z){const local=spaToLocal({x,z});return terrainAt(x,z)&&!(local.x>0&&local.x<24&&local.z>115&&local.z<137)&&!bridges.some(([a,b])=>segmentDistance(x,z,a,b)<bridgeHalfWidth)&&!paths.some(p=>Math.hypot(x-p.x,z-p.z)<p.r);}
 // Short ballistic puffs share the exact snow contact test and stamp positions.
 const grit=new T.BufferGeometry(),particles=96;
 const coords=new T.BufferAttribute(new Float32Array(particles*3),3);
 grit.setAttribute('position',coords);
 const powder=new T.Points(grit,new T.PointsMaterial({color:0xe7f3ff,size:.038,opacity:.78,transparent:true,depthWrite:false}));
 powder.name='boot-snow';powder.frustumCulled=false;powder.visible=false;scene.add(powder);
 const pool=Array.from({length:particles},()=>({start:-10}));let next=0;
 function spray(x,y,z,yaw,time){
  for(let i=0;i<12;i++){
   const a=yaw+Math.PI+1.25*Math.sin(17*i+cursor),v=.26+.56*Math.abs(Math.cos(i*11+cursor));
   const p=pool[next];next=(next+1)%particles;
   p.start=time;p.x=x;p.y=y;p.z=z;p.dx=v*Math.sin(a);p.dz=v*Math.cos(a);p.dy=.55+1.12*Math.abs(Math.sin(i*47+cursor));
  }
 }
 function settle(time,reduced){
  let n=0;
  if(!reduced)for(const p of pool){
   const t=time-p.start;if(t<0||t>.36)continue;
   const h=t*(p.dy-4.905*t);if(h<=0)continue;
   coords.setXYZ(n++,p.x+t*p.dx,p.y+h,p.z+t*p.dz);
  }
  grit.setDrawRange(0,n);powder.visible=n>0;if(n)coords.needsUpdate=true;
 }
 return{update(time,reduced=false){settle(time,reduced);let visible=false;for(let i=0;i<limit;i++){const age=time-stamps[i];fade.setX(i,age<7?.57*(1-Math.max(0,(age-2)/5)):0);visible||=age<7;}fade.needsUpdate=true;marks.visible=visible;},walk(x,z,yaw,travel,time,reduced=false){distance+=travel;if(distance<.65)return;distance%=.65;side=-side;const px=x+Math.cos(yaw)*side*.21,pz=z-Math.sin(yaw)*side*.21;if(!snowy(px,pz))return;matrix.position.set(px,surfaceHeight(px,pz)+.018,pz);if(!reduced)spray(px,matrix.position.y,pz,yaw,time);matrix.rotation.set(-Math.PI/2,0,-yaw+side*.07);matrix.scale.set(.35,.49,1);matrix.updateMatrix();marks.setMatrixAt(cursor,matrix.matrix);stamps[cursor]=time;cursor=(cursor+1)%limit;marks.instanceMatrix.needsUpdate=true;}};
}
