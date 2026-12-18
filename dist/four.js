import {frameCrop} from './four-crop.js';
// Four frames stay in this tab. Only the rendered WebGL canvas is sampled.
const themes=[['첫눈','#fffaf0','#352d28','#a84b40'],['밤하늘','#112139','#fdf5e4','#c2d6f8'],['체리','#832337','#fff4df','#f8b4a6']];
function paper(shots,theme,strip,date){
 const [,bg,ink,accent]=themes[theme],cols=strip?1:2,w=800,h=600,gap=22,margin=44,top=130;
 const c=document.createElement('canvas');c.width=margin*2+w*cols+gap*(cols-1);c.height=top+(4/cols)*(h+gap)+84;
 const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
 g.fillStyle=ink;g.font='600 44px Georgia';g.fillText('WINTERLIGHT',margin,83);
 g.textAlign='right';g.font='26px system-ui';g.fillStyle=accent;g.fillText(date,c.width-margin,81);
 shots.forEach((pic,i)=>g.drawImage(pic,margin+(i%cols)*(w+gap),top+Math.floor(i/cols)*(h+gap),w,h));
 g.textAlign='center';g.fillStyle=ink;g.font='italic 32px Georgia';g.fillText('✧   A winter to remember   ✧',c.width/2,c.height-36);
 return c;
}
export function fourFrames(source,player,camera,visitors){
 const open=document.querySelector('#four-open'),bar=document.createElement('div'),box=document.createElement('div'),result=document.createElement('dialog');
 bar.id='four-bar';box.id='four-guide';result.id='four-result';bar.hidden=box.hidden=true;
 bar.innerHTML='<div class="four-row"><b>겨울 네 컷</b><span id="four-count" aria-live="polite"></span><button id="four-pose" title="다음 포즈">기본</button><button id="four-close" aria-label="촬영 닫기">×</button></div><div class="four-row"><div id="four-slots"></div><button id="four-zoom">1×</button><button id="four-shoot">촬영</button><button id="four-auto">자동</button></div>';
 result.innerHTML='<div class="four-row"><b>겨울 네 컷</b><button id="four-back">다시 찍기</button><button id="four-done" aria-label="결과 닫기">×</button></div><img alt="네 컷 사진 미리보기"><div class="four-row" id="four-colors"></div><div class="four-row"><button id="four-reset">새로 찍기</button><button id="four-share" hidden>공유</button><a id="four-save" download="WINTERLIGHT.png">사진 저장</a></div><small role="status">사진을 길게 눌러도 저장할 수 있어요.</small>';
 document.body.append(bar,box,result);
 const $=id=>document.getElementById('four-'+id),slots=[],shots=Array(4).fill(null),img=result.querySelector('img');
 let next=0,auto=false,due=0,theme=0,strip=false,zoom=1,url,file,revision=0,date='',ready=false;
 const poses=[['','기본'],['wave','손 인사'],['surprise','만세'],['heart','볼 콕']];
 const choices=[0,1,2,3];
 function poseLabel(){
  const name=poses[choices[next]][1];
  $('pose').textContent='포즈 · '+name;
  $('pose').setAttribute('aria-label','포즈 변경, 현재 '+name);
 }
 $('pose').onclick=()=>{choices[next]=(choices[next]+1)%poses.length;poseLabel()};
 const buttons=themes.map(([name],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{theme=i;preview()};$('colors').append(b);return b});
 const layout=document.createElement('button');$('colors').append(layout);layout.onclick=()=>{strip=!strip;preview()};
 function stop(){auto=false;due=0;$('auto').textContent='자동';$('shoot').disabled=false}
 function release(){revision++;if(url)URL.revokeObjectURL(url);url=file=null;img.removeAttribute('src');$('save').removeAttribute('href');$('share').hidden=true}
 function preview(){
  release();const token=revision;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===theme));layout.textContent=strip?'두 줄로':'한 줄로';
  paper(shots,theme,strip,date).toBlob(blob=>{
   if(token!==revision)return;
   if(!blob){result.querySelector('small').textContent='사진을 만들지 못했어요. 다시 시도해 주세요.';return}
   url=URL.createObjectURL(blob);img.src=url;$('save').href=url;
   file=new File([blob],'WINTERLIGHT.png',{type:'image/png'});$('share').hidden=!navigator.canShare?.({files:[file]})
  },'image/png');
 }
 function review(){
  stop();bar.hidden=box.hidden=true;document.body.classList.remove('taking-four');
  if(!result.open)result.showModal();preview();
 }
 function choose(i){
  stop();next=i;poseLabel();bar.hidden=box.hidden=false;document.body.classList.add('taking-four');
  slots.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  $('count').textContent=shots[i]?(i+1)+'컷 교체':(i+1)+' / 4';
 }
 for(let i=0;i<4;i++){
  const b=document.createElement('button');b.textContent=i+1;b.setAttribute('aria-label',(i+1)+'번째 컷 선택');b.onclick=()=>choose(i);slots.push(b);$('slots').append(b)
 }
 function close(){stop();bar.hidden=box.hidden=true;document.body.classList.remove('taking-four');if(result.open)result.close();release();open.focus({preventScroll:true})}
 open.onclick=()=>shots.every(Boolean)?review():choose(shots.indexOf(null));
 $('close').onclick=close;$('done').onclick=close;result.oncancel=e=>{e.preventDefault();close()};
 $('back').onclick=()=>{result.close();release();choose(3);$('count').textContent='컷 선택'};
 $('reset').onclick=()=>{result.close();release();shots.fill(null);choices.splice(0,4,0,1,2,3);slots.forEach((b,i)=>b.textContent=i+1);date='';choose(0)};
 $('zoom').onclick=()=>{zoom=zoom===1?1.6:zoom===1.6?2.4:1;$('zoom').textContent=zoom+'×'};
 $('shoot').onclick=()=>{due=performance.now();$('shoot').disabled=true};
 $('auto').onclick=()=>{
  if(auto){choose(next);return}
  auto=true;due=performance.now()+3000;$('auto').textContent='중지';$('shoot').disabled=true
 };
 $('share').onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')result.querySelector('small').textContent='사진 저장을 이용해 주세요.'}};
 window.addEventListener('keydown',e=>{if((!bar.hidden||result.open)&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!bar.hidden)choose(next)});
 const focus=player.position.clone();
 function projected(point,W,H){
  focus.copy(point).project(camera);
  const x=W*(1+focus.x)/2,y=H*(1-focus.y)/2;
  if(!Number.isFinite(x+y)||Math.abs(focus.z)>1)return null;
  focus.copy(point);focus.y+=1;focus.project(camera);
  return {x,y,r:Math.abs(H*(1-focus.y)/2-y)};
 }
 let last='';
 function frame(){
  if(bar.hidden)return;
  if(document.querySelector('dialog[open]')){close();return}
  const W=source.width,H=source.height;
  if(!W||!H)return;
  const own=projected(player.position,W,H);
  const group=[own||{x:W/2,y:H/2,r:0}];
  if(own)for(const peer of visitors.effectStates()){
   const dist=player.position.distanceToSquared(peer);
   if(!(dist<10.24))continue;
   const p=projected(peer,W,H);
   if(p&&p.x>0&&p.x<W&&p.y>0&&p.y<H)group.push(p);
  }
  const {w,h,x,y}=frameCrop(W,H,zoom,group);
  const key=[W,H,Math.round(x),Math.round(y),Math.round(w)].join();
  if(key!==last){
   last=key;box.style.left=(x+w/2)/W*100+'%';box.style.top=(y+h/2)/H*100+'%';
   box.style.width=w/W*100+'%';box.style.height=h/H*100+'%';
  }
  ready=true;if(!due)return;
  const now=performance.now();
  if(now<due){const text=(next+1)+' / 4  ·  '+Math.ceil((due-now)/1000)+'초';if($('count').textContent!==text)$('count').textContent=text;return}
  const pic=document.createElement('canvas');pic.width=800;pic.height=600;
  pic.getContext('2d').drawImage(source,x,y,w,h,0,0,800,600);
  date||=new Date().toLocaleDateString('sv-SE').replaceAll('-',' . ');
  shots[next]=pic;slots[next].replaceChildren(pic);due=0;
  const remaining=shots.indexOf(null);if(remaining<0){review();return}
  const run=auto;choose(remaining);if(run)$('auto').click()
 }
 return {frame,hide(){if(!bar.hidden)close()},get gesture(){return ready&&!bar.hidden?poses[choices[next]][0]:''}};
}
