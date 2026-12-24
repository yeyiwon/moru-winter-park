import {aquariumLayout} from './ryokan-aquarium-layout.js';
// One flat window (world plane z = frontZ, water behind it) and one body of water for everything in the tank.
export const glassPlane=aquariumLayout.frontZ;
export const surfaceHeight=aquariumLayout.y+4.15;
// Two warped, drifting cell networks. The warp bends the borders the way refracted wavefronts curve; the plain
// network this replaces had ruler-straight edges. After PELAGIA's caustic baker.
export const causticGLSL=`vec2 cellPoint(vec2 i){return fract(sin(vec2(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3))))*43758.5453);}
 float cellRidge(vec2 p,float t){vec2 i=floor(p),f=fract(p);float near=9.,next=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),h=cellPoint(i+o),r=o+.5+.38*sin(t*(.6+.5*h)+6.2831*h)-f;float d=dot(r,r);if(d<near){next=near;near=d;}else next=min(next,d);}return sqrt(next)-sqrt(near);}
 float lightNet(vec2 p,float t){vec2 w=vec2(sin(p.y*2.1+t*.7)+.5*sin(p.y*4.7-t),cos(p.x*1.9-t*.6)+.5*cos(p.x*5.3+t*.8))*.13;float c=exp(-cellRidge(p+w,t*1.1)*8.)*.72+exp(-cellRidge(p*1.55-w*1.3+5.2,t*1.45+3.)*10.)*.5;return c*c*1.05;}
`;
// Clear reef water, per metre: red goes first, green and blue survive (after PELAGIA's medium, with a gentler red so warm fish keep their colour).
export const waterGLSL=`vec3 throughWater(vec3 colour,float path,float height){
  float below=max(0.,${surfaceHeight.toFixed(2)}-height);vec3 lit=colour*exp(-vec3(.17,.045,.034)*(path+below*.45));
  vec3 veil=mix(vec3(.002,.016,.036),vec3(.018,.088,.135),exp(-below*.24));return lit+veil*(1.-exp(-path*.17));}
`;
// Snell's law at the window, solved per vertex: what stands in the water looks nearer and shifts as you walk past.
const bendGLSL=`varying vec2 vWater;
 vec3 throughWindow(vec3 p,out float path){
  float h=cameraPosition.z-(${glassPlane.toFixed(2)}),d=${glassPlane.toFixed(2)}-p.z;path=0.;if(h<.05||d<=0.)return p;
  vec2 lateral=p.xy-cameraPosition.xy;float R=length(lateral);if(R<.0001){path=d;p.z+=d*.25;return p;}
  float lo=0.,hi=R;for(int i=0;i<12;i++){float r=(lo+hi)*.5;if(r/sqrt(r*r+h*h)<1.333*(R-r)/sqrt((R-r)*(R-r)+d*d))lo=r;else hi=r;}
  float r=(lo+hi)*.5,near=d*.75;path=length(vec2(R-r,d));
  return vec3(cameraPosition.xy+lateral/R*(r+near*r/h),${glassPlane.toFixed(2)}-near);}
`;
const place='vec4 wet=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwet=instanceMatrix*wet;\n#endif\nwet=modelMatrix*wet;float waterPath;vWater.y=wet.y;wet.xyz=throughWindow(wet.xyz,waterPath);vWater.x=waterPath;gl_Position=projectionMatrix*viewMatrix*wet;';
// Puts a standard material behind the window. `extend` may patch the shader first.
export function submerge(material,key,extend){
 material.onBeforeCompile=shader=>{
  extend?.(shader);
  shader.vertexShader=bendGLSL+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+place);
  shader.fragmentShader='varying vec2 vWater;\n'+waterGLSL+shader.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=throughWater(gl_FragColor.rgb,vWater.x,vWater.y);');
 };material.customProgramCacheKey=()=>'submerged-'+key;return material;
}
// The same bend for the tank's own shader materials.
export const submergedVertex=(varying,assign,uniforms='')=>`${uniforms}${bendGLSL}${varying}void main(){vec3 transformed=position;${assign}
 vec4 wet=modelMatrix*vec4(transformed,1.);float waterPath;vWater.y=wet.y;wet.xyz=throughWindow(wet.xyz,waterPath);vWater.x=waterPath;gl_Position=projectionMatrix*viewMatrix*wet;}`;
