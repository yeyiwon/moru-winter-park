import {bathLanterns} from './bath-lanterns.js';
import * as T from './vendor/three.module.js';
// Brass wind bells above the open edge of the footbath.
export function windBells(scene,fx){
 const rack=new T.Group();rack.name='ryokan-wind-bells';rack.position.set(400,5,-6.4);scene.add(rack);rack.visible=false;bathLanterns(rack);
 const brass=new T.MeshStandardMaterial({color:0xf4c780,metalness:.55,roughness:.31});
 function part(parent,g,m,x,y){const o=new T.Mesh(g,m);o.position.set(x,y,0);parent.add(o);return o}
 part(rack,new T.BoxGeometry(7.6,.095,.1),brass,0,0);
 for(const side of [-1,1])part(rack,new T.CylinderGeometry(.016,.016,6.5,6),brass,side*3.58,3.25);
 const shades=[0xe68564,0x8dcccb,0xedc275],names=['매화','물결','달빛'];
 const bells=shades.map((color,i)=>{
  const g=new T.Group();rack.add(g);g.position.x=(i-1)*2.45;
  const mat=new T.MeshStandardMaterial({color,roughness:.3,emissive:color,emissiveIntensity:.16});
  part(g,new T.CylinderGeometry(.018,.018,1.9,6),brass,0,-.95);
  part(g,new T.SphereGeometry(.47,24,12,0,Math.PI*2,0,Math.PI*.61),mat,0,-1.12);
  part(g,new T.TorusGeometry(.446,.028,8,32),brass,0,-1.28).rotation.x=Math.PI/2;
  part(g,new T.SphereGeometry(.09,12,8),brass,0,-1.46);
  part(g,new T.BoxGeometry(.28,.8,.025),mat,0,-2.12);
  return {g,mat,hit:-10}
 });
 const bar=document.createElement('div');bar.id='ryokan-bells';bar.hidden=true;document.body.append(bar);
 const note=document.createElement('div');note.setAttribute('role','status');bar.append(note);
 let sequence=[],progress=0,playing=false,clock=0,epoch=0;
 function key(text,on){const b=document.createElement('button');b.textContent=text;b.onclick=on;bar.append(b);return b}
 const start=key('풍경 소리 맞추기',()=>{sequence=[];add();play();
  if(Math.abs(window.labPlayerState?.x-400)<3)window.dispatchEvent(new Event('frost:bells'))});
 const keys=names.map((name,i)=>key(name,()=>pick(i)));
 const replay=key('다시',play),exit=key('닫기',reset);
 function reset(){epoch++;sequence=[];playing=false;note.textContent='';start.hidden=false;for(const b of [...keys,replay,exit])b.hidden=true}
 function add(){sequence.push(Math.floor(Math.random()*3));if(sequence.length===1){add();add()}}
 function ring(i){bells[i].hit=clock;window.labSound?.('bell-'+i);keys[i].classList.add('ringing')}
 function play(){
  const id=++epoch;playing=true;progress=0;start.hidden=true;
  for(const b of [...keys,replay,exit])b.hidden=false;
  note.textContent='잘 듣고 순서대로 눌러요';
  sequence.forEach((i,k)=>setTimeout(()=>{if(epoch===id){ring(i);note.textContent=(k+1)+' · '+names[i]}},400+740*k));
  setTimeout(()=>{if(epoch===id){playing=false;note.textContent='내 차례   0 / '+sequence.length}},440+740*sequence.length)
 }
 function pick(i){
  if(playing)return;
  ring(i);
  if(sequence[progress]!==i){progress=0;note.textContent='처음부터 한 번 더 · 다시 누르면 들려요';return}
  note.textContent='내 차례   '+(++progress)+' / '+sequence.length;
  if(progress<sequence.length)return;
  playing=true;note.textContent='✧  '+sequence.length+'음 완성';
  if(!document.body.classList.contains('reduce-flash')&&!document.body.classList.contains('still'))fx.burst({x:400,y:3.4,z:-6.4,kind:'correct',color:'#ffcf88',strength:.6});
  const id=++epoch;setTimeout(()=>{if(epoch!==id)return;if(sequence.length<5){add();play()}else{reset();note.textContent='✧  겨울밤의 연주 완성'}},1200)
 }
 reset();
 return (room,t,still)=>{
  const active=room==='ryokan';
  if(active!==rack.visible){bar.hidden=!active;rack.visible=active;reset()}
  if(!active)return;
  clock=t;
  bells.forEach(({g,mat,hit},i)=>{
   const age=t-hit;const lit=age<.42;
   if(keys[i].lit!==lit){keys[i].lit=lit;keys[i].classList.toggle('ringing',lit)}
   mat.emissiveIntensity=.16+(age<.42?.75:0);
   g.rotation.z=still?0:.04*Math.sin(t*1.7+i)+.24*Math.exp(-age*3)*Math.sin(age*13)
  })
 }
}
