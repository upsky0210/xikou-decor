import assert from 'node:assert/strict';
import {
  space,clearance
}
from '../data/spaces.js';
import {
  catalog,parts
}
from '../js/catalog.js';
import {
  join,nearby,validate,snap,passage,parseLayout,layout,bounds
}
from '../js/rules.js';
import {
  example
}
from '../js/examples.js';
const item=(type,x,z,rot=0)=>({
  type,x,z,rot,color:'wood'
}
);
let count=0;
function test(name,fn){
  fn();
  console.log('通過：'+name);
  count++;
}
test('25 種家具與四種配色',()=>{
  assert.equal(catalog.length,25);
  assert(catalog.every(p=>p.colors.length===4));
}
);
test('家具碰撞、相鄰、牆外與旋轉尺寸',()=>{
  assert.match(validate(item('long-table',3,3),[item('desk-set',3,3)]),/重疊/);
  assert.equal(validate(item('desk-set',4,3),[item('desk-set',3,3)]),'');
  assert.match(validate(item('desk-set',0,3),[]),/牆壁/);
  const b=bounds(item('long-table',3,3,90));
  assert(Math.abs(b.x2-b.x1-.9)<1e-8);
}
);
test('門口淨空與黑板高家具',()=>{
  const door=space.fixed.find(f=>f.kind==='door');
  assert.match(validate(item('stool',door.at+.5,clearance-.05),[]),/門口/);
  assert.match(validate(item('tall-shelf',.8,4),[]),/黑板/);
  assert.equal(validate(item('low-shelf',.7,4),[]),'');
}
);
test('地毯可重疊家具',()=>assert.equal(validate(item('rug',3,3),[item('desk-set',3,3)]),''));
test('貼齊格線、牆面與掛牆規則',()=>{
  assert.equal(snap(item('stool',3.12,3.16)).x,3);
  assert.equal(snap(item('stool',.18,3)).x,.175);
  assert.match(validate(item('poster',3,3),[]),/牆上/);
  const p=snap(item('poster',space.w-.1,3));
  assert.equal(p.rot,270);
  assert.equal(validate(p,[]),'');
}
);
test('不能擋窗',()=>assert.match(validate(snap(item('plant-l',4,space.d-.3)),[]),/窗戶/));
test('兩個範例符合規則，JSON 往返不失真',()=>{
  for(const group of [false,true]){
    const data=example(group);
    for(let i=0;
    i<data.items.length;
    i++)assert.equal(validate(data.items[i],data.items,i),'');
    assert.deepEqual(parseLayout(JSON.stringify(data)),data);
  }
  assert.equal(example().items.filter(i=>i.type==='desk-set').length,20);
  assert.equal(example(true).items.filter(i=>i.type==='long-table').length,4);
}
);
test('拒絕損壞、不支援與惡意 JSON',()=>{
  for(const v of ['{', '{}',JSON.stringify({
    ...example(),v:2
  }
  ),JSON.stringify({
    ...example(),title:'自由打字'
  }
  ),JSON.stringify({
    ...example(),items:[item('unknown',3,3)]
  }
  ),JSON.stringify({
    ...example(),items:[item('desk-set',-10,3)]
  }
  )])assert.throws(()=>parseLayout(v));
}
);
test('空教室和一般範例通行',()=>{
  assert.equal(passage([]).unreachable.length,0);
  assert.deepEqual(passage(example().items).unreachable,[]);
}
);
test('被櫃子包住的課桌椅無法到達',()=>{
  const objects=[item('desk-set',4,4),item('long-table',4,3.1),item('long-table',4,4.9),item('long-table',2.9,4,90),item('long-table',5.1,4,90)];
  assert.deepEqual(passage(objects).unreachable,[0]);
}
);
test('小於 60 cm 的縫不能穿過',()=>{
  const objects=[item('desk-set',4,4),item('long-table',4,3),item('long-table',4,5),item('long-table',2.75,4,90),item('long-table',5.25,4,90)];
  assert.deepEqual(passage(objects).unreachable,[0]);
}
);


test('落地家具模型不超出碰撞範圍',()=>{for(const p of catalog.filter(p=>!p.wall)){for(const b of parts(item(p.id,3,3))){assert(Math.abs(b.x)+b.w/2<=p.w/2+.001,p.name+'東西範圍');assert(Math.abs(b.z)+b.d/2<=p.d/2+.001,p.name+'南北範圍');assert(b.y+b.h/2<=p.h+.001,p.name+'高度');}}});



test('1A 所有配色的模型都維持碰撞尺寸與有效材質',()=>{
  const kinds=['planks','wool','plain','brick','concrete','leaves','screen','glass'];
  for(const p of catalog)for(const color of p.colors)for(const b of parts({...item(p.id,3,3),color})){
    assert(kinds.includes(b.material),p.name+'材質');assert(/^#[0-9a-f]{6}$/i.test(b.color),p.name+'配色');
    if(!p.wall){assert(Math.abs(b.x)+b.w/2<=p.w/2+.001,p.name+'寬度');assert(Math.abs(b.z)+b.d/2<=p.d/2+.001,p.name+'深度');assert(b.y-b.h/2>=-.001&&b.y+b.h/2<=p.h+.001,p.name+'高度');}
  }
});
const {blockBox}=await import('../js/materials3d.js');
test('材質 UV 依公尺重複，不隨方塊拉伸',()=>{
  const g=blockBox(2,3,.5),uv=g.attributes.uv;
  for(const [face,w,h] of [[0,.5,3],[1,.5,3],[2,2,.5],[3,2,.5],[4,2,3],[5,2,3]]){
    const ids=[0,1,2,3].map(i=>face*4+i);assert.equal(Math.max(...ids.map(i=>uv.getX(i))),w);assert.equal(Math.max(...ids.map(i=>uv.getY(i))),h);
  }
  g.dispose();
});


const {readFileSync}=await import('node:fs');
test('1A 可讀取第一版實際匯出的布置檔',()=>{
  const text=readFileSync(new URL('./fixtures/第1版布置.json',import.meta.url),'utf8');
  const original=JSON.parse(text),result=parseLayout(text,{rules:false});assert.throws(()=>parseLayout(text),/門口/);assert.equal(result.items.filter((i,n)=>validate(i,result.items,n)).length,2);assert.deepEqual(result,original);assert.equal(result.items.length,22);
});

// ---- 瀏覽器存檔（js/store.js）：2026-11-13 檢查報告 A1 ----
const {readSaves,packSaves}=await import('../js/store.js');
const {violations}=await import('../js/rules.js');
const overlapping=()=>{const data=example();data.items.push(item('stool',data.items[0].x,data.items[0].z));return data;};
test('位置不合規則的舊作品仍讀得進存檔，並能指出是哪幾件',()=>{
  const data=overlapping(),last=data.items.length-1;
  assert.throws(()=>parseLayout(data),/不符合規則/);
  assert.equal(parseLayout(data,{rules:false}).items.length,data.items.length);
  assert.deepEqual(violations(data.items),[0,last]);
  assert.deepEqual(violations(example().items),[]);
});
test('一份存檔讀不出來，其他份不受影響，而且原樣保留',()=>{
  const unreadable={id:'x',data:{...example(),v:99}};
  const raw=JSON.stringify({active:'b',saves:[{id:'a',data:example()},unreadable,{id:'b',data:overlapping()},null]});
  const read=readSaves(raw);
  assert.equal(read.corrupt,false);
  assert.deepEqual(read.saves.map(s=>s.id),['a','b']);
  assert.deepEqual(read.broken,[unreadable,null]);
  assert.equal(read.active,'b');
  // 再存一次、再讀一次，四份都還在。
  const again=readSaves(packSaves(read.active,read.saves,read.broken));
  assert.deepEqual(again.saves.map(s=>s.id),['a','b']);
  assert.deepEqual(again.broken,[unreadable,null]);
});
test('目前作品讀不出來時改開第一份；整包損壞要回報 corrupt',()=>{
  const raw=JSON.stringify({active:'x',saves:[{id:'x',data:{}},{id:'a',data:example()}]});
  assert.equal(readSaves(raw).active,'a');
  assert.equal(readSaves(JSON.stringify({active:'x',saves:[{id:'x',data:{}}]})).active,null);
  for(const bad of ['{','null','[]','{"saves":3}'])assert.equal(readSaves(bad).corrupt,true,bad);
  for(const empty of [null,''])assert.deepEqual(readSaves(empty),{saves:[],broken:[],active:null,corrupt:false});
});
test('七類目標、空教室與椅背通路',()=>{
  assert.equal(passage([]).total,0);
  assert.equal(passage(example(true).items).routes.size,5);
  for(const t of ['long-table','round-table','beanbag','stool','teacher-desk','reading-tent','desk-set']){
    assert.equal(passage([item(t,4,4)]).routes.size,1);
  }
  assert.deepEqual(passage([item('desk-set',4,4),item('locker',4,4.8)]).unreachable,[0]);
  assert.equal(passage(example().items).routes.size,21);
});
test('併桌、鄰近複製及貼牆轉向',()=>{
  const desk=item('desk-set',4,4);
  assert.equal(join({...desk,x:4.54},[desk]).x,4.6);
  assert.equal(join({...desk,z:4.95},[desk]).z,4.9);
  assert(Math.abs(nearby(desk,[desk]).x-4)<.61);
  const shelf=item('low-shelf',4,space.d-.175,90);
  assert.equal(nearby(shelf,[shelf],0).z,space.d-.6);
});
const {evaluate}=await import('../js/missions.js');
test('任務要有完整動線和指定家具',()=>{
  assert(evaluate(4,example().items).every(t=>t[1]));
  for(let i=0;i<5;i++)assert(!evaluate(i,[]).every(t=>t[1]));
  assert(evaluate(0,[item('rug',4,4),item('beanbag',3.5,4),item('beanbag',4.5,4),item('low-shelf',6,4)]).every(t=>t[1]));
});
const {change,visible}=await import('../js/exhibition.js');
test('本機演練隔離草稿、送審、退回、匿名展覽與撤展',()=>{
  const data=example();
  const drafts=change([],'甲','save','1',data);
  data.items.length=0;
  assert.equal(visible(drafts,'乙').length+visible(drafts,'老師').length,0);
  assert.throws(()=>change(drafts,'乙','submit','1'));
  const sent=change(drafts,'甲','submit','1');
  assert.throws(()=>change(sent,'甲','approve','1'));
  assert.equal(visible(sent,'展覽').length,0);
  assert.equal(change(sent,'老師','return','1','請調整座位安排')[0].state,'returned');
  const live=change(sent,'老師','approve','1');
  const publicRow=visible(live,'展覽')[0];
  assert(!('owner' in publicRow)&&!('id' in publicRow));
  assert.equal(publicRow.data.items.length,21);
  assert.equal(visible(change(live,'老師','withdraw','1'),'展覽').length,0);
  assert.throws(()=>change([{...sent[0],data}],'老師','approve','1'));
  assert.throws(()=>visible([{...live[0],data}],'展覽'));
});
console.log(`全部 ${count} 項測試通過。`);
