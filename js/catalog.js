export const colors={
  wood:{
    name:'原木',hex:'#c39b6b'
  }
  ,white:{
    name:'米白',hex:'#e6e4d7'
  }
  ,blue:{
    name:'霧藍',hex:'#81a7b9'
  }
  ,green:{
    name:'森林綠',hex:'#6f9c80'
  }
}
;
export const categories=['桌椅','收納','教學設備','布置裝飾','植物','地墊'];
const rows=[['desk-set','課桌椅（一組）',.6,.9,.75,0],['teacher-desk','老師講桌',1.2,.6,.9,0],['round-table','圓桌',1.2,1.2,.75,0],['long-table','長桌',1.8,.9,.75,0],['stool','圓凳',.35,.35,.45,0],['low-shelf','矮書櫃',1.2,.35,.9,1],['tall-shelf','高書櫃',.9,.4,1.8,1],['locker','學生置物櫃',1.8,.45,1.2,1],['tv-cart','大電視推車',1.4,.6,1.8,2],['whiteboard','活動白板',1.5,.6,1.8,2],['plant-s','小盆栽',.4,.4,.6,4],['plant-l','大盆栽',.6,.6,1.5,4],['rug','地毯',2,1.4,.02,5],['beanbag','懶骨頭',.8,.8,.6,3],['reading-tent','閱讀小帳篷',1.2,1.2,1.3,3],['bin-set','垃圾分類桶',1.2,.4,.8,1],['broom-cabinet','掃具櫃',.6,.5,1.8,1],['fish-tank','魚缸',.9,.45,1.1,3],['poster','海報',.6,.06,.85,3],['bulletin','布告欄',1.8,.08,.9,3]];
export const catalog=rows.map(([id,name,w,d,h,c])=>({
  id,name,w,d,h,category:categories[c],colors:['wood','white','blue','green'],wall:['poster','bulletin'].includes(id)
}
));
export const byId=Object.fromEntries(catalog.map(p=>[p.id,p]));
export const titles=['溫馨閱讀角','小組討論教室','整齊教室','植物森林教室','表演舞台教室','我的夢想教室','一起學習的家','陽光小教室','彩虹閱讀天地','快樂探索教室','友善分享教室','創意小天地','安靜思考角','綠意學習園','合作好夥伴','星光故事屋'];
// 每一個積木皆以家具中心為原點，供兩種視圖與縮圖共用。
export function parts(item){
  const p=byId[item.type],c=colors[item.color]?.hex||colors.wood.hex,out=[];
  const box=(x,y,z,w,h,d,color=c)=>out.push({
    x,y,z,w,h,d,color
  }
  );
  const legs=(w,d,h)=>{
    for(const x of [-1,1])for(const z of [-1,1])box(x*(w/2-.06),h/2,z*(d/2-.06),.06,h,.06,'#667c76');
  }
  ;
  if(p.wall){
    box(0,1.6,0,p.w,p.h,p.d,'#b18b5d');
    box(0,1.6,-p.d/2-.005,p.w-.08,p.h-.08,.015,item.color==='blue'?'#cfdfed':item.color==='green'?'#cde1c9':'#f0e7c7');
    const front=-p.d/2-.02;
    if(item.color==='wood'){
      for(let i=0;
      i<4;
      i++)box((i-1.5)*p.w*.17,1.4+i%2*.06,front,p.w*.21,p.h*(.2+i%2*.12),.01,'#8eaf82');
      box(p.w*.22,1.6+p.h*.24,front,p.w*.14,p.w*.14,.015,'#e0ba64');
    }
    else if(item.color==='white'){
      for(const side of [-1,1]){
        box(side*p.w*.17,1.57,front,p.w*.3,p.h*.4,.01,side===1?'#9eb7c1':'#8ba988');
        for(let i=0;
        i<3;
        i++)box(side*p.w*.17,1.53+i*p.h*.08,front-.01,p.w*.2,.012,.01,'#f4f1de');
      }
    }
    else if(item.color==='blue'){
      for(let i=0;
      i<3;
      i++){
        box((i-1)*p.w*.22,1.6+(i%2-.5)*p.h*.2,front,p.w*.16,p.h*.08,.01,'#719cba');
        box((i-1)*p.w*.22+p.w*.09,1.6+(i%2-.5)*p.h*.2,front,p.w*.04,p.h*.12,.01,'#d3ac69');
      }
    }
    else {
      box(0,1.53,front,.025,p.h*.45,.01,'#8e9a6a');
      for(let i=0;
      i<4;
      i++)box((i%2-.5)*p.w*.2,1.47+i*p.h*.1,front-.01,p.w*.25,p.h*.11,.01,'#7e9d70');
    }
  }
  else if(item.type==='desk-set'){
    box(0,.71,-.18,.6,.08,.52);
    legs(.52,.48,.67);
    box(0,.43,.27,.4,.07,.36);
    box(0,.61,.43,.4,.28,.04);
    box(0,.2,.27,.3,.4,.28,'#73867e');
  }
  else if(['round-table','long-table','teacher-desk','stool'].includes(item.type)){
    if(['round-table','stool'].includes(item.type)){
      for(let i=0;
      i<5;
      i++){
        const depth=p.d/5,width=p.w*[.6,.92,1,.92,.6][i];
        box(0,p.h-.05,(i-2)*depth,width,.1,depth);
      }
      legs(p.w*.65,p.d*.65,p.h-.1);
    }
    else {
      box(0,p.h-.05,0,p.w,.1,p.d);
      legs(p.w,p.d,p.h-.1);
    }
  }
  else if(item.type.startsWith('plant')){
    box(0,p.h*.18,0,p.w*.65,p.h*.36,p.d*.65);
    box(0,p.h*.58,0,.07,p.h*.5,.07,'#827353');
    for(let i=0;
    i<3;
    i++)box(0,p.h*(.5+i*.17),0,p.w*(1-i*.18),p.h*.2,p.d*(1-i*.15),'#6f9865');
  }
  else if(item.type==='rug'){
    box(0,.01,0,p.w,.02,p.d);
    box(0,.019,0,p.w-.16,.002,p.d-.16,'#d5d6af');
  }
  else if(item.type==='beanbag'){
    box(0,.2,0,.8,.4,.8);
    box(0,.46,.18,.7,.28,.4);
  }
  else if(item.type==='reading-tent'){
    box(0,.04,0,1.2,.08,1.2);
    for(let i=0;
    i<5;
    i++)box(0,.15+i*.24,.25,1.2-i*.22,.24,.7);
    box(-.5,.4,-.4,.12,.8,.15);
    box(.5,.4,-.4,.12,.8,.15);
  }
  else if(['tv-cart','whiteboard'].includes(item.type)){
    box(0,.08,0,p.w,.1,p.d,'#6e8279');
    box(0,.6,0,.12,1.05,.12,'#6e8279');
    box(0,1.35,0,p.w,.9,.1);
    box(0,1.35,-.065,p.w-.12,.77,.04,item.type==='tv-cart'?'#344c54':'#f4f1df');
  }
  else if(item.type==='fish-tank'){
    box(0,.35,0,p.w,.7,p.d);
    box(0,.89,0,p.w,.38,p.d,'#8fc0c1');
    box(0,.9,-p.d/2+.02,.13,.09,.03,'#e9b56d');
  }
  else if(item.type==='bin-set'){
    for(let i=0;
    i<3;
    i++){
      box((i-1)*.4,.37,0,.35,.74,.4,['#7d9d88','#88aabc','#d4bc7a'][i]);
      box((i-1)*.4,.77,0,.37,.06,.4,'#647970');
    }
  }
  else {
    box(0,p.h/2,0,p.w,p.h,p.d);
    for(let y=.12;
    y<p.h-.15;
    y+=.4){
      box(0,y,-p.d/2+.02,p.w-.12,.3,.025,'#546e62');
      for(let i=0;
      i<Math.floor(p.w/.18)-1;
      i++)box(-p.w/2+.17+i*.18,y,-p.d/2+.02,.11,.24,.04,['#b5c2a1','#c6a46b','#92aeb6'][i%3]);
    }
  }
  return out;
}
export function thumbnail(canvas,type){
  const ctx=canvas.getContext('2d');
  canvas.width=176;
  canvas.height=140;
  ctx.clearRect(0,0,176,140);
  const p=byId[type],s=55/Math.max(p.w,p.d,p.h,1);
  const project=(x,y,z)=>[88+(x-z)*s*.85,112+(x+z)*s*.32-y*s];
  for(const b of parts({
    type,color:'wood'
  }
  ).sort((a,b)=>(a.x+a.z)-(b.x+b.z)||a.y-b.y)){
    const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>project(b.x+x*b.w/2,b.y+b.h/2,b.z+z*b.d/2));
    ctx.fillStyle=b.color;
    ctx.strokeStyle='#405c4935';
    ctx.beginPath();
    pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for(const [a,c] of [[1,2],[2,3]]){
      const q=project(b.x+([-1,1,1,-1][a])*b.w/2,b.y-b.h/2,b.z+([-1,-1,1,1][a])*b.d/2),r=project(b.x+([-1,1,1,-1][c])*b.w/2,b.y-b.h/2,b.z+([-1,-1,1,1][c])*b.d/2);
      ctx.beginPath();
      ctx.moveTo(...pts[a]);
      ctx.lineTo(...pts[c]);
      ctx.lineTo(...r);
      ctx.lineTo(...q);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
}
