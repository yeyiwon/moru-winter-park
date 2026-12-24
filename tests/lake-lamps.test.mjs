import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Vector4} from '../dist/vendor/three.module.js';
import {nearestLakeLamps,LAKE_LAMPS} from '../dist/lake.js';
const slots=()=>Array.from({length:LAKE_LAMPS},()=>new Vector4());
test('a lamp fades before a nearer one replaces it, so walking never pops a reflection',()=>{
 const lamps=Array.from({length:20},(_,i)=>new Vector3(i*6,2,0)),weights=new Map();
 for(let x=0;x<114;x+=.25){const out=nearestLakeLamps(lamps,{x,z:0},slots()),seen=new Map(out.filter(v=>v.w>0).map(v=>[v.x,v.w]));
  for(const lamp of lamps){const now=seen.get(lamp.x)||0,before=weights.get(lamp.x)??now;assert.ok(Math.abs(now-before)<=.12,`${lamp.x} at ${x}: ${before} -> ${now}`);weights.set(lamp.x,now);}}
});
test('unused slots are dark and distant shores are ignored',()=>{
 const out=nearestLakeLamps([new Vector3(1,2,3),new Vector3(500,2,0)],{x:0,z:0},slots());
 assert.equal(out[0].w>0,true);assert.ok(out.slice(1).every(v=>v.w===0));
});
