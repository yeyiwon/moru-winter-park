import * as T from './vendor/three.module.js';
// Use the same renderer and a cropped camera. No second WebGL context on phones.
export function expose({r,scene,cam,team,shadows,selected=-1,size=3840}){
 const gl=r.getContext();
 const ceiling=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_TEXTURE_SIZE));
 const width=Math.min(size,ceiling),height=selected<0?Math.round(width*9/16):width;
 const previous=r.getSize(new T.Vector2()),vis=scene.children.map(o=>o.visible);
 const camera=cam.clone(),visible=team.filter(a=>a.group.visible);
 const counts=visible.map(a=>[a.group.getObjectByName('plush-fur').count,a.group.getObjectByName('winter-long-pile')?.count]);
 if(selected>=0&&!team[selected].group.visible)throw Error('먼저 친구를 불러 주세요.');
 try{
  if(selected>=0){
   const actor=team[selected].group,p=actor.position;
   scene.children.forEach(o=>{if(!o.isLight&&o!==actor&&o!==shadows[selected])o.visible=false});
   camera.left=-1.42;camera.right=1.42;camera.top=1.42;camera.bottom=-1.42;
   camera.position.set(p.x,1.7,p.z+16);camera.lookAt(p.x,.12,p.z);camera.updateProjectionMatrix();
  }
  for(const a of visible)if(a.group.visible){for(const name of ['plush-fur','winter-long-pile']){const m=a.group.getObjectByName(name);if(m)m.count=m.instanceMatrix.count}a.photoQuality?.(true)}
  r.setSize(width,height,false);r.render(scene,camera);
  if(gl.isContextLost())throw Error('그래픽 메모리가 부족해요. 화면을 다시 열어 주세요.');
  const result=document.createElement('canvas');result.width=width;result.height=height;
  result.getContext('2d').drawImage(r.domElement,0,0);
  return result;
 }finally{
  scene.children.forEach((o,i)=>o.visible=vis[i]);
  visible.forEach((a,i)=>{
   a.photoQuality?.(false);
   a.group.getObjectByName('plush-fur').count=counts[i][0];
   const pile=a.group.getObjectByName('winter-long-pile');if(pile)pile.count=counts[i][1]
  });
  r.setSize(previous.x,previous.y,false);r.render(scene,cam);
 }
}
