import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {bodySurface,bodyDepth,headSeats,seatHeadwear,pileUnder} from '../dist/wear-fit.js';
import {createCompanion} from '../dist/companion.js';
import {collection} from '../dist/knit.js';
import {wardrobeSlots,wireAppearance,readAppearance,wardrobeItems} from '../dist/wardrobe.js';
test('every hat rim meets the head: no air gap and no sinking, whatever hat is added',()=>{
 for(const [id,seat] of Object.entries(headSeats)){
  if(seat.fitted)continue;
  const o=seatHeadwear(new T.Object3D(),id);o.updateMatrix();
  for(let i=0;i<16;i++){
   const a=i/16*Math.PI*2,p=new T.Vector3(Math.sin(a)*seat.rim[0],seat.rim[1],Math.cos(a)*seat.rim[0]*seat.rim[2]).applyMatrix4(o.matrix);
   // The body is close to an ellipsoid, so distance is compared with its surface at the same height.
   const gap=Math.hypot(p.x,p.z/bodyDepth)-bodySurface(p.y);
   assert.ok(gap>-.06&&gap<.13,`${id} rim gap ${gap.toFixed(3)} at ${i}`);
  }
  const y=(seat.at+.06)*Math.cos(seat.tilt);assert.ok(pileUnder([id],0,y+.02,-.2)<.05,id+' flattens the pile below it');
 }
 assert.equal(pileUnder(['beanie-oat'],0,-.3,.5),1,'the face pile is untouched');
});
test('garments follow the body through roundness, ski lean, turning and landing',()=>{
 const pet=createCompanion({detail:'remote'});
 for(const accessory of ['beanie-oat,puffer-red,wrap-berry','trapper-navy,knitwear-oat','santa,cape-ruby'])for(const roundness of [0,50,100]){
  pet.customize({fur:'#f4eee5',accessory,roundness});
  for(const pose of [{time:1},{time:1,walking:true,phase:2},{time:1,landing:1},{time:1,mode:'ski',speed:22,lean:1,tilt:.3}]){
   pet.pose(pose);pet.group.updateMatrixWorld(true);
   for(const id of accessory.split(',')){
    const mesh=pet.group.getObjectByName(id==='santa'?'santa-hat':id);assert.ok(mesh?.visible,id);
    assert.equal(mesh.parent,pet.group.getObjectByName('plush-arms').parent,id+' shares the body transform');
    for(const [i,sleeve]of(mesh.userData.sleeves||[]).entries()){const m=new T.Matrix4();pet.group.getObjectByName('plush-arms').getMatrixAt(i,m);sleeve.matrix.elements.forEach((v,k)=>assert.ok(Math.abs(v-m.elements[k])<1e-5));}
   }
  }
 }
 pet.dispose();
});
test('new garments are selectable and survive the older saved-look format',()=>{
 for(const id of Object.keys(collection))assert.ok(wardrobeItems.includes(id),id);
 assert.ok(wardrobeSlots.outer.length>=9);
 const look={fur:'#f4eee5',accessory:'beanie-ink,puffer-red,wrap-berry,goggles-rose,gear-tone-ice',fluff:100,roundness:50};
 assert.deepEqual(new Set(readAppearance(wireAppearance(look)).accessory.split(',')),new Set(look.accessory.split(',')));
});
