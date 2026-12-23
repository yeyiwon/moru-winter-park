import {air} from './winter-air.js';
import * as T from './vendor/three.module.js';
import {alpineHeight,alpineShift} from './resort-layout.js';
import {mountainDistance} from './mountain-layout.js';
import {skiTuning as tune} from './ski-tuning.js';

const TRACK_LIMIT=1536,LIFETIME=12,SPACING=.42;
const powderBudget={high:420,medium:260,low:120},POWDER_LIMIT=powderBudget.high;
const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));

export function createSkiTrails(scene){
  // Every segment stores its own end cross-section, equal to the next segment's start, so a bend is one
  // unbroken ribbon. Terrain heights are sampled at all four corners.
  const positions=[],uv=[],indices=[],cross=[-1,-.78,-.52,0,.52,.78,1];
  for(let row=0;row<2;row++)for(let i=0;i<cross.length;i++){
    positions.push(cross[i],0,row);uv.push((cross[i]+1)/2,row);
    if(row===0&&i<cross.length-1)indices.push(i,i+1,i+7,i+1,i+8,i+7);
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  const dynamic=(size,fill=0)=>{const a=new T.InstancedBufferAttribute(new Float32Array(TRACK_LIMIT*size).fill(fill),size);a.setUsage(T.DynamicDrawUsage);return a;};
  const heights=dynamic(4),ends=dynamic(4),births=dynamic(1,-99),strengths=dynamic(2);
  for(const [name,attribute] of [['trackHeights',heights],['trackEnd',ends],['trackBirth',births],['trackStrength',strengths]])geometry.setAttribute(name,attribute);
  const uniforms={time:{value:0}};
  const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`attribute vec4 trackHeights;attribute vec4 trackEnd;attribute float trackBirth;attribute vec2 trackStrength;varying vec2 coord;varying float age;varying float strength;varying float depth;varying vec2 ground;uniform float time;
      void main(){coord=uv;age=time-trackBirth;strength=mix(trackStrength.x,trackStrength.y,uv.y);
       vec4 a=instanceMatrix*vec4(position.x,0.,0.,1.);vec2 b=trackEnd.xy+trackEnd.zw*position.x;
       float edge=abs(uv.x-.5)*2.,lip=exp(-pow((edge-.78)*9.,2.))*.035;
       vec4 p=vec4(mix(a.x,b.x,uv.y),mix(mix(trackHeights.x,trackHeights.y,uv.x),mix(trackHeights.z,trackHeights.w,uv.x),uv.y)+.016+lip,mix(a.z,b.y,uv.y),1.);
       ground=p.xz;vec4 view=modelViewMatrix*p;depth=-view.z;gl_Position=projectionMatrix*view;}`,
    // A cut is darker than the snow around it; only the thrown-up lip on each side catches the light.
    fragmentShader:`varying vec2 coord;varying float age;varying float strength;varying float depth;varying vec2 ground;
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
      void main(){if(age<0.||age>=12.)discard;float n=noise(mod(ground,200.)*7.);float edge=abs(coord.x-.5)*2.+(n-.5)*.22;
       float inside=1.-smoothstep(.46,.72,edge),lip=exp(-pow((edge-.8)*7.,2.));
       float fade=(1.-smoothstep(4.,12.,age))*(1.-smoothstep(45.,120.,depth))*strength;
       vec3 snow=mix(vec3(.5,.6,.86),vec3(.09,.14,.29),inside);
       float alpha=(inside*.46+lip*.16)*fade*(.78+.44*n)*(1.-smoothstep(.95,1.12,edge));gl_FragColor=vec4(snow,clamp(alpha,0.,.6));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  const tracks=new T.InstancedMesh(geometry,material,TRACK_LIMIT);tracks.name='temporary-ski-tracks';tracks.frustumCulled=false;tracks.instanceMatrix.setUsage(T.DynamicDrawUsage);tracks.visible=false;scene.add(tracks);
  const powderGeometry=new T.PlaneGeometry(1,1),powderLook=new T.InstancedBufferAttribute(new Float32Array(POWDER_LIMIT*3),3);powderLook.setUsage(T.DynamicDrawUsage);powderGeometry.setAttribute('powderLook',powderLook);
  // Lit, eroding clouds: each puff has its own noise offset, thins from the edge and dims below.
  const powderMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 powderLook;varying vec2 coord;varying vec3 look;varying float near;void main(){coord=uv;look=powderLook;vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float size=length(instanceMatrix[0].xyz),a=look.y*6.28+look.z*(look.y-.5)*1.6;center.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*size*2.;near=smoothstep(2.2,6.,-center.z);gl_Position=projectionMatrix*center;}`,
    fragmentShader:`varying vec2 coord;varying vec3 look;varying float near;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
      void main(){vec2 p=(coord-.5)*2.;float r=length(p);if(r>1.)discard;vec2 q=p*2.1+look.y*37.;
       float n=.6*noise(q)+.28*noise(q*2.3+4.)+.12*noise(q*5.1);
       float body=smoothstep(.12+look.z*.5,.75+look.z*.3,(1.-r)*1.05+n*.62-.2);
       vec3 color=mix(vec3(.56,.66,.86),vec3(.97,.985,1.),clamp(.45+n*.7-r*.2,0.,1.));
       gl_FragColor=vec4(color,body*look.x*near);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  const powder=new T.InstancedMesh(powderGeometry,powderMaterial,POWDER_LIMIT);powder.name='ski-turn-powder';powder.frustumCulled=false;powder.visible=false;powder.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(powder);const crystals=air(scene);
  const particles=Array.from({length:POWDER_LIMIT},()=>({age:2,life:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,radius:0,seed:0,alpha:0}));
  const matrix=new T.Matrix4(),right=new T.Vector3(),forward=new T.Vector3(),up=new T.Vector3(0,1,0),scale=new T.Vector3();
  let previous=null,trackCursor=0,powderCursor=0,emission=0,trackCount=0,powderCount=0,lastTime=0,seed=193,budget=POWDER_LIMIT,wasAir=0,wasCrash=0,tier='';
  const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const onSnow=(x,z)=>mountainDistance(x,z-alpineShift)<-1;

  function stamp(a,b,offset,width,time){
    const ax=a.x+Math.cos(a.yaw)*offset,az=a.z-Math.sin(a.yaw)*offset,bx=b.x+Math.cos(b.yaw)*offset,bz=b.z-Math.sin(b.yaw)*offset;
    const length=Math.hypot(bx-ax,bz-az);if(length<.015)return;
    // A skidding ski sweeps its length across the snow, so the mark widens with the slip angle.
    const ha=width/2+a.smear,hb=width/2+b.smear,ux=Math.cos(a.course),uz=-Math.sin(a.course),vx=Math.cos(b.course),vz=-Math.sin(b.course);
    right.set(ux,0,uz);forward.set(Math.sin(a.course),0,Math.cos(a.course));matrix.makeBasis(right,up,forward);scale.set(ha,1,length);matrix.scale(scale);matrix.setPosition(ax,0,az);tracks.setMatrixAt(trackCursor,matrix);
    ends.setXYZW(trackCursor,bx,bz,vx*hb,vz*hb);
    heights.setXYZW(trackCursor,alpineHeight(ax-ux*ha,az-uz*ha),alpineHeight(ax+ux*ha,az+uz*ha),alpineHeight(bx-vx*hb,bz-vz*hb),alpineHeight(bx+vx*hb,bz+vz*hb));
    births.setX(trackCursor,time);strengths.setXY(trackCursor,a.press,b.press);trackCursor=(trackCursor+1)%TRACK_LIMIT;
  }
  // side: +1 throws to the rider's left. out/lift in m/s; carry is the share of travel speed kept.
  function throwSnow(state,{side,out,lift,carry,size,life,alpha=.6,spread=.4,back=.35}){
    const p=particles[powderCursor];powderCursor=(powderCursor+1)%budget;
    const c=state.course,rx=Math.cos(c),rz=-Math.sin(c),fx=Math.sin(c),fz=Math.cos(c),j=.55+random()*.9,w=(random()-.5)*spread,lag=back+random()*(.5+state.speed*.05);
    p.age=0;p.life=life*(.65+random()*.7);p.seed=random();p.alpha=alpha;p.radius=size*(.6+random()*.8);
    p.x=state.x+rx*side*.34-fx*lag+w*rx;p.z=state.z+rz*side*.34-fz*lag+w*rz;p.y=alpineHeight(p.x,p.z)+.05;
    p.vx=rx*side*out*j+fx*state.speed*carry+w*2;p.vz=rz*side*out*j+fz*state.speed*carry+w*2;p.vy=lift*(.5+random()*.8);
  }
  function reset(){previous=null;emission=0;}
  return {
    get state(){return {trackCount,powderCount,trackCapacity:TRACK_LIMIT,powderCapacity:budget};},
    setQuality(quality){budget=powderBudget[quality]||powderBudget.medium;powder.count=budget;if(powderCursor>=budget)powderCursor=0;for(let i=budget;i<POWDER_LIMIT;i++)particles[i].age=particles[i].life;},
    update(input){
      if(input.quality&&input.quality!==tier){tier=input.quality;this.setQuality(tier);}
      const {x,z,yaw=0,time=0,active=false,still=false}=input,dt=clamp(Number.isFinite(input.dt)?input.dt:0,0,.1),speed=clamp(input.speed||0,0,40),lean=clamp(input.lean||0,-1,1),gear=input.gear==='board'||input.gear==='snowboard'?'board':'ski';
      const course=input.course??yaw,slip=input.slip||0,airborne=input.air>0;
      if(time<lastTime){births.array.fill(-99);births.needsUpdate=true;for(const p of particles)p.age=p.life;reset();}lastTime=time;uniforms.time.value=time;
      const placed=active&&!still&&Number.isFinite(x)&&Number.isFinite(z)&&Number.isFinite(yaw)&&onSnow(x,z),riding=placed&&!airborne&&speed>.8;
      const state={x,z,course,speed};
      if(placed&&wasAir&&!airborne){
        // Landing: a ring of snow, sized by the vertical impact.
        const power=input.impact??.4,n=Math.round((14+34*power)*tune.powder);
        for(let i=0;i<n;i++)throwSnow(state,{side:i%2?1:-1,out:1.5+4.5*power,lift:1+3.4*power,carry:.45,size:.3+.35*power,life:.95,alpha:.62,spread:1.5,back:-.4});
      }
      if(placed&&input.crash>0&&!wasCrash)for(let i=0;i<Math.round(46*tune.powder);i++)throwSnow(state,{side:random()*2-1,out:4,lift:4.2,carry:.7,size:.5,life:1.1,alpha:.7,spread:2,back:-.6});
      wasAir=airborne&&placed;wasCrash=placed?input.crash||0:0;
      if(!riding)reset();
      if(!riding&&!trackCount&&!powderCount)return;
      if(riding){
        const smear=Math.min(.55,Math.abs(Math.sin(slip))*.8+(input.brake?.22:0)),press=clamp(.72+Math.abs(lean)*.28+smear*.4,0,1.1);
        const next={x,z,yaw,course,smear,press,gear},distance=previous?Math.hypot(x-previous.x,z-previous.z):0;
        if(!previous||previous.gear!==gear||distance>Math.max(3,speed*dt*3+1.2))previous=next;
        else if(distance>=SPACING){
          const count=Math.floor(distance/SPACING),start=previous,turnTo=(key,t)=>start[key]+Math.atan2(Math.sin(next[key]-start[key]),Math.cos(next[key]-start[key]))*t,mix=(key,t)=>start[key]+(next[key]-start[key])*t;let a=start;
          for(let j=1;j<=count;j++){const t=j*SPACING/distance,b={x:mix('x',t),z:mix('z',t),yaw:turnTo('yaw',t),course:turnTo('course',t),smear:mix('smear',t),press:mix('press',t),gear};if(gear==='board')stamp(a,b,0,.62,time);else for(const side of [-1,1])stamp(a,b,side*.27,.2,time);a=b;}
          previous=a;for(const attribute of [tracks.instanceMatrix,heights,ends,births,strengths])attribute.needsUpdate=true;
        }
        const pace=Math.min(1,speed/20),turn=Math.max(0,Math.abs(lean)-.12),outside=Math.sign(lean)||1;
        // Each action throws snow its own way: a thin wake, a carved fan, a drift plume, a braking wall.
        const kind=input.brake?'brake':input.drift?'drift':turn>.05?'carve':input.boost>0||speed>16?'wake':'';
        const rate={brake:70,drift:120,carve:78*turn,wake:input.boost>0?46:16}[kind]||0;
        emission=Math.min(24,emission+rate*Math.min(1,speed/8)*dt*tune.powder*(budget/POWDER_LIMIT));
        for(;emission>=1;emission--){
          if(kind==='brake')throwSnow(state,{side:random()<.5?-1:1,out:1.2+2.6*pace,lift:1.1+1.7*pace,carry:.75,size:.32,life:.7,alpha:.6,spread:1.1,back:-.7});
          else if(kind==='drift')throwSnow(state,{side:input.drift,out:2.4+5*pace,lift:1+1.5*pace,carry:.5,size:.34,life:.75,alpha:.5,spread:.8,back:.2});
          else if(kind==='carve')throwSnow(state,{side:outside,out:1.4+4*pace*Math.abs(lean),lift:.7+1.1*pace,carry:.3,size:.22,life:.6,alpha:.42});
          else throwSnow(state,{side:random()*2-1,out:1.1,lift:.3+.3*pace,carry:.2,size:.15,life:.45,alpha:.26,spread:.6});
        }
      }
      trackCount=0;for(let i=0;i<TRACK_LIMIT;i++)if(births.getX(i)>=0&&time-births.getX(i)<LIFETIME)trackCount++;tracks.visible=trackCount>0;
      powderCount=0;
      for(let i=0;i<budget;i++){
        const p=particles[i];p.age+=dt;if(p.age>=p.life||still){powderLook.setX(i,0);continue;}
        const drag=Math.exp(-dt*2.6);p.vx*=drag;p.vz*=drag;p.vy=p.vy*Math.exp(-dt*1.2)-7.5*dt;
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
        const life=p.age/p.life,floor=alpineHeight(p.x,p.z);if(p.y<floor+.04){p.y=floor+.04;p.vy=0;}
        // Heavier grains outrun the cloud that carries them.
        if(p.age<.7)for(let j=1;j<=2;j++){const t=p.age,k=j*.6,gy=p.y+.25*k+t*(p.vy*.35*k+.7)-2.4*t*t;if(gy>floor)crystals.push(p.x+p.vx*t*.55*k+(p.seed-.5)*j*.5,gy,p.z+p.vz*t*.55*k+(p.seed*7%1-.5)*j*.5,.8,.9,1,(1-life)*.85);}
        const radius=p.radius*(.5+life*1.15);matrix.makeScale(radius,radius,radius);matrix.setPosition(p.x,p.y+radius*.35,p.z);powder.setMatrixAt(i,matrix);
        powderLook.setXYZ(i,p.alpha*Math.min(1,p.age*14)*(1-life)**1.15,p.seed,life);powderCount++;
      }
      crystals.flush();powder.visible=powderCount>0;powder.instanceMatrix.needsUpdate=true;powderLook.needsUpdate=true;
    }
  };
}
