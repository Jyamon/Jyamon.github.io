/* C-VAL gear card: additive local records, no changes to OCR or legacy purchase data. */
(function(root){
'use strict';
function render(item,tr,onSave){
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const box=el('details'), summary=el('summary',tr('機材カルテ','Gear card'));box.append(summary);
 const card=item.gearCard||{}, events=Array.isArray(card.events)?card.events:[];
 const sale=events.find(e=>e.type==='sale');
 if(sale)summary.textContent+=' · '+tr('売却済み','Sold');
 const list=el('ol');
 const timeline=[...(item.discoveryRecord?[{type:'discovery',...item.discoveryRecord}]:[]),...(item.purchase?[{type:'purchase',date:item.purchase.date,price:item.purchase.price},...(item.purchase.events||[]).filter(e=>e.stage!=='purchased').map(e=>({...e,type:'repair'}))]:[]),...events].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
 const labels={discovery:tr('発見','Discovery'),purchase:tr('購入','Purchase'),repair:tr('修理','Repair'),listening:tr('試聴','Listening'),sale:tr('売却','Sale'),expense:tr('追加費用','Expense')};
 for(const e of timeline){const li=el('li',[e.date,labels[e.type],e.price!=null?Number(e.price).toLocaleString()+' 円':'',e.music,e.notes,e.action].filter(Boolean).join(' · '));list.append(li);}
 box.append(list);
 const form=el('form');const fields=el('div');fields.className='fields';
 function field(label,type,name){const l=el('label',label),n=el(type==='textarea'?'textarea':'input');if(type!=='textarea')n.type=type;n.name=name;l.append(n);fields.append(l);return n;}
 const kind=el('select');for(const k of ['listening','expense','sale']){if(k==='sale'&&sale)continue;kind.append(new Option(labels[k],k));}const kl=el('label',tr('記録の種類','Entry type'));kl.append(kind);fields.append(kl);
 const date=field(tr('日付','Date'),'date','date');date.required=true;const now=new Date();date.value=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 const music=field(tr('曲・音源','Music / source'),'text','music');
 const price=field(tr('金額（円）','Amount (JPY)'),'number','price');price.min='0';price.step='1';
 const fees=field(tr('手数料（円）','Fees (JPY)'),'number','fees');fees.min='0';fees.step='1';
 const shipping=field(tr('送料（円）','Shipping (JPY)'),'number','shipping');shipping.min='0';shipping.step='1';
 const notes=field(tr('メモ・評価・理由','Notes / evaluation / reason'),'textarea','notes');
 function toggle(){const s=kind.value==='sale',l=kind.value==='listening';music.parentElement.hidden=!l;price.parentElement.hidden=l;fees.parentElement.hidden=!s;shipping.parentElement.hidden=!s;price.required=!l;}
 kind.onchange=toggle;toggle();
 const save=el('button',tr('記録を追加','Add entry'));save.type='submit';const feedback=el('p');feedback.setAttribute('role','status');
 form.append(fields,save,feedback);box.append(form);
 form.onsubmit=e=>{e.preventDefault();const type=kind.value;if(type==='sale'&&!root.confirm(tr('売却済みとして記録しますか？履歴は保持されます。','Mark sold? History will be retained.')))return;
 const number=n=>n.value===''?null:Number(n.value);const entry={id:crypto.randomUUID(),type,date:date.value,notes:notes.value.trim()};
 if(type==='listening')entry.music=music.value.trim();else entry.price=number(price);
 if(type==='sale'){entry.fees=number(fees);entry.shipping=number(shipping);}
 if(!onSave({...card,events:[...events,entry]}))feedback.textContent=tr('保存できませんでした。','Could not save.');
 };
 return box;
}
root.CvalGearCard=Object.freeze({render});
})(globalThis);
