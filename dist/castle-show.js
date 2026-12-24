import {tide,oceanInk} from './moon-tide.js';
import {sampleCastleLight} from './castle-lighting.js';
import {showTrack} from './show-tracks.js';
import * as T from './vendor/three.module.js';
import {castleLayout} from './castle-layout.js';
import {showEnvelope} from './firework-score.js';
import {castleShowCues,castleProjectionModes,castleBeamGroups,castleBeamEmitters,castleShowQuality,sampleCastleCue} from './castle-show-score.js';

// Region IDs survive the existing four architectural batches. Patterns are
// shaded on the actual surface, so they cannot project through the open gate.
const projection=`
${oceanInk}
uniform float showTime;uniform float showPower;uniform float showCalm;
uniform vec3 showPalette[3];uniform float showRegions[10];uniform float showMode;uniform float showPreviousMode;uniform float showMix;
varying vec3 showP;varying float vShowRegion;
uniform float showBeats,showRing,showFront;uniform vec3 showBurst[3];uniform vec3 showBurstLight[3];varying vec3 vShowN;
float sHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float sNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sHash(i),sHash(i+vec2(1.,0.)),f.x),mix(sHash(i+vec2(0.,1.)),sHash(i+1.),f.x),f.y);}
float sFlow(vec2 p){return sNoise(p)*.55+sNoise(p*2.1+7.)*.3+sNoise(p*4.3+3.)*.15;}
// Rounding can leave .5+.5*cos a hair below zero; pow of that is NaN and bloom spreads it.
float hump(float s,float k){return pow(max(0.,.5+.5*s),k);}
float line(float d,float w){return 1.-smoothstep(w,w+max(fwidth(d),.0001)*1.5,abs(d));}
// Projected content is drawn in metres on the unrolled wall: x along it, y up. Result: key light, second colour, white sparkle.
// 1 Frost: snow crystals open on the stone one by one behind a climbing front.
float flake(vec2 p,float size){float d=length(p);if(d>size)return 0.;float a=abs(fract(atan(p.y,p.x)*.954930)-.5)*1.047198,x=d*cos(a),y=d*sin(a),arm=line(y,.018*size+.012),twig=line(abs(fract((x-y*1.1)/size*3.6)-.5)*size/3.6,.012*size+.008)*step(y,(size-x)*.42)*step(size*.16,x);return (arm+twig*.7)*(1.-smoothstep(size*.8,size,d));}
vec3 frostAct(vec2 q,float t){
 vec3 c=vec3(0.);
 for(int k=0;k<2;k++){float cell=k==0?5.2:2.3;vec2 g=q/cell+float(k)*.37,id=floor(g),h=vec2(sHash(id+float(k)*13.),sHash(id*1.7+5.+float(k)*7.)),at=(fract(g)-.5-(h-.5)*.3)*cell;
  float turn=h.x*1.05+t*.02,y=id.y*cell,age=(showFront-y)*.19-h.y*1.6,size=cell*(.27+.13*h.x)*smoothstep(0.,1.6,age);vec2 r=vec2(at.x*cos(turn)-at.y*sin(turn),at.x*sin(turn)+at.y*cos(turn));
  float f=size>.05?flake(r,size):0.,born=exp(-max(age-.8,0.)*.9);c+=vec3(f*(k==0?1.05:.7),f*.25+born*.10*step(0.,age),f*born*1.1+f*.5*hump(sin(t*.9+h.y*30.),10.));}
 return c+vec3(.05,.06,0.)*smoothstep(3.,-6.,q.y-showFront);
}
// 2 Waltz: a pen of light traces the courses, jambs and arches the masons built.
vec3 traceAct(vec2 q,float t){
 float row=floor(q.y/3.55),dir=mod(row,2.)*2.-1.,course=line(q.y-(row+.5)*3.55,.05),head=fract(q.x*.028*dir-t*.16+row*.31),trail=pow(head,5.);
 float col=floor(q.x/2.3+.5),jamb=line(q.x-col*2.3,.04),rise=pow(fract(q.y*.03-t*.13+col*.37),5.);
 vec2 cell=vec2(q.x-col*2.3,mod(q.y,3.55)-1.2);float arch=line(length(vec2(cell.x,max(cell.y,0.)))-.86,.05)*step(-.9,cell.y);
 float sweep=hump(sin(q.x*.16+q.y*.1-t*.9),6.);
 return vec3(course*(.12+1.5*trail)+arch*(.18+1.1*sweep),jamb*(.05+1.3*rise)+arch*sweep*.6,course*smoothstep(.97,1.,head)*2.);
}
// 3 Aurora: curtains climb the walls; fine vertical rays ride a slow fold.
vec3 auroraAct(vec2 q,float t){
 float fold=sFlow(vec2(q.x*.085+t*.05,q.y*.03-t*.07)),low=6.+17.*fold+5.*sin(q.x*.13+t*.21),high=low+15.+5.*sin(q.x*.1-t*.17);
 float ray=.35+.95*pow(sNoise(vec2(q.x*1.15+fold*7.,t*.32)),1.7),fine=.7+.3*sNoise(vec2(q.x*4.5+fold*12.,t*.5));
 float a=smoothstep(low-1.4,low+.5,q.y)*exp(-max(q.y-low,0.)*.12),b=smoothstep(high-2.,high+.7,q.y)*exp(-max(q.y-high,0.)*.1);
 return vec3(a*ray*ray*fine*2.1+.03,b*ray*ray*fine*2.1+a*.1,(exp(-abs(q.y-low)*.9)+exp(-abs(q.y-high)*.9)*.7)*ray*.85);
}
// 4 Golden: molten veins run up the stone while willow embers drift down it.
vec3 goldAct(vec2 q,float t){
 float n=sFlow(vec2(q.x*.21+sNoise(q*.12)*2.,q.y*.15-t*.22)),vein=pow(max(0.,1.-abs(n*2.-1.)),9.),pool=smoothstep(.5,.72,sFlow(q*.13+vec2(0.,-t*.12)));
 float c=floor(q.x*1.5),speed=.13+.09*sHash(vec2(c,3.)),fall=fract(q.y*.055+t*speed+sHash(vec2(c,8.))),ember=step(.52,sHash(vec2(c,floor(q.y*.055+t*speed+sHash(vec2(c,8.))))))*exp(-abs(fract(q.x*1.5)-.5)*13.)*pow(1.-fall,7.);
 return vec3(vein*.95+pool*.24+.06,ember*1.5+pool*.14,vein*vein*.5+ember*.6);
}
// 5 Finale: a snow crystal opens out of the great window and keeps opening on every phrase.
vec3 crystalAct(vec2 q,float t){
 vec2 c=q-vec2(0.,17.);float d=length(c),a=atan(c.y,c.x)+t*.05,s=abs(fract(a*.954930+.5)-.5)*1.047198,arm=line(s*d,.11+.02*d*.2),k=mod(d-t*3.2,6.4);
 float branch=line(s*d-(6.4-k)*.34,.09)*step(s*d,2.4)*step(.3,k),ring=hump(cos(d*.62-t*2.),14.);
 vec2 cell=floor(q*.75),st=fract(q*.75)-.5;float h=sHash(cell),star=step(.6,h)*(exp(-dot(st,st)*70.)+.45*exp(-abs(st.x)*42.-abs(st.y)*7.)+.45*exp(-abs(st.y)*42.-abs(st.x)*7.))*hump(sin(t*1.6+h*50.),4.);
 return vec3((arm+branch)*exp(-d*.018)*1.05+.07,ring*.42+star*.5,star*1.3+arm*ring*.6);
}
vec3 showAct(float mode,vec2 q,float t){return mode<.5?frostAct(q,t):mode<1.5?traceAct(q,t):mode<2.5?auroraAct(q,t):mode<3.5?goldAct(q,t):crystalAct(q,t);}
// Light travels from tower to tower and floor to floor, one slow wave every eight beats.
float showWave(float r){float side=r<.5?0.:r<1.5?-1.:r<2.5?1.:showP.x*.07;return hump(cos(6.283185*(side*.17+showP.y*.012-showBeats*.125)),2.5);}
// Shells break behind and above the palace: their light rakes the flanks and roofs from where they really are,
// and the building's own lamps answer it on the face the plaza sees.
vec3 burstLight(vec3 n){vec3 c=vec3(0.);for(int i=0;i<3;i++){vec3 l=normalize(showBurst[i]-showP);c+=showBurstLight[i]*(max(0.,dot(n,l)*.8+.2)+.22);}return c;}
vec3 lampShow(){vec3 tint=mix(showPalette[0],showPalette[1],smoothstep(16.,44.,showP.y));float lit=smoothstep(2.,-4.,showP.y-showFront);return mix(vec3(1.),tint*(.22+1.5*showWave(floor(vShowRegion+.5)))*lit*(1.-.6*(1.-min(1.,abs(showMode-2.))))+burstLight(normalize(vShowN))*1.5,showPower);}
vec3 windowShow(){float seat=floor(showP.y/3.6)*.13+floor(abs(showP.x)/2.4+.5)*.09,chase=hump(cos(6.283185*(seat-showBeats*.125)),3.);float lit=smoothstep(2.,-4.,showP.y-showFront);
 vec3 tint=mix(vec3(1.),mix(showPalette[0],showPalette[1],step(.5,fract(seat*3.7)))*1.25,.55);return mix(vec3(1.),tint*(.24+1.35*chase*lit)+burstLight(vec3(0.,0.,1.))*.55,showPower);}
vec3 castleProjection(float finish){
 if(showPower<.0001)return vec3(0.);
 float t=mix(showTime,9.,showCalm),r=floor(vShowRegion+.5);
 if(tideAmount>0.)return mappedSilk(showP,r)*tideAmount;
 vec3 n=normalize(vShowN);if(finish>1.5)return vec3(0.);
 // Flat walls unroll by facing, shafts by angle; no seam shows because both meet at the corner.
 vec2 q=vec2(abs(n.x)>abs(n.z)?showP.z+sign(showP.x)*8.:showP.x,showP.y);
 vec3 act=showAct(showMode,q,t);if(showMix<.999)act=mix(showAct(showPreviousMode,q,t),act,showMix);
 float level=.55+.6*showRegions[int(r)],throw_=.42+.58*abs(n.z);
 float gate=length(vec2(showP.x,(showP.y-6.)*.85)),ring=exp(-abs(gate-showRing*30.)*.42)*exp(-showRing*1.15)*(1.-showCalm);
 vec3 color=showPalette[0]*act.x+showPalette[1]*act.y+vec3(1.,.98,.95)*act.z+showPalette[2]*ring*.5;
 return (color*level*throw_*1.25*smoothstep(3.,-5.,showP.y-showFront)+burstLight(n)*.5)*showPower;
}`;
const blend=(a,b,t)=>a+(b-a)*t;
export function createCastleShow(scene){
 const uniforms={...tide,showTime:{value:0},showPower:{value:0},showCalm:{value:0},showPalette:{value:[new T.Color(),new T.Color(),new T.Color()]},showRegions:{value:new Float32Array(10)},showMode:{value:0},showPreviousMode:{value:0},showMix:{value:1},showBeat:{value:2},showBeatOffset:{value:0},showLaser:{value:0},showSweep:{value:0},showBeats:{value:0},showRing:{value:9},showFront:{value:80},showBurst:{value:Array.from({length:3},()=>new T.Vector3(0,90,-60))},showBurstLight:{value:Array.from({length:3},()=>new T.Vector3())},showGroups:{value:new Float32Array(6)}};
 const castle=scene.getObjectByName('winter-palace'),restores=[],state={},palettes=castleShowCues.map(c=>c.palette.map(hex=>new T.Color(hex)));
 if(castle)castle.traverse(o=>{
  if(!/^winter-palace-(stone|metal|roof|light)$/.test(o.name))return;
  const material=o.material,finish=o.name.endsWith('light')?2:o.name.endsWith('roof')?1:0;
  const vertexHeader='attribute float showRegion;varying float vShowRegion;varying vec3 showP;varying vec3 vShowN;\n';
  if(material.isShaderMaterial){
   const before={vertex:material.vertexShader,fragment:material.fragmentShader,toneMapped:material.toneMapped,uniforms:{...material.uniforms}};material.toneMapped=true;Object.assign(material.uniforms,uniforms);
   material.vertexShader=vertexHeader+material.vertexShader.replace('void main(){','void main(){showP=position;vShowRegion=showRegion;vShowN=normal;');
   material.fragmentShader=projection+'\n'+material.fragmentShader.replace('#include <tonemapping_fragment>',`gl_FragColor.rgb=gl_FragColor.rgb*(1.-tideAmount*.77)+castleProjection(${finish}.);\n#include <tonemapping_fragment>`).replace('void main(){','void main(){paneShow=windowShow();');
   restores.push(()=>{material.vertexShader=before.vertex;material.fragmentShader=before.fragment;material.toneMapped=before.toneMapped;material.uniforms=before.uniforms;material.needsUpdate=true;});
  }else{
   const before=material.onBeforeCompile,key=material.customProgramCacheKey,cacheKey=key.call(material);
   material.onBeforeCompile=function(shader,...args){before?.call(this,shader,...args);Object.assign(shader.uniforms,uniforms);shader.vertexShader=vertexHeader+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshowP=position;vShowRegion=showRegion;vShowN=normal;');shader.fragmentShader=projection+'\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n// A projector lights the stone it lands on: joints, snow and relief stay visible inside the picture.
{vec3 shown=castleProjection(${finish}.);totalEmissiveRadiance+=tideAmount>0.?shown:shown*(.06+diffuseColor.rgb*1.15);}
#ifdef WALL_LAMP
wallLamp=tideAmount>0.?vec3(1.-tideAmount*.86):lampShow();
#endif
diffuseColor.rgb*=1.-showPower*.12-tideAmount*.86;`);};
   material.customProgramCacheKey=()=>cacheKey+'-winter-castle-show-4';restores.push(()=>{material.onBeforeCompile=before;material.customProgramCacheKey=key;material.needsUpdate=true;});
  }material.needsUpdate=true;
 });
 const root=new T.Group();root.name='castle-performance';root.visible=false;scene.add(root);
 const positions=[],uvs=[],origins=[],directions=[],designs=[],extents=[],indices=[];
 // Low quality retains symmetrical broad ground beams and timed accents. Additional
 // window/rear fixtures fill the composition without adding dynamic lights.
 const order=[0,1,2,3,4,5,8,9,12,13,22,23,10,11,6,7,14,15,16,17,18,19,20,21];
 for(const [id,index]of order.entries()){
  const e=castleBeamEmitters[index];
  for(let cross=0;cross<1;cross++){const base=positions.length/3;for(const [u,v]of [[-1,0],[1,0],[-1,1],[1,1]]){
   positions.push(u,v,cross);uvs.push(u,v);origins.push(...e.position);directions.push(...e.direction);designs.push(id,castleBeamGroups.indexOf(e.group),e.accent?1:0,e.width);extents.push(e.length);
  }indices.push(base,base+1,base+2,base+1,base+3,base+2);}
 }
 const g=new T.BufferGeometry();for(const [name,data,size]of [['position',positions,3],['uv',uvs,2],['origin',origins,3],['direction',directions,3],['design',designs,4],['extent',extents,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));g.setIndex(indices);
 const beamDirections=Array.from({length:24},()=>new T.Vector4()),beamSpreads=new Float32Array(24),lightState={},lightOptions={};
 const beamUniforms={...uniforms,count:{value:24},beamDirections:{value:beamDirections},beamSpreads:{value:beamSpreads}};
 const material=new T.ShaderMaterial({uniforms:beamUniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:true,
 vertexShader:`attribute float extent;attribute vec3 origin;attribute vec4 design;uniform float count;uniform vec4 beamDirections[24];uniform float beamSpreads[24];uniform float showGroups[6];varying vec2 vUv;varying float strength;varying float laser;varying float group;varying float fan;varying float viewDistance;varying vec3 vAir;void main(){
 vUv=uv;laser=design.z;group=design.y;int index=int(design.x);vec4 beam=beamDirections[index];vec3 aim=beam.xyz,eye=cameraPosition-(modelMatrix*vec4(origin,1.)).xyz;
 vec3 across=cross(aim,normalize(eye));if(length(across)<.01)across=cross(aim,vec3(0.,0.,1.));across=normalize(across);
 fan=group==1.?1.:0.;float width=(group==3.||group==5.?.42:.12)+uv.y*design.w*beamSpreads[index];
 vec3 p=origin+aim*(uv.y*extent)+across*uv.x*width;vAir=p;vec4 mv=modelViewMatrix*vec4(p,1.);viewDistance=length(mv.xyz);
 gl_Position=projectionMatrix*mv;strength=design.x<count?showGroups[int(group)]*beam.w:0.;
 }`,
 fragmentShader:`uniform float tideAmount;uniform float showPower;uniform float showTime;uniform vec3 showPalette[3];varying vec2 vUv;varying float strength;varying float laser;varying float group;varying float fan;varying float viewDistance;varying vec3 vAir;
 float aHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float air(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(0.,1.);return mix(mix(mix(aHash(i),aHash(i+o.yxx),f.x),mix(aHash(i+o.xyx),aHash(i+o.yyx),f.x),f.y),mix(mix(aHash(i+o.xxy),aHash(i+o.yxy),f.x),mix(aHash(i+o.xyy),aHash(i+1.),f.x),f.y),f.z);}
 void main(){
 float feather=1.-smoothstep(.45,1.,abs(vUv.x));float soft=exp(-vUv.x*vUv.x*3.5)*feather*.13;
 // Interpolated UVs may exceed one by an ulp at the far edge. A negative
 // fractional power becomes NaN and contaminates HDR bloom with black blocks.
 float ribbon=exp(-vUv.x*vUv.x*2.8)*feather*(.12+.025*cos(vUv.x*9.));float core=mix(soft,ribbon*.65,fan)*mix(1.,1.1,laser),fade=pow(clamp(1.-vUv.y,0.,1.),1.6)*smoothstep(0.,.065,vUv.y)*(1.-smoothstep(.65,.98,vUv.y));
 // A beam is only visible as the snow and firework smoke it crosses.
 float haze=.5+.95*air(vAir*.11+vec3(showTime*.16,-showTime*.1,0.))*(.55+.9*air(vAir*.42-vec3(0.,showTime*.35,showTime*.1)));bool spire=group==3.||group==5.;
 if(spire){core=(exp(-vUv.x*vUv.x*16.)*1.5+exp(-vUv.x*vUv.x*3.6)*.75)*feather;fade=pow(clamp(1.-vUv.y,0.,1.),1.25)*smoothstep(0.,.012,vUv.y);}
 core*=haze;
 float attenuation=1./(1.+pow(viewDistance/420.,2.));vec3 tint=mix(showPalette[2],mix(showPalette[0],showPalette[1],mod(group,2.)*.7),smoothstep(.05,.85,vUv.y));
 float alpha=core*fade*strength*showPower*attenuation*mix(.4,0.,smoothstep(.45,1.,tideAmount));if(!(alpha>.001))discard;gl_FragColor=vec4(tint*mix(1.4,2.2,laser),alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 // Physical ground fixtures anchor the beams; one shared geometry/material batch.
 const fixtureGeo=new T.CylinderGeometry(.3,.42,.35,8),fixtureMat=new T.MeshStandardMaterial({color:'#263442',roughness:.75});
 const groundFixtures=castleBeamEmitters.filter(e=>!e.laser),fixtures=new T.InstancedMesh(fixtureGeo,fixtureMat,groundFixtures.length),dummy=new T.Object3D();
 groundFixtures.forEach((e,i)=>{dummy.position.set(e.position[0]+castleLayout.x,e.position[1]-.1,e.position[2]);dummy.updateMatrix();fixtures.setMatrixAt(i,dummy.matrix);});fixtures.name='show-ground-fixtures';root.add(fixtures);
 const beams=new T.Mesh(g,material);beams.name='castle-laser-fan';beams.frustumCulled=false;root.add(beams);
 // Two real, shadow-free washes illuminate the stone and nearby architecture.
 // Keep the light count visible even at zero intensity between shows. Hiding them
 // under the effects root recompiles every lit material when a show starts/stops.
 const washes=[-1,1].map(side=>{const lamp=new T.SpotLight('#bddfff',0,85,.56,.85,1.7);lamp.name='castle-surface-wash';lamp.position.set(castleLayout.x+side*22,1.6,8);lamp.target.position.set(castleLayout.x+side*7,19,-17);lamp.castShadow=false;scene.add(lamp,lamp.target);return lamp;});
 // Architectural projection supplies surface sparkle without free-floating ground orbs.
 beams.position.x=castleLayout.x;
 return{root,uniforms,update(age,{active=false,still=false,quality='high',musicId,duration=74,bursts=null}={}){
  root.visible=active;uniforms.showTime.value=Math.max(0,age);uniforms.showPower.value=active?showEnvelope(age,duration)*(still?.45:1):0;uniforms.showCalm.value=still?1:0;
  for(const lamp of washes)lamp.intensity=0;
  if(!active)return;
  const track=showTrack(musicId),{cue,previous,mix,index,previousIndex:prevIndex}=sampleCastleCue(age,state,musicId);
  for(let i=0;i<3;i++)uniforms.showPalette.value[i].copy(palettes[prevIndex][i]).lerp(palettes[index][i],mix);
  for(let i=0;i<10;i++)uniforms.showRegions.value[i]=blend(previous.regions[i],cue.regions[i],mix);
  for(let i=0;i<6;i++)uniforms.showGroups.value[i]=blend(previous.beams.groups.includes(castleBeamGroups[i])?1:0,cue.beams.groups.includes(castleBeamGroups[i])?1:0,mix);
  uniforms.showMode.value=castleProjectionModes.indexOf(cue.projection);uniforms.showPreviousMode.value=castleProjectionModes.indexOf(previous.projection);uniforms.showMix.value=mix;
  uniforms.showBeat.value=(track?.bpm??cue.beat.bpm)/60;uniforms.showBeatOffset.value=track?.offset??cue.beat.offset;uniforms.showLaser.value=blend(previous.beams.laser,cue.beams.laser,mix);uniforms.showSweep.value=blend(previous.beams.sweep,cue.beams.sweep,mix);
  const beats=still?0:Math.max(0,(age-uniforms.showBeatOffset.value)*uniforms.showBeat.value);uniforms.showBeats.value=beats;uniforms.showRing.value=still?9:(beats%8)/uniforms.showBeat.value;
  // The palace wakes from the ground up, and settles again before the last chord fades.
  uniforms.showFront.value=still?80:-6+Math.min(86,age*5.4);
  for(let i=0;i<3;i++){const b=bursts?.[i],light=uniforms.showBurstLight.value[i];if(!b?.energy||still){light.set(0,0,0);continue;}uniforms.showBurst.value[i].set(b.x-castleLayout.x,b.y,b.z-castleLayout.z);light.set(b.r,b.g,b.b).multiplyScalar(b.energy);}
  const tier=cue.quality[quality]||castleShowQuality.medium;beamUniforms.count.value=tier.beams;
  lightOptions.bpm=track?.bpm??cue.beat.bpm;lightOptions.offset=track?.offset??cue.beat.offset;lightOptions.sweep=uniforms.showSweep.value;lightOptions.laser=uniforms.showLaser.value;lightOptions.calm=still;lightOptions.act=index;lightOptions.finale=cue.id==='luminous-finale';lightOptions.afterglow=!!track?.sections.find(s=>age>=s.start&&age<s.end)?.afterglow;
  for(let i=0;i<order.length;i++){sampleCastleLight(age,castleBeamEmitters[order[i]],lightOptions,lightState);beamDirections[i].set(lightState.x,lightState.y,lightState.z,lightState.level);beamSpreads[i]=lightState.spread;}

  for(let i=0;i<washes.length;i++){const lamp=washes[i];lamp.color.copy(uniforms.showPalette.value[i]);lamp.intensity=tide.tideAmount.value>.45||lightOptions.afterglow?0:uniforms.showPower.value*(still?18:75+45*Math.sin(age*.6+i)**2)*(quality==='low'?.6:1);lamp.target.position.y=19+(still?0:Math.sin(age*.21+i)*5);}
 },dispose(){restores.forEach(fn=>fn());g.dispose();material.dispose();fixtureGeo.dispose();fixtureMat.dispose();washes.forEach(l=>{l.removeFromParent();l.target.removeFromParent();l.dispose();});root.removeFromParent();}};
}
