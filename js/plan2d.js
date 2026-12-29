import {
  space
}
from '../data/spaces.js';
import {
  byId,parts
}
from './catalog.js';
import {
  bounds,fixedRect
}
from './rules.js';
export class Plan2D{
  constructor(canvas){
    this.canvas=canvas;
    this.zoom=1;
    this.pan={
      x:0,y:0
    }
    ;
    this.floorPattern=null;
    this.state={
      items:[]
    }
    ;
    new ResizeObserver(()=>this.render()).observe(canvas.parentElement);
  }
  metrics(canvas=this.canvas,exporting=false){
    const rect=canvas.getBoundingClientRect(),w=exporting?canvas.width:rect.width,h=exporting?canvas.height:rect.height,s=Math.min((w-(exporting?110:60))/space.w,(h-(exporting?140:60))/space.d)*(exporting?1:this.zoom);
    return{
      w,h,s,ox:(w-space.w*s)/2+(exporting?0:this.pan.x),oy:(h-space.d*s)/2+(exporting?0:this.pan.y)
    }
    ;
  }
  point(e){
    const r=this.canvas.getBoundingClientRect(),m=this.metrics();
    return{
      x:(e.clientX-r.left-m.ox)/m.s,z:(e.clientY-r.top-m.oy)/m.s
    }
    ;
  }
  hit(e){
    const p=this.point(e),items=this.state.items;
    let best=-1, score=Infinity;
    const scale=this.metrics().s;
    for(let i=items.length-1;i>=0;i--){
      const item=items[i], b=bounds(item);
      const gap=Math.hypot(Math.max(0,b.x1-p.x,p.x-b.x2),Math.max(0,b.z1-p.z,p.z-b.z2));
      const wall=byId[item.type].wall;
      const reach=wall?.4:e.pointerType==='touch'?Math.max(0,22/scale-Math.min(b.x2-b.x1,b.z2-b.z1)/2):0;
      const rank=gap+(item.type==='rug'?10:0);
      if(gap<=reach&&rank<score){best=i;score=rank;}
    }
    return best;
  }
  set(state){
    this.state=state;
    this.render();
  }
  scale(f,e){
    const before=e&&this.point(e);
    this.zoom=Math.max(.6,Math.min(3,this.zoom*f));
    if(e){
      const after=this.point(e),s=this.metrics().s;
      this.pan.x+=(after.x-before.x)*s;this.pan.y+=(after.z-before.z)*s;
    }
    this.render();
  }
  fit(){
    this.zoom=1;
    this.pan={
      x:0,y:0
    }
    ;
    this.render();
  }
  render(canvas=this.canvas,exporting=false){
    const m=this.metrics(canvas,exporting);
    if(!m.w||!m.h)return;
    const ratio=exporting?1:Math.min(devicePixelRatio||1,2);
    if(!exporting){
      canvas.width=Math.round(m.w*ratio);
      canvas.height=Math.round(m.h*ratio);
    }
    const c=canvas.getContext('2d');
    c.setTransform(ratio,0,0,ratio,0,0);
    c.fillStyle='#f3eee3';
    c.fillRect(0,0,m.w,m.h);
    c.save();
    c.translate(m.ox,m.oy);
    c.scale(m.s,m.s);
    c.shadowColor='#30291e35';
    c.shadowBlur=20/m.s;
    c.shadowOffsetY=8/m.s;
    if(!this.floorPattern){
      const texture=document.createElement('canvas');texture.width=texture.height=64;
      const t=texture.getContext('2d');t.fillStyle='#e1dfd7';t.fillRect(0,0,64,64);
      for(let i=0;i<150;i++){t.fillStyle=['#b9b8b0','#efeee6','#cac7bc','#9e9c93'][i%4];t.fillRect((i*31)%64,(i*47+Math.floor(i/64)*11)%64,1,1);}
      this.floorPattern=c.createPattern(texture,'repeat');this.floorPattern.setTransform(new DOMMatrix().scale(1/64));
    }
    c.fillStyle=this.floorPattern;
    c.fillRect(0,0,space.w,space.d);
    c.shadowColor='transparent';
    for(let x=0;
    x<=space.w;
    x+=.25){
      c.strokeStyle=Math.round(x*4)%4===0?'#c4c2b6':'#d6d3c8';
      c.lineWidth=1/m.s;
      c.beginPath();
      c.moveTo(x,0);
      c.lineTo(x,space.d);
      c.stroke();
    }
    for(let z=0;
    z<=space.d;
    z+=.25){
      c.strokeStyle=Math.round(z*4)%4===0?'#c4c2b6':'#d6d3c8';
      c.beginPath();
      c.moveTo(0,z);
      c.lineTo(space.w,z);
      c.stroke();
    }
    const path=exporting?null:this.state.path;
    if(path){
      c.fillStyle='#8cbb8b40';
      for(let z=0;
      z<path.nz;
      z++)for(let x=0;
      x<path.nx;
      x++)if(path.seen[z*path.nx+x])c.fillRect(x*path.step,z*path.step,path.step,path.step);
    }
    c.strokeStyle='#625b49';
    c.lineWidth=.12;
    c.strokeRect(0,0,space.w,space.d);
    for(const f of space.fixed){
      const b=fixedRect(f,.06);
      if(f.kind==='door'){
        if(!this.floorPattern){
      const texture=document.createElement('canvas');texture.width=texture.height=64;
      const t=texture.getContext('2d');t.fillStyle='#e1dfd7';t.fillRect(0,0,64,64);
      for(let i=0;i<150;i++){t.fillStyle=['#b9b8b0','#efeee6','#cac7bc','#9e9c93'][i%4];t.fillRect((i*31)%64,(i*47+Math.floor(i/64)*11)%64,1,1);}
      this.floorPattern=c.createPattern(texture,'repeat');this.floorPattern.setTransform(new DOMMatrix().scale(1/64));
    }
    c.fillStyle=this.floorPattern;
        c.fillRect(f.at,-.09,f.width,.18);
        c.fillStyle='#d4bc6e22';
        c.fillRect(f.at,0,f.width,.9);
        c.strokeStyle='#b5a36d';
        c.lineWidth=.018;
        c.setLineDash([.06,.04]);
        c.beginPath();
        c.arc(f.at,0,f.width,0,Math.PI/2);
        c.stroke();
        c.setLineDash([]);
        c.beginPath();
        c.moveTo(f.at,0);
        c.lineTo(f.at,f.width);
        c.stroke();
      }
      else{
        c.fillStyle=f.kind==='window'?'#9fc9cd':'#426c59';
        c.fillRect(b.x1-.025,b.z1-.025,b.x2-b.x1+.05,b.z2-b.z1+.05);
      }
    }
    c.fillStyle='#303737';c.fillRect(.065,space.d/2-.98,.12,1.96);
    c.fillStyle='#8babbe';c.fillRect(.095,space.d/2-.92,.095,1.84);
    const draw=(item,index,ghost=false)=>{
      const p=byId[item.type];
      c.save();
      c.translate(item.x,item.z);
      c.rotate(item.rot*Math.PI/180);
      if(ghost)c.globalAlpha=.65;
      for(const b of parts(item).sort((a,b)=>a.y-b.y)){
        c.fillStyle=b.color;
        c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
        c.strokeStyle='#36514235';
        c.lineWidth=.012;
        c.strokeRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
      }
      if(p.wall&&!exporting){
        c.fillStyle='#674830';c.fillRect(-.17,-.36,.34,.32);
        c.fillStyle='#fff7dc';c.fillRect(-.14,-.33,.28,.26);
        c.fillStyle='#50927d';c.fillRect(-.11,-.20,.22,.09);
        c.fillStyle='#eba643';c.fillRect(.03,-.30,.07,.07);
      }
      c.fillStyle='#405d4d';
      if(!p.wall&&p.id!=='rug'){
        c.beginPath();
        c.moveTo(0,-p.d/2+.04);
        c.lineTo(-.05,-p.d/2+.13);
        c.lineTo(.05,-p.d/2+.13);
        c.fill();
      }
      c.restore();
      const b=bounds(item);
      // 位置不符合現在規則的舊家具（讀進舊作品時才會有）也標紅。
      const bad=!exporting&&!ghost&&this.state.invalid?.includes(index);
      if((!exporting&&index===this.state.selected)||ghost||bad||path?.unreachable.includes(index)){
        c.strokeStyle=(ghost&&this.state.reason)||bad||path?.unreachable.includes(index)?'#ce5750':'#3f6fd8';
        c.lineWidth=.035;
        c.setLineDash(ghost?[.09,.05]:[]);
        c.strokeRect(b.x1-.035,b.z1-.035,b.x2-b.x1+.07,b.z2-b.z1+.07);
        c.setLineDash([]);
        if(ghost&&this.state.reason){
          c.fillStyle='#e54c433d';
          c.fillRect(b.x1,b.z1,b.x2-b.x1,b.z2-b.z1);
        }
      }
    }
    ;
    this.state.items.forEach((i,n)=>{
      if(i.type==='rug')draw(i,n);
    }
    );
    this.state.items.forEach((i,n)=>{
      if(i.type!=='rug')draw(i,n);
    }
    );
    if(this.state.ghost)draw(this.state.ghost,-2,true);
    c.fillStyle='#61765f';
    c.font=`${11/m.s}px "Microsoft JhengHei"`;
    c.textAlign='center';
    c.fillText(`${space.w.toFixed(2)} m`,space.w/2,-.23);
    c.save();
    c.translate(-.25,space.d/2);
    c.rotate(-Math.PI/2);
    c.fillText(`${space.d.toFixed(2)} m`,0,0);
    c.restore();
    c.restore();
    c.fillStyle='#4d6854';
    c.font='12px "Microsoft JhengHei"';
    if(exporting){
      c.font='bold 24px "Microsoft JhengHei"';
      c.fillText(this.state.title,36,36);
      c.font='12px "Microsoft JhengHei"';
      c.fillText('六年四班 · 北 ↑ · 門向內開為示意，方向待確認',36,58);
    }
    const sx=m.ox,sy=m.oy+space.d*m.s+(exporting?28:17);
    c.strokeStyle='#4d6854';
    c.lineWidth=2;
    c.beginPath();
    c.moveTo(sx,sy-4);
    c.lineTo(sx,sy+4);
    c.moveTo(sx,sy);
    c.lineTo(sx+m.s,sy);
    c.moveTo(sx+m.s,sy-4);
    c.lineTo(sx+m.s,sy+4);
    c.stroke();
    c.fillText('1 公尺',sx+m.s+8,sy+4);
  }
  png(){
    const canvas=document.createElement('canvas');
    canvas.width=1600;
    canvas.height=1500;
    this.render(canvas,true);
    return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  }
}
