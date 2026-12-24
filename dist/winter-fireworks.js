import {palaceNight} from './palace-night.js';
import {festivalLight} from './show-reflection.js';
import {createFireworkSmoke,SMOKE_LIFE} from './firework-smoke.js';
import * as T from './vendor/three.module.js';
import {createFireworkScore,fireworkConfig,fireworkRandom,fireworkPatterns} from './firework-score.js';
import {fireworkShapes} from './firework-shapes.js';
import {createCastleShow} from './castle-show.js';
const SPARKS=600,SLOTS=24;
// How a star of each shell type flies. rate: how hard air stops it, reach: how far it gets (in launch speeds),
// fall: terminal sink speed in m/s, tail: seconds of burning trail behind it. The test checks the same numbers.
export function starFlight(kind,spark=0){
 const own=spark*.618%1;
 return kind===2?{rate:1.12,reach:1.34,fall:4.7,tail:3.5}
  :kind===7?{rate:1,reach:1.1,fall:9.5,tail:.2}
  :{rate:1.3+.45*own,reach:1.57,fall:4.6,tail:{0:1.95,1:.62,3:.55,4:.95,5:.3,6:.5,8:1.05,9:.22,10:0,11:.95}[kind]??.4};
}
export function createWinterFireworks(parent,{light=null}={}){
 // One instance per star: a tapered ribbon that follows the star's own path, plus a glowing head.
 const capacity=SPARKS*SLOTS,geometry=new T.InstancedBufferGeometry(),sizes={position:3,velocity:3,timing:4,design:4,launch:3,color:3,spark:1,arc:1,motion:3},arrays={};
 for(const [name,size]of Object.entries(sizes)){arrays[name]=new Float32Array(capacity*size);geometry.setAttribute(name,new T.InstancedBufferAttribute(arrays[name],size).setUsage(T.DynamicDrawUsage));}
 {const rows=9,corner=[],index=[];for(let i=0;i<rows;i++){corner.push(i/(rows-1),-1,0,i/(rows-1),1,0);if(i<rows-1){const k=i*2;index.push(k,k+1,k+2,k+2,k+1,k+3);}}const h=rows*2;corner.push(-1,-1,1,1,-1,1,1,1,1,-1,1,1);index.push(h,h+1,h+2,h,h+2,h+3);geometry.setAttribute('corner',new T.Float32BufferAttribute(corner,3));geometry.setIndex(index);geometry.instanceCount=0;}
 const uniforms={clock:{value:0},reduced:{value:0},pixelRatio:{value:1},viewHeight:{value:900}};
 const material=new T.ShaderMaterial({uniforms,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:true,
 vertexShader:`attribute vec3 corner;attribute vec3 velocity;attribute vec4 timing;attribute vec4 design;attribute vec3 launch;attribute float spark;attribute float arc;attribute vec3 motion;uniform float clock;uniform float reduced;uniform float pixelRatio;uniform float viewHeight;
 varying vec4 vStar;varying vec3 vHot;varying vec3 vTail;varying vec4 vGrain;varying float vCool;
 float hash(float n){return fract(sin(n)*43758.5453);}
 vec3 rise(float age){float u=clamp(age/timing.z,0.,1.);
  if(arc!=0.){vec3 p=mix(launch,position,u);p.y+=arc>0.?4.*arc*u*(1.-u):(position.y-launch.y)*u*(1.-u);return p;}
  // Shells leave fast, lose speed all the way up and hang for a moment before the break.
  vec3 p=mix(launch,position,vec3(u,2.*u-u*u,u));p.x+=sin(u*3.141593)*design.w*8.;p.z+=sin(u*3.141593)*3.;return p;}
 vec3 star(float t){float kind=design.x,open=1.-exp(-t*motion.x);vec3 p=position;
  if(kind>8.5&&kind<9.5){p+=velocity*(1.-exp(-t*2.4));p.y-=max(0.,t-2.)*.8;return p;}
  if(kind>10.5){// Crossette: seven comets fly out together, then each one breaks into its own small burst.
   float t1=min(t,.8),t2=max(0.,t-.8),m=floor(spark/7.),a2=6.2831853*fract(m*.569840291),y2=1.-2.*fract(m*.7548776662+.5),r2=sqrt(max(0.,1.-y2*y2));
   p+=velocity*((1.-exp(-t1*.9))/.9)+vec3(cos(a2)*r2,y2,sin(a2)*r2)*12.*design.y*((1.-exp(-t2*1.9))/1.9);p.y-=.5*t1*t1+1.3*t2*t2;return p;}
  p+=velocity*(motion.y*open+(kind>6.5&&kind<7.5?0.:timing.w*(kind>7.5?.9:.58)));
  p.y-=motion.z*(t-open/motion.x);p.x+=design.w*t+sin(t*.8+spark*.1)*t*.1;return p;}
 void main(){
  float kind=design.x,age=clock-timing.x,flight=timing.z,t=age-flight-timing.w,life=design.z,tail=timing.y,alpha=0.,thick=1.,glowSize=1.,flash=0.,grain=0.;vec3 hot=color,trail=color,p0,p1,at;
  float u=corner.z>.5?0.:corner.x;
  if(age>=0.&&age<flight){
   if(spark<.5&&kind<9.5||spark<.5&&kind>10.5||kind>9.5&&kind<10.5&&spark<.5){// The climbing shell: a bright head on a long gold tail.
    tail=min(arc!=0.?.8:.62,age);float a=age-u*tail;at=rise(a);p0=rise(a-.02);p1=rise(a+.02);alpha=.9*(1.-.35*smoothstep(.75,1.,age/flight));thick=1.1;glowSize=.6;hot=mix(color,vec3(1.,.9,.68),.7);trail=vec3(1.,.58,.22);grain=.75;}
   else if(spark<26.){// Embers shed on the way up.
    float born=hash(spark*7.7+timing.x)*flight*.96,e=age-born,span=.45+.5*hash(spark*3.1);if(e>0.&&e<span){vec3 q=rise(born),v=vec3(hash(spark*1.3)-.5,-.4,hash(spark*5.9)-.5)*5.;tail=min(.1,e);float a=e-u*tail;at=q+v*a-vec3(0.,4.*a*a,0.);p0=at-v*.02;p1=at+v*.02;alpha=.5*(1.-e/span);thick=.6;glowSize=.55;hot=vec3(1.,.62,.26);trail=hot;}}
  }else if(kind>9.5&&kind<10.5&&age>=flight){// Lettering: one clock and one brightness for the whole phrase, then it scatters.
   float s=age-flight,open=1.-pow(1.-clamp(s/.55,0.,1.),3.),spread=max(0.,s-.65),fall=max(0.,s-.45),angle=spark*2.399963;
   at=position+velocity*open+vec3(cos(angle)*(5.+mod(spark,7.)),sin(angle)*1.8,sin(spark*1.7)*3.)*spread;at.y-=4.8*fall*fall;p0=at;p1=at+vec3(.1);if(s<life)alpha=smoothstep(0.,.08,s)*(1.-smoothstep(.9,life,s));glowSize=1.5;thick=0.;
  }else if(t>=0.&&t<life){
   float lifeU=t/life,own=hash(spark*12.9898+timing.x);bool willow=kind>1.5&&kind<2.5;
   tail=min(tail,t);float a=t-u*tail;at=star(a);p0=star(max(0.,a-.015));p1=star(a+.015);
   // Brightness: a hard flash of ignition, full burn, then every star dies on its own schedule.
   float ignition=exp(-t*5.5),dying=smoothstep(willow?.76:.6,willow?1.:.97,lifeU+(own-.5)*.22);
   alpha=smoothstep(0.,.11,t)*(1.-dying)*(1.+.7*ignition);
   // Hundreds of stars share a few pixels just after the break. Each gives less light and a smaller halo until they
   // spread, so a young shell is a ball of its own colour rather than a white hole.
   float apart=kind>6.5&&kind<7.5?.16:kind>4.5&&kind<5.5?.5:.10+.90*smoothstep(.05,1.25,t);alpha*=mix(apart,1.,.06);glowSize=.42+.58*apart;
   float shellRand=hash(timing.x*12.9898);
   // About half of the peony, ring and double shells change colour together in mid-air.
   if((kind<1.5||(kind>2.5&&kind<3.5)||(kind>7.5&&kind<8.5))&&shellRand>.5)hot=mix(color,color.b>color.r?vec3(1.,.80,.46):vec3(.70,.88,1.),smoothstep(.34,.44,lifeU));
   // Salt colours burn in the head; what it leaves behind is glowing charcoal.
   trail=mix(hot,vec3(1.,.46,.14),willow?.75:kind<.5?.62:.22);
   if(willow)hot=mix(hot,vec3(1.,.66,.27),.6);
   hot=mix(hot,vec3(1.,.96,.88),clamp(ignition*.35,0.,1.));hot=mix(hot,vec3(1.,.36,.10),smoothstep(.72,1.,lifeU)*(willow?.5:.5));
   grain=willow?1.:kind<.5?.8:kind>3.5&&kind<4.5?.9:.25;
   if(willow)alpha*=.72;
   if(kind>3.5&&kind<4.5&&reduced<.5)alpha*=.35+.9*step(.45,hash(spark*11.7+floor(clock*16.)*3.1));
   if(kind>10.5&&t>.8)hot=mix(hot,vec3(1.,.96,.86),exp(-(t-.8)*7.)*.85);
   // Chrysanthemum and glitter shells end in a crackle: tiny late pops thrown off the dying stars.
   if((kind<.5||(kind>3.5&&kind<4.5))&&reduced<.5&&own>.45){float late=smoothstep(.5,.6,lifeU)*(1.-smoothstep(.9,1.,lifeU)),beat=floor(clock*14.+own*9.),pop=step(.72,hash(spark*91.7+beat*7.31));
    if(corner.z>.5&&late>0.){at+=(vec3(hash(beat+spark),hash(beat*1.7+spark),hash(beat*2.3+spark))-.5)*5.*late;alpha=mix(alpha,pop*1.5,late);hot=mix(hot,vec3(1.,.94,.78),late);}}
   // The break itself: one soft burst of light at the shell centre, gone in half a second. It swells over
   // a tenth of a second or so: seven shells of a volley break on the same beat, and an instant flash reads as a flicker.
   if(spark<.5&&corner.z>.5&&kind!=7.){flash=(1.-reduced)*exp(-t*5.2)*smoothstep(0.,.16,t);if(t<1.){at=position;alpha=flash*.36;hot=mix(color,vec3(1.,.93,.80),.62);}else flash=0.;}
  }
  alpha*=mix(1.,.38,reduced);if(alpha<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec4 eye=modelViewMatrix*vec4(at,1.);float pixel=-eye.z*2./(projectionMatrix[1][1]*viewHeight);// metres covered by one pixel here
  if(corner.z>.5){float radius=flash>0.?(26.+16.*(1.-exp(-t*7.)))*design.y:max(1.02*design.y,4.2*pixelRatio*pixel)*glowSize;eye.xy+=corner.xy*radius;}
  else{if(tail<.004||thick==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec3 way=(modelViewMatrix*vec4(p1-p0,0.)).xyz,side=cross(way,eye.xyz);float len=length(side);side=len>1e-5?side/len:vec3(1.,0.,0.);
   float metres=.17*design.y*thick*(1.-.6*u),floor_=.62*pixelRatio*pixel;alpha*=mix(1.,metres/floor_,step(metres,floor_)*.6);eye.xyz+=side*corner.y*max(metres,floor_)*1.7;}
  vCool=tail*(kind>1.5&&kind<2.5?.66:1.15);
  vStar=vec4(corner.x,corner.y,corner.z>.5?(flash>0.?2.:1.):0.,alpha);vHot=hot;vTail=trail;
  // Grains stay where they were shed while the head flies on, so the tail glitters instead of sliding along.
  vGrain=vec4((clock-u*tail)*(kind>1.5&&kind<2.5?34.:46.),spark,grain,clock);
  gl_Position=projectionMatrix*eye;}`,
 fragmentShader:`uniform float reduced;varying vec4 vStar;varying vec3 vHot;varying vec3 vTail;varying vec4 vGrain;varying float vCool;
 float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 void main(){vec3 c;float a;
  if(vStar.z>1.5){float q=dot(vStar.xy,vStar.xy);if(q>1.)discard;a=(exp(-q*30.)*1.5+exp(-q*7.)*.26)*(1.-q)*(1.-q);c=mix(vHot,vec3(1.),exp(-q*30.)*.7);}
  else if(vStar.z>.5){float q=dot(vStar.xy,vStar.xy);if(q>1.)discard;// The halo carries the salt colour, the core goes white-hot: brightness reads as glow, not as a paler star.
   float core=exp(-q*46.),halo=exp(-q*5.2);a=(core*1.9+exp(-q*15.)*.5+halo*.12)*(1.-q);c=mix(vHot*vHot*1.25+vHot*.12,vec3(1.,.97,.90),core*.62);}
  else{float u=clamp(vStar.x,0.,1.),cell=floor(vGrain.x),bit=hash(vec2(cell,vGrain.y)),lit=step(.52,bit)*(reduced>.5?.8:.45+1.5*hash(vec2(cell+floor(vGrain.w*15.),vGrain.y+3.)));
   float broken=vGrain.z*smoothstep(.10,.5,u);a=exp(-vStar.y*vStar.y*3.2)*(1.-u)*exp(-u*vCool)*mix(1.,lit*1.5,broken)*.62;c=mix(vHot*vHot*.8+vHot*.2,vTail,smoothstep(0.,.3,u))*mix(1.,.6,u);}
  a*=vStar.w;if(a<.0006)discard;gl_FragColor=vec4(c*3.4,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const points=new T.Mesh(geometry,material),viewport=new T.Vector4();points.name='winter-firework-shells';points.frustumCulled=false;points.visible=false;points.raycast=()=>{};points.renderOrder=3;points.onBeforeRender=renderer=>{uniforms.viewHeight.value=renderer.getCurrentViewport(viewport).w;};parent.add(points);const smoke=createFireworkSmoke(points,uniforms.clock);
 const castle=createCastleShow(parent);
 const flashColor=new T.Color(),white=new T.Color('#fff4dc'),tint=new T.Color(),contrast=new T.Color();let show=null,score=[],shellColors=[],previousAge=null,quality='high',active=false,key='',preparedSeed=0,packedAge=-Infinity,nextPackAt=-Infinity,packedCount=0;
 // Kamuro: every other finale chrysanthemum and a third of the others open as a golden weeping willow.
 const isKamuro=(shell,index,seed)=>shell.pattern==='chrysanthemum'&&(shell.finale?index%2===0:(index*7+(seed>>>4))%3===1);
 function prepare(seed,musicId,local){score=local?palaceNight():createFireworkScore(seed,musicId);shellColors=score.map((s,i)=>new T.Color(isKamuro(s,i,seed)?'#ffbe62':s.color));preparedSeed=seed;key='';}
 function pack(age,count){
  // Particle motion stays on the GPU. Revisit the score only at a shell birth,
  // expiry, quality change or clock seek, rather than allocating lists at 60 Hz.
  if(key&&count===packedCount&&age>=packedAge&&age<nextPackAt)return;
  packedAge=age;packedCount=count;nextPackAt=Infinity;
  const visible=[];for(let i=0;i<score.length;i++){const s=score[i],end=s.at+s.flight+Math.max(s.life,6)+.15;if(age<s.at)nextPackAt=Math.min(nextPackAt,s.at);else if(age<end){visible.push(i);nextPackAt=Math.min(nextPackAt,end);}}
  const haze=[];for(let i=0;i<score.length;i++){const s=score[i],end=s.at+s.flight+SMOKE_LIFE;if(age>=s.at&&age<end){haze.push(i);nextPackAt=Math.min(nextPackAt,end);}}
  const next=visible.join(',')+'/'+haze.join(',')+':'+count;if(next===key)return;key=next;let n=0;
  const live=visible.slice(-SLOTS);smoke.pack(haze.map(i=>({shell:score[i],color:shellColors[i]})));
  for(const index of live){
   const shell=score[index],random=fireworkRandom((preparedSeed+Math.imul(index+1,2654435761))>>>0);
   const shape=fireworkShapes[shell.pattern],shellCount=shape?Math.max(216,shape.length):count;
   // Each shell picks one of three looks from its index and the shared seed, so every viewer sees the same variety.
   const variant=(index*7+(preparedSeed>>>4))%3,shellScale=.8+((index*37+(preparedSeed>>>7))%29)/29*.68;contrast.set(shellColors[index].r>shellColors[index].b*1.15?'#a6dcff':'#ffcd86');
   for(let spark=0;spark<shellCount;spark++){
    const sample=(spark*73)%SPARKS,a=sample*2.399963,y=1-2*(sample+.5)/SPARKS,r=Math.sqrt(1-y*y),speed=(19+random()*5)*shell.size*shellScale;let vx=Math.cos(a)*r,vy=y,vz=Math.sin(a)*r;
    if(shell.pattern==='ring'){const theta=sample/SPARKS*Math.PI*2,ring=sample%2?.85:1.12;vx=Math.cos(theta)*ring;vy=Math.sin(theta)*Math.cos(shell.tilt)*ring;vz=Math.sin(theta)*Math.sin(shell.tilt)*ring;}
    // Snow crystal: six spines with two pairs of side branches, flat towards the plaza so the shape reads.
    if(shell.pattern==='star'){const arm=sample%6,u=((sample*37)%60)/60,armA=arm*Math.PI/3+Math.PI/2;let bx=Math.cos(armA),by=Math.sin(armA);
     if(u<.55){const rho=.12+u/.55*.88;bx*=rho;by*=rho;}else{const outer=u>=.78,f=(u-(outer?.78:.55))/(outer?.22:.23),base=outer?.72:.45,len=(outer?.2:.3)*f,side=armA+(Math.floor(sample/60)%2?1:-1)*Math.PI/3;bx=bx*base+Math.cos(side)*len;by=by*base+Math.sin(side)*len;}
     vx=bx;vy=by;vz=0;}
    const kamuro=isKamuro(shell,index,preparedSeed);
    if(shell.pattern==='willow')vy=vy*.72+.2;if(kamuro)vy=vy*.8+.16;
    if(shell.pattern==='fountain'){vx*=.5;vz*=.45;vy=.6+random()*.85;}
    if(shell.pattern==='comet'){vx*=.18;vy*=.18;vz*=.18;}
    if(shell.pattern==='wheel'){const c=spark%7,cy=1-2*(c+.5)/7,cr=Math.sqrt(1-cy*cy),ca=c*2.399963+shell.tilt;vx=Math.cos(ca)*cr*2;vy=cy*2;vz=Math.sin(ca)*cr*2;}
    if(shell.pattern==='double'&&spark%3===0){vx*=.65;vy*=.65;vz*=.65;}
    if(shell.pattern==='peony'){const radius=spark%4===0?.48+random()*.12:.85+random()*.15;vx*=radius;vy*=radius;vz*=radius;}
    // Saturn: a tilted ring around a small coloured core.
    const core=shell.pattern==='ring'&&variant===1&&spark%3===0;if(core){vx=Math.cos(a)*r*.4;vy=y*.4;vz=Math.sin(a)*r*.4;}
    if(shape){const point=shape[Math.floor(spark/shellCount*shape.length)];vx=point[0];vy=point[1];vz=0;}
    const life=shell.pattern==='message'?shell.life:(kamuro?Math.min(5.6,shell.life*1.3):shell.life)*(.88+random()*.12);tint.copy(shellColors[index]).lerp(white,shell.pattern==='wheel'&&spark%3===0?.72:shell.pattern==='star'?.42:spark%11===0?.34:.12);if(kamuro)tint.set(spark%5===0?'#ffe3a6':'#ffbe62');
    // Pistil: a pale inner flower on short thin rays, the way layered warimono shells open.
    const pistil=shell.pattern==='chrysanthemum'&&!kamuro&&!shell.motif&&spark%5===0;if(pistil){vx*=.44;vy*=.44;vz*=.44;}
    // Half-and-half chrysanthemums split their colour across a tilted plane; two-tone rings colour the inner band.
    const split=shell.pattern==='chrysanthemum'&&variant===2&&!kamuro&&vx*Math.cos(shell.tilt)+vy*Math.sin(shell.tilt)>0;
    if(split||(shell.pattern==='ring'&&variant===2&&sample%2===0)||core||(shell.pattern==='double'&&spark%3===0)||(shell.pattern==='peony'&&variant===1&&spark%4===0))tint.copy(contrast);else if(shell.pattern==='peony'&&variant===2&&spark%4===0)tint.set('#ffd98a');else if(pistil)tint.copy(contrast).lerp(white,.62);
    // Gradient peony: the colour runs from the shell colour at the bottom to its contrast at the top.
    else if(shell.pattern==='peony'&&variant===0&&!shell.fan)tint.lerp(contrast,(y+1)*.42);
    if(shell.motif==='lotus'){
     const u=2*Math.PI*sample/SPARKS,petal=.72+.25*Math.cos(8*u),inner=spark%3===0;
     const radius=inner?.43+.14*Math.sin(8*u):petal;
     vx=radius*Math.cos(u);vy=radius*Math.sin(u);vz=.09*y;
     if(inner)tint.copy(white);
    }else if(shell.motif==='orbit'){
     const u=2*Math.PI*sample/SPARKS,spin=spark%2===0?1:-1;
     vx=.91*Math.cos(u);vy=.51*Math.sin(u)+spin*.44*Math.cos(u);vz=.34*Math.sin(u);
     if(spin===1)tint.copy(white);
    }
    const k=n*3,j=n*4,kind=kamuro?2:fireworkPatterns.indexOf(shell.pattern),fly=starFlight(kind,spark),shapeSpeed=shape?(shell.pattern==='message'?25:19)*shell.size:speed;
    arrays.position.set([shell.x,shell.y+shell.height,shell.z],k);arrays.launch.set([shell.launchX,shell.y,shell.launchZ],k);arrays.velocity.set([vx*shapeSpeed,vy*shapeSpeed,vz*shapeSpeed],k);arrays.color.set([tint.r,tint.g,tint.b],k);arrays.motion.set([fly.rate,fly.reach,fly.fall],k);
    arrays.timing.set([shell.at,fly.tail*(shell.fan?1.5:1)*(.75+.5*((spark*.755)%1)),shell.flight,shell.pattern==='heart'?spark/shellCount*.65:shell.pattern==='fountain'?random()*.9:shell.pattern==='double'&&spark%3===0?.65:shell.pattern==='glitter'&&spark%3===0?.55:0],j);
    arrays.design.set([kind,.8+random()*.45,life,shell.wind],j);arrays.spark[n]=spark;arrays.arc[n]=shell.arcHeight||(shell.fan?-1:0);n++;
   }
  }
  for(const name in arrays){const a=geometry.attributes[name];a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}geometry.instanceCount=n;
 }
 
 function setShow(next,privateScore=false){

  if(!next){show=null;previousAge=null;return;}
  if(show){if(next.id===show.id&&((next.revision||1)<(show.revision||1)||show.state==='stopped'&&(next.revision||1)<=(show.revision||1)))return;if(next.id!==show.id&&next.startsAt<=show.startsAt)return;}
  if(next.id!==show?.id){prepare(next.seed,next.musicId,privateScore);previousAge=null;}show=next;
 }
 // The three shells that light the palace most right now. A soft attack and long release keep the walls from flickering.
 const lit=Array.from({length:3},()=>({energy:0}));
 function strongestBursts(age){
  for(const b of lit)b.energy=0;
  for(let i=0;i<score.length;i++){const s=score[i],t=age-s.at-s.flight;if(t<0||t>3)continue;const energy=Math.min(1,t/.14)*Math.exp(-t*1.55)*Math.min(1.25,s.size)*(s.fan?.4:.85);
   let slot=lit[0];for(const b of lit)if(b.energy<slot.energy)slot=b;if(energy<=slot.energy)continue;const c=shellColors[i];slot.x=s.x;slot.y=s.y+s.height;slot.z=s.z;slot.r=c.r;slot.g=c.g;slot.b=c.b;slot.energy=energy;}
  return lit;
 }
 function update(now,{still=false,reduceFlash=false,interior=false,listener=null,pixelRatio=1}={}){
  const age=show?(now-show.startsAt)/1000:-1,duration=show?.endsAt===undefined?fireworkConfig.duration:(show.endsAt-show.startsAt)/1000;active=!!show&&['scheduled','playing'].includes(show.state)&&age>=0&&age<duration&&!interior;
  const soften=still||reduceFlash;points.visible=active;castle.update(age,{active,still:soften,quality,musicId:show?.musicId,duration,bursts:active&&!soften?strongestBursts(age):null});
  festivalLight.value.setRGB(0,0,0);
  if(!active){geometry.instanceCount=0;key='';previousAge=age;return;}
  uniforms.clock.value=age;uniforms.reduced.value=soften?1:0;uniforms.pixelRatio.value=Math.min(2,pixelRatio);smoke.update(age,score,shellColors,{puffs:soften||quality==='low'?0:quality==='medium'?2:4});pack(age,soften?48:quality==='low'?120:quality==='medium'?300:SPARKS);
  if(light&&!soften&&listener){let weight=0;flashColor.setRGB(0,0,0);for(let i=0;i<score.length;i++){const shell=score[i],t=age-shell.at-shell.flight;if(t<0||t>shell.life)continue;const distance=Math.hypot(listener.x-shell.x,listener.y-shell.y-shell.height,listener.z-shell.z),energy=Math.sin(Math.min(1,t/.24)*Math.PI/2)*(Math.exp(-t*2.6)*.62+.13*shell.size*(1-t/shell.life))/(1+(distance/230)**2);weight+=energy;flashColor.r+=shellColors[i].r*energy;flashColor.g+=shellColors[i].g*energy;flashColor.b+=shellColors[i].b*energy;}if(weight>0){flashColor.multiplyScalar(1/weight).lerp(white,.5);/* A shell's core burns near white, so snow and water warm up without turning brown. */if(quality!=='low')festivalLight.value.copy(flashColor).multiplyScalar(1.05*(1-Math.exp(-weight*1.1))/* a volley warms the snow, it does not bleach it */);light.color.lerp(flashColor,Math.min(.55,weight));light.intensity+=.7*(1-Math.exp(-weight*1.2));}}
  if(listener&&previousAge!==null&&age>=previousAge&&age-previousAge<.5&&!soften)for(const shell of score){if(age<shell.at||previousAge>shell.at+shell.flight+3)continue;const distance=Math.hypot(listener.x-shell.x,listener.y-(shell.y+shell.height),listener.z-shell.z),delay=Math.min(.18,distance/900),gain=Math.min(.6,.9/(1+(distance/200)**2))*(shell.fan?.55:1);if(distance>450)continue;const burst=shell.at+shell.flight+delay,glitter=burst+1.6;if(previousAge<shell.at&&age>=shell.at)globalThis.window?.labAudio?.effect('firework-launch',{gain});if(previousAge<burst&&age>=burst)globalThis.window?.labAudio?.effect('firework-burst',{gain});if(previousAge<glitter&&age>=glitter)globalThis.window?.labAudio?.effect('firework-glitter',{gain});}
  previousAge=age;
 }
 return{root:points,castle,setShow,update,setQuality(q){quality=q;key='';},get active(){return active;},dispose(){festivalLight.value.setRGB(0,0,0);smoke.dispose();geometry.dispose();material.dispose();castle.dispose();points.removeFromParent();show=null;score=[];}};
}
