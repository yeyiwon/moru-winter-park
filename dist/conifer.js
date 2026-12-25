import * as T from './vendor/three.module.js';
import {latticeUniform,latticeCode} from './noise-lattice.js';
// One spruce for the whole world: alpha-cut needle sprigs on drooping boughs, bark in the same
// texture so a tree is a single draw. The signature tree only asks for more, smaller sprigs.
export const windTime={value:0};
const BARK=.94;
function sprigTexture(){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');if(!g?.createLinearGradient)return null;
 let seed=77;const r=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
 g.fillStyle='#1c332b';g.globalAlpha=.004;g.fillRect(0,0,240,512);g.globalAlpha=1;g.lineCap='round';
 const twig=(x0,y0,a,len,needle)=>{
  const dx=Math.sin(a),dy=-Math.cos(a);g.strokeStyle='#4a3a2c';g.lineWidth=needle*.12;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0+dx*len,y0+dy*len);g.stroke();
  for(let i=0;i<len*.95;i++){const t=i/(len*.95),side=i%2?1:-1,b=a+side*(.55+r()*.65)*(1-t*.55),l=needle*(.75+r()*.45)*(1-t*.35),x=x0+dx*len*t,y=y0+dy*len*t,v=r();
   g.strokeStyle=`rgb(${28+v*38|0},${58+v*52|0},${50+v*36|0})`;g.lineWidth=2.1+r()*1.3;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.sin(b)*l*.6,y-Math.cos(b)*l*.6,x+Math.sin(b*.92)*l,y-Math.cos(b*.92)*l);g.stroke();}
 };
 for(const [t,l]of [[.08,118],[.3,104],[.52,80]])for(const s of [-1,1])twig(120,505-t*480,s*(.72+r()*.12),l,30);
 twig(120,508,0,478,40);
 const bark=g.createLinearGradient(240,0,256,0);bark.addColorStop(0,'#2b221c');bark.addColorStop(.5,'#5a4837');bark.addColorStop(1,'#2b221c');g.fillStyle=bark;g.fillRect(240,0,16,512);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.name='spruce-sprig';return t;
}
let map;const texture=()=>map===undefined?(map=sprigTexture()):map;
/** Boughs in real units: `radius(t)` is the canopy reach at whorl t, `size` the length of one sprig. */
export function spruceGeometry({height=32,base=3,rise=height*.79,radius=t=>height*.286*(1-t*.94),whorls=30,perWhorl=15,size=1.25,trunk=[.42,.05],seed=591,droop=1,core=true,boughs=true,sparse=false}={}){
 let s=seed;const rand=()=>{s=s*16807%2147483647;return(s-1)/2147483646;};
 const position=[],normal=[],uv=[],bough=[],index=[],V=T.Vector3,up=new V(0,1,0),n=new V();
 const vertex=(p,nx,ny,nz,u,v,reach,shade,phase)=>{position.push(p.x,p.y,p.z);normal.push(nx,ny,nz);uv.push(u,v);bough.push(reach,shade,phase);return position.length/3-1;};
 // A sprig is folded along its twig, so it keeps a profile from the side and holds snow on its spine.
 const sprig=(p,dir,length,reach,shade,phase,twist)=>{
  const side=new V().crossVectors(dir,up).normalize();if(!Number.isFinite(side.x)||side.lengthSq()<.01)side.set(1,0,0);side.applyAxisAngle(dir,twist);const lift=new V().crossVectors(side,dir).normalize(),w=length*.33;
  const out=new V(p.x,0,p.z).normalize(),k=[];for(const t of [0,1]){const c=p.clone().addScaledVector(dir,length*t);c.y-=length*.1*t*t*droop;for(const x of [-1,0,1]){const q=c.clone().addScaledVector(side,x*w).addScaledVector(lift,x?-w*.32:w*.1);n.copy(lift).multiplyScalar(.75).addScaledVector(out,.62).addScaledVector(side,x*.38).normalize();k.push(vertex(q,n.x,n.y,n.z,(.5+x*.5)*BARK,t,Math.min(1,reach+t*length*.04),shade,phase));}}
  index.push(k[0],k[1],k[3],k[1],k[4],k[3],k[1],k[2],k[4],k[2],k[5],k[4]);};
 const limb=(a,b,r0,r1,sides,reach,phase)=>{const d=b.clone().sub(a).normalize(),x=new V().crossVectors(d,Math.abs(d.y)>.9?new V(1,0,0):up).normalize(),z=new V().crossVectors(d,x),first=position.length/3;for(const [p,r,v]of [[a,r0,0],[b,r1,1]])for(let i=0;i<=sides;i++){const q=i/sides*Math.PI*2,e=x.clone().multiplyScalar(Math.cos(q)).addScaledVector(z,Math.sin(q));vertex(p.clone().addScaledVector(e,r),e.x,e.y,e.z,BARK+.01+.045*(i%2),v,reach*v,.8,phase);}for(let i=0;i<sides;i++){const k=first+i,m=k+sides+1;index.push(k,k+1,m,k+1,m+1,m);}};
 limb(new V(),new V(0,height*.55,0),trunk[0],trunk[0]*.5,8,0,0);limb(new V(0,height*.55,0),new V(0,height*.965,0),trunk[0]*.5,trunk[1]*.4,6,0,0);
 for(let layer=0;layer<whorls;layer++){
  const t=layer/(whorls-1),y0=base+t*rise,R=radius(t),count=Math.max(5,Math.round(perWhorl*(1-t*.5)));
  for(let j=0;j<count;j++){
   const a=(j+rand()*.45)/count*Math.PI*2+layer*2.399,R0=R*(.86+rand()*.17),y=y0+(rand()-.5)*rise/whorls*.9,ca=Math.cos(a),sa=Math.sin(a),phase=rand()*6.283;
   // Old lower boughs sag and turn up at the tip; young ones near the leader still climb.
   const pitch=(T.MathUtils.lerp(-.30,.42,t**1.25)+(rand()-.5)*.1)*droop,curl=T.MathUtils.lerp(.20,-.1,t);
   const at=u=>new V(ca*R0*u,y+R0*(pitch*u+curl*u*u*u),sa*R0*u),along=u=>new V(ca,pitch+curl*3*u*u,sa).normalize();
   if(boughs)limb(at(0),at(.7),Math.max(.012*height/32,R0*.012),R0*.004,3,.3,phase);
   // Leading boughs are shorter than a full sprig: shrink it, or it starts behind the trunk.
   if(sparse){sprig(at(.06),along(.35),R0*1.02,1,.86,phase,(rand()-.5)*.5);continue;}
   const steps=Math.max(2,Math.round(R0*.86/(size*.36))),tuft=Math.min(size,R0*1.1+size*.3);
   for(let i=0;i<=steps;i++){
    const u=.12+.88*i/steps,p=at(Math.max(0,Math.min(1,u)-tuft*.55/R0*(i===steps?1:.3))),d=along(u),shade=.28+.72*u;
    if(i===steps||i%2===0)sprig(p,d,tuft*(i===steps?1:.9),u,shade,phase,(rand()-.5)*1.3);
    if(i===steps)continue;const span=R0*(.40*(1-u*.72)+.05);
    for(const side of [-1,1]){const heading=a+side*(.92-u*.28+rand()*.18),dir=new V(Math.cos(heading),d.y*.7-.05-rand()*.42*droop,Math.sin(heading)).normalize(),n=Math.max(1,Math.round(span/(size*.62)));
     for(let k=0;k<n;k++)sprig(p.clone().addScaledVector(dir,k*size*.6),dir,tuft*(.82+rand()*.26)*(n===1?Math.min(1,.62+span/size*.4):1),Math.min(1,u+k*.06),shade*(.7+.3*(k+1)/n),phase,(rand()-.5)*2.5);}
   }
  }
 }
 // Leader.
 const top=new V(0,base+rise,0),tip=height*.985-top.y;for(let i=0;i<9;i++){const a=i*2.399,u=i/9;sprig(new V(0,top.y+tip*u*.8,0),new V(Math.cos(a)*(.8-u*.5),.75,Math.sin(a)*(.8-u*.5)).normalize(),Math.min(size,tip*.55)*(1-u*.35),.25,.9,a,0);}
 if(core){const c=new T.ConeGeometry(radius(0)*(sparse?.5:.2),rise*.95,sparse?6:9,1,true),p=c.attributes.position,m=c.attributes.normal,first=position.length/3;for(let i=0;i<p.count;i++)vertex(new V(p.getX(i),p.getY(i)+base+rise*.49,p.getZ(i)),m.getX(i),m.getY(i),m.getZ(i),BARK+.012,.5,0,.4,0);for(const i of c.index.array)index.push(first+i);c.dispose();}
 // Outer sprigs draw first, so the depth test rejects most of the shaded needles behind them.
 const order=Array.from({length:index.length/3},(_,i)=>i).sort((a,b)=>bough[index[b*3]*3]-bough[index[a*3]*3]||a-b),sorted=order.flatMap(i=>[index[i*3],index[i*3+1],index[i*3+2]]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('bough',new T.Float32BufferAttribute(bough,3));g.setIndex(sorted);return g;
}
/** `garland` = {base,rise,turns,phase,count,radius:[bottom,top]}: each bulb of that helix lights the needles round it. */
export function spruceMaterial({snow=1,sway=1,scale=1,garland=null,glow={value:1},pass=''}={}){
 const m=new T.MeshStandardMaterial({map:texture(),color:texture()?'#ffffff':'#2f5548',alphaTest:texture()&&pass!=='shade'?.42:0,roughness:.86,side:T.DoubleSide,envMapIntensity:.7});
 const patch=shader=>{shader.uniforms.windTime=windTime;shader.vertexShader='attribute vec3 bough;uniform float windTime;varying vec3 vBough;varying vec3 vTree;varying vec3 vTreeWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vBough=bough;vTree=position;
{vec3 root=vec3(modelMatrix[3].xyz);
#ifdef USE_INSTANCING
root+=instanceMatrix[3].xyz;
#endif
float gust=.55+.45*sin(windTime*.31+root.x*.021+root.z*.017),slow=sin(windTime*1.05+bough.z+root.x),quick=sin(windTime*3.7+bough.z*3.+position.y*1.7/${scale.toFixed(3)});
float bend=bough.x*bough.x*gust*${(sway*scale).toFixed(4)};transformed+=vec3(slow*.045+quick*.008,slow*.06+quick*.012,cos(windTime*.93+bough.z)*.045)*bend;}`);};
 m.onBeforeCompile=shader=>{patch(shader);shader.uniforms.treeGlow=glow;shader.uniforms.latticeMap=latticeUniform;
  if(pass)shader.vertexShader='invariant gl_Position;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 treeWorld=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ntreeWorld=instanceMatrix*treeWorld;\n#endif\nvTreeWorld=(modelMatrix*treeWorld).xyz;');
  shader.fragmentShader=latticeCode+'varying vec3 vBough;varying vec3 vTree;varying vec3 vTreeWorld;uniform float treeGlow;float treeSnow=0.;\nfloat treeHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n\n#define treeNoise lattice3\n'+shader.fragmentShader
  .replace('#include <map_fragment>',`#include <map_fragment>
#ifdef USE_MAP
{float needles=step(vMapUv.x,${BARK.toFixed(3)});vec2 tx=vMapUv*vec2(256.,512.);float mip=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))));
// Mip averaging thins needles; restoring coverage keeps far crowns full.
diffuseColor.a=mix(1.,min(1.,diffuseColor.a*(1.+mip*.42)),needles);
float spine=1.-abs(vMapUv.x/${BARK.toFixed(3)}-.5)*2.;
// Only a snowy spine can fill a gap between needles; every other gap leaves before the noise.
if(needles>.5&&diffuseColor.a<.42&&(spine<.4||!gl_FrontFacing))discard;
float gap=diffuseColor.a-.5;
// Fine snow edges only where a pixel can show them; far crowns keep the broad drift.
float lump=treeNoise(vTreeWorld*${(2.6/scale).toFixed(3)})*.52+.24;if(mip<3.5)lump+=treeNoise(vTreeWorld*${(9/scale).toFixed(3)})*.28-.14;if(mip<1.8)lump+=treeNoise(vTreeWorld*${(31/scale).toFixed(3)})*.2-.1;
float clump=mip<2.6?treeNoise(vTreeWorld*${(5.2/scale).toFixed(3)}+4.)-.5:0.;lump+=clump*.42;
treeSnow=needles*${snow.toFixed(2)}*smoothstep(.49,.63,lump*.8+spine*.36+vBough.y*.1-.17)*smoothstep(-.1,.25,(gl_FrontFacing?1.:-1.));
diffuseColor.a=max(diffuseColor.a,treeSnow*smoothstep(.54,.76,spine+lump*.62-.42+gap*.5)*step(.02,vMapUv.y)*step(vMapUv.y,.93));
// Foliage opens in front of the lens instead of fading as one block.
{float d=distance(cameraPosition,vTreeWorld);diffuseColor.a*=step(treeHash(vec3(gl_FragCoord.xy,1.)),smoothstep(.6,2.4,d));}
diffuseColor.rgb*=.8+.5*treeNoise(vTreeWorld*${(1.1/scale).toFixed(3)}+vBough.z);
// Light fades towards the trunk where outer boughs cover the inner ones.
diffuseColor.rgb*=mix(.30,1.12,vBough.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.86,.95)*mix(.5,1.,vBough.y)*(.74+.3*spine+clump*.5),treeSnow);}
#endif`)
  .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,treeSnow*.45));{float roll=(vMapUv.x/.940-.5)*treeSnow;normal=normalize(normal+normalize(dFdx(vViewPosition)*dFdx(vMapUv.x)+dFdy(vViewPosition)*dFdy(vMapUv.x)+1e-6)*-roll*1.1);};')
  .replace('#include <opaque_fragment>',`${garland?`{float turn=(vTree.y-${garland.base.toFixed(3)})/${garland.rise.toFixed(3)}*${garland.turns.toFixed(3)},a=(atan(vTree.z,vTree.x)-${garland.phase.toFixed(3)})/6.2831853,ring=floor(turn-a+.5)+a,t=clamp(ring/${garland.turns.toFixed(3)},0.,1.);
float bulb=t*${(garland.count-1).toFixed(1)},near=(bulb-floor(bulb+.5))/${((garland.count-1)/garland.turns).toFixed(3)}*6.2831853,r=mix(${garland.radius[0].toFixed(3)},${garland.radius[1].toFixed(3)},t);
vec3 gap=vec3((turn-ring)*${(garland.rise/garland.turns).toFixed(3)},near*r,length(vTree.xz)-r);float d2=dot(gap,gap);
// Bulbs reach dark needles and the hollow behind them: the crown glows from within, not only on its skin.
float hollow=1.-vBough.y;outgoingLight+=mix(diffuseColor.rgb,vec3(.25,.17,.07),.34)*vec3(1.,.60,.26)*treeGlow*(.52/(d2+.04)*exp(-d2*.95)+.12+.62*hollow*hollow);}`:''}
// Snow scatters a little of the lamps and sky through itself.
outgoingLight+=diffuseColor.rgb*vec3(.030,.052,.092)*treeSnow;
#include <opaque_fragment>`);
  // Depth pass: the same needles are cut out, nothing is lit. Shade pass: only the needles that won are lit, so no cut-out is left to make.
  if(pass==='depth')shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\ngl_FragColor=vec4(0.);return;');
  if(pass==='shade')shader.fragmentShader=shader.fragmentShader.replace('if(needles>.5&&diffuseColor.a<.42&&(spine<.4||!gl_FrontFacing))discard;','').replace('#include <opaque_fragment>','diffuseColor.a=1.;\n#include <opaque_fragment>');};
 if(pass==='depth')m.colorWrite=false;if(pass==='shade'){m.depthFunc=T.EqualDepth;m.depthWrite=false;}
 m.customProgramCacheKey=()=>'spruce-7-'+[pass,snow,sway,scale,JSON.stringify(garland)].join('/');
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest,side:T.DoubleSide});depth.onBeforeCompile=patch;depth.customProgramCacheKey=()=>'spruce-depth-'+[sway,scale].join('/');m.userData.depth=depth;
 return m;
}
/** Overlapping needles each paid for every lamp. Resolve depth first with a bare cut-out, then light each pixel once. */
export function layFoliageDepth(mesh,options){
 const first=new T.Mesh(mesh.geometry,spruceMaterial({...options,pass:'depth'}));
 first.name=mesh.name+'-depth';first.renderOrder=-1;first.raycast=()=>{};first.userData.cameraIgnore=true;mesh.add(first);return first;
}
// Three silhouettes at unit height, shared by gardens, promenades and the ski village.
const crowns=[],tiers=[{whorls:15,perWhorl:9,size:.115},{whorls:12,perWhorl:6,size:.205},{whorls:6,perWhorl:5,size:.32,boughs:false},{whorls:9,perWhorl:8,size:.3,boughs:false,sparse:true}];
export function smallSpruces(detail=1){const key=detail>.5?0:detail>.1?1:detail>=0?2:3;return crowns[key]||=[591,1871,4409].map((seed,i)=>spruceGeometry({height:1,base:[.1,.14,.08][i],rise:[.83,.79,.85][i],radius:t=>[.235,.2,.265][i]*(1-t*.93),...tiers[key],trunk:[.017,.005],seed,core:true}));}
let shared;export function smallSpruceMaterial(){return shared||=spruceMaterial({snow:1.05,sway:1.1,scale:.16});}
/** Collects {x,y,z,h,turn} and returns instanced trees; `lights` are optional. */
export function plantSpruces(parent,trees,{detail=1,name='spruce-grove',cast=true}={}){
 const kinds=smallSpruces(detail),material=smallSpruceMaterial(),o=new T.Object3D(),meshes=[];
 kinds.forEach((geometry,k)=>{const list=trees.filter((p,i)=>(p.kind??i%3)===k);if(!list.length)return;const mesh=new T.InstancedMesh(geometry,material,list.length);list.forEach((p,i)=>{o.position.set(p.x,p.y||0,p.z);o.rotation.set(0,p.turn??(p.x*1.7+p.z*2.3),0);const w=p.w||1;o.scale.set(p.h*w,p.h,p.h*w);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});mesh.name=name;mesh.castShadow=cast;mesh.receiveShadow=true;mesh.customDepthMaterial=material.userData.depth;mesh.userData.cameraIgnore=true;mesh.computeBoundingSphere();parent.add(mesh);meshes.push(mesh);});return meshes;
}
/** A forest that spends its needles by distance: `sort(x,z)` re-deals every tree between three crowns. */
export function forestSpruces(parent,matrices,{name,near=70,far=190,cast=true}={}){
 const material=smallSpruceMaterial(),point=new T.Vector3(),tiers=[.3,0,-1].map((detail,level)=>smallSpruces(detail).map((geometry,k)=>{
  const mesh=new T.InstancedMesh(geometry,material,matrices.filter((_,i)=>i%3===k).length);mesh.name=name+['','-mid','-distant'][level];
  // Far crowns fall outside the moon shadow box, so they never need a depth pass.
  mesh.castShadow=cast&&!level;mesh.receiveShadow=!level;mesh.customDepthMaterial=material.userData.depth;mesh.userData.cameraIgnore=true;parent.add(mesh);return mesh;}));
 let at=null;
 function sort(x,z){
  if(at&&Math.hypot(x-at.x,z-at.z)<12)return;at={x,z};parent.updateWorldMatrix(true,false);const count=tiers.map(()=>[0,0,0]);
  matrices.forEach((m,i)=>{point.setFromMatrixPosition(m).applyMatrix4(parent.matrixWorld);const d=Math.hypot(point.x-x,point.z-z),level=d<near?0:d<far?1:2;tiers[level][i%3].setMatrixAt(count[level][i%3]++,m);});
  tiers.forEach((row,level)=>row.forEach((mesh,k)=>{mesh.count=count[level][k];mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;mesh.boundingSphere=null;}));
 }
 sort(0,0);return{sort,meshes:tiers.flat()};
}
