import {tide,oceanInk} from './moon-tide.js';
import {sampleCastleLight} from './castle-lighting.js';
import {showTrack} from './show-tracks.js';
import * as T from './vendor/three.module.js';
import {castleLayout} from './castle-layout.js';
import {showEnvelope} from './firework-score.js';
import {castleShowCues,castleBeamEmitters,castleShowQuality,sampleCastleCue} from './castle-show-score.js';

// Region IDs survive the existing four architectural batches. Patterns are
// shaded on the actual surface, so they cannot project through the open gate.
const projection=`
${oceanInk}
uniform float showTime,showPower,showFront,showSilk,showTrace,showSwell;
uniform vec3 showTones[2];uniform float showRegions[10];uniform vec3 showBurst;uniform vec3 showBurstLight;
varying vec3 showP;varying float vShowRegion;varying vec3 vShowN;
float sHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float sNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sHash(i),sHash(i+vec2(1.,0.)),f.x),mix(sHash(i+vec2(0.,1.)),sHash(i+1.),f.x),f.y);}
float sFlow(vec2 p){return sNoise(p)*.64+sNoise(p*2.3+7.)*.36;}
// Rounding can leave .5+.5*cos a hair below zero; pow of that is NaN and bloom spreads it.
float hump(float s,float k){return pow(max(0.,.5+.5*s),k);}
// Silk: aurora curtains that fold sideways and climb. x and y are how much of each tone lands here.
vec2 silkAct(vec2 q,float t){
 float warp=sFlow(vec2(q.x*.11+t*.04,q.y*.045-t*.06)),fold=.1+.9*hump(sin(q.x*.46+warp*8.-t*.13),4.5),lift=.12+.88*hump(sin(q.y*.17+warp*4.-t*.3),1.7);
 float ray=.66+.34*sNoise(vec2(q.x*2.1+warp*10.,q.y*.05+t*.2)),veil=fold*lift*ray,tint=smoothstep(.25,.75,sNoise(vec2(q.x*.07-t*.03,q.y*.06+5.)));
 return vec2(1.-tint,tint)*veil+vec2(.025,.015);
}
// Trace: light that knows the building. A ribbon winds up every shaft and on up its spire, and the string
// courses warm as the climb passes them. seat = height in this part, distance to its top, kind (1 shaft, 2 wing).
vec2 traceAct(vec3 n,vec3 seat,float finish,float t){
 bool spire=finish>.5,shaft=!spire&&seat.z>.5&&seat.z<1.5,wing=!spire&&seat.z>1.5&&seat.z<2.5;if(!spire&&!shaft&&!wing)return vec2(0.);
 if(wing){float d=min(abs(showP.y-5.6),min(abs(showP.y-9.1),abs(showP.y-12.2))),run=hump(cos(abs(showP.x)*.34-t*.42+showP.y*.12),3.);return vec2(.12+.9*run,.35*run)*exp(-d*2.2);}
 float tall=max(seat.x+seat.y,.1),wind=hump(cos(6.283185*(atan(n.x,n.z)*.159155*sign(showP.x+.001)+showP.y*.075-t*.06)),9.);
 if(spire)return vec2(.25,.85)*wind*smoothstep(0.,.8,seat.x)*mix(1.,.45,seat.x/tall)+vec2(.5,0.)*exp(-seat.x*1.3)*(.4+.6*wind);
 float d=min(min(abs(seat.x-.3),abs(seat.x-tall*.38)),min(abs(seat.x-tall*.72),seat.y)),pass=hump(cos(showP.y*.13-t*.34),4.);
 return vec2(.7,.18)*wind+vec2(.25,.75)*exp(-d*2.4)*(.14+.86*pass);
}
// One slow wave crosses the towers and floors; it never keeps the beat.
float showWave(float r){float side=r<.5?0.:r<1.5?-1.:r<2.5?1.:showP.x*.07;return .5+.5*cos(6.283185*(side*.17+showP.y*.012-showTime*.045));}
// Shells break behind and above the palace: their light rakes the flanks and roofs from where it really is.
vec3 burstLight(vec3 n){vec3 l=normalize(showBurst-showP);return showBurstLight*(max(0.,dot(n,l)*.8+.2)+.22);}
float awake(){return smoothstep(2.,-4.,showP.y-showFront);}
vec3 lampShow(){vec3 tint=mix(showTones[0],showTones[1],smoothstep(16.,44.,showP.y));return mix(vec3(1.),tint*(.14+.42*showWave(floor(vShowRegion+.5)))*awake()+burstLight(normalize(vShowN))*1.2,showPower);}
vec3 windowShow(){float seat=floor(showP.y/3.6)*.13+floor(abs(showP.x)/2.4+.5)*.09,flow=.5+.5*cos(6.283185*(seat-showTime*.05));
 vec3 tint=mix(vec3(1.),showTones[1],.35);return mix(vec3(1.),tint*(.45+.6*flow*awake()+.3*showSwell),showPower);}
vec3 castleProjection(float finish,vec3 seat){
 if(showPower<.0001||finish>1.5)return vec3(0.);
 float r=floor(vShowRegion+.5);
 if(tideAmount>0.)return mappedSilk(showP,r)*tideAmount;
 vec3 n=normalize(vShowN);
 // Flat walls unroll by facing, shafts by angle; no seam shows because both meet at the corner.
 vec2 q=vec2(abs(n.x)>abs(n.z)?showP.z+sign(showP.x)*8.:showP.x,showP.y);
 vec2 act=silkAct(q,showTime)*showSilk*3.+traceAct(n,seat,finish,showTime)*showTrace*2.1;
 // Where silk and trace meet the light rolls off instead of bleaching the stone.
 act=1.25*(1.-exp(-act*.9));
 vec3 color=showTones[0]*act.x+showTones[1]*act.y;
 return (color*(.55+.6*showRegions[int(r)])*(.42+.58*abs(n.z))*(1.+.4*showSwell)*smoothstep(3.,-5.,showP.y-showFront)+burstLight(n)*.4)*showPower;
}`;
const blend=(a,b,t)=>a+(b-a)*t;
export function createCastleShow(scene){
 const uniforms={...tide,showTime:{value:0},showPower:{value:0},showSilk:{value:0},showTrace:{value:0},showSwell:{value:0},showTones:{value:[new T.Color(),new T.Color()]},showRegions:{value:new Float32Array(10)},showFront:{value:80},showBurst:{value:new T.Vector3(0,90,-60)},showBurstLight:{value:new T.Vector3()}};
 const castle=scene.getObjectByName('winter-palace'),restores=[],state={},tones=castleShowCues.map(c=>c.tones.map(hex=>new T.Color(hex)));
 if(castle)castle.traverse(o=>{
  if(!/^winter-palace-(stone|metal|roof|light)$/.test(o.name))return;
  const material=o.material,finish=o.name.endsWith('light')?2:o.name.endsWith('roof')?1:0;
  const vertexHeader='attribute float showRegion;varying float vShowRegion;varying vec3 showP;varying vec3 vShowN;\n';
  if(material.isShaderMaterial){
   const before={vertex:material.vertexShader,fragment:material.fragmentShader,toneMapped:material.toneMapped,uniforms:{...material.uniforms}};material.toneMapped=true;Object.assign(material.uniforms,uniforms);
   material.vertexShader=vertexHeader+material.vertexShader.replace('void main(){','void main(){showP=position;vShowRegion=showRegion;vShowN=normal;');
   material.fragmentShader=projection+'\n'+material.fragmentShader.replace('#include <tonemapping_fragment>',`gl_FragColor.rgb=gl_FragColor.rgb*(1.-tideAmount*.77)+castleProjection(${finish}.,vec3(0.));\n#include <tonemapping_fragment>`).replace('void main(){','void main(){paneShow=windowShow();');
   restores.push(()=>{material.vertexShader=before.vertex;material.fragmentShader=before.fragment;material.toneMapped=before.toneMapped;material.uniforms=before.uniforms;material.needsUpdate=true;});
  }else{
   const before=material.onBeforeCompile,key=material.customProgramCacheKey,cacheKey=key.call(material);
   material.onBeforeCompile=function(shader,...args){before?.call(this,shader,...args);Object.assign(shader.uniforms,uniforms);shader.vertexShader=vertexHeader+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshowP=position;vShowRegion=showRegion;vShowN=normal;');shader.fragmentShader=projection+'\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n// A projector lights the stone it lands on: joints, snow and relief stay visible inside the picture.
#ifdef WALL_LAMP
vec3 seat=vec3(vWash.x,vWall.w,vWash.y);
#else
vec3 seat=vec3(0.);
#endif
{vec3 shown=castleProjection(${finish}.,seat);totalEmissiveRadiance+=tideAmount>0.?shown:shown*(.06+diffuseColor.rgb*1.15);}
#ifdef WALL_LAMP
wallLamp=tideAmount>0.?vec3(1.-tideAmount*.86):lampShow();
#endif
// House lights go down for the projection, as they do for a real one.
diffuseColor.rgb*=1.-showPower*.62*(1.-tideAmount)-tideAmount*.86;`);};
   material.customProgramCacheKey=()=>cacheKey+'-winter-castle-show-5';restores.push(()=>{material.onBeforeCompile=before;material.customProgramCacheKey=key;material.needsUpdate=true;});
  }material.needsUpdate=true;
 });
 const root=new T.Group();root.name='castle-performance';root.visible=false;scene.add(root);
 // One ribbon per moving head; `lamp` picks its live direction and level.
 const positions=[],lamps=[],indices=[];
 castleBeamEmitters.forEach((e,i)=>{const base=positions.length/3;for(const [u,v]of [[-1,0],[1,0],[-1,1],[1,1]]){positions.push(u,v,0);lamps.push(i);}indices.push(base,base+1,base+2,base+1,base+3,base+2);});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('lamp',new T.Float32BufferAttribute(lamps,1));g.setIndex(indices);
 const heads=castleBeamEmitters.length,beamOrigins=castleBeamEmitters.map(e=>new T.Vector4(...e.position,e.length)),beamDirections=castleBeamEmitters.map(()=>new T.Vector4()),lightState={},lightOptions={};
 const material=new T.ShaderMaterial({uniforms:{...uniforms,count:{value:heads},beamOrigins:{value:beamOrigins},beamDirections:{value:beamDirections}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:true,
 vertexShader:`attribute float lamp;uniform float count;uniform vec4 beamOrigins[${heads}];uniform vec4 beamDirections[${heads}];varying vec2 vUv;varying float strength;varying float viewDistance;varying vec3 vAir;void main(){
 vUv=position.xy;int index=int(lamp);vec4 beam=beamDirections[index],from=beamOrigins[index];vec3 aim=beam.xyz,eye=cameraPosition-(modelMatrix*vec4(from.xyz,1.)).xyz;
 vec3 across=cross(aim,normalize(eye));if(length(across)<.01)across=cross(aim,vec3(0.,0.,1.));across=normalize(across);
 // Leaves the lens at the width of the lens and opens by about one degree.
 vec3 p=from.xyz+aim*(vUv.y*from.w)+across*vUv.x*(.2+vUv.y*from.w*.017);vAir=p;vec4 mv=modelViewMatrix*vec4(p,1.);viewDistance=length(mv.xyz);
 gl_Position=projectionMatrix*mv;strength=lamp<count?beam.w:0.;
 }`,
 fragmentShader:`uniform float tideAmount,showPower,showTime;uniform vec3 showTones[2];varying vec2 vUv;varying float strength;varying float viewDistance;varying vec3 vAir;
 float aHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float air(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0.,1.);return mix(mix(mix(aHash(i),aHash(i+o.yxx),f.x),mix(aHash(i+o.xyx),aHash(i+o.yyx),f.x),f.y),mix(mix(aHash(i+o.xxy),aHash(i+o.yxy),f.x),mix(aHash(i+o.xyy),aHash(i+1.),f.x),f.y),f.z);}
 void main(){
 // Interpolated UVs may pass one by an ulp; a negative fractional power is NaN and bloom spreads it.
 float core=exp(-vUv.x*vUv.x*4.5)*(1.-smoothstep(.6,1.,abs(vUv.x))),fade=pow(clamp(1.-vUv.y,0.,1.),1.9),lens=exp(-vUv.y*70.);
 // A beam is only visible as the snow and firework smoke it crosses.
 float haze=.6+.8*air(vAir*.11+vec3(showTime*.12,-showTime*.08,0.));
 float alpha=core*(fade*haze*.17+lens*.5)*strength*showPower/(1.+pow(viewDistance/420.,2.))*mix(1.,0.,smoothstep(.45,1.,tideAmount));if(!(alpha>.001))discard;gl_FragColor=vec4(mix(vec3(.86,.92,1.),showTones[0],.4),alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 // The housings turn with their beams, on a short bracket fixed to the masonry behind them.
 const fixtureGeo=new T.CylinderGeometry(.24,.3,.7,10),fixtureMat=new T.MeshStandardMaterial({color:'#263442',roughness:.6,metalness:.4}),up=new T.Vector3(0,1,0),aim=new T.Vector3(),dummy=new T.Object3D();
 const fixtures=new T.InstancedMesh(fixtureGeo,fixtureMat,heads*2);fixtures.name='show-fixtures';fixtures.frustumCulled=false;root.add(fixtures);
 castleBeamEmitters.forEach((e,i)=>{const [x,y,z]=e.position,ground=e.group==='court';dummy.position.set(x+castleLayout.x-(ground?0:Math.sign(x)*.45),y-(ground?.3:.4),z);dummy.rotation.set(0,0,ground?0:Math.PI/2);dummy.scale.set(ground?1.3:.34,ground?.4:1.5,ground?1.3:.34);dummy.updateMatrix();fixtures.setMatrixAt(heads+i,dummy.matrix);});dummy.scale.set(1,1,1);
 const beams=new T.Mesh(g,material);beams.name='castle-sky-lights';beams.frustumCulled=false;root.add(beams);
 // Two real, shadow-free washes illuminate the stone and nearby architecture.
 // Keep the light count visible even at zero intensity between shows. Hiding them
 // under the effects root recompiles every lit material when a show starts/stops.
 const washes=[-1,1].map(side=>{const lamp=new T.SpotLight('#bddfff',0,85,.56,.85,1.7);lamp.name='castle-surface-wash';lamp.position.set(castleLayout.x+side*22,1.6,8);lamp.target.position.set(castleLayout.x+side*7,19,-17);lamp.castShadow=false;scene.add(lamp,lamp.target);return lamp;});
 // Architectural projection supplies surface sparkle without free-floating ground orbs.
 beams.position.x=castleLayout.x;
 // Eased light of the shells burning now. It follows a break over a third of a second and lets go over two.
 const shell={age:0,position:new T.Vector3(0,90,-60),color:new T.Color(),target:new T.Vector3(),tint:new T.Color()},pearl=new T.Color('#eef3fa');
 function easeBursts(age,bursts){
  const dt=age-shell.age;shell.age=age;let energy=0;shell.target.set(0,0,0);shell.tint.setRGB(0,0,0);
  for(const b of bursts||[])if(b.energy){energy+=b.energy;shell.target.x+=b.x*b.energy;shell.target.y+=b.y*b.energy;shell.target.z+=b.z*b.energy;shell.tint.r+=b.r*b.energy;shell.tint.g+=b.g*b.energy;shell.tint.b+=b.b*b.energy;}
  const swell=uniforms.showSwell,aimed=1-Math.exp(-energy*1.1),jump=dt<0||dt>1;
  if(energy){shell.target.divideScalar(energy);shell.tint.multiplyScalar(1/energy).lerp(pearl,.45);const k=jump||swell.value<.02?1:1-Math.exp(-dt*3);shell.position.lerp(shell.target,k);shell.color.lerp(shell.tint,k);}
  swell.value+=(aimed-swell.value)*(jump?1:1-Math.exp(-dt*(aimed>swell.value?5:1.4)));
  uniforms.showBurst.value.set(shell.position.x-castleLayout.x,shell.position.y,shell.position.z-castleLayout.z);
  uniforms.showBurstLight.value.set(shell.color.r,shell.color.g,shell.color.b).multiplyScalar(swell.value);
 }
 return{root,uniforms,update(age,{active=false,still=false,quality='high',musicId,duration=74,bursts=null}={}){
  root.visible=active;uniforms.showPower.value=active?showEnvelope(age,duration)*(still?.45:1):0;uniforms.showTime.value=still?9:Math.max(0,age);
  for(const lamp of washes)lamp.intensity=0;
  if(!active)return;
  const {cue,previous,mix,index,previousIndex}=sampleCastleCue(age,state,musicId);
  for(let i=0;i<2;i++)uniforms.showTones.value[i].copy(tones[previousIndex][i]).lerp(tones[index][i],mix);
  for(let i=0;i<10;i++)uniforms.showRegions.value[i]=blend(previous.regions[i],cue.regions[i],mix);
  uniforms.showSilk.value=blend(previous.silk,cue.silk,mix);uniforms.showTrace.value=blend(previous.trace,cue.trace,mix);
  // The palace wakes from the ground up, and settles again before the last chord fades.
  uniforms.showFront.value=still?80:-6+Math.min(86,age*5.4);
  easeBursts(age,still?null:bursts);
  const coda=showTrack(musicId)?.sections.find(s=>s.afterglow)?.start??Infinity,fade=1-Math.max(0,Math.min(1,(age-coda)/4));
  material.uniforms.count.value=(cue.quality[quality]||castleShowQuality.medium).beams;
  lightOptions.calm=still;lightOptions.swell=uniforms.showSwell.value;lightOptions.fade=fade*blend(previous.beams,cue.beams,mix);
  castleBeamEmitters.forEach((e,i)=>{sampleCastleLight(age,e,lightOptions,lightState);beamDirections[i].set(lightState.x,lightState.y,lightState.z,lightState.level);
   aim.set(lightState.x,lightState.y,lightState.z);dummy.quaternion.setFromUnitVectors(up,aim);dummy.position.set(e.position[0]+castleLayout.x,e.position[1],e.position[2]).addScaledVector(aim,-.3);dummy.updateMatrix();fixtures.setMatrixAt(i,dummy.matrix);});fixtures.instanceMatrix.needsUpdate=true;

  for(let i=0;i<washes.length;i++){const lamp=washes[i];lamp.color.copy(uniforms.showTones.value[i]);lamp.intensity=tide.tideAmount.value>.45?0:uniforms.showPower.value*fade*(still?18:22+46*uniforms.showSwell.value)*(quality==='low'?.6:1);lamp.target.position.y=19+(still?0:Math.sin(age*.12)*4);}
 },dispose(){restores.forEach(fn=>fn());g.dispose();material.dispose();fixtureGeo.dispose();fixtureMat.dispose();washes.forEach(l=>{l.removeFromParent();l.target.removeFromParent();l.dispose();});root.removeFromParent();}};
}
