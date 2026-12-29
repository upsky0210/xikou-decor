export const colors={
  wood:{
    name:'原木',hex:'#b98a5a'
  }
  ,white:{
    name:'米白',hex:'#e6e4d7'
  }
  ,blue:{
    name:'霧藍',hex:'#7fa9c2'
  }
  ,green:{
    name:'森林綠',hex:'#3f8f74'
  }
}
;
export const categories=['桌椅','收納','教學設備','布置裝飾','植物','地墊'];
const rows=[['desk-set','課桌椅（一組）',.6,.9,.75,0],['teacher-desk','老師講桌',1.2,.6,.9,0],['round-table','圓桌',1.2,1.2,.75,0],['long-table','長桌',1.8,.9,.75,0],['stool','圓凳',.35,.35,.45,0],['low-shelf','矮書櫃',1.2,.35,.9,1],['tall-shelf','高書櫃',.9,.4,1.8,1],['locker','學生置物櫃',1.8,.45,1.2,1],['tv-cart','大電視推車',1.4,.6,1.8,2],['whiteboard','活動白板',1.5,.6,1.8,2],['plant-s','小盆栽',.4,.4,.6,4],['plant-l','大盆栽',.6,.6,1.5,4],['rug','地毯',2,1.4,.02,5],['beanbag','懶骨頭',.8,.8,.6,3],['reading-tent','閱讀小帳篷',1.2,1.2,1.3,3],['bin-set','垃圾分類桶',1.2,.4,.8,1],['broom-cabinet','掃具櫃',.6,.5,1.8,1],['fish-tank','魚缸',.9,.45,1.1,3],['poster','海報',.6,.06,.85,3],['bulletin','布告欄',1.8,.08,.9,3]];
rows.push(['mushroom','森林蘑菇凳',.5,.5,.45,0],['cat-seat','貓咪沙發',.9,.78,.94,3],['rocket','火箭書櫃',.8,.52,1.6,1],['star-lamp','星星立燈',.44,.44,1.35,3],['whale','鯨魚長椅',1.45,.64,.82,0]);
export const catalog=rows.map(([id,name,w,d,h,c])=>({
  id,name,w,d,h,category:categories[c],colors:['wood','white','blue','green'],wall:['poster','bulletin'].includes(id)
}
));
export const byId=Object.fromEntries(catalog.map(p=>[p.id,p]));
export const titles=['溫馨閱讀角','小組討論教室','整齊教室','植物森林教室','表演舞台教室','我的夢想教室','一起學習的家','陽光小教室','彩虹閱讀天地','快樂探索教室','友善分享教室','創意小天地','安靜思考角','綠意學習園','合作好夥伴','星光故事屋'];
// 共用家具積木：造型參考原校園 deskAndChair、classroom 與 seniorBack，尺寸維持布置檔規格。
export function parts(item) {
  const p=byId[item.type],c=colors[item.color]?.hex||colors.wood.hex,out=[];
  const wood='#b98a5a',darkWood='#815537',metal='#748078';
  const box=(x,y,z,w,h,d,color=c,material=p.wall?'plain':'planks')=>out.push({x,y,z,w,h,d,color,material});
  const legs=(w,d,h,z0=0,color=metal,kind='plain')=>{
    for(const x of [-1,1])for(const z of [-1,1])box(x*(w/2-.035),h/2,z0+z*(d/2-.035),.045,h,.045,color,kind);
  };
  if(p.wall){
    box(0,1.6,0,p.w,p.h,p.d,'#b18b5d','planks');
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

  else if(item.type==='desk-set') {
    box(0,.725,-.18,.6,.05,.54,c,'wool');
    box(0,.68,-.18,.57,.04,.51,wood);
    box(0,.59,-.18,.49,.14,.43,wood);
    box(0,.59,-.397,.39,.07,.01,darkWood);
    legs(.51,.43,.52,-.18,wood,'planks');
    box(0,.18,-.18,.49,.045,.045,wood);
    box(0,.425,.25,.4,.05,.35,wood);
    legs(.34,.3,.4,.25,wood,'planks');
    for(const x of [-.17,.17])box(x,.56,.428,.045,.32,.04,wood);
    box(0,.68,.428,.4,.06,.04,wood);
    box(0,.57,.428,.4,.07,.04,wood);
  }
  else if(['round-table','long-table','teacher-desk','stool'].includes(item.type)) {
    const top=p.h-.035;
    if(['round-table','stool'].includes(item.type)) {
      for(let i=0;i<7;i++)box(0,top,(i-3)*p.d/7,p.w*[.5,.8,.95,1,.95,.8,.5][i],.07,p.d/7,c);
      legs(p.w*.62,p.d*.62,p.h-.07,0,wood,'planks');
    } else {
      box(0,top,0,p.w,.07,p.d,c);
      if(item.type==='teacher-desk') {
        box(0,.44,.09,p.w-.12,.78,p.d-.18,wood);
        for(const x of [-p.w*.28,p.w*.28]) {
          box(x,.45,-p.d/2+.025,.32,.62,.035,c);
          for(const y of [.25,.48,.7])box(x,y,-p.d/2+.003,.13,.025,.006,darkWood,'plain');
        }
      } else {
        legs(p.w-.06,p.d-.06,p.h-.07);
        box(0,p.h-.15,0,p.w-.1,.14,p.d-.1,wood);
      }
    }
  }
  else if(['low-shelf','tall-shelf','locker','broom-cabinet'].includes(item.type)) {
    const t=.045;
    box(0,p.h/2,p.d/2-t/2,p.w,p.h,t,wood);
    for(const x of [-1,1])box(x*(p.w/2-t/2),p.h/2,0,t,p.h,p.d,wood);
    for(const y of [t/2,p.h-t/2])box(0,y,0,p.w,t,p.d,wood);
    if(item.type==='locker'||item.type==='broom-cabinet') {
      const cols=item.type==='locker'?3:1,rows=item.type==='locker'?2:1;
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++) {
        const x=-p.w/2+p.w*(col+.5)/cols,y=p.h*(row+.5)/rows;
        box(x,y,-p.d/2+.025,p.w/cols-.045,p.h/rows-.05,.04,(row+col)%2?wood:c,'wool');
        box(x+p.w/cols*.28,y,-p.d/2+.005,.025,.09,.01,darkWood,'plain');
        box(x,y+p.h/rows*.3,-p.d/2+.002,.14,.035,.004,'#f4efda','plain');
      }
    } else {
      const levels=item.type==='tall-shelf'?4:2;
      for(let row=0;row<levels;row++) {
        const y=.06+row*(p.h-.1)/levels;
        box(0,y,0,p.w-.05,.035,p.d,wood);
        for(let i=0;i<Math.floor((p.w-.14)/.14);i++) {
          const h=Math.min(.29,(p.h-.15)/levels*.8)*(i%3===1?.82:1);
          box(-p.w/2+.12+i*.14,y+h/2+.02,-.015,.09,h,p.d*.7,[c,'#e4c477','#8aab9d','#b57565'][i%4],'wool');
        }
      }
    }
  }
  else if(item.type.startsWith('plant')) {
    box(0,p.h*.15,0,p.w*.6,p.h*.3,p.d*.6,c,'brick');
    box(0,p.h*.3,0,p.w*.68,.05,p.d*.68,c,'brick');
    box(0,p.h*.32,0,p.w*.52,.02,p.d*.52,'#6d5434','concrete');
    box(0,p.h*.58,0,.055,p.h*.5,.055,darkWood);
    for(let i=0;i<4;i++)box(0,p.h*(.47+i*.14),0,p.w*(1-i*.18),p.h*.16,p.d*(.88-i*.14),i%2?'#6aa34e':'#4d8c3d','leaves');
  }
  else if(item.type==='mushroom'){
    box(0,.14,0,.24,.28,.24,'#f8e8ce');
    box(0,.32,0,.5,.12,.5,c,'wool');
    box(0,.405,0,.4,.07,.4,c,'wool');
    for(const x of [-.12,.12])for(const z of [-.12,.12])box(x,.445,z,.075,.01,.075,'#fff5d5');
  }
  else if(item.type==='cat-seat'){
    box(0,.2,0,.9,.4,.78,c,'wool');
    box(0,.6,.28,.86,.4,.21,c,'wool');
    for(const s of [-1,1]){
      box(.31*s,.87,.28,.16,.14,.18,c,'wool');
      box(.31*s,.85,.18,.08,.09,.025,'#f6b9a6');
      box(.17*s,.67,.16,.06,.08,.038,'#382d2d');
      box(.38*s,.46,-.09,.14,.14,.56,c,'wool');
    }
    box(0,.59,.15,.09,.05,.04,'#f6b9a6');
  }
  else if(item.type==='rocket'){
    for(const s of [-1,1]){
      box(.26*s,.62,0,.07,1.24,.5,'#e9dfc7');
      box(.34*s,.23,0,.12,.46,.46,c);
    }
    box(0,.66,.21,.46,1.1,.04,c);
    for(let j=0;j<3;j++){
      box(0,.11+j*.36,0,.46,.05,.5,'#efddc4');
      for(let k=0;k<4;k++)box(-.16+k*.085,.25+j*.36,-.04,.075,.23,.26,[c,'#e5af47','#427982','#b04f42'][k]);
      box(0,1.3+j*.12,0,.6-j*.17,.12,.52-j*.12,c);
    }
  }
  else if(item.type==='star-lamp'){
    box(0,.04,0,.4,.08,.4,c);
    box(0,.57,0,.055,1.04,.055,c);
    for(const [x,y,w,h] of [[0,1.14,.26,.24],[0,1.3,.1,.1],[0,1.18,.44,.08],[-.12,1.02,.09,.09],[.12,1.02,.09,.09]])
      box(x,y,0,w,h,.14,'#ffda69','plain');
  }
  else if(item.type==='whale'){
    box(-.1,.23,0,1.13,.38,.64,c,'wool');
    box(-.1,.12,-.02,1.08,.18,.6,'#efe6d7','wool');
    box(-.1,.49,.23,1.13,.22,.16,c,'wool');
    box(.52,.42,0,.2,.28,.2,c,'wool');
    for(const s of [-1,1])box(.62,.59,s*.14,.2,.15,.26,c,'wool');
    box(-.5,.32,-.316,.07,.07,.008,'#243649');
    for(let j=0;j<2;j++)box(-.45+j*.13,.71,.22,.06,.19,.06,'#80cbdc','glass');
  }
  else if(item.type==='rug') {
    box(0,.006,0,p.w,.012,p.d,c,'wool');
    box(0,.014,0,p.w-.14,.004,p.d-.14,'#e7d4a5','wool');
    for(const x of [-.72,-.24,.24,.72])box(x,.019,0,.06,.002,p.d-.25,c,'wool');
  }
  else if(item.type==='beanbag') {
    box(0,.18,0,.68,.36,.72,c,'wool');
    box(0,.34,.12,.8,.22,.56,c,'wool');
    box(0,.48,.25,.64,.24,.3,c,'wool');
    box(0,.38,-.19,.52,.06,.24,'#e3cba5','wool');
  }
  else if(item.type==='reading-tent') {
    box(0,.035,0,1.2,.07,1.2,c,'wool');
    for(let i=0;i<6;i++) {
      const y=.17+i*.2,w=1.16-i*.18;
      for(const side of [-1,1])box(side*(w/2-.035),y,0,.07,.22,1.14,c,'wool');
      box(0,y,.55,w,.22,.06,c,'wool');
    }
    box(0,.06,-.08,.65,.05,.8,'#e5d8b8','wool');
  }
  else if(['tv-cart','whiteboard'].includes(item.type)) {
    box(0,.11,0,p.w-.08,.06,p.d-.04,metal,'plain');
    for(const x of [-p.w*.36,p.w*.36])for(const z of [-p.d*.35,p.d*.35])box(x,.04,z,.09,.08,.09,'#3b4140','plain');
    for(const x of [-p.w*.32,p.w*.32])box(x,.66,.04,.055,1.04,.055,metal,'plain');
    box(0,1.32,0,p.w, .96,.1,item.type==='tv-cart'?'#343b3e':metal,'plain');
    box(0,1.32,-.06,p.w-.1,.85,.025,item.type==='tv-cart'?'#91bbcb':'#fbfaf2',item.type==='tv-cart'?'screen':'plain');
    if(item.type==='whiteboard')box(0,.83,-.12,p.w-.1,.035,.15,metal,'plain');
  }
  else if(item.type==='fish-tank') {
    box(0,.32,0,p.w,.64,p.d,c);
    for(const x of [-p.w*.24,p.w*.24])box(x,.32,-p.d/2+.02,p.w*.44,.55,.035,wood);
    box(0,.67,0,p.w,.06,p.d,'#445b57','plain');
    box(0,.87,0,p.w-.04,.34,p.d-.04,'#a4cbd0','glass');
    box(0,1.065,0,p.w,.07,p.d,'#445b57','plain');
    box(0,.73,0,p.w-.08,.04,p.d-.08,'#dfc398','concrete');
    for(const x of [-.22,.15])box(x,.88,-.12,.11,.065,.04,'#dd9a46','wool');
    for(const x of [-.32,.31])box(x,.82,.1,.06,.2,.06,'#5c945c','leaves');
  }
  else if(item.type==='bin-set') {
    for(let i=0;i<3;i++) {
      const x=(i-1)*.4,col=['#6f9f74','#648cb9','#cfac56'][i];
      box(x,.37,0,.34,.74,.36,col,'wool');
      box(x,.77,0,.38,.06,.4,col,'plain');
      box(x,.765,-.01,.22,.065,.17,'#414f49','plain');
      box(x,.46,-.185,.18,.15,.01,'#f1ecdc','plain');
    }
  }
  return out;
}

// 等角縮圖與場景共用造型；按所有積木的實際範圍置中，掛牆物件也不會被截掉。
export function thumbnail(canvas,type) {
  const ctx=canvas.getContext('2d');canvas.width=232;canvas.height=184;
  const project=(x,y,z)=>[(x+z)*.866,(x-z)*.42-y];
  const boxes=parts({type,color:type==='desk-set'?'green':'wood'});
  const corners=boxes.flatMap(b=>[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>project(b.x+x*b.w/2,b.y+y*b.h/2,b.z+z*b.d/2)))));
  const minX=Math.min(...corners.map(p=>p[0])),maxX=Math.max(...corners.map(p=>p[0])),minY=Math.min(...corners.map(p=>p[1])),maxY=Math.max(...corners.map(p=>p[1]));
  const scale=Math.min(208/(maxX-minX),152/(maxY-minY)),to=([x,y])=>[116+(x-(minX+maxX)/2)*scale,94+(y-(minY+maxY)/2)*scale];
  const shade=(hex,k)=>'#'+hex.slice(1).match(/../g).map(n=>Math.min(255,Math.round(parseInt(n,16)*k)).toString(16).padStart(2,'0')).join('');
  ctx.clearRect(0,0,232,184);
  boxes.sort((a,b)=>(a.x-a.z+a.y*.15)-(b.x-b.z+b.y*.15)).forEach(b=>{
    const v=(x,y,z)=>to(project(b.x+x*b.w/2,b.y+y*b.h/2,b.z+z*b.d/2));
    for(const [indices,tone] of [[[[1,1,-1],[1,1,1],[1,-1,1],[1,-1,-1]],.78],[[[-1,1,-1],[1,1,-1],[1,-1,-1],[-1,-1,-1]],.9],[[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]],1.08]]) {
      ctx.beginPath();indices.forEach(([x,y,z],i)=>{const p=v(x,y,z);i?ctx.lineTo(...p):ctx.moveTo(...p);});ctx.closePath();ctx.fillStyle=shade(b.color,tone);ctx.fill();ctx.strokeStyle='#302b2325';ctx.lineWidth=.7;ctx.stroke();
    }
  });
}
