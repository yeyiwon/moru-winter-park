import * as T from './vendor/three.module.js';
const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const shoulder=new T.Vector3(),hand=new T.Vector3(),bone=new T.Vector3(),up=new T.Vector3(0,1,0),rotation=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4();
export function embrace(t,team,shadows,layout,friend,cam,aspect){
 const sign=layout[friend][0]<0?-1:1;
 const close=ease(t,.12,2.35)*(1-ease(t,5.65,7.95));
 const squeeze=ease(t,2.02,2.57)*(1-ease(t,5.42,6.08));
 const reach=ease(t,1.44,2.22)*(1-ease(t,5.65,6.42));
 const center=layout[friend][0]*.5;
 const zoom=ease(t,0,2.58)*(1-ease(t,5.49,8.1));
 const span=10.2-5.02*zoom;
 cam.left=-span/2;cam.right=span/2;cam.top=span/(2*aspect);cam.bottom=-cam.top;
 cam.position.x=center*zoom;cam.lookAt(center*zoom,.155*zoom,0);cam.updateProjectionMatrix();
 for(let i=0;i<5;i++){
  const a=team[i];if(!a.group.visible)continue;
  const [x,z]=layout[i],partner=i===friend||i===0;
  const side=i===0?sign:-sign;
  const direction=x<center?-1:1;
  const goal=partner?center-side*.697:center+direction*(3.65+1.06*Math.abs(x-center));
  const step=partner?close:ease(t,0,2)*(1-ease(t,6,8.1));
  const px=T.MathUtils.lerp(x,goal,step),pz=T.MathUtils.lerp(z,partner?0:-1.8,step);
  const walk=step>.003&&step<.997;
  const phase=step*Math.hypot(goal-x,(partner?0:-1.8)-z)*8;
  const rotationY=T.MathUtils.lerp(-x*.083,partner?side*(1.06-.41*squeeze):-.48*direction,step);
  a.group.position.set(px,walk?.032*Math.abs(Math.sin(phase)):0,pz);
  a.group.rotation.y=rotationY;
  a.pose({time:t+i*.63,phase,walking:walk,speed:walk?1:0,look:partner?side*.012*step:0,
   gesture:partner&&squeeze>.56?'warm':!partner&&squeeze>.7?'wave':''});
  if(partner){
   a.group.rotation.z-=side*squeeze*.035;
   a.press?.(side,rotationY,squeeze);
   const arms=a.group.getObjectByName('plush-arms');
   if(reach>0)for(let k=0;k<2;k++){
    const limb=k?1:-1,near=limb===-side;
    shoulder.set(limb*.59,-.12,.08);
    hand.set(limb*.68,-.38,.14).lerp(bone.set(near?side*.23:side*.71,near?-.235+.052*side:-.14,near?.795:.53),reach);
    bone.copy(hand).sub(shoulder);
    scale.set(1,bone.length()/.43,1);rotation.setFromUnitVectors(up,bone.normalize());
    matrix.compose(hand.lerp(shoulder,.5),rotation,scale);arms.setMatrixAt(k,matrix);
   }
   arms.instanceMatrix.needsUpdate=true;
  }
  const shadow=shadows[i];shadow.position.set(px,-.866,pz+.04);shadow.scale.setScalar(1);shadow.material.opacity=1;
 }
}
