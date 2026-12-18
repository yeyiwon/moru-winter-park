import test from 'node:test';import assert from 'node:assert/strict';
import * as W from '../dist/wardrobe.js';
import * as L from '../dist/legacy-wardrobe.js';
// 운영 API(c2fbc3f)는 예전 옷장 목록으로 저장을 검증하고 정리한다. 새 장식은 그 검증을 통과하고 되읽혀야 한다.
const legacyStore=look=>{
 if(look.accessory!=='none'&&look.accessory.split(',').some(id=>!L.wardrobeItems.includes(id)))throw Error('지원하지 않는 장식이 포함되어 있어요.');
 assert.ok(look.fluff>=50&&look.fluff<=100&&look.roundness>=0&&look.roundness<=100);
 return JSON.parse(JSON.stringify({...look,accessory:L.normalizeWardrobe(look.accessory)}));
};
const set=v=>v.split(',').sort().join(',');
test('every catalog garment survives a save through the legacy API and reads back unchanged',()=>{
 const looks=[['bunny-ears','hood-bandit','glow-nose','tail-cat'],['cat-ears','crown','eyes-heart','ear-tone-lilac'],['bear-ears','wrap-berry','headphones'],['pom-ice','velvet-pine','bunny-ears','ski']];
 for(const id of W.wardrobeItems)looks.push([id]);
 for(const items of looks)for(const [fluff,roundness] of [[100,50],[87,100],[100,100],[50,0]]){
  const look={fur:'#f4eee5',furTop:null,accessory:W.normalizeWardrobe(items.join(',')),fluff,roundness};
  const back=W.readAppearance(legacyStore(W.wireAppearance(look)));
  assert.equal(set(back.accessory),set(look.accessory),items.join(','));
  assert.ok(Math.abs(back.fluff-fluff)<=1&&Math.abs(back.roundness-roundness)<=1);
 }
});
test('looks saved by the earlier dino hood mark still read back',()=>{
 assert.match(W.readAppearance({fur:'#ffffff',accessory:'cat-ears',fluff:90.37,roundness:50}).accessory,/dino-hood/);
});
