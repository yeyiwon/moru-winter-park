// Offline light: hundreds of shadowed samples of a sky dome and a soft sun are averaged in linear colour. This is
// what gives the miniature true contact shadow and bounce-soft shade without any run-time cost.
import * as T from '/vendor/three.module.js';
export function renderLit(renderer,scene,camera,style,width,height,samples=220){
 const sky=new T.DirectionalLight('#fff',1),target=new T.Object3D();target.position.set(0,0,-60);scene.add(sky,target);sky.target=target;sky.castShadow=true;sky.shadow.mapSize.set(4096,4096);Object.assign(sky.shadow.camera,{left:-280,right:280,top:230,bottom:-230,near:1,far:1100});sky.shadow.bias=-.0004;sky.shadow.normalBias=.16;sky.shadow.radius=1;
 const frame=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,samples:4}),sum=new T.WebGLRenderTarget(width,height,{type:T.FloatType,depthBuffer:false});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{map:{value:frame.texture},gain:{value:1/samples}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D map;uniform float gain;varying vec2 v;void main(){gl_FragColor=vec4(min(texture2D(map,v).rgb,vec3(6.))*gain,1.);}',blending:T.AdditiveBlending,depthTest:false,depthWrite:false,transparent:true})),flat=new T.Scene(),view=new T.Camera();flat.add(quad);
 renderer.toneMapping=T.NoToneMapping;renderer.autoClear=false;renderer.setRenderTarget(sum);renderer.setClearColor(0,1);renderer.clear();
 const bg=scene.background;scene.background=null;const key=new T.Vector3(...style.sun).normalize(),side=new T.Vector3().crossVectors(key,new T.Vector3(0,1,0)).normalize(),up=new T.Vector3().crossVectors(side,key),cool=new T.Color(style.sky),warm=new T.Color(style.horizon),sunColor=new T.Color(style.sunColor),share=.3,dir=new T.Vector3();
 for(let i=0;i<samples;i++){const u=(i*.754877666+.5)%1,v=(i*.569840296+.5)%1,sun=i<samples*share;
  if(sun){const r=Math.sqrt(u)*style.softness,a=v*6.2832;dir.copy(key).addScaledVector(side,r*Math.cos(a)).addScaledVector(up,r*Math.sin(a)).normalize();sky.color.copy(sunColor);sky.intensity=style.sunPower/share;}
  else{const y=.08+.92*u,a=v*6.2832,r=Math.sqrt(1-y*y);dir.set(r*Math.cos(a),y,r*Math.sin(a));sky.color.copy(warm).lerp(cool,y);sky.intensity=style.skyPower/(1-share);}
  sky.position.copy(target.position).addScaledVector(dir,560);renderer.setRenderTarget(frame);renderer.clear();renderer.render(scene,camera);renderer.setRenderTarget(sum);renderer.render(flat,view);}
 scene.remove(sky,target);scene.background=bg;return sum;
}
export function develop(renderer,sum,style,width,height){
 const out=new T.WebGLRenderTarget(width,height,{colorSpace:T.SRGBColorSpace}),grade=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{map:{value:sum.texture},exposure:{value:style.exposure},px:{value:new T.Vector2(1/width,1/height)},bloom:{value:style.bloom||0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D map;uniform float exposure,bloom;uniform vec2 px;varying vec2 v;
 vec3 curve(vec3 c){c=max(c,0.);return c*(1.+c*.12)/(1.+c*.32);}
 void main(){vec3 c=texture2D(map,v).rgb*exposure;if(bloom>0.)for(int i=0;i<160;i++){float r=sqrt(float(i)/160.)*46.,a=float(i)*2.399963;vec3 s=texture2D(map,v+vec2(cos(a),sin(a))*r*px).rgb*exposure;c+=max(s-1.1,0.)*bloom/160.*exp(-r*.06)*4.;}
 // The picture ends in plain lake colour, so the page can carry the water on past it.
 vec2 e=min(v,1.-v)/vec2(.05,.03);c=mix(texture2D(map,vec2(.004,.012)).rgb*exposure,c,smoothstep(0.,1.,min(e.x,1.))*smoothstep(0.,1.,min(e.y,1.)));c=curve(c);c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`,depthTest:false})),flat=new T.Scene();flat.add(grade);
 renderer.setRenderTarget(null);renderer.clear();renderer.render(flat,new T.Camera());
}
