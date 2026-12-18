import {velvet} from './nap.js';
import {embrace} from './embrace.js';
import {editCast} from './cast-editor.js';
import {company} from './company.js';
import * as T from './vendor/three.module.js';
import {createCompanion as old} from './companion-base.js';
import {createCompanion as pile} from './companion.js';
const $=id=>document.getElementById(id);
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,90);
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
$('stage').append(r.domElement);
const light=(x,y,z,col,i)=>{let l=new T.DirectionalLight(col,i);l.position.set(x,y,z);scene.add(l);return l};
const fill=new T.HemisphereLight(0xfffaff,0xdce0fb,1.15);scene.add(fill);
const key=light(-4,5,4,0xffead5,2.05),rim=light(2,3,-4,0xfff7e2,3.1);
const map=document.createElement('canvas');map.width=map.height=256;
const g=map.getContext('2d'),grad=g.createRadialGradient(128,128,0,128,128,128);
grad.addColorStop(0,'#14203fc0');grad.addColorStop(.38,'#25345166');grad.addColorStop(1,'#35466100');g.fillStyle=grad;g.fillRect(0,0,256,256);
const texture=new T.CanvasTexture(map);texture.colorSpace=T.SRGBColorSpace;
const cast=[
 ['#f4eee5',''],['#93a9ce','cat-ears,eyes-gentle,tail-cat'],['#eeb7cb','bunny-ears,eyes-happy'],['#303d52','santa,eyes-sparkle'],['#acdacb','bear-ears,eyes-round,tail-round'],
 ['#dfc79f','helmet,goggles,ski'],['#c7b4e7','dino-hood'],['#dfc79f',''],['#17191e',''],['#e3eff4','earmuffs,eyes-heart'],['#b94e68','little-horns,eyes-serious'],['#55413d','antlers,eyes-droopy']
];
const team=[pile(),pile(),pile(),pile(),pile(),old()];
const trim=team.slice(0,5).map(velvet);
function renderActors(){trim.forEach((update,i)=>{if(team[i].group.visible)update()});r.render(scene,cam)}
const shadows=team.map(a=>{scene.add(a.group);const p=new T.Mesh(new T.PlaneGeometry(2.3,1.55),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));p.rotation.x=-Math.PI/2;scene.add(p);return p});
let mode='family',idx=0,angle=0,clock=0,night=false;
const layout=[[0,0],[-1.81,-.75],[1.81,-.72],[-3.57,.25],[3.57,.3]];
const showtime=company(scene);
let active='still',calling=-1,request=0;
function setup(type='family',style=0,back=false,w=1600,h=900){
 $('stage').classList.toggle('compare',type==='pair');$('seats').hidden=type==='pair';
 mode=type;idx=style;night=back;r.setSize(w,h,false);
 scene.background=new T.Color(back?0x334565:0xdce4ed);
 fill.intensity=back?.76:1.15;key.intensity=back?1.08:2.05;rim.intensity=back?5:3.1;rim.color.set(back?0xffc27c:0xfff7e2);
 team.forEach((a,i)=>{
  const show=mode==='family'?i!==5:i===0||i===5;
  shadows[i].visible=a.group.visible=show;if(!show)return;
  const slot=mode==='family'?(i===0?0:1+(i-1+style)%4):style;
  const [fur,accessory]=cast[slot];a.customize({fur,accessory,fluff:100});a.reviewScarf?.(mode==='pair'&&idx===7);
  a.setViewDetail(mode==='family'?165:400);
 });
 $('family').setAttribute('aria-pressed',mode==='family');$('pair').setAttribute('aria-pressed',mode==='pair');
 $('info').textContent=mode==='family'?'가운데는 기본형 · 양옆은 기존 커스터마이징 조합':'왼쪽 기존 털　/　오른쪽 장모　·　'+['우유','고양이','토끼','산타','곰','스키 장비','공룡 후드','목도리 연구','블랙','귀마개','뿔','순록'][style];
}
function draw(t=0,yaw=0,walk=false,span=mode==='family'?10.2:idx===5?6:4.55,offset=0){
 const height=span* r.domElement.height/r.domElement.width;
 cam.left=-span/2;cam.right=span/2;cam.top=height/2;cam.bottom=-height/2;cam.updateProjectionMatrix();
 cam.position.set(0,mode==='family'?4.2:1.9,18);cam.lookAt(0,offset,0);
 if(active==='hug'){
  showtime.clear();embrace(t,team,shadows,layout,calling,cam,r.domElement.width/r.domElement.height);
  renderActors();return;
 }
 if(active==='story'||active==='hello'){
  showtime.animate(t,team,shadows,layout,yaw,calling);renderActors();return;
 }
 showtime.clear();
 team.forEach((a,i)=>{
  if(!a.group.visible)return;
  shadows[i].scale.setScalar(1);shadows[i].material.opacity=1;
  const [x,z]=mode==='family'?layout[i]:[(i===5?-1:1)*span*.242,0];
  const phase=t*10+(mode==="pair"?0:i*1.1);
  a.group.position.set(x,walk?.026*(1-Math.cos(2*phase)):0,z);
  a.group.rotation.y=yaw+(mode==='family'?-x*.083:0);
  a.pose({phase:mode==='pair'?t*10:phase,time:t,walking:walk,still:!walk&&t===0,speed:walk?2:0});
  if(mode==='pair'&&idx===7)a.group.getObjectByName('winter-scarf').visible=true;
  shadows[i].position.set(x,-.866,z+.04);
 });
 renderActors();
}
function refresh(){draw(clock,angle,active==='walk')}
let last=0;
function run(next,friend=-1){
 cancelAnimationFrame(request);calling=friend;active=next;clock=0;
 $('stage').classList.toggle('closeup',next==='hug');
 $('hug').setAttribute('aria-pressed',next==='hug');
 $('hug').textContent=next==='hug'?'포옹 정지':'꼭 안아주기';
 $('story').setAttribute('aria-pressed',next==='story');
 $('play').setAttribute('aria-pressed',next==='walk');
 $('story').textContent=next==='story'?'놀이 정지':'비눗방울 놀이';
 $('play').textContent=next==='walk'?'멈춤':'걷기';
 if(mode==='family')$('info').textContent=next==='story'?'친구가 비눗방울을 불면 다들 어디를 볼까?':'친구나 이름을 누르면 친구들이 인사를 주고받아요.';
 if(next==='hug')$('info').textContent='다른 친구를 선택하고 다시 안아 줄 수 있어요.';
 last=performance.now();refresh();
 if(next!=='still')request=requestAnimationFrame(frame);
}
function frame(now){
 clock+=Math.min(.08,(now-last)/1000);last=now;
 if((active==='hello'&&clock>4.1)||(active==='hug'&&clock>8.15)){run('still');return}
 refresh();request=requestAnimationFrame(frame);
}
$('family').onclick=()=>{angle=0;setup();run('still')};
$('pair').onclick=()=>{angle=0;setup('pair');run('still')};
$('look').onclick=()=>{setup(mode,(idx+1)%(mode==='family'?4:cast.length),mode==='pair'&&[2,7].includes(idx));run('still')};
$('turn').onclick=()=>{angle+=Math.PI/4;refresh()};
$('play').onclick=()=>run(active==='walk'?'still':'walk');
$('hug').onclick=()=>{
 if(active==='hug'){run('still');return}
 if(mode!=='family'){setup();sync()}
 const friend=+$('partner').value;
 if(!team[friend].group.visible){$('info').textContent='쉬고 있는 친구예요. 다른 친구를 골라 주세요.';return}
 angle=0;run('hug',friend);
};
$('story').onclick=()=>{
 if(mode!=='family'){setup();sync()}
 angle=0;run(active==='story'?'still':'story')
};
setup();draw();
window.lab={setup,draw,r,team,old,pile,scene,cam,run,take(next='story',friend=-1){run(next,friend);cancelAnimationFrame(request)}};
// Local casting controls. Never write to the visitor wardrobe.
const tray=document.createElement('nav');
tray.setAttribute('aria-label','친구별 스타일');
$('info').after(tray);
const names=['우유','고양이','토끼','산타','곰','스키','공룡','크림','블랙','귀마개','뿔','순록'];
const picked=[0,1,2,3,4];
const editor=editCast({tray,cast,picked,canvas:r.domElement,change:()=>{arrange();run('still')}});
const seats=[3,1,0,2,4].map(i=>{
 const b=document.createElement('button');b.onclick=()=>{angle=0;run('hello',i)};
 $('seats').append(b);return {i,b}
});
function updateSeats(){
 for(const {i,b} of seats){b.disabled=picked[i]<0;b.textContent=b.disabled?'쉬는 중':editor.custom[i]?.name.trim()||names[picked[i]];if(i){const opt=$('partner').querySelector('[value="'+i+'"]');opt.textContent=b.textContent;opt.disabled=b.disabled}}
 if(!$('partner').value||picked[+$('partner').value]<0)$('partner').value=String([1,2,3,4].find(i=>picked[i]>=0)||'');
 $('hug').disabled=!$('partner').value;
}
updateSeats();run('still');
function arrange(){
 updateSeats();
 if(mode!=='family')return;
 for(let i=1;i<5;i++){
  const a=team[i],id=picked[i];
  a.group.visible=shadows[i].visible=id>=0;
  if(id>=0){const [fur,accessory]=cast[id];a.customize({...editor.custom[i]||{fur,accessory},fluff:100});a.setViewDetail(165)}
 }
 refresh();
}
for(const i of [3,1,2,4]){
 const sel=document.createElement('select');
 sel.setAttribute('aria-label','친구 '+i);
 sel.add(new Option('쉬기','-1'));names.forEach((name,k)=>sel.add(new Option(name,k)));
 sel.value=picked[i];sel.onchange=()=>{picked[i]=+sel.value;if(picked[i]>=0)editor.custom[i]=null;editor.read();arrange();run('still')};
 tray.append(sel);
}
const sync=()=>{$('together').hidden=mode!=='family';editor.panel.hidden=tray.hidden=mode!=='family';tray.style.display=tray.hidden?'none':'flex';arrange()};
$('pair').addEventListener('click',sync);$('family').addEventListener('click',sync);
$('look').addEventListener('click',()=>{if(mode==='family'){for(const [n,i] of [3,1,2,4].entries()){editor.custom[i]=null;picked[i]=1+(i-1+idx)%4;tray.children[n].value=picked[i]}editor.read();arrange()}});
const center=new T.Vector3();
r.domElement.addEventListener('click',e=>{
 if(mode!=='family')return;
 const rect=r.domElement.getBoundingClientRect();
 let closest=Infinity,button=null;
 for(const {i,b} of seats){
  if(b.disabled)continue;
  center.copy(team[i].group.position).project(cam);
  const dx=e.clientX-rect.left-(center.x+1)*rect.width/2;
  const dy=e.clientY-rect.top-(1-center.y)*rect.height/2;
  const d=Math.hypot(dx,dy);
  if(d<rect.width*.092&&d<closest){closest=d;button=b}
 }
 button?.click();
});

import {expose} from './exposure.js';
const photoControls=document.createElement('div');
photoControls.className='actions';
photoControls.innerHTML='<select aria-label="촬영 대상"><option value="-1">단체 사진</option><option value="0">가운데 주인공</option><option value="3">맨 왼쪽</option><option value="1">왼쪽</option><option value="2">오른쪽</option><option value="4">맨 오른쪽</option></select><button id="ultra">고화질 촬영</button>';
$('message').before(photoControls);
const shoot=selected=>expose({r,scene,cam,team,shadows,selected,size:matchMedia('(pointer:coarse)').matches?2048:3840});
window.lab.shoot=shoot;
$('ultra').onclick=async()=>{
 const id=Number(photoControls.querySelector('select').value),msg=$('message');
 const btn=$('ultra');btn.disabled=true;
 msg.textContent='털끝을 정교하게 렌더링하고 있어요.';
 try{
  const still=shoot(id);
  const blob=await new Promise(resolve=>still.toBlob(resolve,'image/png'));
  if(!blob)throw Error('기본 사진 찍기를 이용해 주세요.');
  const link=document.createElement('a');link.download='Winterlight-'+Date.now()+'.png';link.href=URL.createObjectURL(blob);link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  msg.textContent=still.width+' × '+still.height+' PNG를 만들었어요.';
 }catch(error){msg.textContent=error.message}finally{btn.disabled=false}
};
