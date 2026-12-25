import * as T from './vendor/three.module.js';
import {fibreBundle} from './fibre-bundle.js';
import {coatShading} from './coat-shading.js';

// The tail is a child of the body shape. BODY is the body's centre seen from the tail root.
const ROOT=[0,-.3,-.59],BODY=[0,.312,.59],{smoothstep}=T.MathUtils,cache=new Map();
const skinRadius=t=>.05+.024*Math.sin(Math.PI*Math.min(1,t*.92));
const coatLength=t=>T.MathUtils.lerp(.10,.142,smoothstep(t,.12,.62))*(1-.22*smoothstep(t,.8,1));
// Starts inside the body, so the coat closes over the joint; then a low sweep that lifts into a loose curl.
const curve=new T.CatmullRomCurve3([[0,.03,.12],[.03,-.02,-.10],[.08,-.015,-.31],[.16,.05,-.50],[.25,.18,-.62],[.30,.33,-.63],[.27,.45,-.55]].map(p=>new T.Vector3(...p)));

function tailGeometry(round,strands){
 const key=round+strands;if(cache.has(key))return cache.get(key);
 const segments=28,sides=14,frames=curve.computeFrenetFrames(segments,false),centre=new T.Vector3(0,.02,-.15),reach=.17;
 const geometry=round?new T.SphereGeometry(reach,20,16):new T.TubeGeometry(curve,segments,1,sides,false),a=geometry.attributes.position,spine=[];
 for(let i=0;i<a.count;i++){
  if(round){a.setXYZ(i,a.getX(i)+centre.x,a.getY(i)+centre.y,a.getZ(i)+centre.z);spine.push(...centre,.5);continue;}
  const t=Math.floor(i/(sides+1))/segments,c=curve.getPointAt(t),r=skinRadius(t);a.setXYZ(i,c.x+(a.getX(i)-c.x)*r,c.y+(a.getY(i)-c.y)*r,c.z+(a.getZ(i)-c.z)*r);spine.push(c.x,c.y,c.z,t);
 }
 geometry.setAttribute('spine',new T.Float32BufferAttribute(spine,4));geometry.computeVertexNormals();geometry.userData.shared=true;
 let seed=72631;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
 const count=round?2600:4200,matrices=[],roots=[],along=[],dummy=new T.Object3D(),up=new T.Vector3(0,1,0),normal=new T.Vector3(),binormal=new T.Vector3(),flow=new T.Vector3(),end=curve.getPointAt(1),endWay=curve.getTangentAt(1);
 for(let i=0;i<count;i++){
  const angle=random()*Math.PI*2,cap=!round&&i%14===0;let t=random(),length;
  if(round){const y=1-2*t,r=Math.sqrt(1-y*y);normal.set(r*Math.cos(angle),y,r*Math.sin(angle));dummy.position.copy(centre).addScaledVector(normal,reach);flow.set(0,-.35,-.25);length=.10;roots.push(...centre,.5);}
  else if(cap){const r=Math.sqrt(1-t*t);normal.copy(frames.normals[segments]).multiplyScalar(r*Math.cos(angle)).addScaledVector(frames.binormals[segments],r*Math.sin(angle)).addScaledVector(endWay,t);dummy.position.copy(end).addScaledVector(normal,skinRadius(1));flow.copy(endWay);length=coatLength(1);roots.push(end.x,end.y,end.z,1);}
  else{
   const f=t*segments,k=Math.min(segments-1,Math.floor(f)),blend=f-k,c=curve.getPointAt(t);
   normal.copy(frames.normals[k]).lerp(frames.normals[k+1],blend).normalize();binormal.copy(frames.binormals[k]).lerp(frames.binormals[k+1],blend).normalize();normal.multiplyScalar(Math.cos(angle)).addScaledVector(binormal,Math.sin(angle)).normalize();
   dummy.position.copy(c).addScaledVector(normal,skinRadius(t));flow.copy(curve.getTangentAt(t));length=coatLength(t);roots.push(c.x,c.y,c.z,t);
  }
  along.push(flow.x,flow.y,flow.z);
  // Lay the strands along the tail: standing straight out they read as a bottle brush.
  normal.addScaledVector(flow,cap?.2:.62).normalize();dummy.quaternion.setFromUnitVectors(up,normal);dummy.rotateY(angle);dummy.scale.set(1,length*(.88+random()*.22),1);dummy.updateMatrix();matrices.push(dummy.matrix.clone());
 }
 const strand=fibreBundle(strands==='fine',strands==='remote');strand.setAttribute('spine',new T.InstancedBufferAttribute(new Float32Array(roots),4));strand.setAttribute('along',new T.InstancedBufferAttribute(new Float32Array(along),3));strand.userData.shared=true;
 const tip=round?null:new T.SphereGeometry(skinRadius(1),16,12).translate(...end);
 if(tip){tip.setAttribute('spine',new T.Float32BufferAttribute(Array.from({length:tip.attributes.position.count},()=>[end.x,end.y,end.z,1]).flat(),4));tip.userData.shared=true;}
 const result={geometry,tip,strand,matrices,count};cache.set(key,result);return result;
}

const v3=a=>`vec3(${a.map(n=>n.toFixed(3)).join(',')})`;
// Each point turns about the root by an angle that grows towards the tip, so the length never stretches.
const swayCode=`attribute vec4 spine;uniform vec4 tailSway;
vec3 tailTurn(vec3 v,float t){vec2 a=tailSway.xy*t+tailSway.zw*t*t,c=cos(a),s=sin(a);v=vec3(v.x,v.y*c.y-v.z*s.y,v.y*s.y+v.z*c.y);return vec3(v.x*c.x+v.z*s.x,v.y,v.z*c.x-v.x*s.x);}
// The centre line slides over the coat instead of entering the body, and stays above the ground.
vec3 tailPoint(vec3 p){float t=spine.w;vec3 c=tailTurn(spine.xyz,t),o=c-${v3(BODY)};float d=length(o),limit=.80+.12*smoothstep(.25,.6,t);
c+=o/max(d,.001)*max(0.,limit-d)*smoothstep(.12,.42,t);c.y=max(c.y,-.40);return c+tailTurn(p-spine.xyz,t);}
`;
const dyeCode='uniform vec4 tailDye;varying float tailHeight;\n',dyeMix='if(tailDye.w>.5)diffuseColor.rgb=mix(diffuseColor.rgb,tailDye.rgb,tailHeight);\n#include <color_fragment>';
function dyed(shader,uniforms){Object.assign(shader.uniforms,uniforms);shader.vertexShader='varying float tailHeight;\n'+swayCode+shader.vertexShader;shader.fragmentShader=dyeCode+shader.fragmentShader.replace('#include <color_fragment>',dyeMix);}
const height=`tailHeight=smoothstep(-.60,.62,spine.y${ROOT[1].toFixed(2)});`;
function skinMaterial(material,uniforms){
 const paint=material.clone();paint.onBeforeCompile=shader=>{
  dyed(shader,uniforms);shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\ntransformed=tailPoint(transformed);${height}`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.97,.715,.49),.52)*.86;\n#include <opaque_fragment>');
 };
 paint.customProgramCacheKey=()=>'plush-tail-skin-3';return paint;
}
function coatMaterial(uniforms){
 const paint=new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide});paint.onBeforeCompile=shader=>{
  dyed(shader,uniforms);coatShading(shader);
  shader.vertexShader='attribute vec3 along;varying float strandT;varying float glint;varying float faceSoft;\n'+shader.vertexShader
   // Light the coat by the roundness of the tail, not by the lay of each strand.
   .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(instanceMatrix[3].xyz-spine.xyz+along*.02)*mat3(instanceMatrix);')
   .replace('#include <project_vertex>',`strandT=uv.x;faceSoft=0.;${height}
    vec3 root=instanceMatrix[3].xyz;float h=strandT,len=length(instanceMatrix[1].xyz),seed=fract(sin(dot(root,vec3(13.23,32.17,8.24)))*4375.1);
    vec3 field=sin(root.yzx*23.+sin(17.*root.zxy+1.3))+.45*cos(root.zxy*41.+sin(29.*root.xyz));
    glint=.24*field.y+.22*field.x+.28*seed-.05;
    vec3 p=(instanceMatrix*vec4(transformed,1.)).xyz;
    // Neighbours bend into shared locks, then fall towards the tip.
    p+=len*h*(field*.17+along*.34*h-vec3(0.,.10*h,0.)+.09*vec3(sin(9.*h+seed*6.28),0.,cos(8.*h+seed*6.28)));
    vec4 mvPosition=modelViewMatrix*vec4(tailPoint(p),1.);gl_Position=projectionMatrix*mvPosition;`);
 };
 paint.customProgramCacheKey=()=>'plush-tail-coat-1';return paint;
}

export function createCharacterTail(parent,{velvet,remote=false,fine=false}){
 const root=new T.Group();root.name='plush-tail';root.position.set(...ROOT);parent.add(root);
 const sway=new T.Vector4(),uniforms={tailSway:{value:sway},tailDye:{value:new T.Vector4()}},skin=skinMaterial(velvet,uniforms),coat=coatMaterial(uniforms),depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 depth.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader=swayCode+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=tailPoint(transformed);');};depth.customProgramCacheKey=()=>'plush-tail-depth-3';
 const choices=new Map(),coats=[],matrix=new T.Matrix4(),scale=new T.Vector3();root.userData.sway=sway;
 for(const [id,round]of [['tail-cat',false],['tail-round',true]]){
  const data=tailGeometry(round,remote?'remote':fine?'fine':'play'),group=new T.Group(),capacity=remote?Math.round(data.count*.25):data.count,fur=new T.InstancedMesh(data.strand,coat,capacity);
  group.name=id;fur.name=id+'-coat';fur.frustumCulled=false;for(let i=0;i<capacity;i++)fur.setMatrixAt(i,data.matrices[i]);
  for(const geometry of [data.geometry,data.tip])if(geometry){const mesh=new T.Mesh(geometry,skin);mesh.name=geometry===data.tip?id+'-tip':id+'-body';mesh.castShadow=true;mesh.customDepthMaterial=depth;group.add(mesh);}
  group.add(fur);group.visible=false;root.add(group);choices.set(id,group);coats.push({fur,data,capacity});
 }
 let selected='',before=null,yaw=0;const at=new T.Vector3(),base=[0,0],speed=[0,0],tip=[0,0],whip=[0,0];root.visible=false;
 function rest(){before=null;for(const a of [base,speed,tip,whip])a[0]=a[1]=0;sway.set(0,0,0,0);}
 return {
  select(items){selected=items.find(id=>choices.has(id))||'';for(const[id,g]of choices)g.visible=id===selected;root.visible=!!selected;rest();},
  color(color,top){skin.color.set(color);skin.sheen=.45;skin.sheenColor.set(color);skin.emissive.set(color);skin.emissiveIntensity=velvet.emissiveIntensity;coat.color.set(color);const c=new T.Color(top||color);uniforms.tailDye.value.set(c.r,c.g,c.b,top?1:0);},
  groom(fluff){scale.set(1,.65+fluff/100*.35,1);for(const {fur,data,capacity}of coats){for(let i=0;i<capacity;i++)fur.setMatrixAt(i,matrix.copy(data.matrices[i]).scale(scale));fur.instanceMatrix.needsUpdate=true;}},
  setViewDetail(pixels){const density=T.MathUtils.clamp((Math.max(0,pixels)/220)**1.25,remote?.35:.3,1);for(const {fur,capacity}of coats)fur.count=Math.max(1,Math.round(capacity*density));},
  dispose(){depth.dispose();},
  /** Two damped springs, one following the other. They are driven by how the character really moves, so walking, running, jumps, stops and turns need no cases. */
  pose({time=0,phase=0,walking=false,still=false,spa=false,yaw:heading=0,position}){
   root.visible=!!selected&&!spa;if(!root.visible||still){rest();return;}
   const dt=before===null?0:time-before;
   // The first frame, a pause and a teleport start from rest instead of whipping the tail.
   if(before===null||dt<0||dt>.3||position&&at.distanceToSquared(position)>6.25){rest();before=time;yaw=heading;if(position)at.copy(position);return;}
   if(!dt)return;before=time;
   const turn=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))/dt,rise=position?(position.y-at.y)/dt:0,pace=position?Math.min(1,Math.hypot(position.x-at.x,position.z-at.z)/dt/8):walking?.4:0;yaw=heading;if(position)at.copy(position);
   const step=walking?1:0,clamp=T.MathUtils.clamp;
   const goal=[clamp(-turn*.085,-.42,.42)+Math.sin(time*1.35)*.07*(1-pace)+step*Math.sin(phase)*(.09+.05*pace),clamp(-rise*.085,-.38,.42)+Math.sin(time*1.1)*.035+step*Math.cos(phase*2)*.05-pace*.10];
   for(let left=Math.min(dt,.1);left>1e-5;){const h=Math.min(left,1/90);left-=h;for(let k=0;k<2;k++){speed[k]+=((goal[k]-base[k])*70-speed[k]*10)*h;base[k]+=speed[k]*h;whip[k]+=((base[k]-tip[k])*46-whip[k]*5.5)*h;tip[k]+=whip[k]*h;}}
   for(const a of [base,tip])for(let k=0;k<2;k++)a[k]=clamp(a[k],-.6,.6);
   sway.set(base[0],base[1],clamp((tip[0]-base[0])*1.6+tip[0]*.45,-.7,.7),clamp((tip[1]-base[1])*1.6+tip[1]*.45,-.7,.7));
  }
 };
}
