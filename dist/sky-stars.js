import * as T from './vendor/three.module.js';
import {horizontalVector} from './observatory-astronomy.js';
import {observatoryLayout} from './observatory-layout.js';
// The same catalogue the observatory names, drawn over the whole park: real places, brightness and colour.
// Each star is a small soft disc measured in screen pixels, so it neither breaks up nor flickers as the view turns.
export function createSkyStars(night,time){
 const geometry=new T.BufferGeometry(),ratio={value:1},points=new T.Points(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{night,time,ratio},
  vertexShader:`attribute vec4 star;varying vec3 light;varying float size;uniform float time;uniform float ratio;uniform float night;
void main(){vec3 d=normalize(mat3(modelMatrix)*position);float m=star.w,flux=pow(2.512,-m*.62);
 // Low stars pass through more air: they redden, dim and shimmer.
 float air=1.-smoothstep(.02,.45,d.y),beat=sin(time*(3.1+fract(m*91.7)*4.)+m*471.)*sin(time*1.7+m*133.);
 light=star.rgb*mix(vec3(1.),vec3(1.,.8,.6),air*.7)*flux*2.3*night*smoothstep(.01,.2,d.y)*(1.+beat*(.10+.22*air));
 size=(1.9+1.9*sqrt(flux))*ratio;gl_PointSize=size;vec4 p=projectionMatrix*modelViewMatrix*vec4(position*3950.,1.);gl_Position=p;gl_Position.z=p.w*.999996;}`,
  fragmentShader:`varying vec3 light;varying float size;void main(){vec2 p=(gl_PointCoord-.5)*2.;float a=exp(-dot(p,p)*3.6)-.027;if(a<=0.)discard;gl_FragColor=vec4(light*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));
 points.name='winter-catalogue-stars';points.frustumCulled=false;points.renderOrder=-18.5;points.visible=false;
 points.onBeforeRender=renderer=>{ratio.value=Math.max(1,renderer.getPixelRatio());};
 let turned=-1e9;
 async function load(){
  const {starCatalog}=await import('./observatory-catalog.js'),place=[],star=[];
  for(const [,ra,dec,magnitude,bv]of starCatalog){if(magnitude>5.4)break;const a=ra*Math.PI/180,d=dec*Math.PI/180,t=Math.max(-.3,Math.min(1.7,bv??.5));
   place.push(Math.cos(d)*Math.cos(a),Math.sin(d),Math.cos(d)*Math.sin(a));star.push(t<.4?.72+t*.6:1,t<.4?.84+t*.36:1.03-t*.2,t<.4?1:1.2-t*.42,magnitude);}
  geometry.setAttribute('position',new T.Float32BufferAttribute(place,3));geometry.setAttribute('star',new T.Float32BufferAttribute(star,4));points.visible=true;
 }
 const axis=(ra,dec,now)=>new T.Vector3(...horizontalVector(ra,dec,now,observatoryLayout.site)),basis=new T.Matrix4();
 return{points,load,update(now=Date.now()){if(Math.abs(now-turned)<20000)return;turned=now;points.quaternion.setFromRotationMatrix(basis.makeBasis(axis(0,0,now),axis(0,90,now),axis(90,0,now)));},dispose(){geometry.dispose();points.material.dispose();}};
}
