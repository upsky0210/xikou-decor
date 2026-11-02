import * as THREE from 'three';
import {
  OrbitControls
}
from '../vendor/three/addons/controls/OrbitControls.js';
import {
  parts
}
from './catalog.js';
import {
  space
}
from '../data/spaces.js';
import {
  fixedRect,bounds
}
from './rules.js';
export class View3D{
  constructor(host){
    this.host=host;
    this.scene=new THREE.Scene();
    this.scene.background=new THREE.Color('#eaf0e5');
    this.renderer=new THREE.WebGLRenderer({
      antialias:true,preserveDrawingBuffer:true
    }
    );
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    host.append(this.renderer.domElement);
    this.canvas=this.renderer.domElement;
    this.camera=new THREE.PerspectiveCamera(42,1,.1,100);
    this.controls=new OrbitControls(this.camera,this.canvas);
    this.controls.maxPolarAngle=Math.PI*.48;
    this.controls.minDistance=4;
    this.controls.maxDistance=26;
    this.controls.target.set(space.w/2,0,space.d/2);
    this.fit();
    this.controls.addEventListener('change',()=>this.render());
    this.scene.add(new THREE.HemisphereLight('#fff9e9','#8d9f88',2.5));
    const light=new THREE.DirectionalLight('#ffffff',2.4);
    light.position.set(2,9,5);
    this.scene.add(light);
    this.room=new THREE.Group();
    this.scene.add(this.room);
    this.materials=new Map();
    this.cube=new THREE.BoxGeometry(1,1,1);
    this.buildRoom();
    this.furniture=new THREE.Group();
    this.scene.add(this.furniture);
    this.ray=new THREE.Raycaster();
    new ResizeObserver(()=>this.resize()).observe(host);
    this.resize();
  }
  material(color){
    if(!this.materials.has(color)){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=16;
      const ctx=canvas.getContext('2d'),base=new THREE.Color(color);
      for(let z=0;
      z<16;
      z++)for(let x=0;
      x<16;
      x++){
        ctx.fillStyle='#'+base.clone().multiplyScalar(.93+((x*13+z*7)%11)/100).getHexString();
        ctx.fillRect(x,z,1,1);
      }
      const map=new THREE.CanvasTexture(canvas);
      map.colorSpace=THREE.SRGBColorSpace;
      map.magFilter=THREE.NearestFilter;
      map.minFilter=THREE.NearestFilter;
      this.materials.set(color,new THREE.MeshLambertMaterial({
        map
      }
      ));
    }
    return this.materials.get(color);
  }
  box(group,w,h,d,x,y,z,color){
    const mesh=new THREE.Mesh(this.cube,this.material(color));
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  }
  buildRoom(){
    this.box(this.room,space.w,.16,space.d,space.w/2,-.08,space.d/2,'#e6ddc4');
    for(let x=0;
    x<space.w;
    x+=.25)this.box(this.room,.008,.003,space.d,x,.003,space.d/2,'#d3cfb8');
    for(let z=0;
    z<space.d;
    z+=.25)this.box(this.room,space.w,.003,.008,space.w/2,.003,z,'#d3cfb8');
    // 剖面保留低牆，固定窗、黑板與門框維持實際高度，方便從外部看見家具。
    for(const wall of ['N','S','W','E']){
      const len='NS'.includes(wall)?space.w:space.d;
      const doors=space.fixed.filter(f=>f.kind==='door'&&f.wall===wall);
      let start=0;
      for(const [a,b]of [...doors.map(f=>[f.at,f.at+f.width]),[len,len]]){
        if(a>start){
          const f={
            wall,from:start,to:a
          }
          ,r=fixedRect(f,.08);
          this.box(this.room,r.x2-r.x1,.26,r.z2-r.z1,(r.x1+r.x2)/2,.13,(r.z1+r.z2)/2,'#b8c7b4');
        }
        start=b;
      }
    }
    for(const f of space.fixed){
      if(f.kind==='door'){
        for(const x of [f.at,f.at+f.width])this.box(this.room,.07,2.3,.1,x,1.15,0,'#b8a17d');
        this.box(this.room,f.width,.08,.1,f.at+f.width/2,2.3,0,'#b8a17d');
        continue;
      }
      const b=fixedRect(f,.055),h=f.kind==='window'?.055:1.2;
      const color=f.kind==='window'?'#a9cdd0':'#3c6955';
      this.box(this.room,b.x2-b.x1,h,b.z2-b.z1,(b.x1+b.x2)/2,f.kind==='window'?1:1.5,(b.z1+b.z2)/2,color);
      if(f.kind==='window'){
        for(const y of [1,2.2])this.box(this.room,b.x2-b.x1,.04,b.z2-b.z1,(b.x1+b.x2)/2,y,(b.z1+b.z2)/2,'#86a6a0');
        for(const t of [0,.5,1]){
          const x=b.x1+(b.x2-b.x1)*t,z=b.z1+(b.z2-b.z1)*t;
          this.box(this.room,.04,1.2,.04,x,1.6,z,'#9cb8af');
        }
      }
    }
  }
  resize(){
    const w=this.host.clientWidth,h=this.host.clientHeight;
    if(!w||!h)return;
    this.renderer.setSize(w,h);
    this.camera.aspect=w/h;
    this.camera.updateProjectionMatrix();
    this.render();
  }
  fit(){
    this.camera.position.set(space.w/2+9,11,space.d/2+10);
    this.controls.target.set(space.w/2,0,space.d/2);
    this.controls.update();
  }
  orbit(dx,dy){
    const offset=this.camera.position.clone().sub(this.controls.target),s=new THREE.Spherical().setFromVector3(offset);
    s.theta-=dx*.008;
    s.phi=Math.max(.15,Math.min(Math.PI*.48,s.phi-dy*.008));
    this.camera.position.copy(this.controls.target).add(new THREE.Vector3().setFromSpherical(s));
    this.controls.update();
    this.render();
  }
  pan(dx,dy){
    const distance=this.camera.position.distanceTo(this.controls.target),factor=distance/Math.max(this.host.clientHeight,1);
    const right=new THREE.Vector3().setFromMatrixColumn(this.camera.matrix,0),up=new THREE.Vector3().setFromMatrixColumn(this.camera.matrix,1),move=right.multiplyScalar(-dx*factor).add(up.multiplyScalar(dy*factor));
    this.camera.position.add(move);
    this.controls.target.add(move);
    this.controls.update();
    this.render();
  }
  scale(f){
    this.camera.position.sub(this.controls.target).multiplyScalar(1/f).add(this.controls.target);
    this.controls.update();
    this.render();
  }
  set(state){
    this.state=state;
    for(const child of this.furniture.children)if(child.isBox3Helper){
      child.geometry.dispose();
      child.material.dispose();
    }
    this.furniture.clear();
    state.items.forEach((item,index)=>this.addItem(item,index));
    if(state.ghost)this.addItem(state.ghost,-2);
    this.render();
  }
  addItem(item,index){
    const group=new THREE.Group();
    for(const b of parts(item))this.box(group,b.w,b.h,b.d,b.x,b.y,b.z,index===-2&&this.state.reason?'#d85c51':b.color);
    group.rotation.y=-item.rot*Math.PI/180;
    group.position.set(item.x,0,item.z);
    group.userData.index=index;
    this.furniture.add(group);
    if(index===this.state.selected||index===-2||this.state.path?.unreachable.includes(index)){
      const b=bounds(item);
      const helper=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(b.x1,.02,b.z1),new THREE.Vector3(b.x2,.04,b.z2)),index===-2&&this.state.reason||this.state.path?.unreachable.includes(index)?'#d34e46':'#287858');
      this.furniture.add(helper);
    }
  }
  cast(e){
    const r=this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera);
  }
  point(e){
    this.cast(e);
    const v=new THREE.Vector3();
    return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),v)?{
      x:v.x,z:v.z
    }
    :null;
  }
  hit(e){
    this.cast(e);
    const hits=this.ray.intersectObjects(this.furniture.children,true);
    for(const h of hits){
      let o=h.object;
      while(o.parent&&o.parent!==this.furniture)o=o.parent;
      if(o.userData.index>=0)return o.userData.index;
    }
    return-1;
  }
  render(){
    this.renderer.render(this.scene,this.camera);
  }
  png(){
    this.resize();
    this.render();
    return new Promise(resolve=>this.canvas.toBlob(resolve,'image/png'));
  }
}
