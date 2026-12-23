// Speed, stored drift and the way back up. One line of type and one thin arc, no panel.
export function createSkiHud({restart,doc=document}){
 const root=doc.createElement('div');root.id='ski-hud';root.hidden=true;
 root.innerHTML='<svg viewBox="0 0 120 34" aria-hidden="true"><path class="rail" d="M4 30Q60 2 116 30" pathLength="100"/><path class="fill" d="M4 30Q60 2 116 30" pathLength="100"/></svg><strong>0</strong><span>km/h</span>';
 const again=doc.createElement('button');again.id='ski-again';again.type='button';again.hidden=true;again.innerHTML='<span></span><kbd>T</kbd>';again.onclick=()=>restart();
 const result=doc.createElement('p');result.id='ski-result';result.setAttribute('role','status');result.hidden=true;
 const hint=doc.createElement('p');hint.id='ski-hint';hint.hidden=true;hint.textContent=globalThis.matchMedia?.('(pointer:coarse)').matches?'돌면서 정지 버튼을 누르면 드리프트, 놓으면 부스트':'돌면서 Shift를 누르면 드리프트, 놓으면 부스트 · Space 점프';
 let learned=false,since=0;try{learned=localStorage.getItem('winter-ski-boosted')==='1';}catch{}
 doc.body.append(root,result,again,hint);const number=root.querySelector('strong'),fill=root.querySelector('.fill');let shown=-1,until=0,level='';
 return{
  update(ride,best){
   const on=ride?.mode==='ski',now=performance.now();root.hidden=!on;
   if(on){until=0;const kmh=Math.round(ride.speed*3.6);if(kmh!==shown){shown=kmh;number.textContent=kmh;}
    const state=ride.boost>0?'boost':ride.drift?'drift-'+ride.charge:ride.carve>.45?'carve':'';if(state!==level){level=state;root.dataset.state=state;}
    fill.style.strokeDashoffset=String(100-100*Math.min(1,ride.boost>0?ride.boost/1.5:ride.drift?ride.chargeRatio:ride.carve*.45));
    again.firstChild.textContent='처음부터';result.hidden=true;}
   if(ride?.finished){until=now+12000;const time=ride.raceTime;result.textContent=`${Math.floor(time/60)}:${(time%60).toFixed(1).padStart(4,'0')}`+(best?.improved?' · 새 기록':best?.time?` · 최고 ${best.time.toFixed(1)}초`:'');result.hidden=false;again.firstChild.textContent='다시 타기';}
   if(!on&&now>until){result.hidden=true;}
   again.hidden=!on&&now>until;if(!on)since=0;else since||=now;
   // The hint retires for good after the first boost earned.
   if(on&&ride.boost>0&&!learned){learned=true;try{localStorage.setItem('winter-ski-boosted','1');}catch{}}
   hint.hidden=!on||learned||now-since>9000;
  },
  hide(){until=0;}
 };
}
