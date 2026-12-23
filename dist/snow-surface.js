import {tide,floorSilk} from './moon-tide.js';
import {festivalLight} from './show-reflection.js';
// Shared snow shading for every walkable snow surface: soft wind-drift relief, a cool tint in the
// hollows and view-dependent crystal glints. It patches the existing MeshStandardMaterial, so
// lighting, shadows, fog and vertex colours keep working and no texture or extra pass is added.
// Only bright (snow-coloured) fragments are affected, which lets rock and forest share the material.
const ALPINE=`float px=max(length(dFdx(vSnowWorld.xz)),length(dFdy(vSnowWorld.xz)));vec3 slopeN=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
float steep=1.-slopeN.y,cragScale=smoothstep(.05,.2,steep);
{vec2 q=vSnowWorld.xz+vec2(vSnowWorld.y*.45,-vSnowWorld.y*.3);float e=max(1.2,px*1.4),h=crag(q,px);ridge=vec2(crag(q+vec2(e,0.),px)-h,crag(q+vec2(0.,e),px)-h)/e*9.;
float tree=smoothstep(.45,.62,dot(diffuseColor.rgb,vec3(.3,.5,.2)));
// Groomed runs carry their own paint: steepness must never turn them to bare rock.
groomed=smoothstep(.775,.835,vColor.r);rockMask=smoothstep(.16,.34,steep+(h-.55)*.46)*tree*(1.-groomed);
// Beds of darker and paler stone; snow keeps to their ledges.
float beds=snowNoise(vec2(vSnowWorld.y*.21+snowNoise(q*.03)*5.,q.x*.006)),ledge=smoothstep(.62,.8,snowNoise(vec2(vSnowWorld.y*.55+h*4.,q.y*.03)))*(1.-smoothstep(.25,.7,px*.5));
vec3 stone=mix(vec3(.10,.112,.13),vec3(.25,.255,.265),beds*.65+h*.35);
diffuseColor.rgb=mix(diffuseColor.rgb,mix(stone,vec3(.74,.8,.86),ledge*.8),rockMask);}`;
// A groomed run reads as speed: corduroy runs downhill, while skied-out scrapes and pushed-up piles cross
// the rider's path every few metres. Each layer leaves before it would shimmer.
const PISTE=`if(groomed>.01){vec2 g=vSnowWorld.xz;float gx=fwidth(g.x),gz=fwidth(g.y),px=max(gx,gz),lines=1.-smoothstep(.05,.14,gx),mid=1.-smoothstep(.25,.9,px);
float worn=snowNoise(g*vec2(.16,.075)+3.),bank=snowNoise(vec2(g.x*.42+snowNoise(g*.3)*2.4,g.y*.95)),chop=snowNoise(vec2(g.x*1.3,g.y*3.4)+9.);
float cord=sin(g.x*22.+snowNoise(g*.21)*3.)*lines*(1.-smoothstep(.42,.62,worn));
ice=smoothstep(.50,.72,bank)*smoothstep(.34,.6,worn)*mid*groomed;float pile=smoothstep(.56,.34,bank)*smoothstep(.40,.66,chop)*mid*groomed;
diffuseColor.rgb*=1.+groomed*(cord*.085+(chop-.5)*.20*mid);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.54,.70),ice*.52);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.96,1.),pile*.45);
ridge=mix(ridge,vec2(cos(g.x*22.+snowNoise(g*.21)*3.)*.32*lines*(1.-smoothstep(.42,.62,worn)),(chop-.5)*1.5*mid),groomed);}`;
export function applySnowSurface(material,{relief=1,glint=1,alpine=false}={}){
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,tide);shader.uniforms.festivalLight=festivalLight;shader.uniforms.snowRelief={value:relief};shader.uniforms.snowGlint={value:glint};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSnowWorld;').replace('#include <project_vertex>','#include <project_vertex>\nvSnowWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
${floorSilk}
varying vec3 vSnowWorld;uniform vec3 festivalLight;uniform float snowRelief;uniform float snowGlint;
float snowHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float snowNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(snowHash(i),snowHash(i+vec2(1.,0.)),f.x),mix(snowHash(i+vec2(0.,1.)),snowHash(i+vec2(1.,1.)),f.x),f.y);}
// Drifts are stretched along the prevailing wind so they read as wind-laid snow, not blotches.
float snowDrift(vec2 p){vec2 w=vec2(p.x*.82+p.y*.57,(p.y*.82-p.x*.57)*2.4);return snowNoise(w*.07)*.62+snowNoise(w*.23+17.)*.28+snowNoise(p*.9+41.)*.1;}
float snowMask=0.;float snowHeight=.5;float snowFade=1.;vec3 snowSky=vec3(0.);float rockMask=0.;float groomed=0.;float ice=0.;vec2 ridge=vec2(0.);
// Erosion pattern: folded noise, stretched downhill, returns height and keeps octaves the pixel can resolve.
float crag(vec2 p,float px){float h=0.,a=.5,f=.011;for(int i=0;i<6;i++){float keep=1.-smoothstep(.25,.7,px*f);if(keep<=0.)break;h+=a*keep*(1.-abs(2.*snowNoise(p*f+float(i)*9.1)-1.));a*=.52;f*=2.17;p=vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6);}return h;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
${alpine?ALPINE:''}
snowMask=smoothstep(.5,.72,dot(diffuseColor.rgb,vec3(.3,.5,.2)));snowFade=1.-smoothstep(90.,260.,length(cameraPosition-vSnowWorld));
snowHeight=snowDrift(vSnowWorld.xz);
vec2 grainUV=vSnowWorld.xz*13.;
float grain=(snowNoise(grainUV)-.5)*(1.-smoothstep(.35,1.6,length(fwidth(grainUV))));
diffuseColor.rgb*=1.+grain*.26*snowMask;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.62,.76,.97),vec3(1.05,1.04,1.02),smoothstep(.28,.72,snowHeight)),snowMask*snowRelief*mix(.35,1.,snowFade));
${alpine?PISTE:''}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float e=.35;vec2 g=vec2(snowDrift(vSnowWorld.xz+vec2(e,0.))-snowHeight,snowDrift(vSnowWorld.xz+vec2(0.,e))-snowHeight)/e;
g+=vec2(grain,snowNoise(grainUV+17.)-.5)*.12*(1.-smoothstep(.4,1.4,length(fwidth(grainUV))));normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz*1.9*snowMask*snowRelief*snowFade);${alpine?'normal=normalize(normal-(viewMatrix*vec4(ridge.x,0.,ridge.y,0.)).xyz*mix(mix(.55,1.5,rockMask)*cragScale,1.,groomed));':''}}`)
  .replace('#include <opaque_fragment>',`{vec2 cell=vSnowWorld.xz*26.;vec2 id=floor(cell);float aa=1.-smoothstep(.35,1.1,max(fwidth(cell.x),fwidth(cell.y)));
float r=snowHash(id);vec3 facet=normalize(vec3(snowHash(id+7.3)-.5,.55,snowHash(id+13.7)-.5));vec3 toEye=normalize(cameraPosition-vSnowWorld);
float spark=pow(max(dot(facet,toEye),0.),90.)*step(.82,r)*(1.-smoothstep(.15,.5,length(fract(cell)-.5)));
outgoingLight*=1.+spark*9.*aa*snowMask*snowGlint;}
// Cold skylight keyed to the slope gives distant snowfields their form at night instead of one flat silhouette.
{vec3 nw=normalize((vec4(normal,0.)*viewMatrix).xyz);float form=.25+.75*max(dot(nw,normalize(vec3(-.35,.72,.58))),0.);
${alpine?'float cut=max(dot(nw,normalize(vec3(-.78,.34,.52))),0.);form=mix(form,.10+1.25*cut*cut,.62);snowSky=vec3(.046,.070,.116)*form*mix(.36,1.,snowMask)*mix(1.,.72+.56*snowHeight,.8);':'snowSky=vec3(.030,.047,.082)*form*snowMask;'}outgoingLight+=snowSky;
if(tideAmount>0.)outgoingLight=outgoingLight*(1.-.32*tideAmount*snowMask)+silkSnow(vSnowWorld.xz)*snowMask*tideAmount;
float reach=1.-smoothstep(45.,210.,length(vSnowWorld.xz-vec2(0.,-72.)));
outgoingLight+=diffuseColor.rgb*festivalLight*reach*snowMask*max(0.,dot(nw,normalize(vec3(.1,.9,-.55))));}
#include <opaque_fragment>`)
  // Haze hides far terrain; let moonlit slopes still read through it so the mountain keeps its shape.
  .replace('#include <fog_fragment>','#include <fog_fragment>\n#ifdef USE_FOG\ngl_FragColor.rgb+=snowSky*'+(alpine?'1.45':'.6')+'*fogFactor;\n#endif');
 };
 material.customProgramCacheKey=()=>'snow-surface-6-'+relief+'-'+glint+'-'+alpine;
 return material;
}

// Lake cliffs and boulders: bedded, cracked stone. Snow lies wherever a face looks up; vertex red marks packed snow.
export function applyCliffSurface(material,{shore=true,scale=1,settle=0}={}){
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCliff;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 cliffPoint=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ncliffPoint=instanceMatrix*cliffPoint;\n#endif\nvCliff=(modelMatrix*cliffPoint).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vCliff;float cliffHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float cliffNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0.,1.);return mix(mix(mix(cliffHash(i),cliffHash(i+o.yxx),f.x),mix(cliffHash(i+o.xyx),cliffHash(i+o.yyx),f.x),f.y),mix(mix(cliffHash(i+o.xxy),cliffHash(i+o.yxy),f.x),mix(cliffHash(i+o.xyy),cliffHash(i+1.),f.x),f.y),f.z);}
float cliffPx=0.;float cliffShape(vec3 p){p*=${scale.toFixed(2)};float h=cliffNoise(p*vec3(.7,2.1,.7))*.46+(1.-abs(cliffNoise(p*vec3(1.9,3.1,1.9)+7.)*2.-1.))*.3;if(cliffPx<.09)h+=cliffNoise(p*7.3)*.15;if(cliffPx<.03)h+=cliffNoise(p*23.)*.09;return h;}
float cliffHeight=0.,cliffSnow=0.;`).replace('#include <color_fragment>',`float cliffPacked=0.;
#ifdef USE_COLOR
cliffPacked=vColor.r;
#endif
cliffPx=max(length(dFdx(vCliff)),length(dFdy(vCliff)));cliffHeight=cliffShape(vCliff);
{vec3 up=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);float crack=smoothstep(.10,.02,abs(cliffNoise(vCliff*vec3(1.2,.5,1.2)*${scale.toFixed(2)}+3.)-.5)+cliffPx*.3),bed=cliffNoise(vec3(vCliff.x*.05,vCliff.y*2.6*${scale.toFixed(2)},vCliff.z*.05));
vec3 stone=mix(vec3(.075,.085,.10),vec3(.30,.31,.325),clamp(cliffHeight*1.25-.28+bed*.22,0.,1.));stone=mix(stone,stone*vec3(1.16,1.02,.86),cliffNoise(vCliff*.5+11.)*.7);stone*=1.-.6*crack;
float frost=cliffNoise(vCliff*vec3(2.6,1.4,2.6));cliffSnow=max(cliffPacked,smoothstep(${(.36+settle).toFixed(2)},${(.60+settle).toFixed(2)},up.y+(cliffHeight-.5)*.55+(frost-.5)*.3));
stone=mix(stone,vec3(.46,.53,.60),smoothstep(.62,.82,frost)*.35);
${shore?`// The splash zone is dark and wet; above it an ice foot creeps over the rubble.
float water=vCliff.y+3.2;stone*=mix(.38,1.,smoothstep(.1,1.0,water+cliffHeight*.4));float foot=smoothstep(.62,.18,water-frost*.45);stone=mix(stone,vec3(.42,.58,.68),foot*.72);cliffSnow*=smoothstep(.0,.5,water);`:''}
diffuseColor.rgb=mix(stone,vec3(.78,.85,.92)*(.9+.14*frost),cliffSnow);}`)
  .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(.86-.3*cliffHeight,.95,cliffSnow);${shore?'roughnessFactor*=mix(.42,1.,smoothstep(.1,.9,vCliff.y+3.2));':''}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float e=.05+cliffPx,far=1.-smoothstep(45.,130.,length(vViewPosition));if(far>0.){vec3 g=vec3(cliffShape(vCliff+vec3(e,0.,0.)),cliffShape(vCliff+vec3(0.,e,0.)),cliffShape(vCliff+vec3(0.,0.,e)))-cliffHeight;normal=normalize(normal-(viewMatrix*vec4(g/e,0.)).xyz*mix(.34,.05,cliffSnow)*far);}}`);
 };
 material.customProgramCacheKey=()=>'cliff-2-'+[shore,scale,settle];return material;
}
