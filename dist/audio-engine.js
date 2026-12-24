import {createFireworkMusic} from './firework-music.js';
import {showTrack} from './show-tracks.js';
import {serverNow} from './server-clock.js';
import {nearestSources,surfaceAt} from './audio-world.js';
const instances=new WeakMap();
const defaults={master:.8,music:.75,ambient:.35,effects:.55,muted:false,musicEnabled:true,ambientEnabled:true,effectsEnabled:true};
export function normalizedAudioSettings(value={}){const s={...defaults};for(const key of ['master','music','ambient','effects'])if(Number.isFinite(value[key]))s[key]=Math.max(0,Math.min(1,value[key]));for(const key of ['muted','musicEnabled','ambientEnabled','effectsEnabled'])if(typeof value[key]==='boolean')s[key]=value[key];return s;}
export function getAudioEngine(win=window){if(!instances.has(win))instances.set(win,createAudioEngine(win));return instances.get(win);}
export function createAudioEngine(win=window){
 const doc=win.document;let disposed=false,lastSpatial=-Infinity,lastListener=-Infinity,spatialPosition=null;const voices=new Set(),stepVoices=new Set();let saved={};try{saved=JSON.parse(win.localStorage.getItem('winter-audio-v2'))||{};if(!win.localStorage.getItem('winter-audio-v2')){saved.musicEnabled=win.localStorage.getItem('lab-music')!=='off';saved.effectsEnabled=win.localStorage.getItem('lab-sound')!=='off';const m=win.localStorage.getItem('lab-music-volume-v2');if(m!==null)saved.music=Math.min(1,Number(m)/.18);}
  // One-time lift: effect volumes saved under an older, quieter default come up to the current 55% default.
  if(!win.localStorage.getItem('winter-audio-effects-55')){if(Number.isFinite(saved.effects)&&saved.effects<.55)saved.effects=.55;win.localStorage.setItem('winter-audio-effects-55','1');}}catch{}
 let state=normalizedAudioSettings(saved),ctx=null,master,buses,noise,glide=null,lastWorld=null;let showMusic=null,lastShow=null,showDuck=1,performanceActive=false;const listeners=new Set(),media=new Map(),ambience=new Map(),lastEffect=new Map();let activeEffects=0;
 function publish(){try{win.localStorage.setItem('winter-audio-v2',JSON.stringify(state));}catch{}for(const fn of listeners)fn({...state});}
 function settings(next){state=normalizedAudioSettings({...state,...next});mix();publish();}
 function mix(){if(!ctx)return;const now=ctx.currentTime;master.gain.setTargetAtTime(state.muted?0:state.master,now,.05);for(const [name,calibration]of [['music',.18],['ambient',.24],['effects',.4]])buses[name].gain.setTargetAtTime(state[name+'Enabled']?state[name]*calibration:0,now,.05);}
 function connectMedia(audio){if(!ctx||disposed)return null;if(media.get(audio))return media.get(audio);const source=ctx.createMediaElementSource(audio),gain=ctx.createGain();source.connect(gain).connect(buses.music);const entry={source,gain,level:1};media.set(audio,entry);audio.volume=1;return entry;}
 function unlock(){if(disposed)return false;try{if(!ctx){const Audio=win.AudioContext||win.webkitAudioContext;if(!Audio)return false;ctx=new Audio();master=ctx.createGain();const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=12;limiter.ratio.value=8;limiter.attack.value=.004;limiter.release.value=.25;master.connect(limiter).connect(ctx.destination);buses=Object.fromEntries(['music','ambient','effects'].map(k=>{const n=ctx.createGain();n.connect(master);return[k,n]}));noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate);let brown=0;const data=noise.getChannelData(0);for(let i=0;i<data.length;i++){brown=(brown+(Math.random()*2-1)*.055)/1.015;data[i]=brown*3;}for(const audio of media.keys())connectMedia(audio);mix();}if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});if(lastShow){show(lastShow,serverNow());showMusic?.resumeFromGesture();}return true;}catch{return false;}}
 function registerMedia(audio){if(!media.has(audio))media.set(audio,null);return connectMedia(audio);}
 function unregisterMedia(audio){const entry=media.get(audio);entry?.source.disconnect();entry?.gain.disconnect();audio.pause();media.delete(audio);}
 function fadeMedia(audio,value,seconds=0){const entry=connectMedia(audio);if(entry){entry.level=value;value*=showDuck;const now=ctx.currentTime;entry.gain.gain.cancelScheduledValues(now);entry.gain.gain.setValueAtTime(entry.gain.gain.value,now);entry.gain.gain.linearRampToValueAtTime(value,now+seconds);}else audio.volume=Math.max(0,Math.min(1,value*state.music*.18*state.master*(state.muted||!state.musicEnabled?0:1)));}
 function voice(kind,duration=.2,level=.1,frequency=900){if(!ctx||ctx.state!=='running'||!state.effectsEnabled||state.muted||activeEffects>=10)return null;const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),now=ctx.currentTime;source.buffer=noise;filter.type=kind==='water'?'bandpass':'lowpass';filter.frequency.value=frequency;filter.Q.value=.5;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(level,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);source.connect(filter).connect(gain).connect(buses.effects);activeEffects++;voices.add(source);source.onended=()=>{voices.delete(source);activeEffects--;source.disconnect();filter.disconnect();gain.disconnect();};source.start(now,Math.random()*4);source.stop(now+duration+.02);return source;}
 function tone(frequency,time,duration,level=.08,boing=false){if(!ctx||activeEffects>=12)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=frequency;if(boing){o.frequency.setValueAtTime(frequency,time);o.frequency.exponentialRampToValueAtTime(frequency*2.15,time+.075);o.frequency.exponentialRampToValueAtTime(frequency*1.35,time+duration);}g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(level,time+.012);g.gain.exponentialRampToValueAtTime(.0001,time+duration);o.connect(g).connect(buses.effects);activeEffects++;voices.add(o);o.onended=()=>{voices.delete(o);activeEffects--;o.disconnect();g.disconnect();};o.start(time);o.stop(time+duration+.02);return o;}
 function stopFootsteps(){for(const source of stepVoices){try{source.stop();}catch{}}stepVoices.clear();}
 function stepVoice(source){if(!source)return;stepVoices.add(source);const ended=source.onended;source.onended=()=>{stepVoices.delete(source);ended?.();};}
 function effect(kind,options={}){
  if(!ctx||ctx.state!=='running'||state.muted||!state.effectsEnabled||state.effects===0)return false;const now=ctx.currentTime,minimum=kind==='step'?.16:kind==='bubble'?.45:.07;if(now-(lastEffect.get(kind)??-99)<minimum)return false;lastEffect.set(kind,now);
  if(kind==='jump'){tone(520,now,.19,.055,true);tone(1040,now+.012,.13,.008,true);return true;}
  if(kind==='ski-land'){voice('snow',.24,.05+.09*(options.gain??.4),420);tone(74,now,.16,.03+.05*(options.gain??.4));return true;}
  if(kind==='ski-crash'){voice('snow',.55,.14,520);tone(62,now,.28,.07);return true;}
  if(kind==='ski-charge'){tone(options.tier>1?784:587,now,.12,.022);return true;}
  if(kind==='ski-boost'){voice('water',.6,.09,2100);tone(294,now,.22,.03);tone(440,now+.07,.3,.026);return true;}
  if(kind==='jump-land'){voice('snow',.075,.022,1000);return true;}
  if(kind==='step'||kind==='land'){
   stopFootsteps();
   const surfaces={snow:[600,.025],wood:[470,.021],stone:[750,.018],indoor:[520,.014],ice:[850,.018],water:[800,.03]},[freq,loud]=surfaces[options.surface]||surfaces.snow;
   const variation=.95+Math.random()*.1,landing=kind==='land',duration=landing?.14:.095;
   stepVoice(voice(options.surface==='water'?'water':'snow',duration,loud*(landing?1.2:options.running?1.08:1),freq*variation));
   if(!landing&&options.surface!=='water')stepVoice(tone(370*variation,now,.055,.006));
   return true;
  }
  if(kind.startsWith('firework-')){const gain=Math.max(0,Math.min(1,options.gain??.3));if(kind==='firework-launch'){voice('water',.75,gain*.12,1700);tone(190,now,.35,gain*.025);}else if(kind==='firework-burst'){voice('snow',1.5,gain*.65,260);voice('water',.55,gain*.16,1100);tone(46,now,.95,gain*.26);tone(92,now,.3,gain*.12);}else voice('water',.8,gain*.055,2500);return true;}
  if(kind==='scope-slew'){voice('water',1.1,.05,240);tone(88,now,1.05,.03);tone(132,now+.02,1,.012);tone(520,now+1.08,.05,.012);return true;}
  if(kind==='scope-turn'){tone(1180,now,.02,.006);return true;}
  if(kind==='scope-focus'){tone(784,now,.5,.02);tone(1175,now+.09,.7,.016);return true;}
  if(kind==='dining-pick'){tone(1650,now,.045,.012,true);tone(1240,now+.05,.05,.009,true);return true;}
  if(kind==='dining-chew'){voice('snow',.075,.02,620+Math.random()*180);return true;}
  if(kind==='sparkler'){voice('water',.45,.024,3100);return true;}
  const notes={tree:[660,880],wish:[440,554,660],'wish-rise':[880,1109],'wish-arrive':[1318,1568,1046],'lift-exit':[330,440],'tea-pour':[330,494],'cup-down':[660],'footbath':[294,440],'sliding-door':[196,220],dining:[392,494],correct:[523,659,784],wrong:[294,262],lift:[220,330],ride:[330,440],photo:[800],bubble:[520,690],bath:[262,392],tea:[330],drink:[330],eat:[280],roast:[220],warm:[262],wave:[440,554],duet:[392,494,587],move:[330],discover:[440,660],open:[392,494],close:[330],select:[440],travel:[330,440,554],quiz:[392,523]}[kind]||[440];
  if(['correct','wish'].includes(kind))duck();notes.forEach((n,i)=>tone(n,now+i*.085,kind==='wish'?.7:.34,kind==='bubble'?.025:.045));if(['bath','footbath','tea-pour','sliding-door','drink','bubble','photo'].includes(kind))voice('water',.14,.025,kind==='photo'?1700:700);return true;
 }
 function show(show,now){lastShow=show;const track=showTrack(show?.musicId),active=!!(track&&['scheduled','playing'].includes(show.state)&&now>=show.startsAt&&now<(show.endsAt??show.startsAt+track.duration*1000));if(active!==performanceActive){performanceActive=active;win.dispatchEvent(new win.CustomEvent('lab:performance-audio',{detail:{active}}));}if(!ctx)return;if(!showMusic)showMusic=createFireworkMusic(ctx,buses.music,active=>{showDuck=active?0:1;for(const entry of media.values())if(entry)entry.gain.gain.setTargetAtTime(entry.level*showDuck,ctx.currentTime,.35);});showMusic.update(show,now,!doc.hidden&&state.musicEnabled&&!state.muted);}
 function duck(){if(!ctx)return;const gain=buses.music.gain,now=ctx.currentTime,normal=state.musicEnabled?state.music*.18:0;gain.cancelScheduledValues(now);gain.setValueAtTime(gain.value,now);gain.linearRampToValueAtTime(normal*.6,now+.12);gain.linearRampToValueAtTime(normal,now+1.5);}
 function makeLoop(kind,bus){const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=noise;source.loop=true;filter.type='lowpass';filter.frequency.value={wind:520,water:950,waterfall:1800,motor:120,room:220,festival:450,leaves:1150}[kind]||800;filter.Q.value=.4;gain.gain.value=0;source.connect(filter).connect(gain);source.start(0,Math.random()*4);return{source,filter,gain,last:ctx.currentTime,stop(){source.stop();source.disconnect();filter.disconnect();gain.disconnect();},connect:bus};}
 function updateWorld(position,camera){lastWorld=position;if(!ctx||ctx.state!=='running'||doc.hidden)return;const now=ctx.currentTime,listener=ctx.listener;const set=(param,value)=>param?.setTargetAtTime(value,now,.045);if(camera&&(now-lastListener>=1/30||!spatialPosition||Math.hypot(position.x-spatialPosition.x,position.z-spatialPosition.z)>8)){lastListener=now;for(const axis of ['X','Y','Z']){set(listener['position'+axis],camera[axis.toLowerCase()]);set(listener['forward'+axis],camera['f'+axis.toLowerCase()]);set(listener['up'+axis],axis==='Y'?1:0);}}if(now-lastSpatial<.1&&spatialPosition&&Math.hypot(position.x-spatialPosition.x,position.z-spatialPosition.z)<8)return;lastSpatial=now;spatialPosition={x:position.x,z:position.z};const indoor=surfaceAt(position.x,position.z)==='indoor',nearest=nearestSources(position,4),ids=new Set(nearest.map(s=>s.id));
  for(const s of nearest){if(!ambience.has(s.id)){if(ambience.size>=6){const stale=[...ambience].filter(([id])=>!ids.has(id)).sort((a,b)=>a[1].last-b[1].last)[0];if(stale){stale[1].stop();stale[1].panner.disconnect();ambience.delete(stale[0]);}else continue;}const loop=makeLoop(s.kind,buses.ambient),panner=ctx.createPanner();panner.panningModel='equalpower';panner.distanceModel='inverse';panner.refDistance=s.radius*.25;panner.maxDistance=s.radius;panner.rolloffFactor=.3;panner.positionX.value=s.x;panner.positionY.value=s.y;panner.positionZ.value=s.z;loop.gain.connect(panner).connect(buses.ambient);loop.panner=panner;ambience.set(s.id,loop);}const node=ambience.get(s.id);node.last=now;node.gain.gain.setTargetAtTime(state.ambientEnabled?s.gain*(indoor&&s.kind==='wind'?.12:1):0,now,.45);}
  for(const [id,node]of ambience)if(!ids.has(id)){node.gain.gain.setTargetAtTime(0,now,.2);if(now-node.last>1.2){node.stop();node.panner.disconnect();ambience.delete(id);}}
 }
 // Edge noise and air rush are separate loops: a carve hisses, a drift roars, flight leaves only wind.
 let rush=null;
 function ski({active=false,speed=0,lean=0,brake=false,drift=0,air=0,immediate=false}={}){
  if(immediate){glide?.stop();rush?.stop();glide=rush=null;return;}if(!ctx||ctx.state!=='running')return;
  const now=ctx.currentTime,intensity=active&&speed>.15&&!doc.hidden?Math.min(1,speed/30):0;
  if(intensity&&!glide){glide=makeLoop('water',buses.effects);glide.gain.connect(buses.effects);rush=makeLoop('wind',buses.effects);rush.gain.connect(buses.effects);}
  if(!glide)return;
  const edge=Math.min(1.4,Math.abs(lean)*.7+(brake?.6:0)+(drift?.6:0)),contact=air>0?0:1;
  glide.gain.gain.setTargetAtTime(contact*intensity*(.15+edge*.24),now,.06);glide.filter.frequency.setTargetAtTime(350+intensity*1100+edge*1100,now,.08);
  rush.gain.gain.setTargetAtTime(intensity*intensity*.34,now,.2);rush.filter.frequency.setTargetAtTime(320+intensity*900+(air>0?260:0),now,.2);
  if(!intensity&&now-glide.last>1){glide.stop();rush.stop();glide=rush=null;}else if(intensity)glide.last=now;
 }
 function quiet(){stopFootsteps();ski();for(const node of ambience.values())node.gain.gain.setTargetAtTime(0,ctx.currentTime,.04);}
 const engine={unlock,settings,effect,stopFootsteps,show,ski,updateWorld,registerMedia,unregisterMedia,fadeMedia,duck,dispose,get state(){return{...state}},get context(){return ctx},get showAudioBlocked(){return state.musicEnabled&&!state.muted&&state.master>0&&state.music>0&&(!ctx||ctx.state!=='running'||!!showMusic?.blocked);},subscribe(fn){listeners.add(fn);fn({...state});return()=>listeners.delete(fn);},tone(kind){if(!unlock()||state.muted||!state.effectsEnabled)return false;const now=ctx.currentTime;for(const [hz,amplitude] of kind==='rich'?[[220,.54],[440,.28],[660,.18]]:[[220,1]])tone(hz,now,.75,.12*amplitude);return true;}};
 function visibility(){if(!ctx)return;if(doc.hidden){quiet();ctx.suspend().catch(()=>{});}else if(lastWorld)unlock();}
 function pageshow(event){if(event.persisted&&!doc.hidden&&ctx)unlock();}
 function blur(){if(ctx)quiet();}function pause(){stopFootsteps();if(ctx)ski();}function pagehide(event){if(event.persisted){if(ctx)ctx.suspend().catch(()=>{});}else dispose();}
 const bindings=[[doc,'pointerdown',unlock,true],[doc,'touchend',unlock,true],[doc,'keydown',unlock,true],[doc,'visibilitychange',visibility],[win,'blur',blur],[win,'lab:pause',pause],[win,'pagehide',pagehide],[win,'pageshow',pageshow]];
 for(const [target,type,fn,capture]of bindings)target.addEventListener(type,fn,!!capture);
 function dispose(){if(disposed)return;disposed=true;showMusic?.dispose();for(const [target,type,fn,capture]of bindings)target.removeEventListener(type,fn,!!capture);for(const source of voices){try{source.stop();}catch{}source.disconnect();}voices.clear();for(const loop of ambience.values()){loop.stop();loop.panner.disconnect();}ambience.clear();glide?.stop();rush?.stop();glide=null;for(const audio of [...media.keys()])unregisterMedia(audio);listeners.clear();lastEffect.clear();noise=null;lastWorld=null;ctx?.close?.().catch(()=>{});instances.delete(win);if(win.labAudio===engine)win.labAudio=null;}

 win.labAudio=engine;return engine;
}
