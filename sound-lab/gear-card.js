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
 for(const e of timeline){const li=el('li',[e.date,labels[e.type],e.price!=null?Number(e.price).toLocaleString()+' 円':'',e.music,e.source,e.gear?.map(g=>g.brand+' '+g.model).join(' ＋ '),e.conditions,e.notes,e.action].filter(Boolean).join(' · '));if(e.analysis){const d=el('details');d.append(el('summary',tr('保存した解析結果','Saved analysis')));const a=e.analysis;for(const v of [a.interval,a.view,a.unit,a.reference,a.pair,a.numbers,a.status])if(v){const line=el('p',v);line.style.whiteSpace='pre-wrap';d.append(line);}if(Array.isArray(a.rows)){const wrap=el('div');wrap.style.overflowX='auto';const table=el('table');for(const [i,values] of [a.headers||[],...a.rows].entries()){const row=el('tr');for(const v of values)row.append(el(i===0?'th':'td',String(v)));table.append(row);}wrap.append(table);d.append(wrap);}li.append(d);}list.append(li);}
 box.append(list);
 const totals=el('div');totals.className='fields';
 const valid=v=>v!==null&&v!==undefined&&v!==''&&Number.isSafeInteger(Number(v))&&Number(v)>=0;
 const yen=v=>v===null?tr('未入力','Unknown'):Number(v).toLocaleString()+' 円';
 const purchaseCost=valid(item.purchase?.price)?Number(item.purchase.price):null;
 const expenses=events.filter(e=>e.type==='expense');
 const extra=expenses.reduce((sum,e)=>sum+(valid(e.price)?Number(e.price):0),0);
 const acquisition=purchaseCost===null||expenses.some(e=>!valid(e.price))?null:purchaseCost+extra;
 const net=sale&&[sale.price,sale.fees,sale.shipping].every(valid)?Number(sale.price)-Number(sale.fees)-Number(sale.shipping):null;
 const cost=acquisition===null||(sale&&net===null)?null:acquisition-(net??0);
 for(const [label,value] of [[tr('購入費（送料込み）','Purchase including shipping'),purchaseCost],[tr('登録済み追加費用','Recorded extra expenses'),extra],[tr('記録上の取得総額','Recorded acquisition cost'),acquisition],...(sale?[[tr('売却手取り','Net sale proceeds'),net]]:[]),[tr('記録上の実質所有費','Recorded net ownership cost'),cost]]){
 const line=el('p',label+'：'+yen(value));totals.append(line);
 }
 totals.append(el('small',tr('修理部品代などは追加費用として登録してください。未入力の費用は集計に含まれません。売却手数料・送料が不要なら0を入力してください。','Record repair parts as extra expenses. Unrecorded costs are excluded. Enter 0 for no sale fees or shipping.')));
 box.append(totals);
 const details=el('details');details.append(el('summary',tr('備考・関連動画','Notes and related videos')));
 const memo=el('textarea');memo.value=card.memo||'';memo.placeholder=tr('機材全体の備考','General notes');memo.setAttribute('aria-label',tr('備考','Notes'));
 const videos=Array.isArray(card.videos)?card.videos:[];
 const videoList=el('div');const rows=[];
 function videoRow(v={}){
 const row=el('div');row.className='fields';
 const title=el('input');title.placeholder=tr('動画タイトル','Video title');title.value=v.title||'';
 const url=el('input');url.type='url';url.placeholder='https://www.youtube.com/watch?v=...';url.value=v.url||'';
 const remove=el('button',tr('削除','Remove'));remove.type='button';
 const record={title,url,row};rows.push(record);remove.onclick=()=>{rows.splice(rows.indexOf(record),1);row.remove();};
 row.append(title,url,remove);
 if(v.url&&youtube(v.url)){const link=el('a',tr('動画を開く','Open video'));link.href=v.url;link.target='_blank';link.rel='noopener noreferrer';row.append(link);}
 videoList.append(row);
 }
 function youtube(value){try{const u=new URL(value);return u.protocol==='https:'&&['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(u.hostname);}catch{return false;}}
 videos.forEach(videoRow);
 const addVideo=el('button',tr('動画を追加','Add video'));addVideo.type='button';addVideo.onclick=()=>videoRow();
 const saveMemo=el('button',tr('備考・動画を保存','Save notes and videos'));saveMemo.type='button';
 const memoStatus=el('p');memoStatus.setAttribute('role','status');
 saveMemo.onclick=()=>{const next=rows.map(r=>({title:r.title.value.trim(),url:r.url.value.trim()})).filter(v=>v.title||v.url);if(next.some(v=>!youtube(v.url))){memoStatus.textContent=tr('有効なYouTubeのHTTPS URLを入力してください。','Enter a valid HTTPS YouTube URL.');return;}if(!onSave({...card,memo:memo.value.trim(),videos:next}))memoStatus.textContent=tr('保存できませんでした。','Could not save.');};
 details.append(memo,videoList,addVideo,saveMemo,memoStatus);box.append(details);

 const form=el('form');const fields=el('div');fields.className='fields';
 function field(label,type,name){const l=el('label',label),n=el(type==='textarea'?'textarea':'input');if(type!=='textarea')n.type=type;n.name=name;l.append(n);fields.append(l);return n;}
 const kind=el('select');for(const k of ['listening','expense','sale']){if(k==='sale'&&sale)continue;kind.append(new Option(labels[k],k));}const kl=el('label',tr('記録の種類','Entry type'));kl.append(kind);fields.append(kl);
 const date=field(tr('日付','Date'),'date','date');date.required=true;const now=new Date();date.value=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 const music=field(tr('曲・音源','Music / source'),'text','music');
 const price=field(tr('金額（円）','Amount (JPY)'),'number','price');price.min='0';price.step='1';
 const expenseKind=el('select');for(const [value,label] of [['repair',tr('修理費用','Repair expense')],['other',tr('その他の費用','Other expense')]])expenseKind.append(new Option(label,value));const expenseLabel=el('label',tr('費用区分','Expense category'));expenseLabel.append(expenseKind);fields.append(expenseLabel);
 const fees=field(tr('手数料（円）','Fees (JPY)'),'number','fees');fees.min='0';fees.step='1';
 const shipping=field(tr('送料（円）','Shipping (JPY)'),'number','shipping');shipping.min='0';shipping.step='1';
 const notes=field(tr('メモ・評価・理由','Notes / evaluation / reason'),'textarea','notes');
 function toggle(){const s=kind.value==='sale',l=kind.value==='listening';music.parentElement.hidden=!l;price.parentElement.hidden=l;fees.parentElement.hidden=!s;shipping.parentElement.hidden=!s;price.required=!l;expenseLabel.hidden=kind.value!=='expense';}
 kind.onchange=toggle;toggle();
 const save=el('button',tr('記録を追加','Add entry'));save.type='submit';const feedback=el('p');feedback.setAttribute('role','status');
 form.append(fields,save,feedback);box.append(form);
 form.onsubmit=e=>{e.preventDefault();const type=kind.value;if(type==='sale'&&!root.confirm(tr('売却済みとして記録しますか？履歴は保持されます。','Mark sold? History will be retained.')))return;
 const number=n=>n.value===''?null:Number(n.value);const entry={id:crypto.randomUUID(),type,date:date.value,notes:notes.value.trim()};
 if(type==='listening')entry.music=music.value.trim();else entry.price=number(price);
 if(type==='expense')entry.expenseKind=expenseKind.value;
 if(type==='sale'){entry.fees=number(fees);entry.shipping=number(shipping);}
 if(!onSave({...card,events:[...events,entry]}))feedback.textContent=tr('保存できませんでした。','Could not save.');
 };
 return box;
}
root.CvalGearCard=Object.freeze({render});
})(globalThis);
