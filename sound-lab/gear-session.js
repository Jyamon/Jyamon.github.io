/* Local-only listening session capture; no audio upload or changes to analysis. */
(function(){
'use strict';
const key='sound-lab-my-equipment-v1';
const en=new URLSearchParams(location.search).get('lang')==='en',tr=(ja,e)=>en?e:ja;
const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
function read(){const data=JSON.parse(localStorage.getItem(key)||'{}');if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid storage');return data;}
function mount(){
 const target=document.getElementById('abx');if(!target)return;
 const box=el('details');box.className='panel';box.append(el('summary',tr('MY GEARに試聴記録を保存','Save listening session to MY GEAR')));
 const form=el('form'), choices=el('div'), feedback=el('p');feedback.setAttribute('role','status');
 const selected=new Map();
 function refresh(){choices.replaceChildren();selected.clear();try{for(const [category,items] of Object.entries(read())){if(!Array.isArray(items))continue;for(const item of items){if(!item.key||item.gearCard?.events?.some(e=>e.type==='sale'))continue;const id=JSON.stringify([category,item.key]);const label=el('label'),input=el('input');input.type='checkbox';input.onchange=()=>{if(input.checked)selected.set(id,{category,key:item.key});else selected.delete(id);};label.append(input,document.createTextNode(' '+category+' / '+item.brand+' '+item.model));const row=el('div');row.append(label);choices.append(row);}}if(!choices.children.length)choices.append(el('p',tr('所有機材がありません。','No owned equipment.')));}catch{choices.append(el('p',tr('機材を読み込めません。','Unable to load gear.')));}}
 box.addEventListener('toggle',()=>{if(box.open)refresh();});
 const link=el('a',tr('MY GEARを開く','Open MY GEAR'));link.href='equipment.html?view=my&lang='+(en?'en':'ja');
 function field(label,type){const l=el('label',label),n=el(type==='textarea'?'textarea':'input');if(type!=='textarea')n.type=type;n.style.display='block';n.style.maxWidth='100%';l.append(n);form.append(l);return n;}
 form.append(choices,link);
 const music=field(tr('曲名・比較音源名','Music / recording names'),'text');
 const conditions=field(tr('収録条件・比較した組み合わせ','Recording conditions / compared setups'),'textarea');
 const notes=field(tr('試聴感想・解析結果（手入力）','Listening notes / analysis results (manual)'),'textarea');
 const capture=el('input');capture.type='checkbox';capture.checked=true;const captureLabel=el('label');captureLabel.append(capture,document.createTextNode(tr(' 現在の解析結果も保存',' Include current analysis results')));form.append(captureLabel);
 function analysisSnapshot(){
  const frame=document.getElementById('cval-analysis-frame'),doc=frame?.contentDocument;if(!doc)return null;
  const t=id=>doc.getElementById(id)?.textContent?.trim()||'';
  const rows=[...doc.querySelectorAll('#bands tr')].map(r=>[...r.cells].map(c=>c.textContent.trim()));
  const status=t('status'),ns=t('null-status'),nr=doc.getElementById('null-result');
  if(frame.src.includes('mode=null')){
   if(!nr||nr.hidden||!ns.startsWith('差分作成完了'))return null;
   return {type:'residual',status:ns,interval:t('null-interval'),numbers:t('null-numbers'),pair:doc.getElementById('null-pair')?.selectedOptions[0]?.textContent||''};
  }
  if(!rows.length||!status.startsWith('解析完了'))return null;
  return {type:'spectrum',status,interval:t('graph-result-interval'),view:t('graph-view-name'),unit:t('graph-view-unit'),reference:t('reference-status'),headers:[...doc.querySelectorAll('#band-head th')].map(c=>c.textContent.trim()),rows};
 }
 const save=el('button',tr('選んだ機材に共通記録を保存','Save shared session to selected gear'));save.type='submit';form.append(save,feedback);box.append(form);
 form.onsubmit=e=>{e.preventDefault();if(!selected.size){feedback.textContent=tr('機材を選んでください。','Select gear.');return;}try{
 const data=read(),items=[...selected.values()].map(ref=>({ref,item:data[ref.category]?.find(i=>i.key===ref.key)}));
 if(items.some(({item})=>!item||item.gearCard?.events?.some(e=>e.type==='sale')))throw Error('Changed gear');
 const sessionId=crypto.randomUUID(),now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 const gear=items.map(({ref,item})=>({category:ref.category,key:ref.key,gearId:item.gearId||JSON.stringify(['OWNED',ref.category,ref.key]),brand:item.brand,model:item.model}));
 const entry={id:sessionId,sessionId,type:'listening',date,createdAt:now.toISOString(),music:music.value.trim(),conditions:conditions.value.trim(),notes:notes.value.trim(),gear,source:'SOUND LAB',analysis:capture.checked?analysisSnapshot():null};
 for(const {item} of items){const card=item.gearCard||{};item.gearCard={...card,events:[...(card.events||[]),entry]};}
 localStorage.setItem(key,JSON.stringify(data));feedback.textContent=entry.analysis?tr('解析結果と共通試聴記録を保存しました。','Analysis and shared session saved.'):tr('共通試聴記録を保存しました（解析結果なし）。','Shared session saved (no analysis result).');save.disabled=true;
 }catch{feedback.textContent=tr('保存できませんでした。機材一覧を開き直してください。','Save failed. Reopen the gear list.');}};
 form.addEventListener('input',()=>{save.disabled=false;});target.append(box);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
