// Live ski feel. Every value is a plain number read each step, so a slider changes the ride at once.
// 1 is the authored feel for every multiplier. Open the panel with ?tune=ski.
export const skiTuningSpec=[
 ['topSpeed','최고 속도',20,56,1,46,'m/s'],
 ['accel','가속도',.4,2,.05,1],
 ['turn','회전 반응',.5,2,.05,1],
 ['inertia','관성',.4,2.5,.05,1],
 ['friction','마찰력',0,4,.1,1],
 ['carve','카빙 강도',0,2,.05,1],
 ['driftHold','드리프트 유지력',.4,2,.05,1],
 ['boost','부스트 강도',0,2,.05,1],
 ['camDistance','카메라 거리',.6,1.8,.05,1],
 ['camShake','카메라 흔들림',0,2,.05,1],
 ['camFov','FOV 변화량',0,2,.05,1],
 ['powder','눈가루 강도',0,2,.05,1],
];
export const skiTuning=Object.fromEntries(skiTuningSpec.map(([id,,,,,value])=>[id,value]));
const KEY='winter-ski-tuning';
export function createSkiTuningPanel(doc=document,storage=localStorage){
 try{const saved=JSON.parse(storage.getItem(KEY)||'{}');for(const [id,,min,max] of skiTuningSpec)if(Number.isFinite(saved[id]))skiTuning[id]=Math.max(min,Math.min(max,saved[id]));}catch{}
 const root=doc.createElement('details');root.id='ski-tuning';root.open=innerHeight>500;
 root.innerHTML=`<summary>스키 튜닝</summary>${skiTuningSpec.map(([id,label,min,max,step])=>`<label>${label}<output></output><input type="range" data-tune="${id}" min="${min}" max="${max}" step="${step}"></label>`).join('')}<div><button type="button" data-reset>기본값</button><button type="button" data-copy>값 복사</button></div><p role="status"></p>`;
 const sync=()=>{for(const input of root.querySelectorAll('[data-tune]')){const [id,,,,,,unit='']=skiTuningSpec.find(s=>s[0]===input.dataset.tune);input.value=skiTuning[id];input.previousElementSibling.textContent=skiTuning[id]+unit;}};
 const save=()=>{try{storage.setItem(KEY,JSON.stringify(skiTuning));}catch{}sync();};
 root.addEventListener('input',e=>{const id=e.target.dataset.tune;if(id){skiTuning[id]=Number(e.target.value);save();}});
 // The arrow keys belong to the slope as soon as a slider is let go.
 root.addEventListener('change',e=>e.target.blur());
 root.querySelector('[data-reset]').onclick=()=>{for(const [id,,,,,value] of skiTuningSpec)skiTuning[id]=value;save();};
 root.querySelector('[data-copy]').onclick=async()=>{const note=root.querySelector('p');try{await navigator.clipboard.writeText(JSON.stringify(skiTuning,null,1));note.textContent='복사했어요.';}catch{note.textContent=JSON.stringify(skiTuning);}};
 sync();doc.body.append(root);return root;
}
