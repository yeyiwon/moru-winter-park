// Builds the guide map's own scene: folded snow terrain, painted runs and paths, and the park's landmarks re-cast as a
// miniature. Nothing here is a view of the live world; it only borrows its outlines, heights and building shapes.
import * as T from '/vendor/three.module.js';
import {buildWorld} from '/themepark-world.js';
import {landforms,landPoint} from '/world-layout.js';
import {regionBridges} from '/region-layout.js';
import {pathRoutes} from '/path-routes.js';
import {alpineHeight,alpineShift,resortRides,skiRuns,skiRunCenter,skiRunHalfWidth} from '/resort-layout.js';
import {mountainBounds,mountainHalfWidth} from '/mountain-layout.js';
import {mapSpace} from '/map-space.js';
const at=(x,y,z)=>new T.Vector3(...mapSpace(x,y,z));
export const PAPER={x:-300,z:-240,w:600,h:400};
const LAKE=4;
const Z0=mountainBounds.maxZ+alpineShift,Z1=mountainBounds.minZ+alpineShift;
// Rows bunch up near the villages, where the fold keeps the most detail.
const row=t=>Z0-(Math.expm1(t*Math.log1p((Z0-Z1)/95))*95);
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;};
const ridged=(x,z)=>{let s=0,a=.5,f=1;for(let i=0;i<5;i++){s+=a*(1-Math.abs(2*noise(x*f,z*f)-1));a*=.5;f*=2.03;}return s;};
const runGap=(x,z)=>Math.min(...skiRuns.map(r=>z<r.startZ-20||z>r.finish+20?999:Math.abs(x-skiRunCenter(z,r.id))-skiRunHalfWidth(z,r.id)));
// Miniature relief: crags stand between the runs and along the rim, never on a slope people ski.
function crag(x,z,edge){const free=Math.min(1,Math.max(0,(runGap(x,z)-14)/60)),depth=Math.min(1,Math.max(0,(-z-150)/500));return (ridged(x*.0065+4,z*.0042)-.42)*free*depth*17*Math.min(1,edge*5);}
export const outlines=landforms.map(form=>{
 if(form.id==='alpine'){const side=s=>Array.from({length:161},(_,i)=>{const z=row(i/160),x=s*mountainHalfWidth(z-alpineShift);return at(x,alpineHeight(x,z),z);});return{id:form.id,points:[...side(1),...side(-1).reverse()]};}
 return{id:form.id,points:Array.from({length:180},(_,i)=>{const p=landPoint(form,i/180*Math.PI*2);return at(p.x,0,p.z);})};
});
export function paper(style,size=4096){
 const c=document.createElement('canvas');c.width=size;c.height=Math.round(size*PAPER.h/PAPER.w);const g=c.getContext('2d'),k=size/PAPER.w,X=p=>(p.x-PAPER.x)*k,Y=p=>(p.z-PAPER.z)*k;
 const trace=(points,close)=>{g.beginPath();points.forEach((p,i)=>i?g.lineTo(X(p),Y(p)):g.moveTo(X(p),Y(p)));if(close)g.closePath();};
 g.fillStyle=style.water;g.fillRect(0,0,c.width,c.height);g.lineJoin=g.lineCap='round';
 g.filter='blur('+3*k+'px)';for(const [width,color]of style.shallows){g.strokeStyle=color;g.lineWidth=width*2*k;for(const o of outlines){trace(o.points,true);g.stroke();}}g.filter='none';
 // Sounding lines ring every shore the way an engraved chart draws depth, thinning as the water deepens.
 if(style.sounding){const s=document.createElement('canvas');s.width=c.width;s.height=c.height;const l=s.getContext('2d');l.lineJoin=l.lineCap='round';[21,15.6,11,7.2,4.2].forEach((d,i)=>{for(const [mode,width]of [['source-over',d*2],['destination-out',d*2-.34-i*.05]]){l.globalCompositeOperation=mode;l.strokeStyle=style.sounding;l.lineWidth=width*k;l.globalAlpha=mode==='source-over'?.4+i*.14:1;for(const o of outlines){l.beginPath();o.points.forEach((p,n)=>n?l.lineTo(X(p),Y(p)):l.moveTo(X(p),Y(p)));l.closePath();l.stroke();if(mode!=='source-over')l.fill();}}});g.drawImage(s,0,0);}
 g.fillStyle=style.snow;for(const o of outlines){trace(o.points,true);g.fill();g.strokeStyle=style.snow;g.lineWidth=2*k;g.stroke();}
 for(const r of skiRuns){const left=[],right=[];for(let i=0;i<=120;i++){const z=r.startZ+(r.finish-r.startZ)*i/120,x=skiRunCenter(z,r.id),w=skiRunHalfWidth(z,r.id)*.8;left.push(at(x-w,0,z));right.push(at(x+w,0,z));}trace([...left,...right.reverse()],true);g.fillStyle=style.run;g.fill();
  g.strokeStyle=style.groomed;g.lineWidth=.22*k;for(let n=-3;n<=3;n++){const line=[];for(let i=0;i<=120;i++){const z=r.startZ+(r.finish-r.startZ)*i/120;line.push(at(skiRunCenter(z,r.id)+skiRunHalfWidth(z,r.id)*.8*n/3.6,0,z));}trace(line);g.stroke();}}
 for(const [extra,color]of [[1.1,style.pathEdge],[0,style.path]])for(const r of pathRoutes){if(r.width<4&&extra)continue;trace(r.points.map(p=>at(p[0],0,p[1])));g.strokeStyle=color;g.lineWidth=(Math.max(1.6,r.width*.62)+extra)*k;g.stroke();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t;
}
function indexed(rows,cols,position){const v=new Float32Array(rows*cols*3),index=[];for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const p=position(i,j);v.set([p.x,p.y,p.z],(i*cols+j)*3);if(i&&j){const a=(i-1)*cols+j-1,b=a+1,c=i*cols+j-1,d=c+1;index.push(a,c,b,b,c,d);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));g.setIndex(index);const uv=new Float32Array(rows*cols*2);for(let i=0;i<rows*cols;i++)uv.set([(v[i*3]-PAPER.x)/PAPER.w,1-(v[i*3+2]-PAPER.z)/PAPER.h],i*2);g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeVertexNormals();return g;}
export const DECK=3.4;
function lakeSheet(){const g=new T.PlaneGeometry(PAPER.w*LAKE,PAPER.h*LAKE).rotateX(-Math.PI/2).translate(PAPER.x+PAPER.w/2,0,PAPER.z+PAPER.h/2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-.5)*LAKE+.5,(uv.getY(i)-.5)*LAKE+.5);return g;}
function terrain(style,map){
 const group=new T.Group(),hill=new T.MeshStandardMaterial({map,roughness:.92,side:T.DoubleSide}),snow=new T.MeshStandardMaterial({map,roughness:.92,side:T.DoubleSide}),rock=new T.MeshStandardMaterial({color:style.rock,roughness:.95,side:T.DoubleSide,vertexColors:true});
 // Height is engraved into the glaze: hairline contours, every fifth one deeper, none on the flat village apron.
 if(style.contour)hill.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMap;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMap=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMap;').replace('#include <map_fragment>',`#include <map_fragment>
{float level=(vMap.y-${(DECK+1.2).toFixed(2)})/3.1,w=fwidth(level),near=abs(fract(level-.5)-.5),line=1.-smoothstep(w*.55,w*1.5,near),deep=step(abs(mod(floor(level+.5),5.)),.5);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${new T.Color(style.contour).toArray().map(n=>n.toFixed(4)).join(',')}),line*(1.-smoothstep(.22,.55,w))*smoothstep(.3,1.,level)*mix(.34,.74,deep));}`);};
 const add=(g,m,name)=>{const mesh=new T.Mesh(g,m);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;};
 const skirt=(points,name)=>{const n=points.length,steps=[0,.16,.17,.42,.44,.72,.74,1],g=indexed(steps.length,n+1,(i,j)=>{const p=points[j%n],q=points[(j+1)%n],o=points[(j+n-1)%n],t=steps[i],nx=q.z-o.z,nz=o.x-q.x,l=Math.hypot(nx,nz)||1,ledge=[0,0,-.55,-.4,-1.1,-1,-1.7,-1.5][i]+(noise(j*.45,i*3)-.5)*(i>1?1.5:.2);return new T.Vector3(p.x+nx/l*ledge,p.y+(-.4-p.y)*t,p.z+nz/l*ledge);});const c=new Float32Array(g.attributes.position.count*3);for(let i=0;i<steps.length;i++)for(let j=0;j<=n;j++){const v=i<2?1.35:.72+.3*noise(j*.8,i*2.1);c.fill(v,(i*(n+1)+j)*3,(i*(n+1)+j)*3+3);}g.setAttribute('color',new T.BufferAttribute(c,3));add(g,rock,name);};
 for(const form of landforms){
  if(form.id==='alpine'){
   add(indexed(420,361,(i,j)=>{const z=row(i/419),u=j/180-1,half=mountainHalfWidth(z-alpineShift),x=u*half,p=at(x,alpineHeight(x,z),z);p.y+=DECK+crag(x,z,1-Math.abs(u))-Math.max(0,Math.abs(u)-.985)*30;return p;}),hill,'map-mountain');
   skirt(outlines.find(o=>o.id==='alpine').points.map(p=>p.clone().setY(p.y+DECK-.45)),'map-mountain-cliff');continue;
  }
  add(indexed(26,181,(i,j)=>{const p=landPoint(form,j/180*Math.PI*2),r=Math.min(1,i/25*1.001),bank=Math.max(0,r-.9)/.1;return new T.Vector3(form.x+(p.x-form.x)*r,DECK-bank*bank*.5,form.z+(p.z-form.z)*r);}),snow,'map-island');
  skirt(outlines.find(o=>o.id===form.id).points.map(p=>p.clone().setY(DECK-.5)),'map-cliff');
 }
 // The lake is a flat sheet, so every open part of it renders to one exact colour the page can continue.
 const lake=new T.Mesh(lakeSheet(),new T.MeshStandardMaterial({map,roughness:1}));lake.name='map-lake';lake.receiveShadow=true;group.add(lake);
 for(const b of regionBridges){const a=at(b.start.x,0,b.start.z),c=at(b.end.x,0,b.end.z),length=a.distanceTo(c)+3,mesh=new T.Mesh(new T.BoxGeometry(5.4,.7,length),new T.MeshStandardMaterial({color:style.path,roughness:.9}));mesh.position.copy(a).add(c).multiplyScalar(.5).setY(DECK-.1);mesh.rotation.y=Math.atan2(c.x-a.x,c.z-a.z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);for(const s of [-1,1]){const rail=new T.Mesh(new T.BoxGeometry(.35,1,length),new T.MeshStandardMaterial({color:style.metal,roughness:.5}));rail.position.set(s*2.6,.8,0);rail.castShadow=true;mesh.add(rail);}}
 return group;
}
const LANDMARKS=[
 {names:['winter-palace'],at:[0,-16],scale:1.14},{names:['winter-grand-ferris-wheel'],at:[-41,-2],scale:1.18},{names:['winter-grand-carousel'],at:[16,3.8],scale:1.12},
 {names:['starlight-museum-landmark'],at:[-77,57],scale:1.12,skip:/park-stones/},{names:['winter-tree','community-tree-decorations'],at:[0,80],scale:1.12},
 {names:['spa-resort'],at:[94,26],scale:1.2,skip:/path|spruce|waterfall/},{names:['winter-retreat'],at:[-17,65],scale:1.5},{names:['alpine-base-lodge'],at:[-97,-83],scale:1.5},
 {names:['park-popcorn-stall','park-candy-stall','park-balloon-cart'],at:[-14,17],scale:1.2}
];
function castLandmark(world,entry,style){
 const group=new T.Group(),m=new T.Matrix4(),one=new T.Matrix4(),k=entry.scale,[cx,cz]=entry.at,base=mapSpace(cx,0,cz),place=new T.Matrix4().makeTranslation(base[0],DECK,base[2]).multiply(new T.Matrix4().makeScale(k,k,k)).multiply(new T.Matrix4().makeTranslation(-cx,0,-cz));
 world.traverse(root=>{if(!entry.names.includes(root.name))return;root.traverse(o=>{
  if(!o.isMesh||o.isPoints||o.isSprite||!o.visible||entry.skip?.test(o.name)||/spill|flame|steam|glow|halo|water|ribbon/i.test(o.name)||o.material?.isShaderMaterial)return;
  const materials=[].concat(o.material),source=materials[0];if(source.transparent&&source.opacity<.5)return;
  const material=style.cast(source,o);if(!material)return;const count=o.isInstancedMesh?o.count:1,g=o.geometry,mesh=new T.InstancedMesh(g,material,count);
  for(let i=0;i<count;i++){m.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(i,one);m.multiply(one);}mesh.setMatrixAt(i,m.premultiply(place));}
  mesh.name=o.name;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 });});return group;
}
function forest(world,style){
 const group=new T.Group(),places=[],m=new T.Matrix4(),p=new T.Vector3(),grid=new Map();
 world.traverse(o=>{if(!o.isInstancedMesh||!/spruce|snowline-grove/.test(o.name))return;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);p.setFromMatrixPosition(m);if(p.z>-45&&/promenade/.test(o.name)===false&&!/ryokan/.test(o.name))continue;const q=at(p.x,p.z<-60?alpineHeight(p.x,p.z):0,p.z),gap=p.z<-60?2.3:3,key=[Math.round(q.x/gap),Math.round(q.z/gap)].join();if(grid.has(key)||p.z<-60&&runGap(p.x,p.z)<3)continue;grid.set(key,1);q.y+=DECK+(p.z<-60?crag(p.x,p.z,.3):0);places.push(q.clone());}});
 // Four drooping whorls, each with its own cap of snow; at map scale this reads as a spruce, not a cone.
 for(const [cap,color]of [[false,style.tree],[true,style.treeSnow]]){const parts=[];for(let i=0;i<4;i++){const r=1.05-.24*i,y=.55+i*.78,g=new T.ConeGeometry(cap?r*.86:r,cap?.78:1.05,9,2);const v=g.attributes.position;for(let n=0;n<v.count;n++){const a=Math.atan2(v.getZ(n),v.getX(n)),d=Math.hypot(v.getX(n),v.getZ(n));if(d>.2)v.setY(n,v.getY(n)-(.12+.1*Math.sin(a*4+i))*d);}g.translate(0,y+(cap?.26:0)+.35,0);parts.push(g.toNonIndexed());}
  const position=new Float32Array(parts.flatMap(g=>[...g.attributes.position.array])),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(position,3));g.computeVertexNormals();const mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial({color,roughness:.95}),places.length);places.forEach((q,i)=>{const s=(.95+.55*hash(q.x,q.z))*(q.z<-60?Math.max(.62,1+(q.z+60)/330):1);m.makeRotationY(hash(q.z,q.x)*6.28).scale(new T.Vector3(s,s*1.12,s)).setPosition(q);mesh.setMatrixAt(i,m);});mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.name='map-forest';group.add(mesh);}
 return group;
}
function cables(style){
 const group=new T.Group(),metal=new T.MeshStandardMaterial({color:style.cable,roughness:.4,metalness:style.metalness||0}),cabin=new T.MeshStandardMaterial({color:style.cabin,roughness:.4});
 for(const [id,ride]of Object.entries(resortRides)){if(id==='ski')continue;const points=ride.points.filter((_,i)=>i%8===0).concat([ride.points.at(-1)]).map(p=>{const q=at(...p);q.y+=DECK+2.6;return q;}),curve=new T.CatmullRomCurve3(points);
  const line=new T.Mesh(new T.TubeGeometry(curve,300,id==='gondola'?.2:.15,6),metal);line.castShadow=true;group.add(line);
  const length=curve.getLength(),n=Math.round(length/14);for(let i=0;i<=n;i++){const q=curve.getPointAt(i/n),mast=new T.Mesh(new T.CylinderGeometry(.16,.24,3,6),metal);mast.position.copy(q).setY(q.y-1.4);mast.castShadow=true;group.add(mast);}
  for(let i=0;i<n;i++){const q=curve.getPointAt((i+.5)/n),big=id==='gondola',box=new T.Mesh(big?new T.SphereGeometry(.95,16,12):new T.BoxGeometry(1.3,.5,.6),cabin);if(big)box.scale.set(1,1.1,.85);box.position.copy(q).setY(q.y-(big?1.2:.8));box.castShadow=true;group.add(box);}
  for(const q of [points[0],points.at(-1)]){const hut=new T.Mesh(new T.BoxGeometry(5,2.6,3.6),new T.MeshStandardMaterial({color:style.wall,roughness:.8})),roof=new T.Mesh(new T.CylinderGeometry(.01,3.5,1.8,4,1).rotateY(Math.PI/4).scale(1.15,1,.85),new T.MeshStandardMaterial({color:style.roof,roughness:.7}));hut.position.copy(q).setY(q.y-1.4);roof.position.set(0,2.1,0);hut.castShadow=roof.castShadow=hut.receiveShadow=true;hut.add(roof);group.add(hut);}
 }return group;
}
export function buildMiniature(style){
 const source=new T.Scene(),world=buildWorld(source);world.setQuality('high');world.update(18,true);source.updateMatrixWorld(true);
 const scene=new T.Scene(),map=paper(style);scene.background=new T.Color(style.water);
 scene.add(terrain(style,map),forest(source,style),cables(style),...LANDMARKS.map(l=>castLandmark(source,l,style)));for(const [x,y,z,power]of style.lamps||[]){const p=mapSpace(x,0,z),lamp=new T.PointLight('#ffb765',power,70,1.7);lamp.position.set(p[0],p[1]+DECK+y,p[2]);scene.add(lamp);}scene.updateMatrixWorld(true);return scene;
}
