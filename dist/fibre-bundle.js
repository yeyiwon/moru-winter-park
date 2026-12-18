import * as T from './vendor/three.module.js';
// Local +Y follows the normal. The extra strands share an anchor, not the same tip.
// Frame-independent variation stays in object space. No alpha sorting or dither.
export function fibreBundle(fine=false,remote=false){
 const pos=[],uv=[],normal=[],index=[],steps=fine?7:5,count=remote?4:fine?5:2;
 for(let i=0;i<count;i++){
  const base=pos.length/3,angle=i*2.399963,dx=Math.cos(angle),dz=Math.sin(angle);
  const curl=.5+.5*Math.cos(i*2.14),length=.75+.31*((i*.618+.09)%1);
  for(let j=0;j<=steps;j++){
   const t=j/steps;
   const radius=(remote?.006:fine?.00225:.00365)*(1-t)**.82+.00006;
   const spread=(fine?.016:.014)*(.6+.45*curl);
   const drift=spread*t*(1.6-t)+t*t*.004;
   const sway=.0057*Math.sin(10*t+i)*t;
   for(const sign of [-1,1]){
    pos.push(dx*drift-dz*(sway+radius*sign),t*length,dz*drift+dx*(sway+radius*sign));
    uv.push(t,i/count);normal.push(0,1,0);
   }
   if(j<steps){const a=base+j*2;index.push(a,a+1,a+2,a+1,a+3,a+2)}
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);return geo;
}
