import assert from 'node:assert/strict';import test from 'node:test';import {movement} from './load-world.mjs';
const {moveVector,moveOnGround,canStandAt}=movement;
function walk(start,v,steps,dt){let p={...start};for(let i=0;i<steps;i++)p=moveOnGround(p,v,dt);return p;}
test('diagonal speed is normalized and camera relative',()=>{assert.ok(Math.abs(Math.hypot(...Object.values(moveVector(1,1,.4)))-1)<1e-9);const v=moveVector(0,-1,Math.PI/2);assert.ok(Math.abs(v.x+1)<1e-9&&Math.abs(v.z)<1e-9);});
test('30 and 60 Hz movement cover identical distance',()=>{const a=walk({x:0,z:8},{x:0,z:-4.8},30,1/30),b=walk({x:0,z:8},{x:0,z:-4.8},60,1/60);assert.ok(Math.abs(a.z-3.2)<1e-9&&Math.abs(a.z-b.z)<1e-9);});
test('buildings and edge block feet while the portal stays open',()=>{for(const [x,z]of [[155,12],[16,3.8],[-42,-6],[-8,-14.5]])assert.equal(canStandAt(x,z),false);assert.equal(canStandAt(0,64),true,'removed greenhouse leaves the direct spa bridge open');assert.equal(canStandAt(0,-12.8),true);assert.equal(canStandAt(0,-56),true,'the direct bridge to the ski island is open');const p=walk({x:2,z:8},{x:-4,z:0},300,.016);assert.ok(canStandAt(p.x,p.z));assert.ok(p.x< -10,'the removed pond is now walkable');assert.ok(canStandAt(-6,1));});
test('large frame gaps cannot teleport through barriers',()=>{const p=moveOnGround({x:0,z:8},{x:0,z:-4.8},10);assert.ok(8-p.z<.4);});
const {approachVelocity}=movement;
test('starting eases in at 11/s and stopping settles at 16/s, independent of frame rate',()=>{
 let v={x:0,z:0};for(let i=0;i<6;i++)v=approachVelocity(v,{x:4.3,z:0},1/60);assert.ok(Math.abs(v.x-4.3*(1-Math.exp(-1.1)))<1e-9);
 let slow={x:0,z:0};for(let i=0;i<3;i++)slow=approachVelocity(slow,{x:4.3,z:0},1/30);assert.ok(Math.abs(slow.x-v.x)<1e-9);
 let stop={x:0,z:4.3};for(let i=0;i<6;i++)stop=approachVelocity(stop,{x:0,z:0},1/60);assert.ok(Math.abs(stop.z-4.3*Math.exp(-1.6))<1e-9);
 const easing=approachVelocity({x:8,z:0},{x:4.3,z:0},.1);assert.ok(Math.abs(easing.x-(4.3+3.7*Math.exp(-1.6)))<1e-9,'slowing from a run uses the stopping rate');
 assert.deepEqual(approachVelocity({x:1,z:2},{x:3,z:4},0),{x:1,z:2});assert.deepEqual(approachVelocity({x:1,z:2},{x:3,z:4},-1),{x:1,z:2});
});
test('a glancing hit slides around a round obstacle instead of stopping, and never enters it',()=>{
 // On the tree's diagonal the tangent is not axis aligned, so per-axis steps alone stop dead.
 const reach=9.4+.35+.02,start={x:Math.SQRT1_2*reach,z:80+Math.SQRT1_2*reach};assert.ok(canStandAt(start.x,start.z));
 let p={...start},travelled=0;for(let i=0;i<60;i++){const next=moveOnGround(p,{x:0,z:-4.3},1/60);assert.ok(canStandAt(next.x,next.z));travelled+=Math.hypot(next.x-p.x,next.z-p.z);p=next;}
 assert.ok(travelled>1,'slid '+travelled.toFixed(2)+'m along the trunk');assert.ok(travelled<4.3,'never faster than walking');assert.ok(p.x>start.x,'moves around the side it was already on');
});
test('a head-on hit and a blocked corner stay put rather than creeping sideways',()=>{
 const head=walk({x:0,z:80+9.4+.35+.01},{x:0,z:-4.3},60,1/60);assert.ok(Math.abs(head.x)<1e-9,'dead centre on the tree does not pick a side');assert.ok(head.z>80+9.4);
 for(const [start,v]of [[{x:16,z:12},{x:0,z:-4.3}],[{x:26,z:3.8},{x:-4.3,z:0}],[{x:-30,z:-6},{x:-4.3,z:0}]]){const wall=walk(start,v,300,1/60),again=walk(wall,v,60,1/60);assert.ok(Math.hypot(wall.x-start.x,wall.z-start.z)>.5&&canStandAt(wall.x,wall.z));assert.deepEqual(again,wall,'a building face met head-on is a stop');assert.ok(v.x?wall.z===start.z:wall.x===start.x,'with no sideways drift');}
});
