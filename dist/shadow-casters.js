import * as T from './vendor/three.module.js';
// 그림자 맵은 플레이어 주변을 통째로 다시 그린다. 그 안의 캐스터 가운데 "그림자가 화면에
// 닿을 수 없는" 것만 그 프레임의 그림자 패스에서 건너뛴다. 화면에 보이는 그림자는 그대로다.
// 판정은 보수적이다: 캐스터의 경계 구를 빛 방향으로 바닥까지 늘인 캡슐이, 넓힌 카메라 절두체
// 밖에 완전히 있을 때만 제외한다. 경계 구를 믿을 수 없는 물체(frustumCulled=false)는 건드리지 않는다.
export function createShadowCasterCulling(scene,light,{widen=36,floorDrop=40,rescan=2}={}){
 const skipped=new Set(),planes=[0,1,2,3,4].map(()=>new T.Plane()),view=new T.Frustum(),wide=new T.PerspectiveCamera(),matrix=new T.Matrix4();
 const sphere=new T.Sphere(),tip=new T.Vector3(),direction=new T.Vector3(),forward=new T.Vector3();
 let casters=[],scannedAt=-Infinity;const last={casters:0,skipped:0};
 function restore(){for(const o of skipped)o.castShadow=true;skipped.clear();}
 function scan(){
  restore();casters=[];
  scene.traverse(o=>{if(o.isMesh&&o.castShadow&&o.frustumCulled&&o.geometry)casters.push(o);});
 }
 return{
  get stats(){return last;},
  restore(){restore();scannedAt=-Infinity;},
  // reach: 이 거리 너머는 안개에 완전히 묻혀 그림자가 보이지 않는다.
  update(camera,seconds,reach=Infinity){
   if(seconds-scannedAt>=rescan||seconds<scannedAt){scan();scannedAt=seconds;}
   camera.updateMatrixWorld();
   // 그림자 갱신 사이(최대 1/8초)에 카메라가 돌아도 가장자리 그림자가 비지 않도록 시야를 넓혀 판정한다.
   wide.fov=Math.min(150,camera.fov+widen);wide.aspect=camera.aspect;wide.near=camera.near;wide.far=camera.far;wide.updateProjectionMatrix();
   view.setFromProjectionMatrix(matrix.multiplyMatrices(wide.projectionMatrix,camera.matrixWorldInverse));
   for(let i=0;i<4;i++)planes[i].copy(view.planes[i]);
   camera.getWorldDirection(forward);planes[4].normal.copy(forward).negate();planes[4].constant=forward.dot(camera.position)+Math.min(reach,camera.far);
   direction.subVectors(light.target.position,light.position).normalize();
   const floor=Math.min(light.target.position.y,camera.position.y)-floorDrop;let count=0;
   for(const o of casters){
    const instanced=o.isInstancedMesh;
    if(instanced){if(!o.boundingSphere)o.computeBoundingSphere();sphere.copy(o.boundingSphere);}
    else{if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();sphere.copy(o.geometry.boundingSphere);}
    sphere.applyMatrix4(o.matrixWorld);const r=sphere.radius;let outside=false;
    if(Number.isFinite(r)&&direction.y<-.05){
     // 빛이 내려가는 방향으로 수용면 최저 높이까지 늘인 끝점.
     const length=Math.max(0,(sphere.center.y+r-floor)/-direction.y);tip.copy(sphere.center).addScaledVector(direction,length);
     for(const plane of planes)if(plane.distanceToPoint(sphere.center)<-r&&plane.distanceToPoint(tip)<-r){outside=true;break;}
    }
    if(outside){if(!skipped.has(o)){skipped.add(o);o.castShadow=false;}count++;}
    else if(skipped.has(o)){skipped.delete(o);o.castShadow=true;}
   }
   last.casters=casters.length;last.skipped=count;
  }
 };
}

// The shadow map follows the player in whole texels, across the light's own axes. Moving by fractions makes
// every shadow edge crawl while walking. Light direction is (-40,70,40).
const lightZ=new T.Vector3(-40,70,40).normalize(),lightX=new T.Vector3(0,1,0).cross(lightZ).normalize(),lightY=lightZ.clone().cross(lightX);
export function steadyShadowTarget(target,texel,out){
 const x=Math.round(target.dot(lightX)/texel)*texel,y=Math.round(target.dot(lightY)/texel)*texel;
 return out.copy(lightX).multiplyScalar(x).addScaledVector(lightY,y).addScaledVector(lightZ,target.dot(lightZ));
}
