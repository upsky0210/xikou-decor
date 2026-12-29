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
    // 保留 5 欄 × 4 排，北側退至淨空區後。
    for(const x of [2.5,4,5.5,7])for(const z of [2,3.25,4.5,5.75,7])
      items.push(item('desk-set',x,z,270,'green'));
  }
  items.push(item('teacher-desk',1.4,6.5,270));
  return layout(group?'小組討論教室':'整齊教室',items);
}
