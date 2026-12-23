import * as T from './vendor/three.module.js';
// One attachment rule for everything worn. A hat states its own rim (radius, height, depth ratio) and
// the height it is worn at; scale and offset come from the body surface at that height, so a new hat
// cannot float. The same data presses the pile, so cloth and fur always agree. Worn pieces live in the
// body group: squash, lean and the roundness setting carry them along without per-pose corrections.
export const bodySurface=y=>{const n=Math.max(-1,Math.min(1,y/.74));return .74*(1-.045*n)*Math.sqrt(1-n*n);};
export const bodyDepth=.91;
const {smoothstep}=T.MathUtils;
// rim: [radius, height, depth/width ratio] in the hat's own model space. at: worn rim height on the body.
// pad: cloth thickness outside the skin. tilt: radians the front is lifted (keeps the eyes clear).
// tall: vertical share of the horizontal scale. hug: how far below the rim the pile is pressed down.
// open: height above which the pile is free again (a headband has no crown).
export const headSeats={
 pom:{rim:[.44,.69,1],at:.36,pad:.05,tilt:.2,tall:.82,hug:.17},
 felt:{rim:[.459,.672,.88],at:.46,pad:.03,tilt:.15,tall:.95,hug:.12},
 santa:{rim:[.44,0,.83],at:.4,pad:.055,tilt:.2,tall:1,hug:.17},
 'witch-hat':{rim:[.31,.84,.95],at:.51,pad:.02,tilt:.14,tall:.8,hug:.12},
 'moon-cap':{rim:[.31,.84,.95],at:.51,pad:.02,tilt:.14,tall:.8,hug:.12},
 'pumpkin-cap':{rim:[.42,.8,.9],at:.54,pad:.03,tilt:.12,tall:.95,hug:.16},
 'ghost-cap':{rim:[.38,.64,.87],at:.47,pad:.05,tilt:.16,tall:.95,hug:.15},
 'pine-cap':{rim:[.36,.7,1],at:.58,pad:.02,tilt:.06,tall:.86,hug:.14},
 crown:{rim:[.3,.765,1],at:.57,pad:.02,tilt:.12,tall:1,hug:.1},
 // Hats below are modelled around a unit rim at the origin.
 beanie:{rim:[1,0,1],at:.34,pad:.045,tilt:.2,tall:.84,hug:.17},
 trapper:{rim:[1,0,1],at:.38,pad:.05,tilt:.14,tall:.86,hug:.2},
 bucket:{rim:[1,0,1],at:.44,pad:.045,tilt:.12,tall:.9,hug:.18},
 band:{rim:[1,0,1],at:.3,pad:.03,tilt:.18,tall:1,hug:.12,open:.56},
 // The helmet is modelled at body size already; it only needs the pile pressed under its shell.
 helmet:{rim:[.72,.24,.9],at:.24,pad:0,tilt:0,fitted:true,hug:.2},
};
export const seatFor=id=>headSeats[id]||headSeats[id.slice(0,id.indexOf('-'))]||null;
const matrix=new T.Matrix4(),turn=new T.Matrix4();
export function seatHeadwear(object,id){
 const seat=seatFor(id);if(!seat||seat.fitted)return object;
 const [radius,height,depth]=seat.rim,surface=bodySurface(seat.at)+seat.pad,sx=surface/radius,sz=surface*bodyDepth/(radius*depth),sy=sx*seat.tall;
 matrix.makeScale(sx,sy,sz);matrix.setPosition(0,seat.at-height*sy,0);
 // Turning about the body centre slides the hat over the round head without opening a gap.
 matrix.premultiply(turn.makeRotationX(-seat.tilt)).decompose(object.position,object.quaternion,object.scale);return object;
}
// Side pieces rest on the cheek: [height, depth, radius] of the pressed patch.
const cups={trapper:[.17,-.03,.3],helmet:[.2,-.05,.3],muff:[.12,-.04,.25],earmuffs:[.12,-.04,.25],headphones:[.15,-.02,.2],'cat-headphones':[.12,-.025,.25],earbuds:[.13,.12,.11]};
const cupFor=id=>cups[id]||cups[id.slice(0,id.indexOf('-'))];
export const isOuter=id=>/^(puffer|knitwear|cape)-/.test(id);
export const isScarf=id=>/^(wrap|cowl)-/.test(id);
export const wearsPile=id=>!!(seatFor(id)||cupFor(id)||isOuter(id)||isScarf(id)||id.startsWith('goggles')||id==='winter-flower');
// 1 keeps the pile, 0 presses it flat, for a fibre rooted at x, y, z.
export function pileUnder(ids,x,y,z){
 let keep=1;
 for(const id of ids){
  const seat=seatFor(id),cup=cupFor(id);
  if(seat){
   const local=y*Math.cos(seat.tilt)-z*Math.sin(seat.tilt);
   let press=smoothstep(local,seat.at-seat.hug,seat.at+.02);if(seat.open)press*=1-smoothstep(local,seat.open,seat.open+.09);
   keep*=1-press;
  }
  if(cup){
   keep*=1-(1-smoothstep(Math.hypot(y-cup[0],z-cup[1]),cup[2]*.8,cup[2]*1.25))*smoothstep(Math.abs(x),.3,.5);
   if(/muff|headphones/.test(id)&&y>cup[0])keep*=smoothstep(Math.abs(z-cup[1]),.03,.12);
  }
  if(isOuter(id)&&!id.startsWith('cape-')){const line=-.065-.125*z/Math.max(.001,Math.hypot(x*.91,z));keep*=smoothstep(y-line,-.01,.16);}
  if(id.startsWith('cape-'))keep*=1-(1-smoothstep(y,-.02,.12))*smoothstep(-z,.0,.2);
  if(isScarf(id))keep*=smoothstep(Math.abs(y+.175+z*.14),.15,.29);
  if(id.startsWith('goggles'))keep*=smoothstep(Math.abs(y-.09),.12,.25);
  if(id==='winter-flower')keep*=smoothstep(Math.hypot(x+.42,y-.46,z-.41),.12,.24);
 }
 return keep;
}
