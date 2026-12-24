const clamp=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const ease=t=>t*t*(3-2*t);
// Spire lights move as one drawn figure per act, never at random: a slow opening bow, waltzing pairs,
// a travelling wave, a crown that gathers above the roof, and a full fan that opens on the phrase.
// Returns [lean outwards, lean forwards]; 0,0 is straight up.
function figure(act,e,beat,t){
 const crown=e.group==='crown',a=e.accent?1:0,phrase=beat/16,step=Math.floor(phrase),u=phrase-step,swing=ease(Math.min(1,u*2.2)),flip=step%2?1-swing:swing;
 if(act===0)return[.1+.5*Math.min(1,t/14)+a*.16,crown?.1:.2];
 if(act===1)return[.2+.5*(.5-.5*Math.cos(beat*Math.PI/8+(crown?Math.PI:0)))+a*.18,.12+.16*Math.sin(beat*Math.PI/8)];
 if(act===2)return[.42+.34*Math.sin(beat*Math.PI/16-(crown?0:1.1)-a*.9),.05+.22*Math.cos(beat*Math.PI/16-a)];
 if(act===3)return[crown?-.03+a*.12:.01+a*.13,crown?.02+a*.05:.03];
 return[.12+flip*(crown?.42:.78)+a*(.16+.2*flip),.1+.14*Math.sin(beat*Math.PI/8+a)];
}
// Six authored sectors stay in front of, behind, or outside the actual castle.
// Shared music time drives a 16-beat phrase with a quiet interval; broad accent lights
// pulse every two beats (at most 1.25Hz for the current recordings).
export function sampleCastleLight(age,e,{bpm=120,offset=0,sweep=.5,laser=0,calm=false,finale=false,afterglow=false,act=-1}={},out={}){
 const t=calm?5:Math.max(0,age),side=Math.sign(e.position[0])||1,phase=e.phase||0,beat=Math.max(0,(age-offset)*bpm/60),phrase=(beat%16)/16;
 let x=0,y=1,z=0;
 if(e.group==='plaza'){x=side*((e.accent?.62:.25)+Math.sin(t*.19)*sweep*.22);z=-.26+Math.cos(t*.13)*.09;}
 else if(e.group==='wall'){x=side*(.85+Math.sin(t*.22)*sweep*.24);z=Math.sin(t*.18)*.16;}
 else if(e.group==='gate'){x=side*(.12+Math.sin(t*.29)*sweep*.2);z=.8;}
 else if(e.group==='crown'&&act<0){x=side*(.3+Math.sin(t*.19)*sweep*.18);z=.2;}
 else if(act>=0&&(e.group==='crown'||e.group==='tower')){const [lean,front]=figure(calm?0:act,e,calm?0:beat,t);x=side*lean;z=front;}
 else if(e.group==='rear'){x=side*(.42+Math.sin(t*.2)*sweep*.28);z=-.65;}
 else{x=side*(.52+Math.sin(t*.16)*sweep*.24);z=.26;}
 const length=Math.hypot(x,y,z);out.x=x/length;out.y=y/length;out.z=z/length;
 const quiet=calm?1:1-smooth(.65,.72,phrase)*(1-smooth(.88,.96,phrase)),sequence=.5+.5*Math.sin(t*.42-phase*.7),pulsePhase=((beat-phase*.32)%2+2)%2/2;
 const pulse=smooth(0,.18,pulsePhase)*(1-smooth(.44,.7,pulsePhase));
 out.level=afterglow?0:e.kind==='wash'?0:e.accent?(calm?0:(.25+laser*.75)*(.35+.65*pulse)*quiet):calm?.2:(.18+.5*sequence)*(finale?.82:quiet);
 // The spires carry the show: they breathe with the phrase instead of blinking with the beat.
 if(!afterglow&&act>=0&&(e.group==='crown'||e.group==='tower'))out.level=calm?.3:(act===0?.34:act===4?.78:.56)*(.72+.28*Math.sin(beat*Math.PI/8-(e.group==='crown'?0:1.2)))*(e.accent?.62:1);
 // A wide moving sheet creates a fan; searchlights remain broad soft cones.
 if(['plaza','wall','gate','rear'].includes(e.group))out.level*=e.accent?.58:.62;
 out.spread=e.kind==='fan'?1+.22*Math.sin(t*.2+phase):1;
 return out;
}
