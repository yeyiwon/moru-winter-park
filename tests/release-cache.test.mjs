import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {preloadModules,releaseServiceWorker,stampReleaseHTML} from '../scripts/production-assets.mjs';
const source=fs.readFileSync('dist/sw.js','utf8'),files={'/index.html':'<head></head>','/app.js':'export const version=46;','/brand/logo.svg':'<svg/>','/lazy-example.js':'export const lazy=true;'};
const worker=releaseServiceWorker(source,files),cacheName=worker.match(/const CACHE='([^']+)'/)[1],html=stampReleaseHTML(files['/index.html'],worker);
async function install({staleJS=false,staleHTML=false,pages=[]}={}){
 const events={},saved=new Map(),deleted=[],activations=[];
 vm.runInNewContext(worker,{self:{location:{href:'https://winter.test/sw.js',origin:'https://winter.test'},addEventListener:(name,handler)=>events[name]=handler,skipWaiting:async()=>activations.push(saved.size),clients:{matchAll:async()=>pages}},URL,Request,Response,crypto,caches:{keys:async()=>['winterlight-old',cacheName,'unrelated-cache'],open:async()=>({match:async()=>undefined,put:async(req,r)=>saved.set(req.url,await r.text())}),delete:async key=>deleted.push(key)},fetch:async request=>{const p=new URL(request.url).pathname;return new Response(p==='/'||p==='/index.html'?(staleHTML?'<head></head>':html+'<script>/* provider injection */</script>'):p==='/app.js'?(staleJS?'old code':files[p]):files[p]||'asset');}});
 let task;events.install({waitUntil:p=>task=p});return{task,saved,deleted,activations,events};
}
test('release id follows app code, HTML and branding without including release metadata',()=>{
 for(const name of Object.keys(files))assert.notEqual(releaseServiceWorker(source,{...files,[name]:files[name]+'changed'}).match(/const CACHE='([^']+)'/)[1],cacheName);
 assert.equal(releaseServiceWorker(source,{...files,'/release.json':'revision'}),worker);
 assert.equal(releaseServiceWorker(source,{...files,'/brand/README.md':'authoring notes'}),worker);
});
test('cache accepts injected provider HTML carrying the same release stamp',async()=>{const r=await install();await r.task;assert.equal(r.saved.get('https://winter.test/app.js'),files['/app.js']);assert.equal(r.saved.get('https://winter.test/lazy-example.js'),files['/lazy-example.js']);assert.equal(r.deleted.length,0);});
test('a release swap mid-install discards the partial cache without activating it',async()=>{for(const change of [{staleJS:true},{staleHTML:true}]){const r=await install(change);await assert.rejects(r.task,/release changed|Release changed/);assert.deepEqual(r.deleted,[cacheName]);assert.equal(r.activations.length,0);}});
test('a verified update never replaces controllers beneath an open world and preserves its cohort',async()=>{
 const r=await install({pages:[{id:'existing-world'}]});await r.task;assert.deepEqual(r.activations,[]);
 let active;r.events.activate({waitUntil:p=>active=p});await active;assert.deepEqual(r.deleted,[]);
});
test('unused older cohorts are collected without deleting unrelated caches',async()=>{
 const r=await install();await r.task;let active;r.events.activate({waitUntil:p=>active=p});await active;assert.deepEqual(r.deleted,['winterlight-old']);
});
test('every statically imported module is preloaded once with its exact address',()=>{
 const site={'/app.js':'import{a}from"./a.js?v=2";import"./b.js";const later=()=>import("./lazy.js");','/a.js':'export*from"./deep/c.js";','/b.js':'import*as C from"./deep/c.js";','/deep/c.js':'export const c="import x from \'./no.js\'";'};
 const out=preloadModules('<head></head><script type="module" src="app.js?v=1"></script>',name=>site[name]);
 assert.deepEqual([...out.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),['/a.js?v=2','/b.js','/deep/c.js']);
 assert.throws(()=>preloadModules('<head></head><script type="module" src="gone.js"></script>',()=>undefined),/missing/);
});
