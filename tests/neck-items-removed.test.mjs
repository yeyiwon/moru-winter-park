import test from 'node:test';import assert from 'node:assert/strict';
import * as W from '../dist/wardrobe.js';
import {createCompanion} from '../dist/companion.js';
const neck=['wrap-berry','wrap-ice','wrap-cream','wrap-forest','wrap-ink','velvet-wine','velvet-pine','cowl-oat','cowl-rose','cowl-sea','soft-scarf','neck-ribbon','bow-tie','bell','winter-cape','snow-pendant'];
const base={fur:'#f4eee5',furTop:null,fluff:90,roundness:50};
// Codes as written by the release that still sold them: WIRE position + 1, three to a carrier.
const mark=(...n)=>.7+n.concat(0,0,0).slice(0,3).reduce((c,x)=>c*128+x,0)/1e7;
test('neck items are gone from the catalogue and the picker',()=>{
 assert.ok(!('neck' in W.wardrobeSlots));assert.ok(!W.wardrobeCategories.some(([id])=>id==='neck'));
 for(const id of neck)assert.ok(!W.wardrobeItems.includes(id),id);
});
test('a look saved with a neck item loads, saves and keeps every other choice',()=>{
 for(const id of neck){
  const look=W.validateAppearance({...base,accessory:'cat-ears,'+id+',eyes-heart'});assert.equal(look.accessory,'cat-ears,eyes-heart',id);
  assert.equal(W.validateAppearance({...base,accessory:id}).accessory,'none',id);
  assert.equal(W.wireAppearance(look).accessory,'cat-ears,eyes-heart');
 }
});
test('neck items packed in the decimals of an old save decode to nothing and shift no other garment',()=>{
 // wrap-berry is entry 0, velvet-pine 4, and puffer-red sits after the later wraps and cowls.
 const back=W.readAppearance({...base,accessory:'eyes-heart',roundness:50+mark(1,5)});assert.equal(back.accessory,'eyes-heart');assert.equal(back.roundness,50);
 const coat=W.readAppearance({...base,accessory:'eyes-heart',...W.wireAppearance({...base,accessory:'puffer-red,beanie-oat'})});assert.deepEqual(new Set(coat.accessory.split(',')),new Set(['puffer-red','beanie-oat']));
 const code=W.wireAppearance({...base,accessory:'puffer-red'}).roundness,mixed=W.readAppearance({...base,accessory:'none',roundness:50+mark(1,Math.round((code-50-.7)*1e7/128**2))});assert.equal(mixed.accessory,'puffer-red');
});
test('no character mounts neck geometry, whatever an old save asks for',()=>{
 const pet=createCompanion({detail:'remote'});pet.customize({...base,accessory:'puffer-red,'+neck.join(',')});pet.pose({time:1});
 pet.group.traverse(o=>assert.ok(!neck.includes(o.name)&&!/scarf/.test(o.name),o.name));assert.ok(pet.group.getObjectByName('puffer-red').visible);pet.dispose();
});
