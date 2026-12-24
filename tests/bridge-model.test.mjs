import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBridge} from '../dist/bridge-model.js';
import {bridges,bridgeHeight,bridgeHalfWidth} from '../dist/world-layout.js';
test('every bridge is finite, meets the walked height and leaves the walkway clear',()=>{
 for(const [a,b] of bridges){
  const geometry=buildBridge(a,b),p=geometry.attributes.position,length=Math.hypot(b.x-a.x,b.z-a.z),ux=(b.x-a.x)/length,uz=(b.z-a.z)/length;let decked=0;
  for(const name of ['position','normal','uv','color'])assert.ok(geometry.attributes[name].array.every(Number.isFinite),name);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=(x-a.x)*ux+(z-a.z)*uz,side=Math.abs((x-a.x)*uz-(z-a.z)*ux);
   if(d<0||d>length)continue;const above=y-bridgeHeight(x,z);
   // Boards only have vertices at their ends, so the deck level is read there.
   if(side>3.5&&side<3.65&&Math.abs(above)<.03)decked++;
   if(side<bridgeHalfWidth-.5)assert.ok(above<.08,`${above.toFixed(3)} m above the deck at ${d.toFixed(1)}`);
  }
  assert.ok(decked>200,'the deck lies at the height people walk on');geometry.dispose();
 }
});
