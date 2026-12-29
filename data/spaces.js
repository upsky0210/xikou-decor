// 依校園 campus-data.js 的 604 與 app.js 的門窗分段公式產生；單位為公尺。
export const clearance=1.5;
const w = 160 / 18, d = 140 / 18;
const fixed = [0.18, 0.82].map(t => ({
  kind:'door',wall:'N',at:w*t-0.8,width:1.6,leaf:.75,opening:'inward',provisional:true
}
));
for (const wall of ['N','S','W']) {
  const len = wall === 'W' ? d : w;
  const doors = fixed.filter(f=>f.wall===wall && f.kind==='door');
  const segments=[];
  let start=0;
  for(const door of doors){
    segments.push([start,door.at]);
    start=door.at+door.width;
  }
  segments.push([start,len]);
  for(const [a,b] of segments){
    if(b-a<1.4)continue;
    const n=Math.max(1,Math.round((b-a)/2.5));
    for(let i=0;
    i<n;
    i++)fixed.push({
      kind:'window',wall,from:a+(b-a)*i/n+0.15,to:a+(b-a)*(i+1)/n-0.15,bottom:1,top:2.2
    }
    );
  }
}
fixed.push({
  kind:'board',wall:'W',from:d/2-2.6,to:d/2+2.6,bottom:0.9,top:2.1
}
);
export const space={
  id:'class-604',name:'班級教室（六年四班）',w,d,h:3,fixed,keepClear:fixed.filter(f=>f.kind==='door').map(f=>({
    x1:f.at,x2:f.at+f.width,z1:0,z2:clearance
  }
  ))
}
;
