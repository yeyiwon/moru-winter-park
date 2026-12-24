import {mergePaintedGeometry} from './mesh-batch.js';
import * as T from './vendor/three.module.js';
import {castleLayout,castleTowers} from './castle-layout.js';
import {createCastleAtmosphere} from './castle-atmosphere.js';
import {wallCoordinates,applyMasonry,applySlate,windowSpill} from './castle-masonry.js';

const C={stone:'#eee4cf',shadow:'#b7c9d6',snow:'#f5f6f1',gold:'#dfbd78',silver:'#d4e5ef',roof:'#183c65',roofRidge:'#5a88aa',warm:'#ffdaa0',ice:'#b7edff'};
const V=(...a)=>new T.Vector3(...a);
function rod(a,b,r=.04,segments=6){const d=V(...b).sub(V(...a)),g=new T.CylinderGeometry(r,r,d.length(),segments,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));return g.translate(...V(...a).add(V(...b)).multiplyScalar(.5).toArray());}
function pathTube(points,r=.035,steps=24){return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),steps,r,5,false);}
function ring(radius,r=.04){return new T.TorusGeometry(radius,r,5,32).rotateX(Math.PI/2);}
function archShape(w,h){const p=new T.Shape();p.moveTo(-w/2,0);p.lineTo(-w/2,h*.62);p.bezierCurveTo(-w/2,h*.82,-w*.2,h,0,h);p.bezierCurveTo(w*.2,h,w/2,h*.82,w/2,h*.62);p.lineTo(w/2,0);p.closePath();return p;}

export function buildCastle(){
 const root=new T.Group();root.name='winter-palace';root.position.set(castleLayout.x,0,castleLayout.z);root.userData={keepGroup:true,dynamic:true,landmark:'castle'};
 const time={value:0},batches=new Map(),transform=new T.Object3D();
 const materials={
  stone:applyMasonry(new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.8,metalness:0})),
  metal:new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.32,metalness:.68}),
  roof:applySlate(new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.4,metalness:.22})),
  light:new T.ShaderMaterial({vertexColors:true,toneMapped:false,uniforms:{time},vertexShader:`attribute vec4 wall;varying vec3 vColor;varying vec3 vP;varying vec3 vPane;void main(){vColor=color;vP=position;vPane=vec3(uv,wall.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float time;varying vec3 vColor;varying vec3 vP;varying vec3 vPane;vec3 paneShow=vec3(1.);float paneHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}void main(){float glow=1.55+.28*pow(.5+.5*sin(vP.y*.25+vP.x*.14-time*.19),4.);vec3 c=vColor*glow;
if(vPane.z>.5){// A lit hall behind leaded quarries: hand-blown panes differ, the lamp hangs low, the reveal shades the edge.
vec2 q=vPane.xy,d=vec2(q.x+q.y*.7,q.x-q.y*.7)*3.4,id=floor(d),f=abs(fract(d)-.5);float w=max(fwidth(d.x),fwidth(d.y)),room=paneHash(floor(vP.xz*.7+vP.y*.13));
float lamp=exp(-dot(q-vec2(0.,1.15),q-vec2(0.,1.15))*.42),pane=mix(1.,.74+.42*paneHash(id),1.-smoothstep(.4,1.4,w)),lead=mix(1.,.45,smoothstep(.5-.03-w*.6,.5,max(f.x,f.y))*(1.-smoothstep(.25,.9,w)));
c*=mix(vec3(1.,.72,.42),vec3(1.,.93,.80),lamp)*(.42+.72*lamp+.22*room)*pane*lead;}
c*=paneShow;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}),
 };
 let showRegion=4,washMode=0;const wingRoof=7.4;const lit=[];
 function add(g,color='stone',finish='stone',position=[0,0,0],rotation=[0,0,0]){transform.position.set(...position);transform.rotation.set(...rotation);transform.updateMatrix();g.applyMatrix4(transform.matrix);const kind=finish==='roof'?3:color==='stone'?1:color==='shadow'?2:0,wall=['stone','roof'].includes(finish)?wallCoordinates(g,kind,g):finish==='light'&&new Float32Array(g.attributes.position.count*4).fill(g.type==='ShapeGeometry'?1:0);if(!batches.has(finish))batches.set(finish,[]);batches.get(finish).push({g,wall,color:new T.Color(C[color]||color),wash:washMode,region:finish==='roof'?3:finish==='metal'&&![6,7].includes(showRegion)?9:showRegion});}
 const box=(w,h,d,color,x,y,z,finish='stone')=>add(new T.BoxGeometry(w,h,d),color,finish,[x,y,z]);
 function window(x,y,z,w,h,yaw=0){
  const previousRegion=showRegion;showRegion=5;
  const shape=archShape(w,h),outline=shape.getPoints(9).map(p=>V(p.x,p.y,.09));
  const matrix=new T.Matrix4().makeTranslation(x,y,z).multiply(new T.Matrix4().makeRotationY(yaw));lit.push({matrix,w,h});
  // A deep stone reveal and slender leaded panes keep lit openings architectural at close range.
  const surround=archShape(w+.22,h+.18),opening=new T.Path(shape.getPoints(9));surround.holes.push(opening);
  add(new T.ExtrudeGeometry(surround,{depth:.16,steps:1,curveSegments:9,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:1}).applyMatrix4(matrix),'snow');
  add(new T.ShapeGeometry(shape,9).translate(0,0,.025).applyMatrix4(matrix),'warm','light');
  add(new T.TubeGeometry(new T.CatmullRomCurve3(outline,true),24,.036,4,true).applyMatrix4(matrix),'gold','metal');
  for(const [a,b]of [[[0,.08,.08],[0,h*.93,.08]],[[-w*.43,h*.43,.08],[w*.43,h*.43,.08]],[[-w*.32,h*.7,.08],[w*.32,h*.7,.08]]])add(rod(a,b,.021).applyMatrix4(matrix),'gold','metal');
  for(const side of [-1,1])add(rod([side*w*.23,.13,.08],[side*w*.23,h*.73,.08],.012).applyMatrix4(matrix),'silver','metal');
  add(new T.BoxGeometry(w+.38,.15,.38).translate(0,-.07,.09).applyMatrix4(matrix),'snow');
  add(new T.BoxGeometry(w+.42,.035,.41).translate(0,-.16,.10).applyMatrix4(matrix),'gold','metal');showRegion=previousRegion;
 }
 function balcony(x,y,z,w,yaw=0){
  const matrix=new T.Matrix4().makeTranslation(x,y,z).multiply(new T.Matrix4().makeRotationY(yaw));
  add(new T.BoxGeometry(w+.42,.14,.63).translate(0,-.14,.19).applyMatrix4(matrix),'snow');
  add(rod([-w*.56,.42,.47],[w*.56,.42,.47],.033).applyMatrix4(matrix),'gold','metal');
  for(let i=0;i<6;i++){const px=-w*.52+w*1.04*i/5;add(rod([px,-.07,.47],[px,.4,.47],.021).applyMatrix4(matrix),'gold','metal');}
  for(const side of [-1,1]){
   add(rod([side*w*.56,.42,.47],[side*w*.56,.42,-.03],.028).applyMatrix4(matrix),'gold','metal');
   add(new T.BoxGeometry(.16,.45,.32).translate(side*w*.34,-.39,.01).applyMatrix4(matrix),'stone');
  }
 }
 function dormer(x,y,z,w,h,yaw=0){
  const matrix=new T.Matrix4().makeTranslation(x,y,z).multiply(new T.Matrix4().makeRotationY(yaw)),gable=new T.Shape();
  gable.moveTo(-w*.62,0);gable.lineTo(-w*.62,h*.62);gable.lineTo(0,h*1.16);gable.lineTo(w*.62,h*.62);gable.lineTo(w*.62,0);gable.closePath();
  add(new T.ExtrudeGeometry(gable,{depth:.45,bevelEnabled:false}).applyMatrix4(matrix),'stone');
  for(const side of [-1,1])add(rod([side*w*.7,h*.62,.49],[0,h*1.23,.49],.075).applyMatrix4(matrix),'snow');
  for(const side of [-1,1])add(rod([side*w*.67,h*.59,.54],[0,h*1.2,.54],.025).applyMatrix4(matrix),'gold','metal');
  const pos=V(0,h*.10,.48).applyMatrix4(matrix);window(pos.x,pos.y,pos.z,w*.62,h*.73,yaw);
  add(new T.OctahedronGeometry(.11).scale(.65,1.6,.65).translate(0,h*1.3,.48).applyMatrix4(matrix),'ice','light');
 }
 function parapet(x,z,width,y){
  box(width,.2,.7,'snow',x,y,z);for(let i=0;i<width/.55;i++)box(.2,.42,.34,'stone',x-width/2+.28+i*.55,y-.42,z+(z<-9?-.05:.05));box(width,.055,.77,'gold',x,y-.18,z,'metal');
  for(let i=0;i<=Math.floor(width/.9);i++){const px=x-width/2+i*width/Math.floor(width/.9);box(.36,.68,.55,'stone',px,y+.4,z);box(.47,.1,.68,'snow',px,y+.78,z);add(new T.SphereGeometry(.075,8,6),'gold','metal',[px,y+.9,z]);}
 }
 function roofRidge(x,z,r,y,h){
  const previousRegion=showRegion;showRegion=3;
  const profile=Array.from({length:19},(_,i)=>{const u=i/18;return new T.Vector2(.035+r*1.35*(1-u)**1.22,h*u);});
  add(new T.LatheGeometry(profile,28),'roof','roof',[x,y,z]);
  add(ring(r*1.36,.07),'gold','metal',[x,y,z]);
  for(let k=1;k<5;k++){const u=k/5;add(ring(.035+r*1.35*(1-u)**1.22,.032),'roofRidge','roof',[x,y+h*u,z]);}
  for(let j=0;j<8;j++){const a=j*Math.PI/4;const p=profile.map(v=>[x+Math.cos(a)*(v.x+.025),y+v.y,z+Math.sin(a)*(v.x+.025)]);add(pathTube(p,.025,18),'gold','metal');}
  // Fine snow cornices and hanging crystals read as a lit roof edge, not a large glow shell.
  for(let j=0;j<24;j++){const a=j*Math.PI/12,rx=Math.sin(a)*r*1.38,rz=Math.cos(a)*r*1.38;
   add(new T.SphereGeometry(.035,6,4),'warm','light',[x+rx,y-.13,z+rz]);
   if(j%3===0)add(new T.ConeGeometry(.045,.22+(j%2)*.1,5),'ice','light',[x+rx,y-.28,z+rz],[Math.PI,0,0]);
  }
  if(r>1.4)for(let j=0;j<4;j++){const a=j*Math.PI/2;dormer(x+Math.sin(a)*r*.98,y+h*.11,z+Math.cos(a)*r*.98,r*.5,Math.min(1.9,h*.23),a);}
  showRegion=previousRegion;
 }
 function tower(t){
  const previousRegion=showRegion;showRegion=t.central?0:t.x<0?1:2;
  const {x,z,r,base,roof:rh}=t,h=t.height-(t.lantern||0);
  washMode=1;add(new T.CylinderGeometry(r,r*1.055,h,24),'stone','stone',[x,base+h/2,z]);washMode=0;
  if(t.lantern)lantern(x,base+h,z,r,t.lantern);
  // Ground towers stand on a battered plinth, hanging turrets on a tapered corbel.
  if(base)add(new T.CylinderGeometry(r*1.08,r*.25,r*1.5,24),'stone','stone',[x,base-r*.7,z]);else add(new T.CylinderGeometry(r*1.06,r*1.14,1.5,24),'snow','stone',[x,.75,z]);
  for(const y of [base+.3,base+h*.38,base+h*.72,base+h-.2]){add(new T.CylinderGeometry(r*1.085,r*1.085,.24,24),'snow','stone',[x,y,z]);add(ring(r*1.09,.033),'gold','metal',[x,y-.14,z]);}
  const start=base+(h>10?2.2:1.25),step=h>10?4.2:2.6;
  for(let y=start;y<base+h-1.8;y+=step)for(let j=0;j<4;j++){const a=j*Math.PI/2;window(x+Math.sin(a)*(r+.045),y,z+Math.cos(a)*(r+.045),r*.52,Math.min(2.4,r*1.6),a);}
  for(let j=0;j<16;j++){const a=j*Math.PI/8,px=x+Math.sin(a)*r*1.04,pz=z+Math.cos(a)*r*1.04;
   add(new T.BoxGeometry(.12,.38,.18),'stone','stone',[px,base+h-.47,pz],[0,a,0]);
   add(new T.SphereGeometry(.035,6,4),'warm','light',[x+Math.sin(a)*r*1.1,base+h-.13,z+Math.cos(a)*r*1.1]);
  }
  if(r>1.5&&h>10)for(let j=0;j<4;j++){const a=j*Math.PI/2;balcony(x+Math.sin(a)*(r+.07),start+step,z+Math.cos(a)*(r+.07),r*.6,a);}
  const eaves=base+t.height;roofRidge(x,z,r,eaves,rh);
  add(rod([x,eaves+rh-.05,z],[x,eaves+rh+.85,z],.04),'gold','metal');showRegion=previousRegion;
 }
 // An open arcade lit from within: the crown glows without a glowing material on its walls.
 function lantern(x,y,z,r,h){
  add(new T.CylinderGeometry(r*1.3,r*1.02,.55,24),'snow','stone',[x,y+.1,z]);
  for(let j=0;j<16;j++){const a=j*Math.PI/8,px=x+Math.sin(a)*r*1.24,pz=z+Math.cos(a)*r*1.24;add(rod([px,y+.35,pz],[px,y+1,pz],.028),'gold','metal');}
  add(ring(r*1.24,.045),'gold','metal',[x,y+1,z]);
  add(new T.CylinderGeometry(r*.42,r*.42,h-.7,12),'warm','light',[x,y+h/2,z]);
  for(let j=0;j<8;j++){const a=j*Math.PI/4+Math.PI/8,at=(k,yy)=>[x+Math.sin(k)*r*.95,yy,z+Math.cos(k)*r*.95];
   add(new T.CylinderGeometry(r*.1,r*.125,h-.5,8),'stone','stone',at(a,y+h/2));
   add(pathTube([at(a,y+h-1.15),at(a+Math.PI/8,y+h-.42),at(a+Math.PI/4,y+h-1.15)],r*.055,10),'snow');}
  add(new T.CylinderGeometry(r*1.1,r,.6,24),'snow','stone',[x,y+h-.28,z]);
 }
 // One tall traceried window gives the facade a centre.
 function greatWindow(x,y,z,w,h){
  window(x,y,z,w,h);const front=z+.1;for(const u of [-.25,0,.25])add(rod([x+w*u,y+.1,front],[x+w*u,y+h*.62,front],.05),'snow');
  for(const u of [-.375,-.125,.125,.375])add(pathTube([[x+w*(u-.125),y+h*.55,front],[x+w*u,y+h*.66,front],[x+w*(u+.125),y+h*.55,front]],.045,10),'snow');
  for(const [cx,cy,r]of [[-.2,.72,.14],[.2,.72,.14],[0,.85,.15]])add(new T.TorusGeometry(w*r,.045,5,24),'snow','stone',[x+w*cx,y+h*cy,front]);
  for(let j=0;j<6;j++){const a=j*Math.PI/3;add(rod([x,y+h*.85,front],[x+Math.cos(a)*w*.14,y+h*.85+Math.sin(a)*w*.14,front],.025),'gold','metal');}
 }
 // The elevated keep bridges a full 8.5m-wide arcade. Nothing solid closes its floor.
 const portal=new T.Shape();portal.moveTo(-4.5,7.3);portal.bezierCurveTo(-4.5,9.5,-2.4,11.5,0,11.5);portal.bezierCurveTo(2.4,11.5,4.5,9.5,4.5,7.3);portal.lineTo(4.5,14);portal.lineTo(-4.5,14);portal.closePath();
 showRegion=7;add(new T.ExtrudeGeometry(portal,{depth:9,curveSegments:16,bevelEnabled:false}),'stone','stone',[0,0,-9]);showRegion=4;
 for(const side of [-1,1]){
  washMode=2;box(7.1,12.5,10.8,'stone',side*8.05,6.25,-4.2);washMode=0;
  for(const y of [.35,5.6,9.1,12.45]){box(7.35,.22,11,'snow',side*8.05,y,-4.2);box(7.4,.055,11.05,'gold',side*8.05,y-.16,-4.2,'metal');}
  // Facade pilasters and layered buttress feet make the large wings read as architecture.
  showRegion=6;for(const x of [side*4.68,side*8.05,side*11.42]){
   box(.42,12.2,.5,'shadow',x,6.1,1.4);box(.7,.75,.78,'stone',x,.45,1.5);box(.62,.2,.68,'snow',x,12.2,1.5);for(const y of [1.5,3.8,6.1,8.4,10.7])box(.48,.19,.56,'snow',x,y,1.42);
  }
  showRegion=4;for(const x of [side*6.2,side*9.8]){window(x,2.1,1.24,1.15,3.7);window(x,7.1,1.24,.92,2.55);balcony(x,7.1,1.42,1.35);
   // Sapphire heraldic crests replace the repeated top storey of identical windows.
   const crest=new T.Shape();crest.moveTo(-.45,0);crest.lineTo(-.45,-.8);crest.quadraticCurveTo(-.32,-1.18,0,-1.4);crest.quadraticCurveTo(.32,-1.18,.45,-.8);crest.lineTo(.45,0);crest.closePath();
   add(new T.ExtrudeGeometry(crest,{depth:.09,bevelEnabled:true,bevelSize:.04,bevelThickness:.03,bevelSegments:2}),'roof','roof',[x,11.9,1.53]);
   add(pathTube([[-.45,0,0],[-.45,-.8,0],[0,-1.4,0],[.45,-.8,0],[.45,0,0],[-.45,0,0]],.027,24).translate(x,11.9,1.66),'gold','metal');
   for(let k=0;k<6;k++){const a=k*Math.PI/3;add(rod([x,11.25,1.69],[x+Math.cos(a)*.27,11.25+Math.sin(a)*.27,1.69],.021),'ice','light');}
  }

  for(const z of [-2.1,-5.5,-8.3])for(const y of [2,6.5,9.6])window(side*11.62,y,z,.8,2.1,side*Math.PI/2);
  parapet(side*8.05,1.35,7.1,12.8);parapet(side*8.05,-9.75,7.1,12.8);
  const gable=new T.Shape();gable.moveTo(-3.5,0);gable.lineTo(0,wingRoof);gable.lineTo(3.5,0);gable.closePath();
  add(new T.ExtrudeGeometry(gable,{depth:7.8,bevelEnabled:false}),'roof','roof',[side*8.05,12.9,-8.2]);
  add(pathTube([[side*8.05-3.5,13.02,-.36],[side*8.05,13.02+wingRoof,-.36],[side*8.05+3.5,13.02,-.36]],.075,16),'snow');
  for(const z of [-2.0,-5.8])dormer(side*(8.05+2.55),13.55,z,1.1,1.75,side*Math.PI/2);
  window(side*8.05,13.45,-.34,1.12,2.16);balcony(side*8.05,13.43,-.20,1.24);
  add(pathTube([[side*8.05-3.2,13.12,-.25],[side*8.05,12.85+wingRoof,-.25],[side*8.05+3.2,13.12,-.25]],.024,20),'gold','metal');
  for(let i=0;i<16;i++){const u=i/15,px=side*8.05-3.5+7*u,py=13.05+wingRoof*(1-Math.abs(u*2-1));add(new T.SphereGeometry(.044,6,4),'warm','light',[px,py,-.29]);}

 }
 showRegion=0;washMode=3;box(8.8,9.2,7.3,'stone',0,18.65,-4.7);washMode=0;box(9.2,.3,7.7,'snow',0,14,-4.7);box(9.2,.25,7.7,'gold',0,23.3,-4.7,'metal');
 greatWindow(0,15,-.99,3.5,7.6);for(const x of [-3.1,3.1])window(x,15.4,-.99,.95,5.2);
 for(const side of [-1,1])for(const z of [-3.1,-5.6,-7.9])window(side*4.43,16,z,.9,3.9,side*Math.PI/2);
 parapet(0,-.82,8.8,23.65);
 balcony(0,15,-.8,4.1);
 for(const x of [-4.23,4.23]){box(.27,8.7,.3,'shadow',x,18.7,-.9);for(const y of [14.5,17.5,20.5,22.8])box(.36,.16,.39,'snow',x,y,-.9);}

 showRegion=4;for(const t of castleTowers)tower(t);
 // Separate front/back archivolts keep the northbound portal legible from both directions.
 showRegion=7;for(const z of [.10,-9.15])for(const offset of [0,.24]){
  const points=[[-4.55-offset,.15,z],[-4.55-offset,7.2,z],[-3.55-offset,9.95,z],[0,11.6+offset,z],[3.55+offset,9.95,z],[4.55+offset,7.2,z],[4.55+offset,.15,z]];
  add(pathTube(points,offset?.045:.095,54),offset?'ice':'gold',offset?'light':'metal');
 }
 // An open rose-window crest and fan tracery sit above the arch, never across its clearance.
 showRegion=8;add(new T.TorusGeometry(.94,.055,6,48),'gold','metal',[0,13,.24]);
 for(let j=0;j<12;j++){const a=j*Math.PI/6;add(new T.TorusGeometry(.21,.018,4,18),'silver','metal',[Math.cos(a)*.65,13+Math.sin(a)*.65,.25]);add(new T.SphereGeometry(.05,6,4),'warm','light',[Math.cos(a)*.94,13+Math.sin(a)*.94,.27]);}
 // A six-fold ice crest, with no copied insignia.
 for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a),y=Math.sin(a);add(rod([0,13.0,.22],[x*.8,13+y*.8,.22],.045),'ice','light');for(const s of [-1,1])add(rod([x*.5,13+y*.5,.22],[x*.63-s*y*.2,13+y*.63+s*x*.2,.22],.03),'gold','metal');}

 showRegion=9;
 // A luminous stained-glass rose and a pointed crown break up the broad central keep.
 for(let j=0;j<12;j++){const a=j*Math.PI/6;add(new T.CircleGeometry(.89,8,a+.035,Math.PI/6-.07),j%3===0?'#eed6a4':j%2?'#8ec7dd':'#b6d8e5','light',[0,13,.205]);}
 for(const side of [-1,1]){
  const crown=[[side*4.25,23.75,-.48],[side*2.2,25.1,-.48],[0,27.4,-.48]];
  add(pathTube(crown,.105,24),'snow');add(pathTube(crown.map(([x,y,z])=>[x,y+.08,z+.12]),.032,24),'gold','metal');
  add(pathTube(crown.map(([x,y,z])=>[x,y+.12,z+.13]),.014,24),'ice','light');
  // Flying buttresses carry the corner pinnacles' thrust to the central shaft, above all walking space.
  for(const z of [-1.5,-7.9])for(const [lift,r,color,finish]of [[0,.17,'snow','stone'],[.25,.035,'gold','metal']])add(pathTube([[side*4,25.6+lift,z],[side*3.3,29.2+lift,z*.7-1.5],[side*1.9,32.6+lift,-5+Math.sign(z+5)*.9]],r,20),color,finish);
  for(let k=0;k<5;k++){const x=side*(.65+k*.62),y=27.4-Math.abs(x)*.87;
   add(pathTube([[x,y,-.3],[x+side*.18,y+.35,-.3],[x+side*.11,y+.54,-.3]],.035,12),'gold','metal');
   add(new T.OctahedronGeometry(.09).scale(.6,1.6,.6),'ice','light',[x+side*.11,y+.58,-.3]);
  }
 }
 add(new T.OctahedronGeometry(.22).scale(.6,1.8,.6),'ice','light',[0,27.72,-.38]);

 // Draped crystal lights follow the architecture; the open arcade remains clear.
 for(const side of [-1,1])for(const y of [5.7,9.25,12.7]){
  const points=Array.from({length:25},(_,i)=>{const u=i/24;return[side*(4.8+6.7*u),y-Math.sin(u*Math.PI)*.58,1.84];});
  add(pathTube(points,.018,24),'gold','metal');
  for(let i=0;i<points.length;i+=2){const p=points[i];add(new T.SphereGeometry(.052,7,5),i%4?'warm':'ice','light',p);}
  for(const u of [.25,.5,.75]){const x=side*(4.8+6.7*u),h=y-Math.sin(u*Math.PI)*.58;add(rod([x,h,1.84],[x,h-.32,1.84],.012),'silver','metal');add(new T.OctahedronGeometry(.11).scale(.5,1.7,.5),'ice','light',[x,h-.47,1.84]);}
 }
 for(const t of castleTowers){
  const base=t.base+t.height;
  for(let j=0;j<8;j++){const a=j*Math.PI/4,r=t.r*1.12;add(new T.OctahedronGeometry(.10).scale(.6,1.8,.6),'warm','light',[t.x+Math.sin(a)*r,base-.42,t.z+Math.cos(a)*r]);}
 }
 // Open scrollwork and fine leaf motifs make the central balcony read as gilded metal.
 for(const x of [-3.8,-2.4,-1.1,1.1,2.4,3.8]){
  for(const side of [-1,1])add(pathTube([[x,23.8,-.36],[x+side*.42,24.18,-.36],[x+side*.39,24.62,-.36],[x+side*.12,24.7,-.36],[x+side*.09,24.43,-.36]],.027,14),'gold','metal');
  add(new T.OctahedronGeometry(.105).scale(.7,1.6,.7),'ice','light',[x,24.78,-.36]);
 }

 for(const [kind,parts]of batches){
  const geometry=mergePaintedGeometry(parts.map(p=>({geometry:p.g,color:p.color})));const regions=new Float32Array(geometry.attributes.position.count);let offset=0;for(const part of parts){const count=part.g.attributes.position.count;regions.fill(part.region,offset,offset+count);offset+=count;part.g.dispose();}geometry.setAttribute('showRegion',new T.BufferAttribute(regions,1));if(parts[0].wall){const wall=new Float32Array(regions.length*4);let at=0;
   // wash = metres above the foot of the part, and which lamps light it (0 none, 1 tower, 2 wing, 3 keep).
   const wash=new Float32Array(regions.length*2);for(const part of parts){wall.set(part.wall,at);let top=0;for(let i=3;i<part.wall.length;i+=4)top=Math.max(top,part.wall[i]);for(let i=0;i<part.wall.length;i+=4)wash.set([top-part.wall[i+3],part.wash],(at+i)/2);at+=part.wall.length;}geometry.setAttribute('wash',new T.BufferAttribute(wash,2));geometry.setAttribute('wall',new T.BufferAttribute(wall,4));}const object=new T.Mesh(geometry,materials[kind]);object.name='winter-palace-'+kind;object.castShadow=kind!=='light';object.receiveShadow=kind!=='light';root.add(object);
 }
 root.add(windowSpill(lit));
 const atmosphere=createCastleAtmosphere(root,castleTowers);
 function update(t,still=false,{quality,player}={}){if(!still&&Number.isFinite(t))time.value=t;atmosphere.update(t,still,{quality,player});}
 return{root,dimensions:castleLayout,atmosphere,update,setQuality:atmosphere.setQuality,dispose(){atmosphere.dispose();root.traverse(o=>{if(o.isMesh)o.geometry.dispose();});Object.values(materials).forEach(m=>m.dispose());root.removeFromParent();}};
}
