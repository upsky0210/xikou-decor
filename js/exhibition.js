import {parseLayout,passage} from './rules.js';

const students=['甲','乙'];
export const reasons=['請調整座位安排','請增加閱讀空間','請再看看走道'];
export function checked(data){
  const clean=parseLayout(data);
  const path=passage(clean.items);
  if(!path.total||path.unreachable.length)throw Error('請先安排座位並通過通行檢查。');
  return clean;
}
// 僅模擬送審狀態轉換。正式版的身分與授權必須由校園端確認。
export function change(rows,role,op,id,data){
  const student=students.includes(role);
  const old=rows.find(r=>r.id===id);
  if(op==='save'&&student&&!old){
    if(rows.filter(r=>r.owner===role&&r.state==='draft').length>=10)throw Error('練習草稿已滿，請先刪除一份。');
    return [...rows,{owner:role,id,data:parseLayout(data,{rules:false}),state:'draft'}];
  }
  if(!old)throw Error('找不到作品。');
  if(old.owner===role&&student){
    if(op==='remove'&&old.state==='draft')return rows.filter(r=>r!==old);
    if(op==='submit'&&old.state==='draft'){
      const snapshot={...old,state:'pending',data:checked(old.data)};
      return rows.map(r=>r===old?snapshot:r);
    }
  }
  if(role==='老師'){
    if(old.state==='pending'&&(op==='approve'||op==='return'&&reasons.includes(data))){
      const updated=op==='approve'?{...old,state:'approved',data:checked(old.data)}:{...old,state:'returned',reason:data};
      return rows.map(r=>r===old?updated:r);
    }
    if(op==='withdraw'&&old.state==='approved')return rows.map(r=>r===old?{...r,state:'withdrawn'}:r);
  }
  throw Error('目前的身分或作品狀態無法進行這個操作。');
}
export function visible(rows,role){
  if(role==='展覽'){
    return rows.filter(r=>r.state==='approved').map(r=>{
      const clean=checked(r.data);
      return {state:'approved',data:{...clean,updatedAt:new Date(0).toISOString()}};
    });
  }
  return rows.filter(r=>role==='老師'?r.state!=='draft':students.includes(role)&&r.owner===role);
}

export function setupShow({dialog,note,action,plan,current,open,id}){
  let role='甲';
  const key='xikou-decor:demo:exhibit:v1';
  function show(){
    const body=dialog('校園設計展 · 本機演練');
    note(body,'模擬身分可自由切換，請只用練習資料。編輯器共用同一份本機工作區，沒有登入或上傳。');
    for(const r of ['甲','乙','老師','展覽']){
      const label=students.includes(r)?'學生'+r:r==='老師'?'老師審核':'匿名展覽';
      action(body,label,()=>{role=r;show();}).setAttribute('aria-pressed',String(role===r));
    }
    const hint=note(body,'');
    hint.setAttribute('role','status');
    try{
      const raw=localStorage.getItem(key);
      const rows=raw===null?[]:JSON.parse(raw);
      if(!Array.isArray(rows))throw Error();
      const apply=(op,ref,data)=>{
        try{
          const next=change(rows,role,op,ref,data);
          if(localStorage.getItem(key)!==raw)return show();
          localStorage.setItem(key,JSON.stringify(next));show();
        }catch(e){hint.textContent=e.name==='Error'?e.message:'裝置無法儲存，原資料已保留。';}
      };
      if(students.includes(role))action(body,'儲存目前作品副本',()=>apply('save',id(),current()));
      const list=visible(rows,role);
      if(!list.length)note(body,'這裡還沒有作品。');
      for(const r of list){
        const data=parseLayout(r.data,{rules:false});
        const card=document.createElement('section');card.className='exhibit';body.append(card);
        const state={draft:'私人草稿',pending:'待審核',approved:'展出中',returned:'請修改',withdrawn:'已撤展'}[r.state];
        note(card,data.title+' · '+state+(role==='老師'?' · 學生'+r.owner:'')+(r.state==='returned'&&reasons.includes(r.reason)?' · '+r.reason:''));
        card.append(plan.thumbnail(data));
        action(card,'看大圖',()=>{
          const detail=dialog(data.title);
          const image=plan.thumbnail(data);image.style.width='100%';detail.append(image);
          action(detail,'回設計展',show);
        });
        if(students.includes(role)){
          action(card,'另開副本編輯',()=>{if(!open(data))hint.textContent='編輯器作品已滿，請先整理「我的作品」。';});
          if(r.state==='draft'){
            action(card,'送交老師',()=>apply('submit',r.id));
            action(card,'刪除草稿',()=>apply('remove',r.id));
          }
        }else if(role==='老師'){
          if(r.state==='pending'){
            action(card,'核准展出',()=>apply('approve',r.id));
            const select=document.createElement('select');select.setAttribute('aria-label','退回原因');
            for(const text of reasons)select.add(new Option(text,text));
            card.append(select);
            action(card,'退回修改',()=>apply('return',r.id,select.value));
          }
          if(r.state==='approved')action(card,'撤下展出',()=>apply('withdraw',r.id));
        }
      }
    }catch{hint.textContent='無法讀取演練資料，已停止寫入。';}
  }
  return show;
}
