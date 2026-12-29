import {
  byId,titles
}
from './catalog.js';
import {
  space,clearance
}
from '../data/spaces.js';
export function bounds(item,pad=0){
  const p=byId[item.type],swap=item.rot%180!==0,w=swap?p.d:p.w,d=swap?p.w:p.d;
  return{
    x1:item.x-w/2-pad,x2:item.x+w/2+pad,z1:item.z-d/2-pad,z2:item.z+d/2+pad
  }
  ;
}
export function overlaps(a,b){
  return a.x1<b.x2-.00051&&a.x2>b.x1+.00051&&a.z1<b.z2-.00051&&a.z2>b.z1+.00051;
}
export function wallOf(item){
  const p=byId[item.type];
  if(!p?.wall)return null;
  const b=bounds(item),e=.001;
  if(item.rot===180&&Math.abs(b.z1)<e)return'N';
  if(item.rot===0&&Math.abs(b.z2-space.d)<e)return'S';
  if(item.rot===90&&Math.abs(b.x1)<e)return'W';
  if(item.rot===270&&Math.abs(b.x2-space.w)<e)return'E';
  return null;
}
export function fixedRect(f,depth){
  if(f.wall==='N')return{
    x1:f.from??f.at,x2:f.to??f.at+f.width,z1:0,z2:depth
  }
  ;
  if(f.wall==='S')return{
    x1:f.from,x2:f.to,z1:space.d-depth,z2:space.d
  }
  ;
  if(f.wall==='W')return{
    x1:0,x2:depth,z1:f.from,z2:f.to
  }
  ;
  return{
    x1:space.w-depth,x2:space.w,z1:f.from,z2:f.to
  }
  ;
}
export function validate(item,items,ignore=-1){
  const p=byId[item.type];
  if(!p)return'找不到這件家具。';
  const b=bounds(item);
  if(b.x1< -1e-6||b.z1< -1e-6||b.x2>space.w+.0005||b.z2>space.d+.0005)return'家具不能超出牆壁。';
  if(p.wall&&!wallOf(item))return'海報和布告欄只能貼在牆上。';
  if(space.keepClear.some(area=>overlaps(b,area)))return `門口前 ${clearance*100} cm 要保持淨空。`;
  for(const f of space.fixed){
    if(f.kind==='board'&&(p.h>1.2||p.wall)&&overlaps(b,fixedRect(f,1.2)))return'黑板前 120 cm 不能放高家具或掛飾。';
    if(f.kind==='window'&&(p.h>1.2||p.wall)&&overlaps(b,fixedRect(f,.25)))return'高家具和掛飾不能擋住窗戶。';
  }
  for(let i=0;
  i<items.length;
  i++){
    if(i===ignore)continue;
    const other=items[i],q=byId[other.type];
    if(p.id==='rug'||q.id==='rug'||p.wall!==q.wall)continue;
    if(overlaps(b,bounds(other)))return'家具重疊了，換個位置試試看。';
  }
  return'';
}
export function snap(item){
  const p=byId[item.type],out={
    ...item,x:Math.round(item.x*4)/4,z:Math.round(item.z*4)/4
  }
  ;
  if(p.wall){
    const distances=[item.z,space.w-item.x,space.d-item.z,item.x],side=distances.indexOf(Math.min(...distances));
    // 掛牆物件的正面朝向室內，仍沿用 0 度朝北的共通格式。
    out.rot=[180,270,0,90][side];
  }
  const b=bounds(out),w=(b.x2-b.x1)/2,d=(b.z2-b.z1)/2;
  if(p.wall){
    if(out.rot===180)out.z=d;
    if(out.rot===0)out.z=space.d-d;
    if(out.rot===270)out.x=space.w-w;
    if(out.rot===90)out.x=w;
  }
  else {
    if(Math.abs(item.x-w)<.18)out.x=w;
    if(Math.abs(item.x-(space.w-w))<.18)out.x=space.w-w;
    if(Math.abs(item.z-d)<.18)out.z=d;
    if(Math.abs(item.z-(space.d-d))<.18)out.z=space.d-d;
  }
  return out;
}
// 以 10 cm 網格搜尋可容納 60 cm 寬行人的區域；只走上下左右，避免穿越對角縫。
export function passage(items){
  const step=.1,r=.3,nx=Math.floor(space.w/step),nz=Math.floor(space.d/step),blocked=new Uint8Array(nx*nz),seen=new Uint8Array(nx*nz),queue=[];
  const parent=new Int32Array(nx*nz).fill(-1);
  const obstacles=items.filter(i=>i.type!=='rug'&&!byId[i.type].wall).map(i=>bounds(i,r));
  const point=(x,z)=>({
    x:x*step+step/2,z:z*step+step/2
  }
  );
  for(let z=0;
  z<nz;
  z++)for(let x=0;
  x<nx;
  x++){
    const p=point(x,z);
    blocked[z*nx+x]=p.x<r||p.z<r||p.x>space.w-r||p.z>space.d-r||obstacles.some(b=>p.x>b.x1&&p.x<b.x2&&p.z>b.z1&&p.z<b.z2)?1:0;
  }
  for(const f of space.fixed.filter(f=>f.kind==='door'))for(let x=0;
  x<nx;
  x++){
    const p=point(x,3);
    if(p.x>=f.at+r&&p.x<=f.at+f.width-r){
      const i=3*nx+x;
      if(!blocked[i]){
        seen[i]=1;
        queue.push(i);
      }
    }
  }
  for(let head=0;
  head<queue.length;
  head++){
    const k=queue[head],x=k%nx,z=Math.floor(k/nx);
    for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){
      const a=x+dx,b=z+dz,j=b*nx+a;
      if(a<0||b<0||a>=nx||b>=nz||blocked[j]||seen[j])continue;
      seen[j]=1;parent[j]=k;
      queue.push(j);
    }
  }
  const unreachable=[],routes=new Map();
  items.forEach((item,index)=>{
    if(!['desk-set','teacher-desk','reading-tent','stool','beanbag','mushroom','cat-seat','whale','round-table','long-table'].includes(item.type))return;
    const b=bounds(item),p=byId[item.type];
    // 課桌椅從椅背靠近，講桌從抽屜、帳篷從入口靠近。
    const side=item.type==='desk-set'?1:['teacher-desk','reading-tent'].includes(item.type)?-1:0;
    const angle=item.rot*Math.PI/180;
    for(const k of queue){
      const pos=point(k%nx,Math.floor(k/nx)),x=pos.x-item.x,z=pos.z-item.z;
      if(side){
        const along=(z*Math.cos(angle)-x*Math.sin(angle))*side;
        if(along<p.d/2+r-1e-6||along>p.d/2+.46||Math.abs(x*Math.cos(angle)+z*Math.sin(angle))>p.w/2-.05)continue;
      }else if(Math.hypot(Math.max(b.x1-pos.x,0,pos.x-b.x2),Math.max(b.z1-pos.z,0,pos.z-b.z2))>.46)continue;
      const route=[];
      for(let j=k;j>=0;j=parent[j])route.push(point(j%nx,Math.floor(j/nx)));
      routes.set(index,route.reverse());
      return;
    }
    unreachable.push(index);
  });
  return{
    routes,total:routes.size+unreachable.length,unreachable,seen,blocked,nx,nz,step
  }
  ;
}
// 回傳位置不符合規則的家具索引；讀進舊作品時用來標紅，讓學生自己搬開。
export function violations(items){
  const out=[];
  items.forEach((item,i)=>{
    if(validate(item,items,i))out.push(i);
  }
  );
  return out;
}
// rules:false 只檢查格式、不檢查擺放規則，給瀏覽器存檔用：規則調整後舊作品仍要打得開。
export function parseLayout(value,{rules=true}={}){
  let data;
  try{
    data=typeof value==='string'?JSON.parse(value):value;
  }
  catch{
    throw new Error('檔案不是有效的 JSON，請重新選擇布置檔。');
  }
  if(!data||data.schema!=='xikou-decor.layout'||data.v!==1||data.space!==space.id||!titles.includes(data.title)||!Array.isArray(data.items)||data.items.length>400||typeof data.updatedAt!=='string'||!Number.isFinite(Date.parse(data.updatedAt)))throw new Error('這不是支援的第 1 版溪口布置檔，請確認教室、作品名稱與版本。');
  const items=data.items.map(i=>{
    if(!i||typeof i.type!=='string'||!Object.hasOwn(byId,i.type)||!Number.isFinite(i.x)||!Number.isFinite(i.z)||![0,90,180,270].includes(i.rot)||!byId[i.type].colors.includes(i.color))throw new Error('布置檔含有不支援的家具、座標、角度或配色。');
    return{
      type:i.type,x:i.x,z:i.z,rot:i.rot,color:i.color
    }
    ;
  }
  );
  for(let i=0;
  rules&&i<items.length;
  i++){
    const reason=validate(items[i],items,i);
    if(reason)throw new Error('布置檔的位置不符合規則：'+reason);
  }
  return{
    schema:data.schema,v:1,space:space.id,title:data.title,items,updatedAt:data.updatedAt
  }
  ;
}
export function layout(title,items){
  return{
    schema:'xikou-decor.layout',v:1,space:space.id,title,items:items.map(({
      type,x,z,rot,color
    }
    )=>({
      type,x,z,rot,color
    }
    )),updatedAt:new Date().toISOString()
  }
  ;
}

// 保留中心格線，接近其他家具時優先讓接觸邊對齊。
export function join(item,items,ignore=-1){
  const base=snap(item),p=byId[item.type];
  if(p.wall||p.id==='rug')return base;
  const b=bounds(item),hw=item.x-b.x1,hd=item.z-b.z1;
  let best=base,distance=.19;
  function tryEdge(x,z){
    const gap=Math.hypot(item.x-x,item.z-z);
    if(gap<distance&&!validate({...item,x,z},items,ignore)){
      best={...item,x,z};distance=gap;
    }
  }
  items.forEach((other,i)=>{
    if(i===ignore||byId[other.type].wall||other.type==='rug')return;
    const a=bounds(other);
    for(const sign of [-1,1]){
      const x=sign<0?a.x1-hw:a.x2+hw,z=sign<0?a.z1-hd:a.z2+hd;
      if(b.z2>a.z1&&b.z1<a.z2)tryEdge(x,Math.abs(item.z-other.z)<.15?other.z:base.z);
      if(b.x2>a.x1&&b.x1<a.x2)tryEdge(Math.abs(item.x-other.x)<.15?other.x:base.x,z);
    }
  });
  return best;
}
export function nearby(item,items,ignore=-1){
  const b=bounds(item),hw=item.x-b.x1,hd=item.z-b.z1;
  const choices=[];
  function add(i){
    const distance=Math.hypot(i.x-item.x,i.z-item.z);
    if(ignore<0?distance>.001:distance<=.76)choices.push({i,distance});
  }
  if(ignore>=0)add({...item,x:Math.min(space.w-hw,Math.max(hw,item.x)),z:Math.min(space.d-hd,Math.max(hd,item.z))});
  for(const s of [-1,1]){
    add({...item,x:item.x+s*hw*2});
    add({...item,z:item.z+s*hd*2});
  }
  for(let x=0;x<=space.w+.1;x+=.25)for(let z=0;z<=space.d+.1;z+=.25)add(snap({...item,x,z}));
  return choices.sort((a,b)=>a.distance-b.distance).find(({i})=>!validate(i,items,ignore))?.i;
}
