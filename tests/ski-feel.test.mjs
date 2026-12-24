import test from 'node:test';
import assert from 'node:assert/strict';
import {createRideController} from '../dist/winter-rides.js';
import {skiStarts,skiRunCenter,resortRides} from '../dist/resort-layout.js';
import {createSkiCamera} from '../dist/ski-camera.js';
import {skiTuning,skiTuningSpec} from '../dist/ski-tuning.js';

import {noviceRun} from './ski-novice.mjs';

const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Follows the run until `until` seconds, then hands control to `then`.
function ride(id,until,then,seconds=4,gear='ski'){
 const start=skiStarts.find(p=>p.id===id),r=createRideController(resortRides);assert.ok(r.start('ski',start,gear));
 let p=r.update(0,{}),t=0;const log=[];
 while(t<until){const look=8+p.speed*.7,aim=Math.atan2(skiRunCenter(p.z+look,p.runId)-p.x,look);p=r.update(.0125,{push:true,steer:Math.max(-1,Math.min(1,turn(p.course-aim)*3))});t+=.0125;}
 const from=p;for(let s=0;s<seconds;s+=.0125){p=r.update(.0125,then(s,p));log.push(p);}
 return{from,log,p};
}

test('a drift points the skis into the bend, stores a boost and releases it only on letting go',()=>{
 const {log}=ride('main',4,s=>({push:true,steer:s<1.1?.5:0,drift:s<1.1}),2.2);
 const held=log.filter(p=>p.drift);assert.ok(held.length>50);
 assert.ok(Math.max(...held.map(p=>Math.abs(p.slip)))>.2,'travel lags behind the skis');
 assert.ok(held.every(p=>p.boost===0),'no free boost while drifting');
 const released=log[held.length];assert.ok(released.boost>.5&&released.drift===0);
 assert.ok(log.some(p=>p.boost===0&&p!==log[0]&&log.indexOf(p)>held.length),'boost runs out');
});

test('a plain carve keeps the skis and the travel direction together, and a tap of drift earns nothing',()=>{
 const carve=ride('main',4,s=>({push:true,steer:Math.sin(s*3)*.6}),1.2).log;
 assert.ok(Math.max(...carve.map(p=>Math.abs(p.slip)))<.2);assert.ok(Math.max(...carve.map(p=>p.carve))>.3);
 assert.ok(ride('main',4,s=>({push:true,steer:.5,drift:s<.2}),1).log.every(p=>p.boost===0));
});

test('leaning on one key never leaves the rider pinned to the net, at any run or gear',()=>{
 for(const id of ['main','curve','advanced','easy'])for(const gear of ['ski','board'])for(const side of [-1,1]){
  const {log}=ride(id,4,()=>({push:true,steer:side}),12,gear);
  for(const p of log)assert.ok(Number.isFinite(p.x)&&p.speed>=0);
  assert.ok(log.at(-1).z-log[0].z>70,`${id} ${gear} keeps going down: ${log.at(-1).z-log[0].z}`);
 }
});

test('a tumble is short and ends by itself, facing down the run',()=>{
 // Sideways into the net with a held drift is the one way left to fall.
 for(const side of [-1,1]){const {log}=ride('advanced',7,()=>({push:true,steer:side,drift:true}),6);
  const hit=log.findIndex(p=>p.crash>0);if(hit<0)continue;const up=log.slice(hit).findIndex(p=>p.crash===0);
  assert.ok(up>0&&up*.0125<=.85,'back on the feet within a second');assert.ok(log.at(-1).speed>1);}
});

test('beginners with slow, on-off fingers finish every run, and one key alone is enough',()=>{
 for(const gear of ['ski','board'])for(const id of ['easy','curve','main','advanced','explore']){
  const slow=noviceRun(id,{gear,delay:.4,slack:.24,aim:.2,seed:7}),lazy=noviceRun(id,{gear,keys:()=>({push:true,steer:0})});
  assert.ok(slow.finished&&slow.crashes<=1,`${id} ${gear} slow ${JSON.stringify(slow)}`);assert.ok(lazy.finished&&lazy.edge<1,`${id} ${gear} one key ${JSON.stringify(lazy)}`);
 }
});

test('tuning values change the ride and defaults stay inside their sliders',()=>{
 for(const [id,,min,max,,value] of skiTuningSpec){assert.ok(value>=min&&value<=max,id);assert.equal(skiTuning[id],value);}
 const base=ride('main',5,()=>({push:true}),.1).p.speed;skiTuning.topSpeed=20;
 try{assert.ok(ride('main',5,()=>({push:true}),.1).p.speed<=20.5&&base>22);}finally{skiTuning.topSpeed=36;}
});

test('linked carves load the ski and give speed back at each edge change; a skid or a tap gives nothing',()=>{
 const along=(p,wave)=>{const look=8+p.speed*.7,aim=Math.atan2(skiRunCenter(p.z+look,p.runId)-p.x,look);return Math.max(-1,Math.min(1,turn(p.course-aim)*.8+wave));};
 const swing=(rate,size)=>ride('main',5,(s,p)=>({push:true,steer:along(p,Math.sin(s*rate)*size)}),6);
 const linked=ride('main',5,s=>({push:true,steer:Math.floor(s/.9)%2?1:-1}),6),tapped=swing(18,.5),straight=ride('main',5,(s,p)=>({push:true,steer:along(p,0)}),6);
 const snaps=r=>r.log.filter((p,i)=>i&&p.snap>r.log[i-1].snap+.2).length;
 assert.ok(snaps(linked)>=3,'each linked turn pays: '+snaps(linked));assert.ok(snaps(tapped)<=1,'taps earn nothing: '+snaps(tapped));assert.equal(linked.log.filter(p=>p.crash).length,0);
 assert.ok(linked.p.speed>straight.p.speed-1.5,`carving keeps pace: ${linked.p.speed} vs ${straight.p.speed}`);
});

test('the chase camera settles on the fall line, banks into a turn and stays level with reduced motion',()=>{
 const run=still=>{const c=createSkiCamera(55);for(let i=0;i<600;i++)c.update({mode:'ski',speed:30,lean:.8,slip:0,air:0,impact:0},1/60,still,.4);return c.state;};
 const s=run(false);assert.ok(s.pitch>.1&&s.pitch<.3,'pitch converges: '+s.pitch);assert.ok(s.roll<-.02&&s.roll>-.08);assert.equal(run(true).roll,0);
});
