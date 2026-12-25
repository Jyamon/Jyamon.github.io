/* Add original note attachments to registered individual gear, never replace an existing photo. */
(function(){
'use strict';
const labels=Object.freeze({equipment:['機材外観','Equipment exterior'],purchase:['購入記録','Purchase records'],repair:['修理関連画像','Repair-related images'],reference:['製品資料','Reference materials'],unknown:['要確認','Unclassified']});
const validSlot=v=>typeof v==='string'&&/^note[1-9][0-9]{0,3}$/.test(v);
const originalSlot=slot=>'original'+slot.slice(4);
const validCrop=c=>Array.isArray(c)&&c.length===4&&c.every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1)&&c[2]>=.02&&c[3]>=.02&&c[0]+c[2]<=1.000001&&c[1]+c[3]<=1.000001;
function validate(meta){
 if(!Array.isArray(meta.entries)||!meta.entries.length||meta.entries.length>10000)throw Error('元メモの情報が不正です');
 const ids=new Set(),images=new Set(meta.images.map(i=>i.id)),used=new Set();
 for(const entry of meta.entries){
  if(!entry||!/^apple-note-[0-9a-f]{32}$/.test(entry.gearId)||ids.has(entry.gearId)||typeof entry.sourceTitle!=='string'||!entry.sourceTitle.trim()||!Array.isArray(entry.photos)||!entry.photos.length)throw Error('元メモの識別情報が不正です');
  ids.add(entry.gearId);
  const slots=new Set();
  for(const p of entry.photos){
   if(!validSlot(p.slot)||slots.has(p.slot)||!Object.hasOwn(labels,p.category)||!images.has(p.originalId)||p.originalId!==entry.gearId+'-original-'+p.slot.slice(4)||used.has(p.originalId)||!/^([a-f0-9]{64})$/.test(p.previewSha256)||('crop' in p&&!validCrop(p.crop)))throw Error('写真の対応情報が不正です');
   used.add(p.originalId);slots.add(p.slot);
  }
  if(entry.representative!=null&&!slots.has(entry.representative))throw Error('代表写真が不正です');
 }
 if(used.size!==images.size||meta.images.some(i=>!i.sha256))throw Error('元画像の索引が不正です');
 return meta;
}
async function plan(owned,meta,read=equipmentPurchase.readTag){
 validate(meta);
 const byId=new Map();
 for(const [cat,items] of Object.entries(owned))for(const item of items){if(!item?.gearId)continue;byId.set(item.gearId,byId.has(item.gearId)?null:{cat,item});}
 const changes=[],missing=[],kept=[],mismatch=[];
 for(const entry of meta.entries){
  const found=byId.get(entry.gearId);
  if(!found||found.item.noteImport?.source!=='apple-notes'||found.item.noteImport.sourceTitle!==entry.sourceTitle){missing.push(entry);continue;}
  const photos=[];
  for(const p of entry.photos){
   const prior=found.item.photos?.[p.slot];
   if(found.item.photos?.[originalSlot(p.slot)]){kept.push(p);continue;}
   if(!prior){mismatch.push(p);continue;}
   const b=await read(prior);
   if(!b||await CvalPhotoArchive.sha(b)!==p.previewSha256){mismatch.push(p);continue;}
   photos.push(p);
  }
  if(photos.length)changes.push({...found,entry,photos});
 }
 return {changes,missing,kept,mismatch};
}
async function apply(owned,p,archive,{savePhoto=equipmentPurchase.savePhoto,readPhoto=equipmentPurchase.readTag,remove=equipmentPurchase.deleteTag,onProgress=()=>{}}={}){
 const replacements=new Map(),created=[];
 const total=p.changes.reduce((n,r)=>n+r.photos.length,0);
 try{
  for(const r of p.changes){
   const refs={...r.item.photos},previous=r.item.photoPresentation||{},categories={...previous.categories},crops={...previous.crops};
   for(const ph of r.photos){
    const b=await archive.photo(ph.originalId);
    const id=await savePhoto(b);created.push(id);
    const check=await readPhoto(id);
    if(!check||check.size!==b.size||await CvalPhotoArchive.sha(check)!==await CvalPhotoArchive.sha(b))throw Error('保存した元画像の照合に失敗しました');
    refs[originalSlot(ph.slot)]=id;
    if(!Object.hasOwn(categories,ph.slot))categories[ph.slot]=ph.category;
    if(ph.crop&&!Object.hasOwn(crops,ph.slot))crops[ph.slot]=ph.crop;
    onProgress(created.length,total);
   }
   const representative=Object.hasOwn(previous,'representative')?previous.representative:
     (r.photos.some(ph=>ph.slot===r.entry.representative)?r.entry.representative:null);
   replacements.set(r.item.gearId,{...r.item,photos:refs,photoPresentation:{...previous,categories,crops,representative}});
  }
  const next=Object.fromEntries(Object.entries(owned).map(([cat,list])=>[cat,list.map(item=>replacements.get(item.gearId)||item)]));
  return {next,created};
 }catch(e){for(const id of created)await remove(id).catch(()=>{});throw e;}
}
function mount({anchor,readOwned,save,refresh,canImport=()=>true,tr=ja=>ja}){
 const box=document.createElement('details');box.id='gear-note-photo-update';box.style.cssText='border:1px solid #82b1d3;border-radius:8px;padding:12px';
 const title=document.createElement('summary');title.textContent=tr('Appleメモから写真を一括更新','Update original photos from Apple Notes');
 const help=document.createElement('p');help.textContent=tr('専用 .cvalphotos ファイルを選択します。登録済みの個体だけに元画像を追加し、写真を分類します。既存写真・価格・修理履歴は変更しません。','Choose the .cvalphotos file to add originals to matching gear. Existing photos and records are kept.');
 const input=document.createElement('input');input.type='file';input.accept='.cvalphotos,application/octet-stream';input.setAttribute('aria-label',tr('Appleメモ写真更新ファイル','Original note photo update file'));
 const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const review=document.createElement('details');review.hidden=true;
 const button=document.createElement('button');button.type='button';button.hidden=true;
 box.append(title,help,input,status,review,button);anchor.append(box);
 if(new URLSearchParams(location.search).get('photos')==='1')box.open=true;
 let archive=null,planned=null,snapshot='',token=0,busy=false;
 const count=p=>p.changes.reduce((n,r)=>n+r.photos.length,0);
 const fingerprint=()=>JSON.stringify(readOwned());
 function draw(p){
  const n=count(p);
  status.textContent=tr('更新対象 '+p.changes.length+'件・元画像 '+n+'枚｜登録なし '+p.missing.length+'件｜追加済み '+p.kept.length+'枚｜変更・不一致で保持 '+p.mismatch.length+'枚','To update: '+p.changes.length+' gear, '+n+' photos · unmatched gear: '+p.missing.length+' · already added: '+p.kept.length+' · unchanged/mismatch: '+p.mismatch.length);
  review.hidden=!n;review.replaceChildren();const s=document.createElement('summary');s.textContent=tr('更新する機材を確認','Review matching equipment');review.append(s);
  for(const r of p.changes){const row=document.createElement('p');row.textContent=r.item.brand+' '+r.item.model+' · '+r.photos.length+tr('枚',' photos');review.append(row);}
  button.hidden=!n;button.disabled=!n||busy;button.textContent=tr(p.changes.length+'件の写真を一括更新','Update photos for '+p.changes.length+' items');
 }
 input.onchange=async()=>{
  const req=++token;archive=planned=null;button.hidden=review.hidden=true;status.textContent=tr('元画像と既存写真を照合中…','Matching originals with existing photos…');
  try{
   const file=input.files[0];if(!file){status.textContent='';return;}
   const a=await CvalPhotoArchive.open(file,'note-photo-update');validate(a.meta);
   const owned=readOwned(),raw=JSON.stringify(owned),p=await plan(owned,a.meta);
   if(req!==token)return;
   if(fingerprint()!==raw)throw Error('照合中に機材情報が変わりました。もう一度ファイルを選択してください');
   archive=a;planned=p;snapshot=raw;draw(p);
  }catch(e){if(req===token)status.textContent='読み込み失敗：'+e.message;}
 };
 button.onclick=async()=>{
  if(!archive||!planned||busy||!canImport())return;
  input.disabled=button.disabled=busy=true;let created=[],committed=false;
  try{
   if(fingerprint()!==snapshot)throw Error('機材情報が変わりました。もう一度ファイルを選択してください');
   const result=await apply(JSON.parse(snapshot),planned,archive,{onProgress:(n,total)=>status.textContent=tr('元画像を保存中 '+n+' / '+total+'枚（画面を閉じないでください）','Saving originals '+n+' / '+total)});
   created=result.created;
   if(fingerprint()!==snapshot||!canImport())throw Error('保存中に機材が変更されました。更新を中止しました');
   save(result.next);committed=true;
   const success=tr(planned.changes.length+'件の機材に元画像'+created.length+'枚を追加しました。既存写真・価格・修理履歴はそのままです。','Added '+created.length+' original photos to '+planned.changes.length+' gear. Existing photos, prices and history are unchanged.');
   archive=planned=null;input.value='';button.hidden=review.hidden=true;
   status.textContent=success;status.style.cssText='font-weight:700;color:#a5ebbd';
   try{refresh();}catch{status.textContent+=' ページを再読み込みして確認してください。';}
  }catch(e){
   if(!committed)for(const id of created)await equipmentPurchase.deleteTag(id).catch(()=>{});
   status.textContent=tr('更新中止：','Update stopped: ')+e.message+tr('（既存データは変更していません）',' (existing records were not changed)');
  }finally{input.disabled=busy=false;button.disabled=false;}
 };
}
globalThis.CvalGearNotePhotos=Object.freeze({labels,validSlot,validCrop,originalSlot,validate,plan,apply,mount});
})();
