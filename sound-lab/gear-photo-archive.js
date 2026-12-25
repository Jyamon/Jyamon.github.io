/* Private, seekable photo archive. Metadata is JSON; image bytes are stored unchanged.
   File slices avoid base64 and loading all photos into memory. */
(function(){
'use strict';
const magic='CVALARCH1\n', head=magic.length+4, maxMeta=8*1024*1024, maxSize=1024*1024*1024, maxImage=64*1024*1024;
const types=new Set(['image/jpeg','image/png','image/heic','image/heif','image/gif','image/webp','image/avif','image/bmp','image/tiff']);
const sha=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
function validate(meta,bytes,kind){
 if(!meta||meta.version!==1||meta.kind!==kind||!Array.isArray(meta.images)||meta.images.length>20000)throw Error('ファイル形式が違います');
 let end=0;const ids=new Set();
 for(const i of meta.images){
  if(!i||typeof i.id!=='string'||!i.id||i.id.length>200||ids.has(i.id)||!types.has(i.type)||!Number.isSafeInteger(i.size)||i.size<1||i.size>maxImage||i.offset!==end||('sha256' in i&&!/^[a-f0-9]{64}$/.test(i.sha256)))throw Error('画像の索引が不正です');
  ids.add(i.id);end+=i.size;
 }
 if(end!==bytes)throw Error('ファイルが途中で切れています');
}
async function open(file,kind){
 if(!file||file.size<head||file.size>maxSize)throw Error('写真ファイルの容量が不正です（1GBまで）');
 const prefix=await file.slice(0,head).arrayBuffer();
 if(new TextDecoder().decode(prefix.slice(0,magic.length))!==magic)throw Error('C-VAL専用ファイルではありません');
 const len=new DataView(prefix).getUint32(magic.length,true);
 if(!len||len>maxMeta||head+len>file.size)throw Error('ファイルの索引が不正です');
 const start=head+len,meta=JSON.parse(await file.slice(head,start).text());
 validate(meta,file.size-start,kind);
 const index=new Map(meta.images.map(i=>[i.id,i]));
 return {meta,async photo(id,verify=true){const i=index.get(id);if(!i)throw Error('画像が見つかりません');const blob=file.slice(start+i.offset,start+i.offset+i.size,i.type);if(verify&&i.sha256&&await sha(blob)!==i.sha256)throw Error('画像の照合に失敗しました');return blob;}};
}
async function build(meta,ids,read,onProgress=()=>{}){
 const images=[],parts=[];let offset=0;
 for(const id of ids){
  const blob=await read(id);if(!(blob instanceof Blob)||!types.has(blob.type)||!blob.size||blob.size>maxImage)throw Error('保存できない画像があります');
  images.push({id,type:blob.type,size:blob.size,offset,sha256:await sha(blob)});parts.push(blob);offset+=blob.size;
  if(offset>maxSize-maxMeta)throw Error('写真容量が1GBを超えています');
  onProgress(images.length,ids.length);
 }
 const manifest=new TextEncoder().encode(JSON.stringify({...meta,version:1,images}));
 if(manifest.length>maxMeta)throw Error('索引が大きすぎます');
 const size=new Uint8Array(4);new DataView(size.buffer).setUint32(0,manifest.length,true);
 return new Blob([magic,size,manifest,...parts],{type:'application/octet-stream'});
}
globalThis.CvalPhotoArchive=Object.freeze({open,build,sha});
})();
