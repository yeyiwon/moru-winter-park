import * as T from './vendor/three.module.js';
import {makeBuilder,mergeFinish} from './architecture-kit.js';
import {ryokanFinish} from './ryokan-finish.js';
import {buildObservatoryGuide} from './observatory-guide.js';
import {observatoryLayout as layout} from './observatory-layout.js';
import {buildStarPlates} from './observatory-gallery.js';
import {buildObservatorySky} from './observatory-sky.js';
const TAU=Math.PI*2;
function palette(){const mat=(color,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});return {stone:mat('#293a4a',.54),floor:mat('#2b2f35',.82),slat:mat('#4a3324',.62),metal:mat('#33414f',.42,.7),navy:mat('#1b2a38',.5,.45),black:mat('#0d1720',.62,.25),silver:mat('#dfe5e8',.34,.25),brushed:mat('#8496a3',.34,.75),champagne:mat('#c7a469',.3,.8),light:new T.MeshStandardMaterial({color:'#b6d4e4',emissive:'#a2c8df',emissiveIntensity:.8}),warm:new T.MeshStandardMaterial({color:'#eedcc1',emissive:'#e0bc8e',emissiveIntensity:.5}),optic:new T.MeshStandardMaterial({color:'#8ca7b9',metalness:.9,roughness:.13,emissive:'#44657d',emissiveIntensity:.08,side:T.DoubleSide})};}
function telescope(parent,m){
 const root=new T.Group();root.name='observatory-reflector';root.userData.keepGroup=true;root.userData.fixtureRadius=layout.telescope.r;parent.add(root);const b=makeBuilder(root);
 b.mesh(new T.CylinderGeometry(3.5,3.5,.18,64),m.stone,0,.18,0);b.ring(3.42,.025,m.warm,0,.17,0);
 b.mesh(new T.LatheGeometry([[2.25,0],[2.25,.18],[1.8,.3],[1.6,1],[1.6,1.3],[1.8,1.4]].map(p=>new T.Vector2(...p)),48),m.navy,0,.28,0);
 for(const y of [.5,1.55])b.ring(1.83,.065,m.brushed,0,y,0);
 // The fork and side bearings carry an altitude axis; the base is the azimuth drive.
 for(const sign of [-1,1]){b.box(.5,2.9,1.15,m.silver,sign*1.9,2.75,0);b.box(.68,.3,1.4,m.brushed,sign*1.9,1.45,0);const bearing=b.mesh(new T.CylinderGeometry(.63,.63,.32,32),m.navy,sign*1.9,4.2,0);bearing.rotation.z=Math.PI/2;const cap=b.mesh(new T.CylinderGeometry(.44,.44,.35,24),m.brushed,sign*1.96,4.2,0);cap.rotation.z=Math.PI/2;for(let i=0;i<10;i++){const a=i/10*TAU;b.oval(m.silver,sign*2.16,4.2+Math.sin(a)*.47,Math.cos(a)*.47,.035,.035,.035);}}
 const tube=new T.Group();tube.name='reflector-optical-assembly';tube.position.y=4.2;tube.rotation.set(.25,0,.38);root.add(tube);const t=makeBuilder(tube);
 t.mesh(new T.CylinderGeometry(1.44,1.44,1.15,48,1,true),m.navy,0,-.9,0);for(const y of [-1.48,-.38,2.9,3.18])t.ring(1.46,.085,m.brushed,0,y,0);
 // Concave annular primary and a suspended secondary retain a real optical path.
 const profile=Array.from({length:20},(_,i)=>{const r=.16+i/19*1.2;return new T.Vector2(r,r*r*.085);});const primary=t.mesh(new T.LatheGeometry(profile,64),m.optic,0,-1.35,0);primary.name='reflector-primary-mirror';
 for(let i=0;i<8;i++){const a=i/8*TAU,next=a+TAU/8;t.rod([Math.cos(a)*1.4,-.4,Math.sin(a)*1.4],[Math.cos(next)*1.4,2.94,Math.sin(next)*1.4],.045,m.silver);t.rod([Math.cos(next)*1.4,-.4,Math.sin(next)*1.4],[Math.cos(a)*1.4,2.94,Math.sin(a)*1.4],.045,m.silver);}
 for(let i=0;i<4;i++){const a=i/4*TAU;t.rod([Math.cos(a)*1.4,3.08,Math.sin(a)*1.4],[0,2.94,0],.025,m.black);}
 // Ball joints where the truss meets its rings, a mirror cell with collimation bolts, and a finder riding on the tube.
 for(let i=0;i<8;i++){const a=i/8*TAU;for(const y of [-.4,2.92])t.oval(m.champagne,Math.cos(a)*1.4,y,Math.sin(a)*1.4,.085,.085,.085);}
 for(const y of [-.75,-1.1])t.ring(1.455,.022,m.champagne,0,y,0);for(let i=0;i<24;i++){const a=i/24*TAU;t.mesh(new T.CylinderGeometry(.03,.03,.05,8),m.brushed,Math.cos(a)*1.47,-.93,Math.sin(a)*1.47).rotation.set(0,-a,Math.PI/2);}
 for(let i=0;i<9;i++){const a=i/9*TAU;t.mesh(new T.CylinderGeometry(.07,.09,.22,12),m.champagne,Math.cos(a)*1.02,-1.6,Math.sin(a)*1.02);}t.mesh(new T.CylinderGeometry(1.44,1.36,.12,48),m.metal,0,-1.52,0);
 const finder=t.mesh(new T.CylinderGeometry(.13,.13,1.5,24),m.silver,0,-.55,1.72);t.mesh(new T.CylinderGeometry(.17,.13,.32,24),m.navy,0,.3,1.72);t.mesh(new T.CircleGeometry(.13,24),m.optic,0,.465,1.72).rotation.x=-Math.PI/2;t.mesh(new T.CylinderGeometry(.06,.075,.22,16),m.black,0,-1.4,1.72);for(const y of [-.95,-.2]){t.ring(.15,.03,m.champagne,0,y,1.72);t.box(.07,.09,.22,m.brushed,0,y,1.52);}
 t.mesh(new T.CylinderGeometry(.28,.32,.25,24),m.black,0,2.92,0);t.mesh(new T.CylinderGeometry(.27,.27,.025,32),m.optic,0,2.78,0);
 t.mesh(new T.CylinderGeometry(.43,.43,.8,24),m.black,0,-1.85,0);t.ring(.44,.035,m.champagne,0,-1.9,0);t.box(.7,.4,.6,m.navy,0,-2.25,0);
 // The visual focus: a turned drawtube and eyepiece under the mirror cell.
 t.mesh(new T.CylinderGeometry(.13,.13,.3,24),m.champagne,0,-2.6,0);t.mesh(new T.CylinderGeometry(.09,.12,.22,24),m.black,0,-2.84,0);for(const x of [-.2,.2]){const knob=t.mesh(new T.CylinderGeometry(.075,.075,.1,18),m.champagne,x,-2.56,0);knob.rotation.z=Math.PI/2;}
 for(const x of [-.25,0,.25])t.oval(m.light,x,-2.12,.31,.018,.018,.018);
 // Drive ring: 72 teeth and a graduated setting circle turn with the fork.
 for(let i=0;i<72;i++){const a=i/72*TAU,tooth=b.box(.055,.12,.07,m.champagne,Math.sin(a)*2.02,.98,Math.cos(a)*2.02);tooth.rotation.y=a;}
 b.ring(1.98,.05,m.champagne,0,.9,0);for(let i=0;i<120;i++){const a=i/120*TAU,tick=b.box(.012,.012,i%10?.07:.16,m.light,Math.sin(a)*2.5,.475,Math.cos(a)*2.5);tick.rotation.y=a;}
 for(let i=0;i<16;i++){const a=(i+.5)/16*TAU;b.mesh(new T.CylinderGeometry(.055,.055,.05,8),m.brushed,Math.sin(a)*2.12,.49,Math.cos(a)*2.12);}
 // Fork arms: inspection covers, cooling slots and lifting eyes instead of blank slabs.
 for(const sign of [-1,1]){b.box(.04,1.35,.72,m.brushed,sign*2.165,2.75,0);for(const y of [2.2,3.3])for(const z of [-.27,.27])b.oval(m.champagne,sign*2.19,y,z,.025,.03,.03);for(let i=0;i<6;i++)b.box(.03,.025,.42,m.black,sign*2.19,2.5+i*.09,0);b.box(.56,.07,1.21,m.champagne,sign*1.9,1.63,0);for(const z of [-.42,.42]){const eye=b.mesh(new T.TorusGeometry(.07,.018,6,16),m.brushed,sign*1.9,4.27,z*1.05);eye.rotation.y=Math.PI/2;}
  const arc=b.mesh(new T.TorusGeometry(.78,.05,6,40,Math.PI*1.2),m.champagne,sign*1.68,4.2,0);arc.rotation.set(0,Math.PI/2,0);arc.rotation.z=-.3;}
 b.box(.55,1,.45,m.navy,1.15,1.95,1.2);for(let i=0;i<7;i++)b.box(.4,.025,.035,m.black,1.15,1.68+i*.08,1.44);
 b.tube([[1.45,1.65,.9],[1.5,2.2,.9],[1.7,3.1,.65],[1.65,4.1,.2]],.035,m.black);
 mergeFinish(root);return root;
}
function consoleTable(parent,m){
 const root=new T.Group();root.name='observatory-quiz-console';root.position.set(layout.console.x,0,layout.console.z);root.userData.keepGroup=true;root.userData.interactionId='observatory-quiz';parent.add(root);const b=makeBuilder(root);
 for(const x of [-1.05,1.05])b.box(.14,1.1,.55,m.brushed,x,.66,0);
 const top=b.box(2.9,.13,1.15,m.navy,0,1.25,0);top.rotation.x=.14;
 b.box(2.3,.86,.5,m.metal,0,.62,-.06);b.box(2.36,.05,.56,m.champagne,0,1.06,-.06);b.box(2.36,.06,.56,m.champagne,0,.17,-.06);for(let i=0;i<9;i++)b.box(.02,.7,.012,m.black,-1+i*.25,.62,.2);const lip=b.box(2.94,.05,.06,m.champagne,0,1.17,.6);lip.rotation.x=.14;
 const screen=b.box(1.42,.025,.74,m.black,-.25,1.34,.01);screen.rotation.x=.14;
 for(const x of [.85,1.08]){b.mesh(new T.CylinderGeometry(.065,.065,.04,12),m.silver,x,1.39,.18);b.oval(m.warm,x,1.36,-.15,.018,.01,.018);}
 mergeFinish(root);
}
export function buildObservatoryInterior(root){
 const m=palette(),b=makeBuilder(root),R=layout.radius,base=layout.domeBase;
 for(const material of [m.stone,m.floor])ryokanFinish(material,'stone');
 ryokanFinish(m.slat,'wood');const woodFinish=m.slat.onBeforeCompile;
 // Vertical acoustic slats: dark gaps every 22 cm along the wall.
 m.slat.onBeforeCompile=shader=>{woodFinish(shader);shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','{vec3 side=abs((vec4(normalize(vNormal),0.)*viewMatrix).xyz);float s=fract((side.x>side.z?vRyokanFinish.z:vRyokanFinish.x)/.22),gap=smoothstep(.0,.05,s)*(1.-smoothstep(.72,.77,s)),far=smoothstep(.18,.5,fwidth((side.x>side.z?vRyokanFinish.z:vRyokanFinish.x)/.22));{float up=clamp(vRyokanFinish.y,0.,6.);outgoingLight+=diffuseColor.rgb*vec3(1.,.66,.36)*(exp(-abs(up-.82)*.55)*.75+exp(-(6.-up)*1.1)*.22);}outgoingLight*=mix(.12+.88*gap*(.8+.2*smoothstep(0.,.35,s)),.62,far);}\n#include <opaque_fragment>');};m.slat.customProgramCacheKey=()=>'observatory-slats';
 // Polished terrazzo: stone chips up close, and the rim light and star plates lying on the polish.
 const stoneFinish=m.floor.onBeforeCompile;m.floor.onBeforeCompile=shader=>{stoneFinish(shader);shader.fragmentShader=shader.fragmentShader.replace('.76+stone*.4','.96+stone*.07').replace('#include <opaque_fragment>',`{vec3 p=vRyokanFinish-vec3(600.,0.,0.),eye=normalize(cameraPosition-vRyokanFinish);float r=length(p.xz),near=1.-smoothstep(5.,16.,distance(cameraPosition,vRyokanFinish));
   vec2 g=p.xz*9.,c=floor(g);float chip=0.,tone=0.;if(near>.01)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=c+vec2(x,y);float h=rfHash(vec3(q,1.));vec2 o=q+vec2(rfHash(vec3(q,2.)),rfHash(vec3(q,3.)))-g;o*=mat2(cos(h*6.),-sin(h*6.),sin(h*6.),cos(h*6.));float d=1.-smoothstep(.16+.2*h,.2+.2*h,length(o*vec2(1.,1.7)));if(d>chip){chip=d;tone=h;}}
   outgoingLight*=1.+chip*near*(tone>.86?vec3(1.9,1.35,.6):tone>.5?vec3(.75,.85,1.):vec3(-.45));
   vec3 warm=vec3(1.,.62,.3)*(exp(-max(0.,r-3.6)*.75)*.16*step(3.5,r)+exp(-max(0.,20.2-r)*.5)*.05);outgoingLight+=diffuseColor.rgb*warm*7.;
   vec3 ray=reflect(-eye,normalize(vec3((rfNoise(p*1.7)-.5)*.003,1.,(rfNoise(p*1.7+9.)-.5)*.003)));float fresnel=.04+.7*pow(1.-max(0.,eye.y),5.);vec2 q=p.xz+ray.xz*(5.9/max(ray.y,.02));float rim=length(q)-21.65;
   // Below the rim the ray meets the wall: lit plates between dark slats. Above it, the open night.
   float inside=1.-smoothstep(-13.,7.,rim);vec2 w=p.xz+ray.xz*((21.65-r)/max(length(ray.xz),.02));float h=clamp(ray.y*(21.65-r)/max(length(ray.xz),.02),0.,6.);float plate=smoothstep(.9,1.4,h)*(1.-smoothstep(3.9,4.4,h));
   outgoingLight+=1.7*fresnel*(mix(vec3(.07,.045,.03)+vec3(.008,.014,.024)*plate,vec3(.006,.011,.022),inside));}
#include <opaque_fragment>`);};m.floor.customProgramCacheKey=()=> 'observatory-terrazzo';
 b.box(48,.22,44,m.stone,0,-.04,0);b.mesh(new T.CylinderGeometry(20.4,20.4,.025,96),m.floor,0,.0825,0);
 for(const r of [19.8,20.4])b.ring(r,.025,m.brushed,0,.105,0);b.ring(20.65,.03,m.warm,0,.15,0);
 // Stone joints follow the floor, rather than becoming a second celestial diagram.
 for(let i=0;i<24;i++){const a=i/24*TAU;const from=i%2?12:5.2;b.rod([Math.sin(a)*from,.092,Math.cos(a)*from],[Math.sin(a)*19.8,.092,Math.cos(a)*19.8],.012,m.champagne);}
 for(const r of [5.2,12])b.ring(r,.014,m.champagne,0,.092,0);
 for(const side of [-1,1]){b.box(.4,6,44,m.slat,side*23.8,3,0);b.box(48,6,.4,m.slat,0,3,side*21.8);b.box(.5,.5,44,m.metal,side*23.7,.34,0);b.box(48,.5,.5,m.metal,0,.34,side*21.7);for(const y of [.3,5.7]){b.box(.12,.1,43.4,m.brushed,side*23.52,y,0);b.box(47.3,.1,.12,m.brushed,0,y,side*21.52);}}
 for(const side of [-1,1])for(const offset of [-17,-8,8,17]){
  b.box(.08,3.6,6.8,m.black,side*23.53,2.6,offset);b.box(6.8,3.6,.08,m.black,offset,2.6,side*21.53);
  b.box(.12,.04,6.6,m.warm,side*23.44,.82,offset);b.box(6.6,.04,.12,m.warm,offset,.82,side*21.44);
  for(const edge of [-3.4,3.4]){b.box(.15,3.8,.08,m.brushed,side*23.44,2.6,offset+edge);b.box(.08,3.8,.15,m.brushed,offset+edge,2.6,side*21.44);}
 }
 const places=[];for(const offset of [-17,-8,8,17])for(const side of [-1,1])places.push({x:side*23.46,y:2.6,z:offset,yaw:-side*Math.PI/2,width:6.45,height:3.28},{x:offset,y:2.6,z:side*21.46,yaw:side>0?Math.PI:0,width:6.45,height:3.28});
 // The learning desk shows the polar chart, tilted to the reader.
 places.push({x:layout.console.x-.25,y:1.358,z:layout.console.z+.01,yaw:0,pitch:-Math.PI/2+.14,width:1.36,height:.69,cell:6});
 const plates=buildStarPlates(root,places);
 for(const {index:i,angle:a,x,z} of layout.piers){
  const pier=b.box(.32,5.6,.52,m.brushed,x,2.85,z);pier.rotation.y=a;
  const foot=b.box(.65,.24,.85,m.stone,x,.2,z);foot.rotation.y=a;
  if(i%2===0){const wash=b.box(.04,2.6,.03,m.light,x-Math.sin(a)*.28,2.2,z-Math.cos(a)*.28);wash.rotation.y=a;}
 }
 // Retracted panels sit below the sky rim; the entire upper hemisphere stays
 // open. An opaque interior shutter used to hide one direction of the stars.
 const shellMaterial=m.navy.clone();shellMaterial.side=T.DoubleSide;
 for(let i=0;i<3;i++){const panel=b.mesh(new T.CylinderGeometry(R-.1+i*.06,R-.1+i*.06,.24,64,1,true),shellMaterial,0,base-.6+i*.2,0);panel.name='observatory-parked-shutter';}
 // The lower dome skin: riveted panels parked just above the wall, below every constellation the hall points out.
 const skin=m.metal.clone();skin.side=T.DoubleSide;skin.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vSkin;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSkin=uv;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSkin;').replace('#include <opaque_fragment>',`{vec2 cell=vSkin*vec2(64.,2.),f=fract(cell),edge=min(f,1.-f);float px=max(fwidth(cell.x),.004),seam=1.-smoothstep(.012,.012+px*1.5,min(edge.x,edge.y*.18));vec2 rivet=vec2(edge.x-.05,fract(cell.y*7.)-.5);float head=1.-smoothstep(.013,.02+px,length(rivet*vec2(1.,.06)));float tone=fract(sin(dot(floor(cell),vec2(12.99,78.2)))*43758.5);outgoingLight*=(.8+.35*tone)*(1.-.75*seam)*(1.+.8*head);}\n#include <opaque_fragment>`);};skin.customProgramCacheKey=()=>'observatory-dome-skin';
 const band=b.mesh(new T.SphereGeometry(R+.02,64,4,0,TAU,Math.PI/2-.2,.2),skin,0,base,0);band.name='observatory-dome-skin';b.ring(Math.cos(.2)*R,.075,m.champagne,0,base+Math.sin(.2)*R,0);
 for(const r of [21.8,22.08])b.ring(r,.10,m.brushed,0,base,0);
 b.ring(21.65,.035,m.light,0,base-.08,0);
 // Eight lattice ribs: two chords and a zigzag web, light enough to look through.
 for(let j=0;j<8;j++){const a=j/8*TAU,on=(t,rr)=>[Math.sin(a)*Math.sin(t)*rr,base+Math.cos(t)*rr,Math.cos(a)*Math.sin(t)*rr],angle=i=>.24+i/24*(Math.PI/2-.24);for(const rr of [R-.52,R])b.tube(Array.from({length:25},(_,i)=>on(angle(i),rr)),rr<R?.04:.06,m.brushed,root,32);for(let i=0;i<24;i++)b.rod(on(angle(i),i%2?R:R-.52),on(angle(i+1),i%2?R-.52:R),.02,m.metal);}
 for(const t of [.62,1.02])b.ring(Math.sin(t)*(R-.05),.032,m.metal,0,base+Math.cos(t)*(R-.05),0);
 b.ring(Math.sin(.24)*R,.14,m.brushed,0,base+Math.cos(.24)*R,0);
 const ceilingShape=new T.Shape([new T.Vector2(-24,-22),new T.Vector2(24,-22),new T.Vector2(24,22),new T.Vector2(-24,22)]),hole=new T.Path();hole.absarc(0,0,21.97,0,TAU,true);ceilingShape.holes.push(hole);const corners=b.mesh(new T.ShapeGeometry(ceilingShape,64),shellMaterial,0,base,0);corners.rotation.x=-Math.PI/2;
 // The recessed double door, sill and warm frame read as a real exit, while
 // retaining the existing server-validated doorway and outdoor return point.
 b.box(.18,4.7,4.8,m.black,-23.52,2.42,0);
 for(const z of [-1.05,1.05]){b.box(.18,4.25,2.02,m.brushed,-23.3,2.25,z);b.box(.04,3.4,1.52,m.navy,-23.18,2.35,z);b.box(.08,.56,.05,m.champagne,-23.05,1.95,Math.sign(z)*.2);}
 for(const z of [-2.25,2.25]){b.box(.5,4.8,.2,m.silver,-23.15,2.45,z);b.box(.04,4.4,.035,m.warm,-22.88,2.45,z);}
 b.box(.5,.2,4.7,m.silver,-23.15,4.8,0);b.box(.035,.035,4.35,m.warm,-22.88,4.67,0);b.box(1.4,.04,4.7,m.brushed,-22.8,.1,0);
 for(const z of [-1.6,1.6])b.box(6,.018,.025,m.warm,-19,.107,z);
 if(globalThis.document){const canvas=document.createElement('canvas');canvas.width=384;canvas.height=96;const ctx=canvas.getContext('2d');if(ctx){ctx.fillStyle='#152735';ctx.fillRect(0,0,384,96);ctx.fillStyle='#e7dfc9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='500 46px sans-serif';ctx.fillText('나가기',192,48);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const sign=b.mesh(new T.PlaneGeometry(1.9,.48),new T.MeshBasicMaterial({map:texture}),-22.86,4.35,0);sign.rotation.y=Math.PI/2;sign.name='observatory-exit-sign';}}
 telescope(root,m);consoleTable(root,m);
 root.add(new T.HemisphereLight('#a9c3e6','#3a2a1e',.62));const key=new T.PointLight('#ffe0b8',150,40,2);key.position.set(-6,8.5,8);root.add(key);
 mergeFinish(root);root.traverse(o=>{if(o.isMesh)o.castShadow=false;});
 const sky=buildObservatorySky(root),guide=buildObservatoryGuide(root);guide.root.traverse(o=>{if(o.isMesh)o.castShadow=false;});let disposed=false;
 return {root,walls:[],doors:[],uniforms:[],sky,atmosphere:{update(){},setQuality(){},dispose(){}},
  update(t,still,player){if(disposed||!Number.isFinite(t))return false;guide.update(t,still,player);return sky.update(t,still);},setQuality(q){sky.setQuality(q);guide.setQuality(q);},setView:(camera,ratio)=>sky.setCamera(camera,ratio),
  setActive:value=>guide.setActive(value),react(){return false;},puzzle(){return false;},dispose(){disposed=true;guide.dispose();sky.dispose();plates.dispose();}
 };
}
