import {Matrix4,Vector2,Vector3,Color,DataTexture} from './vendor/three.module.js';
// Last frame at half size: linear colour in rgb, view distance in alpha. Water and steam read
// it while the next frame is drawn, so reflections need neither a second scene render nor a copy pass.
export const history={frameMap:{value:null},frameViewProj:{value:new Matrix4()},frameSize:{value:new Vector2(1,1)},frameReady:{value:0},skyTop:{value:new Color('#040b1a')},skyHorizon:{value:new Color('#344671')},moonDirection:{value:new Vector3(-.276,.565,-.776).normalize()},auroraGlow:{value:0},auroraMap:{value:new DataTexture(new Uint8Array(4),1,1)},sunlight:{value:new Color('#222b3a')}};
export const historyGLSL=`uniform sampler2D frameMap;uniform mat4 frameViewProj;uniform vec2 frameSize;uniform float frameReady;uniform vec3 skyTop;uniform vec3 skyHorizon;uniform vec3 moonDirection;uniform float auroraGlow;uniform sampler2D auroraMap;
vec4 frameAt(vec2 uv){return texelFetch(frameMap,ivec2(clamp(uv,0.,.9999)*frameSize),0);}
vec3 skyColour(vec3 r){float h=smoothstep(-.1,.6,r.y);return mix(skyHorizon,skyTop,h)+textureLod(auroraMap,vec2(atan(r.x,-r.z)/6.2831853+.5,max(0.,(asin(clamp(r.y,-1.,1.))-.02)/1.5)),0.).rgb*auroraGlow;}
// Marches the mirrored ray against the stored depth. Misses fall back to whatever sky is on screen
// in that direction (aurora, stars, fireworks), then to the plain gradient.
vec3 mirrored(vec3 p,vec3 r,int steps,float dither){
 vec3 sky=skyColour(r);if(frameReady<.5)return sky;
 vec4 far=frameViewProj*vec4(p+r*4000.,1.);if(far.w>0.){vec2 uv=far.xy/far.w*.5+.5;vec2 e=smoothstep(vec2(0.),vec2(.09),uv)*smoothstep(vec2(0.),vec2(.09),1.-uv);if(e.x*e.y>0.){vec4 s=frameAt(uv);sky=mix(sky,min(s.rgb,vec3(6.)),e.x*e.y*step(600.,s.a));}}
 float t=.5+dither*.5,last=0.;
 for(int i=0;i<48;i++){if(i>=steps)break;
  vec3 q=p+r*t;vec4 c=frameViewProj*vec4(q,1.);if(c.w<=.1)break;vec2 uv=c.xy/c.w*.5+.5;if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
  float gap=c.w-frameAt(uv).a;
  if(gap>0.&&gap<(t-last)*1.4+.4){
   float a=last,b=t;for(int k=0;k<5;k++){float m=.5*(a+b);vec4 h=frameViewProj*vec4(p+r*m,1.);vec2 hu=h.xy/h.w*.5+.5;if(h.w>frameAt(hu).a){b=m;uv=hu;}else a=m;}
   vec2 e=smoothstep(vec2(0.),vec2(.07),uv)*smoothstep(vec2(0.),vec2(.07),1.-uv);
   return mix(sky,min(texture2D(frameMap,uv).rgb,vec3(6.)),e.x*e.y);
  }
  last=t;t=t*1.17+.28;
 }
 return sky;
}`;

history.auroraMap.value.needsUpdate=true;
