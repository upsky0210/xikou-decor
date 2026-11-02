import {
  catalog,byId,categories,colors,titles,thumbnail
}
from './catalog.js';
import {
  space
}
from '../data/spaces.js';
import {
  snap,validate,layout,parseLayout,passage
}
from './rules.js';
import {
  example
}
from './examples.js';
import {
  Plan2D
}
from './plan2d.js';
const $=id=>document.getElementById(id),copy=x=>JSON.parse(JSON.stringify(x));
const key='xikou-decor:v1';
let documentState=example(),saves=[],active=null,selected=-1,pending=null,ghost=null,reason='',path=null,undo=[],redo=[],mode='2d',view3d=null,drag=null,storageWarning=false;
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
function status(text){
  $('status').textContent=text;
}
try{
  const raw=localStorage.getItem(key);
  if(raw){
    const saved=JSON.parse(raw);
    if(!Array.isArray(saved.saves)||saved.saves.length>10)throw Error();
    saves=saved.saves.map(s=>({
      id:String(s.id),data:parseLayout(s.data)
    }
    ));
    active=saved.active;
    documentState=copy(saves.find(s=>s.id===active)?.data||example());
  }
}
catch{
  storageWarning=true;
  status('無法讀取瀏覽器存檔，請匯出 JSON 保留作品。');
}
function persist(){
  if(!active){
    if(saves.length>=10){
      status('已經有 10 份作品，請先刪除一份或匯出 JSON。');
      return;
    }
    active=id();
    saves.push({
      id:active,data:copy(documentState)
    }
    );
  }
  else{
    const row=saves.find(s=>s.id===active);
    if(row)row.data=copy(documentState);
    else{
      active=null;
      return persist();
    }
  }
  try{
    localStorage.setItem(key,JSON.stringify({
      active,saves
    }
    ));
    storageWarning=false;
  }
  catch{
    storageWarning=true;
    status('瀏覽器無法存檔，請匯出 JSON，關閉網頁後作品可能消失。');
  }
}
const plan=new Plan2D($('plan'));
const state=()=>({
  items:documentState.items,title:documentState.title,selected,ghost,reason,path
}
);
function render(){
  plan.set(state());
  view3d?.set(state());
  $('title').value=documentState.title;
  $('count').textContent=`${documentState.items.length} 件家具 · ${storageWarning?'請匯出保留':'瀏覽器自動存檔'}`;
  $('undo').disabled=!undo.length;
  $('redo').disabled=!redo.length;
  for(const b of $('products').children)b.setAttribute('aria-pressed',String(b.dataset.type===pending));
  selection();
}
function commit(next,message='已自動存到這台裝置。'){
  undo.push(copy(documentState));
  if(undo.length>100)undo.shift();
  redo=[];
  documentState=layout(next.title,next.items);
  ghost=null;
  reason='';
  path=null;
  persist();
  if(!storageWarning)status(message);
  render();
}
function history(back){
  cancelDrag();
  pending=null;
  const from=back?undo:redo,to=back?redo:undo;
  if(!from.length)return;
  to.push(copy(documentState));
  documentState=from.pop();
  selected=-1;
  path=null;
  persist();
  status(back?'已復原上一步。':'已重做。');
  render();
}
$('title').innerHTML=titles.map(t=>`<option>${t}</option>`).join('');
$('title').onchange=()=>commit({
  ...documentState,title:$('title').value
}
);
$('undo').onclick=()=>history(true);
$('redo').onclick=()=>history(false);
function selection(){
  const host=$('selection'),item=documentState.items[selected];
  host.hidden=!item;
  if(!item)return;
  const p=byId[item.type];
  host.replaceChildren();
  const strong=document.createElement('strong');
  strong.textContent=p.name;
  host.append(strong);
  const small=document.createElement('small');
  small.textContent=`${Math.round(p.w*100)} × ${Math.round((p.wall?p.h:p.d)*100)} cm${p.wall?' · 掛牆':''}`;
  host.append(small);
  const actions=document.createElement('div');
  actions.className='actions';
  host.append(actions);
  for(const [label,action]of [['↻ 旋轉',rotate],['▣ 複製',duplicate],['刪除',remove]]){
    const b=document.createElement('button');
    b.textContent=label;
    b.onclick=action;
    actions.append(b);
  }
  const select=document.createElement('select');
  select.setAttribute('aria-label','家具配色與海報圖案');
  p.colors.forEach(c=>{
    const o=document.createElement('option');
    o.value=c;
    o.textContent=p.wall?{
      wood:'陽光山丘',white:'閱讀時光',blue:'海洋探索',green:'愛護植物'
    }
    [c]:colors[c].name;
    select.append(o);
  }
  );
  select.value=item.color;
  select.onchange=()=>{
    const next=copy(documentState);
    next.items[selected].color=select.value;
    commit(next);
  }
  ;
  actions.append(select);
}
function replaceItem(item){
  const error=validate(item,documentState.items,selected);
  if(error){
    ghost=item;
    reason=error;
    status(error);
    render();
    setTimeout(()=>{
      if(!drag){
        ghost=null;
        reason='';
        render();
      }
    }
    ,1300);
    return false;
  }
  const next=copy(documentState);
  next.items[selected]=item;
  commit(next);
  return true;
}
function rotate(){
  const item=documentState.items[selected];
  if(!item)return;
  if(byId[item.type].wall){
    status('掛牆家具會依靠近的牆面自動轉向，請拖到另一面牆。');
    return;
  }
  replaceItem({
    ...item,rot:(item.rot+90)%360
  }
  );
}
function remove(){
  if(selected<0)return;
  const next=copy(documentState);
  next.items.splice(selected,1);
  selected=-1;
  commit(next);
}
function duplicate(){
  const item=documentState.items[selected];
  if(!item)return;
  for(let z=.25;
  z<space.d;
  z+=.25)for(let x=.25;
  x<space.w;
  x+=.25){
    const next=snap({
      ...item,x,z
    }
    );
    if(!validate(next,documentState.items)){
      const data=copy(documentState);
      data.items.push(next);
      selected=data.items.length-1;
      commit(data,'已複製家具。');
      return;
    }
  }
  status('教室裡沒有足夠空間可以複製這件家具。');
}
let category=categories[0];
function products(){
  const host=$('products');
  host.replaceChildren();
  for(const p of catalog.filter(p=>p.category===category)){
    const button=document.createElement('button');
    button.className='product';
    button.dataset.type=p.id;
    button.setAttribute('aria-pressed',pending===p.id?'true':'false');
    const c=document.createElement('canvas');
    thumbnail(c,p.id);
    const name=document.createElement('strong');
    name.textContent=p.name;
    const size=document.createElement('small');
    size.textContent=`${Math.round(p.w*100)} × ${Math.round((p.wall?p.h:p.d)*100)} cm`;
    button.append(c,name,size);
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      pending=p.id;
      selected=-1;
      drag={
        source:'catalog',id:e.pointerId,startX:e.clientX,startY:e.clientY,moved:false
      }
      ;
      button.setPointerCapture(e.pointerId);
      status(`已選擇${p.name}，拖曳到教室，或點一下地板。`);
      render();
    }
    );
    button.addEventListener('pointermove',catalogMove);
    button.addEventListener('pointerup',catalogUp);
    button.addEventListener('pointercancel',()=>cancelDrag());
    button.addEventListener('click',e=>{
      if(e.detail===0){
        pending=p.id;
        selected=-1;
        status(`請點地板放置${p.name}。`);
        render();
      }
    }
    );
    host.append(button);
  }
}
for(const name of categories){
  const button=document.createElement('button');
  button.textContent=name;
  button.classList.toggle('active',name===category);
  button.onclick=()=>{
    category=name;
    pending=null;
    for(const b of $('categories').children)b.classList.toggle('active',b===button);
    products();
  }
  ;
  $('categories').append(button);
}
products();
function currentView(){
  return mode==='2d'?plan:view3d;
}
function inStage(e){
  const r=$('stage').getBoundingClientRect();
  return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
}
function preview(e){
  const point=currentView().point(e);
  if(!point)return;
  const base=drag?.source==='item'?documentState.items[drag.index]:{
    type:pending,rot:0,color:pending==='desk-set'?'green':'wood'
  }
  ;
  if(!base)return;
  const offset=drag?.offset||{
    x:0,z:0
  }
  ;
  ghost=snap({
    ...base,x:point.x-offset.x,z:point.z-offset.z
  }
  );
  reason=validate(ghost,documentState.items,drag?.source==='item'?drag.index:-1);
  status(reason||'放開就能放在這裡。');
  render();
}
function finish(){
  if(!ghost)return;
  if(reason){
    status(reason+' 已退回原位。');
    ghost=null;
    reason='';
    render();
    return;
  }
  const next=copy(documentState);
  if(drag?.source==='item'){
    next.items[drag.index]=ghost;
    selected=drag.index;
  }
  else{
    if(next.items.length>=400){
      status('這間教室最多放置 400 件家具。');
      ghost=null;
      render();
      return;
    }
    next.items.push(ghost);
    selected=next.items.length-1;
  }
  pending=null;
  commit(next);
}
function catalogMove(e){
  if(drag?.source!=='catalog'||drag.id!==e.pointerId)return;
  if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;
  if(drag.moved&&inStage(e))preview(e);
  else if(ghost){
    ghost=null;
    render();
  }
}
function catalogUp(e){
  if(drag?.source!=='catalog')return;
  if(drag.moved&&inStage(e)){
    preview(e);
    finish();
  }
  drag=null;
  products();
}
function cancelDrag(){
  drag=null;
  ghost=null;
  reason='';
  pointers.clear();
  if(view3d)view3d.controls.enabled=true;
  render();
}
const pointers=new Map();
let gesture=null;
function gestureInfo(){
  const a=[...pointers.values()];
  return a.length>=2?{
    x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)
  }
  :null;
}
function attach(view){
  const canvas=view.canvas;
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    pointers.set(e.pointerId,{
      x:e.clientX,y:e.clientY
    }
    );
    if(pointers.size>=2){
      drag=null;
      ghost=null;
      reason='';
      gesture=gestureInfo();
      if(view3d)view3d.controls.enabled=e.pointerType!=='touch';
      render();
      return;
    }
    const point=view.point(e),hit=view.hit(e);
    if(!point)return;
    if(pending){
      drag={
        source:'new',id:e.pointerId,startX:e.clientX,startY:e.clientY
      }
      ;
      preview(e);
    }
    else if(hit>=0){
      selected=hit;
      drag={
        source:'item',id:e.pointerId,index:hit,offset:{
          x:point.x-documentState.items[hit].x,z:point.z-documentState.items[hit].z
        }
        ,startX:e.clientX,startY:e.clientY
      }
      ;
      render();
    }
    else{
      selected=-1;
      drag={
        source:'empty',id:e.pointerId,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY
      }
      ;
      render();
    }
    if(view3d&&(drag?.source!=='empty'||e.pointerType==='touch'))view3d.controls.enabled=false;
    canvas.setPointerCapture(e.pointerId);
  }
  ,true);
  canvas.addEventListener('pointermove',e=>{
    if(pointers.has(e.pointerId))pointers.set(e.pointerId,{
      x:e.clientX,y:e.clientY
    }
    );
    if(pointers.size>=2){
      if(mode==='2d'){
        const g=gestureInfo();
        if(gesture){
          plan.scale(g.d/Math.max(gesture.d,1));
          plan.pan.x+=g.x-gesture.x;
          plan.pan.y+=g.y-gesture.y;
          plan.render();
        }
        gesture=g;
      }
      else if(e.pointerType==='touch'){
        const g=gestureInfo();
        if(gesture){
          view3d.scale(g.d/Math.max(gesture.d,1));
          view3d.pan(g.x-gesture.x,g.y-gesture.y);
        }
        gesture=g;
      }
      return;
    }
    if(!drag||drag.id!==e.pointerId)return;
    if(drag.source==='item'&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<4)return;
    if(mode==='3d'&&e.pointerType==='touch'&&drag.source==='empty'){
      view3d.orbit(e.clientX-drag.lastX,e.clientY-drag.lastY);
      drag.lastX=e.clientX;
      drag.lastY=e.clientY;
    }
    if(['new','item'].includes(drag.source))preview(e);
  }
  );
  canvas.addEventListener('pointerup',e=>{
    pointers.delete(e.pointerId);
    if(!pointers.size)gesture=null;
    if(drag?.id===e.pointerId){
      if(['new','item'].includes(drag.source)){
        if(drag.source==='new')preview(e);
        finish();
      }
      drag=null;
    }
    if(view3d)view3d.controls.enabled=true;
  }
  );
  canvas.addEventListener('pointercancel',()=>cancelDrag());
}
attach(plan);
$('plan').addEventListener('wheel',e=>{
  e.preventDefault();
  plan.scale(e.deltaY<0?1.1:1/1.1);
}
,{
  passive:false
}
);
async function switchView(next){
  if(mode===next)return;
  cancelDrag();
  pending=null;
  if(next==='3d'&&!view3d){
    try{
      const {
        View3D
      }
      =await import('./view3d.js');
      view3d=new View3D($('scene'));
      attach(view3d);
    }
    catch(error){
      console.error(error);
      status('這台裝置無法啟動 3D，仍可使用 2D 與 JSON 匯出。');
      return;
    }
  }
  mode=next;
  $('plan').hidden=mode!=='2d';
  $('scene').hidden=mode!=='3d';
  $('two').setAttribute('aria-pressed',String(mode==='2d'));
  $('three').setAttribute('aria-pressed',String(mode==='3d'));
  view3d?.resize();
  render();
}
$('two').onclick=()=>switchView('2d');
$('three').onclick=()=>switchView('3d');
$('zoomout').onclick=()=>currentView().scale(1/1.2);
$('zoomin').onclick=()=>currentView().scale(1.2);
$('fit').onclick=()=>currentView().fit();
$('check').onclick=()=>{
  path=passage(documentState.items);
  const n=path.unreachable.length;
  status(n?`有 ${n} 組課桌椅無法到達，已用紅框標出；綠色是可通行區域。`:'通行檢查通過！寬 60 cm 的通道能到達每組課桌椅旁。');
  render();
}
;
function dialog(title){
  $('dialog-title').textContent=title;
  $('dialog-body').replaceChildren();
  if(!$('dialog').open)$('dialog').showModal();
  return $('dialog-body');
}
$('close').onclick=()=>$('dialog').close();
function action(host,text,fn){
  const b=document.createElement('button');
  b.textContent=text;
  b.onclick=fn;
  host.append(b);
  return b;
}
$('clear').onclick=()=>{
  const body=dialog('清空這間教室？');
  const p=document.createElement('p');
  p.className='note';
  p.textContent='固定的門、窗與黑板會保留，清空後仍可按復原。';
  body.append(p);
  action(body,'清空家具',()=>{
    cancelDrag();
    pending=null;
    selected=-1;
    commit({
      ...documentState,items:[]
    }
    );
    $('dialog').close();
  }
  );
}
;
function load(data,saveId=null){
  cancelDrag();
  pending=null;
  undo.push(copy(documentState));
  redo=[];
  active=saveId;
  documentState=copy(data);
  selected=-1;
  path=null;
  persist();
  render();
  $('dialog').close();
  status('作品已讀取。');
}
function files(){
  const body=dialog('我的作品');
  const p=document.createElement('p');
  p.className='note';
  p.textContent=`作品只留在這台裝置的瀏覽器，最多 10 份。目前 ${saves.length} 份。請匯出 JSON 備份。`;
  body.append(p);
  const actions=document.createElement('div');
  actions.className='dialog-actions';
  body.append(actions);
  action(actions,'存檔',()=>{
    persist();
    files();
    if(!storageWarning)status('已存檔。');
  }
  );
  action(actions,'複製目前作品',()=>{
    if(saves.length>=10){
      status('最多 10 份作品，請先刪除一份。');
      return;
    }
    active=null;
    persist();
    files();
  }
  );
  action(actions,'讀取 JSON',()=>$('import').click());
  for(const [label,group]of [['範例：一般教室',false],['範例：小組討論',true]])action(actions,label,()=>{
    if(saves.length>=10){
      status('請先刪除一份作品再新增範例。');
      return;
    }
    load(example(group));
  }
  );
  for(const s of saves){
    const row=document.createElement('div');
    row.className='save-row';
    const strong=document.createElement('strong');
    strong.textContent=(s.id===active?'● ':'')+s.data.title;
    row.append(strong);
    action(row,'開啟',()=>load(parseLayout(s.data),s.id));
    action(row,'複製',()=>{
      if(saves.length>=10){
        status('最多 10 份作品。');
        return;
      }
      saves.push({
        id:id(),data:copy(s.data)
      }
      );
      persist();
      files();
    }
    );
    action(row,'刪除',()=>{
      const b=dialog('刪除這份作品？');
      const note=document.createElement('p');
      note.className='note';
      note.textContent=s.data.title+'將從這台裝置刪除，請先確認已有需要的備份。';
      b.append(note);
      action(b,'確定刪除',()=>{
        saves=saves.filter(x=>x.id!==s.id);
        if(active===s.id){
          active=saves[0]?.id||null;
          documentState=active?copy(saves[0].data):layout(titles[0],[]);
          selected=-1;
          undo=[];
          redo=[];
          path=null;
        }
        try{
          localStorage.setItem(key,JSON.stringify({
            active,saves
          }
          ));
        }
        catch{
          storageWarning=true;
          status('瀏覽器無法更新存檔。');
        }
        render();
        files();
      }
      );
      action(b,'取消',files);
    }
    );
    body.append(row);
  }
}
$('files').onclick=files;
function download(blob,name){
  if(!blob){
    status('圖片匯出失敗，請再試一次。');
    return;
  }
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;
  a.download=name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  status('已產生檔案，請在瀏覽器下載項目中儲存。');
}
$('export').onclick=()=>{
  const body=dialog('匯出你的教室');
  const p=document.createElement('p');
  p.className='note';
  p.textContent='JSON 可以讀回繼續編輯；PNG 適合分享與列印。';
  body.append(p);
  action(body,'2D 平面圖 PNG',async()=>{
    ghost=null;
    render();
    download(await plan.png(),documentState.title+'-平面圖.png');
  }
  );
  action(body,'3D 截圖 PNG',async()=>{
    await switchView('3d');
    if(!view3d)return;
    ghost=null;
    render();
    download(await view3d.png(),documentState.title+'-立體圖.png');
  }
  );
  action(body,'布置檔 JSON',()=>download(new Blob([JSON.stringify(layout(documentState.title,documentState.items),null,2)],{
    type:'application/json'
  }
  ),documentState.title+'.json'));
}
;
$('import').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  try{
    if(file.size>1000000)throw new Error('檔案太大，請選擇 1 MB 以內的布置 JSON。');
    const data=parseLayout(await file.text());
    if(saves.length>=10)throw new Error('已經有 10 份作品，請先刪除一份再讀檔。');
    load(data);
  }
  catch(error){
    status(error.message);
    const body=dialog('無法讀取這個檔案');
    const p=document.createElement('p');
    p.textContent=error.message;
    body.append(p);
  }
  finally{
    e.target.value='';
  }
}
;
window.addEventListener('keydown',e=>{
  if($('dialog').open||['SELECT','INPUT'].includes(document.activeElement.tagName))return;
  if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){
    e.preventDefault();
    history(e.key.toLowerCase()==='z'&&!e.shiftKey);
  }
  else if(e.key.toLowerCase()==='r'){
    e.preventDefault();
    rotate();
  }
  else if(e.key==='Delete'){
    e.preventDefault();
    remove();
  }
  else if(e.key==='Escape'){
    cancelDrag();
    pending=null;
    selected=-1;
    render();
  }
}
);
render();
if(!storageWarning)persist();
