import * as T from './vendor/three.module.js';
import {scenery} from './winter-village.js';

export function snowfall(parent,width,depth,top,base,n){
 const g=new T.BufferGeometry(),v=[];
 for(let i=0;i<n;i++)v.push((Math.random()-.5)*width,Math.random(),(Math.random()-.5)*depth);
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));
 const clock={value:0},mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock,top:{value:top},base:{value:base}},
 vertexShader:`uniform float clock,base,top;varying float light;
 void main(){float k=fract(position.y*79.);float y=fract(position.y-clock*(.035+.07*k));vec3 p=vec3(position.x+.52*sin(clock*.6+position.z),mix(base,top,y),position.z);
 vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((15.+k*43.)/max(.1,-m.z),1.,8.);light=.82*smoothstep(.0,.1,y)*smoothstep(1.,3.,-m.z);}`,
 fragmentShader:`varying float light;void main(){gl_FragColor=vec4(.86,.94,1.,light*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}`});
 const snow=new T.Points(g,mat);snow.frustumCulled=false;parent.add(snow);return clock
}

export function buildLodge(){
 const room=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.06,85);
 room.background=new T.Color(0x243963);room.fog=new T.FogExp2(0x486595,.035);
 const cube=new T.BoxGeometry(),materials=new Map();
 // Tileable, seeded fibres and mineral variation live on the geometry, not the display.
 function grain(kind,repeatX,repeatY){
  const size=256,data=new Uint8Array(size*size*4);let seed=917;
  function noise(){seed=seed*16807%2147483647;return seed/2147483647}
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=i*.02454369,y=j*.02454369,u=4*(j*size+i);
   let f=212+40*noise();
   if(kind==='oak')f-=29*Math.sin(y*13+2*Math.sin(2*x+y)+Math.cos(x*4))**6+14*Math.cos(y*29+x*2);
   if(kind==='stone')f-=16*Math.sin(x*6+Math.cos(y*8))*Math.sin(y*7)+23*noise();
   if(kind==='wool')f-=42*(.5+.5*Math.sin(46*x+1.4*Math.sin(y*24))*Math.cos(38*y));
   data[u]=data[u+1]=data[u+2]=Math.min(255,f);data[u+3]=255
  }
  const tex=new T.DataTexture(data,size,size);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeatX,repeatY);tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;return tex
 }
 const wood=grain('oak',3,1),stone=grain('stone',1,1),wool=grain('wool',4,3);

 function box(x,y,z,w,h,d,color,glow=false){
  const texture=[0x805e48,0x977963,0x645145,0x947260,0x684836].includes(color)?stone:color===0x913127?wool:wood;
  const key=color+':'+glow;
  if(!materials.has(key))materials.set(key,glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.88,map:texture,bumpMap:texture,bumpScale:texture===stone?.045:.012}));
  const m=new T.Mesh(cube,materials.get(key));m.position.set(x,y,z);m.scale.set(w,h,d);room.add(m);return m
 }
 const brown=0x63351e,trim=0x3a2019;
 for(let k=0;k<30;k++)box(0,-.11,-4+k*.36,13,.2,.355,[0x824b2b,0x925d3b,0x76472d][k%3]);
 for(let k=0;k<18;k++){
  const y=.19+k*.37;
  box(-3.5,y,-3.2,6,.362,.37,k%2?0x663820:0x78432a);
  if(y<1||y>4.85)box(3,y,-3.2,7,.362,.37,brown);
  for(const side of [-1,1])box(side*6.4,y,0,.3,.36,10,brown)
 }
 for(const x of [-5.7,-.62,1.38,3.46,5.6])box(x,3,-3,.18,6,.42,trim);
 for(const y of [.96,3.19,4.89])box(2.48,y,-3,6.4,.16,.4,trim);
 box(2.48,.85,-2.81,6.6,.15,.7,0x985637);
 box(1,-.1,-13,45,.4,20,0xcedff5);
 const grove=scenery(room);
 for(let j=0;j<24;j++)grove.tree(-11+(j*7.65)%23,-.7,-6-(j%4)*3,4+(j*2.37)%6);
 grove.cabin(6,-1,-23,Math.PI);grove.finish();
 const snowRoot=new T.Group();snowRoot.position.z=-10;room.add(snowRoot);const snow=snowfall(snowRoot,23,13,12,0,1550);
 const moon=new T.DirectionalLight(0x99bfff,1.25);moon.position.set(3,8,-6);room.add(moon,new T.HemisphereLight(0xfff1e1,0x986146,1.06));
 // Stone firebox and stepped hearth.
 box(-2.38,1.4,-2.74,3.8,2.8,.65,0x241611);
 for(let j=0;j<13;j++){
  const cols=j<5?2:5;
  for(let k=0;k<cols;k++){
   const x=cols===2?-2.38+(k?1.56:-1.56):-3.95+k*.79;
   box(x,.21+j*.428,-2.37,.773,.413,.55+.12*Math.sin(4*k+j),[0x805e48,0x977963,0x645145,0x947260][(j+k*7)%4])
  }
 }
 box(-2.38,2.61,-2.06,4.4,.27,1.17,trim);box(-2.38,.14,-1.94,4.33,.28,1.94,0x684836);
 for(let i=0;i<4;i++)box(-2.4,.42+i*.092,-1.85+i*.08,1.84,.21,.24,0x32160c).rotation.z=i%2?.18:-.16;
 const clock={value:0};
 const flames=new T.Mesh(new T.PlaneGeometry(2.34,2.03),new T.ShaderMaterial({uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float clock;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.7,72.3)))*43758.54);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){float y=v.y;vec2 p=vec2(v.x*6.,y*3.-clock*2.);p.x+=.76*noise(p+clock*.32)+y*.5*sin(y*8.-clock*3.);
 float f=.51*noise(p)+.23*noise(p*2.7)+.15*noise(p*6.)+.12*noise(p*13.);
 float a=f-y*.89-.48*pow(abs(v.x*2.-1.),2.);vec3 c=mix(vec3(1.,.13,.015),vec3(1.,.88,.32),smoothstep(.05,.5,a));
 gl_FragColor=vec4(c,smoothstep(0.,.13,a)*smoothstep(.0,.115,y));}`}));
 flames.position.set(-2.38,1.23,-1.67);room.add(flames);
 const fire=new T.PointLight(0xff8f39,21,8);fire.position.set(-2.2,1.28,-.98);room.add(fire);
 for(let i=0;i<5;i++){
  const x=-3.9+i*.28,h=.22+.18*(i%3);
  box(x,2.77+h*.5,-1.9,.14,h,.14,0xffdfa2);box(x,2.82+h,-1.9,.045,.1,.045,0xffdc7a,true)
 }
 // Woven red hearth rug and wool floor cushion.
 box(0,.01,.88,6.4,.038,3.5,0x913127);
 for(const side of [-1,1])for(let j=0;j<3;j++)box(0,.031,.88+side*(1.38+j*.12),6.24,.008,.046,0xe9b46e);
 for(let j=-9;j<=9;j++)box(.308*j,.034,2.05,.13,.012,.13,0xf2cb90).rotation.y=.785;
 const pad=new T.Mesh(new T.SphereGeometry(1,36,16),new T.MeshStandardMaterial({color:0xdc9f64,map:wool,bumpMap:wool,bumpScale:.018,roughness:1}));pad.scale.set(1.14,.245,.89);pad.position.set(.86,.17,.44);room.add(pad);
 box(3.48,.6,-1.1,1.5,.13,1.13,brown);
 for(const side of [-1,1])box(3.48+side*.52,.3,-1.1,.14,.65,.85,trim);
 const grad=document.createElement('canvas');grad.width=grad.height=128;const ctx=grad.getContext('2d'),fall=ctx.createRadialGradient(64,64,0,64,64,64);
 fall.addColorStop(0,'#160601');fall.addColorStop(.51,'#160601ae');fall.addColorStop(1,'#16060100');ctx.fillStyle=fall;ctx.fillRect(0,0,128,128);
 const shadowMap=new T.CanvasTexture(grad);
 function shade(x,y,z,w,h,opacity){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shadowMap,opacity,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);room.add(m)
 }
 shade(.86,.052,.44,3.05,2.38,.93);shade(.86,.416,.49,1.85,1.49,.82);
 shade(-2.36,.048,-.94,5,.84,.66);
 const seam=new T.Mesh(new T.TorusGeometry(1,.013,7,56),new T.MeshStandardMaterial({color:0x995b32}));seam.rotation.x=Math.PI/2;seam.scale.set(1.13,.89,1);seam.position.copy(pad.position);room.add(seam);
 for(const x of [-2.87,-1.83]){
  box(x,2.28,-1.413,.29,.53,.13,0x9b1724).rotation.z=-.16;
  box(x+.065,2.06,-1.415,.4,.21,.135,0xa62425);
  box(x-.038,2.5,-1.404,.35,.14,.15,0xffe5b5)
 }
 for(let i=0;i<12;i++){
  const x=-4.26+i*.345;
  const sprig=box(x,2.76,-1.43,.39,.12,.16,0x284637);sprig.rotation.z=.19*Math.cos(i*2);
  if(i%2)box(x,2.73,-1.32,.075,.075,.07,0xffcd75,true)
 }
 const lamp=new T.PointLight(0xffba64,5,5);lamp.position.set(3.5,1.62,-1.1);room.add(lamp);
 box(3.5,1.04,-1.1,.11,.79,.11,trim);box(3.5,1.48,-1.1,.64,.6,.64,0xffcc7a,true);
 for(let i=0;i<23;i++){
  const x=-5.5+i*.48;box(x,4.52-.54*Math.abs(Math.sin(i*.303)),-2.7,.08,.115,.08,0xffcf78,true)
 }
 return {room,cam,render(t,aspect,still,close){
  if(!still){clock.value=t;snow.value=t;fire.intensity=22+1.65*Math.sin(t*6.2)+.88*Math.sin(t*11)}
  cam.aspect=aspect;cam.fov=aspect<1?53:41;cam.updateProjectionMatrix();
  cam.position.set(.27+close*.56,1.88,.6+(aspect<1?6.4:5.15)-close*2.12);
  cam.lookAt(.04+close*.79,1.38-close*.17,0)
 }}
}
