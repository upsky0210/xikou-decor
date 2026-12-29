import {passage,violations,bounds} from './rules.js';

export const missions=[
  ['閱讀小天地','閱讀推廣大使','讓兩位朋友坐在地毯上，一起分享好書。'],
  ['森林教室','綠手指','在教室裡種一片小森林，留個休息的地方。'],
  ['生態觀察站','生態觀察員','做個有水、有綠意，還能坐著觀察的小角落。'],
  ['小組好夥伴','合作達人','讓四位同學兩兩併桌，每個人都要能入座。'],
  ['全班到齊','動線規劃師','安排二十個座位，讓大家都走得到自己的椅子。']
];
export function evaluate(index,items){
  const all=(...types)=>items.filter(i=>types.includes(i.type));
  const desks=all('desk-set'),plants=all('plant-s','plant-l'),rugs=all('rug'),bags=all('beanbag'),tanks=all('fish-tank');
  const beside=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<=1.8;
  function paired(a){
    return desks.some(b=>{
      if(a===b||a.rot!==b.rot)return false;
      const dx=Math.abs(a.x-b.x),dz=Math.abs(a.z-b.z);
      return a.rot%180?dx<.001&&Math.abs(dz-.6)<.001:dz<.001&&Math.abs(dx-.6)<.001;
    });
  }
  const tests=[
    [['放一座書櫃',all('low-shelf','tall-shelf').length>0],['放一張地毯',!!rugs.length],['同一張地毯上放兩個懶骨頭',rugs.some(r=>{
      const b=bounds(r);
      return bags.filter(i=>i.x>=b.x1&&i.x<=b.x2&&i.z>=b.z1&&i.z<=b.z2).length>=2;
    })]],
    [['放一棵大盆栽',!!all('plant-l').length],['放三棵小盆栽',all('plant-s').length>=3],['放一個懶骨頭',!!bags.length]],
    [['放一座魚缸',!!tanks.length],['魚缸周圍 1.8 公尺內有盆栽和圓凳',tanks.some(t=>plants.some(p=>beside(t,p))&&all('stool').some(s=>beside(t,s)))]],
    [['四套同向併桌，每套至少一位鄰座',desks.filter(paired).length>=4]],
    [['剛好 20 套課桌椅（目前 '+desks.length+' 套）',desks.length===20]]
  ][index];
  const result=passage(items);
  tests.push(['家具位置合法，所有桌椅和休息區都走得到',!!result.total&&!result.unreachable.length&&!violations(items).length]);
  return tests;
}
