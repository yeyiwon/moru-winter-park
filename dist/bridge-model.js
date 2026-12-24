import * as T from './vendor/three.module.js';
import {festivalLight} from './show-reflection.js';
import {bridgeHalfWidth,bridgeHeight,landforms,landDistance} from './world-layout.js';
import {lakeLevel} from './lake.js';

// Everything a bridge is built from shares one material. The static batcher keeps position, normal, uv and
// colour, so the surface description travels in those: colour r = tone of the piece, g = 0 timber, .5 stone,
// 1 settled snow, b = metres to the nearer landing / 8 on the deck (-1 elsewhere). uv = metres along and across.
const TIMBER=0,STONE=.5,SNOW=1;
export function bridgeMaterial(){
 // The batcher groups by colour and roughness, so this value must stay unlike any plain material's.
 const material=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.8113,metalness:0});
 material.onBeforeCompile=s=>{
  s.uniforms.festivalLight=festivalLight;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBridge;varying vec3 vBridgeN;varying vec2 vGrain;').replace('#include <project_vertex>','#include <project_vertex>\nvBridge=(modelMatrix*vec4(transformed,1.)).xyz;vBridgeN=normalize(mat3(modelMatrix)*objectNormal);vGrain=uv;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform vec3 festivalLight;varying vec3 vBridge;varying vec3 vBridgeN;varying vec2 vGrain;float bSnow=0.,bRough=.8,bRelief=0.;
float bHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float bNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bHash(i),bHash(i+vec2(1.,0.)),f.x),mix(bHash(i+vec2(0.,1.)),bHash(i+vec2(1.,1.)),f.x),f.y);}`)
  .replace('#include <color_fragment>',`{float tone=vColor.r,px=max(length(dFdx(vBridge)),length(dFdy(vBridge))),fine=1.-smoothstep(.004,.022,px),near=1.-smoothstep(.02,.12,px);
vec2 g=vGrain+vec2(tone*37.,tone*11.);float up=smoothstep(.45,.85,vBridgeN.y),broad=bNoise(vBridge.xz*.55),mid=bNoise(vBridge.xz*2.3+5.),small=bNoise(vBridge.xz*9.+vBridge.y*7.);vec2 turned=vec2(vBridge.x*.8+vBridge.z*.6,vBridge.z*.8-vBridge.x*.6)*3.1+vec2(mid,small)*1.7+11.;float prints=bNoise(turned)*.6+bNoise(turned*2.3)*.4;
vec3 snowTone=vec3(.80,.86,.93)*(.9+.12*small);
if(vColor.g<.25){
 // Sawn larch: long fibres, a few knots, silvered where feet and weather have worn it.
 float fibre=bNoise(vec2(g.x*1.7,g.y*58.))*.6+bNoise(vec2(g.x*5.,g.y*140.))*.4,ring=.5+.5*sin((g.y*34.+bNoise(vec2(g.x*.9,g.y*6.))*7.));
 vec2 cell=vec2(g.x*.55,g.y*3.1),k=fract(cell)-.5;float knot=step(.80,bHash(floor(cell)))*exp(-dot(k*vec2(5.5,3.),k*vec2(5.5,3.))*5.);
 vec3 wood=mix(vec3(.205,.116,.062),vec3(.390,.235,.132),tone*.6+broad*.25);wood=mix(wood,vec3(.255,.235,.215),.38*mid*up);
 wood*=mix(1.,.70+.46*fibre,fine)*mix(1.,.88+.2*ring,near);wood*=1.-.6*knot*near;
 bRelief=(fibre*.0014+ring*.0007)*fine-knot*.001;bRough=.80-.12*fibre;
 float deck=step(0.,vColor.b);
 if(deck>.5){
  float side=abs(vGrain.x)/3.6,landing=vColor.b*8.,v=fract(vGrain.y/.33)*.33,seam=min(v,.33-v);
  float joint=(1.-smoothstep(.0,.020+px,seam))*near;wood*=1.-.55*joint*up;bRelief-=joint*.004;
  // Two screws per board end and centre line, sunk and slightly rusted.
  vec2 screw=vec2(mod(vGrain.x+.55,1.1)-.55,seam-.055);wood*=1.-.6*(1.-smoothstep(.007,.012+px*.5,length(screw)))*fine;
  // The middle is walked clear and stays damp; snow survives by the kerbs, in the joints and at the landings.
  float ragged=(mid-.5)*.42+(small-.5)*.22+(broad-.5)*.3;
  bSnow=max(smoothstep(.60,.80,side+ragged),smoothstep(3.4,.5,landing+ragged*4.));bSnow=max(bSnow,joint*smoothstep(.22,.62,side+ragged)*.85);
  float dust=smoothstep(.52,.86,small*.55+mid*.55)*.32;bSnow=max(bSnow,dust);
  // Boots break the thin sheet into prints and slush rather than leaving a clean gradient.
  bSnow*=mix(1.,smoothstep(.30,.50,prints),1.-smoothstep(.55,.95,side));bSnow*=up;
  float damp=(1.-bSnow)*(1.-smoothstep(.35,.8,side+ragged))*smoothstep(.30,.66,broad*.55+mid*.5);wood*=1.-.34*damp;bRough=mix(bRough,.30,damp*.8);
  // The rail posts and kerb keep sky light off the last hand's breadth.
  wood*=mix(1.,.55,smoothstep(.90,1.,side));snowTone*=mix(1.,.72,smoothstep(.93,1.,side));
 }else bSnow=up*smoothstep(.30,.52,mid*.6+small*.4)*.9;
 // Underside and pile feet: tar-dark, wet at the waterline.
 float wet=1.-smoothstep(.1,1.5,vBridge.y-(${lakeLevel.toFixed(1)}));wood*=mix(1.,.42,wet);bRough=mix(bRough,.34,wet);wood*=mix(.55,1.,smoothstep(-.9,-.2,vBridgeN.y));
 diffuseColor.rgb=wood;
}else if(vColor.g<.75){
 float pit=bNoise(g*9.)*.6+bNoise(g*31.)*.4;diffuseColor.rgb=mix(vec3(.11,.118,.13),vec3(.27,.265,.26),tone*.6+pit*.4)*(.8+.35*broad);bRelief=pit*.007*near;
 bRough=.9;bSnow=max(up*smoothstep(.40,.62,mid*.6+small*.4),smoothstep(.62,.80,bNoise(g*vec2(1.3,5.))*.5+bNoise(g*vec2(4.,13.))*.3+broad*.2)*.5);
 float wet=1.-smoothstep(.1,1.3,vBridge.y-(${lakeLevel.toFixed(1)}));diffuseColor.rgb*=mix(1.,.45,wet);bSnow*=1.-wet;
}else{bSnow=1.;}
diffuseColor.rgb=mix(diffuseColor.rgb,snowTone,bSnow);bRough=mix(bRough,.96,bSnow);bRelief=mix(bRelief,(small*.02+mid*.035)*near+.012,bSnow);}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(bRough,.25,1.);')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec3 grad=sign(det)*(dFdx(bRelief)*r1+dFdy(bRelief)*r2);normal=normalize(max(abs(det),1e-7)*normal-grad);}`)
  .replace('#include <opaque_fragment>',`{vec3 up=normalize(vBridgeN);outgoingLight+=vec3(.030,.047,.082)*(.25+.75*max(dot(up,normalize(vec3(-.35,.72,.58))),0.))*mix(.10,1.,bSnow);
outgoingLight+=diffuseColor.rgb*festivalLight*(1.-smoothstep(60.,360.,length(vBridge.xz-vec2(0.,-72.))))*max(0.,dot(up,normalize(vec3(.1,.9,-.55))));}
#include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>'winter-bridge-v1';return material;
}

export function createBridgeBuilder(){
 const position=[],normal=[],uv=[],color=[],index=[],A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3();
 let seed=71;const rand=()=>(seed=seed*16807%2147483647)/2147483647;
 function quad(points,uvs,kind,tone,ends){
  A.subVectors(points[1],points[0]);B.subVectors(points[3],points[0]);N.crossVectors(A,B).normalize();const base=position.length/3;
  points.forEach((p,i)=>{position.push(p.x,p.y,p.z);normal.push(N.x,N.y,N.z);uv.push(...uvs[i]);color.push(tone,kind,ends??-1);});index.push(base,base+1,base+2,base,base+2,base+3);
 }
 // A sawn member between two points. `across` is its width direction; uv follow the fibres.
 function beam(from,to,across,width,height,{kind=TIMBER,tone=rand(),ends,shift=0}={}){
  const w=across.clone().normalize().multiplyScalar(width/2),dir=C.subVectors(to,from).normalize().clone(),h=new T.Vector3().crossVectors(dir,w).normalize().multiplyScalar(height/2);if(h.y<0)h.negate();
  const L=from.distanceTo(to),p=(end,sw,sh)=>(end?to:from).clone().addScaledVector(w,sw).addScaledVector(h,sh),a=shift,b=shift+L;
  const flip=new T.Vector3().crossVectors(dir,w).dot(h)<0,face=(q,t)=>flip?quad([q[0],q[3],q[2],q[1]],[t[0],t[3],t[2],t[1]],kind,tone,ends):quad(q,t,kind,tone,ends);
  face([p(0,-1,1),p(1,-1,1),p(1,1,1),p(0,1,1)],[[a,0],[b,0],[b,width],[a,width]]);
  face([p(0,1,-1),p(1,1,-1),p(1,-1,-1),p(0,-1,-1)],[[a,0],[b,0],[b,width],[a,width]]);
  face([p(0,1,1),p(1,1,1),p(1,1,-1),p(0,1,-1)],[[a,0],[b,0],[b,height],[a,height]]);
  face([p(0,-1,-1),p(1,-1,-1),p(1,-1,1),p(0,-1,1)],[[a,0],[b,0],[b,height],[a,height]]);
  face([p(0,-1,-1),p(0,-1,1),p(0,1,1),p(0,1,-1)],[[0,0],[0,height],[width,height],[width,0]]);
  face([p(1,1,-1),p(1,1,1),p(1,-1,1),p(1,-1,-1)],[[0,0],[0,height],[width,height],[width,0]]);
 }
 function add(geometry,kind,tone=rand()){
  const base=position.length/3,g=geometry.attributes;position.push(...g.position.array);normal.push(...g.normal.array);uv.push(...g.uv.array);for(let i=0;i<g.position.count;i++)color.push(tone,kind,-1);for(const i of geometry.index.array)index.push(base+i);geometry.dispose();
 }
 // Snow lying along a rail: a rounded ridge whose width and height wander, with the odd gap knocked out of it.
 function ridge(path,across,width,height,wander=0){
  const base=position.length/3,ring=6;path.forEach((p,i)=>{const t=i/(path.length-1),s=.62+.38*Math.sin(i*1.7+wander)*Math.sin(i*.61+wander*2.),end=Math.min(1,Math.min(t,1-t)*path.length*.6),gap=Math.sin(i*.83+wander*5.)>.93?.25:1,k=Math.max(.02,s*end*gap);
   for(let j=0;j<=ring;j++){const a=Math.PI*j/ring,x=Math.cos(a)*width/2*(.75+.25*k),y=Math.sin(a)*height*k;position.push(p.x+across.x*x,p.y+y,p.z+across.z*x);const n=new T.Vector3(across.x*Math.cos(a),Math.sin(a)+.2,across.z*Math.cos(a)).normalize();normal.push(n.x,n.y,n.z);uv.push(i*.3,j*.05);color.push(.5,SNOW,-1);}});
  const front=new T.Vector3().crossVectors(new T.Vector3().subVectors(path[1],path[0]),across).y>0;
  for(let i=0;i<path.length-1;i++)for(let j=0;j<ring;j++){const a=base+i*(ring+1)+j,b=a+ring+1;front?index.push(a,b,a+1,b,b+1,a+1):index.push(a,a+1,b,b,a+1,b+1);}
 }
 function geometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index);g.computeBoundingSphere();return g;}
 return{beam,add,ridge,geometry,rand};
}

// Deck, kerbs, bearers, piled bents and masonry abutments of one crossing, on the exact walking profile.
export function buildBridge(a,b){
 const kit=createBridgeBuilder(),{beam,add,ridge,rand}=kit,dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,across=new T.Vector3(uz,0,-ux),up=new T.Vector3(0,1,0);
 const start=a.r-1,end=length-b.r+1,top=d=>bridgeHeight(a.x+ux*d,a.z+uz*d),at=(d,side=0,lift=0)=>new T.Vector3(a.x+ux*d+uz*side,top(d)+lift,a.z+uz*d-ux*side);
 const land=d=>Math.min(...landforms.map(f=>landDistance(a.x+ux*d,a.z+uz*d,f)));
 for(let d=start+.175,i=0;d<end;d+=.35,i++){
  const c=at(d,0,-.066+(rand()-.5)*.009),next=at(Math.min(end,d+.1)),slope=next.sub(at(d)).normalize(),half=3.6+(rand()-.5)*.05;
  // Boards are drawn as beams across the walk; the shader reads the walking position from uv.x.
  const from=c.clone().addScaledVector(across,-half),to=c.clone().addScaledVector(across,half);beam(from,to,slope,.332,.115,{ends:Math.min(d-start,end-d,8)/8,shift:-half});
 }
 const segments=Math.max(6,Math.ceil((end-start)/1.75)),step=(end-start)/segments;
 for(let i=0;i<segments;i++){
  const p=start+i*step,q=p+step;
  for(const side of [-3.05,-1.05,1.05,3.05])beam(at(p,side,-.36),at(q,side,-.36),across,.24,.44);
  for(const side of [-1,1]){beam(at(p,side*3.66,-.24),at(q,side*3.66,-.24),across,.075,.42);beam(at(p,side*3.30,.055),at(q,side*3.30,.055),across,.15,.11);}
  beam(at(p+step/2,-3,-.52),at(p+step/2,3,-.52),new T.Vector3(ux,0,uz),.16,.2);
 }
 for(const side of [-1,1]){const kerb=[];for(let d=start+.4;d<=end-.4;d+=.32)kerb.push(at(d,side*3.33,.10));ridge(kerb,across,.34,.13,side+length);}
 // Piled bents only where there is water beneath; their spacing keeps the channel readable.
 const wet=[];for(let d=start;d<=end;d+=.25)if(land(d)>1.1)wet.push(d);
 if(wet.length){const from=wet[0],to=wet.at(-1),count=Math.max(1,Math.round((to-from)/5.2));
  for(let i=0;i<=count;i++){const d=count===1&&to-from<3?(from+to)/2:from+(to-from)*i/count,cap=at(d,0,-.70),foot=lakeLevel-2.4;
   beam(cap.clone().addScaledVector(across,-3.55),cap.clone().addScaledVector(across,3.55),new T.Vector3(ux,0,uz),.34,.32);
   for(const side of [-2.95,2.95]){const p=at(d,side),h=p.y-.8-foot;add(new T.CylinderGeometry(.17,.20,h,14,1).translate(p.x,foot+h/2,p.z),TIMBER,.2+rand()*.4);
    // Skim ice grips each pile at the waterline.
    add(new T.CylinderGeometry(.30,.42,.05,14,1).translate(p.x,lakeLevel+.03,p.z),SNOW);add(new T.CylinderGeometry(.215,.215,.09,14,1).translate(p.x,p.y-1.0,p.z),STONE,.1);}
   for(const s of [-1,1])beam(at(d,s*2.9,-1.05).addScaledVector(new T.Vector3(ux,0,uz),s*.2),new T.Vector3(at(d,-s*2.9).x+ux*s*.2,lakeLevel+.45,at(d,-s*2.9).z+uz*s*.2),new T.Vector3(ux,0,uz),.09,.2);
   if(count===1&&to-from<3)break;
  }
  // Coursed abutments carry the bearers at each bank, so the timber lands on stone and not on snow.
  for(const [edge,dir]of [[from,-1],[to,1]])for(let row=0;row<8;row++)for(let k=0,x=-3.78;x<3.7;k++){const w=Math.min(3.78-x,.42+rand()*.5),y=-.60-row*.29,batter=row*.035,c=at(edge+dir*(.55-batter),x+w/2);c.y=top(edge)+y;
   beam(c.clone().addScaledVector(across,-w/2+.012),c.clone().addScaledVector(across,w/2-.012),new T.Vector3(ux,0,uz),1.0+rand()*.16,.275,{kind:STONE});x+=w;}
 }
 // At each landing drifted snow climbs onto the first boards and buries the seam with the island.
 for(const [d,dir]of [[start,-1],[end,1]]){const lip=[];for(let x=-3.9;x<=3.9;x+=.3)lip.push(at(d,x).addScaledVector(new T.Vector3(ux,0,uz),dir*(.12+.08*Math.sin(x*2.1))).setY(top(d)-.075));ridge(lip,new T.Vector3(ux*dir,0,uz*dir),1.5,.10,d);}
 return kit.geometry();
}
