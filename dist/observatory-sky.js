import {starRiddle} from './star-riddle.js';
import {starJournal} from './star-journal.js';
import * as T from './vendor/three.module.js';
import {starCatalog,constellationCatalog} from './observatory-catalog.js';
import {serverNow} from './server-clock.js';
import {observatoryLayout} from './observatory-layout.js';
import {precessJ2000,equatorialVector,siderealDegrees,observatoryMeteor} from './observatory-astronomy.js';
const RAD=Math.PI/180,RADIUS=1000;
const noiseGLSL=`
float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cloud(vec3 p){float n=0.,a=.5;for(int i=0;i<4;i++){n+=a*noise(p);p=p*2.03+vec3(9.1,3.7,5.2);a*=.5;}return n;}`;
export function buildObservatorySky(parent,{now=serverNow,site=observatoryLayout.site}={}){
 const root=new T.Group();root.name='observatory-catalogue-sky';root.userData.keepGroup=true;root.matrixAutoUpdate=false;parent.add(root);
 const epoch=now(),positions=[],magnitudes=[],colors=[],seeds=[],byId=new Map();
 for(const [id,ra,dec,mag,bv]of starCatalog){const v=new T.Vector3(...equatorialVector(...precessJ2000(ra,dec,epoch))).multiplyScalar(RADIUS);byId.set(id,v);positions.push(...v);magnitudes.push(mag);seeds.push((id*0.61803398875)%1);const color=new T.Color(bv===null?'#e9edff':bv<0?'#b9d5ff':bv<.45?'#ecf3ff':bv<.9?'#fff2df':bv<1.4?'#ffdbb5':'#ffc194');colors.push(color.r,color.g,color.b);}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('magnitude',new T.Float32BufferAttribute(magnitudes,1));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setAttribute('seed',new T.Float32BufferAttribute(seeds,1));
 const uniforms={time:{value:0},pixelRatio:{value:1},motion:{value:1}};
 const material=new T.ShaderMaterial({uniforms,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute float magnitude,seed;uniform float time,pixelRatio,motion;varying vec3 vColor;varying float strength;void main(){vColor=color;float twinkle=seed>.91?1.+.07*sin(time*(.7+seed)+seed*99.)*motion:1.;float phase=mod(time+seed*67.,67.);float gleam=magnitude<1.?smoothstep(0.,1.5,phase)*(1.-smoothstep(1.5,4.,phase))*motion:0.;strength=clamp(1.25*pow(2.512,-magnitude*.33),.12,1.)*twinkle*(1.+gleam*.12);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=pixelRatio*clamp(1.5+6.4*pow(2.512,-magnitude*.3),2.2,10.)*(1.+gleam*.3);}`,
 fragmentShader:`varying vec3 vColor;varying float strength;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float core=exp(-d*d*6.);float halo=exp(-d*d*3.)*.18;gl_FragColor=vec4(vColor*1.5,(core+halo)*strength);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const stars=new T.Points(geometry,material);stars.name='observatory-real-stars';stars.frustumCulled=false;root.add(stars);
 // Unresolved galactic starlight is an artistic density layer, kept separate
 // from the identifiable HIP catalogue and never used by constellation lines.
 const hazePositions=[],hazeColors=[],pole=new T.Vector3(-.8676661,.4559838,-.1980764).normalize(),u=new T.Vector3().crossVectors(pole,new T.Vector3(0,1,0)).normalize(),v=new T.Vector3().crossVectors(pole,u),point=new T.Vector3();let seed=54027;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<18000;i++){const a=random()*Math.PI*2,b=Math.sqrt(-2*Math.log(Math.max(.0001,random())))*Math.cos(random()*Math.PI*2)*(.045+.04*Math.sin(a*2)**2);point.copy(u).multiplyScalar(Math.cos(a)*Math.cos(b)).addScaledVector(v,Math.sin(a)*Math.cos(b)).addScaledVector(pole,Math.sin(b)).multiplyScalar(RADIUS+1);hazePositions.push(...point);const light=.2+random()*.8;hazeColors.push(light*.66,light*.78,light);}
 const hazeGeometry=new T.BufferGeometry();hazeGeometry.setAttribute('position',new T.Float32BufferAttribute(hazePositions,3));hazeGeometry.setAttribute('color',new T.Float32BufferAttribute(hazeColors,3));
 const haze=new T.Points(hazeGeometry,new T.PointsMaterial({size:1.7,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.62,depthWrite:false,blending:T.AdditiveBlending}));haze.name='observatory-unresolved-starlight';haze.frustumCulled=false;root.add(haze);
 const cloudMaterial=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:uniforms.time},vertexShader:'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 direction;uniform float time;${noiseGLSL}
 // The band brightens and swells toward the galactic centre, and the Great Rift splits it with soft torn dust.
 void main(){vec3 d=normalize(direction);vec3 galacticPole=vec3(-.8676661,.4559838,-.1980764),centre=vec3(-.0548756,-.4838350,-.8734371);float latitude=dot(d,galacticPole),along=dot(d,centre);
  vec3 q=d*4.2;q+=1.15*(vec3(noise(q*1.3),noise(q*1.3+7.1),noise(q*1.3+13.7))-.5);float n=cloud(q),fine=cloud(q*4.3+3.),bulge=exp(-(1.-along)*3.2);
  float width=.075+.055*n+.13*bulge,band=exp(-pow(latitude/width,2.)),wide=exp(-pow(latitude/.3,2.));
  float riftLine=latitude+(cloud(d*3.1+5.)-.47)*.13,rift=exp(-pow(riftLine/(.02+.028*fine),2.))*smoothstep(-.75,.35,along);float dust=smoothstep(.5,.78,fine+.3*rift)*.55+rift*.75;
  vec3 stars=mix(vec3(.045,.066,.105),vec3(.17,.135,.105),clamp(bulge*1.3+n*.25,0.,1.))*(.35+n)*(1.+1.5*bulge);float grain=.8+.35*noise(d*420.);
  vec3 veil=mix(vec3(.004,.007,.017),vec3(.016,.008,.019),n)*wide;vec3 rose=vec3(.06,.012,.03)*smoothstep(.62,.82,cloud(d*9.+20.))*band;
  gl_FragColor=vec4(vec3(.0018,.0034,.0095)+veil+(stars*grain*band+rose)*(1.-clamp(dust,0.,.93)*band),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const clouds=new T.Mesh(new T.SphereGeometry(RADIUS+5,48,24),cloudMaterial);clouds.name='observatory-milky-way';clouds.renderOrder=-20;clouds.frustumCulled=false;root.add(clouds);
 function caption(name,center){
   if(typeof document==='undefined')return null;
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
   const ctx=canvas.getContext('2d');ctx.font='500 46px sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffe6bc';ctx.shadowColor='#061129';ctx.shadowBlur=9;ctx.fillText(name,256,64);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const label=new T.Sprite(new T.SpriteMaterial({map,fog:false,toneMapped:false,transparent:true,depthWrite:false}));
   label.position.copy(center).multiplyScalar(930);label.position.y-=55;label.scale.set(244,46,1);label.visible=false;root.add(label);return label;
 }
 const journal=starJournal(constellationCatalog);let focus=null;
 const lines=constellationCatalog.map(spec=>{const p=[],center=new T.Vector3();for(const id of spec.stars)center.add(byId.get(id));center.normalize();for(const edge of spec.edges)for(const id of edge)p.push(...byId.get(id));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));const m=new T.LineBasicMaterial({color:'#abc6df',fog:false,toneMapped:false,transparent:true,opacity:0,depthWrite:false});const object=new T.LineSegments(g,m);object.name='observatory-constellation-'+spec.id;root.add(object);return{id:spec.id,object,center,label:caption(spec.name,center),entered:null,seen:false};});
 const meteorGeometry=new T.BufferGeometry();meteorGeometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(18),3));meteorGeometry.setAttribute('color',new T.Float32BufferAttribute([0,0,0,.12,.18,.23,.12,.18,.23,.5,.65,.8,.5,.65,.8,1,1,1],3));
 const meteor=new T.LineSegments(meteorGeometry,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));meteor.name='observatory-meteor';meteor.frustumCulled=false;parent.add(meteor);
 const riddle=starRiddle(constellationCatalog,now);let cursor=0;
 function aimStar(event){
  if(window.labInterior!=='museum')return;
  const shared=event.detail==='together',round=Math.floor(now()/60000);
  // Freeze eligibility at the minute boundary while pointing at the live position.
  const lst=siderealDegrees(round*60000,site.longitude)*RAD,lat=site.latitude*RAD;
  const available=shared?lines.filter(({center:p})=>{
   const height=Math.cos(lat)*(Math.cos(lst)*p.x+Math.sin(lst)*p.z)+Math.sin(lat)*p.y;
   return height>.36&&height<.96;
  }):lines;
  for(let i=0;i<available.length;i++){
   const line=available[(shared?round+i:cursor++)%available.length],v=line.center.clone().transformDirection(root.matrix);
   if(v.y<.35||v.y>.97)continue;
   if(shared||event.detail===true){focus=null;line.entered=null;line.seen=false;riddle?.ask(line.id,shared?round:null)}else riddle?.close();
   window.dispatchEvent(new CustomEvent('frost:aim',{detail:{yaw:Math.atan2(-v.x,-v.z),pitch:-Math.asin(v.y),distance:12}}));return
  }
  riddle?.close();window.labToast?.('지금은 관측할 별자리가 없어요.')
 }
 if(typeof window!=='undefined')window.addEventListener?.('frost:find-star',aimStar);
 const view=new T.Vector3(0,0,-1),localView=new T.Vector3(),rotation=new T.Matrix4(),inverse=new T.Matrix4();let disposed=false,lastUpdate=-Infinity;
 function setCamera(camera,pixelRatio=1){if(camera){camera.getWorldDirection(view);uniforms.pixelRatio.value=Math.min(2,pixelRatio);}}
 function update(_time,still=false){
  if(disposed)return false;for(let p=parent;p;p=p.parent)if(!p.visible)return false;
  const ms=now();if(ms-lastUpdate<33)return true;lastUpdate=ms;
  const lst=siderealDegrees(ms,site.longitude)*RAD,lat=site.latitude*RAD,s=Math.sin(lst),c=Math.cos(lst),sp=Math.sin(lat),cp=Math.cos(lat);
  rotation.set(-s,0,c,0,cp*c,sp,cp*s,0,sp*c,-cp,sp*s,0,0,0,0,1);root.matrix.copy(rotation);root.matrixWorldNeedsUpdate=true;
  uniforms.time.value=(ms%86400000)/1000;uniforms.motion.value=still?0:1;
  inverse.copy(rotation).invert();localView.copy(view).transformDirection(inverse);
  let closest=null,best=.96;
  if(view.y>.05)for(const line of lines){const d=localView.dot(line.center);if(d>best){closest=line;best=d}}
  // Retain the selected constellation through small gaze fluctuations.
  if(focus&&view.y>.05){
    const align=localView.dot(focus.center);
    if(align>.951&&(!closest||best-align<.009))closest=focus;
  }
  if(riddle?.target)closest=lines.find(l=>l.id===riddle.target&&localView.dot(l.center)>.94)||null;
  focus=closest;
  for(const line of lines){
   const looking=line===closest;
   const elapsed=looking&&line.entered!=null?(ms-line.entered)/1000:0;
   if(elapsed>=2&&!riddle?.target)journal?.note(line.id,ms);
   const g=line.object.geometry;
   g.setDrawRange(0,2*Math.ceil(g.attributes.position.count*.5*(still?1:Math.min(1,Math.max(0,elapsed-.8)/1.5))));
   if(line.label){line.label.visible=elapsed>1&&!riddle?.target;line.label.material.opacity=still?.88:Math.min(.88,elapsed-1)}
   if(!looking){line.entered=null;line.seen=false;line.object.material.opacity=0;}else if(!line.seen){line.entered??=ms;const age=(ms-line.entered)/1000;line.object.material.opacity=age<.8?0:Math.min(1,(age-.8)/1.2)*Math.max(0,Math.min(1,(7-age)/2))*.48;if(riddle?.target===line.id&&age>2)line.object.material.opacity=.68;else if(age>7)line.seen=true;}line.object.visible=line.object.material.opacity>.001;}
  const m=observatoryMeteor(ms);meteor.visible=m.active&&!still;if(meteor.visible){const array=meteorGeometry.attributes.position.array;for(let i=0;i<6;i++){const t=[0,1/3,1/3,2/3,2/3,1][i],a=m.azimuth+(m.age/.9)*.32-(1-t)*.07,alt=m.altitude-(m.age/.9)*.12;array[i*3]=Math.sin(a)*Math.cos(alt)*990;array[i*3+1]=Math.sin(alt)*990;array[i*3+2]=-Math.cos(a)*Math.cos(alt)*990;}meteorGeometry.attributes.position.needsUpdate=true;meteor.material.opacity=m.brightness*Math.min(1,m.age/.12)*Math.min(1,(.9-m.age)/.25);}
  return true;
 }
 function setQuality(q){geometry.setDrawRange(0,q==='low'?1800:q==='medium'?3200:starCatalog.length);hazeGeometry.setDrawRange(0,q==='low'?5000:q==='medium'?10000:18000);}
 return {root,update,setCamera,setQuality,dispose(){disposed=true;globalThis.window?.removeEventListener?.("frost:find-star",aimStar);journal?.dispose();riddle?.dispose();for(const {label} of lines)if(label){label.material.map.dispose();label.material.dispose();label.removeFromParent()}},snapshot(){return {epoch,site:{...site},time:lastUpdate,stars:geometry.drawRange.count,meteor:observatoryMeteor(lastUpdate)};}};
}
