import * as T from './vendor/three.module.js';
// Two thousand objects stand still in this world, yet three.js recomposed and multiplied every matrix on every frame.
// Keep the pose each matrix was made from; compose again only when it, or the parent, has changed.
export function reuseStillMatrices(){
 const compose=T.Object3D.prototype.updateMatrix;if(compose.reusing)return;
 const update=function(){
  const p=this.position,q=this.quaternion,s=this.scale,k=this.composedFrom;
  if(k){if(k[0]===p.x&&k[1]===p.y&&k[2]===p.z&&k[3]===q._x&&k[4]===q._y&&k[5]===q._z&&k[6]===q._w&&k[7]===s.x&&k[8]===s.y&&k[9]===s.z&&k[10]===this.parent&&k[11]===this.matrix.elements[12]&&k[12]===this.matrix.elements[0])return;}
  compose.call(this);const e=this.matrix.elements;this.composedFrom=[p.x,p.y,p.z,q._x,q._y,q._z,q._w,s.x,s.y,s.z,this.parent,e[12],e[0]];
 };
 update.reusing=true;T.Object3D.prototype.updateMatrix=update;
}
// A bolt on a far lift tower costs the same draw call as a building. Skip what covers less than about two pixels,
// except lights: a two-pixel lamp is still seen at night. Orthographic (shadow) views are left alone.
export function skipInvisibleDetail(size=.0011){
 const intersects=T.Frustum.prototype.intersectsObject;if(intersects.skipping)return;
 const project=T.Frustum.prototype.setFromProjectionMatrix,center=new T.Vector3();
 T.Frustum.prototype.setFromProjectionMatrix=function(m,...rest){const e=m.elements;this.depthRow=e[3]||e[7]||e[11]?[e[3],e[7],e[11],e[15]]:null;return project.call(this,m,...rest);};
 const glows=m=>m.isMeshBasicMaterial||m.isShaderMaterial||m.emissiveIntensity>.3&&m.emissive?.getHex()>0;
 const test=function(object){
  const row=this.depthRow;
  if(row&&object.isMesh&&!object.isInstancedMesh&&!object.isSkinnedMesh){
   const g=object.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const b=g.boundingSphere,e=object.matrixWorld.elements;center.copy(b.center).applyMatrix4(object.matrixWorld);
   const depth=row[0]*center.x+row[1]*center.y+row[2]*center.z+row[3],scale=Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]);
   if(depth>0&&b.radius*b.radius*scale<size*size*depth*depth&&!(Array.isArray(object.material)?object.material.some(glows):glows(object.material)))return false;
  }
  return intersects.call(this,object);
 };
 test.skipping=true;T.Frustum.prototype.intersectsObject=test;
}
