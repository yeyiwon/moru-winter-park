import * as T from './vendor/three.module.js';
import {history,historyGLSL} from './frame-history.js';
import {landforms,landDistance} from './world-layout.js';
export const lakeLevel=-3.2;
const area={x:-280,z:-230,w:560,h:470,n:192};
// Dark winter water around the islands. Shore distance is baked once from the same outlines
// that build the cliffs, so ice and ripples follow every coast.
export function createLake(scene){
 const data=new Uint8Array(area.n*area.n);for(let j=0;j<area.n;j++)for(let i=0;i<area.n;i++){const x=area.x+(i+.5)/area.n*area.w,z=area.z+(j+.5)/area.n*area.h;let d=Infinity;for(const f of landforms)d=Math.min(d,landDistance(x,z,f));data[j*area.n+i]=Math.max(0,Math.min(1,d/24))*255;}
 const shore=new T.DataTexture(data,area.n,area.n,T.RedFormat);shore.minFilter=shore.magFilter=T.LinearFilter;shore.needsUpdate=true;
 const steps={value:28},time={value:0},flash={value:new T.Color(0,0,0)};
 const material=new T.ShaderMaterial({uniforms:{...history,time,steps,shore:{value:shore},area:{value:new T.Vector4(area.x,area.z,area.w,area.h)},flash},vertexShader:'varying vec3 vWorld;void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`${historyGLSL}
varying vec3 vWorld;uniform float time;uniform int steps;uniform sampler2D shore;uniform vec4 area;uniform vec3 flash;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
vec2 wave(vec2 p,vec2 d,float k,float s){return d*k*cos(dot(p,d)*k-time*s);}
void main(){
 vec3 toEye=cameraPosition-vWorld;float dist=length(toEye);vec3 v=toEye/dist;vec2 p=vWorld.xz;
 vec2 uv=(p-area.xy)/area.zw;float d=any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))?24.:texture2D(shore,uv).r*24.;
 // Broken gusts leave calm lanes, so lights smear into long columns instead of an even shimmer.
 float gust=.35+.9*smoothstep(.3,.75,noise(p*.021+time*.012));
 vec2 warp=vec2(noise(p*.31),noise(p*.31+19.))*3.;
 vec2 g=wave(p+warp,vec2(.8,.6),.62,.9)*.026+wave(p-warp,vec2(-.45,.89),1.27,1.3)*.016+wave(p+warp*.6,vec2(.98,-.2),2.7,2.1)*.007+wave(p-warp*.7,vec2(.2,.98),4.9,2.9)*.004;
 g*=gust/(1.+dist*.009);
 vec3 n=normalize(vec3(-g.x,1.,-g.y));float grain=hash(gl_FragCoord.xy+fract(time)*61.);
 vec3 r=reflect(-v,n);r.y=abs(r.y)+.002;
 float fresnel=.02+.98*pow(1.-max(dot(n,v),0.),5.);
 vec3 mirror=mirrored(vWorld,r,steps,grain);
 vec3 deep=vec3(.0035,.0105,.0165)+skyHorizon*.045+vec3(.012,.035,.04)*exp(-d*.5);
 vec3 color=mix(deep,mirror,fresnel);
 // The moon breaks on capillary ripples too fine for the mirror: scattered chips of light around a small disc, never one white sheet.
 vec2 q=p*7.+time*vec2(.5,-.35),chop=vec2(noise(q)-noise(q+vec2(.35,0.)),noise(q)-noise(q+vec2(0.,.35)))*.34/(1.+dist*.05);
 vec3 rg=reflect(-v,normalize(vec3(-g.x+chop.x,1.,-g.y+chop.y)));float at=max(dot(rg,moonDirection),0.);
 color+=vec3(.62,.72,.9)*(pow(at,2600.)*1.9+pow(at,300.)*.035)*(1.-step(.5,skyHorizon.b));
 color+=flash*fresnel*.35;
 // Thin plates of ice gather at the shore; their edges break up with noise.
 float crack=abs(noise(p*.42+4.)-.5)+abs(noise(p*1.1+9.)-.5)*.45;
 float ice=smoothstep(7.5,1.,d+noise(p*.22)*7.5-1.5)*smoothstep(.035,.075,crack);
 vec3 frost=(skyHorizon*.62+skyTop*.5+vec3(.02,.028,.04)+flash*.4)*(.62+.38*noise(p*3.1));
 color=mix(color,frost+mirror*fresnel*.35,ice*.72);
 color=mix(color,skyHorizon,1.-exp(-pow(dist/900.,1.6)));
 gl_FragColor=vec4(color,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const geometry=new T.CircleGeometry(5200,96);geometry.rotateX(-Math.PI/2);
 const water=new T.Mesh(geometry,material);water.name='winter-lake';water.position.y=lakeLevel;water.userData.cameraIgnore=true;water.userData.dynamic=true;scene.add(water);
 return{water,update(t,still,light){if(!still)time.value=t;flash.value.copy(light);},setQuality(q,ultra){steps.value=ultra?44:q==='high'?28:q==='medium'?14:0;},dispose(){geometry.dispose();material.dispose();shore.dispose();}};
}
