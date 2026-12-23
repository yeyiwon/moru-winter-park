import test from 'node:test';
import assert from 'node:assert/strict';
import {createRideController} from '../dist/winter-rides.js';
import {skiStarts,skiRunCenter,resortRides} from '../dist/resort-layout.js';
import {createSkiCamera} from '../dist/ski-camera.js';
import {skiTuning,skiTuningSpec} from '../dist/ski-tuning.js';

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

test('a square hit on the piste edge tumbles the rider, who is moving again without any input',()=>{
 const {log}=ride('main',5,()=>({push:true,steer:1}),4);
 const hit=log.findIndex(p=>p.crash>0);assert.ok(hit>=0,'full lock at speed reaches the edge');
 const up=log.slice(hit).find(p=>p.crash===0);assert.ok(up,'the tumble ends by itself');
 for(const p of log)assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.speed)&&p.speed>=0);
 assert.ok(log.at(-1).speed>1,'not left standing in the net');
});

test('tuning values change the ride and defaults stay inside their sliders',()=>{
 for(const [id,,min,max,,value] of skiTuningSpec){assert.ok(value>=min&&value<=max,id);assert.equal(skiTuning[id],value);}
 const base=ride('main',5,()=>({push:true}),.1).p.speed;skiTuning.topSpeed=20;
 try{assert.ok(ride('main',5,()=>({push:true}),.1).p.speed<=20.5&&base>22);}finally{skiTuning.topSpeed=46;}
});

test('linked carves load the ski and give speed back at each edge change; a skid or a tap gives nothing',()=>{
 const along=(p,wave)=>{const look=8+p.speed*.7,aim=Math.atan2(skiRunCenter(p.z+look,p.runId)-p.x,look);return Math.max(-1,Math.min(1,turn(p.course-aim)*1.2+wave));};
 const swing=(rate,size)=>ride('main',5,(s,p)=>({push:true,steer:along(p,Math.sin(s*rate)*size)}),6);
 const linked=swing(3.1,.85),tapped=swing(18,.5),straight=ride('main',5,(s,p)=>({push:true,steer:along(p,0)}),6);
 const snaps=r=>r.log.filter((p,i)=>i&&p.snap>r.log[i-1].snap+.2).length;
 assert.ok(snaps(linked)>=3,'each linked turn pays: '+snaps(linked));assert.ok(snaps(tapped)<=1,'taps earn nothing: '+snaps(tapped));assert.equal(linked.log.filter(p=>p.crash).length,0);
 assert.ok(linked.p.speed>straight.p.speed-1.5,`carving keeps pace: ${linked.p.speed} vs ${straight.p.speed}`);
});

test('the chase camera settles on the fall line, banks into a turn and stays level with reduced motion',()=>{
 const run=still=>{const c=createSkiCamera(55);for(let i=0;i<600;i++)c.update({mode:'ski',speed:30,lean:.8,slip:0,air:0,impact:0},1/60,still,.4);return c.state;};
 const s=run(false);assert.ok(s.pitch>.1&&s.pitch<.3,'pitch converges: '+s.pitch);assert.ok(s.roll<-.03&&s.roll>-.12);assert.equal(run(true).roll,0);
});
