import * as T from './vendor/three.module.js';
import {history} from './frame-history.js';
export function glowCapabilities(renderer){
 const gl=renderer.getContext();
 if(!renderer.extensions.has('EXT_color_buffer_float'))return{hdr:false,samples:0};
 // MAX_SAMPLES describes the context, not support for this HDR pixel format.
 const supported=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)||[];
 return{hdr:true,samples:Array.from(supported).filter(n=>n<=4).sort((a,b)=>b-a)[0]||0};
}
const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
// One scene render, then small screen passes: half-size colour+distance (also next frame's
// reflection source), ambient occlusion, highlights, and a single composite.
export function createGlowPass(renderer){
 const capability=glowCapabilities(renderer);
 const size=new T.Vector2(),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2),quad=new T.Mesh(geometry);quad.frustumCulled=false;scene.add(quad);
 const half=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}),byte=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 const depthTexture=capability.hdr?new T.DepthTexture(1,1,T.UnsignedIntType):null;
 const target=new T.WebGLRenderTarget(1,1,{type:capability.hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true,samples:Math.min(2,capability.samples),...(depthTexture?{depthTexture}:{})}),small=half(),blur=half(),shade=byte(),soft=byte();
 let quality='medium',occlusion=capability.hdr,width=0,height=0;
 const pass=(uniforms,fragmentShader,extra={})=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:vertex,fragmentShader,...extra});
 const lens={near:{value:.1},far:{value:9000},view:{value:new T.Vector2(1,1)}},texel={value:new T.Vector2()},smallTexel={value:new T.Vector2()};
 const reduce=pass({source:{value:target.texture},depth:{value:depthTexture},texel,...lens},`varying vec2 vUv;uniform sampler2D source;uniform sampler2D depth;uniform vec2 texel;uniform float near;uniform float far;
void main(){ivec2 p=ivec2(vUv/texel);float z=texelFetch(depth,p,0).r;float d=z>=.999999?20000.:near*far/(far-z*(far-near));gl_FragColor=vec4(min(texture2D(source,vUv).rgb,vec3(40.)),d);}`);
 // Horizon search over a few rotated slices; radius is in metres so contacts keep their size.
 const occlude=pass({depth:{value:depthTexture},texel:smallTexel,...lens,slices:{value:2}},`varying vec2 vUv;uniform sampler2D depth;uniform vec2 texel;uniform vec2 view;uniform float near;uniform float far;uniform int slices;
// Full depth here: half-float distance steps by centimetres and draws stripes on flat snow.
vec3 at(vec2 uv){ivec2 p=ivec2(clamp(uv,0.,.9999)/texel);ivec2 q=p*2;float z=texelFetch(depth,q,0).r,d=near*far/(far-z*(far-near));uv=(vec2(q)+.5)*texel*.5;return vec3((uv*2.-1.)*view*d,-d);}
void main(){vec3 p=at(vUv);if(-p.z>140.){gl_FragColor=vec4(1.);return;}
 vec3 r=at(vUv+vec2(texel.x,0.))-p,l=p-at(vUv-vec2(texel.x,0.)),u=at(vUv+vec2(0.,texel.y))-p,b=p-at(vUv-vec2(0.,texel.y));
 vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
 float reach=min(1.9/(-p.z*view.y)*.5,.16);float aspect=view.y/view.x;
 float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),jitter=fract(noise*7.13+.37),sum=0.;
 for(int s=0;s<4;s++){if(s>=slices)break;float a=(float(s)+noise)*3.14159/float(slices);vec2 dir=vec2(cos(a)*aspect,sin(a))*reach;
  for(int side=0;side<2;side++){float horizon=0.;vec2 v=side==0?dir:-dir;for(int i=0;i<4;i++){float k=(float(i)+.35+jitter*.65)/4.;vec3 q=at(vUv+v*k*k+sign(v)*texel*1.2)-p;float d=length(q);horizon=max(horizon,(dot(q,n)/max(d,.001)-.07)*(1.-smoothstep(.9,2.4,d)));}sum+=horizon;}}
 float ao=1.-sum/float(slices*2);gl_FragColor=vec4(mix(pow(clamp(ao,0.,1.),1.7),1.,smoothstep(70.,140.,-p.z)));}`);
 const smooth=pass({shade:{value:shade.texture},map:{value:small.texture},texel:smallTexel},`varying vec2 vUv;uniform sampler2D shade;uniform sampler2D map;uniform vec2 texel;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),top=ivec2(1./texel)-1;float z=texelFetch(map,p,0).a,sum=0.,total=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),top);float w=exp(-abs(texelFetch(map,q,0).a-z)/(.03*z+.05));sum+=texelFetch(shade,q,0).r*w;total+=w;}gl_FragColor=vec4(sum/max(total,.001));}`);
 const highlight=pass({source:{value:capability.hdr?small.texture:target.texture},texel:smallTexel},`varying vec2 vUv;uniform sampler2D source;uniform vec2 texel;void main(){vec3 sum=vec3(0.);float total=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec3 c=texture2D(source,vUv+vec2(float(x),float(y))*texel*1.5).rgb;float bright=max(c.r,max(c.g,c.b));float w=exp(-float(x*x+y*y)*.35);sum+=c*smoothstep(1.25,2.5,bright)*w;total+=w;}gl_FragColor=vec4(sum/total,1.);}`);
 const world={value:new T.Matrix4()},eye={value:new T.Vector3()},mist={value:0},grade={value:1};
 const compose=pass({source:{value:target.texture},glow:{value:blur.texture},shade:{value:soft.texture},map:{value:small.texture},pixel:texel,smallTexel,...lens,world,eye,mist,grade,occlusion:{value:0},strength:{value:capability.hdr?.18:0},skyHorizon:history.skyHorizon,sunlight:history.sunlight},`varying vec2 vUv;uniform sampler2D source;uniform sampler2D glow;uniform sampler2D shade;uniform sampler2D map;uniform float strength;uniform float occlusion;uniform float mist;uniform float grade;
uniform vec2 pixel;uniform vec2 smallTexel;uniform vec2 view;uniform mat4 world;uniform vec3 eye;uniform vec3 skyHorizon;uniform vec3 sunlight;
float luma(vec3 c){return dot(c,vec3(.21,.72,.07));}
void main(){
 vec3 color=texture2D(source,vUv).rgb;
 // Resolve subpixel steps along the edge inside the existing composite pass.
 float y=luma(color);
 vec2 grad=vec2(dFdx(y),dFdy(y));
 float span=length(grad);
 vec2 offset=pixel*vec2(-grad.y,grad.x)*(.72/max(span,.0001));
 vec3 adjacent=.5*(texture2D(source,vUv+offset).rgb+texture2D(source,vUv-offset).rgb);
 color=mix(color,adjacent,.56*smoothstep(.075,.40,span/(y+.09)));
 if(occlusion>0.){
  float ao=texture2D(shade,vUv).r;
  // Lamps and lit windows emit their own light, so contact shade must not grey them.
  color*=mix(vec3(1.),mix(vec3(.62,.7,.86),vec3(1.),ao)*ao,occlusion*(1.-smoothstep(.7,2.2,y)));
 }
 if(mist>0.){
  // Exact integral of an exponential layer lying on the lake; distance alone never tints the sky.
  float d=min(texelFetch(map,ivec2(vUv/smallTexel),0).a,2600.);vec3 ray=(world*vec4((vUv*2.-1.)*view,-1.,0.)).xyz;
  float k=.085,slope=ray.y*d*k,low=max(eye.y+3.2,0.);float layer=exp(-low*k)*(abs(slope)>.001?(1.-exp(-slope))/slope:1.)*d*length(ray);
  color=mix(color,skyHorizon*.85+sunlight*.2,mist*(1.-exp(-layer*.0015)));
 }
 if(strength>0.)color+=texture2D(glow,vUv).rgb*strength;
 if(grade>0.){vec2 q=vUv-.5;color*=1.-grade*.34*smoothstep(.12,.62,dot(q,q)*1.25);float g=luma(color);color=mix(vec3(g),color,1.+.08*grade);}
 gl_FragColor=vec4(color,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 // Dither hides banding in the long night gradients.
 gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/200.;
}`,{toneMapped:true});
 const draw=(material,output)=>{quad.material=material;renderer.setRenderTarget(output);renderer.render(scene,camera);};
 // One frame in twenty is timed, so auto quality knows whether the GPU is what is late.
 const gl=renderer.getContext(),timer=gl.getExtension?.('EXT_disjoint_timer_query_webgl2');let query=null,ended=false,frame=0,gpuMs=null;
 function clock(){
  if(!timer)return false;
  if(ended&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){if(!gl.getParameter(timer.GPU_DISJOINT_EXT)){const ms=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;gpuMs=gpuMs===null?ms:gpuMs+(ms-gpuMs)*.25;}ended=false;}
  if(ended||++frame%20||gl.getQuery(timer.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return false;
  gl.beginQuery(timer.TIME_ELAPSED_EXT,query||=gl.createQuery());return true;
 }
 async function prepare(world,view){
  const previous=renderer.getRenderTarget();
  try{
   renderer.setRenderTarget(target);await renderer.compileAsync?.(world,view);
   if(capability.hdr){const passes=[[reduce,small]];if(quality!=='low')passes.push([highlight,blur],[occlude,shade],[smooth,soft]);for(const [material,output]of passes){quad.material=material;renderer.setRenderTarget(output);await renderer.compileAsync?.(scene,camera);}}
   quad.material=compose;renderer.setRenderTarget(null);await renderer.compileAsync?.(scene,camera);
  }finally{renderer.setRenderTarget(previous);}
 }
 // Both quality paths composite linear scene colour once. Rendering low quality
 // straight to the canvas changes fog/unlit colours because Three applies fog
 // after per-material tone mapping. Low omits occlusion and glow sampling.
 return{prepare,setQuality(value,{samples=value==='low'?0:2,ultra=false}={}){if(value==='low'&&quality!=='low')for(const t of [blur,shade,soft])t.dispose();const unchanged=quality===value;quality=value;compose.uniforms.strength.value=capability.hdr&&value!=='low'?(value==='high'?.28:.18):0;occlude.uniforms.slices.value=ultra?4:value==='high'?3:2;occlusion=capability.hdr&&value!=='low';const next=Math.min(samples,capability.samples);if(target.samples!==next){target.samples=next;target.dispose();}if(!unchanged)width=0;},get capabilities(){return capability;},get gpuMs(){return gpuMs;},
  // mist: 0 indoors, 1 over the lake.
  render(world_,view,{mist:haze=0}={}){
   const timed=clock();renderer.getDrawingBufferSize(size);const w2=Math.max(1,size.x>>1),h2=Math.max(1,size.y>>1);
   if(size.x!==width||size.y!==height){width=size.x;height=size.y;target.setSize(width,height);texel.value.set(1/width,1/height);smallTexel.value.set(1/w2,1/h2);history.frameSize.value.set(w2,h2);history.frameReady.value=0;
    if(capability.hdr){small.setSize(w2,h2);if(quality!=='low'){const k=quality==='high'?4:6;blur.setSize(Math.max(1,Math.round(width/k)),Math.max(1,Math.round(height/k)));shade.setSize(w2,h2);soft.setSize(w2,h2);}}}
   renderer.setRenderTarget(target);renderer.render(world_,view);
   if(capability.hdr){
    lens.near.value=view.near;lens.far.value=view.far;lens.view.value.set(1/view.projectionMatrix.elements[0],1/view.projectionMatrix.elements[5]);world.value.copy(view.matrixWorld);eye.value.setFromMatrixPosition(view.matrixWorld);
    draw(reduce,small);history.frameMap.value=small.texture;history.frameViewProj.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);history.frameReady.value=1;
    if(quality!=='low')draw(highlight,blur);if(occlusion){draw(occlude,shade);draw(smooth,soft);}
   }
   compose.uniforms.occlusion.value=occlusion?.92:0;mist.value=capability.hdr?haze:0;
   draw(compose,null);if(timed){gl.endQuery(timer.TIME_ELAPSED_EXT);ended=true;}
  },
  dispose(){if(query)gl.deleteQuery(query);for(const t of [target,small,blur,shade,soft])t.dispose();depthTexture?.dispose();geometry.dispose();for(const m of [reduce,occlude,smooth,highlight,compose])m.dispose();}};
}
