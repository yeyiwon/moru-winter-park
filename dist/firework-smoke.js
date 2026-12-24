import * as T from './vendor/three.module.js';
// Powder smoke left behind by each break. It has almost no colour of its own: the burst inside it lights it,
// later bursts nearby light it again, and between them it is only a faint veil over the stars.
// It outlives the stars and drifts, so a long volley hangs in its own lit haze.
export const SMOKE_LIFE=9;
const PUFFS=4,SHELLS=48,LIGHTS=6;
function noiseTexture(){
 const size=64,data=new Uint8Array(size*size),grid=n=>{const s=Math.sin(n*91.17)*47453.5;return s-Math.floor(s);};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let sum=0,amount=.55;for(let cells=4;cells<=32;cells*=2){const u=x/size*cells,v=y/size*cells,i=Math.floor(u),j=Math.floor(v),a=(u-i)**2*(3-2*(u-i)),b=(v-j)**2*(3-2*(v-j)),at=(p,q)=>grid((p%cells)+(q%cells)*cells+cells*131);
  sum+=amount*((at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b);amount*=.5;}data[y*size+x]=Math.min(255,sum*255);}
 const t=new T.DataTexture(data,size,size,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
export function createFireworkSmoke(parent,clock){
 const g=new T.InstancedBufferGeometry(),count=PUFFS*SHELLS,puff=new Float32Array(count*4),center=new Float32Array(count*3),color=new Float32Array(count*3);
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
 const attributes=Object.entries({puff:[puff,4],center:[center,3],salt:[color,3]}).map(([name,[array,size]])=>{const a=new T.InstancedBufferAttribute(array,size).setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a;});g.instanceCount=0;
 const lamps=Array.from({length:LIGHTS},()=>new T.Vector4()),lampColors=Array.from({length:LIGHTS},()=>new T.Color(0,0,0)),noise=noiseTexture();
 const material=new T.ShaderMaterial({uniforms:{clock,noise:{value:noise},lamps:{value:lamps},lampColors:{value:lampColors},step_:{value:1}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,toneMapped:false,
 vertexShader:`attribute vec4 puff;attribute vec3 center;attribute vec3 salt;uniform float clock;uniform float step_;uniform vec4 lamps[${LIGHTS}];uniform vec3 lampColors[${LIGHTS}];varying vec2 vUv;varying vec3 vLight;varying vec3 vPuff;
 void main(){float t=clock-puff.x,part=mod(puff.y,${PUFFS}.);vPuff=vec3(puff.y*.37,t,0.);if(t<=0.||t>${SMOKE_LIFE}.||mod(part,step_)>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
  float open=1.-exp(-t*1.5),a=puff.y*2.4;vec3 at=center+vec3(cos(a),sin(a)*.75,-.3)*puff.z*.55*open+vec3(puff.w*t+1.7*t,.5*t,0.);
  vUv=position.xy;vPuff.z=smoothstep(.05,.7,t)*(1.-smoothstep(3.,${SMOKE_LIFE}.,t));vLight=mix(salt,vec3(.62,.58,.55),.35)*exp(-t*1.1)*.62+vec3(.018,.024,.038);
  for(int i=0;i<${LIGHTS};i++){vec3 d=lamps[i].xyz-at;vLight+=lampColors[i]*lamps[i].w/(1.+dot(d,d)/1100.);}
  // Lit smoke stays a veil: however many shells break together, it never turns into a white cloud.
  vLight=.4*(1.-exp(-vLight*1.7));
  vec4 eye=modelViewMatrix*vec4(at,1.);eye.xy+=position.xy*puff.z*(.55+.6*open+.06*t);gl_Position=projectionMatrix*eye;}`,
 fragmentShader:`uniform sampler2D noise;varying vec2 vUv;varying vec3 vLight;varying vec3 vPuff;
 void main(){float r=length(vUv);if(r>1.)discard;vec2 q=vUv*.23+vPuff.x;float n=texture2D(noise,q+vPuff.y*.006).r*.66+texture2D(noise,q*2.7-vPuff.y*.011).r*.34;
  float d=smoothstep(.34,.86,n*1.25+(1.-r)*.5-.34)*(1.-r*r)*vPuff.z;gl_FragColor=vec4(vLight*d*.85,d*.30);
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(g,material);mesh.name='winter-firework-smoke';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=2;mesh.visible=false;parent.add(mesh);
 return{mesh,
  pack(all){let n=0;for(const {shell,color:c}of all.slice(-SHELLS)){const wide=shell.pattern==='fountain'?7:15*shell.size;for(let i=0;i<PUFFS;i++,n++){puff.set([shell.at+shell.flight+(i%2)*.12,n+Math.round(shell.at*8)*PUFFS,wide*(.8+.14*i),shell.wind],n*4);center.set([shell.x,shell.y+shell.height+(shell.pattern==='fountain'?2:6),shell.z-3],n*3);color.set([c.r,c.g,c.b],n*3);}}
   for(const a of attributes){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}g.instanceCount=n;},
  update(age,score,colors,{puffs}){mesh.visible=puffs>0&&g.instanceCount>0;if(!mesh.visible)return;material.uniforms.step_.value=PUFFS/puffs;
   // The newest breaks are the lamps.
   let n=0;for(let i=score.length-1;i>=0&&n<LIGHTS;i--){const s=score[i],t=age-s.at-s.flight;if(t<0||t>s.life)continue;lamps[n].set(s.x,s.y+s.height,s.z,Math.min(1,t/.14)*(Math.exp(-t*3.6)*.85+.24*(1-t/s.life))*s.size);lampColors[n++].copy(colors[i]);}
   for(;n<LIGHTS;n++)lamps[n].w=0;},
  dispose(){mesh.removeFromParent();g.dispose();material.dispose();noise.dispose();}};
}
