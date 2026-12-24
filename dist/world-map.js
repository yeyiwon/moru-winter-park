import {skiMapDestinations} from './resort-layout.js';
import {worldAtlas as atlas} from './map-atlas.js';
import {mapSpace,mapRoute} from './map-space.js';
import {regions} from './region-layout.js';
import {mapIcon} from './map-icons.js';
export const mapFacilities=[...Object.entries({park:'park',spa:'onsen',tree:'tree',museum:'quiz'}).map(([region,id])=>({id,region,name:regions[region].name,...regions[region].arrival})),...skiMapDestinations.map(p=>({...p,travelId:p.id}))];
// Where each name stands on the miniature: over the building, not over the spot where a visitor arrives.
const PLACES=[
 ['park','놀이공원',{x:0,z:-16},71],['onsen','온천 · 료칸',{x:94,z:26},17],['tree','소원 트리',{x:0,z:113},-6],['quiz','별빛 만물관',{x:-77,z:57},29],
 ['ski','눈꽃 리프트',null,6],['ski-middle','눈꽃 하차장',null,6],['ski-right-base','포레스트 리프트',null,6],['ski-forest','포레스트 쉼터',null,6],['ski-ridge-base','정상 리프트',null,6],['ski-ridge-top','은하 파노라마',null,6],['ski-gondola-base','정상 곤돌라',null,6],['ski-peak','구름정상',null,6]
].map(([id,label,anchor,rise],i)=>{const f=mapFacilities.find(p=>p.id===id);return{...f,icon:{'ski-forest':'hut','ski-ridge-top':'view'}[id]||f.icon,label,anchor:anchor||f.mapAnchor||f,rise,major:i<4,order:i};});
const RANK=['park','onsen','tree','quiz','ski-peak','ski','ski-forest','ski-gondola-base','ski-right-base','ski-middle','ski-ridge-top','ski-ridge-base'];
const CONTENT=atlas.content,MAX=3;
export function projectMap(p,rise=0){const [x,y,z]=mapSpace(p.x,p.y||0,p.z),h=y+atlas.deck+rise,f=r=>r[0]*x+r[1]*h+r[2]*z+r[3];return{x:f(atlas.x),y:f(atlas.y)};}
export const metres=n=>Math.round(n).toLocaleString('ko-KR')+' m';
const MEANS={walk:'걸어서',lift:'리프트',gondola:'곤돌라',ski:'스키로'};
export function tripText(route){const s=Math.max(5,Math.round(route.seconds/5)*5),m=Math.floor(s/60);return{legs:route.legs.map(l=>MEANS[l.kind]+' '+metres(l.length)).join(', '),time:'약 '+[m&&m+'분',s%60&&s%60+'초'].filter(Boolean).join(' ')};}
// Names give way to each other in order of importance, and to any other place's mark; the marks always stay.
export function quietLabels(boxes,marks=[]){const kept=[],quiet=new Set();for(const b of boxes){if([...kept,...marks.filter(m=>m.id!==b.id)].some(k=>b.x<k.x+k.w&&k.x<b.x+b.w&&b.y<k.y+k.h&&k.y<b.y+b.h))quiet.add(b.id);else kept.push(b);}return quiet;}
// The card sits beside its place on whichever side hides the least of the route, always inside the open map.
export function placeCard(at,size,area,avoid=[],gap=34){
 const clampX=x=>Math.max(area.x,Math.min(area.x+area.w-size.w,x)),clampY=y=>Math.max(area.y,Math.min(area.y+area.h-size.h,y)),mid=clampY(at.y-size.h/2);
 const spots=[{side:'right',x:at.x+gap,y:mid},{side:'left',x:at.x-gap-size.w,y:mid},{side:'below',x:clampX(at.x-size.w/2),y:at.y+gap},{side:'above',x:clampX(at.x-size.w/2),y:at.y-gap-size.h}];
 const cost=s=>{const out=Math.max(0,area.x-s.x,s.x+size.w-area.x-area.w)+Math.max(0,area.y-s.y,s.y+size.h-area.y-area.h);return out*4+avoid.filter(p=>p.x>s.x-10&&p.x<s.x+size.w+10&&p.y>s.y-10&&p.y<s.y+size.h+10).length*6;};
 const best=spots.map(s=>({...s,cost:cost(s)})).sort((a,b)=>a.cost-b.cost)[0];return{side:best.side,x:clampX(best.x),y:clampY(best.y)};
}
export function createWorldMap(root,{onTravel,onClose}){
 const el=(tag,name,html='')=>{const e=document.createElement(tag);e.className=name;e.innerHTML=html;return e;};
 const plate=el('img','wm-plate'),ink=el('canvas','wm-ink'),names=el('div','wm-names'),side=el('div','wm-side',`<h2 id="world-map-title"><span>WINTERLIGHT</span>겨울 지도</h2>`),list=el('ul','wm-list'),title=side.firstChild,tools=el('div','wm-tools',`<button data-map="in" aria-label="지도 확대"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button><button data-map="out" aria-label="지도 축소"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><button data-map="all" aria-label="지도 전체 보기"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button><button data-map="me" aria-label="내 위치로"><svg viewBox="0 0 24 24"><path d="m12 3 7 17-7-4-7 4Z"/></svg></button>`),card=el('section','wm-card','<i aria-hidden="true"></i><h3></h3><p class="wm-sum"></p><ol class="wm-legs"></ol><button class="wm-go">여기로 이동</button><button class="wm-off" aria-label="선택 해제"><svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17"/></svg></button>'),said=el('p','wm-said'),close=el('button','wm-close','<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>');
 plate.alt='';plate.decoding='async';plate.draggable=false;plate.width=atlas.width;plate.height=atlas.height;close.setAttribute('aria-label','지도 닫기');close.onclick=()=>shut();ink.tabIndex=0;ink.setAttribute('role','application');ink.setAttribute('aria-label','겨울 지도. 드래그로 이동, 휠이나 두 손가락으로 확대합니다. 화살표와 더하기, 빼기 키도 쓸 수 있습니다.');
 title.tabIndex=list.tabIndex=-1;title.autofocus=true;root.style.setProperty('--lake',atlas.lake);side.append(list);card.hidden=true;said.setAttribute('role','status');card.querySelector('h3').id='world-map-place';card.setAttribute('aria-labelledby','world-map-place');root.replaceChildren(plate,side,ink,names,card,tools,close,said);
 const cardName=card.querySelector('h3'),cardSum=card.querySelector('.wm-sum'),cardLegs=card.querySelector('ol'),go=card.querySelector('.wm-go');go.onclick=()=>chosen&&onTravel(chosen);card.querySelector('.wm-off').onclick=()=>drop();
 const ctx=ink.getContext('2d'),labels=new Map(),rows=new Map();
 for(const p of PLACES){
  const b=el('button','wm-name'+(p.major?' is-major':'')+(p.id==='tree'?' is-below':''),`<span>${p.label}</span><i>${p.major?'':mapIcon(p.icon||p.id)}</i>`);b.dataset.place=p.id;b.setAttribute('aria-label',p.name+' 경로 보기');b.tabIndex=-1;b.onclick=()=>select(p.id);labels.set(p.id,b);names.append(b);
  if(p.order===0||p.order===4)list.append(el('li','wm-group',p.order?'스키장':'마을'));const li=el('li',''),row=el('button','wm-row',`${mapIcon(p.icon||p.id)}<span>${p.label}</span><output></output>`);row.dataset.place=p.id;row.setAttribute('aria-pressed','false');row.onclick=e=>{select(chosen===p.id?null:p.id);if(chosen&&!e.detail)go.focus({preventScroll:true});};li.append(row);rows.set(p.id,{li,row,far:row.querySelector('output')});list.append(li);
 }
 let width=0,height=0,free={x:0,y:0,w:1,h:1},view={x:800,y:500,zoom:1},goal=null,pace=7,chosen=null,route=null,drawn=0,frame=0,last=0,speed=null,open=false,cardSide=null,cardSize={w:0,h:0};
 const still=()=>document.body?.classList.contains('still')||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const visitor=()=>{const p=window.labInterior?window.labInteriorExit:window.labPlayerState;return p&&Number.isFinite(p.x)?p:null;};
 const fit=()=>Math.min(free.w/(CONTENT.right-CONTENT.left),free.h/(CONTENT.bottom-CONTENT.top)),scale=()=>fit()*view.zoom;
 const screen=(p,rise,v=view)=>{const q=projectMap(p,rise),s=fit()*v.zoom;return{x:free.x+free.w/2+(q.x-v.x)*s,y:free.y+free.h/2+(q.y-v.y)*s};};
 const overview=()=>({x:(CONTENT.left+CONTENT.right)/2,y:(CONTENT.top+CONTENT.bottom)/2,zoom:1});
 const bound=v=>{const s=fit()*v.zoom,mx=Math.max(0,(CONTENT.right-CONTENT.left)/2-free.w/2/s*.72),my=Math.max(0,(CONTENT.bottom-CONTENT.top)/2-free.h/2/s*.72),o=overview();return{zoom:v.zoom,x:Math.max(o.x-mx,Math.min(o.x+mx,v.x)),y:Math.max(o.y-my,Math.min(o.y+my,v.y))};};
 function travelTo(v,rate=7){v=bound({...v,zoom:Math.max(1,Math.min(MAX,v.zoom))});speed=null;if(still()){view=v;goal=null;}else{goal=v;pace=rate;}draw();}
 function zoomBy(k,at){const from=goal||view,zoom=Math.max(1,Math.min(MAX,from.zoom*k));if(!at)return travelTo({...from,zoom});const s=fit(),dx=at.x-free.x-free.w/2,dy=at.y-free.y-free.h/2;travelTo({x:from.x+dx/(s*from.zoom)-dx/(s*zoom),y:from.y+dy/(s*from.zoom)-dy/(s*zoom),zoom},11);}
 function frameRoute(){
  const points=route.legs.flatMap(l=>l.points).map(p=>projectMap({x:p[0],y:p[1],z:p[2]})),end=projectMap(PLACES.find(p=>p.id===chosen).anchor,PLACES.find(p=>p.id===chosen).rise);points.push(end);
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y),l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys)-40,b=Math.max(...ys)+30,docked=isDocked(),s=Math.min(free.w*(docked?.72:.56)/(r-l||1),free.h*(docked?.8:.7)/(b-t||1));travelTo({x:(l+r)/2,y:(t+b)/2,zoom:Math.min(1.9,s/fit())},4.5);
 }
 function measureTrips(){const from=visitor();for(const p of PLACES){const r=from&&mapRoute(from,p),row=rows.get(p.id);row.far.textContent=r?r.length<12?'현재 위치':metres(r.length):'';}}
 const isDocked=()=>getComputedStyle(card).getPropertyValue('--docked').trim()==='1';
 // Letting go of a place returns the keyboard to where it was chosen.
 function drop(){const row=rows.get(chosen)?.row,held=card.contains(document.activeElement);select(null);if(held)(row?.offsetParent?row:ink).focus({preventScroll:true});}
 function fillCard(p){
  const here=route&&route.length<12,t=route&&tripText(route);cardName.textContent=p.label;card.firstChild.innerHTML=mapIcon(p.icon||p.id);cardSum.textContent=!route?'':here?'지금 있는 곳이에요':metres(route.length)+' · '+t.time;
  cardLegs.replaceChildren(...(here||!route?[]:route.legs).map(l=>{const li=el('li',l.kind==='walk'?'':'is-ride');li.textContent=MEANS[l.kind]+' '+metres(l.length);return li;}));
  said.textContent=[p.label,cardSum.textContent,here?'':t?.legs].filter(Boolean).join(', ');
 }
 function select(id){
  chosen=id;const from=visitor(),p=PLACES.find(q=>q.id===id);route=p&&from?mapRoute(from,p):null;drawn=still()?1:0;
  for(const q of PLACES){const on=q.id===id,row=rows.get(q.id);labels.get(q.id).classList.toggle('is-chosen',on);row.li.classList.toggle('is-chosen',on);row.row.setAttribute('aria-pressed',String(on));}
  card.hidden=!p;cardSide=null;if(p)fillCard(p);else said.textContent='';
  root.classList.toggle('has-goal',!!id);layout();if(id)rows.get(id).li.scrollIntoView?.({block:'nearest',behavior:still()?'auto':'smooth'});if(route)frameRoute();else travelTo(overview(),5);
 }
 function layout(){
  // Layout sizes, not painted ones: the sheet may still be moving in.
  width=root.clientWidth;height=root.clientHeight;if(!width||!height)return;
  const tall=height>width,docked=isDocked(),panel=docked&&!card.hidden?card.offsetHeight+14:0,left=tall?0:side.offsetLeft+side.offsetWidth,floor=Math.max(tall?side.offsetHeight:0,panel);cardSize={w:card.offsetWidth,h:card.offsetHeight};// Room for the names above the summit and below the tree island, whatever the scale.
  free={x:left,y:tall?96:68,w:Math.max(80,width-left-(tall?0:20)),h:Math.max(80,height-floor-(tall?tall&&panel?130:176:panel?84:104))};
  const dpr=Math.min(globalThis.devicePixelRatio||1,2);if(ink.width!==Math.round(width*dpr)||ink.height!==Math.round(height*dpr)){ink.width=Math.round(width*dpr);ink.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
  view=bound(view);if(goal)goal=bound(goal);draw();
 }
 // A thin leader ties the card to its marker, so the eye never has to search for the pair.
 function moveCard(){
  const p=PLACES.find(q=>q.id===chosen),mark=p.major?p.rise*.45:p.rise+1,at=screen(p.anchor,mark),gapAt=s=>p.major?12+s*58:34;let end;
  if(isDocked()){card.style.transform='';return;}// A line this long would cross the route; the shared blue mark links the two instead.
  else{
   const area={x:free.x+8,y:24,w:width-free.x-96,h:height-48};
   if(!cardSide){const v=goal||view,trail=(route?.legs||[]).flatMap(l=>l.points.flatMap((a,i)=>{const b=l.points[i+1]||a;return[0,.25,.5,.75].map(u=>a.map((n,k)=>n+(b[k]-n)*u));})).map(q=>screen({x:q[0],y:q[1],z:q[2]},.4,v)),others=PLACES.filter(q=>q.id!==chosen).map(q=>screen(q.anchor,q.rise,v));cardSide=placeCard(screen(p.anchor,mark,v),cardSize,area,[...trail,...others],gapAt(fit()*v.zoom)).side;}
   const {w,h}=cardSize,gap=gapAt(scale()),spot={right:[at.x+gap,at.y-h/2],left:[at.x-gap-w,at.y-h/2],below:[at.x-w/2,at.y+gap],above:[at.x-w/2,at.y-gap-h]}[cardSide];
   const x=Math.max(area.x,Math.min(area.x+area.w-w,spot[0])),y=Math.max(area.y,Math.min(area.y+area.h-h,spot[1]));card.style.transform=`translate(${x}px,${y}px)`;
   // Pulled across its own marker by a pan: choose the side again.
   if(!goal&&at.x>x-6&&at.x<x+w+6&&at.y>y-6&&at.y<y+h+6)cardSide=null;
   end={x:Math.max(x,Math.min(x+w,at.x)),y:Math.max(y+18,Math.min(y+h-18,at.y))};if(cardSide==='below'||cardSide==='above')end={x:Math.max(x+18,Math.min(x+w-18,at.x)),y:cardSide==='below'?y:y+h};
  }
  ctx.beginPath();ctx.moveTo(at.x,at.y);ctx.lineTo(end.x,end.y);ctx.strokeStyle='#ffffffd9';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#17324b';ctx.lineWidth=1.5;ctx.stroke();ctx.beginPath();ctx.arc(at.x,at.y,3.5,0,7);ctx.fillStyle='#17324b';ctx.fill();
 }
 function draw(){if(!frame&&open)frame=requestAnimationFrame(paint);}
 function paint(now=0){
  frame=0;if(!open||!width)return;const dt=Math.max(0,Math.min(.05,(now-last)/1000||.016));last=now;// A frame can be stamped before the click that opened the map; negative time throws the view off the world.
  if(goal){const k=1-Math.exp(-dt*pace);view={x:view.x+(goal.x-view.x)*k,y:view.y+(goal.y-view.y)*k,zoom:view.zoom*(goal.zoom/view.zoom)**k};if(Math.abs(goal.zoom/view.zoom-1)<.001&&Math.hypot(goal.x-view.x,goal.y-view.y)<.3){view=goal;goal=null;}}
  else if(speed){view=bound({...view,x:view.x+speed.x*dt,y:view.y+speed.y*dt});const k=Math.exp(-dt*5);speed.x*=k;speed.y*=k;if(Math.hypot(speed.x,speed.y)<4)speed=null;}
  if(route&&drawn<1&&!goal||route&&drawn>0&&drawn<1)drawn=Math.min(1,drawn+dt/.9);else if(route&&drawn===0&&goal&&Math.abs(goal.zoom/view.zoom-1)<.12)drawn=.01;
  const s=scale();plate.style.transform=`translate(${free.x+free.w/2-view.x*s}px,${free.y+free.h/2-view.y*s}px) scale(${s})`;
  ctx.clearRect(0,0,width,height);ctx.lineCap=ctx.lineJoin='round';const calm=still();
  if(route&&drawn){const total=route.length*(1-(1-drawn)**2);for(const casing of [true,false]){let used=0;for(const leg of route.legs){const share=Math.min(1,(total-used)/leg.length);if(share<=0)break;used+=leg.length;const n=Math.max(1,(leg.points.length-1)*share),pts=leg.points.slice(0,Math.floor(n)+1),rise=leg.kind==='lift'||leg.kind==='gondola'?2.5:.4;ctx.beginPath();const q=pts.map(p=>screen({x:p[0],y:p[1],z:p[2]},rise));q.forEach((a,i)=>{const b=q[i+1],o=q[i-1];if(!i)ctx.moveTo(a.x,a.y);else if(!b)ctx.lineTo(a.x,a.y);else{const u=Math.hypot(o.x-a.x,o.y-a.y)||1,v=Math.hypot(b.x-a.x,b.y-a.y)||1,c=Math.min(11,u/2,v/2);ctx.lineTo(a.x+(o.x-a.x)*c/u,a.y+(o.y-a.y)*c/u);ctx.quadraticCurveTo(a.x,a.y,a.x+(b.x-a.x)*c/v,a.y+(b.y-a.y)*c/v);}});const ride=leg.kind!=='walk';ctx.setLineDash(!casing&&ride?[.1,8]:[]);ctx.lineDashOffset=calm?0:-now*.012;ctx.strokeStyle=casing?'#ffffffe6':'#17548f';ctx.lineWidth=casing?8:ride?4.5:3.5;ctx.stroke();}}ctx.setLineDash([]);
   const end=route.legs.at(-1).points.at(-1),q=screen({x:end[0],y:end[1],z:end[2]},.4),grow=Math.max(0,drawn*4-3);if(grow){ctx.beginPath();ctx.arc(q.x,q.y,6.5*grow,0,7);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#17548f';ctx.lineWidth=3;ctx.stroke();}}
  const me=visitor();if(me){const p=screen(me,.4),f=screen({x:me.x+Math.sin(me.yaw||0)*8,y:me.y,z:me.z+Math.cos(me.yaw||0)*8},.4),wave=calm?.35:now%2400/2400;ctx.fillStyle=`rgba(23,84,143,${.26*(1-wave)})`;ctx.beginPath();ctx.arc(p.x,p.y,11+wave*16,0,7);ctx.fill();ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(f.y-p.y,f.x-p.x)+Math.PI/2);ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(9.5,10);ctx.lineTo(0,5);ctx.lineTo(-9.5,10);ctx.closePath();ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='#17548f';ctx.fill();ctx.restore();}
  const tall=height>width,boxes=[],marks=[];for(const id of [chosen,...RANK.filter(id=>id!==chosen)]){if(!id)continue;const p=PLACES.find(q=>q.id===id),b=labels.get(id),q=screen(p.anchor,p.rise);b.style.transform=`translate(${q.x}px,${q.y}px) translate(-50%,${id==='tree'?0:-100}%)`;const w=p.label.length*(p.major?14:12.5)+8;boxes.push({id,x:q.x-w/2,y:q.y-(id==='tree'?0:p.major?34:48),w,h:20});if(!p.major)marks.push({id,x:q.x-11,y:q.y-24,w:22,h:22});b.classList.toggle('is-away',q.x<free.x+34||q.x>width+30||q.y<(tall?104:30)||q.y>height+40);}
  const quiet=quietLabels(boxes,marks);for(const [id,b]of labels)b.classList.toggle('is-quiet',quiet.has(id));
  if(chosen)moveCard();
  if(goal||speed||!calm)draw();
 }
 const point=e=>{const r=root.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};},fingers=new Map();let press=null;
 // Dragging works from anywhere on the map, names included; a press that never moved is a tap.
 for(const layer of [ink,names]){
  layer.addEventListener('pointerdown',e=>{if(e.button)return;goal=null;speed=null;fingers.set(e.pointerId,point(e));press=fingers.size===1?{...point(e),t:e.timeStamp,moved:false}:{...press,moved:true};if(layer===ink)ink.setPointerCapture?.(e.pointerId);});
  layer.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId))return;const before=[...fingers.values()],old=fingers.get(e.pointerId),p=point(e);if(press&&!press.moved&&Math.hypot(p.x-press.x,p.y-press.y)<6)return;if(press&&!press.moved){press.moved=true;ink.setPointerCapture?.(e.pointerId);}fingers.set(e.pointerId,p);const s=scale();
   if(fingers.size===2){const after=[...fingers.values()],mid=a=>({x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}),gap=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1,m0=mid(before),m1=mid(after),zoom=Math.max(1,Math.min(MAX,view.zoom*gap(after)/gap(before))),s1=fit()*zoom,cx=free.x+free.w/2,cy=free.y+free.h/2;view=bound({x:view.x+(m0.x-cx)/s-(m1.x-cx)/s1,y:view.y+(m0.y-cy)/s-(m1.y-cy)/s1,zoom});}
   else{view=bound({...view,x:view.x-(p.x-old.x)/s,y:view.y-(p.y-old.y)/s});const dt=Math.max(.008,(e.timeStamp-press.t)/1000);press.v={x:-(p.x-old.x)/s/dt,y:-(p.y-old.y)/s/dt};press.t=e.timeStamp;}draw();});
  const lift=e=>{if(!fingers.delete(e.pointerId))return;if(!press?.moved&&e.type==='pointerup'&&layer===ink){const p=point(e),near=PLACES.map(q=>{const a=screen(q.anchor,q.major?q.rise/2:q.rise);return{q,d:Math.hypot(a.x-p.x,a.y-p.y)};}).sort((a,b)=>a.d-b.d)[0];if(near.d<(near.q.major?16+scale()*32:24))select(near.q.id);}else if(press?.moved&&press.v&&!fingers.size&&e.timeStamp-press.t<60&&!still())speed=press.v;draw();};
  layer.addEventListener('pointerup',lift);layer.addEventListener('pointercancel',lift);
 }
 names.addEventListener('click',e=>{if(press?.moved){e.stopPropagation();e.preventDefault();}},true);
 root.addEventListener('wheel',e=>{if(e.target.closest('.wm-side,.wm-card'))return;e.preventDefault();zoomBy(Math.exp(-e.deltaY*(e.ctrlKey?.012:.0022)),point(e));},{passive:false});
 ink.addEventListener('dblclick',e=>zoomBy(1.7,point(e)));
 const locate=()=>{const me=visitor();if(me)travelTo({...projectMap(me),zoom:Math.max(1.9,view.zoom)},5);};
 tools.onclick=e=>{const act=e.target.closest('button')?.dataset.map;if(act==='in')zoomBy(1.45);else if(act==='out')zoomBy(1/1.45);else if(act==='all')travelTo(overview(),5);else if(act==='me')locate();};
 ink.addEventListener('keydown',e=>{const step=70/scale(),move={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key],from=goal||view;if(move)travelTo({...from,x:from.x+move[0],y:from.y+move[1]},10);else if(['+','='].includes(e.key))zoomBy(1.3);else if(e.key==='-')zoomBy(1/1.3);else if(e.key==='0')travelTo(overview(),5);else return;e.preventDefault();e.stopPropagation();});
 // Escape lets go of the place first, then closes the map.
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&chosen){e.preventDefault();e.stopPropagation();drop();}});
 if(globalThis.ResizeObserver)new ResizeObserver(()=>{if(open)layout();}).observe(root);
 // The map opens where the visitor stands and draws back to the whole world; closing returns the same way.
 function show(){open=true;if(!plate.src)plate.src=atlas.image;measureTrips();select(chosen);layout();const me=visitor();if(me&&!still()){view=bound({...projectMap(me),zoom:2.3});pace=3.6;}root.classList.add('is-open');last=performance.now();draw();}
 function shut(){const me=visitor();root.classList.remove('is-open');if(me&&!still())travelTo({...projectMap(me),zoom:Math.min(MAX,view.zoom*1.7)},9);onClose?.();}
 return{show,shut,select,layout,hide(){open=false;cancelAnimationFrame(frame);frame=0;fingers.clear();},get view(){return{...view};},get chosen(){return chosen;},get route(){return route;}};
}
