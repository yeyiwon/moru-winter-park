import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {forestSpruces} from '../dist/conifer.js';
import {wallCoordinates} from '../dist/castle-masonry.js';
import {shoreRocks} from '../dist/connected-terrain.js';
import {landforms,landDistance} from '../dist/world-layout.js';

test('a forest keeps every tree while moving between detail tiers, and only the near tier casts',()=>{
 const root=new T.Group(),at=Array.from({length:40},(_,i)=>new T.Matrix4().makeTranslation(i*10,0,0)),forest=forestSpruces(root,at,{name:'test-forest',near:70,far:190,cast:true});
 for(const x of [0,200,390]){forest.sort(x,0);assert.equal(forest.meshes.reduce((n,m)=>n+m.count,0),40);}
 assert.deepEqual(forest.meshes.map(m=>m.castShadow),forest.meshes.map(m=>!/-(mid|distant)$/.test(m.name)));
});
test('masonry is measured in metres so blocks keep one size on every wall',()=>{
 const g=new T.BoxGeometry(8,6,2),wall=wallCoordinates(g,1,g);let low=Infinity,high=-Infinity,top=Infinity;
 for(let i=0;i<g.attributes.position.count;i++)if(Math.abs(g.attributes.normal.getZ(i))>.9){low=Math.min(low,wall[i*4]);high=Math.max(high,wall[i*4]);top=Math.min(top,wall[i*4+3]);}
 assert.equal(high-low,8);assert.equal(top,0);
});
test('shore rock follows the shared outline and closes on itself',()=>{
 for(const form of landforms.filter(f=>f.id!=='alpine')){
  const p=shoreRocks(form,new T.MeshBasicMaterial()).geometry.attributes.position,rows=16;
  for(let j=0;j<rows;j++)for(const k of ['getX','getY','getZ'])assert.ok(Math.abs(p[k](j)-p[k](p.count-rows+j))<.02);
  for(let i=0;i<p.count;i+=rows*7)assert.ok(Math.abs(landDistance(p.getX(i),p.getZ(i),form))<1.5,'the lip stays at the walkable edge');
 }
});
