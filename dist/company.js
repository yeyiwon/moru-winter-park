// One 12-second take. Recompute the cast from visible seats so empty seats never react.
import * as T from './vendor/three.module.js';
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const arc=t=>4*clamp(t)*(1-clamp(t));
const windowAt=(t,start,end)=>ease((t-start)/.48)*ease((end-t)/.48);
export function company(scene){
 const sphere=new T.SphereGeometry(1,32,20);
 const bubbles=Array.from({length:4},(_,i)=>{
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{alpha:{value:0}},
   vertexShader:`varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 n;uniform float alpha;void main(){
    vec3 N=normalize(n);float edge=pow(1.-max(N.z,0.),.85);
    float flash=smoothstep(.965,.999,dot(N,normalize(vec3(-.42,.57,.61))));
    vec3 hue=mix(vec3(.035,.28,.77),vec3(.88,.18,.44),.5+.5*sin(5.*N.y+N.x));
    gl_FragColor=vec4(mix(hue,vec3(1.),flash),alpha*(.06+1.08*edge+flash));
    #include <colorspace_fragment>
   }`});
  const m=new T.Mesh(sphere,material);m.visible=false;scene.add(m);return m;
 });
 function clear(){for(const b of bubbles)b.visible=false}
 function animate(t,actors,shadows,layout,yaw,focus=-1){
  const time=t%12;
  const source=[1,3,2,4,0].find(i=>actors[i].group.visible);
  const origin=layout[source][0],dir=origin<=0?1:-1;
  const lead=focus>=0&&actors[focus].group.visible?focus:0;
  const story=focus<0;
  bubbles.forEach((b,i)=>{
   const age=(time-1.1-i*.38)/(3.55+i*.42);
   b.visible=story&&age>0&&age<1;
   if(!b.visible)return;
   b.position.set(origin+.38*dir+dir*(2.7+.72*i)*age+.08*Math.sin(8*age),-.04+age*(1.96+i*.17)+.32*Math.sin(5*age+i*2.5),layout[source][1]+1.01+1.1*age);
   b.scale.setScalar((.16+.036*i)*ease(age*7)*(1+.1*ease((age-.86)*9)));
   b.material.uniforms.alpha.value=ease(age*10)*ease((1-age)*16);
  });
  for(let i=0;i<5;i++){
   const a=actors[i];if(!a.group.visible)continue;
   const [x,z]=layout[i],d=Math.abs(layout[lead][0]-x),side=Math.sign(layout[lead][0]-x);
   let gesture='',heldItem='',jump=0,tilt=0,turn=-x*.065,look=0;
   const track=windowAt(time,1.25+Math.abs(origin-x)*.2,7.3);
   if(story){
    const gaze=T.MathUtils.clamp((origin+dir*(time-1.3)*.84-x)*.42,-.72,.72);
    turn+=gaze*track;look=.022*gaze*track;tilt=-.19*track;
    if(i===source){
     heldItem='bubble-wand';if(time>.45&&time<3.2)gesture='bubble';
     turn+=dir*.36*windowAt(time,.1,3.5);
    }else if(i===3){heldItem='cocoa';if(time<2.9||time>8.7)gesture='drink'}
    else if(i===4&&time<4.7)gesture='warm';
    else if(i===2&&time>2.8&&time<4.2)gesture='wave';
    const start=4.55+Math.abs(x)*.39;
    if(i!==source&&i!==3){
     jump=arc((time-start)/.66)*.39;
     if(time>=start-.12&&time<start+.7)gesture='joy';
    }
    if(i!==source&&i!==3&&time>8.05+i*.28&&time<10.7+i*.16)gesture=i===0?'heart':i===2?'dance':'wave';
   }else{
    const delay=.18*d;
    const greet=windowAt(t,delay,delay+2.6);
    turn+=side*greet*.73;look=.024*side*greet;
    if(greet>.25)gesture=i===lead?'wave':i%2?'joy':'heart';
    if(i===lead)jump=.29*arc((t-.12)/.6);
   }
   a.group.position.set(x,jump,z);a.group.rotation.y=yaw+turn;
   a.pose({time:t+1.31*i,gesture,heldItem,look,still:false});
   a.group.rotation.x+=tilt;
   const shadow=shadows[i];shadow.position.set(x,-.866,z+.04);
   shadow.scale.setScalar(1-jump*.37);shadow.material.opacity=1-jump*.85;
  }
 }
 return {animate,clear};
}
