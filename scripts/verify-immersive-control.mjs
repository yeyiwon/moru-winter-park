// Phase 01-A browser check: mouse look, menu hand-off, sensitivity and the drag fallback.
// PLAYWRIGHT_MODULE and CHROME_PATH select the tools; only a local server is accepted.
import fs from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const origin=process.env.PROFILE_URL||'http://127.0.0.1:4173',out=process.env.QA_OUTPUT||'qa/immersive-v67';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw Error('Local server required');
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding',...(process.env.CHROME_ARGS||'').split(' ').filter(Boolean)]});
const report={checks:[],errors:[],environment:{}};
function check(name,ok,data){report.checks.push({name,ok:!!ok,data});console.log(ok?'PASS':'FAIL',name,ok?'':JSON.stringify(data));}
async function open({mobile=false,name}){
 const ctx=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile}),page=await ctx.newPage();
 await ctx.addInitScript(()=>{localStorage.setItem('lab-music','off');localStorage.setItem('winter-render-mode',localStorage.getItem('winter-render-mode')||'low');});
 page.on('pageerror',e=>report.errors.push(e.message));await page.route('**/__dev/events',r=>r.abort());
 await ctx.request.post(origin+'/api/join',{headers:{Origin:origin},data:{name}});await page.goto(origin);
 await page.waitForFunction(()=>window.labSocialJoined&&window.getWinterCameraState,null,{timeout:300000});await page.locator('#world-loading').waitFor({state:'hidden',timeout:300000});return page;
}
const view=page=>page.evaluate(()=>{const s=getWinterCameraState();return{yaw:s.yaw,pitch:s.pitch,distance:s.distance,rendered:s.rendered,locked:document.pointerLockElement===document.querySelector('#park-canvas'),look:document.body.classList.contains('mouse-look'),fallback:document.querySelector('#park-canvas').dataset.mouseDrag||null,x:labPlayerState.x,z:labPlayerState.z,studio:!!document.querySelector('#studio[open]'),blocked:document.body.matches('.studio-open,.menu-open,.chat-typing,.quiz-open')};});
const near=(a,b,e=1e-6)=>Math.abs(a-b)<=e,moved=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const lockNow=async page=>{for(let i=0;i<8;i++){await page.mouse.click(640,180);await page.waitForTimeout(700);if((await view(page)).locked)return true;}return false;};
try{
 const p=await open({name:'시점검증'});
 report.environment=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2'),e=g?.getExtension('WEBGL_debug_renderer_info');return{userAgent:navigator.userAgent,renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'UNKNOWN',finePointer:matchMedia('(hover: hover) and (pointer: fine)').matches,dpr:devicePixelRatio};});
 check('desktop starts in mouse-look mode at 100%',await p.evaluate(()=>document.querySelector('#look-mode').value==='mouse'&&document.querySelector('#look-sensitivity').value==='100'));
 const start=await view(p);await p.mouse.move(500,300);await p.mouse.move(700,340,{steps:5});await p.waitForTimeout(300);
 check('hover with a free cursor does not turn the view',near((await view(p)).yaw,start.yaw));
 await p.screenshot({path:out+'/desktop-before-look.png'});
 check('a click on open ground captures the cursor',await lockNow(p),await view(p));
 await p.waitForTimeout(1500);const held=await view(p);
 check('the look click does not walk the visitor',moved(held,start)<.05,{moved:moved(held,start)});
 await p.mouse.move(760,180,{steps:4});const turned=await view(p);
 check('mouse movement turns the requested view',turned.yaw<held.yaw-.05&&near(turned.pitch,held.pitch,.02),{from:held.yaw,to:turned.yaw});
 check('the rendered view has turned by the same amount without waiting for easing',near(turned.rendered.yaw-held.rendered.yaw,turned.yaw-held.yaw,1e-6),{rendered:turned.rendered.yaw-held.rendered.yaw,requested:turned.yaw-held.yaw});
 await p.mouse.move(760,120,{steps:3});const raised=await view(p);check('vertical movement changes pitch within limits',raised.pitch<turned.pitch&&raised.pitch>=-.95,{pitch:raised.pitch});
 await p.mouse.wheel(0,200);await p.waitForTimeout(200);check('the wheel still zooms while looking',(await view(p)).distance>raised.distance);
 await p.keyboard.down('KeyW');await p.waitForFunction(o=>Math.hypot(labPlayerState.x-o.x,labPlayerState.z-o.z)>.6,held,{timeout:120000});await p.keyboard.up('KeyW');
 const walked=await view(p),forward={x:-Math.sin(walked.rendered.yaw),z:-Math.cos(walked.rendered.yaw)},step={x:walked.x-held.x,z:walked.z-held.z},along=(step.x*forward.x+step.z*forward.z)/Math.hypot(step.x,step.z);
 check('W walks toward where the camera faces',along>.9,{along});await p.screenshot({path:out+'/desktop-looking.png'});
 await p.keyboard.press('Escape');await p.waitForTimeout(500);const freed=await view(p);
 check('Escape frees the cursor and does not open settings in the same press',!freed.locked&&!freed.look&&!freed.studio,freed);
 await p.mouse.click(640,180);await p.waitForTimeout(300);const hasty=await view(p);
 check('an immediate re-click never disables mouse look',hasty.fallback===null,hasty);
 if(!hasty.locked){await p.waitForTimeout(1800);check('mouse look resumes after the browser cooldown',await lockNow(p));}
 await p.keyboard.press('KeyM');await p.waitForTimeout(700);await p.mouse.move(400,400,{steps:3});await p.waitForTimeout(400);const map=await view(p),mapYaw=map.yaw;
 await p.mouse.move(600,420,{steps:4});await p.waitForTimeout(300);const mapAfter=await view(p);
 check('opening the map releases the cursor and the view stays still under the menu',map.blocked&&!mapAfter.locked&&near(mapAfter.yaw,mapYaw),{map,mapAfter});await p.screenshot({path:out+'/desktop-map-open.png'});
 await p.keyboard.press('KeyM');await p.waitForFunction(()=>!document.body.matches('.studio-open,.menu-open'),null,{timeout:20000}).catch(()=>{});await p.waitForTimeout(300);const closed=await view(p);check('closing the menu does not recapture the cursor by itself',!closed.locked&&!closed.blocked,closed);
 check('a click returns to mouse look after the menu',await lockNow(p));
 await p.keyboard.press('Enter');await p.waitForTimeout(600);const chat=await view(p);check('opening chat releases the cursor',!chat.locked,chat);await p.keyboard.press('Escape');await p.waitForTimeout(400);
 await p.evaluate(()=>{const s=document.querySelector('#look-sensitivity');s.value='150';s.dispatchEvent(new Event('input',{bubbles:true}));});
 check('sensitivity is shown and saved',await p.evaluate(()=>document.querySelector('#look-sensitivity-value').textContent==='150%'&&localStorage.getItem('winter-look-sensitivity')==='150'));
 await p.evaluate(()=>{const s=document.querySelector('#look-sensitivity');s.value='100';s.dispatchEvent(new Event('input',{bubbles:true}));const m=document.querySelector('#look-mode');m.value='drag';m.dispatchEvent(new Event('change',{bubbles:true}));});
 // Away from the visitor, who now stands below the screen centre and jumps when clicked.
 const drag=await view(p);await p.mouse.click(300,620);await p.waitForTimeout(600);check('drag mode never captures the cursor',!(await view(p)).locked);
 await p.waitForFunction(o=>Math.hypot(labPlayerState.x-o.x,labPlayerState.z-o.z)>.4,drag,{timeout:120000}).then(()=>check('drag mode keeps click-to-move',true),()=>check('drag mode keeps click-to-move',false));
 const before=await view(p);await p.mouse.move(640,200);await p.mouse.down();await p.mouse.move(740,200,{steps:5});await p.mouse.up();const after=await view(p);
 check('drag mode still orbits with a held button',near(after.yaw-before.yaw,-100*.004,.02),{delta:after.yaw-before.yaw});
 await p.context().request.post(origin+'/api/leave',{headers:{Origin:origin},data:{}}).catch(()=>{});await p.close();
 const m=await open({mobile:true,name:'터치회귀'}),touch=await view(m);
 check('touch devices keep drag mode and hide the mouse-look choice',await m.evaluate(()=>document.querySelector('#look-mode').value==='drag'&&getComputedStyle(document.querySelector('label[for=look-mode]')).display==='none'));
 await m.touchscreen.tap(520,250);await m.waitForFunction(o=>Math.hypot(labPlayerState.x-o.x,labPlayerState.z-o.z)>.4,touch,{timeout:120000}).then(()=>check('a touch tap still travels',true),()=>check('a touch tap still travels',false));
 await m.screenshot({path:out+'/mobile-landscape-current.png'});
 check('no page errors',!report.errors.length,report.errors);
}catch(e){report.failure=e.stack;process.exitCode=1;console.error(e.stack);}finally{report.passed=report.checks.filter(c=>c.ok).length;report.total=report.checks.length;await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2));await browser.close();}
console.log(report.passed+'/'+report.total,report.environment.renderer||'');if(report.checks.some(c=>!c.ok))process.exitCode=1;
