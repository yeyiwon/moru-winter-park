// Phase 01-B browser check: touch HUD layout, multi-touch move + look, rotation, menu hand-off and ski controls.
// Touch emulation only. A physical phone is never claimed by this script.
import fs from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const origin=process.env.PROFILE_URL||'http://127.0.0.1:4173',out=process.env.QA_OUTPUT||'qa/immersive-v67/mobile';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw Error('Local server required');
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding',...(process.env.CHROME_ARGS||'').split(' ').filter(Boolean)]});
const report={checks:[],errors:[],environment:{note:'touch emulation; physical iPhone/Android UNKNOWN'}};
function check(name,ok,data){report.checks.push({name,ok:!!ok,data});console.log(ok?'PASS':'FAIL',name,ok?'':JSON.stringify(data));}
const state=page=>page.evaluate(()=>{const s=getWinterCameraState();return{yaw:s.yaw,rendered:s.rendered.yaw,distance:s.distance,x:labPlayerState.x,y:labPlayerState.y,z:labPlayerState.z,speed:labPlayerState.speed,mode:labPlayerState.mode,brake:labPlayerState.brake,controls:document.body.dataset.controls||'walk',idle:document.body.classList.contains('hud-idle'),studio:document.body.classList.contains('studio-open'),hint:!document.querySelector('#rotate-hint').hidden&&getComputedStyle(document.querySelector('#rotate-hint')).display!=='none'};});
const rects=page=>page.evaluate(()=>{const out={};for(const id of ['joystick','hud-map','run-button','jump-button','brake-button','chat-toggle','emote-toggle','open-settings']){const el=document.getElementById(id);if(!el)continue;const style=getComputedStyle(el),r=el.getBoundingClientRect();if(el.hidden||style.display==='none'||style.visibility==='hidden'||!r.width)continue;out[id]={x:r.x,y:r.y,w:r.width,h:r.height};}return{rects:out,width:innerWidth,height:innerHeight};});
function layout({rects,width,height}){const problems=[],ids=Object.keys(rects);for(const id of ids){const r=rects[id];if(r.x<0||r.y<0||r.x+r.w>width+.5||r.y+r.h>height+.5)problems.push(id+' leaves the screen');if(Math.min(r.w,r.h)<43.5)problems.push(id+' is smaller than 44px');}for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=rects[ids[i]],b=rects[ids[j]];if(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h)problems.push(ids[i]+' overlaps '+ids[j]);}return problems;}
const centre=r=>({x:r.x+r.w/2,y:r.y+r.h/2}),near=(a,b,e)=>Math.abs(a-b)<=e;
try{
 const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}),page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
 await ctx.addInitScript(()=>{localStorage.setItem('lab-music','off');localStorage.setItem('winter-render-mode','low');});
 page.on('pageerror',e=>report.errors.push(e.message));await page.route('**/__dev/events',r=>r.abort());
 await page.route('**/park.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace(/}\s*$/,';window.__qa={experience,placePlayer};\n}')});});
 await ctx.request.post(origin+'/api/join',{headers:{Origin:origin},data:{name:'가로조작검증'}});await page.goto(origin);
 await page.waitForFunction(()=>window.__qa&&window.labSocialJoined&&window.getWinterCameraState,null,{timeout:300000});await page.locator('#world-loading').waitFor({state:'hidden',timeout:300000});await page.waitForTimeout(800);
 let points=[];const touch=async(type)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(p=>({x:p.x,y:p.y,id:p.id,radiusX:8,radiusY:8,force:1}))});
 const down=async(id,x,y)=>{points.push({id,x,y});await touch('touchStart');},move=async(id,x,y)=>{Object.assign(points.find(p=>p.id===id),{x,y});await touch('touchMove');},up=async id=>{points=points.filter(p=>p.id!==id);await touch(points.length?'touchEnd':'touchEnd');};
 const first=await rects(page);check('landscape 844×390: every control is on screen, 44px or larger, and none overlap',!layout(first).length,layout(first));
 check('landscape shows no rotate hint',!(await state(page)).hint);await page.screenshot({path:out+'/landscape-844.png'});
 // Left thumb walks while the right thumb turns the view.
 const joy=centre(first.rects.joystick),start=await state(page);await down(1,joy.x,joy.y);await move(1,joy.x,joy.y-34);
 await page.waitForFunction(o=>Math.hypot(labPlayerState.x-o.x,labPlayerState.z-o.z)>.5,start,{timeout:120000});
 const walking=await state(page);await down(2,620,170);for(let i=1;i<=5;i++)await move(2,620-i*20,170);
 // Touch moves are delivered frame-aligned, so wait for the last one before sampling.
 await page.waitForFunction(y=>getWinterCameraState().yaw-y>.39,walking.yaw,{timeout:60000}).catch(()=>{});const turning=await state(page);
 check('the right thumb turns the view while the left thumb keeps walking',near(turning.yaw-walking.yaw,.4,.03)&&near(turning.rendered-walking.rendered,turning.yaw-walking.yaw,1e-6),{delta:turning.yaw-walking.yaw});
 await page.waitForFunction(o=>Math.hypot(labPlayerState.x-o.x,labPlayerState.z-o.z)>.4,turning,{timeout:120000});check('walking continues during and after the turn',true);
 const jumpAt=centre(first.rects['jump-button']),ground=(await state(page)).y;await down(3,jumpAt.x,jumpAt.y);
 await page.waitForFunction(y=>labPlayerState.y>y+.1,ground,{timeout:120000}).then(()=>check('a third finger jumps without releasing move or look',true),()=>check('a third finger jumps without releasing move or look',false));
 await page.screenshot({path:out+'/landscape-move-look-jump.png'});await up(3);await up(2);await up(1);
 await page.waitForFunction(()=>labPlayerState.speed<.2&&!document.querySelector('#joystick').classList.contains('active'),null,{timeout:120000});check('lifting the thumbs stops the visitor and recentres the stick',true);
 const zoomFrom=await state(page);await down(4,500,180);await down(5,600,180);await move(5,680,180);await move(4,420,180);await up(5);await up(4);check('a two-finger spread on the world zooms in',(await state(page)).distance<zoomFrom.distance,{from:zoomFrom.distance,to:(await state(page)).distance});
 await page.evaluate(()=>{const s=document.querySelector('#look-sensitivity');s.value='200';s.dispatchEvent(new Event('input',{bubbles:true}));});
 const fast=await state(page);await down(6,620,170);for(let i=1;i<=5;i++)await move(6,620-i*20,170);await up(6);check('touch look follows the sensitivity setting',near((await state(page)).yaw-fast.yaw,.8,.06),{delta:(await state(page)).yaw-fast.yaw});
 await page.evaluate(()=>{const s=document.querySelector('#look-sensitivity');s.value='100';s.dispatchEvent(new Event('input',{bubbles:true}));});
 // Menu hand-off.
 await page.locator('#open-settings').tap();await page.waitForFunction(()=>document.body.classList.contains('studio-open'),null,{timeout:20000});const menu=await state(page);
 await down(7,60,200);await move(7,160,200);await up(7);const under=await state(page);check('with settings open a drag neither turns the view nor moves the visitor',near(under.yaw,menu.yaw,1e-9)&&Math.hypot(under.x-menu.x,under.z-menu.z)<.05,{menu,under});
 await page.screenshot({path:out+'/landscape-settings.png'});await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.body.classList.contains('studio-open'),null,{timeout:20000});
 const back=await state(page);await down(8,620,170);await move(8,560,170);await up(8);check('touch look returns as soon as the menu closes',Math.abs((await state(page)).yaw-back.yaw)>.1);
 // Idle dimming.
 await page.waitForFunction(()=>document.body.classList.contains('hud-idle'),null,{timeout:20000});const dim=await page.evaluate(()=>getComputedStyle(document.querySelector('#jump-button')).filter);
 await down(9,620,300);const awake=await state(page);await up(9);check('untouched controls recede and return on the next touch',/opacity/.test(dim)&&!awake.idle,{dim,awake:awake.idle});
 // Ski controls.
 await page.evaluate(async()=>{const {skiStarts}=await import('/resort-layout.js'),p=skiStarts[0];__qa.placePlayer(p,0);__qa.experience.proximity(p.x,p.z);__qa.experience.show('slope-'+p.id);});
 await page.locator('#place-actions button').first().tap();await page.waitForFunction(()=>document.body.dataset.controls==='ski',null,{timeout:60000});await page.waitForTimeout(600);
 const ski=await rects(page);check('ski shows joystick, jump and brake only, without overlap',ski.rects.joystick&&ski.rects['jump-button']&&ski.rects['brake-button']&&!ski.rects['run-button']&&!layout(ski).length,{shown:Object.keys(ski.rects),problems:layout(ski)});
 const sj=centre(ski.rects.joystick);await down(10,sj.x,sj.y);await move(10,sj.x+10,sj.y-30);await page.waitForFunction(()=>labPlayerState.mode==='ski'&&labPlayerState.speed>.5,null,{timeout:120000});check('the joystick launches and steers the skier',true);
 const brakeAt=centre(ski.rects['brake-button']);await down(11,brakeAt.x,brakeAt.y);await page.waitForFunction(()=>labPlayerState.brake===true,null,{timeout:60000}).then(()=>check('the brake works while the joystick is held',true),()=>check('the brake works while the joystick is held',false));
 await page.screenshot({path:out+'/landscape-ski.png'});await up(11);await up(10);await page.locator('#stop-ride').tap();await page.waitForFunction(()=>(document.body.dataset.controls||'walk')==='walk',null,{timeout:60000});
 // Rotation and other sizes.
 const held=centre((await rects(page)).rects.joystick);await down(12,held.x,held.y);await move(12,held.x,held.y-34);await page.setViewportSize({width:390,height:844});await page.waitForTimeout(1200);
 check('rotating the phone releases a held joystick instead of walking on',await page.evaluate(()=>!document.querySelector('#joystick').classList.contains('active')));points=[];await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
 const portrait=await rects(page);check('portrait 390×844 layout is clean after rotation',!layout(portrait).length,layout(portrait));
 check('portrait suggests landscape without blocking the world',(await state(page)).hint&&await page.evaluate(()=>{const r=document.querySelector('#rotate-hint').getBoundingClientRect();return r.height<60&&r.width<innerWidth&&document.elementFromPoint(innerWidth/2,innerHeight/2)?.id==='park-canvas';}));
 await page.screenshot({path:out+'/portrait-390-hint.png'});await page.locator('#rotate-hint button').tap();check('the hint closes on request',!(await state(page)).hint);
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(900);await page.setViewportSize({width:390,height:844});await page.waitForTimeout(900);check('and does not return in the same session',!(await state(page)).hint);
 for(const [w,h]of [[667,375],[932,430],[360,740]]){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(900);const r=await rects(page);check(`layout ${w}×${h} is clean`,!layout(r).length,layout(r));if(w===667)await page.screenshot({path:out+'/landscape-667.png'});}
 check('no page errors',!report.errors.length,report.errors);
}catch(e){report.failure=e.stack;process.exitCode=1;console.error(e.stack);}finally{report.passed=report.checks.filter(c=>c.ok).length;report.total=report.checks.length;await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2));await browser.close();}
console.log(report.passed+'/'+report.total);if(report.checks.some(c=>!c.ok))process.exitCode=1;
