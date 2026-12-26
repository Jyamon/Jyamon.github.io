'use strict';
(()=>{
const C=CvalSyncCore,$=id=>document.getElementById(id);
const OWNED='sound-lab-my-equipment-v1',WANTED='sound-lab-want-list-v1',CLIENT='cval-sync-client-v1';
const API='https://cval-gear-pair-20261226.sp82fgtsgh.chatgpt.site/v1/vault/',PAIR='cval-pair-v1';
let token='',account='',clientID='pair-v1',preview=null,working=false,authPending=false,backedRaw,dbPromise,aes,secret;
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=a=>btoa(Array.from(new Uint8Array(a),x=>String.fromCharCode(x)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function setupKey(s){if(!/^[A-Za-z0-9_-]{43}$/.test(s)||un64(s).length!==32)throw Error('連携コードが不正です'); const raw=un64(s);const material=await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveBits','deriveKey']);const cfg=info=>({name:'HKDF',hash:'SHA-256',salt:enc.encode('CVAL MY GEAR v1'),info:enc.encode(info)});const auth=await crypto.subtle.deriveBits(cfg('auth'),material,256);token=Array.from(new Uint8Array(auth),x=>x.toString(16).padStart(2,'0')).join('');account=await C.hash(token);aes=await crypto.subtle.deriveKey(cfg('encryption'),material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);secret=s;}
async function seal(data,id){const iv=crypto.getRandomValues(new Uint8Array(12));let ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},aes,data));const out=new Uint8Array(iv.length+ct.length);out.set(iv);out.set(ct,12);return out;}
async function open(data,id){const a=new Uint8Array(data);return crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12),additionalData:enc.encode(id)},aes,a.slice(12));}
function read(){const raw=localStorage.getItem(OWNED);return {raw,owned:JSON.parse(raw??'{}')};}
const count=o=>Object.values(o).reduce((n,a)=>n+a.length,0);
function localCount(){try{$('local').textContent='このブラウザの機材：'+count(read().owned)+'台';}catch(e){$('local').textContent='記録を確認できません：'+e.message;}}
function status(s){$('status').textContent=s;}
function buttons(){for(const n of ['connect','backup'])$(n).disabled=working;$('connect').disabled=working||authPending;$('scan').disabled=working||authPending||!token||!account;$('sync').disabled=working||!preview||(!preview.actions.some(a=>a.kind==='push'||a.kind==='pull')&&!preview.photoOps.length)||backedRaw!==preview.snapshot.raw;}
function backup(){const a=read(),data={format:'CVAL-GEAR',version:1,createdAt:new Date().toISOString(),owned:a.owned,wanted:JSON.parse(localStorage.getItem(WANTED)||'[]')};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='CVAL-GEAR-sync-backup-'+new Date().toISOString().slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);backedRaw=a.raw;status('バックアップを保存しました。');buttons();}
async function request(path='',init={}){if(!token)throw Error('端末連携が必要です');const headers=new Headers(init.headers||{});headers.set('Authorization','Bearer '+token);const r=await fetch(API+account+'/objects'+path,{...init,headers,cache:'no-store'});if(!r.ok)throw Error('同期サービス通信エラー：'+r.status+'。機材データは削除していません。');return r;}
async function list(){let cursor,files=[];do{const r=await request(cursor?'?cursor='+encodeURIComponent(cursor):'');const data=await r.json();for(const f of data.files){const m=JSON.parse(dec.decode(await open(un64(f.meta),f.id+':meta')));files.push({id:f.id,...m,size:f.size});}cursor=data.cursor;}while(cursor);return files;}
async function upload(props,blob){const id=await C.hash(token+'|'+props.kind+'|'+props.key+'|'+props.hash);const meta={mimeType:blob.type||'application/octet-stream',appProperties:{cval:'gear-sync-v1',...props}};const m=await seal(enc.encode(JSON.stringify(meta)),id+':meta');const body=await seal(await blob.arrayBuffer(),id+':body');return (await request('/'+id,{method:'PUT',headers:{'Content-Type':'application/octet-stream','X-CVAL-Meta':b64(m)},body})).json();}
async function getFile(f){const r=await request('/'+f.id);return new Response(await open(await r.arrayBuffer(),f.id+':body'),{headers:{'Content-Type':f.mimeType}});}
const stateKey=()=> 'cval-sync-base-v1:'+account+':'+clientID;
function baseline(){const b=JSON.parse(localStorage.getItem(stateKey())||'{}');if(!b||typeof b!=='object'||Array.isArray(b))throw Error('同期履歴が不正です');return b;}
function db(){return dbPromise??=new Promise((resolve,reject)=>{const q=indexedDB.open('sound-lab-equipment-tags',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('tags'))q.result.createObjectStore('tags');};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('写真保管領域が開けません'));});}
async function tag(mode,method){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('tags',mode),q=method(t.objectStore('tags'));t.oncomplete=()=>resolve(q.result);t.onerror=t.onabort=()=>reject(t.error||q.error);});}
const allPhotoKeys=async()=>new Set(await tag('readonly',s=>s.getAllKeys()));
async function readPhoto(id){const v=await tag('readonly',s=>s.get(id));return v instanceof Blob?v:v?.cvalPhotoBytes instanceof ArrayBuffer?new Blob([v.cvalPhotoBytes],{type:v.type}):null;}
async function preservePhoto(id,blob){if(await readPhoto(id))return;const bytes=await blob.arrayBuffer();try{await tag('readwrite',s=>s.add({cvalPhotoBytes:bytes,type:blob.type},id));}catch(e){if(!await readPhoto(id))throw e;}}
async function pullData(a){const data=await (await getFile(a.r.file)).json();C.validate(data.category,data.item);if(await C.hash(C.identity(data.category,data.item))!==a.id||await C.hash(C.canonical(data))!==a.r.digest||await C.hash(a.id+'|'+a.r.parent+'|'+a.r.digest)!==a.r.rev)throw Error('取得した機材の整合性を確認できません');return data;}
async function scan(){
 const snapshot=read(),local=await C.records(snapshot.owned),files=await list(),remote=C.remoteIndex(files),base=baseline(),actions=C.plan(local,remote.heads,base);
 let n=0;for(const a of actions.filter(a=>a.kind==='pull')){status('受信する機材を確認中 '+(++n));a.data=await pullData(a);}
 const pulls=actions.filter(a=>a.kind==='pull'),next=C.apply(snapshot.owned,pulls),nextMap=await C.records(next),refs=C.photoRefs([...nextMap.values()].map(x=>x.data.item)),keys=await allPhotoKeys(),photoOps=[],missing=[],photoConflicts=[];
 for(const id of refs){const key=await C.hash(id),cloud=remote.photos.get(key);if(cloud?.size>1){photoConflicts.push(id);continue;}if(keys.has(id)&&!cloud?.size)photoOps.push({kind:'push',id,key});else if(!keys.has(id)&&cloud?.size){const [digest,file]=[...cloud][0];photoOps.push({kind:'pull',id,key,digest,file});}else if(!keys.has(id)&&!cloud?.size)missing.push(id);}
 const by=k=>actions.filter(a=>a.kind===k).length,pp=k=>photoOps.filter(a=>a.kind===k).length;
 preview={snapshot,actions,photoOps,missing,photoConflicts,files,base,next};
 $('preview').textContent='端末：'+local.size+'台／クラウド：'+remote.heads.size+'台\n送信：'+by('push')+'台　受信：'+by('pull')+'台　変更なし：'+by('same')+'台\n写真送信：'+pp('push')+'枚　写真受信：'+pp('pull')+'枚\n競合：'+by('conflict')+'台　写真競合：'+photoConflicts.length+'枚　写真本体未確認：'+missing.length+'枚';
 const conflicts=actions.filter(a=>a.kind==='conflict');$('conflictList').replaceChildren();for(const a of conflicts){const li=document.createElement('li');li.textContent=(a.l?a.l.data.item.brand+' '+a.l.data.item.model:'クラウドの機材')+'：'+a.reason;$('conflictList').append(li);}$('conflicts').hidden=!conflicts.length;
 status('差分を確認しました。バックアップを保存してから同期してください。');buttons();
}
async function sync(){
 const p=preview;if(!p||backedRaw!==p.snapshot.raw||read().raw!==p.snapshot.raw)throw Error('端末データが変わりました。再確認してください');
 const signature=f=>JSON.stringify(f.map(x=>x.id).sort());
 if(signature(await list())!==signature(p.files))throw Error('クラウドに新しい変更があります。差分を再確認してください');
 let n=0;for(const op of p.photoOps){status('写真の同期 '+(++n)+' / '+p.photoOps.length);if(op.kind==='push'){const blob=await readPhoto(op.id);if(!blob)throw Error('写真が見つかりません。再確認してください');const digest=await C.hash(await blob.arrayBuffer());await upload({kind:'photo',key:op.key,hash:digest},blob);}else{const raw=await (await getFile(op.file)).blob();const blob=op.file.mimeType&&op.file.mimeType!==raw.type?new Blob([raw],{type:op.file.mimeType}):raw;if(await C.hash(await blob.arrayBuffer())!==op.digest)throw Error('写真の整合性が一致しません');await preservePhoto(op.id,blob);}}
 const base={...p.base};n=0;const pushes=p.actions.filter(a=>a.kind==='push');
 for(const a of pushes){status('機材情報を送信 '+(++n)+' / '+pushes.length);const rev=await C.hash(a.id+'|'+a.parent+'|'+a.l.digest);await upload({kind:'record',key:a.id,hash:rev,content:a.l.digest,...(a.parent?{parent:a.parent}:{})},new Blob([JSON.stringify(a.l.data)],{type:'application/json'}));base[a.id]={rev,digest:a.l.digest};}
 if(read().raw!==p.snapshot.raw)throw Error('同期中に端末データが変わりました。受信分は未反映です。再確認してください');
 if(p.actions.some(a=>a.kind==='pull')){const out=JSON.stringify(p.next);localStorage.setItem(OWNED,out);if(localStorage.getItem(OWNED)!==out)throw Error('端末で保存を確認できません');}
 for(const a of p.actions)if(a.kind==='pull'||a.kind==='same')base[a.id]={rev:a.r.rev,digest:a.r.digest};
 localStorage.setItem(stateKey(),JSON.stringify(base));preview=null;backedRaw=undefined;localCount();status('同期完了。未解決の競合は変更していません。MY GEARを開き直すと反映されます。');$('preview').textContent='再確認すると残っている差分を確認できます。';
}
async function run(fn){if(working)return;working=true;buttons();try{await fn();}catch(e){status(e.message||String(e));preview=null;}finally{working=false;buttons();}}
 async function connect(s){await setupKey(s);try{await list();}catch(e){token='';account='';secret='';throw e;}localStorage.setItem(PAIR,s);$('account').textContent='接続済み';$('connect').textContent='連携用QRコードを表示';status('差分確認を押してください。');buttons();}
 function showQR(){const u=location.origin+location.pathname+'#p='+secret;$('pairLink').value=u;CvalQR.draw($('qr'),u);$('pairPanel').hidden=false;status('もう一方の端末でQRコードを読み取ってください。コードは他人に共有しないでください。');}
 $('connect').onclick=()=>run(async()=>{if(secret){showQR();return;}const s=b64(crypto.getRandomValues(new Uint8Array(32)));await connect(s);showQR();});
 const incoming=new URLSearchParams(location.hash.slice(1)).get('p');if(incoming){history.replaceState(null,'',location.pathname+location.search);const old=localStorage.getItem(PAIR);if(old&&old!==incoming){status('別の端末連携が既に設定されています。既存の連携は変更していません。');run(()=>connect(old));}else run(()=>connect(incoming));}else if(localStorage.getItem(PAIR))run(()=>connect(localStorage.getItem(PAIR)));
 $('backup').onclick=()=>{try{backup();}catch(e){status(e.message);}};$('scan').onclick=()=>run(scan);$('sync').onclick=()=>run(sync);
 localCount();buttons();
})();

