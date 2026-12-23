import * as T from './vendor/three.module.js';
// Falling snow, moved entirely on the GPU. Flakes live on a world-space grid that wraps around the eye,
// so walking or skiing moves through them instead of dragging them along. Three depth bands share one
// draw call: soft close flakes, readable mid flakes, and a fine far veil.
const COUNT=7200;
export const snowBudget={high:COUNT,medium:3800,low:1500};
export function createSnowfall(texture){
 const seeds=new Float32Array(COUNT*4),bands=new Float32Array(COUNT*3);let n=771;const rand=()=>{n=n*16807%2147483647;return(n-1)/2147483646;};
 for(let i=0;i<COUNT;i++){
  for(let j=0;j<4;j++)seeds[i*4+j]=rand();
  // [box edge in metres, flake diameter in metres, fall speed in m/s]
  const k=i%10,band=k===0?[12,.028+rand()*.03,1.15+rand()*.6]:k<5?[42,.034+rand()*.04,.95+rand()*.6]:[136,.07+rand()*.07,.8+rand()*.5];bands.set(band,i*3);
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(COUNT*3),3));geometry.setAttribute('seed',new T.BufferAttribute(seeds,4));geometry.setAttribute('band',new T.BufferAttribute(bands,3));
 const uniforms={flakeMap:{value:texture},time:{value:0},fall:{value:0},drift:{value:new T.Vector3()},eye:{value:new T.Vector3()},look:{value:new T.Vector3(0,0,1)},relative:{value:new T.Vector3()},viewport:{value:new T.Vector2(1280,720)},shutter:{value:.0085},flutter:{value:1}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,toneMapped:true,
  vertexShader:`attribute vec4 seed;attribute vec3 band;uniform float time;uniform float fall;uniform vec3 drift;uniform vec3 eye;uniform vec3 look;uniform vec3 relative;uniform vec2 viewport;uniform float shutter;uniform float flutter;
   varying float opacity;varying vec2 streak;varying float grain;varying float angle;
   void main(){float box=band.x;vec3 centre=eye+look*box*.3;
    vec3 p=seed.xyz*box+drift*(.75+.5*seed.w);p.y-=fall*band.z;
    p.xz+=flutter*vec2(sin(time*(.7+seed.w)+seed.x*40.),cos(time*(.55+seed.w)+seed.z*40.))*(.18+.22*seed.w);
    p=centre+mod(p-centre+box*.5,box)-box*.5;
    vec4 view=viewMatrix*vec4(p,1.);float d=-view.z;gl_Position=projectionMatrix*view;
    // Exposure streak: where this flake was one shutter ago, in pixels, relative to the moving eye.
    vec4 before=projectionMatrix*(view+viewMatrix*vec4((relative-vec3(0.,band.z,0.))*shutter,0.));
    vec2 travel=d>.5&&before.w>.3?(gl_Position.xy/gl_Position.w-before.xy/before.w)*viewport*.5:vec2(0.);
    // At speed the eye reads the slope, not the flakes: they thin out instead of filling the sky with dashes.
    float rush=smoothstep(9.,34.,length(relative));float size=(1.-.42*rush)*clamp(band.y*projectionMatrix[1][1]*viewport.y*.5/max(.4,d),1.25*viewport.y/900.,15.*viewport.y/900.),length_=min(length(travel),mix(38.,54.,rush)*viewport.y/900.);
    gl_PointSize=size+length_;streak=length_>.01?normalize(travel)*length_/gl_PointSize:vec2(0.);grain=size/gl_PointSize;angle=seed.w*6.28+time*flutter*(seed.x-.5);
    // Fade at the eye, at the edge of the band, and with length: a streak spreads the same light.
    vec3 local=abs(p-centre)/(box*.5);float rim=1.-smoothstep(.72,1.,max(local.x,max(local.y,local.z)));
    opacity=smoothstep(.5,2.4,d)*rim*mix(.92,.5,step(100.,box))*(box<20.?.62:1.)*pow(size/(size+length_),.8)*mix(1.,box<20.?.30:.62,rush)*mix(1.,step(.34,seed.x),rush);}`,
  fragmentShader:`uniform sampler2D flakeMap;varying float opacity;varying vec2 streak;varying float grain;varying float angle;
   void main(){vec2 p=gl_PointCoord-.5;p.y=-p.y;vec2 h=streak*.5;float along=clamp(dot(p,h)/max(1e-5,dot(h,h)),-1.,1.);
    float r=length(p-h*along)/(grain*.5);float alpha=exp(-r*r*2.6);
    if(grain>.8){float c=cos(angle),s=sin(angle);alpha=mix(alpha,texture2D(flakeMap,mat2(c,-s,s,c)*p*1.1+.5).a*1.1,.35);}
    alpha*=opacity;if(alpha<.012)discard;gl_FragColor=vec4(.9,.95,1.,alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const points=new T.Points(geometry,material);points.name='winter-snow-crystals';points.frustumCulled=false;
 const last=new T.Vector3(),speed=new T.Vector3(),wind=new T.Vector3(),step=new T.Vector3();let clock=null;
 points.onBeforeRender=(renderer,_,camera)=>{const target=renderer.getRenderTarget();if(target)uniforms.viewport.value.set(target.width,target.height);else renderer.getDrawingBufferSize(uniforms.viewport.value);camera.getWorldDirection(uniforms.look.value);};
 return{points,uniforms,wind,
  setQuality(quality){geometry.setDrawRange(0,snowBudget[quality]||snowBudget.medium);},
  // storm 0 is the sheltered plaza, 1 the open mountain.
  update(time,eye,{still=false,storm=0}={}){
   const dt=clock===null?0:Math.max(0,Math.min(.1,time-clock));clock=time;
   const gust=still?.35:.55+.45*Math.sin(time*.23)*Math.sin(time*.61+1.3)+.2*Math.sin(time*1.7),angle=.5+.35*Math.sin(time*.05);
   wind.set(Math.cos(angle),0,Math.sin(angle)*.6).multiplyScalar((.45+3.6*storm)*Math.max(.15,gust));
   if(dt>0){step.subVectors(eye,last).divideScalar(dt);if(step.length()>90)step.set(0,0,0);speed.lerp(step,1-Math.exp(-dt*10));
    uniforms.drift.value.addScaledVector(wind,dt);uniforms.fall.value+=dt*(still?.5:1);}
   last.copy(eye);uniforms.eye.value.copy(eye);uniforms.relative.value.copy(wind).sub(speed);if(still)uniforms.relative.value.set(0,0,0);
   uniforms.time.value=still?0:time;uniforms.flutter.value=still?0:1;
  }};
}
