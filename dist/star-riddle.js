// All visitors use the same one-minute sky round. Answers stay on this device.
const hints={
 orion:'가운데 나란히 놓인 세 별이 사냥꾼의 허리띠예요.',
 cassiopeia:'다섯 별이 W나 M처럼 지그재그로 이어져요.',
 'ursa-major':'국자 모양의 일곱 별에서 길게 휜 손잡이를 찾아봐요.',
 pegasus:'커다란 사각형이 날개 달린 말의 몸통이에요.',
 cygnus:'긴 십자 모양에서 양옆으로 펼친 날개를 찾아봐요.',
 lyra:'밝은 별 옆에 작은 평행사변형이 매달려 있어요.'
};
export function optionsFor(catalog,id,seed){
 const correct=catalog.find(c=>c.id===id);
 let state=seed>>>0;
 const draw=n=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state/4294967296*n)};
 const pool=catalog.filter(c=>c!==correct),choices=[correct];
 while(pool.length&&choices.length<3)choices.splice(draw(choices.length+1),0,pool.splice(draw(pool.length),1)[0]);
 return choices;
}
export function starRiddle(catalog,now=Date.now){
 if(!globalThis.document?.body)return null;
 const panel=document.createElement('section');panel.id='sky-round';panel.hidden=true;
 panel.setAttribute('aria-label','별자리 맞히기');document.body.append(panel);
 let target,score=0,timer,activeRound=null,peers,clock;
 function publish(round){
  if(round===null&&activeRound===null)return;
  if(round!==activeRound)peers=null;
  activeRound=round;
  window.dispatchEvent(new window.CustomEvent('sky:status',{detail:round===null?null:{round,solved:!target}}));
 }
 function progress({detail}){
  if(activeRound!==detail.round)return;
  peers={...detail,at:now()};renderClock();
 }
 function renderClock(){
  const left=Math.max(0,Math.ceil(((activeRound+1)*60000-now())/1000));
  const fresh=peers&&now()-peers.at<6000;
  let label='연결 확인 중';
  if(fresh){
   const total=peers.count+1,solved=peers.solved+Number(!target);
   label=total===1?'혼자 참여 중':solved===total?total+'명 모두 성공!':total+'명 중 '+solved+'명 성공';
  }
  clock.textContent=label+'  ·  다음 문제까지 '+left+'초';
 }
 window.addEventListener('sky:progress',progress);
 function close(){
  clearInterval(timer);publish(null);document.body.classList.remove('sky-guess');target=null;panel.hidden=true;score=0
 }
 function key(text,fn){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;panel.append(b);return b
 }
 function ask(id,round=null){
  clearInterval(timer);
  document.body.classList.add('sky-guess');target=id;panel.replaceChildren();panel.hidden=false;
  const shared=round!==null,correct=catalog.find(c=>c.id===id);
  const prompt=document.createElement('div');prompt.setAttribute('role','status');prompt.textContent='어떤 별자리가 보이나요?';panel.append(prompt);
  publish(round);
  if(shared){
   clock=document.createElement('small');panel.prepend(clock);
   const tick=()=>{
    const left=Math.ceil(((round+1)*60000-now())/1000);
    if(left>0){renderClock();return}
    clearInterval(timer);
    window.dispatchEvent(new CustomEvent('frost:find-star',{detail:'together'}));
   };
   timer=setInterval(tick,1000);tick();
  }
  for(const option of optionsFor(catalog,id,round??now())){
   const button=key(option.name.split(' · ')[0],()=>{
    if(option!==correct){button.disabled=true;prompt.textContent=hints[id];return}
    target=null;if(shared){publish(round);renderClock()}window.labSound?.('correct');
    prompt.textContent=correct.name+'  ·  '+(++score)+'개 발견';
    panel.querySelectorAll('button').forEach(b=>b.remove());
    if(!shared)key('다음 별',()=>window.dispatchEvent(new CustomEvent('frost:find-star',{detail:true})));
    key('마치기',close)
   })
  }
  key('닫기',close)
 }
 function escape(e){if(!panel.hidden&&e.key==='Escape')close()}
 window.addEventListener('keydown',escape);window.addEventListener('lab:interior-change',close);
 return {ask,close,get target(){return target},dispose(){close();window.removeEventListener('sky:progress',progress);window.removeEventListener('keydown',escape);window.removeEventListener('lab:interior-change',close);panel.remove()}}
}
