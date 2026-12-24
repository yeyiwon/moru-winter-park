import {lunarPhase} from './lunar-phase.js';
import * as T from './vendor/three.module.js';
import {skyAt} from './world-time.js';
import {createSnowfall} from './snowfall.js';
import {history} from './frame-history.js';
import {createAurora} from './aurora.js';
import {createSkyStars} from './sky-stars.js';
export function createWinterSky(scene,hemi,sun,fill,world){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');ctx.strokeStyle='#ffffff';ctx.lineWidth=2.2;ctx.lineCap='round';ctx.lineJoin='round';ctx.translate(64,64);
 // Sixfold dendritic arms retain their silhouette while the finer barbs catch the light up close.
 for(let i=0;i<6;i++){ctx.save();ctx.rotate(i*Math.PI/3);ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(0,-52);for(const [y,w]of [[-19,10],[-31,12],[-42,8]]){for(const side of [-1,1]){ctx.moveTo(0,y);ctx.lineTo(side*w,y+w*.85);ctx.moveTo(side*w*.55,y+w*.47);ctx.lineTo(side*(w*.55+3.5),y+w*.47-1.2);}}ctx.moveTo(-4,-47);ctx.lineTo(0,-52);ctx.lineTo(4,-47);ctx.stroke();ctx.restore();}
 ctx.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3-Math.PI/2;i?ctx.lineTo(Math.cos(a)*10,Math.sin(a)*10):ctx.moveTo(Math.cos(a)*10,Math.sin(a)*10);}ctx.stroke();
 const texture=new T.CanvasTexture(canvas),snowfall=createSnowfall(texture),snow=snowfall.points;scene.add(snow);
 const auroraSky=createAurora(scene),aurora=auroraSky.root,stars=createSkyStars(auroraSky.night,auroraSky.time);aurora.add(stars.points);stars.load().catch(()=>{});
 const detailedMoon=createDetailedMoon();detailedMoon.scale.setScalar(8);scene.add(detailedMoon);let stage=0,stageAt=0;const legacyCelestial=scene.getObjectByName('quiet-sun-moon');
 let quality=(globalThis.innerWidth||1024)<650?'medium':'high';try{quality=localStorage.getItem('winter-vfx-quality')||quality;}catch{}
 const setQuality=value=>{quality=value==='ultra'?'high':['high','medium','low'].includes(value)?value:'medium';snowfall.setQuality(quality);auroraSky.setQuality(value==='ultra'?value:quality);};setQuality(quality);
 const a=new T.Color(),b=new T.Color(),top=new T.Color(),horizon=new T.Color(),nightTop=new T.Color('#02060f'),nightHorizon=new T.Color('#1d2c47');const nightSky=new T.Color('#8fa9d0'),nightGround=new T.Color('#3a4350'),moonlight=new T.Color('#c3d4f2');let skyState=skyAt(12),hour=12,snowEnabled=true;
 try{snowEnabled=localStorage.getItem('winter-snow')!=='off';}catch{}const toggle=document.querySelector('#snow-enabled');if(toggle)toggle.checked=snowEnabled;
 const updateTime=detail=>{hour=detail.hour;skyState=skyAt(hour);detailedMoon.userData.setDate(Date.now());};if(window.labWorldTime)updateTime(window.labWorldTime);window.addEventListener('lab:time',e=>updateTime(e.detail));document.querySelector('#snow-enabled')?.addEventListener('change',e=>{snowEnabled=e.target.checked;try{localStorage.setItem('winter-snow',snowEnabled?'on':'off');}catch{}});
 return{setQuality,
  // The aurora bows out while shells burst, as a fading curtain rather than a switch.
  duck(show,time){const dt=Math.max(0,Math.min(.1,time-stageAt));stageAt=time;stage+=((show?1:0)-stage)*(1-Math.exp(-dt*1.4));},prepare:renderer=>auroraSky.prepare(renderer),update(time,still,target,brightness=1,exteriorPass=false,eye=target){const {a:lo,b:hi,t}=skyState;const color=(x,y)=>a.set(x).lerp(b.set(y),t),night=hour>=20||hour<5?1:hour>=18?(hour-18)/2:hour<7?(7-hour)/2:0,skyEye=eye;top.copy(color(lo.sky,hi.sky)).lerp(nightTop,night);horizon.copy(color(lo.horizon,hi.horizon)).lerp(nightHorizon,night);scene.background.copy(top);scene.fog.color.copy(horizon);hemi.intensity=T.MathUtils.lerp(lo.ambient,hi.ambient,t)*T.MathUtils.lerp(1,.27,night);hemi.color.set('#a4bfee').lerp(nightSky,night);hemi.groundColor.set('#586a76').lerp(nightGround,night);sun.color.copy(color(lo.sun,hi.sun)).lerp(moonlight,night);sun.intensity=T.MathUtils.lerp(lo.light,hi.light,t)*brightness*T.MathUtils.lerp(1,.72,night);fill.intensity=T.MathUtils.lerp(.25,.21,night);scene.environmentIntensity=T.MathUtils.lerp(.35,.21,night);fill.color.set('#ebc7a1');world.setSky?.(top,horizon,hour);history.skyTop.value.copy(top);history.skyHorizon.value.copy(horizon);history.auroraGlow.value=night*(1-.88*stage);history.sunlight.value.copy(sun.color).multiplyScalar(sun.intensity*.32);auroraSky.night.value=night*(1-.88*stage);auroraSky.time.value=still?0:time;aurora.position.copy(skyEye);stars.update();aurora.visible=(!window.labInterior||exteriorPass)&&night>.01;detailedMoon.visible=(!window.labInterior||exteriorPass)&&night>.01;detailedMoon.position.set(skyEye.x-928,skyEye.y+1900,skyEye.z-2608);detailedMoon.material.uniforms.night.value=night;detailedMoon.lookAt(skyEye.x,skyEye.y,skyEye.z);if(legacyCelestial)legacyCelestial.visible=night<.02;snow.visible=(!window.labInterior||exteriorPass)&&snowEnabled;if(snow.visible&&!exteriorPass)snowfall.update(time,skyEye,{still,storm:T.MathUtils.smoothstep(-skyEye.z,170,520)});}};
}

export function createMoonSurfaceTexture(width=512,height=256){
 const data=new Uint8Array(width*height*4),craters=[];let seed=61583;const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
 for(let i=0;i<56;i++){const y=random()*1.8-.9,a=random()*Math.PI*2,r=Math.sqrt(1-y*y);craters.push({x:Math.cos(a)*r,y,z:Math.sin(a)*r,r:.026+Math.pow(random(),2)*.22});}
 const maria=[[-.4,.2,.88,.38],[-.05,.3,.95,.28],[.35,.13,.93,.22],[.12,-.15,.98,.31],[-.43,-.15,.87,.25],[.7,.33,-.63,.38],[-.1,.4,-.9,.29]];
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){
  const phi=col/(width-1)*Math.PI*2,theta=(1-row/(height-1))*Math.PI,x=-Math.cos(phi)*Math.sin(theta),y=Math.cos(theta),z=Math.sin(phi)*Math.sin(theta);
  const broad=(Math.sin(x*13+y*9+z*11)+Math.sin(x*31-y*19+z*17))*.5,grain=Math.sin(x*153+y*103-z*131)*Math.sin(x*83-y*197+z*127);let shade=.66+broad*.035+grain*.012,relief=.5+grain*.018;
  for(const [mx,my,mz,r]of maria){const d=(x-mx)**2+(y-my)**2+(z-mz)**2;shade-=Math.exp(-d/(r*r))*.135;}
  for(const c of craters){const d=Math.sqrt((x-c.x)**2+(y-c.y)**2+(z-c.z)**2)/c.r;if(d>1.7)continue;const bowl=Math.max(0,1-d*d),rim=Math.exp(-(((d-.97)*10)**2));relief-=bowl*.105;relief+=rim*.065;shade-=bowl*.055;shade+=rim*.085;}
  const i=(row*width+col)*4;data[i]=Math.round(Math.max(0,Math.min(1,shade))*255);data[i+1]=Math.round(Math.max(0,Math.min(1,relief))*255);data[i+2]=0;data[i+3]=255;
 }
 const texture=new T.DataTexture(data,width,height,T.RGBAFormat);texture.wrapS=T.RepeatWrapping;texture.wrapT=T.ClampToEdgeWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;texture.name='procedural-lunar-maria-and-craters';return texture;
}

export function createDetailedMoon({loadTexture=typeof document!=='undefined',date=Date.now()}={}){
 const texture=createMoonSurfaceTexture(),material=new T.ShaderMaterial({uniforms:{surface:{value:texture},observed:{value:0},night:{value:1},lightDirection:{value:new T.Vector3()}},transparent:true,depthWrite:false,toneMapped:true,
  vertexShader:`varying vec2 vUv;varying vec3 vNormal;void main(){vUv=uv;vNormal=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99994;}`,
  fragmentShader:`uniform sampler2D surface;uniform float observed;uniform float night;uniform vec3 lightDirection;varying vec2 vUv;varying vec3 vNormal;
   void main(){vec2 uv=vec2(fract(vUv.x-.25*observed),vUv.y);vec3 detail=texture2D(surface,uv).rgb;vec3 n=normalize(vNormal);float cosine=dot(n,normalize(lightDirection));float terminator=smoothstep(-.018,.025,cosine),lit=terminator*(.5+.5*sqrt(max(0.,cosine)));vec3 stone=mix(vec3(detail.r)*vec3(.88,.9,.93),detail,observed);vec3 color=stone*(.018+lit*.94);gl_FragColor=vec4(color,night);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const moon=new T.Mesh(new T.SphereGeometry(6.8,64,40),material);moon.name='detailed-winter-moon';moon.position.set(-116,142,-326);moon.frustumCulled=false;
 let image=null,disposed=false;
 moon.userData.setDate=value=>{const state=lunarPhase(value),z=state.fraction*2-1,x=Math.sqrt(Math.max(0,1-z*z))*(state.phase<.5?1:-1);material.uniforms.lightDirection.value.set(x,0,z);moon.userData.lunarPhase=state;};
 moon.userData.setDate(date);moon.userData.surfaceSource='procedural-fallback';
 if(loadTexture){image=new T.TextureLoader().load('./textures/moon-lroc.jpg',loaded=>{if(disposed){loaded.dispose();return;}loaded.colorSpace=T.SRGBColorSpace;loaded.wrapS=T.RepeatWrapping;material.uniforms.surface.value=loaded;material.uniforms.observed.value=1;moon.userData.surfaceSource='NASA-LROC';},undefined,()=>{moon.userData.surfaceSource='procedural-fallback';});}
 moon.userData.dispose=()=>{disposed=true;moon.geometry.dispose();material.dispose();texture.dispose();image?.dispose();};return moon;
}
