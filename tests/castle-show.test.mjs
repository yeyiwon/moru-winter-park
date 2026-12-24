import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {buildCastle} from '../dist/castle-model.js';
import {createCastleShow} from '../dist/castle-show.js';
import {createFireworkMusic} from '../dist/firework-music.js';
import {mockAudio} from './audio-context.mjs';
import {castleShowCues,castleRegions,castleBeamEmitters,sampleCastleCue} from '../dist/castle-show-score.js';

test('show cues address actual architectural regions and all six emitter locations without new geometry batches',()=>{
 const castle=buildCastle(),regions=new Set();
 for(const object of castle.root.children.filter(o=>/^winter-palace-(stone|roof|metal|light)$/.test(o.name))){
  assert.equal(object.geometry.attributes.showRegion.count,object.geometry.attributes.position.count);
  for(const region of object.geometry.attributes.showRegion.array)regions.add(region);
 }
 assert.deepEqual([...regions].sort((a,b)=>a-b),castleRegions.map((_,i)=>i));
 assert.equal(new Set(castleBeamEmitters.map(e=>e.group)).size,6);
 assert.ok(castleBeamEmitters.filter(e=>!e.laser&&e.position[1]<2).length>=8);
 for(const cue of castleShowCues){assert.equal(cue.regions.length,10);assert.ok(new Set(cue.regions).size>=4);assert.equal(cue.framing.automatic,false);assert.ok(cue.fireworks.bursts.length>0);}
 const scene=new T.Scene();scene.add(castle.root);const show=createCastleShow(scene),beam=show.root.getObjectByName('castle-laser-fan'),geometry=beam.geometry,buffer=geometry.attributes.design.array,context={};
 for(let age=0;age<74;age+=.25){const state=sampleCastleCue(age,context);show.update(age,{active:true,quality:'low'});assert.equal(state,context);assert.equal(beam.geometry,geometry);assert.equal(geometry.attributes.design.array,buffer);assert.equal(beam.material.uniforms.count.value,12);assert.ok(state.mix>=0&&state.mix<=1);}
 assert.equal(show.root.getObjectByName('castle-starlight-orbs'),undefined);
 const counts=[];for(const object of show.root.children.filter(o=>o.geometry))object.geometry.addEventListener('dispose',()=>counts.push(object.name));show.dispose();assert.equal(counts.length,2);castle.dispose();
});

test('projection shares a clock across existing surfaces and preserves geometry and materials on cleanup',()=>{
 const scene=new T.Scene(),castle=buildCastle();scene.add(castle.root);const original=[];
 castle.root.traverse(o=>{if(/^winter-palace-(stone|roof|metal|light)$/.test(o.name))original.push({o,g:o.geometry,m:o.material,on:o.material.onBeforeCompile,vs:o.material.vertexShader,fs:o.material.fragmentShader});});
 const show=createCastleShow(scene);show.update(34,{active:true});assert.equal(show.uniforms.showPower.value,1);
 for(const {o,g,m} of original){assert.equal(o.geometry,g);assert.equal(o.material,m);if(m.isShaderMaterial){assert.equal(m.uniforms.showTime,show.uniforms.showTime);}else{const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};m.onBeforeCompile(shader);assert.equal(shader.uniforms.showPower,show.uniforms.showPower);assert.match(shader.fragmentShader,/shown=castleProjection/);}}
 const lasers=show.root.getObjectByName('castle-laser-fan');for(const quality of ['low','medium','high']){show.update(55,{active:true,quality});assert.ok(lasers.material.uniforms.count.value>=6);}
 show.update(74,{active:false});assert.equal(show.root.visible,false);assert.equal(show.uniforms.showPower.value,0);show.dispose();
 for(const {m,on,vs,fs}of original){assert.equal(m.onBeforeCompile,on);if(vs){assert.equal(m.vertexShader,vs);assert.equal(m.fragmentShader,fs);}}
 castle.dispose();assert.equal(scene.children.length,0);
});

test('removed original score and unknown music IDs never start fallback audio',()=>{
 const mock=mockAudio(),context=new mock.Audio();let oscillators=0,elements=0;
 context.createOscillator=()=>{oscillators++;throw Error('Legacy score must not play');};
 const music=createFireworkMusic(context,context.destination,()=>{},()=>{elements++;throw Error('Unknown recording must not load');});
 for(const musicId of [undefined,'happy-and-magical-dynamic','joyful-piano-orchestra','magic-wedding','unknown']){
  music.update({id:'old-show',musicId,state:'playing',startsAt:1000,endsAt:75000},35000);
  assert.equal(music.voices,0);assert.equal(music.media,null);
 }
 music.dispose();assert.equal(oscillators,0);assert.equal(elements,0);
});

test('authored beam sectors clear the castle throughout both recordings and quiet intervals stop light',async()=>{
 const {sampleCastleLight}=await import('../dist/castle-lighting.js'),castle=buildCastle();castle.root.updateMatrixWorld(true);
 const solid=castle.root.children.filter(o=>o.isMesh);// drifting star dust is not masonry
 const ray=new T.Raycaster(),origin=new T.Vector3(),direction=new T.Vector3(),state={};let rays=0;
 for(const act of [-1,0,1,2,3,4])for(let age=act+1;age<135;age+=act<0?3:9)for(const e of castleBeamEmitters){
  sampleCastleLight(age,e,{sweep:.8,laser:.8,act},state);origin.fromArray(e.position);direction.set(state.x,state.y,state.z);ray.set(origin,direction);ray.near=.01;ray.far=e.length;
  assert.equal(ray.intersectObjects(solid,false).length,0,`${e.group} at ${age}, act ${act}`);rays++;
  assert.ok(Number.isFinite(state.level)&&state.level>=0&&state.level<=1);
  assert.deepEqual(sampleCastleLight(age,e,{sweep:.8,laser:.8,act},{}),state);
  assert.equal(sampleCastleLight(age,e,{afterglow:true},{}).level,0);
  if(e.laser)assert.equal(sampleCastleLight(age,e,{calm:true,laser:1},{}).level,0);
  assert.equal(sampleCastleLight(6.4,e,{bpm:120,offset:0,laser:1},{}).level,0,'quiet phrase');
 }
 assert.ok(rays>1000);castle.dispose();
});


test('performance uses broad fixtures and two bounded physical castle washes, with no pointer lasers',()=>{
 assert.ok(castleBeamEmitters.every(e=>!e.laser&&e.width>=5));
 const scene=new T.Scene(),show=createCastleShow(scene),lamps=scene.children.filter(o=>o.isSpotLight);
 assert.equal(lamps.length,2);assert.ok(lamps.every(l=>!l.castShadow&&l.angle>.5&&l.penumbra>.8));
 show.update(42,{active:true,musicId:'love'});assert.ok(lamps.every(l=>l.intensity>0&&l.intensity<=120));
 show.update(80,{active:false});assert.ok(lamps.every(l=>l.intensity===0));show.dispose();assert.equal(scene.children.length,0);
});


test('starting and stopping a show preserves the shader light count and disposal releases washes',()=>{
 const scene=new T.Scene(),show=createCastleShow(scene),count=()=>{let n=0;scene.traverseVisible(o=>{if(o.isSpotLight)n++;});return n;};assert.equal(count(),2);
 show.update(0,{active:false});assert.equal(count(),2);show.update(35,{active:true});assert.equal(count(),2);show.update(180,{active:false});assert.equal(count(),2);assert.ok(scene.children.filter(o=>o.isSpotLight).every(l=>l.intensity===0));show.dispose();assert.equal(count(),0);
});

test('spire lights draw mirrored figures that move smoothly and rest for Reduced Motion',async()=>{
 const {sampleCastleLight}=await import('../dist/castle-lighting.js');
 for(const group of ['tower','crown'])for(const accent of [false,true]){const [left,right]=castleBeamEmitters.filter(e=>e.group===group&&e.accent===accent);
  for(let act=0;act<5;act++){let last=null;for(let age=0;age<40;age+=.05){const a=sampleCastleLight(age,left,{act,bpm:134},{}),b=sampleCastleLight(age,right,{act,bpm:134},{});
   assert.ok(Math.abs(a.x+b.x)<1e-9&&a.y>.6);if(last)assert.ok(Math.hypot(a.x-last.x,a.y-last.y,a.z-last.z)<.05,`${group} act ${act} at ${age}`);last=a;}
   assert.deepEqual(sampleCastleLight(3,left,{act,calm:true},{}),sampleCastleLight(30,left,{act,calm:true},{}));}}
});
test('a shell lights the palace only while it burns, and never leaves an undefined light in the shader',()=>{
 const scene=new T.Scene(),show=createCastleShow(scene),spare={energy:0},shell={x:20,y:100,z:-70,r:1,g:.8,b:.5,energy:.6};
 show.update(30,{active:true,bursts:[shell,spare,spare]});const lights=show.uniforms.showBurstLight.value;
 assert.ok(lights[0].x>.5);assert.deepEqual(lights[1].toArray(),[0,0,0]);
 show.update(31,{active:true,still:true,bursts:[shell,spare,spare]});assert.deepEqual(lights[0].toArray(),[0,0,0]);
 for(const v of [...lights,...show.uniforms.showBurst.value])assert.ok(v.toArray().every(Number.isFinite));show.dispose();
});
