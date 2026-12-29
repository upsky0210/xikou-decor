import {
  catalog,byId,categories,colors,titles,thumbnail
}
from './catalog.js';
import {
  space
}
from '../data/spaces.js';
import {
  join,nearby,validate,layout,parseLayout,passage,violations
}
from './rules.js';
import {
  readSaves,packSaves,LIMIT
}
from './store.js';
import {
  example
}
from './examples.js';
import {
  Plan2D
}
from './plan2d.js';
const $=id=>document.getElementById(id),copy=x=>JSON.parse(JSON.stringify(x));
import {missions,evaluate} from './missions.js';
const demo=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).has('demo');
const key=demo?'xikou-decor:demo:editor:v1':'xikou-decor:v1';
let documentState=example(),saves=[],active=null,selected=-1,pending=null,ghost=null,reason='',path=null,undo=[],redo=[],mode='2d',view3d=null,drag=null,storageWarning=false;
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
function status(text){
  $('status').textContent=text;
}
// 開站讀檔。一份作品讀不出來時原樣留在 broken，不影響其他份；
// 整包讀不出來時先備份到 backupKey，備份不成功就鎖住（storageLocked），絕不覆寫原本的資料。
const backupKey=key+':backup',lockedText='這台裝置的舊存檔讀不出來，為了不蓋掉它，先不自動存檔。請匯出 JSON 保留作品。';
let broken=[],storageLocked=false,backup=null,invalid=[],inspected=null,startNotice='';
try{
  const raw=localStorage.getItem(key);
  try{
    backup=localStorage.getItem(backupKey);
  }
  catch{
  }
  const read=readSaves(raw);
  if(read.corrupt){
    try{
      localStorage.setItem(backupKey,raw);
      backup=raw;
      startNotice='舊存檔讀不出來，已另外備份，可以在「我的作品」下載。現在從範例開始。';
    }
    catch{
      storageLocked=true;
      storageWarning=true;
      startNotice=lockedText;
    }
  }
  saves=read.saves;
  broken=read.broken;
  active=read.active;
  const row=saves.find(s=>s.id===active);
  if(row)documentState=copy(row.data);
  if(broken.length)startNotice=`有 ${broken.length} 份舊作品讀不出來，已保留在「我的作品」裡，其他作品不受影響。`;
}
catch{
  storageLocked=true;
  storageWarning=true;
  startNotice='無法讀取瀏覽器存檔，請匯出 JSON 保留作品。';
}
const full=()=>saves.length+broken.length>=LIMIT;
const invalidText=()=>`有 ${invalid.length} 件家具的位置不符合現在的規則，已用紅框標出，請把它們搬到別的位置。`;
// 把目前的作品清單寫進瀏覽器；回傳有沒有存成功。
function write(){
  if(storageLocked){
    storageWarning=true;
    status(lockedText);
    return false;
  }
  try{
    localStorage.setItem(key,packSaves(active,saves,broken));
    storageWarning=false;
    return true;
  }
  catch{
    storageWarning=true;
    status('瀏覽器無法存檔，請匯出 JSON，關閉網頁後作品可能消失。');
    return false;
  }
}
function persist(){
  const row=saves.find(s=>s.id===active);
  if(row)row.data=copy(documentState);
  else{
    if(full()){
      active=null;
      storageWarning=true;
      status(`已經有 ${LIMIT} 份作品，這份還沒有存檔。請先刪除一份或匯出 JSON。`);
      return false;
    }
    active=id();
    saves.push({
      id:active,data:copy(documentState)
    }
    );
  }
  return write();
}
const plan=new Plan2D($('plan'));
const state=()=>({
  items:documentState.items,title:documentState.title,selected,ghost,reason,path,invalid
}
);
function render(){
  // 作品內容換了才重新檢查，拖曳中每次重畫不用再算一遍。
  if(inspected!==documentState){
    inspected=documentState;
    invalid=violations(documentState.items);
  }
  currentView().set(state());
  $('title').value=documentState.title;
  $('count').textContent=`${documentState.items.length} 件家具 · ${storageWarning?'請匯出保留':'瀏覽器自動存檔'}`;
  $('undo').disabled=!undo.length;
  $('redo').disabled=!redo.length;
  for(const b of $('products').children)b.setAttribute('aria-pressed',String(b.dataset.type===pending));
  $('done').hidden=!pending;
  selection();
  updateMission();
}
$('done').onclick=()=>{pending=null;render();status('已結束連續放置。');};
function commit(next,message='已自動存到這台裝置。'){
  undo.push(copy(documentState));
  if(undo.length>100)undo.shift();
  redo=[];
  documentState=layout(next.title,next.items);
  ghost=null;
  reason='';
  path=null;
  if(persist())status(message);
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
  if(persist())status(back?'已復原上一步。':'已重做。');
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
  const turned={...item,rot:(item.rot+90)%360};
  replaceItem(nearby(turned,documentState.items,selected)||turned);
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
  if(documentState.items.length>=400)return status('這間教室最多放置 400 件家具。');
  const next=nearby(item,documentState.items);
  if(next){
    const data=copy(documentState);
    selected=data.items.push(next)-1;
    commit(data,'已複製家具。');
    return;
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
      const previous={pending,selected};
      pending=p.id;
      selected=-1;
      drag={previous,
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
    products();render();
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
  ghost=join({
    ...base,x:point.x-offset.x,z:point.z-offset.z
  },documentState.items,drag?.source==='item'?drag.index:-1);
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
  if(drag?.source==='new'){
    selected=-1;
    commit(next,'再點地板可連續放置，按「完成放置」即可編輯。');
  }else{
    pending=null;
    commit(next);
  }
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
  if(drag?.previous)({pending,selected}=drag.previous);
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
    if(playing)return;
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
    if(mode==='2d'&&drag.source==='empty'){
      plan.pan.x+=e.clientX-drag.lastX;plan.pan.y+=e.clientY-drag.lastY;
      drag.lastX=e.clientX;drag.lastY=e.clientY;plan.render();
    }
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
  plan.scale(e.deltaY<0?1.1:1/1.1,e);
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
  document.querySelector('.stage-badge').hidden=mode==='3d';
  $('sky').hidden=mode!=='3d';
  $('scene').hidden=mode!=='3d';
  $('two').setAttribute('aria-pressed',String(mode==='2d'));
  $('three').setAttribute('aria-pressed',String(mode==='3d'));
  if(mode==='3d')view3d.resize();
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
  status(!path.total?'還沒有放座位或桌子。':n?`有 ${n} 處走不到，請移開紅框旁的家具。`:'通行檢查通過！60 cm 寬的通道能到達所有座位和桌子。');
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
  // 換作品時清空復原紀錄：不然按復原會把上一份作品的內容存進剛開啟的這一份。
  undo=[];
  redo=[];
  active=saveId;
  documentState=copy(data);
  selected=-1;
  path=null;
  const saved=persist();
  render();
  $('dialog').close();
  if(saved)status(invalid.length?invalidText():'作品已讀取。');
}
function files(){
  const body=dialog('我的作品');
  const p=document.createElement('p');
  p.className='note';
  p.textContent=`作品只留在這台裝置的瀏覽器，最多 ${LIMIT} 份。目前 ${saves.length+broken.length} 份。請匯出 JSON 備份。`;
  body.append(p);
  const actions=document.createElement('div');
  actions.className='dialog-actions';
  body.append(actions);
  action(actions,'存檔',()=>{
    const saved=persist();
    files();
    if(saved)status('已存檔。');
  }
  );
  action(actions,'複製目前作品',()=>{
    if(full()){
      status('最多 10 份作品，請先刪除一份。');
      return;
    }
    active=null;
    persist();
    files();
  }
  );
  action(actions,'讀取 JSON',()=>$('import').click());
  action(actions,'空白教室',()=>load(layout(titles[0],[]))).disabled=full();
  for(const [label,group]of [['範例：一般教室',false],['範例：小組討論',true]])action(actions,label,()=>{
    if(full()){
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
    const meta=document.createElement('small');
    meta.textContent=new Date(s.data.updatedAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})+' · '+s.data.items.length+' 件';
    strong.append(meta);
    row.append(plan.thumbnail(s.data),strong);
    action(row,'開啟',()=>load(s.data,s.id));
    action(row,'複製',()=>{
      if(full()){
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
        write();
        render();
        files();
      }
      );
      action(b,'取消',files);
    }
    );
    body.append(row);
  }
  // 讀不出來的舊作品：不顯示內容（裡面可能有清單以外的文字），只提供下載原始檔與刪除。
  broken.forEach((raw,n)=>{
    const row=document.createElement('div');
    row.className='save-row';
    const strong=document.createElement('strong');
    strong.textContent=`⚠ 讀不出來的舊作品 ${n+1}`;
    row.append(strong);
    action(row,'下載原始檔',()=>download(new Blob([JSON.stringify(raw,null,2)],{
      type:'application/json'
    }
    ),`讀不出來的舊作品-${n+1}.json`));
    action(row,'刪除',()=>{
      const b=dialog('刪除這份讀不出來的作品？');
      const note=document.createElement('p');
      note.className='note';
      note.textContent='刪除後無法復原。如果還想請老師幫忙救回來，請先下載原始檔。';
      b.append(note);
      action(b,'確定刪除',()=>{
        broken=broken.filter(x=>x!==raw);
        write();
        files();
      }
      );
      action(b,'取消',files);
    }
    );
    body.append(row);
  }
  );
  if(backup){
    const row=document.createElement('div');
    row.className='save-row';
    const strong=document.createElement('strong');
    strong.textContent='⚠ 讀不出來的舊存檔備份';
    row.append(strong);
    action(row,'下載備份',()=>download(new Blob([backup],{
      type:'text/plain'
    }
    ),'布置溪口-舊存檔備份.txt'));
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
  const stamp=new Date(Date.now()+8*3600000).toISOString().slice(0,19).replace(/[-:]/g,'').replace('T','-');
  const filename=documentState.title+'-'+stamp;
  const body=dialog('匯出你的教室');
  const p=document.createElement('p');
  p.className='note';
  $('check').click();
  p.textContent=(invalid.length?invalidText()+' ':'')+$('status').textContent+' JSON 可以讀回繼續編輯；PNG 適合分享與列印。';
  body.append(p);
  action(body,'2D 平面圖 PNG',async()=>{
    ghost=null;
    render();
    plan.set(state());
    download(await plan.png(),filename+'-平面圖.png');
  }
  );
  action(body,'3D 截圖 PNG',async()=>{
    await switchView('3d');
    if(!view3d)return;
    ghost=null;
    render();
    download(await view3d.png(),filename+'-立體圖.png');
  }
  );
  action(body,'布置檔 JSON',()=>download(new Blob([JSON.stringify(layout(documentState.title,documentState.items),(k,v)=>k==='x'||k==='z'?Math.round(v*1000)/1000:v,2)],{
    type:'application/json'
  }
  ),filename+'.json'));
}
;
$('import').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  try{
    if(file.size>1000000)throw new Error('檔案太大，請選擇 1 MB 以內的布置 JSON。');
    const data=parseLayout(await file.text());
    if(full())throw new Error('已經有 10 份作品，請先刪除一份再讀檔。');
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
  if(playing||$('dialog').open||['SELECT','INPUT'].includes(document.activeElement.tagName))return;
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
const bookKey=demo?'xikou-decor:demo:book:v1':'xikou-decor:book:v1';
let badges=[],mission=null,checked=null,progress=[];
try{
  const ids=JSON.parse(localStorage.getItem(bookKey)||'[]');
  badges=missions.map((_,i)=>i).filter(i=>Array.isArray(ids)&&ids.includes(i));
}catch{}
function updateMission(){
  if(mission===null||checked===documentState)return;
  checked=documentState;
  progress=evaluate(mission,documentState.items);
  const done=progress.filter(t=>t[1]).length;
  $('book').textContent=done===progress.length?'★ 領徽章':'任務 '+done+'/'+progress.length;
  $('book').title=missions[mission][0];
}
function note(host,text){
  const p=document.createElement('p');p.textContent=text;host.append(p);return p;
}
function handbook(){
  const body=dialog('設計師手冊');
  if(mission!==null){
    const [title,badge,story]=missions[mission];
    note(body,title+'　'+story);
    for(const [goal,ok] of progress)note(body,(ok?'☑ ':'□ ')+goal).className=ok?'met':'';
    action(body,'繼續布置',()=>$('dialog').close());
    action(body,'回到自由創作',()=>{mission=null;checked=null;$('book').textContent='設計手冊';$('dialog').close();});
    if(progress.every(t=>t[1]))action(body,'領取「'+badge+'」',()=>{
      if(!badges.includes(mission))badges.push(mission);
      let text='獲得徽章 ★ '+badge;
      try{localStorage.setItem(bookKey,JSON.stringify(badges));}catch{text+='（僅保留到關閉網頁）';}
      mission=null;checked=null;$('book').textContent='設計手冊';handbook();note($('dialog-body'),text).className='met';
    });
  }
  note(body,'徽章收藏 '+badges.length+' / '+missions.length+'　·　這台裝置共用。選任務會沿用目前的教室。');
  missions.forEach(([name,badge,story],i)=>{
    const card=action(body,(badges.includes(i)?'★ ':'☆ ')+name+'　·　'+badge,()=>{
      mission=i;checked=null;updateMission();handbook();
    });
    card.className='mission';
    const description=document.createElement('small');description.textContent=story;card.append(description);
  });
}
$('book').onclick=handbook;
render();
if(!storageWarning)persist();
if(startNotice)status(startNotice);
else if(invalid.length)status(invalidText());

let playing=false;
async function play(kind){
  if(playing)return;
  if(invalid.length)return status('請先移開紅框家具，再進入體驗。');
  playing=true;
  try{
    await switchView('3d');
    if(mode!=='3d'){playing=false;return;}
    const {experience}=await import('./experience.js');
    const seat=selected;
    selected=-1;pending=null;path=passage(documentState.items);
    render();
    document.body.classList.add('playing');
    const bar=$('playbar');
    bar.hidden=false;
    const leave=()=>{
      playing=false;
      document.body.classList.remove('playing');
      bar.hidden=true;bar.replaceChildren();
      view3d.resize();render();status('回到布置模式。');
    };
    experience(view3d,kind,seat,path,(label,fn)=>action(bar,label,fn),status,leave);
  }catch(e){
    playing=false;document.body.classList.remove('playing');console.error(e);status('體驗模式啟動失敗，請重新整理。');
  }
}
$('walk').onclick=()=>play('walk');
$('bell').onclick=()=>play('bell');

$('sky').onchange=()=>view3d.weather($('sky').selectedIndex);

if(demo){
  document.title='第 2 階段 · 本機演練';
  const launcher=action(document.querySelector('.toolbar'),'演練展覽',async()=>{
    const {setupShow}=await import('./exhibition.js');
    launcher.onclick=setupShow({dialog,note,action,plan,current:()=>documentState,id,open:data=>{
      if(full())return false;
      load(data);return true;
    }});
    launcher.onclick();
  });
  launcher.id='exhibit';
  status('本機演練區 · 不會送出作品。請按「演練展覽」切換身分。');
}
