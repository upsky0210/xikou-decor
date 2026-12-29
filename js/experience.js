import * as THREE from 'three';
import {space} from '../data/spaces.js';
import {byId} from './catalog.js';
import {bounds} from './rules.js';

// 人物只存在於體驗模式，離開時還原編輯鏡頭與家具。
export function experience(view,kind,selected,path,button,status,leave){
  const {camera,canvas,controls,scene,state}=view,items=state.items;
  const old=camera.clone(),target=controls.target.clone(),actors=new THREE.Group();
  const events=new AbortController(),options={signal:events.signal};
  scene.add(actors);
  let frame,closed=false;
  function exit(){
    if(closed)return;
    closed=true;cancelAnimationFrame(frame);events.abort();
    scene.remove(actors);view.inside=false;
    camera.copy(old);controls.target.copy(target);controls.enabled=true;controls.update();
    leave();
  }
  button('← 回去布置',exit);
  window.addEventListener('keydown',e=>{if(e.key==='Escape')exit();},options);
  view.resize();
  if(kind==='bell'){
    view.fit();
    const seats=items.map((i,n)=>i.type==='desk-set'?n:-1).filter(n=>n>=0);
    if(!seats.length){status('先放幾套課桌椅，小朋友就能來上課囉！');return;}
    const children=[];
    for(const n of seats){
      const route=path.routes.get(n);
      if(!route)continue;
      const person=new THREE.Group(),i=children.length;
      actors.add(person);
      const skin=['#f4c79f','#c78b64','#e5ad81'][i%3],shirt=['#4c98c6','#f2ad49','#64b192','#cb7080'][i%4];
      const box=(...a)=>view.box(person,...a,'plain');
      box(.31,.34,.19,0,.655,0,shirt);
      box(.32,.31,.31,0,.99,0,skin);
      box(.35,.13,.34,0,1.13,0,'#49332b');
      box(.35,.22,.1,0,1,.13,'#49332b');
      const legs=[];
      for(const s of [-1,1]){
        box(.04,.045,.02,.073*s,.99,-.155,'#302925');
        box(.085,.29,.125,.198*s,.66,0,skin);
        legs.push(box(.118,.48,.13,.078*s,.24,0,'#374d66'));
      }
      person.visible=false;
      children.push({person,route,legs,item:items[n]});
    }
    let start,last=-1;
    function tick(now){
      start??=now;
      let seated=0;
      children.forEach(({route,item,person,legs},i)=>{
        const t=((now-start)/1000-i*.34)*17;
        if(t<0)return;
        person.visible=true;
        if(t>=route.length-1){
          const a=item.rot*Math.PI/180;
          person.position.set(item.x-.25*Math.sin(a),-.04,item.z+.25*Math.cos(a));
          person.rotation.y=-a;
          for(const leg of legs){leg.rotation.x=Math.PI/2;leg.position.set(leg.position.x,.545,-.14);leg.scale.y=.72;}
          seated++;return;
        }
        const k=Math.floor(t),a=route[k],b=route[k+1],u=t-k;
        person.position.set(a.x+(b.x-a.x)*u,.02*Math.abs(Math.sin(t)),a.z+(b.z-a.z)*u);
        person.rotation.y=Math.atan2(a.x-b.x,a.z-b.z);
        legs.forEach((leg,j)=>leg.rotation.x=(j?1:-1)*.43*Math.sin(t));
      });
      if(last!==seated){
        last=seated;
        const blocked=seats.length-children.length;
        status('已入座 '+seated+' / '+seats.length+(blocked?'　有 '+blocked+' 個座位走不到，請檢查紅框。':seated===seats.length?'　全班到齊！':'　小朋友正在進教室。'));
      }
      view.render();
      if(seated<children.length)frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    button('再播一次',()=>{start=undefined;cancelAnimationFrame(frame);for(const c of children){c.person.visible=false;for(const l of c.legs){l.position.y=.24;l.position.z=0;l.scale.y=1;}}frame=requestAnimationFrame(tick);});
    return;
  }
  controls.enabled=false;view.inside=true;
  camera.fov=72;camera.updateProjectionMatrix();
  const door=space.fixed.find(f=>f.kind==='door');
  const standing=new THREE.Vector3(door.at+door.leaf/2,1.28,.45);
  camera.position.copy(standing);
  let yaw=-2.5,pitch=-.13,sitting=false,pointer;
  const obstacles=items.filter(i=>!byId[i.type].wall&&i.type!=='rug').map(i=>bounds(i,.25));
  function look(){camera.rotation.set(pitch,yaw,0,'YXZ');view.render();}
  function move(dir){
    if(sitting){camera.position.copy(standing);sitting=false;status('站起來了。');look();return;}
    for(let j=0;j<6;j++){
      const x=camera.position.x-.05*dir*Math.sin(yaw),z=camera.position.z-.05*dir*Math.cos(yaw);
      if(x<.35||z<.3||x>space.w-.3||z>space.d-.3||obstacles.some(b=>x>b.x1&&x<b.x2&&z>b.z1&&z<b.z2))break;
      camera.position.set(x,1.28,z);
    }
    look();
  }
  const fish=[];
  function interact(index){
    const item=items[index],group=view.furniture.children.find(g=>g.userData.index===index);
    if(!item||!group)return;
    if(['desk-set','stool','beanbag','mushroom','cat-seat','whale'].includes(item.type)){
      if(!path.routes.has(index))return status('走不到這個座位，請先把路讓出來。');
      if(!sitting)standing.copy(camera.position);
      sitting=true;yaw=-item.rot*Math.PI/180;pitch=-.07;
      const d=item.type==='desk-set'?.25:0;
      camera.position.set(item.x+d*Math.sin(yaw),item.type==='beanbag'?.82:1.04,item.z+d*Math.cos(yaw));
      status('坐下來了！按前進就能站起來。');look();
    }else if(item.type==='tv-cart'){
      const screen=group.children.at(-1);
      screen.material=screen.material===view.material('#202830','plain')?view.material('#91bbcb','screen'):view.material('#202830','plain');
      view.render();status('切換了電視電源。');
    }else if(item.type.startsWith('plant-')){
      if(!group.userData.watered){
        group.userData.watered=true;
        view.box(group,.115,.095,.115,0,byId[item.type].h,0,'#f4b846');
      }
      view.render();status('澆水後，開出一朵小花！');
    }else if(item.type==='fish-tank'){
      for(const m of group.children.filter(m=>m.position.y===.88))if(!fish.includes(m))fish.push(m);
      status('小魚來吃飯了！');
    }
  }
  let repeat;
  for(const [label,fn] of [['左轉',()=>{yaw+=.23;look();}],['前進',()=>move(1)],['後退',()=>move(-1)],['右轉',()=>{yaw-=.23;look();}]]){
    const b=button(label,()=>{});
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);fn();clearInterval(repeat);repeat=setInterval(fn,130);};
    b.onlostpointercapture=()=>clearInterval(repeat);
    b.onclick=e=>{if(!e.detail)fn();};
  }
  events.signal.onabort=()=>clearInterval(repeat);
  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    if(['w','arrowup','s','arrowdown'].includes(k))move(['w','arrowup'].includes(k)?1:-1);
    if(['arrowleft','arrowright','a','d'].includes(k)){yaw+=['a','arrowleft'].includes(k)?.12:-.12;look();}
  },options);
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointer={x:e.clientX,y:e.clientY,yaw,pitch};},options);
  canvas.addEventListener('pointermove',e=>{
    if(!pointer)return;
    yaw=pointer.yaw-(e.clientX-pointer.x)*.006;
    pitch=THREE.MathUtils.clamp(pointer.pitch-(e.clientY-pointer.y)*.006,-1.35,1.15);look();
  },options);
  canvas.addEventListener('pointerup',e=>{
    if(pointer&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<7)interact(view.hit(e));
    pointer=null;
  },options);
  canvas.addEventListener('pointercancel',()=>pointer=null,options);
  function animate(time){
    fish.forEach((m,i)=>{m.position.x=.26*Math.sin(time*.002+i*3);});
    if(fish.length)view.render();
    frame=requestAnimationFrame(animate);
  }
  frame=requestAnimationFrame(animate);
  status('拖曳轉頭，按住前進。點座椅、盆栽、魚缸或電視推車試試看。');
  look();interact(selected);
}
