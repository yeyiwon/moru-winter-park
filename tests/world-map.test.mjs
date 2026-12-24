import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createWorldMap,mapFacilities,projectMap,quietLabels,tripText,placeCard} from '../dist/world-map.js';
import {mapSpace,mapRoute} from '../dist/map-space.js';
import {worldAtlas} from '../dist/map-atlas.js';
import {alpineHeight} from '../dist/resort-layout.js';
import {canStandAt} from '../dist/movement.js';
const place=id=>mapFacilities.find(p=>p.id===id);
function mount(t,{calm=true}={}){
 const frames=[],dom=new JSDOM('<dialog id="map"></dialog>');t.after(()=>dom.window.close());const w=dom.window,d=w.document;w.matchMedia=()=>({matches:calm});w.labPlayerState={x:0,y:.9,z:24,yaw:0};
 Object.assign(globalThis,{window:w,document:d,getComputedStyle:w.getComputedStyle.bind(w),matchMedia:w.matchMedia,requestAnimationFrame:f=>frames.push(f),cancelAnimationFrame(){},devicePixelRatio:1});
 w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(o,k)=>o[k]||(()=>{})});
 const root=d.querySelector('#map');Object.defineProperties(root,{clientWidth:{value:844},clientHeight:{value:390}});root.getBoundingClientRect=()=>({left:0,top:0,width:844,height:390});
 const trips=[],map=createWorldMap(root,{onTravel:id=>trips.push(id)});map.show();return{w,root,map,trips,frames};
}
test('five districts plus every lift and gondola station have safe map arrivals',()=>{
 assert.deepEqual(mapFacilities.map(p=>p.id).sort(),['onsen','park','quiz','ski','ski-forest','ski-gondola-base','ski-middle','ski-peak','ski-ridge-base','ski-ridge-top','ski-right-base','tree']);
 for(const p of mapFacilities)assert.ok(canStandAt(p.x,p.z),p.id);
});
test('the map keeps the village plan, and folds the mountain without tearing or reordering it',()=>{
 assert.deepEqual(mapSpace(-77,3,57),[-77,3,57]);const a=mapSpace(50,20,-44.99),b=mapSpace(50,20,-45.01);assert.ok(Math.hypot(...a.map((n,i)=>n-b[i]))<.1);
 for(let z=-60;z>-1950;z-=30){assert.ok(mapSpace(0,0,z-30)[2]<mapSpace(0,0,z)[2]);assert.ok(mapSpace(10,0,z)[0]>mapSpace(-10,0,z)[0]);}
 for(const p of mapFacilities){const q=projectMap(p);assert.ok(q.x>0&&q.x<worldAtlas.width&&q.y>0&&q.y<worldAtlas.height,p.id);}
});
test('routes follow walkways and real rides, and lifts never carry anyone down',()=>{
 const up=mapRoute(place('park'),place('ski-peak')),down=mapRoute(place('ski-forest'),place('park'));
 assert.deepEqual(up.legs.map(l=>l.kind),['walk','gondola']);assert.match(tripText(up).legs,/^걸어서 [\d,]+ m, 곤돌라 [\d,]+ m$/);
 assert.ok(!down.legs.some(l=>l.kind==='lift'));assert.ok(down.legs.some(l=>l.kind==='ski'));
 for(const from of mapFacilities)for(const to of mapFacilities)if(from!==to){const r=mapRoute(from,to);assert.ok(r,from.id+'→'+to.id);let end=[from.x,from.y||0,from.z];for(const l of r.legs){assert.ok(Math.hypot(...l.points[0].map((n,i)=>n-end[i]))<1.5,from.id+'→'+to.id);end=l.points.at(-1);if(l.kind==='walk')for(const p of l.points)if(p[2]<-60)assert.ok(Math.abs(p[1]-alpineHeight(p[0],p[2]))<4);}}
});
test('choosing a place shows its route; only the button travels',t=>{
 const {root,map,trips}=mount(t);assert.equal(root.querySelectorAll('.wm-row').length,12);
 root.querySelector('.wm-name[data-place=onsen]').click();assert.equal(map.chosen,'onsen');assert.deepEqual(trips,[]);assert.ok(map.route.length>50);
 const row=root.querySelector('.wm-row[data-place=onsen]'),card=root.querySelector('.wm-card');assert.equal(row.getAttribute('aria-pressed'),'true');assert.equal(card.hidden,false);
 assert.match(card.querySelector('.wm-sum').textContent,/^\d+ m · 약 /);assert.match(card.querySelector('li').textContent,/^걸어서 \d+ m$/);assert.match(root.querySelector('[role=status]').textContent,/걸어서/);
 card.querySelector('.wm-go').click();assert.deepEqual(trips,['onsen']);row.click();assert.equal(map.chosen,null);assert.equal(card.hidden,true);
});
test('dragging and pinching move the map without choosing anything, inside its bounds',t=>{
 const {w,root,map}=mount(t),ink=root.querySelector('.wm-ink'),send=(type,id,x,y)=>{const e=new w.MouseEvent(type,{clientX:x,clientY:y,bubbles:true,button:0});Object.defineProperty(e,'pointerId',{value:id});ink.dispatchEvent(e);};
 send('pointerdown',1,400,200);send('pointerdown',2,500,200);send('pointermove',1,350,200);send('pointermove',2,560,200);assert.ok(map.view.zoom>1.9&&map.view.zoom<2.3);send('pointerup',1,350,200);send('pointerup',2,560,200);
 const before=map.view;send('pointerdown',1,400,200);send('pointermove',1,340,200);send('pointerup',1,340,200);assert.ok(map.view.x>before.x);assert.equal(map.chosen,null);
 send('pointerdown',1,400,200);send('pointermove',1,-9000,200);send('pointerup',1,-9000,200);assert.ok(map.view.x<=worldAtlas.content.right);
});
test('names yield by importance, never the first',()=>{assert.deepEqual([...quietLabels([{id:'a',x:0,y:0,w:50,h:20},{id:'b',x:30,y:5,w:50,h:20},{id:'c',x:60,y:5,w:50,h:20}])],['b']);});
test('Escape lets go of the place before it closes the map, and keeps the keyboard on the map',t=>{
 const {w,root,map}=mount(t),press=()=>{const e=new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true});w.document.activeElement.dispatchEvent(e);return e.defaultPrevented;};
 root.setAttribute('open','');map.select('ski-peak');root.querySelector('.wm-go').focus();assert.equal(press(),true);assert.equal(map.chosen,null);assert.ok(root.contains(w.document.activeElement));assert.equal(press(),false);
});
test('the card stays inside the open map, never on its own marker, and yields to the route',()=>{
 const area={x:280,y:24,w:1060,h:850},size={w:236,h:190};
 for(let x=290;x<1330;x+=40)for(let y=30;y<860;y+=40){const c=placeCard({x,y},size,area);assert.ok(c.x>=area.x&&c.x+size.w<=area.x+area.w&&c.y>=area.y&&c.y+size.h<=area.y+area.h);assert.ok(!(x>c.x&&x<c.x+size.w&&y>c.y&&y<c.y+size.h),`${x},${y}`);}
 const route=Array.from({length:12},(_,i)=>({x:760+i*20,y:430}));assert.notEqual(placeCard({x:700,y:430},size,area,route).side,'right');
});
test('a frame stamped before the map opened cannot throw the view off the world',t=>{
 const {root,frames}=mount(t,{calm:false});frames.shift()(performance.now()-900);
 const zoom=+/scale\(([^)]+)\)/.exec(root.querySelector('.wm-plate').style.transform)[1];assert.ok(zoom>0&&zoom<20,`scale ${zoom}`);
});
