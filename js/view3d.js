import * as THREE from 'three';
import {OrbitControls} from '../vendor/three/addons/controls/OrbitControls.js';
import {parts} from './catalog.js';
import {space} from '../data/spaces.js';
import {bounds} from './rules.js';
import {mat,blockBox} from './materials3d.js';

export class View3D {
  constructor(host) {
    this.host=host;
    this.scene=new THREE.Scene();
    this.scene.background=new THREE.Color('#f3eee3');
    this.renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled=matchMedia('(pointer:fine)').matches;
    this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    host.append(this.renderer.domElement);
    this.canvas=this.renderer.domElement;
    this.camera=new THREE.PerspectiveCamera(42,1,.1,100);
    this.controls=new OrbitControls(this.camera,this.canvas);
    this.controls.maxPolarAngle=Math.PI*.47;
    this.controls.minDistance=5;
    this.controls.maxDistance=26;
    this.scene.add(new THREE.HemisphereLight('#ffffff','#c9bfae',1.35),new THREE.AmbientLight('#ffffff',.45));
    const sun=new THREE.DirectionalLight('#fff6e0',1.6);
    this.sun=sun;
    this.skyLight=this.scene.children[0];
    this.lamps=new THREE.Group();this.scene.add(this.lamps);
    sun.position.set(-4,8,3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0003;sun.shadow.normalBias=.02;
    Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:30});this.scene.add(sun);
    this.geometries=new Map();this.materials=new Map();this.walls={};
    this.room=new THREE.Group();this.scene.add(this.room);this.buildRoom();
    this.furniture=new THREE.Group();this.scene.add(this.furniture);
    this.ray=new THREE.Raycaster();
    this.controls.addEventListener('change',()=>this.render());
    this.resize();this.fit();
    new ResizeObserver(()=>this.resize()).observe(host);
  }
  material(color,kind='wool') {
    const key=kind+'|'+color;
    if(!this.materials.has(key)) {
      if(kind==='plain')this.materials.set(key,new THREE.MeshLambertMaterial({color}));
      else if(kind==='screen') {
        const cv=document.createElement('canvas');cv.width=256;cv.height=144;
        const c=cv.getContext('2d');c.fillStyle='#233f4a';c.fillRect(0,0,256,144);
        c.fillStyle='#84abc0';c.fillRect(8,8,240,128);c.fillStyle='#d7e4d1';c.fillRect(8,97,240,39);
        c.fillStyle='#718d64';for(let i=0;i<7;i++)c.fillRect(8+i*35,90-i%3*9,38,46+i%3*9);
        c.fillStyle='#f1d885';c.fillRect(185,25,24,24);
        const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;
        this.materials.set(key,new THREE.MeshBasicMaterial({map}));
      } else this.materials.set(key,mat(kind,color));
    }
    return this.materials.get(key);
  }
  box(group,w,h,d,x,y,z,color,kind='wool') {
    const key=[w,h,d,kind==='screen'?'screen':'repeat'].join('|');
    if(!this.geometries.has(key))this.geometries.set(key,kind==='screen'?new THREE.BoxGeometry(w,h,d):blockBox(w,h,d));
    const mesh=new THREE.Mesh(this.geometries.get(key),this.material(color,kind));
    mesh.position.set(x,y,z);mesh.castShadow=kind!=='glass'&&y>=0;mesh.receiveShadow=true;group.add(mesh);return mesh;
  }
  // 依現有門窗資料分割實牆；鏡頭前方的高牆自動隱藏，方便看進教室與拖曳。
  along(group,wall,a,b,y,h,color,kind='wool',depth=.12,inset=0) {
    if(b-a<.001||h<.001)return;
    const ns='NS'.includes(wall),x=wall==='W'?inset:wall==='E'?space.w-inset:(a+b)/2,z=wall==='N'?inset:wall==='S'?space.d-inset:(a+b)/2;
    return this.box(group,ns?b-a:depth,h,ns?depth:b-a,x,y+h/2,z,color,kind);
  }
  buildRoom() {
    this.box(this.room,space.w+.14,.24,space.d+.14,space.w/2,-.155,space.d/2,'#b4a891','concrete');
    this.box(this.room,space.w,.035,space.d,space.w/2,-.0175,space.d/2,'#ffffff','terrazzo');
    // 格線是編輯輔助，不更動磨石子地板的比例。
    const lineMaterial=new THREE.LineBasicMaterial({color:'#777467',transparent:true,opacity:.16});
    const points=[];
    for(let x=0;x<space.w;x+=.25)points.push(x,.003,0,x,.003,space.d);
    for(let z=0;z<space.d;z+=.25)points.push(0,.003,z,space.w,.003,z);
    const gridGeometry=new THREE.BufferGeometry();gridGeometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    this.room.add(new THREE.LineSegments(gridGeometry,lineMaterial));
    for(const wall of ['N','S','W','E']) {
      const group=new THREE.Group();this.room.add(group);this.walls[wall]=group;
      const len='NS'.includes(wall)?space.w:space.d,features=space.fixed.filter(f=>f.wall===wall),openings=features.filter(f=>f.kind==='window'||f.kind==='door');
      const cuts=[...new Set([0,len,...openings.flatMap(f=>[f.from??f.at,f.to??f.at+f.width])])].sort((a,b)=>a-b);
      for(let i=0;i<cuts.length-1;i++) {
        const a=cuts[i],b=cuts[i+1],mid=(a+b)/2,opening=openings.find(f=>mid>(f.from??f.at)-.001&&mid<(f.to??f.at+f.width)+.001);
        if(opening?.kind==='door') {
          this.along(group,wall,a,b,2.3,space.h-2.3,'#ece9dd');
        } else if(opening?.kind==='window') {
          this.along(group,wall,a,b,0,1,'#e4e3db');
          this.along(group,wall,a,b,2.2,space.h-2.2,'#efeee7');
          this.along(group,wall,a,b,1,1.2,'#ffffff','glass',.035);
        } else this.along(group,wall,a,b,0,space.h,'#eeece4');
        if(opening?.kind!=='door') {
          this.along(group,wall,a,b,0,.09,'#9c8a70','planks',.15);
          this.along(this.room,wall,a,b,0,.1,'#c7c3b6','concrete',.1);
        }
      }
      for(const f of features) {
        if(f.kind==='window') {
          this.along(group,wall,f.from-.025,f.to+.025,.96,.045,'#d8d7cc','plain',.19);
          for(const y of [1,1.58,2.2])this.along(group,wall,f.from,f.to,y,.035,'#e5e7dc','plain',.085);
          for(const t of [0,.5,1]) {
            const p=f.from+(f.to-f.from)*t;this.along(group,wall,p-.018,p+.018,1,1.24,'#e5e7dc','plain',.085);
          }
        } else if(f.kind==='door') {
          this.box(group,.05,2.26,f.leaf,f.at,1.13,f.leaf/2,'#b58a5e','planks');
          this.box(group,.11,.05,.05,f.at,1,f.leaf-.09,'#e0c378','plain');
          for(const p of [f.at,f.at+f.width])this.along(group,wall,p-.045,p+.045,0,2.34,'#b18b5b','planks',.17);
          this.along(group,wall,f.at-.045,f.at+f.width+.045,2.3,.08,'#b18b5b','planks',.17);
        } else if(f.kind==='board') {
          this.along(group,wall,f.from-.08,f.to+.08,.82,1.36,'#7a5232','planks',.14,.09);
          this.along(group,wall,f.from,f.to,.9,1.2,'#315f48','wool',.035,.18);
          this.along(group,wall,f.from,f.to,.86,.04,'#ad9371','planks',.24,.17);
          const center=(f.from+f.to)/2;
          this.along(group,wall,center-.98,center+.98,.97,1.13,'#303737','plain',.08,.24);
          this.along(group,wall,center-.95,center+.95,1,1.07,'#8babbe','screen',.015,.29);
        }
      }
    }
  }
  resize() {
    const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;
    this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(!this.firstVisible){this.firstVisible=true;this.fit();}this.render();
  }
  fit() {
    const distance=15.8*Math.max(1,1.15/this.camera.aspect),direction=new THREE.Vector3(.82,1,.92).normalize();
    this.controls.target.set(space.w/2,.55,space.d/2);
    this.camera.position.copy(this.controls.target).add(direction.multiplyScalar(distance));this.controls.update();this.render();
  }
  orbit(dx,dy) {
    const offset=this.camera.position.clone().sub(this.controls.target),s=new THREE.Spherical().setFromVector3(offset);
    s.theta-=dx*.008;s.phi=Math.max(.15,Math.min(Math.PI*.47,s.phi-dy*.008));
    this.camera.position.copy(this.controls.target).add(new THREE.Vector3().setFromSpherical(s));this.controls.update();this.render();
  }
  pan(dx,dy) {
    const factor=this.camera.position.distanceTo(this.controls.target)/Math.max(this.host.clientHeight,1);
    const right=new THREE.Vector3().setFromMatrixColumn(this.camera.matrix,0),up=new THREE.Vector3().setFromMatrixColumn(this.camera.matrix,1),move=right.multiplyScalar(-dx*factor).add(up.multiplyScalar(dy*factor));
    this.camera.position.add(move);this.controls.target.add(move);this.controls.update();this.render();
  }
  scale(f) { this.camera.position.sub(this.controls.target).multiplyScalar(1/f).add(this.controls.target);this.controls.update();this.render(); }
  set(state) {
    this.state=state;
    for(const child of this.furniture.children)if(child.type==='Box3Helper'){child.geometry.dispose();child.material.dispose();}
    this.lamps.clear();this.furniture.clear();state.items.forEach((item,index)=>this.addItem(item,index));if(state.ghost)this.addItem(state.ghost,-2);this.render();
  }
  addItem(item,index) {
    const group=new THREE.Group(),invalid=index===-2&&this.state.reason;
    for(const b of parts(item))this.box(group,b.w,b.h,b.d,b.x,b.y,b.z,invalid?'#d85c51':b.color,invalid?'wool':b.material);
    group.rotation.y=-item.rot*Math.PI/180;group.position.set(item.x,0,item.z);group.userData.index=index;this.furniture.add(group);
    if(item.type==='star-lamp'&&index>=0&&this.lamps.children.length<3){
      const lamp=new THREE.PointLight('#ffbc4a',3.5,3.6);
      lamp.position.set(item.x,1.17,item.z-.22);
      this.lamps.add(lamp);
    }
    const bad=this.state.invalid?.includes(index);
    if(index===this.state.selected||index===-2||bad||this.state.path?.unreachable.includes(index)) {
      const b=bounds(item),red=invalid||bad||this.state.path?.unreachable.includes(index);
      const helper=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(b.x1,.025,b.z1),new THREE.Vector3(b.x2,.06,b.z2)),red?'#c0392b':'#3f6fd8');
      this.furniture.add(helper);
    }
  }
  cast(e) { const r=this.canvas.getBoundingClientRect();this.ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera); }
  point(e) { this.cast(e);const v=new THREE.Vector3();return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),v)?{x:v.x,z:v.z}:null; }
  hit(e) {
    this.cast(e);const hits=this.ray.intersectObjects(this.furniture.children,true);
    for(const h of hits){let o=h.object;while(o.parent&&o.parent!==this.furniture)o=o.parent;if(o.userData.index>=0)return o.userData.index;}return -1;
  }
  weather(index){
    const [sky,sun,power,ambient,x]=[
      ['#f3eee3','#fff6e0',1.6,1.35,-4],['#b9dff4','#fff0c5',2,1.55,7],
      ['#f0ad87','#ff994a',2.4,.8,12],['#222e54','#809dee',.52,.23,4],
      ['#8398aa','#b9d6e8',.63,1,-4]
    ][index];
    this.scene.background.set(sky);
    this.sun.color.set(sun);this.sun.intensity=power;this.sun.position.x=x;
    this.skyLight.intensity=ambient;
    if(!this.rain){
      const points=[];
      for(let i=0;i<560;i++){
        const x=Math.random()*14-2,y=Math.random()*6,z=i%2?-Math.random()*2-.18:space.d+Math.random()*2+.18;
        points.push(x,y,z,x-.04,y-.18,z);
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      this.rain=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:'#d9f3ff',opacity:.7,transparent:true}));
      this.scene.add(this.rain);
    }
    this.rain.visible=index===4;
    this.render();
  }
  render() {
    if(this.host.hidden)return;
    if(this.rain?.visible){
      this.rain.position.y=-(performance.now()%800)/400;
      if(!this.rainFrame)this.rainFrame=requestAnimationFrame(()=>{this.rainFrame=null;this.render();});
    }
    if(this.walls.N){this.walls.N.visible=this.camera.position.z>space.d/2;this.walls.S.visible=!this.walls.N.visible;this.walls.W.visible=this.camera.position.x>space.w/2;this.walls.E.visible=!this.walls.W.visible;}
    if(this.inside)for(const wall of Object.values(this.walls))wall.visible=true;
    this.renderer.render(this.scene,this.camera);
  }
  png() { this.resize();this.render();return new Promise(resolve=>this.canvas.toBlob(resolve,'image/png')); }
}
