// Discovery is private to this browser profile. No IDs go to the room.
export function starJournal(catalog){
 if(typeof document==='undefined'||!document.body)return null;
 const key='winterlight.stars.v1',records=new Map(),seen=new Set();
 try{
  const data=JSON.parse(localStorage.getItem(key)||'{}');
  for(const {id} of catalog)if(Number.isFinite(data[id]))records.set(id,data[id]);
 }catch{}
 const toggle=document.createElement('button'),panel=document.createElement('dialog');
 toggle.type='button';toggle.id='star-book';panel.id='star-records';
 const tools=document.createElement('div'),next=document.createElement('button');
 tools.id='star-tools';next.type='button';next.id='star-search';
 const icon=d=>`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
 toggle.setAttribute('aria-haspopup','dialog');
 toggle.innerHTML=icon('M5 19V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0 0 4h12v-4M9 3v14')+'<span></span>';
 next.innerHTML=icon('M18 18l4 4M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0M11 7q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4')+'별 찾아보기';
 panel.innerHTML=`<div class="star-title"><h2>별 관측 수첩</h2><button type="button" aria-label="닫기" autofocus>${icon('M5 5l14 14M19 5L5 19')}</button></div>
 <ul></ul><p class="star-empty">별 찾아보기를 누르고 2초간 바라보면<br>여기에 별자리가 기록돼요.</p>
 <footer><small></small><button type="button">기록 지우기</button></footer>`;
 panel.setAttribute('aria-label','별 관측 수첩');
 const [close,clear]=panel.querySelectorAll('button'),list=panel.querySelector('ul'),label=toggle.querySelector('span');
  // The telescope is lazy: its shaders and star fields load on the first look.
 const scope=document.createElement('button');scope.type='button';scope.id='star-scope';scope.innerHTML=icon('M3 14l13-8 3 5-13 8zM11 15l-3 6M11 15l4 6M19 7l2-1')+'망원경';scope.onclick=()=>import('./telescope-view.js').then(m=>m.openTelescope(),()=>window.labToast?.('망원경을 불러오지 못했어요. 다시 눌러 주세요.'));
 tools.append(toggle,next,scope);document.body.append(tools,panel);
 next.onclick=()=>window.dispatchEvent(new Event('frost:find-star'));
 let timer,stored=true;
 function count(){label.textContent='관측 수첩'+(records.size?' '+records.size:'')}
 function present(){
  list.replaceChildren();
  for(const [id,date] of [...records].sort((a,b)=>b[1]-a[1])){
   const item=document.createElement('li'),time=document.createElement('time');
   item.textContent=catalog.find(s=>s.id===id).name;
   time.textContent=new Date(date).toLocaleDateString('ko-KR');
   item.append(time);list.append(item);
  }
  list.hidden=clear.hidden=!records.size;
  panel.querySelector('.star-empty').hidden=!!records.size;
  clear.textContent='기록 지우기';
  panel.querySelector('small').textContent=stored?'이 브라우저에만 저장돼요.':'저장 공간을 사용할 수 없어요.'
 }
 toggle.onclick=()=>{document.exitPointerLock?.();present();panel.showModal()};
 close.onclick=()=>panel.close();
 clear.onclick=()=>{
  if(clear.textContent==='기록 지우기'){clear.textContent='전체 삭제 확인';return}
  try{localStorage.removeItem(key);stored=true}catch{stored=false;present();return}
  records.clear();clearTimeout(timer);count();present()
 };
 function region(){tools.hidden=window.labInterior!=='museum';if(tools.hidden){panel.close();seen.clear()}clearTimeout(timer);count()}
 window.addEventListener('lab:interior-change',region);region();
 return {note(id,ms){
  if(tools.hidden||seen.has(id)||panel.open)return;
  seen.add(id);const first=!records.has(id);
  if(first){records.set(id,ms);try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(records)))}catch{stored=false}}
  label.textContent=first?'첫 관측 · '+records.size:'다시 만난 별';clearTimeout(timer);timer=setTimeout(count,2600)
 },dispose(){clearTimeout(timer);window.removeEventListener('lab:interior-change',region);tools.remove();panel.remove()}}
}
