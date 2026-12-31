'use strict';
const CvalSyncCore=(()=>{
 const categories=new Set(['cd','dvd','lp','dac','preamp','power','integrated','speaker','compo','opamp','other']);
 const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
 const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof x==='string'?new TextEncoder().encode(x):x)),n=>n.toString(16).padStart(2,'0')).join('');
 const identity=(category,item)=>item.gearId||JSON.stringify(['OWNED',category,item.key]);
 const validate=(category,item)=>{if(!categories.has(category)||!item||typeof item!=='object'||typeof item.key!=='string'||!item.key||typeof item.brand!=='string'||typeof item.model!=='string'||(item.gearId!=null&&typeof item.gearId!=='string'))throw Error('機材レコードの形式が不正です');};
 async function records(owned){
  if(!owned||typeof owned!=='object'||Array.isArray(owned))throw Error('保存記録の形式が不正です');
  const map=new Map();
  for(const [category,items] of Object.entries(owned)){
   if(!categories.has(category)||!Array.isArray(items))throw Error('分類の形式が不正です');
   for(const item of items){validate(category,item);const id=await hash(identity(category,item)),data={category,item},digest=await hash(canonical(data));if(map.has(id))throw Error('個体IDが重複しています。同期を中止します');map.set(id,{id,digest,data});}
  }return map;
 }
 function remoteIndex(files){
  const history=new Map(),photos=new Map();
  const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
  for(const f of files){const p=f.appProperties||{};if(p.cval!=='gear-sync-v1')continue;
   if(!hex(p.key)||!hex(p.hash)||!['record','photo'].includes(p.kind)||!f.id)throw Error('同期ファイルの形式が不正です');
   if(p.kind==='photo'){const a=photos.get(p.key)||new Map();a.set(p.hash,f);photos.set(p.key,a);continue;}
   if(p.parent&&!hex(p.parent))throw Error('更新履歴が不正です');
   const a=history.get(p.key)||new Map();
   // Revision digest includes the parent, so a change back to a former value is distinct.
   if(!hex(p.content))throw Error('更新履歴が不正です');
   a.set(p.hash,{file:f,rev:p.hash,digest:p.content,parent:p.parent||''});history.set(p.key,a);
  }
  const heads=new Map();
  for(const [key,versions] of history){const parents=new Set([...versions.values()].map(v=>v.parent).filter(Boolean));
   for(const p of parents)if(!versions.has(p))throw Error('クラウドの更新履歴に欠落があります。同期を中止します');
   const h=[...versions.values()].filter(v=>!parents.has(v.rev));if(!h.length)throw Error('クラウド履歴が不正です');heads.set(key,h);}
  return {heads,photos};
 }
 function plan(local,heads,base={}){
  const actions=[];
  for(const id of new Set([...local.keys(),...heads.keys()])){
   const l=local.get(id),h=heads.get(id)||[],b=base[id];
   if(h.length>1){actions.push({kind:'conflict',id,l,h,reason:'クラウド上に複数の更新があります'});continue;}
   const r=h[0];
   if(!l){if(r)actions.push({kind:'pull',id,r});continue;}
   if(!r){actions.push({kind:'push',id,l,parent:''});continue;}
   if(l.digest===r.digest){actions.push({kind:'same',id,l,r});continue;}
   if(b&&b.digest===l.digest&&b.rev!==r.rev){actions.push({kind:'pull',id,l,r});continue;}
   if(b&&b.rev===r.rev&&b.digest===r.digest){actions.push({kind:'push',id,l,parent:r.rev});continue;}
   actions.push({kind:'conflict',id,l,h,reason:'両端末で内容が違います。上書きしません'});
  }return actions;
 }
 function apply(owned,pulls){
  const next=Object.fromEntries(Object.entries(owned).map(([k,a])=>[k,a.slice()]));
  for(const {data,id} of pulls){const {category,item}=data;validate(category,item);const key=identity(category,item);
   for(const [c,arr] of Object.entries(next))next[c]=arr.filter(x=>identity(c,x)!==key);
   if((next[category]||[]).some(x=>x.key===item.key))throw Error('別個体と登録キーが一致しました。同期を中止します');
   (next[category]??=[]).push(item);
  }return next;
 }
 const photoRefs=items=>new Set(items.flatMap(i=>[...Object.values(i.photos||{}),i.purchase?.tag,i.discoveryRecord?.tag].filter(x=>typeof x==='string'&&x)));
 return {canonical,hash,identity,validate,records,remoteIndex,plan,apply,photoRefs};
})();
if(typeof module!=='undefined')module.exports=CvalSyncCore;
