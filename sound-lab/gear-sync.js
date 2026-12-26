'use strict';
(()=>{
const C=CvalSyncCore,$=id=>document.getElementById(id);
const OWNED='sound-lab-my-equipment-v1',WANTED='sound-lab-want-list-v1',CLIENT='cval-sync-client-v1';
const SCOPE='https://www.googleapis.com/auth/drive.appdata',API='https://www.googleapis.com/drive/v3/',UPLOAD='https://www.googleapis.com/upload/drive/v3/files';
let token='',account='',clientID='',preview=null,working=false,authPending=false,authAttempt=0,backedRaw,dbPromise;
function read(){const raw=localStorage.getItem(OWNED);return {raw,owned:JSON.parse(raw??'{}')};}
const count=o=>Object.values(o).reduce((n,a)=>n+a.length,0);
function localCount(){try{$('local').textContent='このブラウザの機材：'+count(read().owned)+'台';}catch(e){$('local').textContent='記録を確認できません：'+e.message;}}
function status(s){$('status').textContent=s;}
function buttons(){for(const n of ['connect','backup'])$(n).disabled=working;$('connect').disabled=working||authPending;$('scan').disabled=working||authPending||!token||!account;$('sync').disabled=working||!preview||(!preview.actions.some(a=>a.kind==='push'||a.kind==='pull')&&!preview.photoOps.length)||backedRaw!==preview.snapshot.raw;}
function backup(){const a=read(),data={format:'CVAL-GEAR',version:1,createdAt:new Date().toISOString(),owned:a.owned,wanted:JSON.parse(localStorage.getItem(WANTED)||'[]')};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='CVAL-GEAR-sync-backup-'+new Date().toISOString().slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);backedRaw=a.raw;status('バックアップを保存しました。');buttons();}
async function request(url,init={}){if(!token)throw Error('Googleアカウントに再接続してください');const headers=new Headers(init.headers||{});headers.set('Authorization','Bearer '+token);const r=await fetch(url,{...init,headers,cache:'no-store'});if(!r.ok){if(r.status===401){token='';throw Error('接続期限切れです。再接続して続けてください');}throw Error('Google Drive通信エラー：'+r.status);}return r;}
async function list(){let page,files=[];do{const q=new URLSearchParams({spaces:'appDataFolder',q:"trashed = false and appProperties has { key='cval' and value='gear-sync-v1' }",fields:'nextPageToken,files(id,appProperties,mimeType,size)',pageSize:'1000'});if(page)q.set('pageToken',page);const d=await (await request(API+'files?'+q)).json();files.push(...(d.files||[]));page=d.nextPageToken;}while(page);return files;}
async function upload(props,blob){const meta={name:'cval-'+props.kind+'-'+props.key+'-'+props.hash,parents:['appDataFolder'],mimeType:blob.type||'application/octet-stream',appProperties:{cval:'gear-sync-v1',...props}};
 if(blob.size>5*1024*1024){const start=await request(UPLOAD+'?uploadType=resumable&fields=id',{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':blob.type||'application/octet-stream','X-Upload-Content-Length':String(blob.size)},body:JSON.stringify(meta)});const loc=start.headers.get('Location');if(!loc||new URL(loc).protocol!=='https:'||!['www.googleapis.com','googleapis.com'].includes(new URL(loc).hostname))throw Error('大容量アップロードの接続先を確認できません');return (await request(loc,{method:'PUT',headers:{'Content-Type':blob.type||'application/octet-stream'},body:blob})).json();}
 const boundary='cval'+crypto.randomUUID().replace(/-/g,'');const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify(meta),'\r\n--'+boundary+'\r\nContent-Type: '+(blob.type||'application/octet-stream')+'\r\n\r\n',blob,'\r\n--'+boundary+'--\r\n']);return (await request(UPLOAD+'?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})).json();
}
const getFile=async f=>request(API+'files/'+encodeURIComponent(f.id)+'?alt=media');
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
 $('client').value=localStorage.getItem(CLIENT)||'687371879813-s03glm85nk57e7kedfpt9adt7v5so9os.apps.googleusercontent.com';$('setup').open=!$('client').value;
 $('connect').onclick=()=>{
 if(authPending||working)return;
 const id=$('client').value.trim();
 if(!/^[0-9]+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(id)){status('初回接続設定にGoogle CloudのウェブクライアントIDを入力してください。');$('setup').open=true;return;}
 if(!window.google?.accounts?.oauth2){status('Googleログインを読み込めません。通常のSafariまたはChromeで開いてください。');return;}
 token='';account='';preview=null;backedRaw=undefined;authPending=true;const attempt=++authAttempt;
 $('account').textContent='Googleの認証結果を待っています';status('Googleの別ウィンドウで許可を完了してください。許可後に元の画面へ戻ります。');buttons();
 const timer=setTimeout(()=>fail('認証結果が2分以内に戻りませんでした。認証ウィンドウを閉じてください。Google側の認証・ブラウザのポップアップ通信を確認します。'),120000);
 function current(){return authPending&&authAttempt===attempt;}
 function finish(){clearTimeout(timer);authPending=false;buttons();}
 function fail(message){if(!current())return;finish();token='';account='';$('account').textContent='未接続：'+message;status(message);buttons();}
 try{
  const client=google.accounts.oauth2.initTokenClient({client_id:id,scope:SCOPE,include_granted_scopes:false,
   callback:r=>{if(!current())return;if(r.error){fail('Google認証エラー：'+r.error);return;}
    if(!r.access_token||!google.accounts.oauth2.hasGrantedAllScopes(r,SCOPE)){fail('アプリ専用のDriveアクセス権限が許可されませんでした。');return;}
    finish();token=r.access_token;$('account').textContent='Google認証済み・Drive接続確認中';
    run(async()=>{try{const a=await(await request(API+'about?fields=user(permissionId,emailAddress,displayName)')).json();if(!a.user?.permissionId)throw Error('GoogleアカウントIDを確認できません');account=a.user.permissionId;clientID=id;localStorage.setItem(CLIENT,id);$('account').textContent='接続：'+(a.user.emailAddress||a.user.displayName||account);status('差分確認を押してください。');}catch(e){token='';account='';$('account').textContent='Google認証済み・Drive接続失敗：'+e.message;throw e;}});
   },error_callback:e=>fail('Google認証ウィンドウ：'+(e.type||'不明なエラー'))});
  client.requestAccessToken({prompt:'select_account'});
 }catch(e){fail('Google認証の開始に失敗：'+e.message);}
 };
 $('backup').onclick=()=>{try{backup();}catch(e){status(e.message);}};$('scan').onclick=()=>run(scan);$('sync').onclick=()=>run(sync);
 localCount();buttons();
})();
