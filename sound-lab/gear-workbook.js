/* Separate integrated workbook export; legacy import/export remains unchanged. */
(function(){
'use strict';
const ownedKey='sound-lab-my-equipment-v1',wantKey='sound-lab-want-list-v1';
function normalizeWorkbookBrands(owned,wanted){
 const all=[...Object.values(owned).flatMap(items=>Array.isArray(items)?items:[]),...wanted];
 const label=CvalGearBrands.labeler(all.map(item=>item.brand));
 const copy=item=>({...item,brand:label(item.brand)});
 return {owned:Object.fromEntries(Object.entries(owned).map(([category,items])=>[category,Array.isArray(items)?items.map(copy):items])),wanted:wanted.map(copy)};
}
function tables(owned,wanted,includeBrandSheets=false){
 ({owned,wanted}=normalizeWorkbookBrands(owned,wanted));
 const base=['機材ID','分類','メーカー','型番','状態'];
 const sheets={ '全機材':[[...base,'個体管理キー','購入日','購入店舗','購入時の状態','購入価格（送料込）','故障・症状','最終修理状態','修理内容','登録済み修理費用','その他費用','未分類費用','登録済み追加費用','記録上の取得総額','売却日','売却価格','手数料','売却送料','売却手取り','記録上の売却収支','備考','関連YouTube動画']], 'WANTS':[[...base,'登録情報']], 'MY GEAR':[[...base,'登録情報']], '発見・価格履歴':[[...base,'発見記録','価格履歴']], '購入':[[...base,'購入日','購入価格','購入情報']], '修理':[[...base,'日付','状態','症状','対処','残存症状']], '試聴':[[...base,'日付','共通試聴ID','曲名','条件','感想','使用機材','解析結果']], '売却':[[...base,'日付','価格','手数料','送料','メモ']], '仕様':[[...base,'仕様・登録情報']], '関連資料':[[...base,'資料リンク','写真参照','動画タイトル','動画URL']] };
 const stages={purchased:'購入済み',repairing:'修理中',repaired:'修理後・確認中',partial:'一部未修復',working:'完動確認済み',unrepaired:'修理不可'};
 const stageLabel=v=>stages[v]||v||'';
 const json=v=>v==null?'':JSON.stringify(v);
 const add=(item,category,want)=>{
 const events=item.gearCard?.events||[],sold=events.some(e=>e.type==='sale'),status=want?'WANT':sold?'SOLD':'OWNED';
 const id=item.gearId||(want?item.id:JSON.stringify(['OWNED',category,item.key]));
 const b=[id,category,item.brand||'',item.model||'',status];
 const purchase=item.purchase, repairs=(purchase?.events||[]).filter(e=>e.stage!=='purchased'), last=repairs.at(-1), sale=events.find(e=>e.type==='sale');
 const valid=v=>v!=null&&v!==''&&Number.isSafeInteger(Number(v))&&Number(v)>=0;
 const amount=v=>valid(v)?Number(v):'';
 const expenses=events.filter(e=>e.type==='expense');
 const extra=expenses.every(e=>valid(e.price))?expenses.reduce((n,e)=>n+Number(e.price),0):'';
 const subtotal=kind=>{const list=expenses.filter(e=>(['repair','other'].includes(e.expenseKind)?e.expenseKind:'unknown')===kind);return want||!list.length||list.some(e=>!valid(e.price))?'':list.reduce((n,e)=>n+Number(e.price),0);};
 const acquisition=valid(purchase?.price)&&extra!==''?Number(purchase.price)+extra:'';
 const net=sale&&[sale.price,sale.fees,sale.shipping].every(valid)?Number(sale.price)-Number(sale.fees)-Number(sale.shipping):'';
 const record=want?item.record:purchase;
 sheets['全機材'].push([...b,item.key||item.id||'',purchase?.date||'',record?.shop||'',record?.condition||'',amount(purchase?.price),repairs.map(e=>e.symptoms).filter(Boolean).join(' / '),stageLabel(last?.stage)|| (purchase?'修理記録なし':''),repairs.map(e=>e.action).filter(Boolean).join(' / '),subtotal('repair'),subtotal('other'),subtotal('unknown'),want?'':extra,acquisition,sale?.date||'',amount(sale?.price),amount(sale?.fees),amount(sale?.shipping),net,net!==''&&acquisition!==''?net-acquisition:'',item.gearCard?.memo||'',(item.gearCard?.videos||[]).map(v=>[v.title,v.url].filter(Boolean).join(' ')).join('\n')]);
 sheets[want?'WANTS':'MY GEAR'].push([...b,json(item)]);
 const d=want?item.record:item.discoveryRecord;
 if(d)sheets['発見・価格履歴'].push([...b,json(d),json({marketListings:d.marketListings||d.marketHistory||[],observations:d.observations||d.priceHistory||[]})]);
 const p=item.purchase;if(p){sheets['購入'].push([...b,p.date||'',p.price??'',json(p)]);for(const e of p.events||[])if(e.stage!=='purchased')sheets['修理'].push([...b,e.date||'',stageLabel(e.stage),e.symptoms||'',e.action||'',e.remaining||'']);}
 for(const e of events){if(e.type==='listening')sheets['試聴'].push([...b,e.date||'',e.sessionId||e.id||'',e.music||'',e.conditions||'',e.notes||'',json(e.gear),json(e.analysis)]);if(e.type==='sale')sheets['売却'].push([...b,e.date||'',e.price??'',e.fees??'',e.shipping??'',e.notes||'']);}
 sheets['仕様'].push([...b,json(item.specs||item)]);
 sheets['関連資料'].push([...b,json(item.references||item.discoveryReferences),json(item.photos),'','']);
 for(const v of item.gearCard?.videos||[])sheets['関連資料'].push([...b,'','',v.title||'',v.url||'']);
 };
 for(const [category,items] of Object.entries(owned))if(Array.isArray(items))for(const item of items)add(item,category,false);
 for(const item of wanted)add(item,item.category||item.type||'',true);
 const result=Object.entries(sheets).map(([name,rows])=>{
 if(name!=='全機材')return {name,rows};
 const categories={cd:'CDプレーヤー',dvd:'DVD・Blu-rayプレーヤー',lp:'レコードプレーヤー',dac:'DAC',preamp:'プリアンプ',power:'パワーアンプ',integrated:'プリメインアンプ',speaker:'スピーカー',compo:'コンポ',opamp:'オペアンプ',other:'その他'};
 const states={OWNED:'所有中',WANT:'購入候補',SOLD:'売却済み'};
 const conditions={junk:'ジャンク',unknown:'未確認',used:'中古',new:'新品',working:'動作確認の表示あり'};
 rows[0].push('購入候補・店頭価格','購入金額（本体）','購入送料','定価','発売年','修理状況','SACD対応');
 const lookup=new Map();for(const [cat,items] of Object.entries(owned))for(const item of items)lookup.set(item.gearId||JSON.stringify(['OWNED',cat,item.key]),item);
 const numeric=v=>v!=null&&v!==''&&Number.isSafeInteger(Number(v))&&Number(v)>=0?Number(v):'';
 for(let i=1;i<rows.length;i++){const row=rows[i];const candidate=row[4]==='WANT'?wanted.find(w=>(w.gearId||w.id)===row[0]):null;const price=candidate?.record?.price;row.push(price!=null&&price!==''&&Number.isSafeInteger(Number(price))&&Number(price)>=0?Number(price):'');const gear=lookup.get(row[0]);row.push(numeric(gear?.purchase?.basePrice),numeric(gear?.purchase?.shippingCost),numeric(gear?.purchase?.listPrice??gear?.listPrice),numeric(gear?.purchase?.releaseYear??gear?.releaseYear));const repairValue=gear?.repairStatus?.value??gear?.repairStatus;row.push(row[4]==='WANT'?'':({repaired:'修理済み',unrepaired:'未修理',repairing:'修理途中',unnecessary:'修理不要',unknown:'不明'}[repairValue]||'不明'));const player=candidate||gear;row.push(['cd','dvd'].includes(row[1])?({yes:'対応',no:'非対応',unknown:'未確認'}[player?.sacdSupport]||'未確認'):'');row[1]=categories[row[1]]||row[1];row[4]=states[row[4]]||row[4];row[8]=conditions[row[8]]||row[8];}
 const header=rows[0],first=['メーカー','型番','分類','SACD対応','状態','購入日','購入店舗','購入時の状態','購入価格（送料込）','購入候補・店頭価格','修理状況','最終修理状態'];
 const last=['機材ID','個体管理キー'];
 const order=[...first,...header.filter(k=>!first.includes(k)&&!last.includes(k)),...last].map(k=>header.indexOf(k));
 return {name,rows:rows.map(row=>order.map(i=>row[i]))};
 });
 if(includeBrandSheets){
 const all=result.find(sheet=>sheet.name==='全機材').rows,header=all[0],index=header.indexOf('メーカー'),groups=new Map();
 for(const row of all.slice(1)){const name=row[index]||'不明';if(!groups.has(name))groups.set(name,[header.slice()]);groups.get(name).push(row.slice());}
 const used=new Set(result.map(sheet=>CvalGearBrands.identity(sheet.name)));
 for(const [brand,rows] of [...groups].sort((a,b)=>a[0].localeCompare(b[0],'en',{sensitivity:'base'})))result.push({name:CvalGearBrands.sheetName('メーカー_'+brand,used),rows});
 }
 return result;
}
function mount(){
 if(new URLSearchParams(location.search).get('view')!=='my')return;
 const anchor=document.getElementById('export-excel');if(!anchor)return;
 const button=document.createElement('button');button.type='button';button.textContent='統合Excel（全履歴）';
 const status=document.createElement('span');status.setAttribute('role','status');const scope=document.createElement('select');scope.setAttribute('aria-label','Excel出力対象');for(const [v,label] of [['all','全機材・購入候補'],['owned','所有中のみ'],['sold','売却済みのみ']])scope.append(new Option(label,v));anchor.after(scope,button,status);anchor.hidden=true;anchor.style.display='none';
 button.onclick=async()=>{button.disabled=true;try{
 const owned=JSON.parse(localStorage.getItem(ownedKey)||'{}'),wanted=JSON.parse(localStorage.getItem(wantKey)||'[]');
 if(!owned||Array.isArray(owned)||!Array.isArray(wanted))throw Error('Invalid data');
 const selected=scope.value;const filtered=selected==='all'?owned:Object.fromEntries(Object.entries(owned).map(([k,items])=>[k,items.filter(item=>Boolean(item.gearCard?.events?.some(e=>e.type==='sale'))===(selected==='sold'))]));
 const data=tables(filtered,selected==='all'?wanted:[],true);
 if(data.some(s=>s.rows.some(r=>r.some(v=>typeof v==='string'&&v.length>32767))))throw Error('Excelのセル上限を超える記録があります。');
 await equipmentTransfer.download(data,'xlsx','CVAL-GEAR-'+selected+'-'+new Date().toISOString().slice(0,10));status.textContent='書き出し完了（写真・音源本体は含みません）';
 }catch(e){status.textContent='書き出し失敗：'+e.message;}finally{button.disabled=false;}};
}
 function validate(data){
 if(!data||data.version!==1||data.format!=='CVAL-GEAR'||!data.owned||typeof data.owned!=='object'||Array.isArray(data.owned)||!Array.isArray(data.wanted))throw Error('形式が違います');
 const ids=new Set();let count=0;
 function check(item,id){if(!item||typeof item!=='object'||typeof item.brand!=='string'||typeof item.model!=='string'||typeof id!=='string'||!id||ids.has(id))throw Error('機材IDの欠落・重複、または不正な記録');ids.add(id);count++;}
 for(const [category,items] of Object.entries(data.owned)){if(['__proto__','constructor','prototype'].includes(category)||!Array.isArray(items))throw Error('不正な分類');const keys=new Set();for(const item of items){if(typeof item?.key!=='string'||!item.key||keys.has(item.key))throw Error('個体キーの欠落・重複');keys.add(item.key);check(item,item.gearId||JSON.stringify(['OWNED',category,item.key]));}}
 for(const item of data.wanted)check(item,item?.gearId||item?.id);
 return count;
 }
function fromTables(tables){
 const data={format:'CVAL-GEAR',version:1,owned:{},wanted:[]};
 for(const name of ['WANTS','MY GEAR']){
 const matches=tables.filter(t=>t.name===name);if(matches.length!==1)throw Error('必要なシートがありません：'+name);
 const rows=matches[0].rows,header=rows[0]||[];
 const cols=['機材ID','分類','メーカー','型番','状態','登録情報'].map(k=>header.indexOf(k));
 if(cols.some(i=>i<0))throw Error('必要な列がありません：'+name);
 for(const row of rows.slice(1)){if(row.every(v=>v===''||v==null))continue;
 const [id,category,brand,model,status,raw]=cols.map(i=>row[i]);
 const item=JSON.parse(raw);
 if(!item||typeof item.brand!=='string'||typeof brand!=='string'||CvalGearBrands.identity(item.brand)!==CvalGearBrands.identity(brand)||item.model!==model||typeof category!=='string'||['__proto__','constructor','prototype'].includes(category))throw Error('登録情報と列の内容が一致しません');
 const expected=item.gearId||(name==='WANTS'?item.id:JSON.stringify(['OWNED',category,item.key]));
 if(id!==expected)throw Error('機材IDが一致しません');
 if(name==='WANTS'){if(status!=='WANT'||(item.category||item.type||'')!==category)throw Error('候補の状態・分類が一致しません');data.wanted.push(item);}
 else{const sold=item.gearCard?.events?.some(e=>e.type==='sale');if(status!==(sold?'SOLD':'OWNED'))throw Error('所有状態が一致しません');(data.owned[category]||=[]).push(item);}
 }
 }
 validate(data);return {...data,...normalizeWorkbookBrands(data.owned,data.wanted)};
}

async function readWorkbook(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer);
 const u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 let end=bytes.length-22;while(end>=Math.max(0,bytes.length-65557)&&u32(end)!==0x06054b50)end--;
 if(end<0||u32(end)!==0x06054b50||u16(end+4)||u16(end+6))throw Error('不正なZIP形式');
 const entries=new Map(),decoder=new TextDecoder('utf-8',{fatal:true});let p=u32(end+16),total=0;
 for(let i=0;i<u16(end+10);i++){
 if(u32(p)!==0x02014b50)throw Error('不正なZIP項目');
 const n=u16(p+28),x=u16(p+30),c=u16(p+32),name=decoder.decode(bytes.subarray(p+46,p+46+n)),size=u32(p+24);
 total+=size;if(total>80*1024*1024||entries.has(name))throw Error('ZIP容量または重複項目');
 entries.set(name,{method:u16(p+10),flags:u16(p+8),compressed:u32(p+20),size,offset:u32(p+42)});p+=46+n+x+c;
 }
 async function xml(name){
 const e=entries.get(name);if(!e||e.flags&1||u32(e.offset)!==0x04034b50)throw Error('必要なXMLがありません');
 const start=e.offset+30+u16(e.offset+26)+u16(e.offset+28),raw=bytes.slice(start,start+e.compressed);
 let out;if(e.method===0)out=raw;else if(e.method===8){const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let count=0;const chunks=[];while(true){const r=await reader.read();if(r.done)break;count+=r.value.length;if(count>e.size){await reader.cancel();throw Error('ZIP容量不一致');}chunks.push(r.value);}out=new Uint8Array(await new Blob(chunks).arrayBuffer());}else throw Error('未対応の圧縮形式');
 if(out.length!==e.size)throw Error('ZIP容量不一致');
 const str=decoder.decode(out);if(/<!DOCTYPE/i.test(str))throw Error('不正なXML');
 const doc=new DOMParser().parseFromString(str,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('XML解析失敗');return doc;
 }
 const all=(el,n)=>Array.from(el.getElementsByTagNameNS('*',n));
 const wb=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');
 const paths=new Map(all(rels,'Relationship').filter(r=>r.getAttribute('TargetMode')!=='External').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
 const resolve=t=>{if(!t||t.includes('..')||t.includes(':'))throw Error('不正なXML参照');return t.startsWith('/')?t.slice(1):'xl/'+t;};
 const sharedRel=all(rels,'Relationship').find(r=>r.getAttribute('Type')?.endsWith('/sharedStrings'));
 const shared=sharedRel?all(await xml(resolve(sharedRel.getAttribute('Target'))),'si').map(si=>all(si,'t').map(t=>t.textContent).join('')):[];
 const result=[];
 for(const sheet of all(wb,'sheet')){
 const name=sheet.getAttribute('name');if(!['WANTS','MY GEAR'].includes(name))continue;
 const id=sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||sheet.getAttribute('r:id');
 const doc=await xml(resolve(paths.get(id))),rows=[];
 for(const row of all(doc,'row')){
 const cells=[];for(const cell of all(row,'c')){
 const ref=cell.getAttribute('r')||'',m=/^([A-Z]+)[0-9]+$/.exec(ref);if(!m)throw Error('不正なセル位置');
 let col=0;for(const ch of m[1])col=col*26+ch.charCodeAt(0)-64;if(col>16384)throw Error('不正な列');
 const type=cell.getAttribute('t'),value=all(cell,'v')[0]?.textContent||'';
 if(all(cell,'f').length)throw Error('復元用シートに数式があります');
 if(type==='s'&&(!/^\d+$/.test(value)||Number(value)>=shared.length))throw Error('不正な共有文字列');
 cells[col-1]=type==='s'?shared[Number(value)]:type==='inlineStr'?all(cell,'t').map(t=>t.textContent).join(''):value;
 }rows.push(Array.from(cells,x=>x??''));
 }result.push({name,rows});
 }return result;
}

function photoRefs(data){
 const refs=new Set();
 for(const item of [...Object.values(data.owned).flat(),...data.wanted]){
 for(const id of [...Object.values(item.photos||{}),item.record?.tag,item.purchase?.tag,item.discoveryRecord?.tag])if(typeof id==='string'&&id)refs.add(id);
 }return refs;
}
async function packPhotos(data,onProgress=()=>{}){
 const images=[],refs=photoRefs(data);let total=0;
 for(const id of refs){
 const blob=await equipmentPurchase.readTag(id);
 if(!blob)throw Error('写真が見つかりません：'+id);
 total+=blob.size;if(total>48*1024*1024)throw Error('写真容量が48MBを超えています');
 const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 images.push({id,type:blob.type,base64:btoa(binary)});onProgress(images.length,refs.size);
 }return images;
}
async function restorePhotos(data,onProgress=()=>{},onCleanup=()=>{}){
 if(!data.images)return [];
 if(!Array.isArray(data.images))throw Error('不正な写真データ');
 const refs=photoRefs(data),map=new Map(),created=[];
 try{
 for(const image of data.images){
 if(!refs.has(image.id)||map.has(image.id)||!['image/png','image/jpeg','image/webp','image/gif','image/heic','image/heif','image/avif','image/bmp','image/tiff'].includes(image.type))throw Error('不正な写真情報');
 const bytes=Uint8Array.from(atob(image.base64),c=>c.charCodeAt(0));
 const id=await equipmentPurchase.savePhoto(new Blob([bytes],{type:image.type}));created.push(id);map.set(image.id,id);onProgress(created.length,data.images.length);
 }
 if(map.size!==refs.size)throw Error('写真が不足しています');
 for(const item of [...Object.values(data.owned).flat(),...data.wanted]){
 for(const key of Object.keys(item.photos||{}))if(map.has(item.photos[key]))item.photos[key]=map.get(item.photos[key]);
 for(const record of [item.record,item.purchase,item.discoveryRecord])if(map.has(record?.tag))record.tag=map.get(record.tag);
 }return created;
 }catch(e){onCleanup(0,created.length);let n=0;for(const id of created){await equipmentPurchase.deleteTag(id).catch(()=>{});onCleanup(++n,created.length);}throw e;}
}
async function restoreArchivePhotos(data,archive,onProgress=()=>{},onCleanup=()=>{}){
 const refs=photoRefs(data),index=archive.meta.images;
 if(index.length!==refs.size||index.some(i=>!refs.has(i.id)))throw Error('写真の対応情報が不正です');
 const map=new Map(),created=[];
 try{
  for(const image of index){const blob=await archive.photo(image.id);const id=await equipmentPurchase.savePhoto(blob);created.push(id);map.set(image.id,id);onProgress(created.length,index.length);}
  for(const item of [...Object.values(data.owned).flat(),...data.wanted]){
   for(const key of Object.keys(item.photos||{}))if(map.has(item.photos[key]))item.photos[key]=map.get(item.photos[key]);
   for(const record of [item.record,item.purchase,item.discoveryRecord])if(map.has(record?.tag))record.tag=map.get(record.tag);
  }
  return created;
 }catch(e){onCleanup(0,created.length);let n=0;for(const id of created){await equipmentPurchase.deleteTag(id).catch(()=>{});onCleanup(++n,created.length);}throw e;}
}
function backupData(record){return {format:'CVAL-GEAR',version:1,owned:record.owned,wanted:record.wanted};}
const countOwned=data=>Object.values(data.owned).reduce((n,items)=>n+items.length,0);
const itemIdentity=(item,cat)=>item.gearId||(cat===null?item.id:JSON.stringify(['OWNED',cat,item.key]));
function itemRows(data){
 return [...Object.entries(data.owned).flatMap(([category,items])=>items.map(item=>({category,item,id:itemIdentity(item,category)}))),...data.wanted.map(item=>({category:null,item,id:itemIdentity(item,null)}))];
}
function planFileImport(current,source,mode){
 validate(backupData(current));validate(source);
 if(!['add','overwrite'].includes(mode))throw Error('取り込み方法が不正です');
 const oldRows=itemRows(current),newRows=itemRows(source);
 if(mode==='overwrite'&&!newRows.length&&oldRows.length)throw Error('空のファイルで既存の一覧を上書きすることはできません');
 const oldIds=new Set(oldRows.map(r=>r.id));
 const ownedKeys=new Map(Object.entries(current.owned).map(([cat,items])=>[cat,new Set(items.map(i=>i.key))]));
 const wantedKeys=new Set(current.wanted.map(i=>i.id).filter(Boolean));
 const fileWantedKeys=new Set();for(const item of source.wanted){if(item.id&&fileWantedKeys.has(item.id))throw Error('WANT LISTの登録キーが重複しています');if(item.id)fileWantedKeys.add(item.id);}
 const incomingIds=new Set(newRows.map(r=>r.id));
 const selected=backupData({owned:{},wanted:[]});let skipped=0,conflicts=0;
 for(const r of newRows){
  if(mode==='add'){
   if(oldIds.has(r.id)){skipped++;continue;}
   if(r.category===null?wantedKeys.has(r.item.id):ownedKeys.get(r.category)?.has(r.item.key)){conflicts++;continue;}
  }
  const item=JSON.parse(JSON.stringify(r.item));
  if(r.category===null)selected.wanted.push(item);else(selected.owned[r.category]??=[]).push(item);
 }
 const kept=mode==='add'?oldRows.length:0;
 return {mode,selected,skipped,conflicts,removed:mode==='overwrite'?oldRows.filter(r=>!incomingIds.has(r.id)).length:0,added:countOwned(selected)+selected.wanted.length,ownedAfter:(mode==='add'?countOwned(current):0)+countOwned(selected),wantedAfter:(mode==='add'?current.wanted.length:0)+selected.wanted.length,kept};
}
function applyFilePlan(current,p){
 if(p.mode==='overwrite')return {owned:p.selected.owned,wanted:p.selected.wanted};
 const owned={...current.owned};
 for(const [category,items] of Object.entries(p.selected.owned))owned[category]=[...(current.owned[category]||[]),...items];
 return {owned,wanted:[...current.wanted,...p.selected.wanted]};
}
function checkBackupImages(data,archive){
 const refs=photoRefs(data),images=archive?archive.meta.images:data.images;
 if(images===undefined)return false;
 if(!Array.isArray(images)||images.length!==refs.size)throw Error('写真の対応情報が不正です');
 const ids=new Set();
 for(const image of images){
  if(!image||!refs.has(image.id)||ids.has(image.id)||(!archive&&(!['image/png','image/jpeg','image/webp','image/gif','image/heic','image/heif','image/avif','image/bmp','image/tiff'].includes(image.type)||typeof image.base64!=='string'||!image.base64.length)))throw Error('写真の対応情報が不正です');
  ids.add(image.id);
 }
 return true;
}
function snapshotStorage(store=localStorage){
 const o=store.getItem(ownedKey),w=store.getItem(wantKey);
 const data={owned:JSON.parse(o??'{}'),wanted:JSON.parse(w??'[]')};
 validate(backupData(data));return {o,w,data};
}
function sameSnapshot(a,b){return a.o===b.o&&a.w===b.w;}
function commitFilePlan(before,next,store=localStorage){
 validate(backupData(next));
 if(!sameSnapshot(before,snapshotStorage(store)))throw Error('取り込み中に端末の記録が変わりました。ファイルを選び直してください');
 const changes=[[ownedKey,before.o,JSON.stringify(next.owned)],[wantKey,before.w,JSON.stringify(next.wanted)]].filter(([,old,value])=>old!==value);
 const written=[];
 try{
  for(const [k,old,value] of changes){store.setItem(k,value);written.push([k,old,value]);if(store.getItem(k)!==value)throw Error('保存結果を確認できません');}
 }catch(e){
  let rollbackFailed=false;
  for(const [k,old,value] of written.reverse())try{
   if(store.getItem(k)!==value){rollbackFailed=true;continue;}
   if(old===null)store.removeItem(k);else store.setItem(k,old);
   if(store.getItem(k)!==old)rollbackFailed=true;
  }catch{rollbackFailed=true;}
  if(rollbackFailed){const err=Error('保存を完了できず、一部の記録を元に戻せませんでした。保存済みバックアップから復元してください');err.preservePhotos=true;throw err;}
  throw e;
 }
}
// Photo counts are real completions; ETA is measured, not a fixed guess.
function durationLabel(seconds){
 const n=Math.max(0,Math.ceil(seconds)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;
 return h?h+'時間'+m+'分':m?m+'分'+s+'秒':s+'秒';
}
function progressEstimate(done,total,stageMs,lastCompletionMs){
 if(!Number.isFinite(total)||total<=0||done<1)return null;
 if(done>=total)return 0;
 if(done<2&&total>2)return null;
 // Measure the average observed throughput; subtract time already spent since the last completion.
 return Math.max(1,(lastCompletionMs/done*(total-done)-(stageMs-lastCompletionMs))/1000);
}
function makeTransferProgress(status){
 const panel=document.createElement('div');panel.hidden=true;
 panel.style.cssText='border:1px solid #82b1d3;border-radius:8px;padding:12px;margin-top:10px;background:#203342';
 const title=document.createElement('strong'),bar=document.createElement('progress'),numbers=document.createElement('p'),timing=document.createElement('p');
 bar.max=100;bar.style.cssText='width:100%;height:18px;display:block;margin:9px 0;accent-color:#91d6ae';bar.setAttribute('aria-label','処理の進捗');
 numbers.style.cssText='margin:6px 0;font-weight:700';timing.style.cssText='margin:6px 0;white-space:pre-line';
 panel.append(title,bar,numbers,timing);
 let started=0,stageAt=0,lastCompletionMs=0,total=null,done=0,timer=null;
 function render(){
  const now=Date.now(),stageMs=now-stageAt,elapsed=durationLabel((now-started)/1000);
  if(total!==null&&total>0){
   const percent=Math.floor(done/total*100);bar.value=percent;
   numbers.textContent=done.toLocaleString('ja-JP')+' / '+total.toLocaleString('ja-JP')+'枚（'+percent+'%）';
   const est=progressEstimate(done,total,stageMs,lastCompletionMs);timing.textContent='経過時間：'+elapsed+'\n'+(done===total?'写真の処理完了。最終処理中です。':est===null?'残り時間（目安）：計算中…':'残り時間（目安）：約'+durationLabel(est));
  }else{
   bar.removeAttribute('value');numbers.textContent='処理中…';timing.textContent='経過時間：'+elapsed+'\n残り時間（目安）：算出中';
  }
 }
 function stop(){if(timer!==null){clearInterval(timer);timer=null;}}
 function start(label,n=null){stop();started=Date.now();stage(label,n);timer=setInterval(render,1000);}
 function stage(label,n=null){panel.hidden=false;title.textContent=label;total=n;done=0;stageAt=Date.now();lastCompletionMs=0;render();}
 function update(n,t){done=n;total=t;lastCompletionMs=Date.now()-stageAt;render();}
 function end(label,success){stop();panel.hidden=false;title.textContent=label;if(success){bar.value=100;numbers.textContent='100% 完了';}else{bar.removeAttribute('value');numbers.textContent='処理中止';}timing.textContent='経過時間：'+durationLabel((Date.now()-started)/1000);}
 function hide(){stop();panel.hidden=true;}
 return {panel,start,stage,update,end,hide};
}
// Only same-individual photo references can be completed; never replace an existing photo.
function matchingPhotoIds(current,source){
 const local=new Map(itemRows(current).map(r=>[r.id,r]));
 const matched=new Set();
 const refs=item=>new Set([...Object.values(item.photos||{}),item.record?.tag,item.purchase?.tag,item.discoveryRecord?.tag].filter(v=>typeof v==='string'&&v));
 for(const row of itemRows(source)){
  const found=local.get(row.id);if(!found)continue;
  const existing=refs(found.item);
  for(const id of refs(row.item))if(existing.has(id))matched.add(id);
 }
 return matched;
}
function photoDatabase(){
 return new Promise((resolve,reject)=>{
  const q=indexedDB.open('sound-lab-equipment-tags',1);
  let settled=false;
  const timer=setTimeout(()=>finish(reject,Error('写真データベースを開けません（タイムアウト）')),15000);
  function finish(fn,v){if(settled)return;settled=true;clearTimeout(timer);fn(v);}
  q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('tags'))q.result.createObjectStore('tags');};
  q.onsuccess=()=>{if(settled){q.result.close();return;}finish(resolve,q.result);};
  q.onerror=()=>finish(reject,q.error||Error('写真データベースを開けません'));
  q.onblocked=()=>finish(reject,Error('別の画面が写真データベースを使用しています'));
 });
}
function photoTransaction(db,mode,operation,timeoutMs=60000){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('tags',mode);let request,done=false,requestError,timeout=false;
  const timer=setTimeout(()=>{timeout=true;try{tx.abort();}catch{}finish(reject,Error('写真データベースの応答がありません（60秒）'));},timeoutMs);
  function finish(fn,v){if(done)return;done=true;clearTimeout(timer);fn(v);}
  tx.oncomplete=()=>finish(resolve,request.result);
  tx.onerror=()=>{try{requestError=request?.error||tx.error||requestError;}catch{}};
  tx.onabort=()=>finish(reject,timeout?Error('写真データベースの書き込みがタイムアウトしました（60秒）'):(requestError||tx.error||Error('写真データベースの書き込みが中断されました。原因はブラウザから通知されませんでした。')));
  try{request=operation(tx.objectStore('tags'));request.onerror=()=>{requestError=request.error;};}catch(e){try{tx.abort();}catch{}finish(reject,e);}
 });
}
async function readImportPhoto(image,archive){
 let bytes;
 if(archive){
  const blob=await archive.photo(image.id,false);
  bytes=await blob.arrayBuffer();
  if(bytes.byteLength!==image.size)throw Error('写真ファイルの読み込みサイズが一致しません');
  if(image.sha256){
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   if(hash!==image.sha256)throw Error('写真ファイルの照合に失敗しました');
  }
 }else bytes=Uint8Array.from(atob(image.base64),c=>c.charCodeAt(0)).buffer;
 if(!bytes.byteLength)throw Error('空の写真データです');
 return {cvalPhotoBytes:bytes,type:image.type};
}
async function fillMissingPhotos(current,source,archive,{keys,read,save,check=()=>{},start=()=>{},progress=()=>{},pause=()=>Promise.resolve()}){
 const refs=matchingPhotoIds(current,source),images=(archive?archive.meta.images:source.images||[]).filter(i=>refs.has(i.id));
 const existing=await keys(),missing=images.filter(i=>!existing.has(i.id));
 let saved=0,skipped=images.length-missing.length,done=0;
 start(missing.length,skipped);
 for(const image of missing){
  try{
   check();
   const data=await read(image,archive);
   // Save with the original key and an add-only transaction, so another attempt does not duplicate photos.
   const inserted=await save(image.id,data);
   if(inserted)saved++;else skipped++;
   progress(++done,missing.length);
   if(done%25===0)await pause();
  }catch(e){
   const error=Error('写真 '+(done+1)+' / '+missing.length+'枚目（'+(image.size?Math.round(image.size/1024)+'KB、':'')+(e.name&&e.name!=='Error'?e.name+'：':'')+(e.message||String(e))+'）');
   error.saved=saved;error.skipped=skipped;error.remaining=missing.length-done;throw error;
  }
 }
 return {saved,skipped,remaining:0};
}
function mountBackup(){
 const params=new URLSearchParams(location.search);
 if(params.get('view')!=='my'||params.get('mode')==='shop')return;
 const anchor=document.getElementById('export-excel');if(!anchor||document.getElementById('gear-file-backup'))return;
 const box=document.createElement('details');box.id='gear-file-backup';box.style.cssText='border:1px solid #82b1d3;border-radius:10px;padding:12px;margin:12px 0;background:#243949';
 const summary=document.createElement('summary');summary.textContent='ファイルで移行・バックアップ';summary.style.cssText='font-weight:700;cursor:pointer';box.append(summary);
 const note=document.createElement('p');note.textContent='Google連携は不要です。ファイルは一度だけ選択します。機材情報の追加完了後、そのまま写真を取り込めます。写真の保存が途中で失敗しても、保存済みの写真を保持して再開できます（音源本体は対象外）。';
 const makeButton=text=>{const b=document.createElement('button');b.type='button';b.textContent=text;return b;};
 const save=makeButton('記録バックアップを保存'),withPhotos=makeButton('写真付きバックアップを保存');
 const label=document.createElement('label');label.textContent='取り込むファイル（JSON・統合Excel・写真付き .cvalbackup）';
 const input=document.createElement('input');input.type='file';input.accept='.json,.xlsx,.cvalbackup,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/octet-stream';input.style.cssText='display:block;width:100%;box-sizing:border-box;margin-top:8px';label.append(input);
 const review=document.createElement('div');review.hidden=true;
 const overview=document.createElement('p');overview.style.whiteSpace='pre-line';
 const add=makeButton('追加（既存データを残す）'),overwrite=makeButton('全件上書き（ファイルの内容に置換）'),photoOnly=makeButton('写真を追加・再開（機材情報は変更しない）');photoOnly.hidden=true;photoOnly.style.cssText='background:#365b80;border-color:#a8cde8;color:#fff';
 overwrite.style.cssText='background:#573731;border-color:#e4a89b;color:#fff';
 const warning=document.createElement('p');warning.style.cssText='font-size:.9rem;color:#ffd5c4';
 const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 review.append(overview,add,photoOnly,overwrite,warning);
 const progress=makeTransferProgress(status);box.append(note,save,withPhotos,label,review,status,progress.panel);const register=document.getElementById('my-gear-register');if(register)register.after(box);else anchor.parentElement.after(box);
 if(params.get('backup')==='1')box.open=true;
 // Retain an explicit confirmation at the top after the user chooses to refresh.
 try{const flash=sessionStorage.getItem('cval-file-transfer-result-v1');if(flash){sessionStorage.removeItem('cval-file-transfer-result-v1');box.open=true;const banner=document.createElement('p');banner.setAttribute('role','status');banner.style.cssText='background:#214b36;border:1px solid #86d6a2;border-radius:8px;color:#fff;font-weight:700;padding:12px;margin:12px 0;white-space:pre-line';banner.textContent=flash;summary.after(banner);}}catch{}
 let pending=null,pendingArchive=null,hasImages=false,readToken=0,busy=false,resultPending=false,backupSnapshot=null,previewSnapshot=null;
 // A completion stays on screen until acknowledged. The selected File/Archive remains in memory.
 const overlay=document.createElement('div');overlay.id='gear-transfer-dialog';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','gear-transfer-dialog-title');overlay.style.cssText='display:none;position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.78);padding:16px;box-sizing:border-box;align-items:center;justify-content:center';
 const modal=document.createElement('section');modal.style.cssText='width:min(100%,520px);max-height:85vh;overflow:auto;box-sizing:border-box;border:2px solid #91d6ae;border-radius:14px;background:#203342;color:#fff;padding:20px;box-shadow:0 12px 35px #0009';
 const modalTitle=document.createElement('h2');modalTitle.id='gear-transfer-dialog-title';modalTitle.style.cssText='margin:0 0 14px;font-size:1.35rem;line-height:1.45;color:#b1e7c5';
 const modalText=document.createElement('p');modalText.style.cssText='font-size:1.08rem;white-space:pre-line;line-height:1.6;margin:0 0 16px';
 const modalWork=document.createElement('div'),modalActions=document.createElement('div');modalActions.style.cssText='display:grid;gap:12px';
 modal.append(modalTitle,modalText,modalWork,modalActions);overlay.append(modal);document.body.append(overlay);
 function showTransferDialog(title,text,actions,{working=false,error=false}={}){
  resultPending=true;overlay.hidden=false;overlay.style.display='flex';modalTitle.textContent=title;modalText.textContent=text;
  modalTitle.style.color=error?'#ffd5c4':'#b1e7c5';modal.style.borderColor=error?'#e4a89b':'#91d6ae';modalActions.replaceChildren();
  modalWork.hidden=!working;
  if(working){modalWork.append(status,progress.panel);}
  for(const action of actions){const button=makeButton(action.label);button.style.cssText='display:block;width:100%;padding:14px 12px;font-size:1.05rem;font-weight:700;border-radius:9px;background:'+(action.primary?'#365b80':'#34271c')+';color:#fff;border:1px solid #a8cde8;white-space:normal';button.onclick=action.run;modalActions.append(button);}
  // Keep the underlying stale list inaccessible until it is refreshed on explicit acknowledgement.
  document.body.style.overflow='hidden';
  for(const child of Array.from(document.body.children)){if(child!==overlay)child.inert=true;}
  modalActions.children[0]?.focus?.();
  buttons();
 }
 const returnToList=()=>location.reload();
 function rememberResult(text){try{sessionStorage.setItem('cval-file-transfer-result-v1',text);}catch{}}

 function buttons(){save.disabled=withPhotos.disabled=input.disabled=busy||resultPending;add.disabled=overwrite.disabled=photoOnly.disabled=true;if(!pending||!previewSnapshot||busy||resultPending)return;
  const p=planFileImport(previewSnapshot.data,pending,'add');
  add.disabled=!p.added;add.textContent=hasImages?'機材情報を追加（既存データを残す）':'追加（既存データを残す）';photoOnly.hidden=!hasImages;photoOnly.disabled=!hasImages||!matchingPhotoIds(previewSnapshot.data,pending).size;
  const currentCount=countOwned(previewSnapshot.data)+previewSnapshot.data.wanted.length;
  const total=countOwned(pending)+pending.wanted.length;
  overwrite.disabled=(currentCount>0&&(!backupSnapshot||!sameSnapshot(backupSnapshot,previewSnapshot)))||(!total&&currentCount>0);
  warning.textContent=currentCount&&!backupSnapshot?'上書きする場合は、先に上の「記録バックアップを保存」を押し、ファイルを保管してください。':currentCount&&(!sameSnapshot(backupSnapshot,previewSnapshot))?'端末の内容が変わりました。上書き前に改めてバックアップを保存してください。':'全件上書きではファイルに含まれない端末の記録が一覧から外れます。';
 }
 function draw(){
  if(!pending){review.hidden=true;buttons();return;}
  previewSnapshot=snapshotStorage();
  const current=previewSnapshot.data,p=planFileImport(current,pending,'add');
  const after=countOwned(pending)+pending.wanted.length,old=countOwned(current)+current.wanted.length;
  const photoCount=hasImages?photoRefs(p.selected).size:0;const matchingCount=hasImages?matchingPhotoIds(current,pending).size:0;
  const incomingIds=new Set(itemRows(pending).map(x=>x.id));const gone=itemRows(current).filter(r=>!incomingIds.has(r.id)).length;
  overview.textContent='この端末：MY GEAR '+countOwned(current)+'台／WANT LIST '+current.wanted.length+'件\nファイル：MY GEAR '+countOwned(pending)+'台／WANT LIST '+pending.wanted.length+'件'+(hasImages?'（写真本体 '+photoRefs(pending).size+'枚）':'（写真本体なし）')+'\n追加：'+p.added+'件（登録済み '+p.skipped+'件・個体キー競合 '+p.conflicts+'件は追加しません）'+(hasImages?'\n写真：機材情報を先に追加し、完了画面から写真へ進みます（ファイルは一度だけ選択）\n機材を追加した後に取り込める写真：'+photoCount+'枚\n登録済み機材の写真補完対象：'+matchingCount+'枚（保存済みの写真は取り込みません）'+(matchingCount?'\n写真取り込みの時間：1枚0.3秒なら約'+durationLabel(matchingCount*0.3)+'、1枚1秒なら約'+durationLabel(matchingCount)+'。開始後に残り時間を実測します。':''):'')+'\n追加後：MY GEAR '+p.ownedAfter+'台／WANT LIST '+p.wantedAfter+'件\n全件上書き後：'+after+'件（現在の'+old+'件のうち、ファイルにない'+gone+'件は一覧から外れます）';
  review.hidden=false;buttons();
 }
 const downloadBackup=async(includePhotos)=>{if(busy||resultPending)return;busy=true;buttons();status.textContent='バックアップを作成しています。完了するまで画面を閉じないでください。';progress.start('バックアップの準備');progress.panel.scrollIntoView?.({block:'nearest'});try{
  const snapshot=snapshotStorage(),data={...backupData(snapshot.data),createdAt:new Date().toISOString()};let archive=null;
  if(includePhotos){
   progress.stage('写真をバックアップ中',photoRefs(data).size);
   const originals=[...Object.values(data.owned).flat(),...data.wanted].some(item=>Object.keys(item.photos||{}).some(k=>/^original[1-9][0-9]{0,3}$/.test(k)));
   if(!originals){try{data.images=await packPhotos(data,progress.update);}catch(e){if(!e.message.includes('48MB')||!window.CvalPhotoArchive)throw e;archive=true;}}
   else archive=true;
  }
  let blob,extension;
  if(archive){progress.stage('写真をバックアップ中（大容量形式）',photoRefs(data).size);blob=await CvalPhotoArchive.build({kind:'gear-backup',data},[...photoRefs(data)],equipmentPurchase.readTag,progress.update);extension='.cvalbackup';}
  else{progress.stage('ファイルを作成中');blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});extension='.json';}
  progress.stage('ファイルを保存する準備');
  if(!sameSnapshot(snapshot,snapshotStorage()))throw Error('バックアップ作成中に記録が変更されました。もう一度保存してください');
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='CVAL-GEAR-backup-'+new Date().toISOString().slice(0,10)+extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  backupSnapshot=snapshot;progress.end('バックアップ作成完了',true);status.textContent='バックアップを作成しました。端末に保存されたファイルを確認してください。';
 }catch(e){progress.end('バックアップ失敗',false);status.textContent='バックアップ失敗：'+e.message;}finally{busy=false;try{draw();}catch(e){pending=null;review.hidden=true;buttons();status.textContent='記録確認失敗：'+e.message;}}};
 save.onclick=()=>downloadBackup(false);withPhotos.onclick=()=>downloadBackup(true);
 input.onchange=async()=>{if(busy||resultPending)return;const token=++readToken;pending=null;pendingArchive=null;hasImages=false;review.hidden=true;progress.hide();buttons();try{
  const file=input.files[0];if(!file)return;let data,archive=null;status.textContent='ファイルを確認中… ('+(file.size/1048576).toFixed(1)+' MB)';progress.start('ファイルを確認中');
  if(/\.cvalbackup$/i.test(file.name)){archive=await CvalPhotoArchive.open(file,'gear-backup');data=archive.meta.data;}
  else{if(file.size>72*1024*1024)throw Error('ファイルが大きすぎます');data=/\.xlsx$/i.test(file.name)?fromTables(await readWorkbook(file)):JSON.parse(await file.text());}
  if(data.importKind)throw Error('バックアップ用ファイルを選択してください');
  const count=validate(data),images=checkBackupImages(data,archive);
  if(token!==readToken)return;pending=data;pendingArchive=archive;hasImages=images;draw();progress.hide();status.textContent=count+'件の記録を確認しました。取り込み方法を選んでください。';
 }catch(e){if(token===readToken){pending=null;review.hidden=true;progress.hide();buttons();status.textContent='読み込み失敗：'+e.message;}}};
 async function importFile(mode){
  if(!pending||busy||resultPending||!previewSnapshot)return;
  const before=previewSnapshot;let created=[],committed=false,preservePhotos=false;
  try{
   if(!sameSnapshot(before,snapshotStorage())){draw();throw Error('端末の記録が変わりました。確認し直してください');}
   const p=planFileImport(before.data,pending,mode),currentCount=countOwned(before.data)+before.data.wanted.length;
   if(mode==='add'&&!p.added)return;
   if(mode==='overwrite'&&currentCount){
    if(!backupSnapshot||!sameSnapshot(backupSnapshot,before))throw Error('先に現在のバックアップを保存してください');
    if(!confirm('全件上書きしますか？\nMY GEAR '+p.ownedAfter+'台／WANT LIST '+p.wantedAfter+'件になります。\nファイルにない '+p.removed+'件は現在の一覧から外れます。\nバックアップファイルを保存したことを確認してから実行してください。'))return;
   }else if(!confirm(mode==='add'?p.added+'件を追加しますか？ 既存の記録は変更しません。'+(hasImages?' 写真はこのまま続けて取り込めます。ファイルをもう一度選ぶ必要はありません。':''):'ファイルの記録を復元しますか？'))return;
   busy=true;buttons();status.textContent='写真・機材を取り込んでいます。完了するまで画面を閉じないでください。';progress.start('取り込みの準備');progress.panel.scrollIntoView?.({block:'nearest'});
   const cleanupProgress=(n,total)=>{if(n===0){status.textContent='取り込みを中止し、今回保存した写真を片付けています。';progress.stage('取り込みの取り消し処理中',total);}else progress.update(n,total);};
   if(hasImages&&mode!=='add'){const refs=photoRefs(p.selected);progress.stage('写真を取り込み中',refs.size);
    if(pendingArchive){const filtered={meta:{images:pendingArchive.meta.images.filter(i=>refs.has(i.id))},photo:id=>pendingArchive.photo(id)};created=await restoreArchivePhotos(p.selected,filtered,progress.update,cleanupProgress);}
    else{p.selected.images=pending.images.filter(image=>refs.has(image.id));created=await restorePhotos(p.selected,progress.update,cleanupProgress);}
   }
   progress.stage('機材情報を保存中');const next=applyFilePlan(before.data,p);commitFilePlan(before,next);committed=true;progress.end('取り込み完了',true);
   const continuePhotos=mode==='add'&&hasImages&&matchingPhotoIds(next,pending).size>0;
   const result=(mode==='add'?'機材情報の追加完了':'全件上書き完了')+'\nMY GEAR '+countOwned(next)+'台 ／ WANT LIST '+next.wanted.length+'件'+(mode==='add'?'\n今回追加：機材 '+countOwned(p.selected)+'台 ／ WANT LIST '+p.selected.wanted.length+'件':'（写真 '+created.length+'枚）');
   status.textContent=result;rememberResult(result+(continuePhotos?'\n写真はまだ取り込んでいません。':''));
   review.hidden=true;
   const actions=[];
   if(continuePhotos){
    // No reload and no file reselection: rebase the photo stage on the records just committed.
    previewSnapshot=snapshotStorage();
    actions.push({label:'続けて写真を取り込む',primary:true,run:importPhotosOnly},{label:'一覧に戻る（写真は後から）',run:returnToList});
   }else{pending=null;pendingArchive=null;input.value='';actions.push({label:'一覧に戻る',primary:true,run:returnToList});}
   showTransferDialog('✓ '+(mode==='add'?'機材情報の追加が完了しました':'全件上書きが完了しました'),result+(continuePhotos?'\n\n写真はまだ取り込んでいません。このまま次へ進めます。\nファイルを再選択する必要はありません。':''),actions);
  }catch(e){preservePhotos=Boolean(e.preservePhotos);if(!committed&&!preservePhotos&&created.length){progress.stage('取り込みの取り消し処理中',created.length);let n=0;for(const id of created){await equipmentPurchase.deleteTag(id).catch(()=>{});progress.update(++n,created.length);}}if(busy)progress.end(committed?'機材情報の保存完了':'取り込み中止',committed);status.textContent=(committed?'保存後の確認：':'取り込み中止：')+e.message;}
  finally{busy=false;buttons();}
 }
 async function importPhotosOnly(){
  if(!pending||!hasImages||busy||!previewSnapshot)return;
  const source=pending,archive=pendingArchive;let db=null,started=false;
  try{
   const before=snapshotStorage();if(!sameSnapshot(before,previewSnapshot)){draw();throw Error('端末の記録が変わりました。確認し直してください');}
   const refs=matchingPhotoIds(before.data,source);if(!refs.size)throw Error('先に機材情報を追加してください');
   busy=true;buttons();started=true;progress.start('保存済みの写真を確認中');
   status.textContent='写真を確認しています。機材情報は変更しません。';showTransferDialog('写真を取り込んでいます','選択済みファイルを使用しています。完了まで画面を閉じないでください。',[],{working:true});
   db=await photoDatabase();
   const result=await fillMissingPhotos(before.data,source,archive,{
    keys:async()=>new Set(await photoTransaction(db,'readonly',s=>s.getAllKeys())),
    read:readImportPhoto,
    async save(id,data){
     try{await photoTransaction(db,'readwrite',s=>s.add(data,id));return true;}
     catch(e){if(e.name==='ConstraintError'&&await photoTransaction(db,'readonly',s=>s.getKey(id))!==undefined)return false;throw e;}
    },
    check:()=>{if(localStorage.getItem(ownedKey)!==before.o||localStorage.getItem(wantKey)!==before.w)throw Error('端末の機材情報が変わりました。再確認してください');},
    start:(total,already)=>{status.textContent='保存済み '+already+'枚／未保存 '+total+'枚。写真を取り込んでいます。';progress.stage('写真を取り込み中',total);},
    progress:progress.update,
    pause:()=>new Promise(r=>setTimeout(r,10))
   });
   progress.end('写真の取り込み完了',true);
   const resultText='写真の取り込み完了：新規 '+result.saved+'枚／保存済み '+result.skipped+'枚。機材情報は変更していません。';
   status.textContent=resultText;rememberResult(resultText);pending=null;pendingArchive=null;input.value='';review.hidden=true;showTransferDialog('✓ 写真の取り込みが完了しました',resultText,[{label:'一覧に戻る',primary:true,run:returnToList}]);
  }catch(e){
   if(started)progress.end('写真の取り込みを中断',false);
   status.textContent='写真の取り込み中断：'+e.message+(Number.isInteger(e.saved)?'\n今回保存できた写真：'+e.saved+'枚。保存済み写真は残っています。':'');
   if(started||resultPending){
    rememberResult(status.textContent+'\n機材情報と保存済み写真は保持しています。');
    showTransferDialog('写真の取り込みを中断しました',status.textContent+'\n機材情報は変更されません。', [{label:'同じファイルから写真を再開',primary:true,run:importPhotosOnly},{label:'一覧に戻る（続きは後から）',run:returnToList}],{error:true});
   }
  }finally{if(db)db.close();busy=false;buttons();}
 }
 add.onclick=()=>importFile('add');photoOnly.onclick=importPhotosOnly;overwrite.onclick=()=>importFile('overwrite');
}
if(document.readyState!=='complete'&&!document.getElementById('my-gear-register'))document.addEventListener('DOMContentLoaded',mountBackup,{once:true});else mountBackup();
// Add a prepared Apple Notes file without replacing any existing gear or WANT LIST.
const noteImportCategories=new Set(['cd','dvd','lp','dac','preamp','power','integrated','speaker','compo','opamp','other']);
function validateNoteImport(data,archive=null){
 const count=validate(data);
 if(data.importKind!=='apple-notes'||data.wanted.length||count<1||count>1000||!Array.isArray(archive?archive.meta.images:data.images))throw Error('メモ一括登録用ファイルではありません');
 const refs=photoRefs(data),images=new Set();
 for(const [category,items] of Object.entries(data.owned)){
  if(!noteImportCategories.has(category))throw Error('機器の種類が不正です');
  for(const item of items){
   if(!item.brand.trim()||!item.model.trim()||!/^apple-note-[0-9a-f]{32}$/.test(item.gearId)||item.noteImport?.source!=='apple-notes')throw Error('元メモの識別情報が不正です');
   if(!item.photos||typeof item.photos!=='object'||Array.isArray(item.photos)||Object.keys(item.photos).some(k=>!/^note[1-9][0-9]{0,3}$/.test(k)&&!(archive&&/^original[1-9][0-9]{0,3}$/.test(k)&&item.photos['note'+k.slice(8)])))throw Error('写真の情報が不正です');
   if(!item.purchase||!Array.isArray(item.purchase.events)||!item.purchase.events.length)throw Error('購入情報が不正です');
  }
 }
 for(const image of (archive?archive.meta.images:data.images)){
  if(!image||typeof image.id!=='string'||!refs.has(image.id)||images.has(image.id)||(!archive&&(image.type!=='image/jpeg'||typeof image.base64!=='string'||!image.base64.length)))throw Error('写真の情報が不正です');
  images.add(image.id);
 }
 if(images.size!==refs.size)throw Error('写真が不足しています');
 return count;
}
function mountNoteImport({canImport=()=>true,onCommit=()=>{}}={}){
 const anchor=document.getElementById('gear-transfer');
 if(!anchor||document.getElementById('gear-note-import'))return;
 const box=document.createElement('details');box.id='gear-note-import';
 const summary=document.createElement('summary');summary.textContent='メモから写真付き一括登録';
 box.style.cssText='border:2px solid #82b1d3;background:#243949;border-radius:8px;padding:12px;color:var(--text,#f4eee4)';
 summary.style.cssText='font-weight:700;font-size:1.1rem;color:#e0f1ff;cursor:pointer';
 const help=document.createElement('p');help.textContent='メモから作った登録用JSONファイルを選んでください。機材情報と写真をまとめて登録します。既存データは上書きしません。';
 const input=document.createElement('input');input.type='file';input.accept='.json,.cvalgear,application/json,application/octet-stream';input.setAttribute('aria-label','メモ登録用JSONファイル');
 const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const review=document.createElement('div');review.hidden=true;
 const countLabel=document.createElement('p');countLabel.style.fontWeight='bold';
 const relevant=document.createElement('div');
 const standard=document.createElement('details');const stdTitle=document.createElement('summary');standard.append(stdTitle);
 const itemsList=document.createElement('div');standard.append(itemsList);
 const confirmButton=document.createElement('button');confirmButton.type='button';confirmButton.disabled=true;confirmButton.textContent='選択した機材を一括登録';
 const selectReviews=document.createElement('button');selectReviews.type='button';selectReviews.textContent='要確認以外を選択';
 const reviewInfo=document.createElement('p');reviewInfo.textContent='所有・型番・重複・売却について確認が必要なメモは最初は選択していません。必要な機材だけチェックしてください。';
 review.append(countLabel,reviewInfo,selectReviews,relevant,standard,confirmButton);
 const inputLabel=document.createElement('label');inputLabel.textContent='写真付きメモ登録ファイル（.json / .cvalgear）';inputLabel.style.cssText='display:block;font-weight:700';input.style.cssText='display:block;width:100%;box-sizing:border-box;margin-top:8px';inputLabel.append(input);
 box.append(summary,help,inputLabel,status,review);anchor.before(box);
 if(new URLSearchParams(location.search).get('import')==='notes')box.open=true;
 let pending=null,noteArchive=null,rows=[],token=0,busy=false;
 const ownedRaw=()=>localStorage.getItem(ownedKey);
 function readOwned(raw=ownedRaw()){
  const current=raw===null?{}:JSON.parse(raw);
  if(!current||typeof current!=='object'||Array.isArray(current)||Object.entries(current).some(([key,list])=>['__proto__','prototype','constructor'].includes(key)||!Array.isArray(list)||list.some(i=>!i||typeof i!=='object')))throw Error('既存の機材データが読み込めません');
  return current;
 }
 function readWants(){
  const value=JSON.parse(localStorage.getItem(wantKey)||'[]');
  if(!Array.isArray(value))throw Error('既存のWANT LISTが読み込めません');
  return value;
 }
 const normalize=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3000-\u9fffα]/g,'');
 const matching=(item,other)=>normalize(item.brand)===normalize(other.brand)&&normalize(item.model)===normalize(other.model);
 function already(item,category,owned,wants){
  return Object.entries(owned).some(([key,list])=>list.some(e=>e.gearId===item.gearId||(key===category&&e.key===item.key)))||wants.some(e=>e?.gearId===item.gearId||e?.id===item.gearId);
 }
 function updateCount(){
  const selection=rows.filter(r=>r.check.checked&&!r.check.disabled);
  const photos=selection.reduce((total,r)=>total+Object.keys(r.item.photos).filter(k=>!k.startsWith("original")).length,0);
  countLabel.textContent=selection.length+'件を追加・写真'+photos+'枚';
  confirmButton.disabled=busy||!selection.length;
  confirmButton.textContent=selection.length+'件をMY GEARに一括登録';
 }
 const currency=value=>value==null?'未確認':Number(value).toLocaleString('ja-JP')+'円';
 function draw(data){
  const owned=readOwned(),wants=readWants(),existing=Object.values(owned).flat();
  rows=[];relevant.replaceChildren();itemsList.replaceChildren();
  let flagged=0,skipped=0,normal=0;
  for(const [category,items] of Object.entries(data.owned))for(const item of items){
   const duplicate=already(item,category,owned,wants);
   const same=existing.some(other=>matching(item,other));
   const flaggedRow=Boolean(item.noteImport.review||same||duplicate);
   const line=document.createElement('label');line.style.cssText='display:block;padding:10px 0;border-bottom:1px solid #8e7c6255;overflow-wrap:anywhere';
   const check=document.createElement('input');check.type='checkbox';check.checked=!flaggedRow;check.disabled=duplicate;
   const name=document.createElement('strong');name.textContent=item.brand+' '+item.model+'　'+currency(item.purchase.basePrice)+(item.purchase.listPrice==null?'':'（定価'+currency(item.purchase.listPrice)+'）');
   const desc=document.createElement('small');desc.style.display='block';
   desc.textContent=[item.noteImport.sourceTitle,'写真'+Object.keys(item.photos).filter(k=>!k.startsWith('original')).length+'枚',duplicate?'登録済みのため追加しません':same?'同じ機種が登録済み。別個体の場合のみチェック':item.noteImport.reason||''].filter(Boolean).join(' · ');
   line.append(check,' ',name,desc);check.addEventListener('change',updateCount);
   (flaggedRow?relevant:itemsList).append(line);
   rows.push({category,item,check,flagged:flaggedRow});
   if(flaggedRow)flagged++;else normal++;if(duplicate)skipped++;
  }
  reviewInfo.textContent='要確認 '+(flagged-skipped)+'件・登録済み '+skipped+'件。要確認は最初は選択していません。';
  stdTitle.textContent='通常の登録候補（'+normal+'件）';
  relevant.hidden=!flagged;standard.hidden=!normal;selectReviews.hidden=!flagged;
  review.hidden=false;updateCount();
 }
 selectReviews.onclick=()=>{for(const r of rows)r.check.checked=!r.flagged&&!r.check.disabled;updateCount();};
 async function readNoteFile(file,{redirected=false}={}){
  if(busy){box.open=true;box.scrollIntoView({block:'start'});return;}
  box.open=true;if(redirected){anchor.open=false;box.scrollIntoView({block:'start'});}
  const currentToken=++token;pending=null;noteArchive=null;review.hidden=true;confirmButton.disabled=true;
  try{
   if(!file){status.textContent='';return;}
   status.textContent='登録候補を読み込んでいます…';
   let data,archive=null;
   if(/\.cvalgear$/i.test(file.name)){archive=await CvalPhotoArchive.open(file,'note-registration');data=archive.meta.data;}
   else{if(file.size>72*1024*1024)throw Error('ファイルが大きすぎます（72MBまで）');data=JSON.parse(await file.text());}
   const count=validateNoteImport(data,archive);
   if(currentToken!==token)return;
   pending=data;noteArchive=archive;draw(data);status.textContent=count+'件の登録候補と'+(archive?archive.meta.images.length:data.images.length)+'枚の写真を読み込みました。';
  }catch(e){if(currentToken===token){pending=null;review.hidden=true;status.textContent='読み込み失敗：'+e.message;}}
 }
 input.onchange=()=>readNoteFile(input.files[0]);
 confirmButton.onclick=async()=>{
  if(!pending||busy||!canImport())return;
  const chosen=rows.filter(r=>r.check.checked&&!r.check.disabled);if(!chosen.length)return;
  busy=true;input.disabled=true;selectReviews.disabled=true;for(const row of rows)row.check.disabled=true;confirmButton.disabled=true;
  let created=[],committed=false;
  try{
   const raw=ownedRaw(),current=readOwned(raw),wants=readWants();
   if(chosen.some(r=>already(r.item,r.category,current,wants)))throw Error('登録済みの機材が見つかりました。もう一度ファイルを選んでください');
   const selected={format:'CVAL-GEAR',version:1,owned:{},wanted:[],images:[]};
   const stamp=new Date().toISOString();
   for(const {category,item} of chosen){
    const clone=JSON.parse(JSON.stringify(item));clone.registeredAt=stamp;
    (selected.owned[category]||=[]).push(clone);
   }
   const refs=photoRefs(selected);
   status.textContent='写真と機材を保存しています…画面を閉じずにお待ちください。';
   if(noteArchive){
    const filtered={meta:{images:noteArchive.meta.images.filter(i=>refs.has(i.id))},photo:id=>noteArchive.photo(id)};
    created=await restoreArchivePhotos(selected,filtered);
   }else{selected.images=pending.images.filter(image=>refs.has(image.id));created=await restorePhotos(selected);}
   if(ownedRaw()!==raw||!canImport()||chosen.some(r=>already(r.item,r.category,current,readWants())))throw Error('登録中に既存データが変更されました。再度お試しください');
   const next={...current};for(const [category,list] of Object.entries(selected.owned))next[category]=[...(current[category]||[]),...list];
   const encoded=JSON.stringify(next);
   localStorage.setItem(ownedKey,encoded);committed=true;
   if(ownedRaw()!==encoded)throw Error('保存した機材を確認できませんでした。再読み込みして確認してください');
   const entries=Object.values(selected.owned).flat();
   status.textContent=entries.length+'件の機材と'+created.length+'枚の写真をMY GEARに登録しました。';
   pending=null;review.hidden=true;input.value='';
   try{onCommit(next,entries);}catch{status.textContent+=' 一覧はページを再読み込みして確認してください。';}
  }catch(e){
   if(!committed){for(const id of created)await equipmentPurchase.deleteTag(id).catch(()=>{});status.textContent='登録中止：'+e.message+'（既存データは変更していません）';}
   else{pending=null;review.hidden=true;status.textContent=e.message;}
  }finally{
   busy=false;input.disabled=false;selectReviews.disabled=false;
   if(pending){try{draw(pending);}catch{review.hidden=true;pending=null;}}
  }
 };
 return readNoteFile;
}

globalThis.CvalGearWorkbook=Object.freeze({tables,validate,fromTables,readWorkbook,mountNoteImport,validateNoteImport,planFileImport,applyFilePlan,snapshotStorage,commitFilePlan,checkBackupImages,progressEstimate,durationLabel,matchingPhotoIds,fillMissingPhotos,readImportPhoto});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
