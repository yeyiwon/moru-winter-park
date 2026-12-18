import {comb} from './pile-guides.js';
// Index nearby guides once. Check the full set if two neighbours aren't within reach.
const bins=new Map();
function cell(x,y,z){return Math.floor(x*6)*1024+Math.floor(y*6)*32+Math.floor(z*6)}
for(const lock of comb){
 const k=cell(...lock[0]);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let h=-1;h<=1;h++){
  const key=k+i*1024+j*32+h;
  if(!bins.has(key))bins.set(key,[]);
  bins.get(key).push(lock);
 }
}
import {festivalLight} from './show-reflection.js';
import {fibreBundle} from './fibre-bundle.js';
import * as T from './vendor/three.module.js';
import {createCompanion as original} from './companion-base.js';
import {readAppearance,selectedItems} from './wardrobe.js';
import {createFurGradient} from './fur-gradient.js';
const {smoothstep:s,clamp}=T.MathUtils;
function makePile(count,outdoor,remote){
 // Static local-space waves gather adjacent fibres into rounded locks.
 const locks=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
 const geometry=fibreBundle(false,remote);
 geometry.setAttribute('lockGuide',locks);
 const mat=new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide});
 const dye=createFurGradient([mat]),base=mat.onBeforeCompile,lag=new T.Vector3(),pressure=new T.Vector3();
 mat.customProgramCacheKey=()=> 'round-fur-'+outdoor;
 mat.onBeforeCompile=shader=>{
  base(shader);shader.uniforms.festivalLight=festivalLight;shader.uniforms.lag={value:lag};shader.uniforms.pressure={value:pressure};
  shader.vertexShader='attribute vec4 lockGuide;uniform vec3 lag;uniform vec3 pressure;varying float strandT;varying float glint;varying float faceSoft;\n'+shader.vertexShader
   .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    strandT=uv.x;
    vec3 N=normalize(instanceMatrix[1].xyz);
    vec3 root=instanceMatrix[3].xyz;
    // Fibre paths share a curved guide field at the lock scale.
    vec3 p=root;
    float seed=fract(sin(dot(root,vec3(13.23,32.17,8.24)))*4375.1);
    faceSoft=smoothstep(.27,.57,p.z)*(1.-smoothstep(.4,.65,abs(p.x)));
    float h=strandT;
    float q=uv.y*6.283185;
    vec3 field=sin(p.yzx*12.+sin(9.*p.zxy+1.3))+0.45*cos(p.zxy*23.+sin(17.*p.xyz));
    vec3 fold=sin(29.*p+1.3*field+sin(19.*p.zxy));
    vec3 wave=sin(53.*p.zxy+field+2.*h);
    vec3 guide=(field*.095-.065*fold+.042*wave)*(1.-.58*faceSoft);
    guide.y-=.23+.19*faceSoft;guide.x+=.21*sin(30.*p.y+17.*p.x+4.*h)*h;guide.y+=.26*cos(26.*p.x+18.*p.z+5.*h)*h;
    guide.x+=p.x*(p.y*.65-.06);
    guide.y+=.11*field.x;
    guide+=.093*sin(vec3(27.,21.,25.)*p.zxy+3.7*h+field.xyz);
    guide.x+=.25*faceSoft*sin(5.*p.x+.65*p.y);
    guide.z+=.69*smoothstep(.15,.68,p.y);
    vec3 flow=guide+lockGuide.xyz*(.36+.64*h)+lag*h+cross(N,vec3(0.,lag.x,0.))*h;
    flow-=N*dot(flow,N);
    float roll=sin(12.*p.y+9.*p.x+2.*field.z);
    glint=.45*roll+.26*field.y+.28*seed+1.08*lockGuide.w;
    float contact=smoothstep(.74,.99,dot(N,vec3(pressure.x,0.,pressure.y)))*pressure.z;
    float fit=1.-.94*contact;
    float crimp=sin(h*9.+seed*6.28+q*.55);
    float loose=smoothstep(.86,1.,seed);
    transformed.y*=fit*(.89+.08*seed+.12*loose+.026*roll+.044*crimp+.106*lockGuide.w);
    // Curl each lock together, leaving the roots anchored.
    float curlPhase=9.4*h+field.x*2.1+field.z;
    flow+=h*.099*vec3(sin(curlPhase),cos(curlPhase),sin(curlPhase+1.4));
    flow-=N*dot(flow,N);
    flow=fit*(flow+.085*cos(4.*h+q)*h*vec3(1.,0.,.45));
    transformed.x+=h*(.006+.007*loose)*crimp;
    transformed.z+=h*.008*cos(9.*h+q*.4+seed*6.);
   `).replace('#include <project_vertex>',`vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
    mvPosition.xyz+=flow*strandT*position.y*length(instanceMatrix[1].xyz);
    float handClear=1.-smoothstep(.071,.211,length(vec2(abs(mvPosition.x)-.81,mvPosition.y+.286)));
    mvPosition.z-=max(0.,mvPosition.z-.25)*handClear*smoothstep(.04,.20,root.z);
    // Fit only the free length to a round envelope, preserving each anchor.
    vec3 center=vec3(0.,.012,0.);
    vec3 offset=mvPosition.xyz-center;
    float radius=length(offset);
    float limit=.843+.009*roll+.013*lockGuide.w+.017*loose;
    float excess=max(0.,radius-limit);
    mvPosition.xyz-=offset*(.94*excess/max(.001,radius));
    mvPosition.z+=.046*root.z*h*smoothstep(.26,.58,abs(root.x))*(1.-faceSoft);
    // Ease tufts back around the face in model space so the far eye clears at 45 degrees.
    vec2 eyeDelta=vec2((abs(mvPosition.x)-.205)*.72,(mvPosition.y-.075)*.83);
    float clearEye=(1.-smoothstep(.105,.267,length(eyeDelta)))*smoothstep(.43,.56,root.z);
    mvPosition.z-=max(0.,mvPosition.z-.654-.052*(1.-smoothstep(.0,.19,abs(mvPosition.x))))*clearEye;
    mvPosition=modelViewMatrix*mvPosition;
    gl_Position=projectionMatrix*mvPosition;`);
  shader.fragmentShader='uniform vec3 festivalLight;varying float strandT;varying float glint;varying float faceSoft;\n'+shader.fragmentShader
   .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal*=faceDirection;')
   .replace('#include <opaque_fragment>',`float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    float silk=smoothstep(.25,1.,strandT);
    outgoingLight*=mix(.72+.19*faceSoft,1.02,smoothstep(.0,.85,strandT))*(.99+.185*glint);
    vec3 sheenColor=sqrt(max(diffuseColor.rgb,vec3(0.)));
    outgoingLight+=sheenColor*silk*(.014+.27*edge)*(.7+.5*glint);
    
    ${outdoor?`// A broad sky reflection keeps fine fibres legible against white ground.
    float sky=clamp(.5+.5*normal.y,0.,1.);
    vec3 bounce=vec3(1.12,.81,.56)*(.76+.24*sky)*(.89+.19*glint);
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*bounce,.46);
    outgoingLight+=sheenColor*(.03+.19*edge)*sky;
    outgoingLight+=sheenColor*edge*sky*silk*(vec3(.13,.105,.078)+festivalLight*1.8);`:''}
    #include <opaque_fragment>`);
 };
 const mesh=new T.InstancedMesh(geometry,mat,count);mesh.name='winter-long-pile';mesh.frustumCulled=false;
 return {mesh,dye,lag,pressure};
}
export function createCompanion(options={}){
 const c=original({...options,lofted:options.detail!=='remote'&&!new URLSearchParams(globalThis.location?.search).has('classic')});
 const remote=options.detail==='remote';
 if(new URLSearchParams(globalThis.location?.search).has('classic'))return c;
 const down=c.group.getObjectByName('plush-fur'),max=down.instanceMatrix.count;
 // Preserve the short undercoat but light its roots using the body normal.
 const warmed=new Set();
 function matchPile(){
  for(const node of [c.group.getObjectByName('plush-body'),c.group.getObjectByName('plush-ear-headband'),...c.feet,...c.group.getObjectsByProperty('name','studio-nap')]){
   const mat=Array.isArray(node.material)?node.material[0]:node.material;
   if(warmed.has(mat))continue;
   warmed.add(mat);
   const before=mat.onBeforeCompile,cache=mat.customProgramCacheKey();
   mat.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.97,.715,.49),.52);\n#include <opaque_fragment>');
   };
   mat.customProgramCacheKey=()=>cache+'-cream';
  }
 }
 const compileDown=down.material.onBeforeCompile;
 down.material.onBeforeCompile=shader=>{
  compileDown(shader);
  shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal*=faceDirection;');
 };
 {
  const under=down.material.onBeforeCompile;
  down.material.onBeforeCompile=shader=>{under(shader);shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.,.73,.52),.39);\n#include <opaque_fragment>')};
  down.material.customProgramCacheKey=()=> 'warm-nap';
 }
 const {mesh,dye,lag,pressure}=makePile(max,true,remote);down.parent.add(mesh);
 const m=new T.Matrix4(),v=new T.Vector3(),shade=new T.Color();

 let keyed=false,key='',look={},scarf=false,robed=false;
 function groom(){
  const items=selectedItems(look.accessory),hat=items.find(x=>x.startsWith('pom-')||['santa','helmet','pine-cap','pumpkin-cap','ghost-cap','witch-hat','moon-cap'].includes(x));
  const hood=!robed&&items.some(id=>id.startsWith('hood-'));
  const id=[look.fluff,hood,hat,robed,items.includes('dino-hood'),items.includes('goggles'),scarf].join('/');
  if(id===key)return;key=id;
  for(let i=0;i<max;i++){
   down.getMatrixAt(i,m);v.setFromMatrixPosition(m);
   const {x,y,z}=v;
   if(!keyed){
    let nearest,dist=9,second=9;
    for(const lock of bins.get(cell(x,y,z))||comb){
     const a=lock[0],d=(x-a[0])**2+(y-a[1])**2+(z-a[2])**2;
     if(d<dist){second=dist;dist=d;nearest=lock}else if(d<second)second=d
    }
    if(second>1/36){
     dist=second=Infinity;
     for(const lock of comb){
      const a=lock[0],d=(x-a[0])**2+(y-a[1])**2+(z-a[2])**2;
      if(d<dist){second=dist;dist=d;nearest=lock}else if(d<second)second=d;
     }
    }
    const [a,b,t]=nearest, weight=1-.65*s(z,.38,.58)*(1-s(Math.abs(x),.22,.45));
    const delta=(d,k)=>weight*(5.85*(a[k]-d)*s(second-dist,0,.003)+1.95*(t[k]-b[k]));
    mesh.geometry.attributes.lockGuide.setXYZW(i,delta(x,0),delta(y,1),delta(z,2),1.05-2*s(Math.sqrt(dist),.01,.088));
   }
   const face=1-s(z,.38,.60)*(1-s(Math.hypot(x*.78,y-.05),.21,.44));
   const arm=1-.84*(1-s(Math.hypot(y+.31,z-.13),.12,.34))*s(Math.abs(x),.4,.58);
   const foot=.15+.85*s(y,-.70,-.43);
   // Fit only the footprint of the brim. Keep the temple and cheek silhouette.
   const radius=hat==='helmet'?.64:.43;
   let cap=1;
   if(hat==='pumpkin-cap'&&y>0){
    // Match the pumpkin's tapered lobes. Outside the footprint, retain full loft.
    const rib=.93+.07*Math.cos(9*Math.atan2((z+.035)/.42,x/.47));
    const rho=Math.hypot(x/.47,(z+.035)/.42)/rib;
    const bottom=.962-.245*Math.sqrt(Math.max(0,1-rho*rho));
    cap=1-.70*s(y+.185-bottom,0,.20)*(1-s(rho,.79,1));
   }else if(hat!=='pumpkin-cap'&&hat){
    cap=1-.82*s(y,.46,.69)*(1-s(Math.hypot(x,(z+.035)/.91),radius-.085,radius+.105));
   }
   const neckline=-.065-.125*z/Math.max(.001,Math.hypot(x*.91,z));
   const cloth=robed?.016+.984*s(y-neckline,.015,.23):1;
   const strap=items.includes("goggles")?.04+.96*s(Math.abs(y-.09),.09,.235):1;
   // Keep the cheek loft above the knot, and tuck only fibres under the rim.
   const cheekClearance=s(y,-.43,-.15);
   const opening=.045+.955*s(z,.39-.11*cheekClearance,.58-.10*cheekClearance);
   const collar=hood?opening:scarf?.04+.96*s(Math.abs(y+.195+z*.14),.075,.175):1;
   const wave=Math.sin(31*x+7*z+Math.sin(15*y))*Math.cos(27*y-14*z);
   // Tufts share a broad wave, with a few finer guard hairs above it.
   const crown=s(y,.05,.73),chin=1-s(y,-.7,-.21);
   const flank=s(Math.abs(x),.29,.71);
   const handZone=(1-s(Math.hypot((y+.31)*.97,(z-.32)*.77),.155,.34))*s(Math.abs(x),.41,.585);
   const eyeZone=s(z,.43,.60)*(1-s(Math.hypot(Math.abs(x)-.205,(y-.09)*.86),.064,.235));
   const cheek=.022*flank*(1-s(y,.12,.69))*s(y,-.70,-.51);
   const loft=.224-.118*crown-.109*chin+cheek+.025*flank*(1-s(y,-.43,-.12));
   const len=loft*(1+.035*wave+.051*Math.sin(i*17.2))*(1-.93*eyeZone)*(1-.73*handZone)*foot*cap*cloth*collar*strap;
   m.scale(v.set(1,len,1));mesh.setMatrixAt(i,m);
   mesh.setColorAt(i,shade.setScalar(.94+.05*wave+.045*Math.sin(33*i)));
  }
  keyed=true;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
 }
 function customize(o){
  c.customize(o);matchPile();look=readAppearance(o);mesh.material.color.copy(down.material.color);
  dye.update(look.fur||'#f4eee5',look.furTop);mesh.material.emissive.set(0);mesh.material.emissiveIntensity=0;groom();
 }
 let prev,heading=0;
 const goal=new T.Vector3();
 function pose(o={}){
  c.pose(o);if(robed!==(o.room==='ryokan')){robed=!robed;groom()}
  pressure.setScalar(0);if(o.room==="lodge"&&o.heldItem)pressure.set(0,1,.46);
  if(scarf)c.group.getObjectByName('winter-scarf').visible=true;
  const t=o.time||0,dt=t-prev,yaw=c.group.rotation.y;
  if(o.still||prev===undefined||dt<0||dt>.25)lag.setScalar(0);
  else if(dt>0){
   const turn=Math.atan2(Math.sin(yaw-heading),Math.cos(yaw-heading))/dt;
   const step=o.walking?1:0;
   goal.set(clamp(-turn*.065,-.31,.31)+step*.09*Math.sin(o.phase||0),step*.13*Math.cos(2*(o.phase||0))-(o.mode==='ski'?.32*(o.landing||0):0),-step*.15);
   lag.lerp(goal,1-Math.exp(-dt*12));
  }
  heading=yaw;prev=t;
 }
 function setViewDetail(px=Infinity){c.setViewDetail(px);
  if(remote){mesh.visible=px>=50;mesh.count=max;return}
  mesh.count=Math.min(max,Math.max(down.count,Math.round(max*.12)));
  // The outer coat hides most of the short pile at play distance.
  if(options.world)down.count=Math.round(down.count*(.48+.52*s(px,180,370)));}
 const standard=mesh.geometry;
 let fine;
 function photoQuality(on){
  if(on)fine??=fibreBundle(true).setAttribute('lockGuide',standard.getAttribute('lockGuide'));
  mesh.geometry=on?fine:standard;
 }
 function dispose(){mesh.geometry=standard;fine?.dispose();c.dispose()}
 if(!options.world&&!remote)photoQuality(true);
 customize({});const wrapped=Object.create(c);return Object.assign(wrapped,{press(side,yaw,amount){pressure.set(side*Math.cos(yaw),side*Math.sin(yaw),amount)},customize,pose,setViewDetail,photoQuality,dispose,reviewScarf(on){scarf=on;groom()}});
}
