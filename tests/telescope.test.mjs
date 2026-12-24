import test from 'node:test';
import assert from 'node:assert/strict';
import {planetPosition,moonPosition,ringTilt,galileanMoons,telescopeTargets,targetAltitude} from '../dist/telescope-targets.js';
const RAD=Math.PI/180,separation=(a,b)=>Math.acos(Math.min(1,Math.sin(a.dec*RAD)*Math.sin(b.dec*RAD)+Math.cos(a.dec*RAD)*Math.cos(b.dec*RAD)*Math.cos((a.ra-b.ra)*RAD)))/RAD;
test('planets land where they really were: the 2020 great conjunction',()=>{
 const ms=Date.UTC(2020,11,21,18),j=planetPosition('jupiter',ms),s=planetPosition('saturn',ms);
 assert.ok(separation(j,s)<.25,'0.1 degrees apart that night');assert.ok(Math.abs(j.ra-302.5)<1&&Math.abs(j.dec+20.5)<.6);
});
test('the moon covers Saturn-side sky at the right pace and the rings open and close',()=>{
 const full=Date.UTC(2025,8,7,18),sun={ra:166.5,dec:5.8};assert.ok(separation(moonPosition(full),sun)>177,'total eclipse of 7 September 2025: opposite the sun');
 assert.ok(Math.abs(ringTilt(Date.UTC(2017,9,15)))/RAD>26,'widest in 2017');assert.ok(Math.abs(ringTilt(Date.UTC(2025,2,23)))/RAD<1.5,'edge-on in March 2025');
});
test('every target has a finite place, two magnifications and a reachable focus',()=>{
 const ms=Date.UTC(2026,11,24,12),site={latitude:37.5665,longitude:126.978};
 for(const t of telescopeTargets){assert.ok(Math.abs(targetAltitude(t,ms,site))<=90,t.id);assert.ok(t.fields[0]>t.fields[1]&&t.focus>.2&&t.focus<.8);}
 for(const x of galileanMoons(ms))assert.ok(Math.abs(x)<=26.4);
});
