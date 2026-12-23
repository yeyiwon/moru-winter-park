import {village} from './winter-village.js';
import * as T from './vendor/three.module.js';
import {clearOfLens} from './plaza-evening.js';
import {skiRunCenter,alpineHeight,skiStarts,skiArrival} from './resort-layout.js';
export function starlitRun(scene){
 const group=new T.Group();group.name='easy-starlight';scene.add(group);
 village(group);
 const colors=[0x78382a,0xffce79,0x9e2934,0xe8f4ff].map((color,i)=>i===1?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.8})).map(clearOfLens);
 const scale=new T.Object3D(),parts=[],bulbs=[],pennants=[];
 const shape=new T.Shape();
 for(let i=0;i<=10;i++){const a=i*Math.PI/5,r=i%2?.31:.69;shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}
 const star=new T.ExtrudeGeometry(shape,{depth:.1,bevelThickness:.04,bevelSize:.04,bevelSegments:2});
 const start=skiStarts.find(s=>s.id==='easy').z;
 const gates=Array.from({length:7},(_,i)=>{
  const z=start+(skiArrival.startZ-start)*(i+1)/8,x=skiRunCenter(z,'easy'),y=alpineHeight(x,z);
  const yaw=Math.atan2(skiRunCenter(z+4,'easy')-skiRunCenter(z-4,'easy'),8);
  for(const side of [-1,1]){
   const px=x+side*4.8*Math.cos(yaw),pz=z-side*4.8*Math.sin(yaw),base=alpineHeight(px,pz);
   parts.push([0,px,base+2,pz,.17,4.4,.17,yaw],[2,px,base+3,pz,.24,1.6,.24,yaw],[3,px,base+4.17,pz,.43,.18,.43,yaw],[1,px,base+3.94,pz,.34,.35,.34,yaw])
  }
  for(let j=-12;j<=12;j++){
   const t=j/12,d=4.8*t;
   const px=x+d*Math.cos(yaw),pz=z-d*Math.sin(yaw),sag=y+3.5+t*t*.55;
   bulbs.push([px,sag-.06,pz,.07,.09,.07,yaw]);
   if(j%3===0)pennants.push([px,sag+.03,pz,1,1,1,yaw,j%2?2:3]);
   // The cord that carries them: without it bulbs and pennants hang in mid-air.
   if(j<12){const n=(j+1)/12,rise=(n*n-t*t)*.55;parts.push([0,x+(d+.2)*Math.cos(yaw),sag+.04+rise/2,z-(d+.2)*Math.sin(yaw),Math.hypot(.4,rise)+.01,.022,.022,yaw,Math.atan2(rise,.4)])}
  }
  const token=new T.Mesh(star,colors[1]);token.position.set(x,y+1.75,z);token.rotation.y=yaw;group.add(token);
  return {token,z,x,y,hit:false}
 });
 // A snow lantern every six metres on the short practice line only.
 const dots=[];
 for(let z=start+8;z<skiArrival.startZ;z+=6){
  const cx=skiRunCenter(z,'easy'),angle=Math.atan2(skiRunCenter(z+3,'easy')-skiRunCenter(z-3,'easy'),6);
  for(const sign of [-1,1]){
   const x=cx+sign*6.5*Math.cos(angle),zz=z-sign*6.5*Math.sin(angle),y=alpineHeight(x,zz);
   if(!Number.isFinite(y))continue;
   parts.push([0,x,y+.26,zz,.16,.66,.16,angle],[1,x,y+.7,zz,.29,.38,.29,angle],[3,x,y+.92,zz,.44,.11,.44,angle]);
   dots.push(x,y+.72,zz)
  }
 }
 
 const halo=new T.BufferGeometry();halo.setAttribute('position',new T.Float32BufferAttribute(dots,3));
 const glow=new T.Points(halo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying float fade;void main(){vec4 v=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*v;gl_PointSize=clamp(1350./max(1.,-v.z),1.,110.);fade=1.-smoothstep(56.,135.,-v.z);}`,
  fragmentShader:`varying float fade;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.56,.16,.46*fade*pow(max(0.,1.-d),2.));}`
 }));group.add(glow);
 const box=new T.BoxGeometry(),cloth=new T.Shape([[-.19,0],[.19,0],[.17,-.2],[0,-.52],[-.17,-.2]].map(p=>new T.Vector2(...p)));
 const place=(geometry,material,items)=>{const batch=new T.InstancedMesh(geometry,material,items.length);scale.rotation.order='YXZ';items.forEach(([x,y,z,w,h,d,a,,roll=0],k)=>{scale.position.set(x,y,z);scale.rotation.set(0,a,roll);scale.scale.set(w,h,d);scale.updateMatrix();batch.setMatrixAt(k,scale.matrix)});group.add(batch)};
 colors.forEach((material,i)=>{
  place(box,material,parts.filter(p=>p[0]===i).map(([,x,y,z,w,h,d,a,roll])=>[x,y,z,w,h,d,a,0,roll]));
 });
 place(new T.SphereGeometry(1,10,8),colors[1],bulbs);
 for(const c of [2,3])place(new T.ExtrudeGeometry(cloth,{depth:.018,bevelEnabled:false}),colors[c],pennants.filter(p=>p[7]===c));
 const badge=document.createElement('div');badge.id='meadow-stars';badge.hidden=true;document.body.append(badge);
 let last=null,n=0;
 return (r,t,still,room,fx)=>{
  const on=r?.mode==='ski'&&r.guided&&!room;
  group.visible=!!on;badge.hidden=!on;
  if(!on){last=null;return}
  if(last===null||r.z<last-15){last=r.z;n=0;for(const g of gates)g.hit=false;badge.textContent='☆'.repeat(7)}
  for(const g of gates){
   if(last<=g.z&&r.z>=g.z&&!g.hit&&Math.abs(r.x-g.x)<4.8){
    g.hit=true;n++;badge.textContent='★'.repeat(n)+'☆'.repeat(7-n);
    window.labSound?.('correct');
    if(!still&&!document.body.classList.contains('reduce-flash'))fx.burst({x:g.x,y:g.y+1.65,z:g.z,kind:'correct',color:'#ffcc77',strength:.5})
   }
   g.token.visible=!g.hit;
   if(!still)g.token.position.y=g.y+1.75+.14*Math.sin(t*2.4+g.z)
  }
  last=r.z;
 }
}
