import {
  layout
}
from './rules.js';
import {
  space
}
from '../data/spaces.js';
const item=(type,x,z,rot=0,color='wood')=>({
  type,x,z,rot,color
}
);
export function example(group=false){
  const items=[];
  if(group){
    for(const x of [3,6])for(const z of [2.5,5])items.push(item('long-table',x,z,90));
  }
  else{
    const inset=.17,L=space.w-inset*2,W=space.d-inset*2,span=W-1.84,pitch=Math.min(1.6,(L-1.9-2.3)/3);
    for(let row=0;
    row<4;
    row++)for(let col=0;
    col<5;
    col++)items.push(item('desk-set',Math.round((inset+2.3+row*pitch+.15)*4)/4,Math.max(1.25,Math.round((space.d/2-span/2+span*col/4)*4)/4),270,'green'));
  }
  items.push(item('teacher-desk',1.4,6.5,270));
  return layout(group?'小組討論教室':'整齊教室',items);
}
