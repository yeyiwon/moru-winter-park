// The sky lights are an accent, not an effect: mirrored pairs that lean a few degrees over most of a minute.
// Nothing pulses with the beat; only `swell`, the eased light of the shells burning now, lifts them.
export function sampleCastleLight(age,e,{calm=false,fade=1,swell=0}={},out={}){
 const t=calm?0:Math.max(0,age),side=Math.sign(e.position[0]);
 const x=side*(e.lean+.10*Math.sin(t*.13-e.phase)),z=e.front+.05*Math.sin(t*.09+e.phase),length=Math.hypot(x,1,z);
 out.x=x/length;out.y=1/length;out.z=z/length;
 out.level=fade*(calm?.4:.45+.45*Math.min(1,swell));
 return out;
}
