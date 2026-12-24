import * as T from './vendor/three.module.js';
import {alpineHeight,alpineShift,skiRunAt,skiRunCenter,skiRunHalfWidth} from './resort-layout.js';
import {mountainDistance} from './mountain-layout.js';
import {skiTuning as tune} from './ski-tuning.js';

const TRACK_LIMIT=1536,LIFETIME=12,SPACING=.42;
const powderBudget={high:3000,medium:1500,low:600},POWDER_LIMIT=powderBudget.high;
const GRAVITY=9.8;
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
       float ribs=.5+.5*sin(coord.x*46.);vec3 snow=mix(vec3(.62,.72,.90),vec3(.15,.20,.31)*(.8+.4*ribs),inside);
       float alpha=(inside*.40+lip*.26)*fade*(.78+.44*n)*(1.-smoothstep(.95,1.12,edge));gl_FragColor=vec4(snow,clamp(alpha,0.,.6));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  const tracks=new T.InstancedMesh(geometry,material,TRACK_LIMIT);tracks.name='temporary-ski-tracks';tracks.frustumCulled=false;tracks.instanceMatrix.setUsage(T.DynamicDrawUsage);tracks.visible=false;scene.add(tracks);
  // Thrown snow is two things: grains that fly and fall like gravel, and a little dust that hangs over them.
  // Each is one point whose whole flight is solved in the shader, so only new snow is ever uploaded.
  const powderGeometry=new T.BufferGeometry(),attribute=size=>{const a=new T.BufferAttribute(new Float32Array(POWDER_LIMIT*size),size);a.setUsage(T.DynamicDrawUsage);return a;};
  const origin=attribute(3),launch=attribute(4),flight=attribute(4),look=attribute(4),powderParts=[origin,launch,flight,look];
  for(const [name,a]of [['position',origin],['launch',launch],['flight',flight],['look',look]])powderGeometry.setAttribute(name,a);
  const powderUniforms={time:uniforms.time,pixels:{value:720}};
  const powderMaterial=new T.ShaderMaterial({uniforms:powderUniforms,transparent:true,depthWrite:false,
    // launch: velocity, birth. flight: life, time until it lands, drag, gravity. look: size, seed, dust, glint.
    vertexShader:`attribute vec4 launch;attribute vec4 flight;attribute vec4 look;uniform float time;uniform float pixels;varying vec4 tone;varying float seed;varying float dust;varying float melt;
      void main(){float age=time-launch.w,life=flight.x;gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;tone=vec4(0.);seed=look.y;dust=look.z;melt=clamp(age/life,0.,1.);if(age<0.||age>=life)return;
       float t=min(age,flight.y),k=flight.z,e=(1.-exp(-k*t))/k;vec3 p=position+launch.xyz*e;p.y-=flight.w*(t-e)/k;
       // Dust curls as it slows; grains do not.
       p+=dust*.22*age*vec3(sin(seed*40.+age*3.),.35+.35*sin(seed*70.),cos(seed*55.+age*2.6));
       float size=look.x*mix(1.,.55+1.9*sqrt(melt),dust);p.y+=size*mix(.5,.32,dust);
       vec4 view=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*view;float px=size*projectionMatrix[1][1]*pixels*.5/max(.1,-view.z);
       // A grain thinner than a pixel dims instead of flickering.
       gl_PointSize=clamp(px,1.5,420.);float seen=min(1.,px/1.5);
       float settled=1.-smoothstep(flight.y,flight.y+.35,age);
       float grain=(.55+.45*fract(seed*91.))*seen*settled*(1.-smoothstep(.75,1.,melt)),cloud=.23*smoothstep(0.,.08,age)*pow(1.-melt,1.6);
       float shade=fract(seed*17.);vec3 snow=mix(vec3(.50,.60,.80),vec3(.95,.98,1.04),mix(shade,.5+.3*shade,dust));
       snow=look.w>1.5?vec3(1.6,1.1,.5):look.w>.5?vec3(.45,1.25,.95):snow;
       tone=vec4(snow,mix(grain*smoothstep(.8,1.8,-view.z),cloud*smoothstep(1.6,4.5,-view.z),dust));}`,
    fragmentShader:`varying vec4 tone;varying float seed;varying float dust;varying float melt;
      float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
      void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.||tone.a<.004)discard;float a;vec3 c=tone.rgb;
       if(dust>.5){float n=.6*noise(p*1.7+seed*61.)+.4*noise(p*4.3+seed*23.);a=smoothstep(0.,.75,(1.-r)*(.35+n)-.16*melt);c*=.80+.26*clamp(-p.y*.6+n,0.,1.);}
       else a=1.-smoothstep(.3,.95,r+.5*noise(p*1.9+seed*50.)-.12);
       gl_FragColor=vec4(c,a*tone.a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  const powder=new T.Points(powderGeometry,powderMaterial),buffer=new T.Vector2();powder.name='ski-turn-powder';powder.frustumCulled=false;powder.visible=false;scene.add(powder);
  powder.onBeforeRender=renderer=>{powderUniforms.pixels.value=renderer.getRenderTarget()?.height||renderer.getDrawingBufferSize(buffer).y;powderMaterial.uniformsNeedUpdate=true;fresh=0;};
  const melted=new Float32Array(POWDER_LIMIT).fill(-1);
  const matrix=new T.Matrix4(),right=new T.Vector3(),forward=new T.Vector3(),up=new T.Vector3(0,1,0),scale=new T.Vector3();
  let previous=null,trackCursor=0,powderCursor=0,fresh=0,grains=0,dustDue=0,trackCount=0,lastTime=0,seed=193,budget=POWDER_LIMIT,wasAir=0,wasCrash=0,wasBoost=0,tier='',last=null;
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
  // One piece of snow leaving the running edge. right/ahead: metres from the middle of the skis; out/along/lift: m/s
  // over the snow surface. The surface falls away downhill, so the same speeds are tilted with it: snow thrown level
  // from a steep piste would otherwise climb into the sky.
  function throwSnow(from,{right,ahead,out,along,lift,dust=false,glint=0}){
    const i=powderCursor;powderCursor=(powderCursor+1)%budget;fresh=Math.min(budget,fresh+1);
    const s=Math.sin(from.yaw),c=Math.cos(from.yaw),x=from.x+c*right+s*ahead,z=from.z-s*right+c*ahead,vx=c*out+s*along,vz=-s*out+c*along;
    const life=dust?.35+random()*.5:1.5,size=dust?.2+.26*random():.011+.024*random()**3,drag=dust?3.6:.7+random()*.8,pull=dust?1.1:GRAVITY;
    origin.setXYZ(i,x,alpineHeight(x,z)+.02,z);launch.setXYZW(i,vx,lift+from.gx*vx+from.gz*vz,vz,from.time);
    // Off the surface at lift m/s, back on it after 2·lift/g; it rests there a moment and is snow again.
    const land=dust?9:Math.min(1.1,2*lift/GRAVITY);flight.setXYZW(i,dust?life:land+.35,land,drag,pull);look.setXYZW(i,size,random(),dust?1:0,glint);melted[i]=from.time+(dust?life:land+.35);
  }
  // Snow knocked out all along both skis at once: a landing or a fall.
  function burst(from,gear,{grains,dust,out,lift,along}){
    for(let i=0;i<grains+dust;i++){const side=random()<.5?-1:1,k=.35+.65*random();
     throwSnow(from,{right:side*(gear==='board'?.3:.27+.09),ahead:(random()*2-1)*(gear==='board'?1.05:.85),out:side*out*k*(i<grains?1:.6),along:along*(.6+.6*random()),lift:lift*(i<grains?.25+.75*random():.3),dust:i>=grains});}
  }
  // Snow waits here until a frame has really drawn it, so a skipped frame never loses any.
  function upload(){
    if(!fresh)return;const start=powderCursor-fresh;
    for(const a of powderParts){a.clearUpdateRanges();if(start>=0)a.addUpdateRange(start*a.itemSize,fresh*a.itemSize);a.needsUpdate=true;}
  }
  function reset(){previous=null;grains=dustDue=0;last=null;}
  const alive=()=>{let n=0;for(let i=0;i<budget;i++)if(melted[i]>lastTime)n++;return n;};
  return {
    get state(){return {trackCount,powderCount:alive(),trackCapacity:TRACK_LIMIT,powderCapacity:budget};},
    setQuality(quality){budget=powderBudget[quality]||powderBudget.medium;powderGeometry.setDrawRange(0,budget);if(powderCursor>=budget)powderCursor=0;},
    update(input){
      if(input.quality&&input.quality!==tier){tier=input.quality;this.setQuality(tier);}
      const {x,z,yaw=0,time=0,active=false,still=false}=input,dt=clamp(Number.isFinite(input.dt)?input.dt:0,0,.1),speed=clamp(input.speed||0,0,50),lean=clamp(input.lean||0,-1,1),gear=input.gear==='board'||input.gear==='snowboard'?'board':'ski';
      const course=input.course??yaw,airborne=input.air>0,skid=speed*Math.sin(course-yaw);
      if(time<lastTime){births.array.fill(-99);births.needsUpdate=true;melted.fill(-1);flight.array.fill(0);flight.clearUpdateRanges();flight.needsUpdate=true;reset();}lastTime=time;uniforms.time.value=time;
      const placed=active&&!still&&Number.isFinite(x)&&Number.isFinite(z)&&Number.isFinite(yaw)&&onSnow(x,z),riding=placed&&!airborne&&speed>.8;
      const share=budget/POWDER_LIMIT*tune.powder,from={x,z,yaw,time,gx:0,gz:0};
      if(placed){from.gx=(alpineHeight(x+.5,z)-alpineHeight(x-.5,z));from.gz=(alpineHeight(x,z+.5)-alpineHeight(x,z-.5));}
      if(placed&&wasAir&&!airborne){const power=input.impact??.4;burst(from,gear,{grains:Math.round((160+440*power)*share),dust:Math.round((12+26*power)*share),out:1.4+2.8*power,lift:1+2.3*power,along:speed*.3});}
      if(placed&&input.crash>0&&!wasCrash)burst(from,gear,{grains:Math.round(620*share),dust:Math.round(30*share),out:3.4,lift:3.6,along:speed*.35});
      const kick=riding&&input.boost>wasBoost+.2?input.boost>1?2:1:0;
      wasBoost=input.boost||0;wasAir=airborne&&placed;wasCrash=placed?input.crash||0:0;
      if(!riding)reset();
      if(!riding&&!trackCount&&!powder.visible)return;
      if(riding){
        const smear=Math.min(.7,Math.abs(Math.sin(course-yaw))*.8),press=clamp(.72+Math.abs(lean)*.28+smear*.4,0,1.1);
        const next={x,z,yaw,course,smear,press,gear},distance=previous?Math.hypot(x-previous.x,z-previous.z):0;
        if(!previous||previous.gear!==gear||distance>Math.max(3,speed*dt*3+1.2))previous=next;
        else if(distance>=SPACING){
          const count=Math.floor(distance/SPACING),start=previous,turnTo=(key,t)=>start[key]+Math.atan2(Math.sin(next[key]-start[key]),Math.cos(next[key]-start[key]))*t,mix=(key,t)=>start[key]+(next[key]-start[key])*t;let a=start;
          for(let j=1;j<=count;j++){const t=j*SPACING/distance,b={x:mix('x',t),z:mix('z',t),yaw:turnTo('yaw',t),course:turnTo('course',t),smear:mix('smear',t),press:mix('press',t),gear};if(gear==='board')stamp(a,b,0,.62,time);else for(const side of [-1,1])stamp(a,b,side*.25,.15,time);a=b;}
          previous=a;for(const attribute of [tracks.instanceMatrix,heights,ends,births,strengths])attribute.needsUpdate=true;
        }
        // One rule for every move: snow comes off as fast as the skis scrape sideways and as hard as the edge is set.
        // Straight skis only lift a trickle, a carve sheds a low fan off its loaded edge, and skis thrown across
        // the run in a drift or a stop plough up a wall.
        const side=Math.sign(skid)||1,scrape=Math.abs(skid),plough=Math.min(scrape*(input.drift?1.4:1),20),cut=Math.abs(lean)*Math.min(1,speed/14),pace=Math.min(1,speed/20);
        // Groomed snow in the middle of the run breaks into grains; the loose snow left at its sides also smokes.
        const run=skiRunAt(x,z).id,loose=clamp((Math.abs(x-skiRunCenter(z,run))/skiRunHalfWidth(z,run)-.45)/.45,0,1);
        grains=Math.min(160,grains+(60*pace+260*cut+165*plough)*dt*share);dustDue=Math.min(14,dustDue+(2*pace+16*cut+15*plough)*(.75+.8*loose)*dt*share);
        const reach=gear==='board'?1.05:.82,start=last||from,drive=Math.min(13,.7+.5*scrape+.9*cut),rise=Math.min(3.5,.5+.19*scrape+.8*cut),straight=scrape<1.2&&cut<.2;
        const shed=dust=>{
          // Spread along the ground covered since the last frame, or fast riding leaves separate clumps.
          const t=random(),at={...from,x:start.x+(x-start.x)*t,z:start.z+(z-start.z)*t},ski=gear==='board'?0:random()<.68?side*.27:-side*.27,edge=straight?(random()<.5?-1:1):side;
          // Most of it is low; a few grains go high.
          const force=.3+.7*random(),high=random();
          throwSnow(at,{right:ski+edge*(gear==='board'?.3:.09),ahead:straight?-reach*(.7+.3*random()):(random()*2-1)*reach,out:edge*drive*force*(dust?.55:1),along:speed*(.03+.05*random()),lift:rise*(dust?.3:.18+.82*high*high),dust,glint:!dust&&input.charge&&random()<.3?input.charge:0});
        };
        for(;grains>=1;grains--)shed(false);for(;dustDue>=1;dustDue--)shed(true);
        if(kick)for(let i=0;i<Math.round(110*share);i++){const edge=random()<.5?-1:1;throwSnow(from,{right:edge*.32,ahead:-reach*random(),out:edge*(1+2.4*random()),along:speed*.25,lift:.6+1.8*random(),glint:random()<.5?kick:0});}
        last={x,z};
      }
      trackCount=0;for(let i=0;i<TRACK_LIMIT;i++)if(births.getX(i)>=0&&time-births.getX(i)<LIFETIME)trackCount++;tracks.visible=trackCount>0;
      upload();let settling=false;for(let i=0;i<budget&&!settling;i++)settling=melted[i]>time;powder.visible=settling&&!still;
    }
  };
}
