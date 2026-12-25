/* Independent repair classification. No inference from purchase condition, video numbers or repair history. */
(function(){
'use strict';
const labels=Object.freeze({repaired:['修理済み','Repaired'],unrepaired:['未修理','Not repaired'],repairing:['修理途中','In progress'],unnecessary:['修理不要','No repair needed'],unknown:['不明','Unknown']});
const valid=v=>typeof v==='string'&&Object.hasOwn(labels,v);
const value=item=>valid(item?.repairStatus?.value)?item.repairStatus.value:valid(item?.repairStatus)?item.repairStatus:'unknown';
const label=(item,tr=(ja)=>ja)=>tr(...labels[value(item)]);
function validate(doc){
 if(doc?.format!=='CVAL-REPAIR-STATUS'||doc.version!==1||!Array.isArray(doc.entries)||doc.entries.length>10000)throw Error('修理状況補完用のJSONではありません');
 const ids=new Set();
 for(const e of doc.entries){
  if(!e||typeof e.gearId!=='string'||!/^apple-note-[0-9a-f]{32}$/.test(e.gearId)||ids.has(e.gearId)||typeof e.sourceTitle!=='string'||!e.sourceTitle.trim()||!valid(e.status)||e.status==='unknown'||typeof e.evidence!=='string'||!e.evidence.trim()||e.evidence.length>500)throw Error('修理状況または元メモの識別情報が不正です');
  ids.add(e.gearId);
 }
 return doc;
}
function plan(owned,doc){
 validate(doc);
 if(!owned||typeof owned!=='object'||Array.isArray(owned)||Object.values(owned).some(list=>!Array.isArray(list)))throw Error('既存機材を読み込めません');
 const byId=new Map();
 for(const [category,items] of Object.entries(owned))for(const item of items){
  if(!item||typeof item!=='object')throw Error('既存機材情報が不正です');
  if(!item.gearId)continue;
  if(byId.has(item.gearId))byId.set(item.gearId,null);
  else byId.set(item.gearId,{category,item});
 }
 const changes=[],missing=[],kept=[];
 for(const e of doc.entries){
  const match=byId.get(e.gearId);
  if(!match||match.item.noteImport?.source!=='apple-notes'||match.item.noteImport.sourceTitle!==e.sourceTitle){missing.push(e);continue;}
  if(Object.hasOwn(match.item,'repairStatus')){kept.push(e);continue;}
  changes.push({...match,entry:e});
 }
 return {changes,missing,kept};
}
function apply(owned,doc){
 const result=plan(owned,doc), byId=new Map(result.changes.map(r=>[r.item.gearId,r.entry]));
 const next=Object.fromEntries(Object.entries(owned).map(([key,list])=>[key,list.map(item=>{
  const entry=byId.get(item.gearId);
  return entry?{...item,repairStatus:{value:entry.status,source:'apple-notes',evidence:entry.evidence}}:item;
 })]));
 return {...result,next};
}
function select(current,tr=(ja)=>ja,includeAll=false){
 const sel=document.createElement('select');
 if(includeAll)sel.append(new Option(tr('すべての修理状況','All repair statuses'),''));
 for(const [key,words] of Object.entries(labels))sel.append(new Option(tr(...words),key));
 sel.value=current;return sel;
}
function mount({anchor,readOwned,save,tr=(ja)=>ja}){
 if(!anchor)return;
 const box=document.createElement('details');box.id='gear-repair-supplement';box.style.cssText='border:1px solid #82b1d3;border-radius:8px;padding:12px';
 const title=document.createElement('summary');title.textContent=tr('登録済み機材の修理状況を一括補完','Fill repair statuses for registered equipment');title.style.cssText='font-weight:700;color:#d6e9ff';
 const help=document.createElement('p');help.textContent=tr('修理状況補完用JSONを選択してください。既存の個体IDと元メモ名が一致する機材のみ、未設定の修理状況を追加します。機材の新規登録・写真・価格・修理履歴の変更は行いません。','Choose the repair-status JSON. Only missing statuses of matching registered notes will be filled. No equipment, photos, prices or history are changed.');
 const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.setAttribute('aria-label',tr('修理状況補完用JSON','Repair status JSON'));
 const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const confirm=document.createElement('button');confirm.type='button';confirm.disabled=true;confirm.hidden=true;
 const preview=document.createElement('details');preview.hidden=true;
 box.append(title,help,input,status,confirm,preview);anchor.append(box);
 if(new URLSearchParams(location.search).get('repair')==='1')box.open=true;
 let pending=null,request=0,expected='';
 const fingerprint=p=>JSON.stringify(p.changes.map(r=>[r.entry.gearId,r.entry.status]));
 function draw(p){
  expected=fingerprint(p);
  status.textContent=tr('補完対象 '+p.changes.length+'件・設定済み '+p.kept.length+'件（保持）・該当する登録なし '+p.missing.length+'件（追加しません）','To fill: '+p.changes.length+' · kept: '+p.kept.length+' · unmatched: '+p.missing.length);
  confirm.textContent=tr(p.changes.length+'件の修理状況を補完する','Fill '+p.changes.length+' repair statuses');
  confirm.hidden=!p.changes.length;confirm.disabled=!p.changes.length;
  preview.replaceChildren();preview.hidden=!p.changes.length;
  const summary=document.createElement('summary');summary.textContent=tr('補完する機材と根拠を確認','Review equipment and evidence');preview.append(summary);
  for(const r of p.changes){const row=document.createElement('p');row.textContent=r.item.brand+' '+r.item.model+' — '+tr(...labels[r.entry.status])+'：'+r.entry.evidence;preview.append(row);}
 }
 input.onchange=async()=>{
  const token=++request;pending=null;confirm.disabled=true;confirm.hidden=true;preview.hidden=true;
  try{const file=input.files[0];if(!file){status.textContent='';return;}if(file.size>2*1024*1024)throw Error('ファイルが大きすぎます（補完用JSONを選択してください）');
   status.textContent=tr('照合中…','Matching…');
   const doc=validate(JSON.parse(await file.text()));if(token!==request)return;
   const p=plan(readOwned(),doc);pending=doc;draw(p);
  }catch(e){if(token===request)status.textContent=tr('読み込み失敗：','Could not read: ')+e.message;}
 };
 confirm.onclick=()=>{
  if(!pending)return;confirm.disabled=true;
  try{const result=apply(readOwned(),pending);
   if(fingerprint(result)!==expected){draw(result);status.textContent+=tr('。登録内容が変わったため、再確認してください。','. Records changed; review again.');return;}
   if(!result.changes.length){draw(result);return;}
   save(result.next);
   status.textContent=tr(result.changes.length+'件の修理状況を補完しました。機材・写真・価格・修理履歴はそのままです。','Filled '+result.changes.length+' statuses. Equipment, photos, prices and histories were preserved.');
   status.style.cssText='font-weight:700;color:#a5ebbd';pending=null;input.value='';preview.hidden=true;confirm.hidden=true;
  }catch(e){status.textContent=tr('補完できませんでした：','Could not update: ')+e.message;confirm.disabled=false;}
 };
}
globalThis.CvalGearRepairStatus=Object.freeze({labels,value,label,select,validate,plan,apply,mount});
})();
