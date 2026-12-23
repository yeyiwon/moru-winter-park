import * as T from './vendor/three.module.js';
import {merge,tube,sphere} from './character-accessories.js';
import {bodySurface,bodyDepth} from './wear-fit.js';
// Modelled winter wear. Every builder returns one mesh with two material slots (cloth, trim), shared by
// all colourways and all characters. Hats use a unit rim at the origin and are placed by wear-fit.js.
const TAU=Math.PI*2;
// A revolved cloth surface whose radius may vary with the angle, so ribs and quilting are real relief.
function turned(profile,columns,relief=()=>0,{from=0,to=TAU}={}){
 const position=[],uv=[],index=[],rows=profile.length-1;
 for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
  const a=from+(to-from)*j/columns,[r,y]=typeof profile[i]==='function'?profile[i](a):profile[i],d=r>.02?relief(a,i/rows,r):0;
  position.push(Math.sin(a)*(r+d),y,Math.cos(a)*(r+d));uv.push(j/columns,i/rows);
  if(i<rows&&j<columns){const n=i*(columns+1)+j;index.push(n,n+1,n+columns+1,n+1,n+columns+2,n+columns+1);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
 // Weld the lighting across the seam.
 if(to-from>=TAU-.001){const n=g.attributes.normal;for(let i=0;i<=rows;i++){const p=i*(columns+1),q=p+columns,v=new T.Vector3(n.getX(p)+n.getX(q),n.getY(p)+n.getY(q),n.getZ(p)+n.getZ(q)).normalize();n.setXYZ(p,v.x,v.y,v.z);n.setXYZ(q,v.x,v.y,v.z);}}
 return g;
}
const curl=(a,y,k)=>Math.sin(a*23+y*k)*Math.cos(a*17-y*k*1.3)+.6*Math.sin(a*41+y*k*2.1);
// Boucle surface for sherpa and fur trims.
function fuzzy(g,amount){const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=amount*(Math.sin(x*37+z*21)*Math.sin(y*43+x*13)+.7*Math.sin(z*51-y*29));p.setXYZ(i,x+n.getX(i)*d,y+n.getY(i)*d,z+n.getZ(i)*d);}g.computeVertexNormals();return g;}
const dome=(steps,height,wide=1.05)=>Array.from({length:steps+1},(_,i)=>{const t=i/steps*Math.PI/2;return[wide*Math.cos(t)**.72,height*Math.sin(t)];});
function beanie(add,columns){
 const rib=(a,t,r)=>.022*Math.cos(a*36)*Math.min(1,r*1.6);
 add(turned(dome(16,1.05),columns*2,rib));
 // The turned-up cuff is a second layer standing outside the crown.
 add(turned([[.98,-.05],[1.06,-.07],[1.12,-.03],[1.135,.08],[1.12,.2],[1.07,.235],[1.02,.2]],columns*2,(a,t)=>.024*Math.cos(a*36)*Math.sin(t*Math.PI)),1);
}
function trapper(add,columns){
 add(turned(dome(12,.92),columns,(a,t)=>-.03*Math.abs(Math.cos(a*2))**14*(1-t)));
 // Fur-lined front flap and rolled back, thick enough to read from the side.
 add(fuzzy(turned([[1,-.1],[1.12,-.12],[1.2,0],[1.2,.2],[1.12,.33],[1.02,.32]],columns*2,a=>.05*Math.max(0,Math.cos(a))),.022),1);
 for(const side of [-1,1]){
  add(sphere([side*1.17,-.36,-.06],[.13,.42,.34],32));
  add(fuzzy(sphere([side*1.13,-.38,-.06],[.14,.46,.4],40),.016),1);
 }
}
function bucket(add,columns){
 add(fuzzy(turned([[1.3,-.3],[1.36,-.28],[1.33,-.22],[1.14,-.05],[1.05,.06],[1.05,.34],[1.0,.58],[.84,.71],[.5,.78],[0,.8]],columns*2,(a,t,r)=>.012*curl(a,t,30)),.016));
 add(turned([[1.05,-.04],[1.1,-.02],[1.1,.1],[1.05,.12]],columns),1);
}
function band(add,columns){
 add(turned([[1.0,-.02],[1.06,0],[1.06,.12],[1.0,.25],[.92,.34],[.86,.33]],columns*2,a=>.016*Math.cos(a*44)));
 add(turned([[1.075,.1],[1.085,.12],[1.055,.17],[1.04,.17]],columns),1);
}
function muff(add,columns,remote){
 // The band runs just outside the pressed pile; cups meet it at the cheeks.
 const arc=[];for(let i=0;i<=32;i++){const a=i/32*Math.PI;arc.push([Math.cos(a)*.8,.12+Math.sin(a)*.69,-.04]);}
 add(tube(arc,.034,32,8),1);
 for(const side of [-1,1]){add(fuzzy(sphere([side*.8,.12,-.04],[.15,.225,.21],remote?24:56),.004));add(sphere([side*.72,.12,-.04],[.1,.17,.16],16),1);}
}
// The scarf keeps the authored collar line; tails hang in front of the coat with a fringe.
function wrap(add,columns,remote){
 const rows=remote?48:96,rib=(x,k)=>x*(1+k);
 for(const [r,y,thick,slot]of [[.745,-.13,.098,0],[.715,-.055,.07,0]]){
  const path=new T.CatmullRomCurve3(Array.from({length:24},(_,i)=>{const a=i/24*TAU,front=(Math.cos(a)+1)/2;return new T.Vector3(Math.sin(a)*r,y-front*.15,Math.cos(a)*r*bodyDepth);}),true);
  const g=new T.TubeGeometry(path,rows*2,thick,10,true),p=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),d=.007*Math.cos(a*58);p.setXYZ(i,p.getX(i)+n.getX(i)*d,p.getY(i)+n.getY(i)*d,p.getZ(i)+n.getZ(i)*d);}g.computeVertexNormals();add(g,slot);
 }
 for(const [x,length,lean]of [[-.24,.34,-.1],[-.07,.26,.1]]){
  const g=new T.BoxGeometry(.17,length,.05,6,10,2),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const v=.5-p.getY(i)/length,px=p.getX(i),y=-.3-v*length;p.setXYZ(i,x+px*(1+.12*v)+lean*v*.4,y,bodySurface(Math.max(-.66,y))*bodyDepth*Math.sqrt(Math.max(.2,1-(x/.74)**2))+.15+p.getZ(i)+.012*Math.sin(px*110));}g.computeVertexNormals();add(g);
  const y=-.3-length,z=bodySurface(Math.max(-.62,y))*bodyDepth*Math.sqrt(Math.max(.2,1-(x/.74)**2))+.15;
  add(new T.BoxGeometry(.185,.028,.062).translate(x+lean*.34,y+.05,z),1);
  for(let i=0;i<6;i++){const fx=x+lean*.4+(i/5-.5)*.17;add(tube([[fx,y+.01,z],[fx+.004*(i%2?1:-1),y-.06,z+.006]],.0085,3,4),1);}
 }
 add(sphere([-.16,-.265,.75],[.115,.085,.075]));
}
function cowl(add,columns){
 const line=(r,y,drop=.15)=>a=>[r,y-(Math.cos(a)+1)/2*drop];
 const relief=(a,t)=>.017*Math.cos(a*40)+.012*Math.cos(t*34);
 const g=turned([line(.7,.05),line(.79,.045),line(.845,-.02),line(.86,-.1),line(.845,-.185),line(.78,-.235),line(.68,-.24)],columns*2,relief);g.scale(1,1,bodyDepth+.02);add(g);
}
// Outerwear follows the body from a collar line that dips in front, below the face.
const collar=a=>-.065-.125*Math.cos(a);
function shell(columns,rows,lift,bottom=-.655,relief,range){
 const profile=Array.from({length:rows+1},(_,i)=>a=>{const v=i/rows,y=collar(a)+(bottom-collar(a))*v;return[bodySurface(Math.max(-.6,y))+lift(v),y];});
 const g=turned(profile,columns,relief,range);g.scale(1,1,bodyDepth+.02);return g;
}
const hem=(add,columns,r,y,h,slot=1,ribs=48)=>{const g=turned([[r-.03,y+h],[r+.012,y+h*.8],[r+.018,y+h*.3],[r-.02,y]],columns*2,a=>.008*Math.cos(a*ribs));g.scale(1,1,bodyDepth+.02);add(g,slot);};
const neckRoll=(add,columns,r,thick,slot=1,ribs=52)=>{const path=new T.CatmullRomCurve3(Array.from({length:24},(_,i)=>{const a=i/24*TAU,y=collar(a)+.01;return new T.Vector3(Math.sin(a)*(bodySurface(y)+r),y,Math.cos(a)*(bodySurface(y)+r)*(bodyDepth+.02));}),true),g=new T.TubeGeometry(path,columns*2,thick,8,true),p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const d=.006*Math.cos(Math.atan2(p.getX(i),p.getZ(i))*ribs);p.setXYZ(i,p.getX(i)+n.getX(i)*d,p.getY(i)+n.getY(i)*d,p.getZ(i)+n.getZ(i)*d);}g.computeVertexNormals();add(g,slot);};
const frontLine=(offset,from=-.2,to=-.62)=>Array.from({length:12},(_,i)=>{const y=from+(to-from)*i/11;return[offset,y,(bodySurface(Math.max(-.6,y))+.125)*(bodyDepth+.02)];});
function puffer(add,columns,remote){
 // Five quilted baffles; each swells between stitch lines and wrinkles slightly.
 add(shell(columns*2,remote?24:44,v=>.045+.062*Math.abs(Math.sin(v*Math.PI*5))**.55,-.655,(a,t)=>.007*Math.sin(a*19+Math.floor(t*5)*2.1)*Math.abs(Math.sin(t*Math.PI*5))));
 neckRoll(add,columns,.075,.07,1,0);
 add(tube(frontLine(0),.017,24,6),1);add(sphere([0,-.235,.735],[.025,.04,.02],10),1);
 hem(add,columns,bodySurface(-.6)+.075,-.675,.06,1,60);
}
function knitwear(add,columns,remote){
 // Two cable columns in front and behind, plain ribs elsewhere.
 const cable=(a,t)=>{const s=Math.min(Math.abs(Math.abs(a>Math.PI?a-TAU:a)-.42),Math.abs(Math.abs(a>Math.PI?a-TAU:a)-2.7)),twist=Math.sin(t*26+Math.sign(Math.sin(a))*s*22);return s<.13?.02+.012*twist:.006*Math.cos(a*70);};
 add(shell(columns*3,remote?18:36,()=>.055,-.64,cable));
 neckRoll(add,columns,.05,.062);hem(add,columns,bodySurface(-.6)+.05,-.672,.075);
}
function cape(add,columns){
 const range={from:1.12,to:TAU-1.12};
 add(shell(columns,20,v=>.1+.17*v*v,-.68,(a,t)=>.02*Math.sin(a*11)*t,range));
 neckRoll(add,columns,.06,.065,1,0);
 const edge=[];for(let i=0;i<=40;i++){const a=range.from+(range.to-range.from)*i/40,r=bodySurface(-.6)+.27+.02*Math.sin(a*11);edge.push([Math.sin(a)*r,-.68,Math.cos(a)*r*(bodyDepth+.02)]);}add(fuzzy(new T.TubeGeometry(new T.CatmullRomCurve3(edge.map(p=>new T.Vector3(...p))),60,.045,8,false),.012),1);
 add(sphere([0,-.2,.745],[.05,.05,.03]),1);
}
const builders={beanie,trapper,bucket,band,muff,wrap,cowl,puffer,knitwear,cape};
export const isGarment=type=>Object.hasOwn(builders,type);
export function garmentGeometry(type,remote=false){
 const parts=[];builders[type]((geometry,material=0)=>parts.push({geometry,material}),remote?40:72,remote);
 // Two slots always exist, so a colourway maps to the same paints for every type.
 return merge(parts);
}
// Sleeves share the arm transform: +y runs from the shoulder to the hand in a .43 long capsule.
export function sleeveGeometry(){
 const cloth=turned([[.1,-.22],[.135,-.17],[.142,-.05],[.14,.05],[.13,.075]],28),cuff=turned([[.118,.06],[.138,.066],[.14,.1],[.122,.112],[.108,.108]],36,a=>.005*Math.cos(a*18));
 return merge([{geometry:cloth,material:0},{geometry:cuff,material:1}]);
}
