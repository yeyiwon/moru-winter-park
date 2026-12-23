import * as T from './vendor/three.module.js';
// One compact buffer per effect. Coordinates are world-space.
export function air(parent){
 const count=576, g=new T.BufferGeometry();
 const pos=new T.BufferAttribute(new Float32Array(count*3),3),rgba=new T.BufferAttribute(new Float32Array(count*4),4);
 for(const a of [pos,rgba])a.setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',pos);g.setAttribute('tint',rgba);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.NormalBlending,
 vertexShader:`attribute vec4 tint; varying vec4 v;
 void main(){v=tint;vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;gl_PointSize=clamp(31./max(1.,-p.z),1.,5.);}`,
 fragmentShader:`varying vec4 v;void main(){vec2 q=gl_PointCoord*2.-1.;
 float r=dot(q,q);
 gl_FragColor=vec4(v.rgb,v.a*pow(max(0.,1.-r),1.5));
 #include <colorspace_fragment>
 }`});
 const points=new T.Points(g,m);points.frustumCulled=false;points.visible=false;parent.add(points);
 let n=0;
 return {
 push(x,y,z,r,b,c,a){if(n>=count)return;pos.setXYZ(n,x,y,z);rgba.setXYZW(n++,r,b,c,a)},
 flush(){points.visible=n>0;if(n){g.setDrawRange(0,n);for(const a of [pos,rgba]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}}n=0},
 dispose(){points.removeFromParent();g.dispose();m.dispose()}
 }
}
