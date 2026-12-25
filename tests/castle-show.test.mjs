import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {buildCastle} from '../dist/castle-model.js';
import {createCastleShow} from '../dist/castle-show.js';
import {createFireworkMusic} from '../dist/firework-music.js';
import {mockAudio} from './audio-context.mjs';
import {castleShowCues,castleRegions,castleBeamEmitters,sampleCastleCue} from '../dist/castle-show-score.js';

test('show cues address actual architectural regions and three mirrored pairs of sky lights without new geometry batches',()=>{
 const castle=buildCastle(),regions=new Set();
 for(const object of castle.root.children.filter(o=>/^winter-palace-(stone|roof|metal|light)$/.test(o.name))){
  assert.equal(object.geometry.attributes.showRegion.count,object.geometry.attributes.position.count);
  for(const region of object.geometry.attributes.showRegion.array)regions.add(region);
 }
 assert.deepEqual([...regions].sort((a,b)=>a-b),castleRegions.map((_,i)=>i));
 assert.equal(castleBeamEmitters.length,6);assert.equal(new Set(castleBeamEmitters.map(e=>e.group)).size,3);
 for(const cue of castleShowCues){assert.equal(cue.regions.length,10);assert.ok(new Set(cue.regions).size>=4);assert.equal(cue.framing.automatic,false);assert.ok(cue.fireworks.bursts.length>0);}
 const scene=new T.Scene();scene.add(castle.root);const show=createCastleShow(scene),beam=show.root.getObjectByName('castle-sky-lights'),geometry=beam.geometry,buffer=geometry.attributes.lamp.array,context={};
 for(let age=0;age<74;age+=.25){const state=sampleCastleCue(age,context);show.update(age,{active:true,quality:'low'});assert.equal(state,context);assert.equal(beam.geometry,geometry);assert.equal(geometry.attributes.lamp.array,buffer);assert.equal(beam.material.uniforms.count.value,2);assert.ok(state.mix>=0&&state.mix<=1);}
 assert.equal(show.root.getObjectByName('castle-starlight-orbs'),undefined);
 const counts=[];for(const object of show.root.children.filter(o=>o.geometry))object.geometry.addEventListener('dispose',()=>counts.push(object.name));show.dispose();assert.equal(counts.length,2);castle.dispose();
});

test('projection shares a clock across existing surfaces and preserves geometry and materials on cleanup',()=>{
 const scene=new T.Scene(),castle=buildCastle();scene.add(castle.root);const original=[];
 castle.root.traverse(o=>{if(/^winter-palace-(stone|roof|metal|light)$/.test(o.name))original.push({o,g:o.geometry,m:o.material,on:o.material.onBeforeCompile,vs:o.material.vertexShader,fs:o.material.fragmentShader});});
 const show=createCastleShow(scene);show.update(34,{active:true});assert.equal(show.uniforms.showPower.value,1);
 for(const {o,g,m} of original){assert.equal(o.geometry,g);assert.equal(o.material,m);if(m.isShaderMaterial){assert.equal(m.uniforms.showTime,show.uniforms.showTime);}else{const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};m.onBeforeCompile(shader);assert.equal(shader.uniforms.showPower,show.uniforms.showPower);assert.match(shader.fragmentShader,/shown=castleProjection/);}}
 const lights=show.root.getObjectByName('castle-sky-lights');for(const [quality,count]of [['low',2],['medium',4],['high',6]]){show.update(55,{active:true,quality});assert.equal(lights.material.uniforms.count.value,count);}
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

test('sky lights are clamped to the building, clear it all show long, and move slowly in mirrored pairs',async()=>{
 const {sampleCastleLight}=await import('../dist/castle-lighting.js'),castle=buildCastle();castle.root.updateMatrixWorld(true);
 const solid=castle.root.children.filter(o=>o.isMesh);// drifting star dust is not masonry
 const ray=new T.Raycaster(),origin=new T.Vector3(),direction=new T.Vector3();
 for(const e of castleBeamEmitters.filter(e=>e.group!=='court')){
  origin.fromArray(e.position);origin.y-=.4;ray.set(origin,direction.set(-Math.sign(e.position[0]),0,0));ray.near=0;ray.far=1.6;
  assert.ok(ray.intersectObjects(solid,false).length,`${e.group} bracket reaches the wall`);
 }
 for(let i=0;i<castleBeamEmitters.length;i+=2){let last=null;for(let age=0;age<136;age+=.25){
  const [left,right]=[castleBeamEmitters[i],castleBeamEmitters[i+1]],a=sampleCastleLight(age,left),b=sampleCastleLight(age,right);
  assert.ok(Math.abs(a.x+b.x)<1e-9&&a.y>.7);assert.ok(a.level>0&&a.level<=.5,'dim without a shell');
  if(last)assert.ok(Math.hypot(a.x-last.x,a.y-last.y,a.z-last.z)<.006,`${left.group} drifts at ${age}`);last=a;
  if(age%3===0)for(const [e,v]of [[left,a],[right,b]]){origin.fromArray(e.position);ray.set(origin,direction.set(v.x,v.y,v.z));ray.near=.01;ray.far=e.length;assert.equal(ray.intersectObjects(solid,false).length,0,`${e.group} at ${age}`);}
 }
 for(const e of castleBeamEmitters){assert.deepEqual(sampleCastleLight(3,e,{calm:true}),sampleCastleLight(30,e,{calm:true}));assert.equal(sampleCastleLight(3,e,{fade:0}).level,0);assert.ok(sampleCastleLight(3,e,{swell:1}).level>sampleCastleLight(3,e).level);}}
 castle.dispose();
});

test('the palace keeps to silver, ice blue and champagne',()=>{
 for(const cue of castleShowCues)for(const hex of cue.tones){const {h,s}=new T.Color(hex).getHSL({},T.SRGBColorSpace),deg=h*360;assert.ok(s<.2||deg>30&&deg<45||deg>195&&deg<220,`${cue.id} ${hex}`);}
});

test('performance uses two bounded physical castle washes',()=>{
 const scene=new T.Scene(),show=createCastleShow(scene),lamps=scene.children.filter(o=>o.isSpotLight);
 assert.equal(lamps.length,2);assert.ok(lamps.every(l=>!l.castShadow&&l.angle>.5&&l.penumbra>.8));
 show.update(42,{active:true,musicId:'love'});assert.ok(lamps.every(l=>l.intensity>0&&l.intensity<=120));
 show.update(80,{active:false});assert.ok(lamps.every(l=>l.intensity===0));show.dispose();assert.equal(scene.children.length,0);
});


test('starting and stopping a show preserves the shader light count and disposal releases washes',()=>{
 const scene=new T.Scene(),show=createCastleShow(scene),count=()=>{let n=0;scene.traverseVisible(o=>{if(o.isSpotLight)n++;});return n;};assert.equal(count(),2);
 show.update(0,{active:false});assert.equal(count(),2);show.update(35,{active:true});assert.equal(count(),2);show.update(180,{active:false});assert.equal(count(),2);assert.ok(scene.children.filter(o=>o.isSpotLight).every(l=>l.intensity===0));show.dispose();assert.equal(count(),0);
});

test('a shell lifts the palace smoothly while it burns, then lets it settle',()=>{
 const scene=new T.Scene(),show=createCastleShow(scene),spare={energy:0},shell={x:20,y:100,z:-70,r:1,g:.8,b:.5,energy:.8},u=show.uniforms;let last=0,peak=0;
 for(let age=20;age<34;age+=1/60){
  show.update(age,{active:true,bursts:age>=22&&age<24?[shell,spare,spare]:[spare,spare,spare]});const v=u.showSwell.value;
  assert.ok(Math.abs(v-last)<.06,`no flash at ${age}`);if(age<22)assert.equal(v,0);peak=Math.max(peak,v);last=v;
  assert.ok([...u.showBurst.value.toArray(),...u.showBurstLight.value.toArray()].every(Number.isFinite));
 }
 assert.ok(peak>.4);assert.ok(last<.01);
 show.update(35,{active:true,still:true,bursts:[shell,spare,spare]});assert.equal(u.showSwell.value,0);assert.deepEqual(u.showBurstLight.value.toArray(),[0,0,0]);show.dispose();
});
