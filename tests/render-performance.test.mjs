import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createLocalLights} from '../dist/local-lights.js';
import {steadyShadowTarget} from '../dist/shadow-casters.js';
import {createRenderBudget,projectedCharacterHeight} from '../dist/render-budget.js';
import {reuseStillMatrices,skipInvisibleDetail} from '../dist/render-savings.js';
import {mergeMeshGeometry} from '../dist/mesh-batch.js';
import {createCompanion} from '../dist/companion.js';
import {createLightingThemeManager} from '../dist/lighting-theme.js';
import {createFixtureGlow} from '../dist/fixture-glow.js';
test('batching preserves painted snow colors and uses white for unpainted vertices',()=>{
 const painted=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshStandardMaterial({vertexColors:true})),plain=new T.Mesh(new T.PlaneGeometry(2,2),painted.material);
 const colors=new Float32Array(painted.geometry.attributes.position.count*3);colors.fill(.8);painted.geometry.setAttribute('color',new T.BufferAttribute(colors,3));
 const merged=mergeMeshGeometry([painted,plain]);assert.deepEqual(Array.from(merged.attributes.color.array.slice(0,colors.length)),Array.from(colors));assert.ok(merged.attributes.color.array.slice(colors.length).every(c=>c===1));
});
test('personal lighting transitions bulbs, reflections and pooled light without recoloring fixed landmarks',()=>{
 const scene=new T.Scene(),fixture=new T.Group();fixture.userData.lampGlow=[{y:3,power:24}];scene.add(fixture);
 const bulb=new T.Mesh(new T.SphereGeometry(.1),new T.MeshStandardMaterial({color:'#ffd5a1',emissive:'#ffd5a1'}));bulb.material.userData.lightingTheme='personal';fixture.add(bulb);
 const fixed=new T.PointLight('#ffab72',10,10);fixed.position.set(80,3,0);scene.add(fixed);const fixedColor=fixed.color.clone();
 const glow=createFixtureGlow(scene),theme=createLightingThemeManager(scene),pool=createLocalLights(scene,{limit:1}),camera=new T.PerspectiveCamera(60,1,.1,100);camera.position.set(0,3,8);camera.lookAt(0,1,0);scene.updateMatrixWorld(true);
 theme.set('#91ccff',1.2);theme.update(1/60);assert.notEqual(bulb.material.color.getHexString(),'91ccff');
 for(let i=0;i<120;i++)theme.update(1/60);pool.update(1,camera,new T.Vector3(0,0,0));
 assert.equal(bulb.material.color.getHexString(),'91ccff');assert.equal(bulb.material.emissive.getHexString(),'91ccff');assert.ok(fixed.color.equals(fixedColor));
 assert.equal(glow.root.children[1].material.uniforms.lightingColor.value.getHexString(),'91ccff');assert.equal(pool.activeCount,1);
 const slot=scene.getObjectByName('pooled-local-light-0');assert.equal(slot.color.getHexString(),'91ccff');assert.equal(scene.children.filter(o=>o.isPointLight&&o.layers.isEnabled(0)).length,1);
 pool.dispose();glow.dispose();
});
test('indexed batching preserves every transformed triangle and UV without vertex expansion',()=>{
 const scene=new T.Scene(),parent=new T.Group();parent.position.set(7,3,-8);parent.rotation.y=.4;scene.add(parent);const items=[];
 for(let i=0;i<3;i++){const mesh=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial());mesh.position.set(i*4,i,-i);mesh.scale.set(1,.8,1.3);parent.add(mesh);items.push(mesh);}scene.updateMatrixWorld(true);
 const merged=mergeMeshGeometry(items),p=new T.Vector3(),q=new T.Vector3();let offset=0;
 assert.equal(merged.attributes.position.count,items.reduce((sum,m)=>sum+m.geometry.attributes.position.count,0));assert.ok(merged.attributes.position.count<merged.index.count/4);
 for(const mesh of items){for(let i=0;i<mesh.geometry.index.count;i++){const local=mesh.geometry.index.getX(i),target=merged.index.getX(offset+i);p.fromBufferAttribute(mesh.geometry.attributes.position,local).applyMatrix4(mesh.matrixWorld);q.fromBufferAttribute(merged.attributes.position,target);assert.ok(p.distanceTo(q)<.000002);assert.equal(merged.attributes.uv.getX(target),mesh.geometry.attributes.uv.getX(local));}offset+=mesh.geometry.index.count;}
 const local=mergeMeshGeometry(items,{world:false});p.fromBufferAttribute(items[0].geometry.attributes.position,0).applyMatrix4(items[0].matrix);q.fromBufferAttribute(local.attributes.position,0);assert.ok(p.distanceTo(q)<.000001);
});
test('local lighting keeps fixtures intact, excludes hidden rooms, and uses a stable shader light count',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100);camera.position.set(0,3,15);camera.lookAt(0,2,0);camera.updateMatrixWorld();const sources=[];
 for(let i=0;i<24;i++){const light=new T.PointLight('#ffe0a1',20,12);light.position.set(i<6?i-3:100+i,3,0);scene.add(light);sources.push(light);}
 const hiddenRoom=new T.Group();hiddenRoom.visible=false;const hidden=new T.PointLight('#ff0000',1000,30);hiddenRoom.add(hidden);scene.add(hiddenRoom);scene.updateMatrixWorld(true);
 const pool=createLocalLights(scene,{limit:4});pool.update(1,camera,new T.Vector3());assert.equal(pool.sourceCount,25);assert.equal(pool.activeCount,4);assert.ok(sources.every(light=>light.visible));assert.ok(sources.every(light=>!light.layers.isEnabled(0)));
 const active=[];scene.traverseVisible(o=>{if(o.isPointLight&&o.layers.test(camera.layers))active.push(o);});assert.equal(active.length,4);assert.ok(active.every(light=>light.color.getHexString()==='ffe0a1'&&Math.abs(light.position.x)<5));
 sources.forEach(light=>light.visible=false);pool.update(1,camera,new T.Vector3());assert.equal(pool.activeCount,0);assert.equal(active.length,4);pool.dispose();assert.ok(sources.every(light=>light.layers.isEnabled(0)));
});
test('automatic resolution responds to sustained slow frames, ignores pauses, and respects manual quality',()=>{
 const budget=createRenderBudget({pixelRatio:2});let now=100;for(let i=0;i<600;i++){const ms=15*budget.settings.pixelRatio**2*(budget.settings.quality==='high'?1:.85);now+=ms;budget.sample(ms,now);}assert.ok(budget.settings.pixelRatio<1.5);assert.notEqual(budget.settings.quality,'low');const reduced=budget.settings.pixelRatio;
 for(let i=0;i<500;i++){now+=1000;budget.sample(1000,now);}assert.equal(budget.settings.pixelRatio,reduced);
 budget.setMode('high');for(let i=0;i<500;i++){now+=50;budget.sample(50,now);}assert.equal(budget.settings.pixelRatio,1.5);assert.equal(budget.settings.quality,'high');
 budget.viewport(3,true);budget.setMode('auto');assert.equal(budget.settings.pixelRatio,1.5);assert.equal(budget.settings.quality,'medium');assert.equal(budget.settings.samples,2);
});
test('distance detail keeps the exact character and restores all fur in close-ups',()=>{
 const pet=createCompanion(),fur=pet.group.getObjectByName('plush-fur'),body=pet.group.getObjectByName('plush-body'),full=fur.count,matrix=fur.instanceMatrix.array.slice(),bodyPosition=body.geometry.attributes.position.array.slice();
 pet.customize({accessory:'bunny-ears,eyes-heart',fur:'#e6c4de'});const camera=new T.PerspectiveCamera(50,1,.1,1000);camera.position.set(0,3,28);pet.setViewDetail(projectedCharacterHeight(camera,pet.group.position,900));assert.ok(fur.count<full/4);assert.ok(fur.count>1000);
 pet.pose({walking:true,phase:1.2});pet.setViewDetail(260);assert.equal(fur.count,full);assert.deepEqual(fur.instanceMatrix.array,matrix);assert.deepEqual(body.geometry.attributes.position.array,bodyPosition);assert.equal(pet.group.getObjectByName('plush-ear-headband').visible,true);
});
test('auto quality gives the picture back when fewer pixels did not help, and stops hunting for a minute',()=>{
 const budget=createRenderBudget({pixelRatio:2});let now=1,drops=0,last='high';
 for(;now<62000;now+=33){budget.sample(33,now);const q=budget.settings.quality;if(q!==last&&q!=='high')drops++;last=q;}
 assert.equal(drops,1);assert.equal(budget.settings.quality,'high');
});
test('the shadow map moves in whole texels, so edges stay still while walking',()=>{
 const x=new T.Vector3(0,1,0).cross(new T.Vector3(-40,70,40)).normalize();
 for(let i=0;i<50;i++){const p=new T.Vector3(i*.037,.8,20-i*.021),out=steadyShadowTarget(p,.05,new T.Vector3()),steps=out.dot(x)/.05;assert.ok(Math.abs(steps-Math.round(steps))<1e-6);assert.ok(out.distanceTo(p)<.04);}
});
test('auto quality gives up effects before sharpness, and never on account of a slow CPU',()=>{
 const budget=createRenderBudget({pixelRatio:2});let now=1;assert.equal(budget.settings.quality,'high');
 for(let i=0;i<3000;i++){now+=40;budget.sample(40,now,6);}assert.equal(budget.settings.quality,'high','an idle GPU keeps the whole picture');
 const seen=[];for(let i=0;i<3000;i++){now+=60;if(budget.sample(60,now,55))seen.push({...budget.settings});}
 assert.equal(seen[0].quality,'medium');assert.equal(seen[0].pixelRatio,1.5);assert.ok(seen.every(s=>s.pixelRatio>=1.25));
 assert.deepEqual(seen.map(s=>s.samples),[2,2,2,0],'multisampling goes last, in the emergency step only');
});
test('still objects keep their matrix, moved and re-parented ones do not; far specks are skipped but lamps are not',()=>{
 const compose=T.Object3D.prototype.updateMatrix,intersects=T.Frustum.prototype.intersectsObject,project=T.Frustum.prototype.setFromProjectionMatrix;
 try{
  reuseStillMatrices();skipInvisibleDetail();const a=new T.Group(),b=new T.Group(),m=new T.Mesh(new T.SphereGeometry(.1),new T.MeshStandardMaterial());a.position.x=5;b.position.x=9;a.add(m);const scene=new T.Scene();scene.add(a,b);scene.updateMatrixWorld();
  assert.equal(m.matrixWorld.elements[12],5);assert.equal(m.matrixWorldNeedsUpdate,false);m.updateMatrix();assert.equal(m.matrixWorldNeedsUpdate,false);a.position.x=6;scene.updateMatrixWorld();assert.equal(m.matrixWorld.elements[12],6);b.add(m);scene.updateMatrixWorld();assert.equal(m.matrixWorld.elements[12],9);m.rotation.y=1;scene.updateMatrixWorld();assert.ok(Math.abs(m.matrixWorld.elements[0]-Math.cos(1))<1e-9);
  scene.add(m);m.position.set(0,0,-300);scene.updateMatrixWorld();const camera=new T.PerspectiveCamera(50,1,.1,9000),view=new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix);assert.equal(view.intersectsObject(m),false);m.material.emissive.set('#fff');assert.equal(view.intersectsObject(m),true);m.material.emissive.set(0);m.position.z=-20;scene.updateMatrixWorld();assert.equal(view.intersectsObject(m),true);
  m.position.z=-300;scene.updateMatrixWorld();assert.equal(new T.Frustum().setFromProjectionMatrix(new T.OrthographicCamera(-5,5,5,-5,.1,900).projectionMatrix).intersectsObject(m),true,'shadow views keep every caster');
 }finally{T.Object3D.prototype.updateMatrix=compose;T.Frustum.prototype.intersectsObject=intersects;T.Frustum.prototype.setFromProjectionMatrix=project;}
});

test('a badly overloaded GPU is relieved within seconds, still at 1.25x',()=>{
 const reach=gpu=>{const b=createRenderBudget({pixelRatio:2});let now=100;while(b.settings.quality!=='low'&&now<60000){now+=50;b.sample(50,now,gpu);}return now;};
 assert.ok(reach(40)<12000);assert.ok(reach(16)>reach(40)+4000);
 const b=createRenderBudget({pixelRatio:2});for(let now=100;now<30000;now+=50)b.sample(50,now,40);assert.equal(b.settings.pixelRatio,1.25);
});
