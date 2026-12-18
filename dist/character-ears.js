import * as THREE from './vendor/three.module.js';
const cache=new Map();
 function paddedEar(outline,center,depth,bend){
  const contour=outline.getSpacedPoints(64),radii=[.16,.32,.46,.54,.62,.72,.81,.89,.95,.985,1],positions=[],uv=[],indices=[],geometry=new THREE.BufferGeometry(),faces=[];
  function vertex(x,y,z,u,v){const p=bend?bend(x,y,z):[x,y,z];positions.push(...p);uv.push(u,v);return positions.length/3-1;}
  for(const front of [true,false]){
   const start=vertex(center[0],center[1],depth*(front?.19:-.82),.5,.5),rings=[];
   for(const radius of radii){
    // Share the outer ring so front and back shade as one rounded edge.
    if(!front&&radius===1){rings.push(faces[0]);continue}
    const ring=[];for(let i=0;i<64;i++){const point=contour[i],x=center[0]+(point.x-center[0])*radius,y=center[1]+(point.y-center[1])*radius,bulge=Math.sqrt(1-radius*radius),z=depth*bulge*(front?.19+1.04*Math.exp(-(((radius-.76)/.255)**2)):-.82);ring.push(vertex(x,y,z,.5+(i/64-.5)*radius,radius));}rings.push(ring);}
   let begin=indices.length;for(let i=0;i<64;i++){const next=(i+1)%64;front?indices.push(start,rings[0][i],rings[0][next]):indices.push(start,rings[0][next],rings[0][i]);}geometry.addGroup(begin,indices.length-begin,front?1:0);
   for(let row=1;row<rings.length;row++){begin=indices.length;const inner=rings[row-1],outer=rings[row];for(let i=0;i<64;i++){const next=(i+1)%64;front?indices.push(inner[i],outer[i],outer[next],inner[i],outer[next],inner[next]):indices.push(inner[i],outer[next],outer[i],inner[i],inner[next],outer[next]);}geometry.addGroup(begin,indices.length-begin,front&&radii[row]<=.46?1:0);}
   faces.push(rings.at(-1));
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
 }
// Short tapered pile, baked once into the existing outer fabric draw group.
function edgePile({position:p,normal:n,uv},start,end){
 let seed=931;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const root=new THREE.Vector3(),normal=new THREE.Vector3(),across=new THREE.Vector3();
 const vertex=(x,y,z)=>{p.push(x,y,z);n.push(normal.x,normal.y,normal.z);uv.push(.5,.5)};
 for(let i=start*3;i<end*3;i+=9){
  const a=random(),b=random()*(1-a),c=1-a-b;
  const sample=(v,arr)=>v.set(...[0,1,2].map(k=>arr[i+k]*a+arr[i+3+k]*b+arr[i+6+k]*c));
  sample(root,p);sample(normal,n).normalize();
  const length=.011+.015*random();
  across.set(random()-.5,random()-.5,random()-.5).cross(normal).normalize().multiplyScalar(.004);
  root.addScaledVector(normal,-.001);
  for(const sign of [-1,1])vertex(root.x+sign*across.x,root.y+sign*across.y,root.z+sign*across.z);
  root.addScaledVector(normal,length);
  vertex(root.x+.008*(random()-.5),root.y+.008,root.z);
 }
}
 function earGeometry(kind,remote){
  const pieces=[],transform=new THREE.Object3D();
  function part(geometry,position,scale=[1,1,1],angle=0){transform.position.set(...position);transform.scale.set(...scale);transform.rotation.set(0,0,angle);transform.updateMatrix();geometry.applyMatrix4(transform.matrix);pieces.push(geometry);}
  for(const side of kind!=='bear-ears'?[-1]:[-1,1]){
   const outline=new THREE.Shape();
   if(kind==='bunny-ears'){
    outline.moveTo(0,-.025);outline.bezierCurveTo(.15,-.025,.20,.10,.19,.32);outline.bezierCurveTo(.185,.64,.125,.90,0,.90);outline.bezierCurveTo(-.125,.90,-.185,.64,-.19,.32);outline.bezierCurveTo(-.20,.10,-.15,-.025,0,-.025);
    const curl=(x,y,z)=>{const t=Math.max(0,(y-.62)/.325);return [x+side*y*y*.026,y-(.113*t*t),z+(.155*t*t)];};
    part(paddedEar(outline,[0,.38],.19,curl),[side*.31,.57,.01],[1.19,.78,1.12],-side*.23);
   }else if(kind==='cat-ears'){
    outline.moveTo(0,-.135);
    outline.bezierCurveTo(.32,-.135,.316,.16,.097,.488);
    outline.bezierCurveTo(.04,.573,-.04,.573,-.097,.488);
    outline.bezierCurveTo(-.316,.16,-.32,-.135,0,-.135);
    part(paddedEar(outline,[0,.211],.226,(x,y,z)=>[x,y,z-y*y*.22+side*x*.22]),[side*.44,.533,.01],[1.12,.91,1.12],-side*.30);
   }else{
    outline.absellipse(0,.215,.259,.256,0,Math.PI*2,false);
    part(paddedEar(outline,[0,.215],.224),[side*.465,.561,.008],[1,1,1],-side*.18);
   }
  }
  if(kind!=='bear-ears')for(const left of [...pieces]){
   const right=left.clone().scale(-1,1,1),index=right.index;
   // A mirrored transform reverses winding; restore front-facing triangles.
   for(let i=0;i<index.count;i+=3){const a=index.getX(i);index.setX(i,index.getX(i+2));index.setX(i+2,a);}right.computeVertexNormals();pieces.push(right);
  }
  const arrays={position:[],normal:[],uv:[]},merged=new THREE.BufferGeometry();let offset=0;
  // Consolidate each material into one draw group, including every padded attachment.
  for(const material of [0,1]){const begin=offset;for(const geometry of pieces){const g=geometry.index?geometry.toNonIndexed():geometry,groups=g.groups.length?g.groups:[{start:0,count:g.attributes.position.count,materialIndex:0}];for(const section of groups){if(section.materialIndex!==material)continue;for(const name in arrays){const attribute=g.attributes[name],size=attribute.itemSize;arrays[name].push(...attribute.array.slice(section.start*size,(section.start+section.count)*size));}offset+=section.count;}if(g!==geometry)g.dispose();}
   if(!remote&&material===0){edgePile(arrays,begin,offset);offset=arrays.position.length/3}
   merged.addGroup(begin,offset-begin,material);}
  pieces.forEach(geometry=>geometry.dispose());for(const [name,values]of Object.entries(arrays))merged.setAttribute(name,new THREE.Float32BufferAttribute(values,name==='uv'?2:3));merged.computeBoundingBox();merged.computeBoundingSphere();return merged;
 }

export function getEarGeometries(remote=false){
 return Object.fromEntries(['bunny-ears','cat-ears','bear-ears'].map(kind=>{
  const key=kind+remote;
  if(!cache.has(key)){
   const geometry=earGeometry(kind,remote);geometry.userData.shared=true;cache.set(key,geometry);
  }
  return [kind,cache.get(key)];
 }));
}
