import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createSkiTrails} from '../dist/ski-trails.js';
import {alpineHeight,skiRuns,skiRunCenter} from '../dist/resort-layout.js';

const frame=(extra={})=>({x:skiRunCenter(-190),z:-190,yaw:0,speed:12,lean:0,gear:'ski',active:true,time:1,dt:.1,...extra});
function setup(){const scene=new T.Scene(),trails=createSkiTrails(scene);return {scene,trails,tracks:scene.getObjectByName('temporary-ski-tracks')};}

test('ski cuts form two lanes and sample the actual slope at both edges',()=>{
  const {trails,tracks}=setup();trails.update(frame());trails.update(frame({z:-189,time:1.1}));assert.equal(trails.state.trackCount,4);
  const a=new T.Matrix4(),b=new T.Matrix4();tracks.getMatrixAt(0,a);tracks.getMatrixAt(1,b);assert.ok(a.elements[12]<frame().x&&b.elements[12]>frame().x);
  const heights=tracks.geometry.attributes.trackHeights,left=new T.Vector3(-1,0,0).applyMatrix4(a),right=new T.Vector3(1,0,0).applyMatrix4(a);
  assert.ok(Math.abs(heights.getX(0)-alpineHeight(left.x,left.z))<.0001);
  assert.ok(Math.abs(heights.getY(0)-alpineHeight(right.x,right.z))<.0001);
  assert.ok(heights.getX(0)>heights.getZ(0),'downhill cut follows descending ground');
  trails.update(frame({active:false,time:14}));assert.equal(trails.state.trackCount,0);assert.equal(tracks.visible,false);
});

test('board cuts are wider and teleport, equipment change and new rides never join old tracks',()=>{
  const {trails,tracks}=setup();trails.update(frame({gear:'board'}));trails.update(frame({gear:'board',z:-189,time:1.1}));assert.equal(trails.state.trackCount,2);
  const matrix=new T.Matrix4();tracks.getMatrixAt(0,matrix);assert.ok(Math.abs(matrix.elements[0]-.31)<.00001);
  trails.update(frame({gear:'board',z:-220,time:1.2}));assert.equal(trails.state.trackCount,2);
  trails.update(frame({gear:'ski',z:-219,time:1.3}));assert.equal(trails.state.trackCount,2);
  trails.update(frame({active:false,time:1.4}));trails.update(frame({z:-270,time:1.5}));assert.equal(trails.state.trackCount,2);
  trails.update(frame({z:-269,time:1.6,still:true}));assert.equal(trails.state.trackCount,2);
});

// Rides one steady state for a second and reports what the snow did.
function snow(extra,seconds=1){
  const {trails,scene}=setup(),powder=scene.getObjectByName('ski-turn-powder');let peak=0;
  for(let i=0;i<seconds*60;i++)trails.update(frame({z:-190+i*(extra.speed??12)/60*(extra.stay?0:1),time:1+i/60,dt:1/60,...extra}));
  const {position,launch,flight,look}=powder.geometry.attributes,made=[];
  for(let i=0;i<flight.count;i++)if(flight.getX(i)>0){const x=position.getX(i),z=position.getZ(i),vx=launch.getX(i),vz=launch.getZ(i),e=.2;
    made.push({x,y:position.getY(i),z,vx,vz,dust:look.getZ(i),rise:launch.getY(i)-(alpineHeight(x+vx*e,z+vz*e)-alpineHeight(x,z))/e,ground:alpineHeight(x,z)});peak=Math.max(peak,launch.getY(i));}
  return {trails,powder,made};
}

test('snow follows the move: a trickle straight, more in a carve, a wall in a drift or a stop, none in the air',()=>{
  const n=extra=>snow({speed:24,...extra}).made.length,straight=n({}),carve=n({lean:.9,course:.12}),drift=n({lean:1,course:.5}),stop=n({course:1.2,brake:true});
  assert.ok(straight>0&&straight<70,'straight '+straight);assert.ok(carve>straight*3,'carve '+carve);assert.ok(drift>carve*1.8,'drift '+drift);assert.ok(stop>=drift*.9,'stop '+stop);
  assert.equal(n({air:1,lean:1,course:.5}),0);
});

test('snow leaves from the skis, to the side they slide, and stays low over a steep slope',()=>{
  for(const way of [-1,1])for(const gear of ['ski','board']){const {made}=snow({speed:24,stay:true,z:-190,lean:way,course:way*.5,gear},.4);
    const x0=skiRunCenter(-190);
    for(const p of made){assert.ok(Math.abs(p.y-p.ground)<.05,'starts on the snow');assert.ok(Math.hypot(p.x-x0,p.z+190)<1.3,'starts at the skis');assert.ok(p.vx*way>0,'thrown the way the skis slide');assert.ok(p.rise<3.6,'rises '+p.rise+' m/s off the slope');}
    assert.ok(made.some(p=>p.dust)&&made.filter(p=>!p.dust).length>made.filter(p=>p.dust).length*4,'mostly grains');
  }
});

test('a landing knocks snow out once, the pool never overflows and everything settles',()=>{
  const {trails,scene}=setup(),powder=scene.getObjectByName('ski-turn-powder');
  trails.update(frame({air:2,time:1.1}));assert.equal(trails.state.powderCount,0);
  trails.update(frame({impact:.8,speed:20,time:1.2,dt:.016}));const hit=trails.state.powderCount;assert.ok(hit>200,'landing '+hit);
  for(let i=0;i<240;i++)trails.update(frame({z:-189,time:1.3+i/60,dt:1/60,speed:36,lean:1,course:.6}));
  assert.ok(trails.state.powderCount<=trails.state.powderCapacity);assert.equal(powder.visible,true);
  trails.update(frame({active:false,time:8}));trails.update(frame({active:false,time:8.1}));
  assert.equal(trails.state.powderCount,0);assert.equal(powder.visible,false);
});

test('long runs reuse track slots and remain finite',()=>{
  const {trails,tracks}=setup();
  for(let i=0;i<1800;i++){const a=i*.023;trails.update(frame({x:25*Math.sin(a),z:-280+25*Math.cos(a),yaw:Math.PI/2-a,speed:18,time:i*.025,dt:.025}));}
  assert.ok(trails.state.trackCount>100);assert.ok(trails.state.trackCount<=trails.state.trackCapacity);assert.equal(tracks.count,1536);
  for(const value of tracks.instanceMatrix.array)assert.ok(Number.isFinite(value));
  for(const value of tracks.geometry.attributes.trackHeights.array)assert.ok(Number.isFinite(value));
});

test('every course leaves tracks from its actual summit to the relocated lower runout',()=>{
 for(const run of skiRuns){const {trails}=setup();let time=0;for(let z=run.startZ;z<run.finish+5;z+=.6){const x=skiRunCenter(z,run.id);trails.update(frame({x,z,time:time+=.05,dt:.05}));if(z>run.startZ+2)assert.ok(trails.state.trackCount>0,run.id+' missing at '+z);}}
});
