import * as T from './vendor/three.module.js';
import {history} from './frame-history.js';
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;};
// Ridged multifractal: each octave is weighted by the one above, so crests branch and valleys stay smooth.
export function rangeHeight(x,z){let h=0,a=1,f=1,w=1;for(let i=0;i<4;i++){let n=1-Math.abs(2*noise(x*f+i*17,z*f)-1);n*=n*w;w=Math.min(1,n*1.9);h+=n*a;a*=.5;f*=2.03;}return h;}
// Far peaks across the lake. The ring follows the camera like the sky, so it never has an edge to reach.
export function createHorizonRange(scene){
 const around=860,deep=26,near=2500,far=5200,positions=[],heights=[],index=[];
 for(let i=0;i<=around;i++)for(let j=0;j<=deep;j++){const a=i/around*Math.PI*2,t=j/deep,r=near+(far-near)*t,x=Math.cos(a)*r,z=Math.sin(a)*r;
  // Lower to the south-east, so the valley opens there and the tree keeps a clear sky.
  const open=.42+.58*Math.pow(.5+.5*Math.cos(a+2.2),.8),rise=Math.sin(Math.min(1,t*1.35)*Math.PI*.5)**1.3*(1-Math.max(0,t-.82)*3);
  const y=rangeHeight(Math.cos(a)*4.4+r*.00105+9,Math.sin(a)*4.4+r*.0009+4)*rise*open*610-14;positions.push(x,y,z);heights.push(y);
  if(i<around&&j<deep){const k=i*(deep+1)+j;index.push(k,k+1,k+deep+1,k+1,k+deep+2,k+deep+1);}}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(index);geometry.computeVertexNormals();
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{skyTop:history.skyTop,skyHorizon:history.skyHorizon,sunlight:history.sunlight,auroraGlow:history.auroraGlow},
  vertexShader:'varying vec3 vP;varying vec3 vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vP;varying vec3 vN;uniform vec3 skyTop;uniform vec3 skyHorizon;uniform vec3 sunlight;uniform float auroraGlow;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float relief(vec2 p){return .6*(1.-abs(2.*noise(p*.011)-1.))+.28*(1.-abs(2.*noise(p*.027+7.)-1.))+.12*noise(p*.07);}
void main(){vec3 n=normalize(vN);vec2 q=vP.xz+vP.y*vec2(.7,-.4);float h=relief(q);n=normalize(n-vec3(relief(q+vec2(9.,0.))-h,0.,relief(q+vec2(0.,9.))-h)*1.5);
 float rock=smoothstep(.30,.52,(1.-n.y)+(h-.5)*.5);vec3 albedo=mix(vec3(.80,.85,.92),vec3(.13,.145,.17),rock);
 vec3 light=sunlight*1.5*max(0.,dot(n,normalize(vec3(-.55,.62,.35))))+skyTop*1.5+skyHorizon*.55*(.5+.5*n.y)+vec3(.01,.045,.03)*auroraGlow*n.y;
 vec3 color=albedo*light;float haze=1.-exp(-length(vP.xz)/6200.-max(0.,150.-vP.y)*.0045);
 gl_FragColor=vec4(mix(color,skyHorizon,haze),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const range=new T.Mesh(geometry,material);range.name='horizon-range';range.frustumCulled=false;range.userData.cameraIgnore=true;range.renderOrder=-19;scene.add(range);
 range.onBeforeRender=(_r,_s,camera)=>{range.position.set(camera.position.x,0,camera.position.z);range.updateMatrixWorld();range.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,range.matrixWorld);};
 return{range,dispose(){geometry.dispose();material.dispose();}};
}
