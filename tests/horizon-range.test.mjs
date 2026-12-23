import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';import {createHorizonRange} from '../dist/horizon-range.js';
test('the far range faces the sky, so moonlight and snow land on it',()=>{
 const {range,dispose}=createHorizonRange(new T.Scene()),n=range.geometry.attributes.normal,p=range.geometry.attributes.position;let up=0,top=0;
 for(let i=0;i<n.count;i++){up+=n.getY(i)>0?1:0;top=Math.max(top,p.getY(i));}
 assert.ok(up/n.count>.98);assert.ok(top>900&&top<3000);
 for(let i=0;i<p.count;i+=29)assert.ok(p.getY(i)<0,'the near rim stays under the lake');dispose();
});
