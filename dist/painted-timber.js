import * as T from './vendor/three.module.js';
// Joinery for the market huts. Boards, shakes and settled snow are drawn in world metres, so the merged
// static batch keeps them in place and the huts cost no extra geometry or texture.
const COMMON=`#include <common>
varying vec3 vHut;varying vec3 vHutN;float hutRelief=0.,hutRough=.7;
float hutHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float hutNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hutHash(i),hutHash(i+vec2(1.,0.)),f.x),mix(hutHash(i+vec2(0.,1.)),hutHash(i+vec2(1.,1.)),f.x),f.y);}`;
const boards=`float col=floor(q.x/.165),fx=abs(fract(q.x/.165)-.5)*2.,tone=hutHash(vec2(col,3.));
float grain=hutNoise(vec2(q.x*46.+col*9.,q.y*2.6)),wear=hutNoise(vec2(q.x*5.+col*4.,q.y*1.3));
float gap=smoothstep(.90-min(.35,px*3.),.985,fx)*near;
diffuseColor.rgb*=mix(.80,1.05,tone)*mix(1.,.88+.2*grain,near);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.21,.16)*(.7+.5*grain),smoothstep(.66,.86,wear*.6+grain*.42+(1.-smoothstep(0.,.5,q.y))*.22)*.75*side*near);
diffuseColor.rgb*=1.-.62*gap*side;hutRelief=(1.-smoothstep(.8,1.,fx))*.010+grain*.0016;
// Splash and thaw darken the foot of the wall; wind packs snow against it.
diffuseColor.rgb*=mix(1.,mix(.62,1.,smoothstep(.1,.95,q.y+wear*.3)),side);
float snow=side*smoothstep(.34,.12,q.y-hutNoise(vec2(q.x*2.2,1.))*.24)+smoothstep(.55,.8,vHutN.y)*.9;`;
const shakes=`float row=floor(vHut.y/.17),x=q.x/.21+mod(row,2.)*.5,tone=hutHash(vec2(floor(x),row)),fy=fract(vHut.y/.17),fx=abs(fract(x)-.5)*2.;
float lap=(1.-smoothstep(.0,.22+px*2.,fy))*near,gap=smoothstep(.88,.98,fx)*near;
diffuseColor.rgb*=mix(.66,1.12,tone)*(1.-.45*max(lap,gap*.8));hutRelief=(1.-fy)*.02;
// Snow slides toward the eave and keeps in the laps, so the painted shakes still show near the ridge.
float drift=hutNoise(q*vec2(1.5,1.1)+7.)*.62+hutNoise(q*5.3)*.24;
float snow=smoothstep(.0,.09,drift-.40+.20*smoothstep(3.5,2.7,vHut.y)-lap*.05);`;
export function paintedTimber(color,{roof=false}={}){
 // The batcher groups by colour and roughness, so these values must stay unlike any plain material's.
 const material=new T.MeshStandardMaterial({color,roughness:roof?.7031:.7017,metalness:0});
 material.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHut;varying vec3 vHutN;').replace('#include <project_vertex>','#include <project_vertex>\nvHut=(modelMatrix*vec4(transformed,1.)).xyz;vHutN=normalize(mat3(modelMatrix)*objectNormal);');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',COMMON).replace('#include <color_fragment>',`#include <color_fragment>
{// The turned roof has smoothed normals; the true facet keeps each course straight.
vec3 facet=normalize(cross(dFdx(vHut),dFdy(vHut)));vec2 flat_=normalize(facet.xz+1e-4);vec2 q=vec2(dot(vHut.xz,vec2(-flat_.y,flat_.x)),vHut.y);float side=1.-smoothstep(.5,.75,abs(vHutN.y)),px=max(length(dFdx(vHut)),length(dFdy(vHut))),near=1.-smoothstep(.03,.11,px);
${roof?shakes:boards}
snow=clamp(snow,0.,1.);float sparkle=hutNoise(vHut.xz*31.+vHut.y*17.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.83,.92)*(.92+.1*sparkle),snow);hutRelief=mix(hutRelief*near,.026+sparkle*.002*near,snow);hutRough=mix(.62,.95,snow);}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=hutRough;')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(hutRelief)*r1+dFdy(hutRelief)*r2);normal=normalize(max(abs(det),1e-6)*normal-g);}`);
 };
 material.customProgramCacheKey=()=>'hut-timber-2'+roof;return material;
}
