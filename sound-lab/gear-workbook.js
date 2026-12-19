/* Separate integrated workbook export; legacy import/export remains unchanged. */
(function(){
'use strict';
const ownedKey='sound-lab-my-equipment-v1',wantKey='sound-lab-want-list-v1';
function tables(owned,wanted){
 const base=['機材ID','分類','メーカー','型番','状態'];
 const sheets={ '全機材':[[...base,'個体管理キー']], 'WANTS':[[...base,'登録情報']], 'MY GEAR':[[...base,'登録情報']], '発見・価格履歴':[[...base,'発見記録','価格履歴']], '購入':[[...base,'購入日','購入価格','購入情報']], '修理':[[...base,'日付','状態','症状','対処','残存症状']], '試聴':[[...base,'日付','共通試聴ID','曲名','条件','感想','使用機材','解析結果']], '売却':[[...base,'日付','価格','手数料','送料','メモ']], '仕様':[[...base,'仕様・登録情報']], '関連資料':[[...base,'資料リンク','写真参照']] };
 const json=v=>v==null?'':JSON.stringify(v);
 const add=(item,category,want)=>{
 const events=item.gearCard?.events||[],sold=events.some(e=>e.type==='sale'),status=want?'WANT':sold?'SOLD':'OWNED';
 const id=item.gearId||(want?item.id:JSON.stringify(['OWNED',category,item.key]));
 const b=[id,category,item.brand||'',item.model||'',status];
 sheets['全機材'].push([...b,item.key||item.id||'']);
 sheets[want?'WANTS':'MY GEAR'].push([...b,json(item)]);
 const d=want?item.record:item.discoveryRecord;
 if(d)sheets['発見・価格履歴'].push([...b,json(d),json(d.marketHistory||d.priceHistory)]);
 const p=item.purchase;if(p){sheets['購入'].push([...b,p.date||'',p.price??'',json(p)]);for(const e of p.events||[])if(e.stage!=='purchased')sheets['修理'].push([...b,e.date||'',e.stage||'',e.symptoms||'',e.action||'',e.remaining||'']);}
 for(const e of events){if(e.type==='listening')sheets['試聴'].push([...b,e.date||'',e.sessionId||e.id||'',e.music||'',e.conditions||'',e.notes||'',json(e.gear),json(e.analysis)]);if(e.type==='sale')sheets['売却'].push([...b,e.date||'',e.price??'',e.fees??'',e.shipping??'',e.notes||'']);}
 sheets['仕様'].push([...b,json(item.specs||item)]);
 sheets['関連資料'].push([...b,json(item.references||item.discoveryReferences),json(item.photos)]);
 };
 for(const [category,items] of Object.entries(owned))if(Array.isArray(items))for(const item of items)add(item,category,false);
 for(const item of wanted)add(item,item.category||item.type||'',true);
 return Object.entries(sheets).map(([name,rows])=>({name,rows}));
}
function mount(){
 if(new URLSearchParams(location.search).get('view')!=='my')return;
 const anchor=document.getElementById('export-excel');if(!anchor)return;
 const button=document.createElement('button');button.type='button';button.textContent='統合Excel（全履歴）';
 const status=document.createElement('span');status.setAttribute('role','status');anchor.after(button,status);
 button.onclick=async()=>{button.disabled=true;try{
 const owned=JSON.parse(localStorage.getItem(ownedKey)||'{}'),wanted=JSON.parse(localStorage.getItem(wantKey)||'[]');
 if(!owned||Array.isArray(owned)||!Array.isArray(wanted))throw Error('Invalid data');
 const data=tables(owned,wanted);
 if(data.some(s=>s.rows.some(r=>r.some(v=>typeof v==='string'&&v.length>32767))))throw Error('Excelのセル上限を超える記録があります。');
 await equipmentTransfer.download(data,'xlsx','CVAL-GEAR-'+new Date().toISOString().slice(0,10));status.textContent='書き出し完了（写真・音源本体は含みません）';
 }catch(e){status.textContent='書き出し失敗：'+e.message;}finally{button.disabled=false;}};
}
globalThis.CvalGearWorkbook=Object.freeze({tables});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
