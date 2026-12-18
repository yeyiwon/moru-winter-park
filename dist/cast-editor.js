import {furPalettes,wardrobeSlots,normalizeWardrobe,selectedItems} from './wardrobe.js';
const colors=furPalettes.flatMap(([,rows])=>rows);
const keys=['head','eyes','tail'];
const storeKey='winterlight:studio:family:1';
const order=[3,1,2,4];
export function editCast({tray,cast,picked,change,canvas}){
 const custom=Array(5).fill(null);
 const panel=document.createElement('section');
 panel.id='editor';
 panel.innerHTML=`<div class="actions"><button id="edit" aria-expanded="false" aria-controls="dresser">친구 꾸미기</button><button id="save">조합 저장</button><button id="load">불러오기</button><button id="photo">사진 찍기</button></div>
 <div id="dresser" hidden>
 <label>꾸밀 친구 <select id="who"><option value="3">맨 왼쪽</option><option value="1" selected>왼쪽</option><option value="2">오른쪽</option><option value="4">맨 오른쪽</option></select></label>
 <label>이름 <input id="nickname" placeholder="최대 8자" maxlength="8" autocomplete="off"></label>
 <label>눈 <select id="eyes"></select></label>
 <label>머리 <select id="head"></select></label>
 <label>꼬리 <select id="tail"></select></label>
 <div id="swatches" aria-label="털색" role="group"></div>
 <button id="undo">이 친구 원래대로</button></div>
 <p id="message" aria-live="polite">조합은 이 기기의 현재 브라우저에만 저장돼요.</p>`;
 tray.after(panel);
 const el=id=>panel.querySelector('#'+id);
 const say=t=>el('message').textContent=t;
 const index=()=>+el('who').value;
 const defaults=i=>{const [fur,accessory]=cast[Math.max(picked[i],0)];return {fur,accessory,name:''}};
 const current=i=>custom[i]||defaults(i);
 const active=()=>picked[index()]>=0;
 function read(){
  const {name,fur,accessory}=current(index());
  el('nickname').value=name;
  const items=selectedItems(accessory);
  for(const k of keys)el(k).value=wardrobeSlots[k].find(([id])=>items.includes(id))?.[0]||'';
  for(const b of el('swatches').children)b.setAttribute('aria-pressed',b.value===fur?'true':'false');
  for(const field of el('dresser').querySelectorAll('input,button,select:not(#who)'))field.disabled=!active();
  if(!active()&&!el('dresser').hidden)say('쉬는 친구예요. 위에서 스타일을 골라 다시 불러 주세요.');else if(el('message').textContent.startsWith('쉬는 친구'))say('친구의 모습을 바꿀 수 있어요.');
 }
 function update(patch){
  const i=index();if(!active())return;
  custom[i]={...current(i),...patch};change();say('지금 모습이 마음에 들면 조합 저장을 눌러 주세요.');
 }
 for(const k of keys){
  const select=el(k);select.add(new Option('기본',''));
  for(const [id,label] of wardrobeSlots[k])select.add(new Option(label,id));
  select.onchange=()=>{
   const rest=selectedItems(current(index()).accessory).filter(id=>!wardrobeSlots[k].some(([v])=>v===id));
   update({accessory:normalizeWardrobe([...rest,select.value].join(','))});read();
  };
 }
 for(const [hex,label] of colors){
  const button=document.createElement('button');button.title=label;button.setAttribute('aria-label',label);button.style.setProperty('--color',hex);button.value=hex;
  button.onclick=()=>{update({fur:hex});read();say(label+' 털색을 입혔어요.')};el('swatches').append(button);
 }
 el('nickname').oninput=e=>update({name:e.target.value.slice(0,8)});
 el('who').onchange=()=>{say('색과 눈, 머리 장식, 꼬리를 골라 보세요.');read()};
 el('edit').onclick=()=>{el('dresser').hidden=!el('dresser').hidden;el('edit').setAttribute('aria-expanded',String(!el('dresser').hidden));read()};
 el('undo').onclick=()=>{custom[index()]=null;change();read();say('선택한 친구의 기본 모습으로 돌아왔어요.')};
 el('save').onclick=()=>{
  try{localStorage.setItem(storeKey,JSON.stringify({picked,custom}));say('현재 조합을 이 브라우저에 저장했어요.')}catch{say('저장 공간을 사용할 수 없어요. 사진 찍기를 이용해 주세요.')}
 };
 el('load').onclick=()=>{
  try{
   const raw=localStorage.getItem(storeKey);if(!raw){say('저장한 조합이 없어요.');return}
   const data=JSON.parse(raw);
   if(!Array.isArray(data.picked)||!Array.isArray(data.custom)||data.picked.length!==5||data.custom.length!==5||data.picked[0]!==0||data.custom[0]!==null)throw Error();
   for(const i of order){
    const n=data.picked[i],v=data.custom[i];
    if(!Number.isInteger(n)||n< -1||n>=cast.length)throw Error();
    if(v!==null&&(!colors.some(([c])=>c===v.fur)||typeof v.name!=='string'||v.name.length>8||typeof v.accessory!=='string'))throw Error();
   }
   order.forEach((i,n)=>{
    const v=data.custom[i];custom[i]=v&&{fur:v.fur,name:v.name,accessory:normalizeWardrobe(v.accessory)};
    picked[i]=data.picked[i];tray.children[n].value=picked[i];
   });
   change();read();say('저장해 둔 친구들을 불러왔어요.');
  }catch{say('조합을 읽을 수 없어 현재 모습을 유지했어요.')}
 };
 el('photo').onclick=()=>canvas.toBlob(blob=>{
  if(!blob){say('사진을 만들 수 없어요.');return}
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='WINTERLIGHT-'+Date.now()+'.png';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);say('친구들만 담은 PNG를 만들었어요.');
 },'image/png');
 return {custom,panel,read};
}
