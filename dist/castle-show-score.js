import {showTrack} from './show-tracks.js';
// Show timing is independent of the selected audio asset. Seconds are measured
// from the authoritative server start, including when a visitor joins late.
export const castleRegions=Object.freeze(['center','left','right','roof','wall','window','column','arch','gate','detail']);
export const castleShowQuality=Object.freeze({low:{beams:2},medium:{beams:4},high:{beams:6}});
// `palette` colours the shells. The palace answers them in silver, ice blue and champagne only:
// `tones` are its two lights, `silk` how much aurora drifts over the stone, `trace` how much light follows
// the shafts, courses and spires, `beams` how present the few thin sky lights are.
const cue=(id,start,duration,palette,regions,light,fireworks)=>({
 id,start,duration,palette,regions,...light,fireworks:{section:fireworks,bursts:[]},
 framing:{automatic:false,distance:96,lookHeight:38},quality:castleShowQuality,
});
export const castleShowCues=Object.freeze([
 cue('winter-awakens',0,10,['#ffdca6','#c4e4ff','#fff4e0'],[.6,.18,.18,.3,.16,.55,.35,.6,.5,.3],
  {tones:['#cfe0f2','#f0c27c'],silk:.45,trace:.8,beams:.4},'opening'),
 cue('starlight-waltz',10,16,['#dcecff','#ffe2b0','#9ad3ff'],[.5,.65,.38,.35,.23,.7,.5,.85,.5,.5],
  {tones:['#dbe6f2','#74b6f2'],silk:.6,trace:1,beams:.6},'development'),
 cue('aurora-night',26,20,['#84dcf4','#a9b8ff','#f0f4ff'],[.7,.4,.75,.65,.2,.48,.6,.5,.4,.5],
  {tones:['#66aef0','#d6e4f4'],silk:1,trace:.45,beams:.7},'main'),
 cue('golden-moment',46,14,['#ffc772','#fff0d2','#ffdf9e'],[.7,.45,.45,.38,.16,.65,.45,.7,.65,.65],
  {tones:['#f0b868','#e4ebf3'],silk:.75,trace:.75,beams:.45},'golden'),
 cue('luminous-finale',60,14,['#ffd68c','#ffffff','#8ccbff'],[.8,.7,.7,.6,.26,.85,.65,.9,.8,.75],
  {tones:['#f0c07a','#80bdf4'],silk:.9,trace:.9,beams:1},'finale'),
]);
const bursts=castleShowCues.map(c=>c.fireworks.bursts);
const shell=(section,at,pattern,x,height,color,size=1)=>bursts[section].push({at,pattern,x,height,color,size});
const pair=(section,at,pattern,x,height,color,size=1)=>{shell(section,at,pattern,-x,height,color,size);shell(section,at,pattern,x,height,color,size);};
for(const [i,x]of [-24,24,0].entries())shell(0,i*3,'chrysanthemum',x,76+i*9,'#d5eaff',.72);
for(let i=0;i<4;i++)pair(1,i*4,i%2?'peony':'ring',38+i*4,88+i*6,['#aedfff','#d7c3f8','#94dfcb','#dddfff'][i],.95);
for(let i=0;i<5;i++){pair(2,i*4,i%2?'chrysanthemum':'star',49,94+i*4,i%2?'#c1dfff':'#d8b7ee',1.08);shell(2,1+i*4,'peony',0,133+i*2,'#e0edff',1.18);}
for(let i=0;i<3;i++){pair(3,i*4,i===1?'willow':'chrysanthemum',44,112,'#c7ddff',1.2);shell(3,1+i*4,i===1?'willow':'peony',0,145,i===1?'#f2d5a1':'#dcc9f5',1.32);}
for(let i=0;i<4;i++){pair(4,i*2,i%2?'glitter':'ring',55,94+i*5,i%2?'#ebd5f7':'#c8eaff',1.12);pair(4,.5+i*2,'peony',26,125+i*3,i%2?'#f2d8ad':'#a5dcca',1.05);}
shell(4,7,'chrysanthemum',0,149,'#e8f1ff',1.5);
// Three mirrored pairs of moving heads, each clamped to a real part of the building: the eaves gallery of the
// corner towers, the deck of the crown lantern, and the paving beside the wings. lean/front: resting tilt of the beam.
export const castleBeamEmitters=Object.freeze([
 {group:'tower',at:[17.15,17.4,-16.5],lean:.46,front:-.10,phase:0,length:78},
 {group:'crown',at:[3.15,37.9,-18.6],lean:.30,front:-.04,phase:1.1,length:62},
 {group:'court',at:[21,.35,-17],lean:.20,front:-.12,phase:2.2,length:88},
].flatMap(({at:[x,y,z],...e})=>[-1,1].map(side=>({...e,position:[side*x,y,z]}))));
export function sampleCastleCue(age,out={},musicId){
 const track=showTrack(musicId);
 if(track){
  let section=0;while(section<track.sections.length-1&&age>=track.sections[section+1].start)section++;
  const current=track.sections[section],previous=track.sections[Math.max(0,section-1)],t=section?Math.max(0,Math.min(1,(age-current.start)/1.4)):1;
  out.cue=castleShowCues[current.cue];out.previous=castleShowCues[previous.cue];out.index=current.cue;out.previousIndex=previous.cue;out.mix=t*t*(3-2*t);return out;
 }
 let index=0;while(index<castleShowCues.length-1&&age>=castleShowCues[index+1].start)index++;
 const cue=castleShowCues[index],previous=castleShowCues[Math.max(0,index-1)],t=index?Math.max(0,Math.min(1,(age-cue.start)/1.4)):1;
 out.cue=cue;out.previous=previous;out.previousIndex=Math.max(0,index-1);out.mix=t*t*(3-2*t);out.index=index;
 return out;
}
