import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
const noop=()=>{};globalThis.document??={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({},{get:(o,k)=>k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop:noop}):k==='getImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}):o[k]??noop,set:(o,k,v)=>(o[k]=v,true)})})};
const {smallSpruces,plantSpruces}=await import('../dist/conifer.js');
const {createRenderBudget}=await import('../dist/render-budget.js');

test('spruce tiers are finite, share buffers and get cheaper with distance',()=>{
 const cost=[1,.3,0].map(detail=>{const crowns=smallSpruces(detail);assert.equal(crowns,smallSpruces(detail),'one shared set per tier');
  for(const crown of crowns){for(const attribute of Object.values(crown.attributes))for(const v of attribute.array)assert.ok(Number.isFinite(v));crown.computeBoundingBox();const {min,max}=crown.boundingBox;assert.ok(max.y>.9&&max.y<1.15,'unit height');assert.ok(Math.max(max.x,-min.x,max.z,-min.z)<.42,'crown stays inside its planted footprint');}
  return crowns.reduce((n,g)=>n+g.index.count/3,0);});
 assert.ok(cost[0]>cost[1]&&cost[1]>cost[2]);
});

test('planting keeps every tree and draws at most one batch per crown',()=>{
 const parent=new T.Group(),trees=Array.from({length:40},(_,i)=>({x:i*3,y:0,z:-i,h:3+i%4,turn:i}));
 const meshes=plantSpruces(parent,trees,{detail:.3,name:'grove'});assert.ok(meshes.length<=3);assert.equal(meshes.reduce((n,m)=>n+m.count,0),40);assert.ok(meshes.every(m=>m.name==='grove'));
});

test('the four presets step down in cost and stay put, while auto adapts',()=>{
 for(const mobile of [false,true]){
  const steps=['ultra','high','medium','low'].map(mode=>{const budget=createRenderBudget({pixelRatio:3,mobile,mode});for(let i=0;i<400;i++)budget.sample(90,i*90);return budget.settings;});
  assert.deepEqual(steps.map(s=>s.quality),['high','high','medium','low'],'slow frames never override a chosen preset');assert.deepEqual(steps.map(s=>s.ultra),[true,false,false,false]);
  for(let i=1;i<4;i++){assert.ok(steps[i].pixelRatio<=steps[i-1].pixelRatio);assert.ok(steps[i].shadowSize<=steps[i-1].shadowSize);assert.ok(steps[i].samples<=steps[i-1].samples);}
 }
 const auto=createRenderBudget({pixelRatio:3});for(let i=0;i<400;i++)auto.sample(90,i*90);assert.equal(auto.settings.quality,'low');
});
