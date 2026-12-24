import * as T from './vendor/three.module.js';
import {history} from './frame-history.js';
// The aurora is marched as a volume into a small sky map (azimuth across, elevation up) every few
// frames. The dome, the lake and the pools all read that map, so its cost does not grow with screen size.
export const auroraTiers={ultra:[1280,384,48,1],high:[1024,320,34,2],medium:[640,192,24,3],low:[448,144,22,6]};
const noise=`float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}`;
export function createAurora(scene){
 const time={value:0},night={value:0},steps={value:34},blend={value:1},jitter={value:0};let tier='high',target=null,frame=0,settled=0,dirty=true;
 const march=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,uniforms:{time,steps,blend,jitter},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 vUv;uniform float time;uniform int steps;uniform float blend;uniform float jitter;
${noise}
// Emission of one ground point: thin folded sheets, broken along their length by drifting rays.
float sheet(vec2 p,out float ray){
 vec2 w=p+vec2(noise(p*.42+vec2(time*.013,3.))-.5,noise(p*.42+vec2(9.,-time*.011))-.5)*2.6;
 // Tight secondary folds ride the large drapes, so a curtain doubles back on itself instead of lying as a band.
 float fold=w.y*1.05+sin(w.x*.75+time*.021)*.9+noise(w*1.4+time*.03)*.62+sin(w.x*3.1+w.y*.8-time*.037)*.17,d=abs(fract(fold*.36)-.5)*2.78;
 float broad=noise(vec2(w.x*4.2+time*.05,fold*2.)),fine=noise(vec2(w.x*19.-time*.11,3.))*.65+noise(vec2(w.x*47.+time*.17,8.))*.35;ray=.26+1.25*smoothstep(.12,.85,broad)*fine*(.55+.9*broad);
 return (exp(-d*d*150.)*1.25+exp(-d*d*26.)*.30)*smoothstep(.22,.62,noise(p*.33+vec2(-time*.009,21.)));
}
void main(){
 float az=(vUv.x-.5)*6.2831853,el=.02+vUv.y*1.5;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));vec3 sum=vec3(0.);
 for(int i=0;i<48;i++){if(i>=steps)break;float k=(float(i)+jitter)/float(steps),h=1.+2.1*k*k;vec2 p=d.xz/(d.y+.055)*h;float ray,e=sheet(p,ray);
  // Oxygen green peaks low and sharp; the thin red and violet above it only show on tall rays.
  float up=(h-1.)/2.1,reach=mix(.22,.95,ray),body=smoothstep(0.,.022,up)*(exp(-up/reach*3.1)+.85*exp(-up*26.));
  vec3 tint=mix(vec3(.10,1.,.42),vec3(.12,.62,.72),smoothstep(.05,.38,up));tint=mix(tint,vec3(.52,.22,.78),smoothstep(.28,.8,up));tint=mix(vec3(.8,.35,.55),tint,smoothstep(.0,.045,up));
  sum+=tint*e*body*ray*(.35+k)*8.5/float(steps);}
 // The display sits in the north and thins overhead and behind, leaving stars to the south.
 float place=mix(.3,1.,smoothstep(.55,-.65,d.z))*smoothstep(.02,.16,d.y)*mix(1.,.5,smoothstep(.75,1.,d.y));gl_FragColor=vec4(sum*place,blend);}`});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),march),stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;stage.add(quad);
 const root=new T.Group();root.name='winter-auroral-curtains';scene.add(root);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,uniforms:{auroraMap:history.auroraMap,night},vertexShader:'varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p;gl_Position.z=p.w*.999995;}',
  fragmentShader:`varying vec3 vDir;uniform sampler2D auroraMap;uniform float night;
// Cubic B-spline in four bilinear taps: one map texel covers several screen pixels, and plain bilinear shows its grid.
vec3 curtain(vec2 uv){vec2 size=vec2(textureSize(auroraMap,0)),p=uv*size-.5,f=fract(p),b=p-f+.5,g=1.-f,w0=g*g*g/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,s0=w0+w1,s1=w2+w3,a=(b-1.+w1/s0)/size,c=(b+1.+w3/s1)/size;
 return(textureLod(auroraMap,a,0.).rgb*s0.x+textureLod(auroraMap,vec2(c.x,a.y),0.).rgb*s1.x)*s0.y+(textureLod(auroraMap,vec2(a.x,c.y),0.).rgb*s0.x+textureLod(auroraMap,c,0.).rgb*s1.x)*s1.y;}
void main(){vec3 d=normalize(vDir);vec2 uv=vec2(atan(d.x,-d.z)/6.2831853+.5,(asin(clamp(d.y,-1.,1.))-.02)/1.5);if(uv.y<=0.)discard;gl_FragColor=vec4(curtain(uv)*night,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const dome=new T.Mesh(new T.SphereGeometry(3900,48,24),material);dome.name='winter-aurora-dome';dome.frustumCulled=false;dome.renderOrder=-18;root.add(dome);
 function setQuality(value){if(!auroraTiers[value])value='medium';if(value===tier&&target)return;tier=value;steps.value=auroraTiers[value][2];target?.dispose();target=null;dirty=true;}
 return{root,time,night,material,setQuality,get tier(){return tier;},
  // Called between frames, never inside a scene draw.
  prepare(renderer){if(!root.visible||!renderer)return;const [w,h,,every]=auroraTiers[tier];if(!dirty&&++frame%every)return;if(dirty)settled=0;dirty=false;
   if(!target){target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping});history.auroraMap.value=target.texture;}
   const previous=renderer.getRenderTarget();// Every texel shares one golden-ratio offset per update, so averaging fills in the steps between slices
   // without the grain a random offset per texel leaves behind.
   const clear=renderer.autoClear;blend.value=Math.max(.12,1/++settled);jitter.value=settled*.618034%1;renderer.autoClear=false;renderer.setRenderTarget(target);renderer.render(stage,camera);renderer.autoClear=clear;renderer.setRenderTarget(previous);},
  dispose(){target?.dispose();march.dispose();material.dispose();dome.geometry.dispose();quad.geometry.dispose();}};
}
