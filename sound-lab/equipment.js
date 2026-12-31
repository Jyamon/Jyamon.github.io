'use strict';
const params = new URLSearchParams(location.search);
const comparisonAnchor='#spec-compare-panel';
const handoffPrefix=comparisonAnchor+'?';
const comparisonHandoff=new URLSearchParams(location.hash.startsWith(handoffPrefix)?location.hash.slice(handoffPrefix.length):'');
const wantCompareId=comparisonHandoff.get('want');
const storageKey = 'sound-lab-my-equipment-v1';
const $ = id => document.getElementById(id);
let lang = params.get('lang');
let saved = {};
let recentSavedGearIds=new Set();
let openRecentGearIdentity=null;
try {
  lang ||= localStorage.getItem('library-language');
  saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
} catch {}
const tr = (ja, en) => lang === 'en' ? en : ja;
document.documentElement.lang = tr('ja', 'en');
const categories = {
  cd: ['CDプレーヤー', 'CD players'], dvd: ['DVD・Blu-rayプレーヤー', 'DVD & Blu-ray players'], lp: ['アナログ（LP）プレーヤー', 'Turntables'],
  dac: ['DAC', 'DACs'], preamp: ['プリアンプ', 'Preamplifiers'],
  power: ['パワーアンプ', 'Power amplifiers'], integrated: ['プリメインアンプ', 'Integrated amplifiers'],
  speaker: ['スピーカー', 'Speakers'], compo: ['コンポ', 'Mini / component systems'], opamp: ['オペアンプ', 'Op amps'], other: ['その他', 'Other']
};
const isDiscPlayer=category=>category==='cd'||category==='dvd';
const sacdLabels={unknown:['未確認','Not verified'],yes:['対応','Supported'],no:['非対応','Not supported']};
const sacdSpecNames=['SACD再生（SACD層）','SACD playback (SACD layer)','SACD対応','SACD support'];
function sacdValue(model){
  if(typeof model?.sacdSupport==='string'&&Object.hasOwn(sacdLabels,model.sacdSupport))return model.sacdSupport;
  // Only recognize unambiguous previously recorded answers, not CD compatibility or DSD alone.
  for(const key of sacdSpecNames){
    const raw=String(model?.specifications?.[key]??'').normalize('NFKC').trim().toLowerCase();
    if(['対応','対応あり','yes','supported','true','可','○','〇'].includes(raw))return 'yes';
    if(['非対応','対応なし','no','not supported','false','不可','×'].includes(raw))return 'no';
  }
  return 'unknown';
}
const sacdLabel=model=>tr(...sacdLabels[sacdValue(model)]);
function sacdSelect(value='unknown',filter=false){
  const select=document.createElement('select');select.setAttribute('aria-label',tr('SACD対応','SACD support'));
  if(filter)select.append(new Option(tr('すべて','All'),''));
  for(const [key,words] of Object.entries(sacdLabels))select.append(new Option(tr(...words),key));
  select.value=value;return select;
}
function registrationSacdFields(category,previous){
  const control=$('gear-sacd-support');
  return isDiscPlayer(category)&&control?{sacdSupport:control.value}:previous?.sacdSupport?{sacdSupport:previous.sacdSupport}:{};
}
let gearSacdFilter='';
const myView = params.get('view') === 'my';
const specOnly=!myView&&(params.get('view')==='compare'||location.hash===comparisonAnchor||location.hash.startsWith(handoffPrefix));
if(specOnly)document.body.classList.add('spec-only');
const shopView = myView && params.get('mode') === 'shop';
if(myView)document.body.classList.add('my-equipment-view');
if(myView && !shopView && $('shop-want-link'))$('shop-want-link').href='shop-check.html?view=my&mode=shop&lang='+tr('ja','en')+'#candidate-panel';
const gearIntro=$('my-gear-intro');
if(myView && !shopView){
  document.body.classList.add('my-gear-start');
  gearIntro.textContent=tr('あなたの機材を登録すると、SOUND LABのスペック比較で、コロ助の機材や購入候補とスペックを比べられます。登録したデータは、あなたの端末の中にだけ保存されます。','Register your equipment to compare its specifications with Corosuke’s equipment or purchase candidates in SOUND LAB’s specification comparison. Your records are saved only on this device.');
  gearIntro.hidden=false;
  const register=document.createElement('details');register.id='my-gear-register';register.open=false;
  const menu=document.createElement('summary');menu.id='my-gear-register-toggle';menu.textContent=tr('＋ 新しい機材を登録','＋ Register equipment');
  register.addEventListener('toggle',()=>{menu.textContent=register.open?tr('− 登録メニューを閉じる','− Close registration menu'):tr('＋ 新しい機材を登録','＋ Register equipment');});
  const manual=document.createElement('a');manual.id='my-gear-register-manual';manual.textContent=tr('1台ずつ登録（写真・手入力）','Register one item (photo or manual entry)');manual.href='equipment.html?view=my&lang='+tr('ja','en')+'&register=1#add-panel';
  manual.addEventListener('click',event=>{
    event.preventDefault();
    register.open=false;
    $('my-gear-save-confirmation')?.remove();
    params.set('register','1');
    const current=new URL(location.href);current.searchParams.set('register','1');current.hash='add-panel';
    try{history.replaceState(history.state,'',current);}catch{}
    revealRegistrationForm();$('add-panel').open=true;$('add-panel').scrollIntoView({block:'start'});
  });
  register.append(menu,manual,$('gear-transfer'));gearIntro.after(register);
}
if(shopView){
  document.body.classList.add('shop-view','shop-start');
  $('shop-intro').textContent=tr('店頭で気になる機材を見つけたら、その場で値段やスペックを調べ、価格を比較できます。','Found equipment you like in a store? Look up its price and specifications and compare prices on the spot.');
}
function revealRegistrationForm(){
  document.body.classList.remove('shop-start','my-gear-start');
  if(shopView){clearWantConfirmation();$('shop-purchase-confirmation')?.remove();}
}
let type = Object.hasOwn(categories, params.get('type')) ? params.get('type') : myView ? '' : 'other';
const modelKey = (brand, model) => JSON.stringify([brand.trim().toLowerCase(), model.trim().toLowerCase()]);
const fieldsByType = {
  opamp: [['入力方式','Input architecture'], ['回路数','Channels'], ['電源電圧','Supply voltage'],
    ['パッケージ','Package'], ['スルーレート（V/µs）','Slew rate (V/µs)'], ['ゲイン帯域幅（MHz）','Gain bandwidth (MHz)']],
  cd: [['出力端子','Outputs'],['対応ディスク','Supported discs']],
  dvd: [['出力端子','Outputs'],['対応ディスク','Supported discs']],
  lp: [['駆動方式','Drive type'],['回転数','Speeds']],
  dac: [['対応サンプリング周波数','Supported sample rates'],['入力端子','Inputs'],['出力端子','Outputs']],
  preamp: [['ゲイン（dB）','Gain (dB)'],['入力端子','Inputs'],['出力端子','Outputs']],
  power: [['定格出力（W・負荷Ω・測定条件）','Rated power (W, load Ω and test conditions)'],['入力端子','Inputs']],
  speaker: [['公称インピーダンス（Ω）','Nominal impedance (Ω)'],['感度（dB・測定条件）','Sensitivity (dB and test conditions)']],
  compo: [['対応メディア（CD・MD・DVD等）','Supported media (CD, MD, DVD, etc.)'],['定格出力（W・負荷Ω）','Rated output (W, load Ω)'],['入出力端子','Inputs and outputs']]
};
fieldsByType.integrated = fieldsByType.power;
const fieldsFor = key => [...(fieldsByType[key] || []), ['周波数特性・測定条件','Frequency response and test conditions'], ['機能・備考','Features and notes']];
let fields = fieldsFor(type);
let detectedArchitecture = '';
const labels = {
  'category-label':['登録する機器の種類','Equipment type'],
  export:['JSONで書き出す','Export JSON'],
  'keep-candidate':['WANT LISTに保存','Save to WANT LIST'],
  'candidate-title':['WANT LIST · 気になる機材','WANT LIST · Saved finds'],
  'equipment-photos-title':['機材の写真（任意・4枚）','Equipment photos (optional, 4 slots)'],
  'export-excel':['Excelで書き出す','Export Excel'],
  back:['← 機器の種類へ','← Equipment types'], 'choose-title':['登録した機材','Registered equipment'],
  'maker-label':['メーカー（任意）','Manufacturer (optional)'], 'search-label':['メーカー・型番で検索','Search by manufacturer or model'],
  'add-title':['一覧にない機種を追加','Add an unlisted model'],
  'take-photo':['ラベルを撮る','Take photo'], 'choose-photo':['写真を選ぶ','Choose photo'],
  'enter-text':['テキスト入力','Enter text'],
  'specs-title':['仕様・備考を追加（任意）','Add specifications and notes (optional)'],
  'references-title':['メーカー・資料リンク（任意）','Manufacturer and reference links (optional)'],
  'catalog-reference':['登録済みの資料を開く ↗','Open catalog reference ↗'],
  'use-catalog-reference':['このリンクを使う','Use this link'],
  'photo-result-label':['写真から読み取った文字','Text read from photo'], 'photo-hint':['読み取った文字を確認し、メーカーと型番に転記してください。','Check the extracted text and copy the manufacturer and model.'],
  'brand-label':['メーカー','Manufacturer'], 'brand-other-label':['メーカー名を入力','Enter manufacturer name'], 'model-label':['型番','Model'],
  lookup:['メーカーの仕様を検索 ↗','Search for manufacturer specifications ↗'],
  temporary:['今回の比較に追加','Add to this comparison'], remember:['追加してマイ機材に保存','Add and save to My Equipment'],
  'compare-title':['STEP 3　スペックを比較','STEP 3 — Compare specifications']
};
for (const [id, words] of Object.entries(labels)) $(id).textContent = tr(...words);
$('model-list-intro').textContent=tr('登録した機材の確認と比較への選択ができます。','Review the equipment in the list and select it for comparison.');
if(myView&&!shopView){
  const link=$('spec-step-link');
  link.href=specPageUrl();
  link.classList.add('my-compare-link');
  link.textContent=tr('スペック比較へ','Compare specifications');
}else if(!myView){
  $('spec-compare-panel').hidden=false;
}
if(myView)$('spec-compare-panel').remove();
$('heading').textContent = tr('STEP 2　機種を選ぶ','STEP 2 — Choose models') + ' · ' + tr(...(categories[type] || categories.other));
$('back').href = shopView ? '../?lang='+tr('ja','en') : './?lang='+tr('ja','en')+'#comparison-categories';
if(shopView){
  $('back').textContent=tr('← トップページへ','← Homepage');
  $('keep-candidate').textContent=tr('あとで見返すために保存','Save for later');
  $('candidate-title').textContent=tr('保存した店頭チェック','Saved store checks');
  if($('shop-to-equipment')){
    $('shop-to-equipment').hidden=false;
    $('shop-to-equipment').textContent=tr('購入した機材をMY GEARに登録','Register purchased equipment in MY GEAR');
    $('shop-location').hidden=false;
  }
}
const form = $('add');
const purchaseFlow = equipmentPurchase.mount(form,tr,enabled => {
  $('keep-candidate').hidden = !shopView;
  $('take-photo').textContent = enabled ? tr('販売タグを撮る','Photograph the sale tag') : myView&&!shopView ? tr('写真を撮る','Take photo') : tr('ラベルを撮る','Take photo');
  if (myView) $('remember').textContent = enabled
    ? tr('購入した機材として登録','Save as purchased equipment')
    : tr('保存して次の機材へ','Save and register another');
});
if(myView&&!shopView){
  const autoOcrHint=document.createElement('small');autoOcrHint.textContent=tr('本体・型番ラベル・値札の写真を追加するたびに自動で文字認識します。','Each equipment, model label or price tag photo is automatically scanned.');
  $('photo-session').before(autoOcrHint);
}
if(shopView)$('purchase-shop-label').textContent=tr('店舗名・支店名や住所','Store, branch, or address');
const photoAlbum = equipmentPhotos.mount($('equipment-photos'),tr,
  input => scanPhoto({target:input},'tag'), input => scanPhoto({target:input},'label'),
  key => { if (key === 'tag') purchaseFlow.setPhoto(null); });
const draftPhotoGallery=document.createElement('div');draftPhotoGallery.id='draft-photo-gallery';draftPhotoGallery.hidden=true;
if(myView&&!shopView){$('photo-session').after(draftPhotoGallery);photoAlbum.attachGallery(draftPhotoGallery,false,onDraftPhotoRemoved);}
const photoReference=myView?mountPhotoReference():null;
if(myView)enableOcrCorrection();
function onDraftPhotoRemoved(){
  resetPhotoPreview();$('photo-text').hidden=!$('read-text').value.trim()||!photoAlbum.draftCount();$('photo-candidates').replaceChildren();$('photo-candidates').hidden=true;
  $('photo-status').textContent=tr('写真を登録予定から削除しました。入力済みの内容はそのままです。必要に応じて確認・修正してください。','Photo removed from this registration. Entered fields are unchanged; review and edit as needed.');
}

const knownBrands = CvalGearBrands.all;
const manufacturerAliases = new Map([
 ['ti','Texas Instruments'],['adi','Analog Devices'],['njr','Nisshinbo Micro Devices'],['st','STMicroelectronics'],
 ['ローディー','Lo-D'],['ローディ','Lo-D'],['オンキヨー','ONKYO'],['オンキョー','ONKYO'],['ケンウッド','KENWOOD'],['トリオ','TRIO'],['タンノイ','TANNOY'],
 ['デノン','DENON'],['デンオン','DENON'],['マランツ','Marantz'],['ヤマハ','Yamaha'],['ソニー','Sony'],['テクニクス','Technics'],['ラックスマン','LUXMAN'],['パイオニア','Pioneer'],['アキュフェーズ','Accuphase']
]);
const manufacturerKey = value => String(value||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3000-\u9fff]/g,'');
function standardBrand(value) {
  const name=CvalGearBrands.canonical(value);
  if(!name||knownBrands.includes(name))return name;
  const existing=CvalGearBrands.registered(saved).find(brand=>CvalGearBrands.identity(brand)===CvalGearBrands.identity(name));
  return existing?CvalGearBrands.canonical(existing):name;
}
const brandChoice = $('brand-choice');
const brandInput = form.elements.brand;
const otherBrand = '__other__';
const showAllBrand='__all__';
let allRegistrationBrands=false;
const brandTools=document.createElement('div');brandTools.style.cssText='display:none;gap:6px';
const brandSearch=document.createElement('input');brandSearch.type='search';brandSearch.placeholder=tr('共通メーカーリストを検索（任意）','Search manufacturer list (optional)');brandSearch.setAttribute('aria-label',brandSearch.placeholder);
const brandExpand=document.createElement('button');brandExpand.type='button';brandExpand.textContent=tr('基本メーカーに戻る','Return to basic manufacturers');
brandTools.append(brandSearch,brandExpand);brandChoice.closest('label').after(brandTools);
function refreshBrandChoices(current=brandChoice.value,requested=brandInput.value){
  const manual=current===otherBrand;
  const expanded=allRegistrationBrands||manual;
  const types=type?[type]:[],base=CvalGearBrands.options(saved,types,false);
  const related=type?CvalGearBrands.related(type):knownBrands;
  const all=expanded?CvalGearBrands.unique([...base,...related,...knownBrands,...CvalGearBrands.registered(saved)]):base;
  const q=allRegistrationBrands&&!manual?brandSearch.value.trim():'';
  const key=CvalGearBrands.identity(q);
  const names=all.filter(name=>!key||CvalGearBrands.identity(name).includes(key)||CvalGearBrands.identity(name)===CvalGearBrands.identity(requested));
  const selected=standardBrand(requested);
  if(!manual&&selected&&!names.some(x=>CvalGearBrands.identity(x)===CvalGearBrands.identity(selected)))names.push(selected);
  const placeholder=expanded?tr('共通メーカーから選ぶ','Choose a manufacturer from the full list'):tr('メーカーを選ぶ','Choose manufacturer');
  const nextOption=expanded?new Option(tr('リストにないメーカー（手入力）','Manufacturer not listed (manual entry)'),otherBrand):new Option(tr('その他（共通リストから選択）','Other (choose from full list)'),showAllBrand);
  brandChoice.replaceChildren(new Option(placeholder,''),...CvalGearBrands.unique(names).map(name=>new Option(name,name)),nextOption);
  brandTools.style.display=allRegistrationBrands&&!manual?'grid':'none';
  if(manual){brandChoice.value=otherBrand;brandInput.required=true;$('brand-other-control').hidden=false;return;}
  const matched=selected&&Array.from(brandChoice.options).find(o=>CvalGearBrands.identity(o.value)===CvalGearBrands.identity(selected));
  brandChoice.value=matched?.value||'';brandInput.value=matched?.value||'';brandInput.required=false;$('brand-other-control').hidden=true;
}
brandExpand.onclick=()=>{allRegistrationBrands=false;brandSearch.value='';refreshBrandChoices('', '');};
brandSearch.oninput=()=>refreshBrandChoices();
function setBrandChoice(value) {
  const standard=standardBrand(value);
  const registered=CvalGearBrands.registered(saved);
  const option=standard&&(knownBrands.some(x=>CvalGearBrands.identity(x)===CvalGearBrands.identity(standard))||registered.some(x=>CvalGearBrands.identity(x)===CvalGearBrands.identity(standard)))?standard:standard?otherBrand:'';
  allRegistrationBrands=false;brandSearch.value='';
  brandInput.value=standard;
  refreshBrandChoices(option,standard);
}
refreshBrandChoices('', '');
brandChoice.onchange = () => {
  if (brandChoice.value === showAllBrand) {
    allRegistrationBrands=true;brandSearch.value='';brandInput.value='';
    refreshBrandChoices('', '');
  } else if (brandChoice.value === otherBrand) {
    brandInput.value='';
    refreshBrandChoices(otherBrand,'');
    brandInput.focus();
  } else {
    setBrandChoice(brandChoice.value);
  }
  updateCatalogReference();
};

const publicModels = new Map();
let personalModels = new Map(Array.isArray(saved[type]) ? saved[type].map(model => [model.key, model]) : []);
const temporaryModels = new Map();
const specSelections = ["",""];
const specPickers=[];
let specTargetSlot=null;
let specCategory=Object.hasOwn(categories,params.get("type"))?type:"";
if(!myView&&specCategory&&location.hash.startsWith(handoffPrefix)){
  if(comparisonHandoff.has('my'))specSelections[0]=specKey('my',specCategory,comparisonHandoff.get('my'));
}
const specCandidates = new Map();
let specPublished = [], specPublicReady = false, specPublicError = false;
const referenceFields = [
  ['manufacturerUrl','メーカー製品ページ','Manufacturer product page'],
  ['manualUrl','取扱説明書・データシート','Manual / datasheet'],
  ['audioHeritageUrl','オーディオの足跡（機種ページ）','Audio Heritage (model page)'],
  ['schematicUrl','回路図・サービスマニュアル','Schematic / service manual'],
  ['source','その他の出典','Other source']
];
function safeReference(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value.trim())) return '';
  try {
    const url = new URL(value.trim());
    return url.hostname && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}
function referenceValues(values) {
  return Object.fromEntries(referenceFields.map(([key]) => [key, safeReference(values.get(key))]));
}
function makeReferenceInputs(container, model = {}) {
  for (const [key, ja, en] of referenceFields) {
    const label = document.createElement('label');
    label.textContent = tr(ja, en);
    const input = document.createElement('input');
    input.type = 'url';
    input.name = key;
    input.placeholder = 'https://';
    input.value = model[key] || '';
    label.append(input);
    container.append(label);
  }
}

// A verified exact-model URL is preferred; never invent a direct archive path.
function knownRepairLinks(model){
  const ref=equipmentPurchase.findProduct(model.brand,model.model);
  const audioHeritage=value=>{
    const url=safeReference(value);
    return url&&new URL(url).hostname.toLowerCase().replace(/^www\./,'')==='audio-heritage.jp'?url:'';
  };
  const sources=equipmentPurchase.productValues(model).productSources;
  return {
    audioHeritageUrl:safeReference(model.audioHeritageUrl)||audioHeritage(ref?.url)||audioHeritage(model.source)||Object.values(sources).map(audioHeritage).find(Boolean)||'',
    schematicUrl:safeReference(model.schematicUrl)||safeReference(ref?.schematicUrl)||''
  };
}
function repairResourceLinks(model){
  const section=document.createElement('div');section.className='reference-links gear-repair-resources';
  const direct=knownRepairLinks(model);
  const identity=[model.brand,model.model].map(x=>'"'+String(x||'').replace(/"/g,'').trim()+'"').join(' ');
  const query=q=>'https://www.google.com/search?q='+encodeURIComponent(q);
  const add=(url,label)=>{const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label+' ↗';section.append(a);};
  add(direct.audioHeritageUrl||query('site:audio-heritage.jp '+identity),direct.audioHeritageUrl?tr('オーディオの足跡','Audio Heritage'):tr('オーディオの足跡を検索','Search Audio Heritage'));
  add(direct.schematicUrl||query(identity+' (schematic OR "service manual" OR 回路図)'),direct.schematicUrl?tr('回路図・サービスマニュアル','Schematic / service manual'):tr('回路図を検索','Find a schematic'));
  return section;
}
function appendReferences(container, model, separateRepairLinks=false) {
  const links = document.createElement('span');
  links.className = 'reference-links';
  for (const [key, ja, en] of referenceFields) {
    if(separateRepairLinks&&['audioHeritageUrl','schematicUrl'].includes(key))continue;
    const href = safeReference(model[key]);
    if (!href) continue;
    const link = document.createElement('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = tr(ja, en) + ' ↗';
    links.append(link);
  }
  if (!links.childElementCount) return false;
  container.append(links);
  return true;
}
function editReferences(model, category) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = tr('リンクを編集','Edit links');
  const editor = document.createElement('form');
  const inputs = document.createElement('div');
  inputs.className = 'fields';
  const inferred=knownRepairLinks(model);
  makeReferenceInputs(inputs, {...model,audioHeritageUrl:model.audioHeritageUrl||inferred.audioHeritageUrl,schematicUrl:model.schematicUrl||inferred.schematicUrl});
  const save = document.createElement('button');
  save.textContent = tr('リンクを保存','Save links');
  editor.append(inputs, save);
  details.append(summary, editor);
  editor.onsubmit = event => {
    event.preventDefault();
    const updated = {...model, ...referenceValues(new FormData(editor))};
    const next = {...saved, [category]: saved[category].map(item => item.key === model.key ? updated : item)};
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch {
      $('model-list-status').textContent = tr('リンクを保存できませんでした。','Could not save links.');
      return;
    }
    saved = next;
    if(category===type){
      personalModels.set(model.key, updated);
      temporaryModels.delete(model.key);
    }
    $('model-list-status').textContent = model.model + tr(' のリンクを保存しました。',' links saved.');
    render();
  };
  return details;
}
makeReferenceInputs($('reference-fields'));
if (type === 'opamp' && !myView) {
  for (const record of data) {
    const key = modelKey(record.brand, record.name);
    publicModels.set(key, {
      key, brand:record.brand, model:record.name, source:record.source || '',
      specs:[record.input, record.ch, record.voltage, record.package, record.sr, record.gbw].map(value => value == null ? '' : String(value))
    });
  }
}
const wantStorageKey = 'sound-lab-want-list-v1';
let wanted = [];
let activeWanted;
let recentWantId, recentWantTimer;
function clearWantConfirmation(){
  clearTimeout(recentWantTimer);
  recentWantId=undefined;
  const banner=$('want-save-confirmation');
  if(banner){banner.hidden=true;banner.textContent='';delete banner.dataset.wantId;}
  $('candidates-list')?.querySelectorAll('.want-item--recent').forEach(card=>card.classList.remove('want-item--recent'));
}
function showWantConfirmation(candidate){
  const banner=$('want-save-confirmation'),group=$('want-list-group');
  if(!banner||!group)return;
  clearWantConfirmation();
  recentWantId=candidate.id;
  banner.dataset.wantId=candidate.id;
  const name=candidate.brand+' '+candidate.model;
  banner.textContent=tr(name+' をWANT LISTに入れました',name+' added to WANT LIST');
  banner.hidden=false;
  group.open=true;
  const bulk=$('candidates-list').querySelector('[data-bulk-sources]');
  if(bulk)bulk.open=false;
  const card=[...$('candidates-list').querySelectorAll('.want-item')].find(item=>item.dataset.wantId===candidate.id);
  if(card){card.classList.add('want-item--recent');card.open=false;}
  recentWantTimer=setTimeout(()=>{
    recentWantId=undefined;
    $('candidates-list').querySelectorAll('.want-item--recent').forEach(item=>item.classList.remove('want-item--recent'));
  },12000);
  // Release an active form field (including the mobile keyboard) before moving to the result.
  if(form.contains(document.activeElement))document.activeElement.blur();
  window.scrollTo({top:0,left:0,behavior:'auto'});
  requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'auto'}));
}
try {
  const stored = JSON.parse(localStorage.getItem(wantStorageKey) || '[]');
  if (Array.isArray(stored)) wanted = stored;
} catch {}
function saveWanted(next) {
  localStorage.setItem(wantStorageKey, JSON.stringify(next));
  wanted = next;
  renderWanted();
  renderSpecComparison();
}
function deleteUnusedPhotos(removed){
  const remaining=[...wanted,...Object.values(saved).filter(Array.isArray).flat()];
  const refs=item=>[...Object.values(item.photos||{}),item.record?.tag,item.purchase?.tag,item.discoveryRecord?.tag].filter(Boolean);
  const used=new Set(remaining.flatMap(refs));
  equipmentPhotos.discard([...new Set(refs(removed))].filter(id=>!used.has(id)));
}
function deleteButton(name,remove,wantOnly=false){
  const box=document.createElement('span');
  box.className='record-delete';
  const button=document.createElement('button');
  button.type='button';
  button.textContent=wantOnly?tr('WANT LISTから削除','Remove from WANT LIST'):tr('削除','Delete');
  button.setAttribute('aria-label',name+tr('を削除',' — Delete'));
  button.setAttribute('aria-expanded','false');
  const confirmActions=document.createElement('span');
  confirmActions.className='record-delete-confirm row';
  confirmActions.hidden=true;
  const message=document.createElement('span');
  message.textContent=wantOnly?tr(name+'をWANT LISTから削除しますか？ 保存した店頭チェックの記録も削除されます。','Remove '+name+' and its saved store check from WANT LIST?'):tr(name+'を削除しますか？','Delete '+name+'?');
  const cancel=document.createElement('button');
  cancel.type='button';
  cancel.textContent=tr('キャンセル','Cancel');
  const confirm=document.createElement('button');
  confirm.type='button';
  confirm.textContent=tr('削除する','Delete this record');
  button.onclick=()=>{
    confirmActions.hidden=false;
    button.setAttribute('aria-expanded','true');
    cancel.focus();
  };
  cancel.onclick=()=>{
    confirmActions.hidden=true;
    button.setAttribute('aria-expanded','false');
    button.focus();
  };
  confirm.onclick=()=>{
    if(form.dataset.saving){
      $('notice').textContent=tr('保存が終わってから削除してください。','Wait until saving finishes, then delete.');
      return;
    }
    try{remove();}
    catch{$('notice').textContent=tr('削除できませんでした。','Could not delete the record.');}
  };
  confirmActions.append(message,cancel,confirm);
  box.append(button,confirmActions);
  return box;
}
const wantSourceKey = 'sound-lab-want-sources-v1';
const wantExtraSources = [
  ['hifido','ハイファイ堂（名古屋・大須ほか）','HiFi-Do (Osu, Nagoya +)','https://www.hifido.co.jp/'],
  ['afro','アフロオーディオ（横浜・通販拠点）','Afro Audio (Yokohama, online base)','https://www.afroaudio.jp/'],
  ['uaudio','U-AUDIO（東京・神保町）','U-AUDIO (Jimbocho, Tokyo)','https://www.u-audio.com/'],
  ['avac','アバック（神奈川・横浜ほか）','AVAC (Yokohama +)','https://www.avac.co.jp/buy/used/'],
  ['ippinkan','逸品館（大阪・日本橋）','Ippinkan (Nipponbashi, Osaka)','https://e.ippinkan.com/'],
  ['audiounion','オーディオユニオン（東京・御茶ノ水ほか）','Audio Union (Ochanomizu, Tokyo +)','https://www.audiounion.jp/'],
  ['otai','オタイオーディオ（愛知・北名古屋）','OTAI AUDIO (Kitanagoya, Aichi)','https://www.otaiweb.com/audio/shop-category-used.html'],
  ['kloss','クロスオーディオ（静岡・磐田）','Kloss Audio (Iwata, Shizuoka)','https://www.kloss.co.jp/'],
  ['tereon','テレオン（東京・秋葉原）','Tereon (Akihabara, Tokyo)','https://www.tereon-tsuhan.com/'],
  ['yahooauctions','Yahoo!オークション','Yahoo! Auctions','https://auctions.yahoo.co.jp/'],
  ['mercari','メルカリ','Mercari','https://jp.mercari.com/']
];
function wantSearchTargets(items){
  const direct={
    offmall:q=>'https://netmall.hardoff.co.jp/search/?q='+encodeURIComponent(q)+'&s=7',
    yahooauctions:q=>'https://auctions.yahoo.co.jp/search/search?p='+encodeURIComponent(q),
    mercari:q=>'https://jp.mercari.com/search?keyword='+encodeURIComponent(q)+'&status=on_sale'
  };
  const sources=[['offmall','オフモール','OFF Mall','https://netmall.hardoff.co.jp/'],...wantExtraSources];
  return items.flatMap(item=>{
    const query=[item.brand,item.model].filter(Boolean).join(' ').trim();
    if(!query)return [];
    const targets=sources.filter(([key])=>key==='offmall'||item.monitoringSources?.[key]===true).map(([key,ja,en,home])=>{
      const viaGoogle=!direct[key];
      const site=key==='otai'?'otaiweb.com/audio':new URL(home).hostname;
      const url=viaGoogle?'https://www.google.com/search?q='+encodeURIComponent('site:'+site+' '+query):direct[key](query);
      const label=key==='yahooauctions'?tr('Yahoo!オークション（開催中）','Yahoo! Auctions (active)'):
        key==='mercari'?tr('メルカリ（販売中）','Mercari (on sale)'):tr(ja,en);
      return {query,label,url,viaGoogle};
    });
    // History is distinct from active offers. External search pages do not
    // expose a verified exact sale-date filter; do not treat their full results
    // or aggregate prices as the requested one-month window.
    if(item.monitoringSources?.yahooauctions===true)targets.push({query,label:tr('Yahoo!オークション（落札済み）','Yahoo! Auctions (sold)'),url:'https://auctions.yahoo.co.jp/closedsearch/closedsearch?p='+encodeURIComponent(query),history:true});
    if(item.monitoringSources?.mercari===true)targets.push({query,label:tr('メルカリ（売り切れ・新しい順）','Mercari (sold out, newest first)'),url:'https://jp.mercari.com/search?keyword='+encodeURIComponent(query)+'&status=sold_out&sort=created_time&order=desc',history:true});
    return targets;
  });
}
function wantHistoryRange(){
  const today=new Date(),from=new Date(today);
  from.setDate(1);from.setMonth(from.getMonth()-1);
  from.setDate(Math.min(today.getDate(),new Date(from.getFullYear(),from.getMonth()+1,0).getDate()));
  const fmt=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('/');
  return fmt(from)+' ～ '+fmt(today);
}
function startWantRun(item,panel){
  if(!panel)return;
  const targets=wantSearchTargets([item]);
  if(!targets.length)return;
  panel.replaceChildren();panel.hidden=false;
  const heading=document.createElement('strong');
  heading.textContent=tr('今すぐ巡回：検索先 '+targets.length+' 件','Search now: '+targets.length+' destinations');
  const status=document.createElement('p');
  status.setAttribute('role','status');
  const current=document.createElement('a');current.target='_blank';current.rel='noopener noreferrer';
  const actions=document.createElement('div');actions.className='row';
  const next=document.createElement('button');next.type='button';next.className='want-run-button';
  const close=document.createElement('button');close.type='button';close.textContent=tr('閉じる','Close');
  close.onclick=()=>{panel.hidden=true;panel.replaceChildren();};
  actions.append(next,close);
  const note=document.createElement('small');
  note.textContent=tr('手動巡回です。各サイトの検索ページを1件ずつ別タブで開きます。価格・在庫は開いたページでご確認ください。Google経由の検索は販売済み情報を含むことがあります。','Manual search opens one result page at a time in a new tab. Check price and availability on the website. Google results may include sold items.');
  const historyNote=document.createElement('p');historyNote.className='want-history-note';
  if(targets.some(destination=>destination.history)){
    historyNote.textContent=tr('終了・売却済み：確認対象 '+wantHistoryRange()+'（直近1か月）。Yahoo!オークションは落札日を確認してください（落札されなかった終了品は対象外）。メルカリの売却日は正確に取得できません。外部検索画面ではこの期間で自動絞り込みできないため、期間外の商品も表示されます。','Sold history: review '+wantHistoryRange()+' (last calendar month). Check closing dates on Yahoo! Auctions (unsold auctions are excluded). Exact Mercari sale dates are unavailable. External results are not automatically date-filtered and may include older items.');
  }else historyNote.hidden=true;
  const all=document.createElement('details');all.open=true;const summary=document.createElement('summary');
  summary.textContent=tr('すべての検索リンク（'+targets.length+'件）','All search links ('+targets.length+')');all.append(summary);
  const links=document.createElement('ol');
  for(const destination of targets){
    const row=document.createElement('li'),link=document.createElement('a');
    link.href=destination.url;link.target='_blank';link.rel='noopener noreferrer';
    link.textContent=destination.query+' — '+destination.label+(destination.viaGoogle?tr('（Google経由）',' (via Google)'):'')+' ↗';row.append(link);links.append(row);
  }
  all.append(links);panel.append(heading,status,current,actions,note,historyNote,all);
  let nextIndex=0;
  function openNext(){
    const destination=targets[nextIndex];if(!destination)return;
    nextIndex++;
    status.textContent=tr('検索先 '+nextIndex+' / '+targets.length,'Destination '+nextIndex+' / '+targets.length);
    current.href=destination.url;current.textContent=destination.query+' — '+destination.label+(destination.viaGoogle?tr('（Google経由）',' (via Google)'):'')+' ↗';
    next.textContent=nextIndex<targets.length?tr('次の巡回先を開く','Open next search'):tr('最後の検索先です','Last search destination');
    next.disabled=nextIndex>=targets.length;
    // One browser tab per deliberate click; the link remains available if popups are blocked.
    window.open(destination.url,'_blank','noopener,noreferrer');
  }
  next.onclick=openNext;
  panel.scrollIntoView({block:'nearest',behavior:'auto'});
  openNext();
}
function renderWantSources(list,candidate) {
  const details=document.createElement('details');details.style.width='100%';details.dataset.extraSources='true';
  const summary=document.createElement('summary');
  summary.textContent=tr('追加巡回先の設定（任意）','Optional additional sources');
  details.append(summary);
  const standard=document.createElement('small');standard.textContent=tr('オフモール：標準巡回先（通知ON時）','OFF Mall: default when alerts enabled');list.append(standard);
  let prefs=candidate.monitoringSources||{};
  for(const [key,ja,en] of wantExtraSources){
    const label=document.createElement('label'), input=document.createElement('input');
    input.type='checkbox'; input.checked=prefs[key]===true;
    input.onchange=()=>{try{const next={...prefs,[key]:input.checked};const current=wanted.find(item=>item.id===candidate.id);if(!current||form.dataset.saving)throw Error('busy');const updated={...current,monitoringSources:next};saveWanted(wanted.map(item=>item.id===candidate.id?updated:item));if(activeWanted?.id===candidate.id)activeWanted=updated;prefs=next;}catch{input.checked=prefs[key]===true;$('candidate-status').textContent=tr('設定を保存できませんでした。','Could not save settings.');}};
    label.style.display='flex';label.style.alignItems='center';label.style.gap='8px';input.style.width='20px';input.style.flex='none';label.append(input,document.createTextNode(tr(ja,en))); details.append(label);
  }
  const note=document.createElement('small');
  note.textContent=tr('追加巡回先は任意です。手動の「今すぐ巡回」は通知ON/OFFに関係なく使えます。自動巡回・通知は準備中です。','Additional sources are optional. Manual Search now works regardless of notification settings. Automatic monitoring and alerts are not yet available.');
  details.append(note);list.append(details);
}
function renderWanted() {
  const list = $('candidates-list');
  $('candidate-panel').hidden = !shopView;
  if (!shopView) return;
  // Remove legacy list-wide controls even when an older HTML page is cached.
  $('want-run-now')?.remove();
  $('want-run-panel')?.remove();
  if ($('shop-map-panel')?.open) renderShopMap();
  const expanded=new Set([...list.querySelectorAll('.want-item[open]')].map(card=>card.dataset.wantId));const extraExpanded=new Set([...list.querySelectorAll('.want-item [data-extra-sources][open]')].map(el=>el.closest('.want-item').dataset.wantId));const bulkOpen=list.querySelector('[data-bulk-sources]')?.open;
  list.replaceChildren();
  if(wanted.length){
    const bulk=document.createElement('details'),title=document.createElement('summary');title.textContent=tr('巡回先：オフモール（標準）','Monitoring: OFF Mall (default)');bulk.append(title);bulk.dataset.bulkSources='true';bulk.open=!!bulkOpen;const heading=document.createElement('small');heading.textContent=tr('追加巡回先の一括設定（任意）','Bulk optional sources');bulk.append(heading);
    for(const [key,ja,en,url] of wantExtraSources){
      const row=document.createElement('div');row.className='row';const name=document.createElement('a');name.href=url;name.target='_blank';name.rel='noopener noreferrer';name.textContent=tr(ja,en)+' ↗';row.append(name);
      for(const enabled of [true,false]){const button=document.createElement('button');button.type='button';button.textContent=enabled?tr('全件ON','All on'):tr('全件OFF','All off');button.onclick=()=>{
        if(form.dataset.saving)return;
        if(!confirm(tr(ja+'の巡回設定を全機材で'+(enabled?'ON':'OFF')+'にしますか？',en+': change all items?')))return;
        try{saveWanted(wanted.map(item=>({...item,monitoringSources:{...item.monitoringSources,[key]:enabled}})));if(activeWanted)activeWanted=wanted.find(item=>item.id===activeWanted.id);$('candidate-status').textContent=tr('一括設定を保存しました。','Bulk settings saved.');}catch{$('candidate-status').textContent=tr('設定を保存できませんでした。','Could not save settings.');}
      };row.append(button);}bulk.append(row);
    }
    const note=document.createElement('small');note.textContent=tr('登録済み機材の巡回先のみ変更します。通知ON/OFFは変更しません。','Changes sources for existing items only, not alert switches.');bulk.append(note);list.append(bulk);
  }
  if (!wanted.length) {
    list.append(document.createTextNode(tr('気になった機材は、購入せずにここへ保存できます。','Save equipment here before you decide to buy.')));
    return;
  }
  for (const candidate of wanted) {
    const entry = document.createElement('div');
    entry.className = 'model-entry row';
    const name = document.createElement('strong');
    name.textContent = candidate.brand + ' ' + candidate.model;
    const detail = document.createElement('small');
    const price = candidate.record.price;
    const condition=equipmentPurchase.conditions.find(([key])=>key===candidate.record.condition);
    detail.textContent = [candidate.record.date,candidate.record.shop,condition?tr(...condition.slice(1)):'',price ? new Intl.NumberFormat().format(price) + tr(' 円',' JPY') : ''].filter(Boolean).join(' · ');
    const open = document.createElement('button');
    open.type = 'button';
    open.textContent = tr('開く','Open');
    open.onclick = () => openWanted(candidate);
    const purchased=document.createElement('a');
    purchased.textContent=tr('購入したのでマイ機材へ →','Purchased: open My Equipment →');
    purchased.href=purchaseRegistrationURL(candidate.id);
    const compare=document.createElement('a');
    compare.textContent=tr('比較に入れる','Add to comparison');
    const card=document.createElement('details'),summary=document.createElement('summary');
    card.className='want-item';card.classList.toggle('want-item--recent',candidate.id===recentWantId);card.dataset.wantId=candidate.id;card.open=expanded.has(candidate.id);summary.append(name,detail);if(isDiscPlayer(candidate.category))appendGearCategoryLabel(summary,candidate.category,candidate);card.append(summary,entry);
    purchased.style.cssText='display:block;width:100%;box-sizing:border-box;text-align:center;padding:14px 10px;background:#365b80;color:white;border-radius:8px;font-weight:bold;text-decoration:none';entry.append(purchased);
    const onlinePurchase=document.createElement('a');onlinePurchase.textContent=tr('ヤフオク・メルカリから購入情報を取り込む','Import Yahoo! Auctions / Mercari purchase');onlinePurchase.href=purchaseRegistrationURL(candidate.id);
    const onlineURL=new URL(onlinePurchase.href,location.href);onlineURL.searchParams.set('online','1');onlinePurchase.href=onlineURL.href;
    onlinePurchase.style.cssText='display:block;width:100%;box-sizing:border-box;text-align:center;padding:12px 8px;border:1px solid #82b1d3;border-radius:8px;color:#eff8ff;text-decoration:none;font-weight:700';
    entry.append(onlinePurchase,open);open.textContent=tr('登録内容を開く・編集','Open / edit saved record');
    const runItem=document.createElement('button');runItem.type='button';runItem.className='want-run-button';
    runItem.textContent=tr('この機材を今すぐ巡回','Search this item now');
    runItem.style.cssText='width:100%;background:#315b78;color:white;border-color:#82b1d3;font-weight:700;min-height:44px';
    const itemRunPanel=document.createElement('div');itemRunPanel.className='want-run-item-panel';itemRunPanel.hidden=true;
    runItem.onclick=()=>startWantRun(wanted.find(item=>item.id===candidate.id)||candidate,itemRunPanel);
    const alertLabel=document.createElement('label'), alertInput=document.createElement('input');
    alertInput.type='checkbox';alertInput.checked=candidate.monitoringEnabled===true;
    alertLabel.append(alertInput,document.createTextNode(tr('入荷・価格通知（準備中）','Listing and price alerts (not yet active)')));
    alertInput.onchange=()=>{
      if(form.dataset.saving){alertInput.checked=candidate.monitoringEnabled===true;return;}
      const updated={...(wanted.find(item=>item.id===candidate.id)||candidate),monitoringEnabled:alertInput.checked};
      try{saveWanted(wanted.map(item=>item.id===candidate.id?updated:item));if(activeWanted?.id===candidate.id)activeWanted=updated;}
      catch{alertInput.checked=candidate.monitoringEnabled===true;$('candidate-status').textContent=tr('通知設定を保存できませんでした。','Could not save alert preference.');}
    };
    alertLabel.style.display='flex';alertLabel.style.alignItems='center';alertLabel.style.gap='8px';alertInput.style.width='20px';alertInput.style.flex='none';entry.append(alertLabel);renderWantSources(entry,candidate);entry.querySelector('[data-extra-sources]').open=extraExpanded.has(candidate.id);
    // Keep the search action with the individual machine's source settings.
    entry.append(runItem,itemRunPanel);
    const listings=candidate.record.marketListings||[], history=candidate.record.observations||[];
    if(listings.length||history.length>1){const info=document.createElement('small');info.textContent=[listings.length?tr('通販掲載価格 '+listings.length+'件','Online listings: '+listings.length):'',history.length>1?tr('店頭価格履歴 '+history.length+'件','Tag history: '+history.length):''].filter(Boolean).join(' · ');entry.append(info);}
    if(Object.hasOwn(categories,candidate.category)){
      compare.href=specPageUrl(candidate.category,candidate.id,'want');
    }else{
      const label=document.createElement('label'),select=document.createElement('select');
      label.textContent=tr('比較する機器の種類','Equipment type for comparison');
      select.append(new Option(tr('種類を選ぶ','Choose a type'),''),...Object.entries(categories).map(([key,words])=>new Option(tr(...words),key)));
      select.onchange=()=>{
        if(select.value)compare.href=specPageUrl(select.value,candidate.id,'want');
        else compare.removeAttribute('href');
      };
      label.append(select);
      entry.append(label);
    }
    entry.append(compare,deleteButton(name.textContent,()=>{
      saveWanted(wanted.filter(item=>item.id!==candidate.id));
      if($('want-save-confirmation')?.dataset.wantId===candidate.id)clearWantConfirmation();
      if(activeWanted?.id===candidate.id){
        activeWanted=undefined;
      }else{
        deleteUnusedPhotos(candidate);
      }
      $('candidate-status').textContent=tr('WANT LISTから削除しました。','Removed from WANT LIST.');
    },true));
    const album = equipmentPhotos.render(candidate.photos || {},tr);
    if (album) entry.append(album);
    list.append(card);
  }
}
async function openWanted(candidate) {
  if (form.dataset.saving) return;
  revealRegistrationForm();
  activeWanted = candidate;
  photoReference?.setSavedPhotos([],candidate.id);
  if(myView&&!shopView)document.body.classList.add('purchase-handoff');
  resetPhotoPreview();
  photoAlbum.inherit(candidate.photos);
  photoReference?.refresh();
  $('read-text').value = typeof candidate.record.ocrText==='string' ? candidate.record.ocrText : String(candidate.record.faultOCR||'');
  $('photo-text').hidden = !$('read-text').value.trim();
  $('photo-text').open = false;
  if($('ocr-correction-status'))$('ocr-correction-status').hidden=true;
  $('photo-candidates').replaceChildren();
  $('photo-candidates').hidden = true;
  $('photo-status').textContent = '';
  setBrandChoice(candidate.brand);
  form.elements.model.value = candidate.model;
  $('category').value = Object.hasOwn(categories,candidate.category) ? candidate.category : '';
  $('category').onchange();
  if($('gear-sacd-support'))$('gear-sacd-support').value=sacdValue(candidate);
  const savedRefs = candidate.references || {};
  for (const [name] of referenceFields) form.elements[name].value = savedRefs[name] || '';
  purchaseFlow.reset(true);
  purchaseFlow.restore(candidate.record);
  updateCatalogReference();
  $('add-panel').open = true;
  $('add-panel').scrollIntoView({block:'start'});
  // Saved photos are references only: do not add them to the draft or resave them.
  const original = activeWanted, tagId=candidate.record.tag;
  const refs=Object.entries(candidate.photos||{}).filter(([,id])=>id&&id!==tagId);
  if(tagId)refs.push(['tag',tagId]);
  const unique=new Map(refs.map(([key,id])=>[id,key]));
  const loaded=await Promise.all([...unique].map(async ([id,key])=>{
    try {const file=await equipmentPurchase.readTag(id);return file?{key,id,file}:null;}
    catch{return null;}
  }));
  if(activeWanted!==original)return;
  const photos=loaded.filter(Boolean);
  photoReference?.setSavedPhotos(photos,candidate.id);
  const tag=photos.find(item=>item.id===tagId);
  if(tag&&!previewURL&&!photoAlbum.removed('tag')){
    purchaseFlow.setPhoto(tag.file,true);
    showPhotoPreview(tag.file);
  }else if(tagId&&!tag){
    $('notice').textContent=tr('保存した値札写真を開けませんでした。','Could not open the saved tag photo.');
  }
}
function purchaseRegistrationURL(id){
  return 'equipment.html?view=my&lang='+tr('ja','en')+'&candidate='+encodeURIComponent(id)+'#add-panel';
}
async function saveStoreCheck() {
  if (form.dataset.saving) return;
  const brand = standardBrand(brandInput.value);
  const model = form.elements.model.value.trim();
  const status = $('notice');
  if (!brand || !model) {
    status.textContent = tr('メーカーと型番を確認してください。','Check the manufacturer and model.');
    (!brand ? brandChoice.value === otherBrand ? brandInput : brandChoice : form.elements.model).focus();
    return;
  }
  form.dataset.saving = 'true';
  photoButtons.forEach(button => { button.disabled = true; });
  const previous = activeWanted;
  let record, album;
  try {
    album = await photoAlbum.save(previous?.photos);
    await purchaseFlow.updateProductReference(true);
    record = await purchaseFlow.record(true,album.refs.tag);
    // Keep the editable OCR working text, separately from the original fault OCR.
    record.ocrText=$('read-text').value;
    if (!record.tag && !photoAlbum.removed('tag') && previous?.record.tag) record.tag = previous.record.tag;
    const references = referenceValues(new FormData(form));
    const candidate = {id:previous?.id || record.id,gearId:previous?.gearId || previous?.id || record.id,category:$('category').value,brand,model,...registrationSacdFields($('category').value,previous),record,references,monitoringEnabled:previous?.monitoringEnabled===true,monitoringSources:previous?.monitoringSources||{},photos:album.refs,...(previous?.specifications?{specifications:previous.specifications}:{})};
    saveWanted([candidate,...wanted.filter(item => item.id !== candidate.id)]);
    if (previous?.record.tag && previous.record.tag !== record.tag) deleteUnusedPhotos(previous);
    activeWanted = undefined;
    form.reset();
    purchaseFlow.reset(true);
    photoAlbum.reset();
    setBrandChoice('');
    $('category').value = type;
    resetPhotoPreview();
    $('photo-text').hidden = true;
    $('photo-candidates').replaceChildren();
    $('photo-candidates').hidden = true;
    $('photo-status').textContent = '';
    updateCatalogReference();
    $('photo-session').textContent = '';
    status.textContent = '';
    showWantConfirmation(candidate);
  } catch {
    equipmentPhotos.discard(album?.created);
    if (record?.tag && record.tag !== previous?.record.tag && record.tag !== album?.refs.tag) equipmentPurchase.deleteTag(record.tag).catch(() => {});
    status.textContent = tr('WANT LISTに保存できませんでした。','Could not save to WANT LIST.');
  } finally {
    delete form.dataset.saving;
    photoButtons.forEach(button => { button.disabled = false; });
  }
 }
$('keep-candidate').onclick=()=>saveStoreCheck();
if($('shop-to-equipment'))$('shop-to-equipment').onclick=()=>saveShopPurchase();
function showShopPurchaseConfirmation(entry,category,wantRetained){
  $('shop-purchase-confirmation')?.remove();
  clearWantConfirmation();
  const panel=document.createElement('section');panel.id='shop-purchase-confirmation';
  panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');
  const title=document.createElement('h2');
  title.textContent=tr(entry.brand+' '+entry.model+' を保有機材に登録しました','Registered '+entry.brand+' '+entry.model+' in MY GEAR');
  const detail=document.createElement('p'),purchase=entry.purchase;
  const condition=equipmentPurchase.conditions.find(item=>item[0]===purchase.condition);
  detail.textContent=[tr(...categories[category]),purchase.price!=null?tr('購入価格 '+purchase.price.toLocaleString('ja-JP')+' 円','Purchase price ¥'+purchase.price.toLocaleString('en-US')):tr('購入価格 未入力','Purchase price not entered'),condition?tr(condition[1],condition[2]):'',purchase.shop,purchase.date].filter(Boolean).join(' ・ ');
  panel.append(title,detail);
  const values=[];
  if(purchase.releaseYear)values.push(tr('発売年 '+purchase.releaseYear+' 年','Release year '+purchase.releaseYear));
  if(purchase.listPrice)values.push(tr('定価 '+purchase.listPrice.toLocaleString('ja-JP')+' 円','Original list price ¥'+purchase.listPrice.toLocaleString('en-US')));
  if(Object.values(entry.photos||{}).some(Boolean)||purchase.tag)values.push(tr('写真保存済み','Photo saved'));
  if(values.length){const line=document.createElement('p');line.textContent=values.join(' ・ ');panel.append(line);}
  if(wantRetained){const line=document.createElement('p');line.textContent=tr('MY GEARへの登録は完了しましたが、元のWANT LIST候補が残っています。','MY GEAR saved, but the original WANT LIST item remains.');panel.append(line);}
  const link=document.createElement('a');link.href='equipment.html?view=my&lang='+tr('ja','en')+'#recent-gear';link.textContent=tr('MY GEARで登録した機材を見る →','View registered equipment in MY GEAR →');panel.append(link);
  $('heading').after(panel);
  if(form.contains(document.activeElement))document.activeElement.blur();
  window.scrollTo({top:0,left:0,behavior:'auto'});
  requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'auto'}));
}
async function saveShopPurchase(){
  if(form.dataset.saving)return;
  const brand=standardBrand(brandInput.value),model=form.elements.model.value.trim(),category=$('category').value;
  const status=$('notice'),button=$('shop-to-equipment');
  button.parentElement.after(status);
  if(!brand||!model){gearSaveError(tr('メーカーと型番を確認してください。','Check the manufacturer and model.'));(!brand?brandChoice.value===otherBrand?brandInput:brandChoice:form.elements.model).focus();return;}
  if(!Object.hasOwn(categories,category)){gearSaveError(tr('登録する機器の種類を選んでください。','Choose the equipment type.'));$('category').focus();return;}
  if(!form.reportValidity())return;
  form.dataset.saving='true';photoButtons.forEach(b=>b.disabled=true);photoAlbum.setLocked(true);
  status.textContent=tr('機材と写真を保存しています… この画面のままお待ちください。','Saving equipment and photos… Please keep this screen open.');
  const previous=activeWanted;
  let album,record,entry,written=false,verified=false,wantRetained=false;
  try{
    readOwnedForRegistration();
    await purchaseFlow.updateProductReference(true);
    album=await photoAlbum.save(previous?.photos);
    // The already-entered tag price, condition, OCR, notes and lookup details become
    // both the discovery record and the first purchase event, without a WANT detour.
    record=await purchaseFlow.record(true,album.refs.tag);
    if(!record)throw Error('Missing purchase record');
    if(!record.tag&&!photoAlbum.removed('tag')&&previous?.record.tag)record.tag=previous.record.tag;
    const purchase={...record,events:[{date:record.date,stage:'purchased',symptoms:record.notes||'',action:'',remaining:''}]};
    const data=new FormData(form),references=referenceValues(data);
    const inferred=knownRepairLinks({brand,model,...references});for(const k of ['audioHeritageUrl','schematicUrl'])references[k] ||= inferred[k];
    const gearId=previous?.gearId||previous?.id||record.id,key=JSON.stringify([modelKey(brand,model),purchase.id]);
    entry={key,registeredAt:new Date().toISOString(),gearId,brand,model,...registrationSacdFields(category,previous),...references,purchase,discoveryRecord:record,discoveryReferences:references,photos:album.refs,
      ...(previous?.specifications?{specifications:previous.specifications,specSources:previous.specSources}:{}),
      specs:fieldsFor(category).map((_,i)=>String(data.get('spec'+i)||'').trim())};
    const enriched=equipmentPurchase.fillProduct(entry,equipmentPurchase.findProduct(brand,model));if(enriched)entry=equipmentPurchase.withProduct(entry,enriched);
    // Read just before the write, keeping every existing category and individual.
    const current=readOwnedForRegistration();
    if(Object.values(current).flat().some(item=>item.gearId===gearId||item.key===key))throw Error('Gear already registered');
    localStorage.setItem(storageKey,JSON.stringify({...current,[category]:[...(current[category]||[]),entry]}));
    written=true;
    const check=readOwnedForRegistration();
    if(!check[category]?.some(item=>item.key===key&&item.gearId===gearId))throw Error('Saved gear could not be read back');
    verified=true;saved=check;
    // Only a previously saved candidate is removed, and only after MY GEAR is verified.
    if(previous){
      try{
        const latest=JSON.parse(localStorage.getItem(wantStorageKey)||'[]');
        if(!Array.isArray(latest))throw Error('Invalid WANT data');
        saveWanted(latest.filter(item=>item.id!==previous.id));
      }catch{wantRetained=true;}
    }
    activeWanted=undefined;form.reset();purchaseFlow.reset(true);photoAlbum.reset();setBrandChoice('');$('category').value=type;
    resetPhotoPreview();$('photo-text').hidden=true;$('photo-candidates').replaceChildren();$('photo-candidates').hidden=true;$('photo-status').textContent='';$('photo-session').textContent='';updateCatalogReference();
    status.textContent='';
    document.body.classList.add('shop-start');$('add-panel').open=true;
    showShopPurchaseConfirmation(entry,category,wantRetained);
  }catch(error){
    console.error('Direct shop purchase registration failed',error);
    if(!written){
      equipmentPhotos.discard(album?.created);
      if(record?.tag&&record.tag!==previous?.record.tag&&record.tag!==album?.refs.tag)equipmentPurchase.deleteTag(record.tag).catch(()=>{});
      gearSaveError(tr('保有機材に登録できませんでした。入力内容を保持しています。','Could not register equipment. Your inputs are preserved.'));
    }else if(verified){
      showShopPurchaseConfirmation(entry,category,wantRetained);
    }else{
      gearSaveError(tr('保存結果を確認できませんでした。重複を避けるため、再登録する前にMY GEARをご確認ください。','Could not verify the save. Check MY GEAR before retrying to avoid duplicates.'));
      return;
    }
  }finally{
    delete form.dataset.saving;photoAlbum.setLocked(false);photoButtons.forEach(b=>b.disabled=false);
  }
}
if (myView) {
  $('my-options').hidden = true;
  $('my-exports').hidden = shopView;
  $('model-list').before($('my-options'));
  $('heading').textContent = shopView ? tr('店頭チェック','In-store price check') : tr('マイ機材登録','My Equipment registration');
  $('add-panel').open = true;
  $('add-title').textContent = tr('機材を登録','Register equipment');
  $('my-options').before($('add-panel'));
  $('temporary').hidden = true;
  purchaseFlow.selectMode(shopView);
  const order = ['cd','dvd','lp','dac','preamp','power','integrated','opamp','speaker','compo','other'];
  $('category-control').hidden = false;
  const category = $('category');
  category.required = !shopView;
  category.replaceChildren(new Option(tr('機器の種類を選ぶ','Choose equipment type'), ''), ...order.map(key => new Option(tr(...categories[key]), key)));
  category.value = type;
  const sacdField=document.createElement('label');sacdField.textContent=tr('SACD対応（SACD層の再生）','SACD support (actual SACD layer)');
  const sacdControl=sacdSelect();sacdControl.id='gear-sacd-support';sacdField.append(sacdControl);$('category-control').after(sacdField);
  const refreshSacdField=()=>{sacdField.hidden=!isDiscPlayer(category.value);};
  refreshSacdField();
  category.onchange = () => {
    type = category.value;
    refreshSacdField();
    brandSearch.value='';allRegistrationBrands=false;
    fields = fieldsFor(type);
    personalModels = new Map(Array.isArray(saved[type]) ? saved[type].map(model => [model.key, model]) : []);
    temporaryModels.clear();
    renderSpecFields();
    applyPhotoArchitecture();
    updateCatalogReference();
    render();
  };
  $('export').onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(saved, null, 2)], {type:'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'my-equipment.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
} else if (location.hash === '#add-panel') {
  $('add-panel').open = true;
}
function listedModels() {
  return new Map([...publicModels, ...personalModels, ...temporaryModels]);
}
function renderSpecFields() {
  $('specs').replaceChildren();
  for (const [i, words] of fields.entries()) {
    const label = document.createElement('label');
    label.textContent = tr(...words);
    const input = document.createElement('input');
    input.name = 'spec' + i;
    input.maxLength = 240;
    label.append(input);
    $('specs').append(label);
  }
}
renderSpecFields();
// Display recorded acquisition amount separately from shipping and original retail price.
function ownedGearSale(model){return Array.isArray(model.gearCard?.events)?model.gearCard.events.find(event=>event.type==='sale'):undefined;}
function appendOwnedGearPrice(element,model){
  const amount=value=>value!==null&&value!==undefined&&String(value).trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=0?Number(value):null;
  const paid=amount(model.purchase?.basePrice??model.purchase?.price);
  const list=amount(model.purchase?.listPrice??model.listPrice);
  if(paid===null&&list===null)return;
  const yen=value=>tr(new Intl.NumberFormat('ja-JP').format(value)+'円','¥'+new Intl.NumberFormat('en-US').format(value));
  const prices=document.createElement('span');
  prices.className='owned-gear-price';
  prices.style.cssText='font-size:.82em;font-weight:500;color:#e5c9a9;overflow-wrap:anywhere';
  prices.textContent='　'+(paid===null?tr('購入額未登録','Purchase price unknown'):yen(paid))+(list===null?tr('（定価未登録）',' (list price unknown)'):tr('（定価'+yen(list)+'）',' (list '+yen(list)+')'));
  element.append(prices);
}
function appendGearSaleStatus(element,sale){
  if(!sale)return;
  const amount=sale.price!==null&&sale.price!==undefined&&String(sale.price).trim()!==''&&Number.isFinite(Number(sale.price))&&Number(sale.price)>=0?Number(sale.price):null;
  const status=document.createElement('span');status.className='gear-sale-status';
  status.style.cssText='display:inline-block;font-size:.8em;color:#ffd8ab;border:1px solid #a7865b;border-radius:5px;padding:3px 7px;margin:4px 0 0 8px;font-weight:600';
  status.textContent=tr('売却済み','Sold')+' · '+(amount===null?tr('売却額未登録','Sale price unknown'):tr('売却 '+amount.toLocaleString('ja-JP')+'円','Sale ¥'+amount.toLocaleString('en-US')));
  element.append(status);
}
function appendGearRepairStatus(element,model){
  const status=document.createElement('span');status.className='gear-repair-status';
  const value=CvalGearRepairStatus.value(model);
  const colors={repaired:'#a5ebbd',unrepaired:'#ffd0ad',repairing:'#f2daa0',unnecessary:'#bad8f3',unknown:'#c9c0b4'};
  status.style.cssText='display:inline-block;font-size:.78em;font-weight:600;border:1px solid '+colors[value]+';color:'+colors[value]+';border-radius:5px;padding:3px 7px;margin:4px 0 0 8px';
  status.textContent=CvalGearRepairStatus.label(model,tr);
  if(model.repairStatus?.evidence)status.title=model.repairStatus.evidence;
  element.append(status);
}
// Keep the existing storage categories compatible with backup and sync.
const gearOtherTypes=()=>tr('イコライザー|チューナー|カセットデッキ|MDデッキ|レコーダー|ヘッドホン|ヘッドホンアンプ|電源機器|セレクター|測定機器|アクセサリー','Equalizer|Tuner|Cassette deck|MD deck|Recorder|Headphones|Headphone amplifier|Power equipment|Selector|Measurement equipment|Accessories').split('|');
const gearOtherType=model=>typeof model.otherType==='string'?model.otherType.trim():'';
const gearOtherKey=model=>gearOtherType(model).normalize('NFKC').toLowerCase();
function gearCategoryLabel(category,model){
  const label=tr(...categories[category]);
  return category==='other'?label+' / '+(gearOtherType(model)||tr('未分類','Unclassified')):isDiscPlayer(category)?label+' / SACD：'+sacdLabel(model):label;
}
function appendGearCategoryLabel(element,category,model){
  const label=document.createElement('span');label.className='gear-category-label';
  label.style.cssText='display:block;font-size:.76em;font-weight:500;color:#bad8f3;margin:6px 0 2px;overflow-wrap:anywhere';
  label.textContent=tr('分類：','Category: ')+gearCategoryLabel(category,model);element.append(label);
}
function planGearCategoryChange(current,category,personal,target,otherType,sacdSupport=sacdValue(personal)){
  if(!Object.hasOwn(categories,category)||!Object.hasOwn(categories,target))throw Error(tr('分類を選んでください','Select a category'));
  if(otherType.length>80)throw Error(tr('細分類は80文字以内で入力してください','Use up to 80 characters for the subtype'));
  const list=current[category]||[];
  const same=item=>item.key===personal.key&&item.gearId===personal.gearId;
  const matches=list.filter(same);
  if(matches.length!==1)throw Error(tr('対象機材が変更されました。再読み込みしてください。','Equipment changed. Reload the page.'));
  const item=matches[0],updated={...item};
  if(sacdValue(item)!==sacdValue(personal))throw Error(tr('SACD対応情報が変更されました。再読み込みしてください。','SACD support changed. Reload the page.'));
  if(isDiscPlayer(target)){if(!Object.hasOwn(sacdLabels,sacdSupport))throw Error(tr('SACD対応を選択してください','Select SACD support'));updated.sacdSupport=sacdSupport;}
  if(gearOtherType(item)!==gearOtherType(personal))throw Error(tr('分類が変更されています。再読み込みしてください。','Category changed. Reload the page.'));
  if(target==='other'){if(otherType)updated.otherType=otherType;else delete updated.otherType;}
  else delete updated.otherType;
  if(target===category)return {next:{...current,[category]:list.map(x=>same(x)?updated:x)},updated};
  // Preserve the fallback identity for legacy records, and never overwrite another individual.
  updated.gearId=item.gearId||JSON.stringify(['OWNED',category,item.key]);
  if(Object.entries(current).some(([key,items])=>items.some(x=>!(key===category&&same(x))&&(x.gearId===updated.gearId||(key===target&&x.key===item.key)))))throw Error(tr('移動先に同じ個体キーがあります。変更を中止しました。','Duplicate individual key in destination. No changes made.'));
  // Category-specific positional specs cannot be reinterpreted as a different schema.
  if(Array.isArray(item.specs)){
    const oldFields=fieldsFor(category),newFields=fieldsFor(target),named={...item.specifications};
    updated.specs=newFields.map(([ja])=>{const index=oldFields.findIndex(([name])=>name===ja);return index<0?'':item.specs[index]??'';});
    item.specs.forEach((value,index)=>{
      if(value==null||String(value).trim()==='')return;
      const name=oldFields[index]?.[0];
      if(name&&newFields.some(([label])=>label===name))return;
      const base=name||'旧分類の仕様 '+(index+1);
      let key=base,n=2;while(Object.hasOwn(named,key)&&named[key]!==value)key=base+' ('+(n++)+')';
      named[key]=value;
    });
    if(Object.keys(named).length)updated.specifications=named;
  }
  const next={...current,[category]:list.filter(x=>!same(x)),[target]:[...(current[target]||[]),updated]};
  return {next,updated};
}
function editGearCategory(personal,category){
  const details=document.createElement('details');details.className='gear-category-editor';
  const summary=document.createElement('summary');summary.textContent=tr('機材の分類を変更','Change equipment category');
  const sourceTitle=personal.noteImport?.sourceTitle;
  const select=document.createElement('select');select.setAttribute('aria-label',tr('新しい分類','New category'));
  select.append(...Object.entries(categories).map(([key,words])=>new Option(tr(...words),key)));select.value=category;
  const label=document.createElement('label');label.textContent=tr('分類','Category');label.append(select);
  const subtype=document.createElement('label');subtype.textContent=tr('その他の細分類（選択・自由入力）','Other subtype (choose or type)');
  const input=document.createElement('input');input.type='text';input.maxLength=80;input.value=gearOtherType(personal);
  input.placeholder=tr('例：イコライザー','e.g. Equalizer');subtype.append(input);
  const suggestions=document.createElement('select');suggestions.setAttribute('aria-label',tr('細分類の候補','Subtype suggestions'));
  const options=[...new Set([...gearOtherTypes(),...(saved.other||[]).map(gearOtherType).filter(Boolean)])];
  suggestions.append(new Option(tr('候補から選ぶ','Choose a suggestion'),''),...options.map(name=>new Option(name,name)));
  suggestions.onchange=()=>{if(suggestions.value)input.value=suggestions.value;};
  subtype.append(suggestions);
  const sacdField=document.createElement('label');sacdField.textContent=tr('SACD対応（SACD層の再生）','SACD support (actual SACD layer)');const sacdControl=sacdSelect(sacdValue(personal));sacdField.append(sacdControl);
  const refresh=()=>{subtype.hidden=select.value!=='other';sacdField.hidden=!isDiscPlayer(select.value);};select.onchange=refresh;refresh();
  const button=document.createElement('button');button.type='button';button.textContent=tr('分類を保存','Save category');
  const status=document.createElement('p');status.setAttribute('role','status');
  if(typeof sourceTitle==='string'&&sourceTitle.trim()){const source=document.createElement('p');source.textContent=tr('元メモの名前：','Original note title: ')+sourceTitle;source.style.overflowWrap='anywhere';details.append(summary,source);}else details.append(summary);
  details.append(label,subtype,sacdField,button,status);
  button.onclick=()=>{
    try{
      const target=select.value,name=target==='other'?input.value.trim():'';
      if(target===category&&name===gearOtherType(personal)&&(!isDiscPlayer(target)||sacdControl.value===sacdValue(personal))){status.textContent=tr('変更はありません。','No changes.');return;}
      const {next,updated}=planGearCategoryChange(readOwnedForRegistration(),category,personal,target,name,sacdControl.value);
      const oldIdentity=JSON.stringify([category,personal.gearId??null,personal.key]);
      if(openRecentGearIdentity===oldIdentity)openRecentGearIdentity=JSON.stringify([target,updated.gearId??null,updated.key]);
      // Save the entire revised map once; photos, original note and history remain on the same record.
      saveRepairStatusData(next);
      let feedback=$('gear-category-feedback');
      if(!feedback){feedback=document.createElement('p');feedback.id='gear-category-feedback';feedback.setAttribute('role','status');feedback.style.cssText='padding:10px;color:#a5ebbd;border:1px solid #79b890;border-radius:7px;overflow-wrap:anywhere';$('my-gear-intro').after(feedback);}
      feedback.textContent=updated.brand+' '+updated.model+' '+tr('を「','moved to “')+gearCategoryLabel(target,updated)+tr('」に保存しました。写真・購入・修理記録は保持しています。','”. Photos, purchase and repair records are kept.');
      feedback.scrollIntoView({block:'nearest'});
    }catch(e){status.textContent=tr('保存できませんでした：','Could not save: ')+e.message;}
  };
  return details;
}

function editGearRepairStatus(personal,category){
  const details=document.createElement('details');details.className='gear-repair-editor';
  const summary=document.createElement('summary');summary.textContent=tr('修理状況を変更','Edit repair status');
  const label=document.createElement('label');label.textContent=tr('修理状況','Repair status');
  const select=CvalGearRepairStatus.select(CvalGearRepairStatus.value(personal),tr);select.setAttribute('aria-label',tr('個体の修理状況','Individual repair status'));label.append(select);
  const saveButton=document.createElement('button');saveButton.type='button';saveButton.textContent=tr('修理状況を保存','Save repair status');
  const message=document.createElement('p');message.setAttribute('role','status');
  details.append(summary,label,saveButton,message);
  if(personal.repairStatus?.evidence){const source=document.createElement('p');source.textContent=tr('元メモ：','Source note: ')+personal.repairStatus.evidence;details.append(source);}
  saveButton.onclick=()=>{
    try{
      const current=readOwnedForRegistration(),list=current[category]||[];
      const same=item=>item.key===personal.key&&(!personal.gearId||item.gearId===personal.gearId);
      if(list.filter(same).length!==1)throw Error(tr('対象機材が見つかりません','Equipment not found'));
      const next={...current,[category]:list.map(item=>same(item)?{...item,repairStatus:{value:select.value,source:'manual'}}:item)};
      saveRepairStatusData(next);
    }catch(e){message.textContent=tr('保存できませんでした：','Could not save: ')+e.message;}
  };
  return details;
}

function editGearProductInfo(personal,category){
  const details=document.createElement('details');details.className='gear-product-editor';
  const summary=document.createElement('summary');summary.textContent=tr('製品情報を検索・補完','Find / update product information');details.append(summary);
  const fields=document.createElement('div');fields.className='fields';details.append(fields);
  const initial=equipmentPurchase.productValues(personal),ref=equipmentPurchase.findProduct(personal.brand,personal.model);
  let sources={...initial.productSources};
  const linkDraft={};
  const num=(name,caption,value,step='1')=>{
    const label=document.createElement('label');label.textContent=caption;
    const input=document.createElement('input');input.name=name;input.type='number';input.min='1';input.step=step;input.inputMode='decimal';input.value=value??'';label.append(input);fields.append(label);return input;
  };
  const price=num('listPrice',tr('定価（円）','Original list price (JPY)'),initial.listPrice);
  const year=num('releaseYear',tr('発売年','Release year'),initial.releaseYear);year.max='9999';
  const weight=num('weightKg',tr('重量（kg）','Weight (kg)'),initial.weightKg,'any');weight.min='0.1';
  const approxLabel=document.createElement('label');approxLabel.textContent=tr('発売年は概算（頃）','Approximate release year');
  const approx=document.createElement('input');approx.type='checkbox';approx.checked=initial.releaseYearApprox;approxLabel.append(approx);fields.append(approxLabel);
  const dims=['幅','高さ','奥行'].map((label,i)=>num(['width','height','depth'][i],tr(label,['Width','Height','Depth'][i])+' (mm)',initial.dimensions[i],'any'));
  const sourceBox=document.createElement('p');sourceBox.className='gear-product-sources';details.append(sourceBox);
  function renderSources(){
    sourceBox.replaceChildren();
    for(const [key,caption] of [['listPrice',tr('定価の出典','Price source')],['releaseYear',tr('発売年の出典','Release-year source')],['dimensions',tr('外寸の出典','Dimensions source')],['weightKg',tr('重量の出典','Weight source')]]){
      const url=equipmentPurchase.productURL(sources[key]);if(!url)continue;
      const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=caption+' ↗';sourceBox.append(a,'　');
    }
  }
  renderSources();
  price.oninput=()=>{delete sources.listPrice;renderSources();};
  year.oninput=()=>{delete sources.releaseYear;approx.checked=false;renderSources();};
  weight.oninput=()=>{delete sources.weightKg;renderSources();};
  approx.onchange=()=>{delete sources.releaseYear;renderSources();};
  dims.forEach(input=>input.oninput=()=>{delete sources.dimensions;renderSources();});
  const message=document.createElement('p');message.setAttribute('role','status');
  const lookup=document.createElement('button');lookup.type='button';lookup.textContent=tr('製品情報を自動取得','Automatically retrieve product information');
  const buttons=document.createElement('div');buttons.className='row';
  function apply(values){
    // Search/import is additive by default; manual changes remain possible.
    if(!price.value&&values.listPrice){price.value=values.listPrice;sources.listPrice=values.productSources?.listPrice;}
    if(!year.value&&values.releaseYear){year.value=values.releaseYear;approx.checked=!!values.releaseYearApprox;sources.releaseYear=values.productSources?.releaseYear;}
    if(!weight.value&&values.weightKg){weight.value=values.weightKg;sources.weightKg=values.productSources?.weightKg;}
    if(values.dimensions){
      const empty=dims.every(x=>!x.value);let changed=false;
      dims.forEach((x,i)=>{if(!x.value&&values.dimensions[i]){x.value=values.dimensions[i];changed=true;}});
      if(changed&&empty)sources.dimensions=values.productSources?.dimensions;
    }
    for(const key of ['audioHeritageUrl','schematicUrl'])if(values[key]&&safeReference(values[key]))linkDraft[key]=safeReference(values[key]);
    renderSources();
  }
  lookup.onclick=async()=>{
    lookup.disabled=true;message.textContent=tr('オーディオの足跡から検索中…','Searching Audio Heritage…');
    try{
      const live=await equipmentPurchase.lookupProduct(personal.brand,personal.model,category);
      const result=live||ref;
      if(!result){message.textContent=tr('一致する資料が見つかりませんでした。','No matching source found.');return;}
      apply({listPrice:result.price,releaseYear:result.year,releaseYearApprox:result.approx,dimensions:result.dimensions,weightKg:result.weightKg,productSources:{listPrice:result.url,releaseYear:result.url,dimensions:result.url,weightKg:result.url},...knownRepairLinks(personal),...(live?{audioHeritageUrl:live.url}:{})});
      message.textContent=tr('取得しました。内容を確認して保存してください。','Retrieved. Review and save.');
    }catch(e){message.textContent=tr('取得できませんでした。再検索できます。','Lookup unavailable. Retry.');}finally{lookup.disabled=false;}
  };
  const saveButton=document.createElement('button');saveButton.type='button';saveButton.textContent=tr('製品情報だけ保存','Save product information only');
  buttons.append(lookup);const importControls=equipmentPurchase.productImportControls(tr,()=>[personal.brand,personal.model],apply);
  fields.before(buttons,importControls,message);details.append(saveButton);
  saveButton.onclick=()=>{
    if(![price,year,weight,...dims].every(i=>i.reportValidity()))return;
    try{
      const current=readOwnedForRegistration(),items=current[category]||[];
      const same=item=>item.key===personal.key&&(!personal.gearId||item.gearId===personal.gearId);
      const matched=items.filter(same);
      if(matched.length!==1)throw Error(tr('対象機材が見つかりません','Equipment not found'));
      if(JSON.stringify(equipmentPurchase.productValues(matched[0]))!==JSON.stringify(initial))throw Error(tr('製品情報が変更されました。画面を再読み込みしてください。','Product information changed. Reload the page.'));
      const n=x=>x.value?Number(x.value):null;
      const values={listPrice:n(price),releaseYear:n(year),releaseYearApprox:!!year.value&&approx.checked,weightKg:n(weight),dimensions:dims.map(n),productSources:Object.fromEntries(Object.entries(sources).filter(([,url])=>equipmentPurchase.productURL(url)))};
      const updated=equipmentPurchase.withProduct(matched[0],values);
      for(const key of ['audioHeritageUrl','schematicUrl'])if(!safeReference(updated[key])&&linkDraft[key])updated[key]=linkDraft[key];
      const next={...current,[category]:items.map(item=>same(item)?updated:item)};
      temporaryModels.delete(personal.key);
      saveRepairStatusData(next);
      $('model-list-status').textContent=personal.model+' '+tr('の製品情報を保存しました。購入・修理記録は変更していません。','product information saved. Purchase and repair records are unchanged.');
    }catch(e){message.textContent=tr('保存できませんでした：','Could not save: ')+e.message;}
  };
  return details;
}
function mountProductBulkFill(){
  const anchor=$('model-list-status');if(!anchor)return;
  const box=document.createElement('div');box.id='gear-product-bulk';box.style.cssText='display:grid;gap:8px;margin:12px 0';
  const button=document.createElement('button');button.type='button';button.textContent=tr('登録済み機材の製品情報を一括自動取得','Automatically retrieve all registered product information');
  const stop=document.createElement('button');stop.type='button';stop.textContent=tr('停止（取得済みは保存）','Stop (keep retrieved data)');stop.hidden=true;
  const feedback=document.createElement('p');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');box.append(button,stop,feedback);anchor.before(box);
  let running=false, cancelled=false;
  const completed=new Set();
  const id=(brand,model)=>equipmentPurchase.productIdentity(brand,model);
  const missing=item=>{const v=equipmentPurchase.productValues(item);return !v.listPrice||!v.releaseYear||!v.weightKg||[0,1,2].some(i=>!v.dimensions[i])||!safeReference(item.audioHeritageUrl);};
  const eligible=(category,item)=>category!=='opamp'&&item.brand?.trim()&&item.model?.trim()&&missing(item);
  function apply(brand,model,category,ref){
    const current=readOwnedForRegistration();let changes=0;const touched=new Set();
    const items=current[category]||[];
    const next=items.map(item=>{
      if(id(item.brand,item.model)!==id(brand,model))return item;
      const values=equipmentPurchase.fillProduct(item,ref),links=knownRepairLinks(item);
      if(ref?.url?.startsWith('https://audio-heritage.jp/'))links.audioHeritageUrl=ref.url;
      const missingLinks=Object.fromEntries(Object.entries(links).filter(([key,url])=>url&&!safeReference(item[key])));
      if(!values&&!Object.keys(missingLinks).length)return item;
      changes++;touched.add(item.key);return {...(values?equipmentPurchase.withProduct(item,values):item),...missingLinks};
    });
    if(changes){
      const updated={...current,[category]:next};
      localStorage.setItem(storageKey,JSON.stringify(updated));saved=updated;
      personalModels=new Map((Array.isArray(saved[type])?saved[type]:[]).map(model=>[model.key,model]));
      for(const key of touched)temporaryModels.delete(key);
    }
    return changes;
  }
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function jobs(){
    const found=new Map();for(const [category,items] of Object.entries(readOwnedForRegistration()))for(const item of items){
      if(!eligible(category,item))continue;
      const key=id(item.brand,item.model);
      if(!found.has(key))found.set(key,{key,brand:item.brand,model:item.model,categories:new Set()});
      found.get(key).categories.add(category);
    }return [...found.values()];
  }
  function idle(){
    try{const total=jobs().length;feedback.textContent=tr('未補完の機種：'+total+'種。定価・発売年・外寸・重量を順番に取得します。オペアンプは対象外です。','Missing metadata: '+total+' models. Retrieves original price, year, dimensions and weight; op amps excluded.');}
    catch(e){feedback.textContent=tr('保存データを確認できません。','Could not read saved records.');}
  }
  stop.onclick=()=>{cancelled=true;stop.disabled=true;feedback.textContent=tr('停止しています。取得済みの情報は保存されます。','Stopping. Retrieved information is kept.');};
  button.onclick=async()=>{
    if(running)return;running=true;cancelled=false;button.disabled=true;stop.hidden=false;stop.disabled=false;
    let queue=[],done=0,updated=0,notFound=0,failed=0;
    try{
      queue=jobs().filter(job=>!completed.has(job.key));
      if(!queue.length){completed.clear();queue=jobs();}
      for(const job of queue){
        if(cancelled)break;
        feedback.textContent=tr('取得中 '+(done+1)+' / '+queue.length+'種：'+job.brand+' '+job.model+'（'+updated+'台補完済み）','Retrieving '+(done+1)+' / '+queue.length+': '+job.brand+' '+job.model+' ('+updated+' items updated)');
        // One lookup per model, with a pause to avoid overloading the source.
        let ref=null,networkFailed=false;
        try{ref=await equipmentPurchase.lookupProduct(job.brand,job.model,[...job.categories][0]);}
        catch(e){
          if(e?.status===429&&!cancelled){
            feedback.textContent=tr('取得間隔を調整しています。1分後に自動再開します。','Rate limited. Resuming in one minute.');
            for(let i=0;i<60&&!cancelled;i++)await pause(1000);
            if(!cancelled)try{ref=await equipmentPurchase.lookupProduct(job.brand,job.model,[...job.categories][0]);}catch{networkFailed=true;}
          }else networkFailed=true;
        }
        if(cancelled&&!ref)break;
        const known=equipmentPurchase.findProduct(job.brand,job.model);const result=ref||known;
        let changed=0;for(const category of job.categories)changed+=apply(job.brand,job.model,category,result);
        updated+=changed;done++;
        if(networkFailed)failed++;else{completed.add(job.key);if(!ref)notFound++;}
        if(done%5===0)render();
        if(done<queue.length&&!cancelled)for(let i=0;i<6&&!cancelled;i++)await pause(1000);
      }
      render();
      feedback.textContent=tr((cancelled?'停止しました。':'一括取得が終了しました。')+done+'/'+queue.length+'種確認、'+updated+'台補完、資料なし '+notFound+'種、通信エラー '+failed+'種。空欄は未確認です。',(cancelled?'Stopped. ':'Finished. ')+done+'/'+queue.length+' checked, '+updated+' updated, '+notFound+' not found, '+failed+' network errors. Unverified values stay blank.');
    }catch(e){feedback.textContent=tr('取得を中断しました。取得済みは保存されています：','Stopped; completed updates are saved: ')+e.message;}
    finally{running=false;button.disabled=false;stop.hidden=true;}
  };
  idle();
}

function saveRepairStatusData(next){
  localStorage.setItem(storageKey,JSON.stringify(next));
  saved=next;
  personalModels=new Map((Array.isArray(saved[type])?saved[type]:[]).map(model=>[model.key,model]));
  render();
}
function gearOpampCatalogRecord(model){
  const key=CvalOpampCatalog.key(model.model);
  return data.find(record=>CvalOpampCatalog.key(record.name)===key);
}
function addGearOpampAppearance(root,title,model){
  const record=gearOpampCatalogRecord(model);
  const group=CvalOpampCatalog.group(record||{type:model.specifications?.['種類']||model.specifications?.Type,input:model.specs?.[0]});
  const color=CvalOpampCatalog.colors[group];
  root.classList.add('gear-opamp-row');
  root.style.setProperty('--arch-color',color);
  const tag=document.createElement('span');tag.className='gear-opamp-tag';
  tag.textContent=group==='Other'?tr('方式未確認','Architecture unverified'):CvalOpampCatalog.labels[group];
  title.append(' ',tag);
  return record;
}
function publicOpampUrl(record){
  const query=new URLSearchParams({lang:tr('ja','en')});
  if(record)query.set('model',record.name);
  return 'opamps.html?'+query+(record?'#model-detail':'#quick-search');
}
function showMyOpamps(){
  const nav=$('gear-search-nav');if(!nav)return;
  nav.dataset.first='category';nav.dataset.stage='3';nav.dataset.sortChosen='yes';
  $('gear-category-filter').value='opamp';$('maker').value='';$('search').value='';
  $('gear-fault-filter').value='';$('gear-repair-filter').value='';$('gear-sort-filter').value='new';
  render();$('model-list').scrollIntoView({block:'start'});
}
const gearDefaultBrands=CvalGearBrands.basic();
function gearFilterBrandKey(value){
  return CvalGearBrands.identity(value);
}
function gearBrandOptions(values){
  const names=new Map();
  for(const value of values){
    const name=String(value||'').trim();
    const key=gearFilterBrandKey(name);
    if(key&&!names.has(key)){
      const preferred=gearDefaultBrands.find(brand=>gearFilterBrandKey(brand)===key);
      names.set(key,preferred||standardBrand(name));
    }
  }
  return [...names.values()].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
}
function render() {
  refreshBrandChoices();
  const models=myView&&!shopView
    ?Object.entries(saved).flatMap(([category,list])=>Object.hasOwn(categories,category)&&Array.isArray(list)?list.map(model=>({category,model})):[])
    :Array.from(listedModels().values(),model=>({category:type,model}));
  if(myView&&!shopView){
    models.sort((a,b)=>String(b.model.registeredAt||b.model.purchase?.date||'').localeCompare(String(a.model.registeredAt||a.model.purchase?.date||'')));
    let recent=$('recent-gear');if(!recent){recent=document.createElement('section');recent.id='recent-gear';recent.style.cssText='border:1px solid #638db5;border-radius:12px;padding:14px;margin:14px 0';$('add-panel').before(recent);}
    recent.after($('model-list'));recent.replaceChildren();const title=document.createElement('h2');title.textContent=tr('MY GEAR・最近登録した機材','MY GEAR · Recent registrations');recent.append(title);
    const owned=models.filter(({model})=>!ownedGearSale(model));
    const soldTotal=models.length-owned.length;
    const latest=[...owned.filter(({model})=>recentSavedGearIds.has(model.gearId||model.key)),...owned.filter(({model})=>!recentSavedGearIds.has(model.gearId||model.key))].slice(0,3);
    for(const {category,model} of latest){
      // Reuse the full existing individual card, without changing list filters or stored data.
      const identity=JSON.stringify([category,model.gearId??null,model.key]);
      const row=document.createElement('details');row.className='recent-gear-item';
      if(recentSavedGearIds.has(model.gearId||model.key))row.classList.add('recent-gear-new');
      const summary=document.createElement('summary');summary.textContent=standardBrand(String(model.brand||''))+' '+model.model;
      appendOwnedGearPrice(summary,model);appendGearRepairStatus(summary,model);appendGearCategoryLabel(summary,category,model);if(category==='opamp')addGearOpampAppearance(row,summary,model);
      const body=document.createElement('div');body.className='recent-gear-content';row.append(summary,body);
      row.addEventListener('toggle',()=>{
        if(!row.isConnected)return;
        if(row.open){
          openRecentGearIdentity=identity;
          for(const other of recent.querySelectorAll(':scope > .recent-gear-item[open]'))if(other!==row)other.open=false;
          if(!body.firstChild)body.append(buildModelEntry(category,model,true));
        }else{
          for(const nested of body.querySelectorAll('details[open]'))nested.open=false;
          body.replaceChildren();
          if(openRecentGearIdentity===identity)openRecentGearIdentity=null;
        }
      });
      row.open=openRecentGearIdentity===identity;
      recent.append(row);
    }
    const resetList=()=>{const nav=$('gear-search-nav');if(nav){nav.dataset.first='category';nav.dataset.stage='3';$('gear-category-filter').value='';$('maker').value='';$('search').value='';$('gear-fault-filter').value='';if($('gear-repair-filter'))$('gear-repair-filter').value='';$('gear-sort-filter').value='new';render();}};
    const all=document.createElement('button');all.type='button';all.textContent=tr('登録済み機材をすべて表示','Show all registered equipment')+' ('+owned.length+')';all.style.cssText='width:100%;margin-top:10px';all.onclick=()=>{resetList();$('model-list').scrollIntoView({block:'start'});};recent.append(all);
    const soldButton=document.createElement('button');soldButton.type='button';soldButton.id='show-sold-gear';soldButton.textContent=tr('売却済み機材を表示','Show sold equipment')+' ('+soldTotal+')';soldButton.style.cssText='width:100%;margin-top:8px';soldButton.onclick=()=>{resetList();const group=$('sold-gear-list');if(group){group.open=true;group.scrollIntoView({block:'start'});}};recent.append(soldButton);
  }
  const selectable = new Set(myView?[]:specOptions().map(option=>option.key));
  const hasSavedModels = Object.values(saved).some(list => Array.isArray(list) && list.length);
  $('export').disabled = !hasSavedModels;
  $('export-excel').disabled = !hasSavedModels;
  $('export-csv').disabled = !hasSavedModels;
  const maker = $('maker');
  if(myView&&!shopView)maker.multiple=true;
  let categoryFilter=$('gear-category-filter'),sortFilter=$('gear-sort-filter');
  if(myView&&!shopView&&!categoryFilter){
    categoryFilter=document.createElement('select');categoryFilter.id='gear-category-filter';categoryFilter.multiple=true;
    const label=document.createElement('label');label.textContent=tr('機材の種類','Equipment type');label.append(categoryFilter);maker.closest('label').before(label);categoryFilter.onchange=render;
    sortFilter=document.createElement('select');sortFilter.id='gear-sort-filter';sortFilter.append(new Option(tr('登録が新しい順','Newest registration'), 'new'),new Option(tr('登録が古い順','Oldest registration'),'old'),new Option(tr('メーカー・型番のアルファベット順','Manufacturer / model A–Z'),'az'));
    const order=document.createElement('label');order.textContent=tr('表示順','Sort order');order.append(sortFilter);$('search').closest('label').after(order);sortFilter.onchange=render;
  }
  const previous=maker.value,previousMakers=Array.from(maker.selectedOptions,option=>option.value).filter(Boolean),previousMakerKeys=new Set(previousMakers.map(gearFilterBrandKey)),previousCategories=new Set(Array.from(categoryFilter?.selectedOptions||[],option=>option.value).filter(key=>Object.hasOwn(categories,key)));
  const otherSubtypes=new Map(models.filter(({category})=>category==='other').map(({model})=>['other-sub:'+gearOtherKey(model),gearOtherType(model)||tr('未分類','Unclassified')]));
  const previousSubtypes=new Set(Array.from(categoryFilter?.selectedOptions||[],option=>option.value).filter(key=>otherSubtypes.has(key)));
  const hasDiscFilter=[...previousCategories].some(isDiscPlayer);
  if(!hasDiscFilter)gearSacdFilter='';
  const matchesCategory=({category,model})=>!previousCategories.size&&!previousSubtypes.size||previousCategories.has(category)||(category==='other'&&previousSubtypes.has('other-sub:'+gearOtherKey(model)));
  const makers=gearBrandOptions([...(categoryFilter?CvalGearBrands.basic([...previousCategories,...(previousSubtypes.size?['other']:[])]):[]),...models.filter(matchesCategory).map(({model})=>model.brand),...(categoryFilter?previousMakers:[])]);
  maker.replaceChildren(new Option(tr('すべてのメーカー','All manufacturers'),''),...makers.map(name=>new Option(name,name)));
  if(categoryFilter){for(const option of maker.options)option.selected=previousMakerKeys.size?previousMakerKeys.has(gearFilterBrandKey(option.value)):option.value==='';}
  else maker.value=makers.find(name=>gearFilterBrandKey(name)===gearFilterBrandKey(previous))||'';
  if(categoryFilter){
    categoryFilter.replaceChildren(new Option(tr('すべての機材','All equipment'),''),...Object.entries(categories).map(([key,words])=>new Option(tr(...words),key)),...Array.from(otherSubtypes,([key,name])=>new Option(tr('その他：','Other: ')+name,key)));
    for(const option of categoryFilter.options)option.selected=previousCategories.size||previousSubtypes.size?previousCategories.has(option.value)||previousSubtypes.has(option.value):option.value==='';
  }
  if(categoryFilter&&sortFilter){
    let nav=$('gear-search-nav');
    if(!nav){
      nav=document.createElement('div');nav.id='gear-search-nav';nav.style.cssText='display:grid;gap:10px;margin:12px 0;grid-column:1/-1';
      categoryFilter.closest('label').before(nav);
      categoryFilter.closest('label').hidden=true;maker.closest('label').hidden=true;sortFilter.closest('label').hidden=true;
      nav.dataset.first='';nav.dataset.stage='0';
      sortFilter.append(new Option(tr('発売年が新しい順','Newest release'),'year-new'),new Option(tr('発売年が古い順','Oldest release'),'year-old'));
    }
    let repairFilter=$('gear-repair-filter');
    if(!repairFilter){
      repairFilter=CvalGearRepairStatus.select('',tr,true);repairFilter.id='gear-repair-filter';repairFilter.setAttribute('aria-label',tr('修理状況で絞り込む','Filter by repair status'));
      const field=document.createElement('label');field.style.cssText='display:block;margin:10px 0;font-weight:700;grid-column:1/-1';field.textContent=tr('修理状況で絞り込む','Filter by repair status');field.append(repairFilter);nav.before(field);
      repairFilter.onchange=()=>{if(!nav.dataset.first)nav.dataset.first='category';nav.dataset.stage='3';render();};
    }
    nav.replaceChildren();
    const button=(label,fn,selected=false)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='padding:12px 8px;border:1px solid #638db5;border-radius:9px;'+(selected?'background:#365b80;color:white;':'');b.onclick=fn;return b;};
    const grid=()=>{const g=document.createElement('div');g.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';nav.append(g);return g;};
    const title=k=>k==='category'?tr('機材の種類','Equipment type'):tr('メーカー','Manufacturer');
    const control=k=>k==='category'?categoryFilter:maker;const tint=(b,k,selected=false)=>{const brand=k==='maker';b.style.borderColor=brand?'#b08a62':'#638db5';if(selected){b.style.background=brand?'#302820':'#202b34';b.style.borderColor=brand?'#d2aa79':'#79b4e5';b.style.color=brand?'#efd2ae':'#c8e4fa';b.style.boxShadow=brand?'inset 0 0 0 1px #d2aa7940':'inset 0 0 0 1px #79b4e540';}return b;};
    const first=nav.dataset.first,second=first==='category'?'maker':'category';
    const start=k=>{nav.dataset.first=k;nav.dataset.stage='1';nav.dataset.sortChosen='';categoryFilter.value='';maker.value='';render();};
    if(!first){const g=grid();for(const k of ['category','maker']){const isType=k==='category',b=button('',()=>start(k));b.style.cssText='display:grid;justify-items:center;gap:5px;padding:12px 6px;border:1px solid '+(isType?'#638db5':'#b08a62')+';border-radius:10px;background:'+(isType?'#233e57':'#49392a')+';color:#fff';const symbols=document.createElement('span');symbols.style.cssText='display:flex;gap:9px;align-items:center';const paths=isType?['<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="16" cy="12" r="3"/><path d="M5 10h4m-4 4h4"/>','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/>','<rect x="6" y="2" width="12" height="20" rx="2"/><circle cx="12" cy="8" r="2"/><circle cx="12" cy="16" r="4"/>']:['<path d="M3 21V9l6 3V7l6 3V3h4l2 18z"/><path d="M7 17h2m4 0h2"/>','<path d="M3 3h9l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1"/>'];for(const path of paths){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','23');svg.setAttribute('height','23');svg.setAttribute('fill','none');svg.setAttribute('stroke',isType?'#c5d9ed':'#e8c49c');svg.setAttribute('stroke-width','1.5');svg.setAttribute('aria-hidden','true');svg.innerHTML=path;symbols.append(svg);}const label=document.createElement('strong');label.textContent=isType?tr('機種から探す','By category'):tr('メーカーから探す','By brand');const sub=document.createElement('small');sub.textContent=isType?'CATEGORY':'BRAND';sub.style.cssText='font-size:10px;letter-spacing:1.5px;color:'+(isType?'#c5d9ed':'#e8c49c');b.append(symbols,label,sub);g.append(b);}}
    else{
      const stage=Number(nav.dataset.stage);
      const head=document.createElement('strong');head.textContent=title(first);nav.append(head);
       const selectedNames=k=>Array.from(control(k).selectedOptions,option=>option.textContent).join('・')||title(k);
       const options=(k,next)=>{
         const g=grid(),sel=control(k);
         for(const opt of sel.options){
           const b=tint(button((opt.selected?'✓ ':'')+opt.textContent,()=>{
             if(!opt.value){sel.value='';}
             else{
               sel.options[0].selected=false;
               opt.selected=!opt.selected;
               if(!Array.from(sel.selectedOptions).some(option=>option.value))sel.value='';
             }
             render();
           },opt.selected),k,opt.selected);
           b.setAttribute('aria-pressed',String(opt.selected));g.append(b);
         }
         if(k==='maker')g.append(button(tr('共通メーカーリストから選択','Choose from manufacturer list'),()=>{
           const search=document.createElement('input');search.type='search';search.placeholder=tr('メーカー名で検索','Search manufacturers');
           const pick=document.createElement('select');const choices=CvalGearBrands.unique([...CvalGearBrands.all,...CvalGearBrands.registered(saved)]);const refresh=()=>{const q=CvalGearBrands.identity(search.value);pick.replaceChildren(new Option(tr('メーカーを選ぶ','Choose manufacturer'),''),...choices.filter(x=>!q||CvalGearBrands.identity(x).includes(q)).map(x=>new Option(x,x)));};refresh();search.oninput=refresh;
           const add=button(tr('選択したメーカーを追加','Add selected manufacturer'),()=>{if(!pick.value)return;let match=[...sel.options].find(o=>gearFilterBrandKey(o.value)===gearFilterBrandKey(pick.value));if(!match){match=new Option(pick.value,pick.value);sel.add(match);}sel.options[0].selected=false;match.selected=true;render();});
           const wrap=document.createElement('div');wrap.style.cssText='display:grid;gap:8px;grid-column:1/-1';wrap.append(search,pick,add);g.append(wrap);search.focus();
         }));
         if(k==='maker')g.append(button(tr('その他（メーカー名入力）','Other (enter brand)'),()=>{
           const field=document.createElement('input');field.type='text';field.placeholder=tr('メーカー名（英数字）','Brand name');field.autocapitalize='off';field.lang='en';
           const apply=button(tr('追加','Add'),()=>{
             const name=field.value.trim();if(!name||name.length>80){field.setCustomValidity(tr('メーカー名を80文字以内で入力してください','Enter a manufacturer name of up to 80 characters'));field.reportValidity();return;}
             const key=gearFilterBrandKey(name);let match=[...sel.options].find(o=>gearFilterBrandKey(o.value)===key);if(!match){const label=gearBrandOptions([name])[0];if(!label)return;match=new Option(label,label);sel.add(match);}
             sel.options[0].selected=false;match.selected=true;render();
           });
           field.oninput=()=>field.setCustomValidity('');const row=document.createElement('div');row.style.cssText='display:grid;gap:8px;grid-column:1/-1';row.append(field,apply);g.append(row);field.focus();
         }));
         const nextButton=button(k==='category'?tr('選択した機材の種類で次へ','Continue with selected equipment types'):tr('選択したメーカーで次へ','Continue with selected manufacturers'),()=>{nav.dataset.stage=String(next);render();},true);
         nextButton.id=k==='category'?'gear-category-next':'gear-maker-next';nextButton.style.cssText+=';background:#365b80;color:white;font-weight:700;grid-column:1/-1';g.append(nextButton);
       };
      if(stage===1)options(first,2);else nav.append(tint(button('✓ '+selectedNames(first)+'  ▾',()=>{nav.dataset.stage='1';render();},true),first,true));
      if(stage>=2){const h=document.createElement('strong');h.textContent=title(second);nav.append(h);if(stage===2)options(second,3);else nav.append(tint(button('✓ '+selectedNames(second)+'  ▾',()=>{nav.dataset.stage='2';render();},true),second,true));}
      if(stage>=3){const h=document.createElement('strong');h.textContent=tr('表示順','Sort order');nav.append(h);if(nav.dataset.sortChosen==='yes'){nav.append(button('✓ '+sortFilter.selectedOptions[0].textContent+'  ▾',()=>{nav.dataset.sortChosen='';render();},true));}else{const g=grid();for(const opt of sortFilter.options)g.append(button(opt.textContent,()=>{sortFilter.value=opt.value;nav.dataset.sortChosen='yes';render();},sortFilter.value===opt.value));}}
      if(hasDiscFilter){const field=document.createElement('label');field.textContent=tr('SACD対応で絞り込む','Filter by SACD support');const picker=sacdSelect(gearSacdFilter,true);picker.onchange=()=>{gearSacdFilter=picker.value;render();};field.append(picker);nav.append(field);}
      nav.append(button(tr('絞り込みをリセット','Reset filters'),()=>{categoryFilter.value='';maker.value='';sortFilter.value='new';nav.dataset.first='';nav.dataset.stage='0';nav.dataset.sortChosen='';$('search').value='';if($('gear-fault-filter'))$('gear-fault-filter').value='';if($('gear-repair-filter'))$('gear-repair-filter').value='';render();}));
    }
  }
  const query = $('search').value.trim().toLowerCase();
  let faultFilter=$('gear-fault-filter');
  if(myView&&!shopView&&!faultFilter){
    faultFilter=document.createElement('select');faultFilter.id='gear-fault-filter';faultFilter.setAttribute('aria-label',tr('購入時の症状','Purchase fault'));
    faultFilter.append(new Option(tr('すべての症状','All faults'),''));
    for(const [id,ja,en] of [['no_power','電源が入らない','No power'],['power_drop','電源が途中で落ちる','Power shuts off'],['one_channel','片チャンネル音が出ない','One channel silent'],['scratch','ガリ・接触不良','Scratchy controls'],['noise','ノイズ・異音','Noise'],['disc_spin','ディスクが回らない','Disc does not spin'],['disc_read','ディスク読み取り不良','Disc read failure'],['tray','トレイ開閉不良','Tray fault'],['remote','リモコンなし','Remote missing'],['remote_present','リモコンあり','Remote included'],['volume_fault','音量調整異常','Volume control fault'],['panel_damage','前面パネル破損','Front panel damage'],['cosmetic_damage','傷・へこみ','Scratches / dents'],['knob_missing','つまみ欠品','Knob missing'],['untested','動作未確認','Untested']])faultFilter.append(new Option(tr(ja,en),id));
    $('search').after(faultFilter);faultFilter.onchange=render;
  }
  if(myView&&!shopView){
    const nav=$('gear-search-nav'),ready=Number(nav.dataset.stage)>=3;
    for(const id of ['models','my-exports']){const el=$(id);if(el)el.style.display=ready?'':'none';}
    $('search').closest('label').style.display='none';
    if(faultFilter)faultFilter.style.display='none';
    $('model-list-intro').style.display='none';for(const id of ['selected','spec-step-link','model-list-status']){const el=$(id);if(el)el.style.display='none';}
    let print=$('gear-print');if(!print){print=document.createElement('button');print.id='gear-print';print.type='button';print.textContent=tr('検索結果を印刷・PDF保存','Print / save results as PDF');$('my-exports').querySelector('.row').append(print);print.onclick=()=>{const style=document.createElement('style');style.textContent='@media print{body *{visibility:hidden}#models,#models *{visibility:visible}#models{position:absolute;left:0;top:0;width:100%;color:#000;background:#fff}#models button{display:none}}';document.head.append(style);window.print();style.remove();};}
  }
  const visible = models.filter(({model,category}) => matchesCategory({category,model}) && (!gearSacdFilter||(isDiscPlayer(category)&&sacdValue(model)===gearSacdFilter)) && (!myView||shopView||!$('gear-repair-filter')?.value||CvalGearRepairStatus.value(model)===$('gear-repair-filter').value) && (!faultFilter?.value || (model.purchase?.faultIds||model.discoveryRecord?.faultIds||[]).includes(faultFilter.value)) && (categoryFilter?(!previousMakers.length||previousMakers.some(name=>gearFilterBrandKey(name)===gearFilterBrandKey(model.brand))):(!maker.value||gearFilterBrandKey(maker.value)===gearFilterBrandKey(model.brand))) && (model.brand + ' ' + model.model).toLowerCase().includes(query));
  if(sortFilter){const stamp=model=>String(model.registeredAt||model.purchase?.date||'');if(sortFilter.value==='old')visible.sort((a,b)=>stamp(a.model).localeCompare(stamp(b.model)));if(sortFilter.value.startsWith('year-')){const year=m=>Number(m.purchase?.releaseYear||m.releaseYear)||0;visible.sort((a,b)=>!year(a.model)?(!year(b.model)?0:1):!year(b.model)?-1:(sortFilter.value==='year-new'?year(b.model)-year(a.model):year(a.model)-year(b.model)));}if(sortFilter.value==='az')visible.sort((a,b)=>(a.model.brand+' '+a.model.model).localeCompare(b.model.brand+' '+b.model.model,'en',{numeric:true,sensitivity:'base'}));}
  $('models').replaceChildren();
  if(myView&&!shopView){const heading=document.createElement('h2');heading.textContent=tr('検索結果','Search results')+'：'+visible.length+tr('台',' items');$('models').append(heading);if(!visible.length&&models.length){const empty=document.createElement('p');empty.textContent=tr('選択した条件に一致する機材がありません。登録データは保持されています。','No equipment matches the selected filters. Your registered records are unchanged.');const reset=document.createElement('button');reset.type='button';reset.textContent=tr('登録済み機材をすべて表示','Show all registered equipment');reset.onclick=()=>{categoryFilter.value='';maker.value='';$('search').value='';$('gear-repair-filter').value='';$('gear-fault-filter').value='';render();};$('models').append(empty,reset);}
    if(previousCategories.has('opamp')){
      const links=document.createElement('div');links.className='gear-opamp-links';
      const publicLink=document.createElement('a');publicLink.href=publicOpampUrl();publicLink.textContent=tr('公開オペアンプ一覧へ →','Public op amp database →');
      const registeredKeys=new Set((Array.isArray(saved.opamp)?saved.opamp:[]).map(model=>CvalOpampCatalog.key(model.model)));
      const publicModels=data.filter(record=>record.brand?.trim()&&record.name?.trim());
      const missing=publicModels.filter(record=>!registeredKeys.has(CvalOpampCatalog.key(record.name))).length;
      const count=document.createElement('p');count.className='gear-opamp-import-count';count.textContent=tr('公開オペアンプ：'+(publicModels.length-missing)+' / '+publicModels.length+'種 登録済み','Public op amps: '+(publicModels.length-missing)+' / '+publicModels.length+' registered');
      const sync=document.createElement('button');sync.type='button';sync.id='import-missing-opamps-inline';
      sync.textContent=missing?tr('未登録の'+missing+'種をMY GEARに一括登録','Add '+missing+' missing models to MY GEAR'):tr('公開'+publicModels.length+'種は登録済み','All '+publicModels.length+' public models registered');
      sync.disabled=!missing;
      sync.onclick=()=>{const register=$('my-gear-register'),button=$('import-public-opamps');if(register&&button){register.open=true;button.dataset.fromList='1';button.click();}};
      links.append(count,sync,publicLink);$('models').append(links);
    }
  }
  const soldGroup=document.createElement('details');soldGroup.id='sold-gear-list';
  const soldTitle=document.createElement('summary');
  const isSold=model=>Boolean(ownedGearSale(model));
  const soldCount=myView&&!shopView?visible.filter(({model})=>isSold(model)).length:0;
  soldTitle.textContent=tr('売却済み機材','Sold equipment')+' ('+soldCount+')';soldGroup.append(soldTitle);
  if (!visible.length) {
    const empty=document.createElement('p');
    empty.textContent=models.length
      ? tr('条件に一致する機種がありません。','No models match.')
      : myView ? tr('登録した機材はまだありません。','No equipment registered yet.')
      : tr('登録した機材はまだありません。下から機種を追加できます。','No equipment is listed yet. You can add models below.');
    $('models').append(empty);
  }
  function buildModelEntry(category,model,fromRecent=false){
    const entry = document.createElement('div');
    entry.className = 'model-entry';
    const title = document.createElement('strong');
    title.textContent = standardBrand(String(model.brand||''))+' '+model.model;
    if(myView&&!shopView){entry.style.cssText='border:1px solid #638db5;border-radius:12px;padding:14px;margin:10px 0';title.style.cssText='display:block;font-size:1.25rem;margin-bottom:10px';}
    if(myView&&!shopView){appendOwnedGearPrice(title,model);appendGearRepairStatus(title,model);appendGearSaleStatus(title,ownedGearSale(model));}
    if(fromRecent)title.hidden=true;
    entry.append(title);
    if(myView&&!shopView){
      const info=document.createElement('div');info.className='gear-classification';appendGearCategoryLabel(info,category,model);
      if(typeof model.noteImport?.sourceTitle==='string'&&model.noteImport.sourceTitle.trim()){
        const source=document.createElement('small');source.style.cssText='display:block;color:#d8c7b6;overflow-wrap:anywhere';
        source.textContent=tr('元メモ：','Original note: ')+model.noteImport.sourceTitle;info.append(source);
      }
      info.append(editGearCategory(model,category));entry.append(info);
    }
    if(myView&&!shopView&&category==='opamp'){
      const record=addGearOpampAppearance(entry,title,model);
      if(record){
        const link=document.createElement('a');link.className='gear-opamp-public-link';link.href=publicOpampUrl(record);link.textContent=tr('公開データ・音質比較を見る ↗','Public specifications and sound comparison ↗');entry.append(link);
      }
    }
    const key = myView || personalModels.has(model.key) ? specKey('my',category,model.key)
      : temporaryModels.has(model.key) ? specKey('candidate',category,model.key)
      : specKey('public',category,model.key);
    if(!shopView&&(myView||selectable.has(key))){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=tr('比較に選ぶ','Choose for comparison');
      button.onclick=()=>{
        if(myView){
          location.assign(specPageUrl(category,model.key));
          return;
        }
        chooseSpec(key);
        $('spec-compare-panel').scrollIntoView({block:'start'});
      };
      entry.append(' ',button);
    }
    const notes = document.createElement('div');
    notes.className = 'model-references';
    if (appendReferences(notes, model, myView&&!shopView&&category!=='opamp')) {
      const caption = document.createElement('small');
      caption.textContent = tr('備考','Notes');
      notes.prepend(caption);
      entry.append(notes);
    }
    if (myView&&!shopView) {
      const personal = model;
      entry.append(editGearRepairStatus(personal,category));
      if(category!=='opamp')entry.append(repairResourceLinks(personal));
      entry.append(editGearProductInfo(personal,category));
      entry.append(editReferences(personal,category),deleteButton(personal.brand+' '+personal.model,()=>{
        const next={...saved,[category]:saved[category].filter(item=>item.key!==personal.key)};
        localStorage.setItem(storageKey,JSON.stringify(next));
        saved=next;
        if(category===type){
          personalModels.delete(personal.key);
          temporaryModels.delete(personal.key);
        }
        deleteUnusedPhotos(personal);
        render();
        $('model-list-status').textContent=tr('マイ機材から削除しました。','Removed from My Equipment.');
      }));
      if(window.CvalGearCard){const card=window.CvalGearCard.render(personal,tr,gearCard=>{
        const updated={...personal,gearCard};
        const next={...saved,[category]:saved[category].map(item=>item.key===personal.key?updated:item)};
        try{localStorage.setItem(storageKey,JSON.stringify(next));}catch{return false;}
        saved=next;
        if(category===type){personalModels.set(personal.key,updated);temporaryModels.delete(personal.key);}
        render();return true;
      });
      if(!ownedGearSale(personal)){const sell=document.createElement('button');sell.type='button';sell.textContent=tr('売却を登録','Record sale');sell.onclick=()=>{card.open=true;const kind=card.querySelector('form select');if(kind){kind.value='sale';kind.dispatchEvent(new Event('change'));}card.querySelector('form')?.scrollIntoView({block:'start'});};entry.append(sell);}
      entry.append(card);}
      const cover=equipmentPhotos.representative(personal.photos||{},personal.photoPresentation,tr);
      if(cover){const classification=entry.querySelector(':scope > .gear-classification');(classification||title).after(cover);}
      const album=equipmentPhotos.renderClassified(personal.photos||{},personal.photoPresentation,tr,presentation=>{
        const current=readOwnedForRegistration(),list=current[category]||[];
        const same=item=>item.key===personal.key&&item.gearId===personal.gearId;
        const matches=list.filter(same);
        if(matches.length!==1||JSON.stringify(matches[0].photos)!==JSON.stringify(personal.photos)||JSON.stringify(matches[0].photoPresentation)!==JSON.stringify(personal.photoPresentation))throw Error(tr('写真情報が変更されました。ページを再読み込みしてください。','Photos changed. Reload the page.'));
        const next={...current,[category]:list.map(item=>same(item)?{...item,photoPresentation:presentation}:item)};
        saveRepairStatusData(next);
      });
      if (album) entry.append(album);
      if(!personal.purchase && (personal.listPrice || personal.releaseYear)){
        const details=document.createElement('p');
        details.textContent=[personal.listPrice?tr('定価 '+new Intl.NumberFormat().format(personal.listPrice)+' 円','Original list price ¥'+new Intl.NumberFormat().format(personal.listPrice)):'',personal.releaseYear?tr('発売年 '+personal.releaseYear+' 年'+(personal.releaseYearApprox?'頃':''),'Release year '+(personal.releaseYearApprox?'circa ':'')+personal.releaseYear):''].filter(Boolean).join(' ・ ');
        entry.append(details);
      }
      if (personal.purchase) {
        const purchaseHistory=equipmentPurchase.renderHistory(personal.purchase,tr,purchase => {
        const updated = {...personal,purchase};
        const next = {...saved,[category]:saved[category].map(item => item.key === personal.key ? updated : item)};
        try { localStorage.setItem(storageKey, JSON.stringify(next)); }
        catch { return false; }
        saved = next;
        if(category===type){
          personalModels.set(personal.key,updated);
          temporaryModels.delete(personal.key);
        }
        $('model-list-status').textContent = personal.model + tr(' の修理記録を追加しました。',' repair entry saved.');
        render();
        return true;
        });
        if(fromRecent)purchaseHistory.open=true;
        entry.append(purchaseHistory);
      }
    }
    return entry;
  }
  for (const {category,model} of visible) {
    const entry=buildModelEntry(category,model);
    if(myView&&!shopView&&isSold(model))soldGroup.append(entry);else $('models').append(entry);
  }
  if(myView&&!shopView){if(!soldCount){const empty=document.createElement('p');empty.textContent=tr('売却済み機材はありません。','No sold equipment matches.');soldGroup.append(empty);}$('models').append(soldGroup);}
  $('selected').textContent = myView ? tr('比較画面で、登録した機材を「マイ機材」から選べます。','Choose your registered equipment under My Equipment on the comparison page.') : tr('STEP 3で2機種を比較できます。','Compare two models in STEP 3.');
  renderSpecComparison();
}
function specPageUrl(category,key,source="my"){
  const query=new URLSearchParams({view:'compare',lang:tr('ja','en')});
  if(category)query.set('type',category);
  const handoff=key?'?'+new URLSearchParams({[source]:key}):'';
  return 'equipment.html?'+query+comparisonAnchor+handoff;
}
function specKey(source,category,key){
  return JSON.stringify([source,category,key]);
}
function specOptions(){
  const options=[];
  const add=(source,category,model,key=model.key)=>options.push({source,category,model,key:specKey(source,category,key)});
  for(const [category,list] of Object.entries(saved)){
    if(Object.hasOwn(categories,category)&&Array.isArray(list))for(const model of list)add('my',category,model);
  }
  for(const {category,model,key} of specPublished)add('public',category,model,key);
  for(const item of wanted){
    const category=Object.hasOwn(categories,item.category)?item.category:item.id===wantCompareId?params.get('type'):'';
    if(Object.hasOwn(categories,category)&&item.record)add('candidate',category,{...item, ...item.record},item.id);
  }
  for(const [key,item] of specCandidates)add('candidate',item.category,item,key);
  for(const model of temporaryModels.values()){
    if(!personalModels.has(model.key))add('candidate',type,model);
  }
  return options;
}
function comparisonSessionKey(category){
  return 'sound-lab-comparison:' + category;
}
function rememberComparison(byKey){
  const selections=specSelections.map(key=>{
    const item=byKey.get(key);
    if(!item)return null;
    return item.source==='candidate'&&!wanted.some(record=>record.id===JSON.parse(key)[2])
      ? {key,temporary:{...item.model,category:item.category}}
      : {key};
  });
  if(!selections.some(Boolean))return;
  try{sessionStorage.setItem(comparisonSessionKey(specCategory),JSON.stringify(selections));}catch{}
}
function restoreWantComparison(){
  if(!wantCompareId||!Object.hasOwn(categories,type))return;
  const key=specKey('candidate',type,wantCompareId);
  if(!specOptions().some(item=>item.key===key))return;
  let previous=[];
  try{
    const stored=JSON.parse(sessionStorage.getItem(comparisonSessionKey(type))||'[]');
    if(Array.isArray(stored))previous=stored.slice(0,2);
  }catch{}
  if(specCategory!==type)return;
  for(const item of previous){
    if(!item?.temporary||typeof item.key!=='string')continue;
    try{
      const [source,category,id]=JSON.parse(item.key);
      if(source==='candidate'&&category===type&&item.temporary.category===type&&!wanted.some(record=>record.id===id)){
        specCandidates.set(id,item.temporary);
      }
    }catch{}
  }
  const validKeys=new Set(specOptions().filter(item=>item.category===type).map(item=>item.key));
  for(let index=0;index<2;index++){
    const previousKey=previous[index]?.key;
    if(!specSelections[index]&&validKeys.has(previousKey))specSelections[index]=previousKey;
  }
  chooseSpec(key);
}
function chooseSpec(key){
  const selected=specOptions().find(option=>option.key===key);
  if(!selected)return;
  setSpecCategory(selected.category);
  if(!specSelections.includes(key)){
    const slot=specSelections[0]?1:0;
    specSelections[slot]=key;
  }
  renderSpecComparison();
}
function setSpecCategory(category){
  if(category===specCategory)return;
  specCategory=category;
  specSelections.fill('');
  specTargetSlot=null;
  specPickers.forEach(picker=>picker.close());
  $('spec-candidate').open=false;
}
function specRows(left,right){
  const typeName=entry=>tr(...categories[entry.category]);
  const detail=(entry,key)=>entry.model.purchase?.[key] ?? entry.model[key];
  const listPrice=entry=>{
    const price=detail(entry,'listPrice');
    return price==null||price===''?'':new Intl.NumberFormat().format(price)+tr(' 円',' JPY');
  };
  const size=entry=>{
    const values=detail(entry,'dimensions');
    return Array.isArray(values)&&values.some(Boolean)?values.map(value=>value ?? '—').join(' × ')+' mm':'';
  };
  const localizedValue=(entry,labels)=>{
    const label=labels.find(name=>Object.hasOwn(entry.model.specifications||{},name));
    return label?entry.model.specifications[label]:'';
  };
  const basic=[
    [tr('メーカー','Manufacturer'),e=>e.model.brand],
    [tr('型番','Model'),e=>e.model.model],
    [tr('種類','Equipment type'),typeName],
    [tr(...comparisonCommonFields[0]),e=>listPrice(e)||localizedValue(e,comparisonCommonFields[0])],
    [tr(...comparisonCommonFields[1]),e=>detail(e,'releaseYear')||localizedValue(e,comparisonCommonFields[1])],
    [tr(...comparisonCommonFields[2]),e=>size(e)||localizedValue(e,comparisonCommonFields[2])]
  ].map(([label,read])=>[label,read(left),read(right)]);
  const normalizeLabel=label=>label.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
  const unitSuffix=/\s*(?:\(([^()]+)\)|\[([^\[\]]+)\])\s*$/;
  const knownUnit=/^(?:(?:[kmg]?hz|[munμk]?v|[munμ]?a|[pnumμ]?f|db[av]?|[km]?ω|[mk]?w|mm|cm|μs|ns|%|°c)(?:\s*\/\s*(?:[μmn]?s|√hz|hz))?)$/i;
  function parts(label){
    const normalized=normalizeLabel(label);
    const match=normalized.match(unitSuffix);
    const unit=match?.[1]||match?.[2]||'';
    if(!knownUnit.test(unit.trim()))return {base:normalized,unit:''};
    return {base:normalized.slice(0,match.index).trim(),unit:unit.replace(/\s+/g,'')};
  }
  const aliases=new Map();
  const storedFields=fieldsFor(left.category);
  const schema=comparisonFields(left.category);
  schema.forEach((labels,i)=>{
    for(const label of labels){
      const {base,unit}=parts(label);
      aliases.set(base,{key:'field:'+i,label:tr(...labels),unit});
    }
  });
  const rows=new Map();
  function add(label,value,side,field){
    if(value==null||!String(value).trim())return;
    const {base,unit}=parts(label);
    if(!base)return;
    const standard=aliases.get(base);
    const compatible=standard&&(!standard.unit||!unit||standard.unit===unit);
    const key=field??(compatible?standard.key:base);
    let row=rows.get(key);
    // Keep values in their original units when explicit units differ.
    const rowUnit=compatible?standard.unit||unit:unit;
    if(row&&row.unit&&rowUnit&&row.unit!==rowUnit)row=rows.get(key+'|'+rowUnit);
    if(!row){
      row={label:compatible&&!(standard.unit===''&&unit)?standard.label:label.trim(),unit:rowUnit,values:[]};
      rows.set(rows.has(key)?key+'|'+rowUnit:key,row);
    }else if(!row.unit&&rowUnit){
      row.label=label.trim();
      row.unit=rowUnit;
    }
    row.values[side]??=value;
  }
  [left,right].forEach((entry,side)=>{
    storedFields.forEach((label,i)=>add(tr(...label),entry.model.specs?.[i],side,'field:'+i));
    if(isDiscPlayer(entry.category))add(tr(...sacdSpecNames.slice(0,2)),sacdLabel(entry.model),side);
    for(const [label,value] of Object.entries(entry.model.specifications||{})){
      if(isDiscPlayer(entry.category)&&sacdSpecNames.includes(label)){if(sacdValue({specifications:{[label]:value}})==='unknown'&&String(value).trim()&&!['未確認','unknown','not verified','不明'].includes(String(value).trim().toLowerCase()))add(tr('SACD仕様（既存記録）','SACD specifications (existing record)'),value,side);continue;}
      if(!comparisonIdentityKey(label)&&!comparisonCommonFields.slice(0,3).some(names=>names.includes(label)))add(label,value,side);
    }
  });
  return basic.concat([...rows.values()].map(({label,values})=>[label,...[values[0],values[1]]]));
}
function matchingSpecOptions(entries,query){
  const normalize=value=>value.normalize('NFKC').toLowerCase();
  const terms=normalize(query).trim().split(/\s+/).filter(Boolean);
  return entries.filter(item=>{
    const name=normalize(item.model.brand+' '+item.model.model);
    return terms.every(term=>name.includes(term));
  });
}
function createSpecPicker(root,index){
  const number=index+1;
  const slot=document.createElement('div'),label=document.createElement('label');
  const input=document.createElement('input'),results=document.createElement('div');
  const empty=document.createElement('small'),add=document.createElement('button');
  slot.className='spec-slot';
  label.textContent=tr('機材'+number,'Equipment '+number);
  input.type='search';
  input.autocomplete='off';
  input.setAttribute('role','combobox');
  input.setAttribute('aria-autocomplete','list');
  results.id='spec-results-'+number;
  results.className='spec-results';
  results.setAttribute('role','listbox');
  results.setAttribute('aria-label',label.textContent);
  input.setAttribute('aria-controls',results.id);
  empty.setAttribute('role','status');
  add.type='button';
  add.className='spec-add-online';
  add.textContent=tr('機材'+number+'をネットから探す','Find equipment '+number+' online');
  add.setAttribute('aria-controls','spec-candidate');
  const sources={my:tr('マイ機材','My Equipment'),public:tr('コロ助の公開機材','Corosuke’s public equipment'),candidate:tr('購入候補','Purchase candidates')};
  const name=item=>item.model.brand+' '+item.model.model;
  let entries=[],selected,open=false,editing=false,active=-1;
  function showResults(){
    const available=open?matchingSpecOptions(entries,editing?input.value:'').filter(item=>item.key!==specSelections[1-index]):[];
    results.replaceChildren(...available.map((item,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.tabIndex=-1;
      button.id=results.id+'-'+i;
      button.setAttribute('role','option');
      button.setAttribute('aria-selected',String(i===active));
      button.textContent=name(item)+' · '+sources[item.source]+(item.model.hasRecording?tr(' · 録音あり',' · Recording available'):'');
      button.onpointerdown=event=>event.preventDefault();
      button.onclick=()=>{
        specSelections[index]=item.key;
        close();
        renderSpecComparison();
      };
      return button;
    }));
    results.hidden=!available.length;
    input.setAttribute('aria-expanded',String(!results.hidden));
    const current=results.children[active];
    if(current)input.setAttribute('aria-activedescendant',current.id);
    else input.removeAttribute('aria-activedescendant');
    empty.hidden=!open||Boolean(available.length);
    empty.textContent=empty.hidden?'':tr('一致する機材がありません。','No matching equipment.');
  }
  function close(){
    open=editing=false;
    active=-1;
    input.value=selected?name(selected):'';
    showResults();
  }
  function openResults(){
    if(open)return;
    open=true;
    if(input.value)input.select();
    showResults();
  }
  input.onfocus=openResults;
  input.onclick=openResults;
  input.onblur=close;
  input.oninput=()=>{
    open=editing=true;
    active=-1;
    showResults();
  };
  input.onkeydown=event=>{
    if(event.isComposing)return;
    if(event.key==='Escape'&&open){
      event.preventDefault();
      close();
    }else if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();
      openResults();
      const count=results.children.length;
      if(!count)return;
      active=active<0?(event.key==='ArrowDown'?0:count-1)
        :(active+(event.key==='ArrowDown'?1:count-1))%count;
      for(const [i,option] of Array.from(results.children).entries())option.setAttribute('aria-selected',String(i===active));
      const option=results.children[active];
      input.setAttribute('aria-activedescendant',option.id);
      option.scrollIntoView({block:'nearest'});
    }else if(event.key==='Enter'&&open&&results.children[active]){
      event.preventDefault();
      results.children[active].click();
    }
  };
  add.onclick=()=>{
    specTargetSlot=index;
    $('spec-candidate-title').textContent=tr('機材'+number+'の購入候補を調べる','Look up a purchase candidate for equipment '+number);
    $('spec-candidate').open=true;
    $('spec-candidate-form').elements.brand.focus();
  };
  label.append(input);
  slot.append(label,results,empty,add);
  root.append(slot);
  return {
    close,
    focus:()=>add.focus(),
    update(options,selection){
      entries=options;
      selected=selection;
      input.disabled=add.disabled=!specCategory;
      input.placeholder=specCategory?tr('メーカー名・型番','Manufacturer or model'):tr('先に種類を選ぶ','Choose a type first');
      if(!editing)input.value=selected?name(selected):'';
      showResults();
    }
  };
}
function renderSpecComparison(){
  const root=$('spec-slots');
  if(!root||myView)return;
  const entries=specOptions().filter(item=>item.category===specCategory);
  const typeSelect=$('spec-type');
  if(!typeSelect.options.length){
    $('spec-type-label').textContent=tr('機器の種類を選んでください','Choose an equipment type');
    $('spec-pick-title').textContent=tr('機材1・機材2を選ぶ','Choose equipment 1 and 2');
    $('spec-table-title').textContent=tr('比較表','Comparison table');
    typeSelect.append(new Option(tr('種類を選ぶ','Choose equipment type'),''),...Object.entries(categories).map(([id,label])=>new Option(tr(...label),id)));
    typeSelect.onchange=()=>{setSpecCategory(typeSelect.value);renderSpecComparison();};
  }
  typeSelect.value=specCategory;
  root.hidden=$('spec-pick-title').hidden=$('spec-public-status').hidden=$('spec-compare-status').hidden=!specCategory;
  const candidate=$('spec-candidate');
  candidate.hidden=!specCategory;
  const candidateType=$('spec-candidate-type');
  if(candidateType)candidateType.value=specCategory?tr(...categories[specCategory]):'';
  const byKey=new Map(entries.map(item=>[item.key,item]));
  for(let i=0;i<2;i++){
    if(!byKey.has(specSelections[i]))specSelections[i]='';
    specPickers[i]??=createSpecPicker(root,i);
  }
  specPickers.forEach((picker,i)=>picker.update(entries,byKey.get(specSelections[i])));
  $('spec-public-status').textContent=specPublicError
    ?tr('公開録音の一覧を取得できませんでした。','Could not load the public recordings.')
    :specPublicReady&&specCategory?(()=>{
      const items=entries.filter(item=>item.source==='public');
      const count=items.filter(item=>item.model.hasRecording).length;
      return tr('公開スペック '+items.length+' 機種／公開録音あり '+count+' 機種','Public specifications: '+items.length+' models / published recordings: '+count+' models');
    })() : '';
  rememberComparison(byKey);
  const [left,right]=specSelections.map(key=>byKey.get(key));
  const box=$('compare'),status=$('spec-compare-status');
  box.replaceChildren();
  $('spec-table-title').hidden=!(left&&right);
  status.textContent='';
  if(!left||!right){
    status.textContent=!specCategory?tr('最初に機器の種類を選んでください。','Choose an equipment type first.')
      :entries.length<2?tr('比較には2機種必要です。購入候補を追加できます。','Comparison needs two models. You can add a purchase candidate.')
      :tr('比較する機材を2つ選んでください。','Choose two models to compare.');
    return;
  }
  const table=document.createElement('table'),head=table.createTHead().insertRow();
  for(const label of [tr('比較項目','Specification'),left.model.brand+' '+left.model.model,right.model.brand+' '+right.model.model]){
    const cell=document.createElement('th');cell.scope='col';cell.textContent=label;head.append(cell);
  }
  const body=table.createTBody();
  for(const [label,a,b] of specRows(left,right)){
    const row=body.insertRow(),heading=document.createElement('th');
    heading.scope='row';heading.textContent=label;row.append(heading);
    for(const [entry,value] of [[left,a],[right,b]]){
      const cell=row.insertCell();
      cell.textContent=value??'';
      const sources=entry.model.specSources||{};
      const aliases=[...comparisonCommonFields,...comparisonFields(entry.category)].find(names=>names.includes(label));
      const url=(aliases||[label]).map(name=>safeReference(sources[name]||'')).find(Boolean);
      if(value&&url){
        const link=document.createElement('a');
        link.href=url;
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.textContent=tr('出典','Source');
        cell.append(' ',link);
      }
    }
  }
  const comparisonNote=document.createElement('p');
  comparisonNote.textContent=tr('コロ助の機材とのスペックの違いを知ると、試聴で聴こえた差が自分の機材でもどの程度出るかを考える目安になります。','Knowing the differences in specifications helps you gauge how much of a difference heard in the listening tests might carry over to your equipment.');
  box.append(comparisonNote,table);
}
const extraComparisonFields={
  cd:[['USB入力（PC接続・USB DAC）','USB input (PC / USB DAC)'],['USBメモリ再生','USB flash drive playback'],['SACD再生（SACD層）','SACD playback (SACD layer)']],
  dvd:[['SACD再生（SACD層）','SACD playback (SACD layer)']],
  lp:[['対応カートリッジ','Compatible cartridges'],['ワウ・フラッター','Wow and flutter']],
  dac:[['対応PCM・DSD','Supported PCM and DSD formats'],['アナログ出力レベル','Analog output level']],
  preamp:[['フォノ入力（MM／MC）','Phono input (MM / MC)']],
  power:[['入力感度','Input sensitivity'],['対応負荷','Supported load']],
  integrated:[['対応負荷','Supported load'],['フォノ入力（MM／MC）','Phono input (MM / MC)'],['デジタル入力','Digital inputs']],
  speaker:[['方式','Enclosure type'],['ユニット構成','Driver configuration']]
};
const comparisonCommonFields=[
  ['定価','Original list price'],['発売年','Release year'],
  ['外寸（幅 × 高さ × 奥行）','Dimensions (W × H × D)'],['重量','Weight']
];
function comparisonFields(category){
  return [...fieldsFor(category),...(extraComparisonFields[category]||[]),comparisonCommonFields[3]];
}
const comparisonIdentityFields={
  brand:['メーカー','メーカー名','製造元','Manufacturer','Brand'],
  model:['型番','機種名','機種','製品名','機材名・型番','モデル','製品型番','Model','Model number','Product name']
};
function comparisonIdentityKey(label){
  const normalized=label.normalize('NFKC').toLowerCase().trim();
  return Object.keys(comparisonIdentityFields).find(key=>
    comparisonIdentityFields[key].some(alias=>alias.toLowerCase()===normalized));
}
function parseComparisonSpecs(value){
  const specs=new Map(),sources=new Map(),identity={};
  for(const raw of value.split(/\r?\n/)){
    const line=raw.trim();
    const cells=(line.includes('\t')?line.split('\t'):line.replace(/^\||\|$/g,'').split('|')).map(cell=>cell.trim());
    let [label,result,source]=cells;
    if(cells.length<2){
      const pair=line.match(/^([^:：]+)[:：]\s*(.+)$/);
      if(!pair)continue;
      [,label,result]=pair;
    }
    label=label?.replaceAll('**','').trim();
    result=result?.replaceAll('**','').trim();
    if(!label||!result||/^(?:項目|仕様項目|item|specification)$/i.test(label)||/^:?-+:?$/.test(label))continue;
    const identityKey=comparisonIdentityKey(label);
    if(identityKey){
      if(!/^(?:[—–-]+|不明|確認できず|unknown|unverified|n\/a)$/i.test(result))identity[identityKey]=result;
      continue;
    }
    specs.set(label,result);
    const url=source?.match(/https?:\/\/[^\s<>()[\]]+/i)?.[0];
    const safe=url&&safeReference(url);
    if(safe)sources.set(label,safe);
  }
  return {identity,specifications:Object.fromEntries(specs),specSources:Object.fromEntries(sources)};
}
function initSpecCandidates(){
  const candidateForm=$('spec-candidate-form');
  if(!candidateForm||myView)return;
  $('spec-step-link').textContent=tr('STEP 3　スペック比較へ','STEP 3 — Compare specifications');
  $('spec-step-link').href=specPageUrl(specCategory);
  $('spec-candidate-title').textContent=tr('メーカー・型番で購入候補を調べる','Look up a purchase candidate');
  $('spec-ai').textContent=tr('Perplexityで仕様を調べる ↗','Look up specs with Perplexity ↗');
  $('spec-add').textContent=tr('この機材を使う','Use this equipment');
  $('spec-card-title').textContent=tr('候補カード','Equipment candidate');
  $('spec-want').textContent=tr('WANT LISTに保存して比較','Save to WANT LIST and compare');
  const add=(name,caption,input)=>{
    const label=document.createElement('label');label.textContent=tr(...caption);input.name=name;label.append(input);$('spec-candidate-fields').append(label);return input;
  };
  const textInput=(name,caption,required=false)=>{
    const input=document.createElement('input');input.required=required;input.maxLength=100;return add(name,caption,input);
  };
  textInput('brand',['メーカー','Manufacturer']);
  textInput('model',['機材名・型番','Equipment name or model']);
  const category=add('categoryDisplay',['種類','Equipment type'],document.createElement('input'));
  category.id='spec-candidate-type';
  category.readOnly=true;
  category.value=specCategory?tr(...categories[specCategory]):'';
  const edit=document.createElement('details'),editTitle=document.createElement('summary'),editFields=document.createElement('div');
  edit.id='spec-candidate-edit';
  editTitle.textContent=tr('定価・発売年・外寸を手入力する','Enter price, year, and dimensions manually');
  editFields.className='fields';
  edit.append(editTitle,editFields);
  $('spec-candidate-fields').append(edit);
  for(const [name,caption] of [
    ['listPrice',['定価（円）','Original list price (JPY)']],['releaseYear',['発売年','Release year']],
    ['width',['幅（mm）','Width (mm)']],['height',['高さ（mm）','Height (mm)']],['depth',['奥行（mm）','Depth (mm)']]
  ]){
    const input=document.createElement('input');input.type='number';input.min='1';input.step=['width','height','depth'].includes(name)?'any':'1';editFields.append(add(name,caption,input).parentElement);
  }
  const specs=add('specifications',['仕様表を貼り付ける（項目・値・出典）','Paste the specifications table (item, value, source)'],document.createElement('textarea'));
  const pasteNote=document.createElement('p');
  pasteNote.id='spec-import-note';
  pasteNote.style.gridColumn='1 / -1';
  pasteNote.style.margin='0';
  pasteNote.textContent=tr(
    'このサイトは無料で運営しているため、スペックを自動では取り込めません。Perplexityの回答をコピーし、下の欄に貼り付けてください。',
    'This site is free to use. To import specifications, copy the Perplexity response and paste it below.'
  );
  const steps=document.createElement('ol');
  steps.id='spec-candidate-steps';
  for(const step of [
    tr('「Perplexityで仕様を調べる」を押して調べる','Select “Look up specs with Perplexity”.'),
    tr('Perplexityの回答をコピーして、貼り付け欄に貼る','Copy the Perplexity answer and paste it below.'),
    tr('候補カードの「この機材を使う」を押す','Select “Use this equipment” on the candidate card.')
  ]){
    const item=document.createElement('li');
    item.textContent=step;
    steps.append(item);
  }
  const pasteLabel=specs.parentElement;
  pasteLabel.id='spec-paste-label';
  candidateForm.before(steps);
  const searchAction=document.createElement('div');
  searchAction.className='row';
  searchAction.style.gridColumn='1 / -1';
  searchAction.append($('spec-ai'));
  pasteLabel.before(searchAction,pasteNote);
  specs.setAttribute('aria-describedby',pasteNote.id);
  specs.maxLength=16000;specs.rows=5;
  specs.placeholder=tr('Perplexityの表、または1行ずつ「項目：値」','Paste a Perplexity table or enter one “name: value” per line');
  const readCandidate=()=>{
    const data=new FormData(candidateForm);
    const {identity,...imported}=parseComparisonSpecs(data.get('specifications'));
    return {
      brand:identity.brand||data.get('brand').trim(),
      model:identity.model||data.get('model').trim(),
      imported,
      details:{
        listPrice:Number(data.get('listPrice'))||null,
        releaseYear:Number(data.get('releaseYear'))||null,
        dimensions:['width','height','depth'].map(name=>Number(data.get(name))||null)
      }
    };
  };
  const updateCard=()=>{
    const {brand,model,imported,details}=readCandidate();
    const preview=$('spec-candidate-preview');
    $('spec-candidate-card').hidden=!(brand||model||specs.value.trim());
    $('spec-card-name').textContent=[brand,model].filter(Boolean).join(' ')||tr('機材名を確認できませんでした','Equipment name not found');
    $('spec-add').disabled=$('spec-want').disabled=!(brand&&model);
    const rows=new Map(Object.entries(imported.specifications));
    if(details.listPrice)rows.set(tr(...comparisonCommonFields[0]),details.listPrice+' '+tr('円','JPY'));
    if(details.releaseYear)rows.set(tr(...comparisonCommonFields[1]),details.releaseYear);
    if(details.dimensions.some(Boolean))rows.set(tr(...comparisonCommonFields[2]),details.dimensions.map(value=>value??'—').join(' × ')+' mm');
    preview.replaceChildren(...Array.from(rows,([label,value])=>{
      const item=document.createElement('li');
      item.textContent=label+' · '+value;
      return item;
    }));
  };
  const hint=document.createElement('p');
  hint.textContent=tr('メーカー・型番だけでも比較に入れられます。','Manufacturer and model are enough to add equipment.');
  $('spec-candidate-card').before(hint);
  specs.addEventListener('paste',event=>{
    const html=event.clipboardData?.getData('text/html');
    if(!html)return;
    const doc=new DOMParser().parseFromString(html,'text/html');
    const rows=Array.from(doc.querySelectorAll('table tr'),row=>
      Array.from(row.cells,(cell,index)=>{
        const text=cell.textContent.replace(/\s+/g,' ').trim();
        return index===2?cell.querySelector('a[href]')?.getAttribute('href')||text:text;
      }));
    if(!rows.some(row=>comparisonIdentityKey(row[0]||'')||row.length>=3))return;
    event.preventDefault();
    const pasted=rows.map(row=>row.join('\t')).join('\n');
    specs.setRangeText(pasted.slice(0,specs.maxLength),specs.selectionStart,specs.selectionEnd,'end');
    updateCard();
  });
  candidateForm.addEventListener('input',updateCard);
  updateCard();
  $('spec-ai').onclick=()=>{
    const name=[candidateForm.elements.brand.value.trim(),candidateForm.elements.model.value.trim()].filter(Boolean).join(' ');
    if(!candidateForm.elements.model.value.trim()){candidateForm.elements.model.focus();return;}
    const labels=[...comparisonCommonFields.slice(0,3),...comparisonFields(specCategory)].map(labels=>tr(...labels));
    const cdNote=isDiscPlayer(specCategory)?tr('USB入力はPC接続とUSBメモリ再生を区別し、SACDはSACD層の再生可否を示してください。','Distinguish PC USB audio, USB flash drive playback, and actual SACD layer playback. '):'';
    const prompt=specCategory==='opamp'?tr('「'+name+'」の定価（発売当時・円）、発売年、外寸（幅×高さ×奥行、mm）、主な仕様を表形式で示してください。メーカー公式資料を優先し、出典URLを各行に示し、不明な値は推測しないでください。',
      'For '+name+', show the original list price in JPY, release year, dimensions (W × H × D, mm), and main specifications in a table. Prefer manufacturer documents, cite a source URL for each row, and do not guess.'):tr(
      '「'+name+'」の仕様を調べ、Markdown表だけを出力してください。列は「項目｜値｜出典URL」です。項目名は以下の表記を使い、定価は発売時の円、外寸は幅×高さ×奥行の順にmm、重量は単位付きで示してください。メーカー公式資料を優先し、各行に完全な出典URLを付け、不明な値は「確認できず」と表示してください。出力や感度は測定条件も併記してください。',
      'Research '+name+' and return only a Markdown table with columns Item | Value | Source URL. Use the exact labels below. Give the launch price in JPY, dimensions in mm in W × H × D order, and weight with units. Prefer official manufacturer sources, include a full source URL on each row, and mark unknown values as Unverified. Include measurement conditions for output and sensitivity. ')+cdNote+tr('項目：','Items: ')+labels.join(tr('、',', '));
    const identityPrompt=tr(' 表の先頭に「メーカー」と「型番」を独立した2行で必ず入れてください。',' Include Manufacturer and Model as two separate rows at the start of the table.');
    window.open('https://www.perplexity.ai/search?q='+encodeURIComponent(prompt+identityPrompt),'_blank','noopener,noreferrer');
  };
  candidateForm.onsubmit=event=>{
    event.preventDefault();
    const {brand,model,imported,details}=readCandidate();
    const status=$('spec-candidate-status'),category=specCategory;
    if(!brand||!model||!category)return;
    const id=crypto.randomUUID();
    if(event.submitter?.value==='want'){
      try{
        saveWanted([{id,category,brand,model,...imported,record:{...details,id,date:new Date().toLocaleDateString('sv-SE'),condition:'unknown'}},...wanted]);
      }catch{
        status.textContent=tr('WANT LISTに保存できませんでした。','Could not save to WANT LIST.');
        return;
      }
    }else specCandidates.set(id,{category,brand,model,...imported,...details});
    const key=specKey('candidate',category,id);
    if(specTargetSlot!==null){
      const picker=specPickers[specTargetSlot];
      specSelections[specTargetSlot]=key;
      picker.close();
      specTargetSlot=null;
      $('spec-candidate').open=false;
      $('spec-candidate-title').textContent=tr('メーカー・型番で購入候補を調べる','Look up a purchase candidate');
      renderSpecComparison();
      picker.focus();
    }else chooseSpec(key);
    specs.value='';
    for(const name of ['brand','model','listPrice','releaseYear','width','height','depth'])candidateForm.elements[name].value='';
    updateCard();
    status.textContent=tr('比較に追加しました。','Added to the comparison.');
  };
}
function recordedSpecOptions(recordings,catalog,opamps){
  const normalized=value=>String(value??'').trim().toUpperCase();
  const known=Object.entries(catalog||{}).flatMap(([category,models])=>
    Object.hasOwn(categories,category)&&Array.isArray(models)?models.map(model=>({category,model})):[]);
  for(const record of opamps){
    known.push({category:'opamp',model:{brand:record.brand,model:record.name,specs:[record.input,record.ch,record.voltage,record.package,record.sr,record.gbw] }});
  }
  const result=new Map();
  for(const {category,model} of known){
    if(!model.brand||!model.model)continue;
    const key=modelKey(model.brand,model.model);
    result.set(specKey('public',category,key),{category,key,model:{...model,hasRecording:false}});
  }
  for(const row of recordings){
    if(typeof row?.name!=='string'||typeof row.url!=='string'||!row.url.trim())continue;
    try{
      if(!['http:','https:'].includes(new URL(row.url,location.href).protocol))continue;
    }catch{continue;}
    const name=normalized(row.opamp||row.model);
    if(!name)continue;
    const type=row.opamp?'opamp':row.category;
    const brand=normalized(row.brand);
    const matching=known.filter(item=>(!type||item.category===type)&&normalized(item.model.model)===name&&(!brand||normalized(item.model.brand)===brand));
    const found=matching.length===1?matching[0]:null;
    if(!found&&(!Object.hasOwn(categories,type)||!row.brand))continue;
    const category=found?.category||type;
    const model=found?.model||{brand:row.brand,model:row.opamp||row.model};
    const key=modelKey(model.brand,model.model);
    result.set(specKey('public',category,key),{category,key,model:{...model,hasRecording:true}});
  }
  return [...result.values()];
}
$('maker').onchange = render;
$('search').oninput = render;
function updateCatalogReference() {
  purchaseFlow.updateProductReference();
  const model = form.elements.model.value.trim().toUpperCase();
  const brand = form.elements.brand.value.trim();
  const manufacturer = value => value.toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^TEXASINSTRUMENTS$/, 'TI');
  const sourceModel = model && (!type || type === 'opamp') && data.find(item => {
    const name = item.name.toUpperCase();
    const modelMatches = model === name || (model.startsWith(name) && (item.package || '').toUpperCase().includes(model));
    return modelMatches && (!brand || item.brand.split('/').some(value => manufacturer(value) === manufacturer(brand)));
  });
  const entered = safeReference(form.elements.manufacturerUrl.value);
  const catalog = safeReference(sourceModel?.source);
  const link = $('catalog-reference');
  link.hidden = !(entered || catalog);
  if (entered || catalog) link.href = entered || catalog;
  else link.removeAttribute('href');
  link.textContent = entered ? tr('メーカー製品ページを開く ↗','Open manufacturer page ↗') : tr('登録済みの資料を開く ↗','Open catalog reference ↗');
  $('use-catalog-reference').hidden = !catalog || Boolean(entered);
  $('use-catalog-reference').onclick = () => {
    const field = new URL(catalog).hostname.toLowerCase().replace(/^www\./,'') === 'ti.com' ? 'manufacturerUrl' : 'source';
    form.elements[field].value = catalog;
    updateCatalogReference();
  };
}
form.addEventListener('input', updateCatalogReference);
$('lookup').onclick = () => {
  const brand = form.elements.brand.value.trim();
  const model = form.elements.model.value.trim();
  if (!brand || !model) {
    form.reportValidity();
    return;
  }
  const query = brand + ' ' + model + tr(' 仕様 メーカー 取扱説明書',' official specifications manual');
  window.open('https://www.google.com/search?q=' + encodeURIComponent(query), '_blank', 'noopener,noreferrer');
};
let savedThisSession = 0;
function readOwnedForRegistration(){
  const raw=localStorage.getItem(storageKey);
  const value=raw===null?{}:JSON.parse(raw);
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.values(value).some(list=>!Array.isArray(list)))throw Error('Invalid saved gear data');
  return value;
}
function showGearSaveConfirmation(entries){
  if(!myView||shopView||!entries.length)return;
  const old=$('my-gear-save-confirmation');old?.remove();
  recentSavedGearIds=new Set(entries.map(entry=>entry.gearId||entry.key));
  const panel=document.createElement('section');panel.id='my-gear-save-confirmation';panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');panel.style.cssText='background:#214b36;border:2px solid #86d6a2;color:#fff;padding:16px;margin:12px 0;border-radius:10px';
  const title=document.createElement('h2');title.style.cssText='margin:0 0 8px;font-size:1.35rem';title.textContent=entries.length===1?tr(entries[0].brand+' '+entries[0].model+' をMY GEARに登録しました','Registered '+entries[0].brand+' '+entries[0].model+' in MY GEAR'):tr(entries.length+'件の機材をMY GEARに登録しました','Registered '+entries.length+' items in MY GEAR');
  panel.append(title);
  $('my-gear-intro').after(panel);
  $('add-panel').open=false;document.body.classList.add('my-gear-start');
  params.delete('register');
  try{const current=new URL(location.href);current.searchParams.delete('register');if(current.hash==='#add-panel')current.hash='';history.replaceState(history.state,'',current);}catch{}
  try{render();}finally{window.scrollTo(0,0);requestAnimationFrame(()=>window.scrollTo(0,0));}
}
function mountPublicOpampImport(){
  if(!myView||shopView)return;
  const register=$('my-gear-register'),manual=$('my-gear-register-manual');
  if(!register||!manual)return;
  const modelIdentity=value=>CvalOpampCatalog.key(value);
  const catalog=data.filter(record=>typeof record?.brand==='string'&&record.brand.trim()&&typeof record?.name==='string'&&record.name.trim());
  const button=document.createElement('button');button.id='import-public-opamps';button.type='button';
  button.textContent=tr('公開オペアンプ'+catalog.length+'種をMY GEARに一括登録','Add all '+catalog.length+' public op amp models to MY GEAR');
  const status=document.createElement('p');status.id='import-public-opamp-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.hidden=true;
  const link=document.createElement('a');link.href=publicOpampUrl();link.className='gear-opamp-public-link';link.textContent=tr('公開オペアンプ一覧を見る →','View public op amp database →');
  manual.after(button,status,link);
  const message=text=>{status.textContent=text;status.hidden=false;};
  button.addEventListener('click',()=>{
    if(button.disabled||form.dataset.saving)return;
    const fromList=button.dataset.fromList==='1';delete button.dataset.fromList;
    button.disabled=true;
    let entries=[],committed=false;
    try{
      const current=readOwnedForRegistration(),existing=current.opamp||[];
      // Include sold records in duplicate detection; never change an existing item.
      const identitySet=new Set(existing.map(item=>modelIdentity(item.model)));
      const ids=new Set(Object.values(current).flat().map(item=>item.gearId).filter(Boolean));
      const stamp=new Date().toISOString();
      for(const record of catalog){
        const identity=modelIdentity(record.name);
        if(!identity||identitySet.has(identity))continue;
        identitySet.add(identity);
        let gearId;do{gearId=crypto.randomUUID();}while(ids.has(gearId));ids.add(gearId);
        const specs=[record.input,record.ch,record.voltage,record.package,record.sr,record.gbw].map(value=>value==null?'':String(value));
        const entry={gearId,key:JSON.stringify([modelKey(record.brand,record.name),gearId]),brand:record.brand,model:record.name,registeredAt:stamp,specs,source:safeReference(record.source),manufacturerUrl:safeReference(record.familySource),photos:{}};
        if(record.type)entry.specifications={'種類':String(record.type)};
        entries.push(entry);
      }
      if(!entries.length){message(tr('公開オペアンプ'+catalog.length+'種はすでに登録済みです。追加はありません。','All '+catalog.length+' public op amp models are already registered. No items added.'));return;}
      const next={...current,opamp:[...existing,...entries]};
      // One local write: no source data or other browsers are changed.
      localStorage.setItem(storageKey,JSON.stringify(next));
      const verified=readOwnedForRegistration();
      if(!entries.every(entry=>verified.opamp?.some(item=>item.gearId===entry.gearId&&item.key===entry.key)))throw Error('Saved op amps could not be read back');
      committed=true;saved=verified;
      personalModels=new Map((Array.isArray(saved[type])?saved[type]:[]).map(model=>[model.key,model]));
      register.open=false;
      if(params.get('import')==='opamps'){params.delete('import');try{const url=new URL(location.href);url.searchParams.delete('import');if(url.hash==='#my-gear-register')url.hash='';history.replaceState(history.state,'',url);}catch{}}
      showGearSaveConfirmation(entries);
      const banner=$('my-gear-save-confirmation');
      if(banner){
        banner.querySelector('h2').textContent=tr('オペアンプ'+entries.length+'種をMY GEARに登録しました','Registered '+entries.length+' op amp models in MY GEAR');
        const note=document.createElement('p');note.textContent=tr('登録済みの'+(catalog.length-entries.length)+'種はそのままです。購入額・定価など公開資料にない情報は未登録です。','Kept '+(catalog.length-entries.length)+' existing models. Prices and other unavailable information remain blank.');banner.append(note);
        const show=document.createElement('button');show.type='button';show.textContent=tr('登録したオペアンプを表示','Show registered op amps');show.onclick=showMyOpamps;banner.append(show);
      }
      if(fromList)requestAnimationFrame(showMyOpamps);
    }catch(e){
      register.open=true;
      message((committed?tr('登録済みです。表示を更新してください：','Items were saved. Refresh the display: '):tr('登録結果を確認できませんでした。既存機材の確認後に再試行してください：','Registration could not be verified. Check existing gear before retrying: '))+e.message);
    }finally{button.disabled=false;}
  });
  if(params.get('opamps')==='1'&&params.get('import')!=='opamps'){requestAnimationFrame(()=>{showMyOpamps();const target=params.get('opampModel');if(target){$('search').value=target;render();}});}
  if(params.get('import')==='opamps'){
    register.open=true;
    requestAnimationFrame(()=>button.scrollIntoView({block:'center'}));
  }
}
function gearSaveError(message){
  const notice=$('notice');notice.textContent=message;notice.setAttribute('role','alert');notice.style.cssText='color:#ffd4bb;font-weight:700;font-size:1.1rem';notice.scrollIntoView({block:'nearest'});
}
if(myView&&!shopView){
  form.addEventListener('invalid',()=>{const notice=$('notice');notice.textContent=tr('登録できませんでした。入力欄の内容を確認してください。','Not registered. Check the highlighted input field.');notice.setAttribute('role','alert');},true);
}
async function submitGear(event) {
  event.preventDefault();
  if (shopView) return;
  if (form.dataset.saving || form.dataset.lookupSaving) return;
  form.dataset.lookupSaving='true';try{await purchaseFlow.updateProductReference(true);}finally{delete form.dataset.lookupSaving;}
  const data = new FormData(form);
  const brand = standardBrand(data.get('brand')), model = data.get('model').trim();
  if (!brand || !model || !type) {if(myView&&!shopView)gearSaveError(tr('登録できませんでした。メーカー・型番・機器の種類を入力してください。','Not registered. Enter manufacturer, model and equipment type.'));return;}
  const buying = myView && purchaseFlow.hasPurchaseInfo();
  const previousWant = activeWanted;
  if(params.get('online')==='1' && !onlinePurchaseReview){gearSaveError(tr('購入情報の読み込みが完了していません。','Purchase information is not ready.'));return;}
  if(onlinePurchaseReview && !onlinePurchaseReview())return;
  if(myView && previousWant && !buying){$('notice').textContent=tr('購入情報を入力してから登録してください。','Enter purchase information before transferring this candidate.');return;}
  const normalizedKey = modelKey(brand, model);
  const matches = !buying && myView && !previousWant ? [...personalModels.values()].filter(item => modelKey(standardBrand(item.brand), item.model) === normalizedKey) : [];
  let existing;
  if(matches.length===1 && !window.confirm(tr('同じ機種が登録されています。新しい個体を追加しますか？（キャンセルで既存個体を更新）','Add another unit of this model? Cancel to update the existing unit.')))existing=matches[0];
  if(matches.length>1){
    const choice=window.prompt(tr('新規追加は 0、更新する個体は番号を入力してください。','Enter 0 to add a unit, or the number of a unit to update.')+'\n'+matches.map((item,i)=>(i+1)+': '+item.model+' / '+(item.purchase?.date||'')+' / '+(item.purchase?.price||'')).join('\n'),'0');
    if(choice===null)return;
    if(!/^\\d+$/.test(choice.trim())||Number(choice)>matches.length){$('notice').textContent=tr('番号を確認してください。','Check the number.');return;}
    if(Number(choice)>0)existing=matches[Number(choice)-1];
  }
  if(!myView&&!buying)existing=[...personalModels.values()].find(item=>modelKey(standardBrand(item.brand),item.model)===normalizedKey);
  let purchase, album;
  if (myView || event.submitter?.value === 'save') {
    form.dataset.saving = 'true';
    photoButtons.forEach(button => { button.disabled = true; });
    photoAlbum.setLocked(true);
    $('notice').textContent=tr('機材と写真を保存しています… この画面のままお待ちください。','Saving equipment and photos… Please keep this screen open.');
    try {
      if(myView&&!shopView)readOwnedForRegistration();
      album = await photoAlbum.save(previousWant?.photos || existing?.photos);
      if (buying) purchase = await purchaseFlow.record(false,album.refs.tag || (!photoAlbum.removed('tag') && previousWant?.record.tag));
    } catch {
      equipmentPhotos.discard(album?.created);
      gearSaveError(tr('登録できませんでした。写真を保存できませんでした。もう一度お試しください。','Not registered. Could not save photos. Please try again.'));
      return;
    } finally {
      delete form.dataset.saving;
      photoAlbum.setLocked(false);
      photoButtons.forEach(button => { button.disabled = false; });
    }
  }
  const gearId = previousWant?.gearId || previousWant?.id || existing?.gearId || (existing ? JSON.stringify(['OWNED',type,existing.key]) : crypto.randomUUID());
  const key = purchase ? JSON.stringify([normalizedKey,purchase.id]) : existing?.key || (myView ? JSON.stringify([normalizedKey,gearId]) : normalizedKey);
  const references = referenceValues(data);
  for (const [name] of referenceFields) references[name] ||= existing?.[name] || '';
  if(myView){const inferred=knownRepairLinks({brand,model,...references});for(const key of ['audioHeritageUrl','schematicUrl'])references[key] ||= inferred[key];}
  const productDetails = myView && !purchase ? purchaseFlow.productDetails?.() : undefined;
  let entry = {...existing,key, ...(myView?{registeredAt:existing?.registeredAt||new Date().toISOString(),gearId,...(previousWant?{discoveryRecord:previousWant.record,discoveryReferences:previousWant.references||{}}: {})}:{}), brand, model, ...references, ...(purchase ? {purchase} : productDetails), ...(album ? {photos:album.refs} : {}),
    ...(previousWant?.specifications?{specifications:previousWant.specifications,specSources:previousWant.specSources}:{}),
    ...registrationSacdFields(type,previousWant||existing),
    specs:fields.map((_, i) => data.get('spec'+i).trim() || existing?.specs?.[i] || '')};
  if(myView){
    const enriched=equipmentPurchase.fillProduct(entry,equipmentPurchase.findProduct(brand,model));
    if(enriched)entry=equipmentPurchase.withProduct(entry,enriched);
  }
  temporaryModels.set(key, entry);
  if(!myView)chooseSpec(specKey('candidate',type,key));
  let message = tr('機種一覧に追加しました。','Added to the equipment list.');
  let committed=false;
  if (myView || event.submitter?.value === 'save') {
    try {
      const current=readOwnedForRegistration();
      const nextSaved = {...current, [type]:[...(current[type] || []).filter(item => item.key !== key), entry]};
      localStorage.setItem(storageKey, JSON.stringify(nextSaved));
      const verified=readOwnedForRegistration();
      if(!verified[type]?.some(item=>item.key===key))throw Error('Saved record could not be read back');
      saved = verified;committed=true;
      personalModels.set(key, entry);
      if(!myView)chooseSpec(specKey('my',type,key));
      message += tr(' このブラウザに保存しました。',' Saved in this browser.');
      if (myView) {
        if (purchase && previousWant) {
          try {
            saveWanted(wanted.filter(item => item.id !== previousWant.id));
            // Keep the discovery tag: discoveryRecord retains its original reference.
          } catch {
            message += tr(' WANT LISTには候補が残っています。',' The original is still in WANT LIST.');
          }
        }
        activeWanted = undefined;
        document.body.classList.remove('purchase-handoff');
        if(onlinePurchaseReview){onlinePurchaseCleanup?.();onlinePurchaseCleanup=undefined;$('online-purchase-import')?.remove();$('online-purchase-confirm-row')?.remove();document.body.classList.remove('online-import-active');onlinePurchaseReview=undefined;}
        if(params.has('candidate')||params.has('online')){
          params.delete('candidate');params.delete('online');
          const url=new URL(location.href);
          url.searchParams.delete('candidate');url.searchParams.delete('online');
          history.replaceState(history.state,'',url);
        }
        savedThisSession++;
        form.reset();
        purchaseFlow.reset(shopView);
        photoAlbum.reset();
        setBrandChoice('');
        $('category').value = type;
        updateCatalogReference();
        resetPhotoPreview();
        $('photo-text').hidden = true;
        $('photo-candidates').replaceChildren();
        $('photo-candidates').hidden = true;
        $('photo-status').textContent = '';
        $('photo-session').textContent = tr(
          `${brand} ${model} を保存しました（今回 ${savedThisSession} 回）。`,
          `Saved ${brand} ${model} (${savedThisSession} this session).`
        );
        $('take-photo').textContent = tr('次の機材を撮る','Photograph the next item');
        if(previousWant&&!shopView){$('add-panel').open=false;}else $('take-photo').focus();
      }
    } catch {
      if(!committed){equipmentPhotos.discard(album?.created);
      if (purchase?.tag && purchase.tag !== previousWant?.record.tag && purchase.tag !== album?.refs.tag) equipmentPurchase.deleteTag(purchase.tag).catch(() => {});
      if (purchase) {
        temporaryModels.delete(key);
        const selectedKey=specKey(myView?"my":"candidate",type,key);
        const slot=specSelections.indexOf(selectedKey);
        if(slot>=0)specSelections[slot]="";
      }
      message = tr('登録できませんでした。ブラウザに保存できませんでした。','Not registered. The browser could not save it.');
      }else message=tr('機材は保存しました。画面を更新してください。','Equipment saved. Refresh to view it.');
    }
  }
  $('notice').textContent = message;
  if(myView&&!shopView){if(committed)showGearSaveConfirmation([entry]);else gearSaveError(message);}
  else render();
}
form.onsubmit=event=>{
  event.preventDefault();
  submitGear(event).catch(error=>{
    console.error('Gear registration failed',error);
    delete form.dataset.saving;
    photoButtons.forEach(button=>{button.disabled=false;});
    gearSaveError(tr('登録処理に失敗しました。画面を閉じずに入力内容を保持してください。','Registration failed. Keep this screen open to preserve your inputs.')+' ('+(error?.name||'Error')+')');
  });
};
// Verified ONKYO component-system models (FR DVD series and FR-N9).
// The model identity is stronger evidence than an incidental mention of speakers on a tag.
function categoryForKnownModel(brand,model) {
  const key=String(model||'').normalize('NFKC').toUpperCase().replace(/[‐‑‒–—−ー]/g,'-').replace(/\s+/g,'');
  return String(brand||'').toUpperCase()==='ONKYO'&&/^(?:(?:FR|X)-UN[79](?:-?D|\(D\))?|FR-N9|X-N[79])$/.test(key)?'compo':'';
}
function photoCandidates(text) {
  const normalized = text.normalize('NFKC').replace(/[‐‑‒–—−ー]/g, '-').replace(/\bLO\s*[-–]?\s*D\b/gi,'Lo-D').replace(/\bY[ \t]+AMAHA\b/gi,'YAMAHA').replace(/\bY[ \t]*A[ \t]*M[ \t]*A[ \t]*H[ \t]*A\b/gi,'YAMAHA');
  const uppercase = normalized.toUpperCase();
  const lines = uppercase.split('\n').map(line => line.trim()).filter(Boolean);
  const makerLine = normalized.match(/^(?:MANUFACTURER|BRAND|メーカー(?:名)?)[ \t]*:[ \t]*([^\n]+)$/im);
  const isTexasInstruments = /\bTEXAS[ \t]+INSTRUMENTS?\b/i.test(normalized) || /^\s*TI\s*$/im.test(normalized);
  const modelPattern = /\b(?:[A-Z]{1,10}\s*-\s*[A-Z]{0,5}\s*\d{1,8}|[A-Z]{2,8}\s*\d{2,8})[A-Z0-9]*(?:[-/][A-Z0-9]{1,8})?\b/g;
  const cleanModel = value => value.replace(/\s+/g,'').replace(/^(OPA\d+)I1D$/, '$1ID');
  const plausible = token => !/^(?:AC|DC|NO|SN|FAX|TEL|MAX|MIN)[-]?\d|^\w*\d{4}\/\d{1,2}$|^[A-Z]{1,3}\d+(?:HZ|KHZ|MHZ|MM|CM|V|W)$/i.test(token);
  const found = [], makers = [];
  lines.forEach((line,i) => {
    for (const brand of knownBrands) {
      const at = line.search(new RegExp('(?:^|[^A-Z0-9])'+brand.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:$|[^A-Z0-9])','i'));
      if (at >= 0) makers.push({brand,i,at});
    }
    for (const [alias,brand] of manufacturerAliases) {
      if (/[\u3000-\u9fff]/.test(alias) && line.includes(alias)) makers.push({brand,i,at:line.indexOf(alias)});
    }
    for (const match of line.matchAll(modelPattern)) {
      const token = cleanModel(match[0]);
      if (!plausible(token) && !data.some(item => item.name.toUpperCase() === token)) continue;
      const labeled = /(?:\bMODEL(?:\s+(?:NO\.?|NUMBER))?|型番|品番)\s*[:#]?\s*$/.test(line.slice(0,match.index)) ||
        (match.index === 0 && /(?:MODEL(?:\s+NO\.?)?|型番|品番)\s*[:#]?$/.test(lines[i-1] || ''));
      const record = data.find(item => {
        const name = item.name.toUpperCase();
        return token === name || (token.startsWith(name) && (item.package || '').toUpperCase().includes(token));
      });
      found.push({token,i,labeled,record});
    }
  });
  makers.sort((a,b) => a.i-b.i || a.at-b.at);
  const catalog = found.filter(item=>item.record);
  const catalogModels = catalog.filter(item=>!catalog.some(other=>other.record===item.record && other.token!==item.token && other.token.startsWith(item.token)));
  const ranked = found.map(item => {
    const near = makers.filter(m=>Math.abs(m.i-item.i)<=2).sort((a,b)=>Math.abs(a.i-item.i)-Math.abs(b.i-item.i)||a.i-b.i)[0];
    return {...item,brand:near?.brand,score:(item.labeled?7:0)+(near?6-Math.abs(near.i-item.i):0)+(item.record?8:0)};
  });
  // Keep the first product separate from later shelf labels.
  const first = ranked.find(item=>item.labeled || item.record || item.brand || /^[A-Z]+-[A-Z]*\d/.test(item.token));
  const primaryGroup = first ? ranked.filter(item=>item.i>=first.i && item.i<=first.i+2) : ranked;
  const best = [...primaryGroup].sort((a,b)=>b.score-a.score||a.i-b.i)[0];
  const catalogMakers = [...new Set(catalogModels.map(({record})=>record.brand).filter(Boolean))];
  const inferredMaker = catalogMakers.length===1&&!catalogMakers[0].includes('/')?catalogMakers[0]:'';
  const brand = isTexasInstruments?'Texas Instruments':best?.brand || (makers.length===1 && (!best || Math.abs(makers[0].i-best.i)<=2)?makers[0].brand:'') || inferredMaker || (makerLine && makers.length===0 ? makerLine[1].trim():'');
  const candidates = [...new Set([best?.token,...ranked.filter(item=>item.labeled||item.record||item.brand).map(item=>item.token)].filter(Boolean))].slice(0,5);
  const architecture = uppercase.match(/\b(JFET|MOSFET|CMOS|FET|BJT)\s*(?:入力|INPUT)/)?.[1]
    || uppercase.match(/\b(JFET|MOSFET|CMOS|FET|BJT)\b/)?.[1]
    || (isTexasInstruments && /(?:^|[\n|])\s*FET(?:A|ATZ)\b|TEXAS[ \t]+INSTRUMENTS?[^\n]*\bFETA\b/m.test(uppercase) ? 'FET' : '');
  const types = [
    ['compo',/(?:ミニ|システム|ステレオ|CD|MD|DVD|マイクロ)?コン[ポボ](?![ジシ]ット|ーネント)|MINI\s*(?:COMPONENT|SYSTEM)|(?:CD|MD|DVD)[\s/・＋+]*MD[\s/・＋+]*(?:チューナー?アンプ|TUNER\s*AMP)|(?:DVD|CD)\s*\/\s*MD\s*チューナー?アンプ/i],
    ['integrated',/プリメイ[ンソ]ア[ンソ]プ|INTEGRATED\s*AMP/i],
    ['power',/パワー\s*アンプ|POWER\s+AMP/i],['preamp',/プリアンプ|PRE[- ]?AMP/i],
    ['dvd',/(?:DVD|BLU[\s-]*RAY|ブルー?レイ|BD)\s*(?:ディスク\s*)?(?:プレ[ーイ][ヤイア][ーァ]?|プレ[ヤイ]ー?|PLAYER)/i],
    ['cd',/CD\s*(?:プレ[ーイ][ヤイア][ーァ]?|プレ[ヤイ]ー?|PLAYER)|CD\s+PLAYER/i],['lp',/レコード\s*(?:プレ[ーイ][ヤイア][ーァ]?|プレ[ヤイ]ー?)|ターンテーブル|TURNTABLE/i],
    ['speaker',/スピーカー(?!との|の接続|端子|出力|付属|なし|無し|欠品|別売)|LOUDSPEAKER/i],['dac',/D\/?A\s*コンバータ|DIGITAL[- ]TO[- ]ANALOG/i]
  ];
  const opamp = catalogModels.length>0 || /OP\s*アンプ|オペアンプ|\bOP(?:ERATIONAL)?[ -]+AMP(?:LIFIER)?\b/i.test(normalized);
  return {brand, model:best?.token||'', labeled:best?.labeled?best.token:'', candidates,
    trusted:Boolean(best && (best.labeled||best.record||best.brand) && brand), score:(best?.score||0)+(brand?5:0),
    candidateBrands:Object.fromEntries(ranked.filter(item=>item.brand).map(item=>[item.token,item.brand])), architecture, opamp, category:categoryForKnownModel(brand,best?.token)||(opamp?'opamp':types.find(([,pattern])=>pattern.test(text)||pattern.test(text.normalize('NFKC').replace(/[\s　]+/g,'')))?.[0]||'')};
}
async function readLabelCrop(worker, image, top, bottom) {
  if (!image.complete || !image.naturalWidth) await image.decode();
  const sourceHeight = Math.round(image.naturalHeight * (bottom - top));
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = Math.max(1, Math.min(1280, Math.round(sourceHeight * canvas.width / image.naturalWidth)));
  const context = canvas.getContext('2d', {willReadFrequently:true});
  context.drawImage(image, 0, Math.round(image.naturalHeight * top), image.naturalWidth, sourceHeight,
    0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  let darkest = 255, lightest = 0;
  for (let i = 0; i < pixels.data.length; i += 4) {
    const gray = Math.round(.299 * pixels.data[i] + .587 * pixels.data[i + 1] + .114 * pixels.data[i + 2]);
    pixels.data[i] = gray;
    darkest = Math.min(darkest, gray);
    lightest = Math.max(lightest, gray);
  }
  const range = Math.max(1, lightest - darkest);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const gray = (pixels.data[i] - darkest) * 255 / range;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = gray;
  }
  context.putImageData(pixels, 0, 0);
  const {data:scan} = await worker.recognize(canvas);
  return scan.text;
}
// Enlarge the colored store-label header and the product name beneath it.
// Match the printed white "ジャンク品" glyph pattern, not merely a green background.
function matchesJunkHeader(mask,w,h,r){
  if(!r||r.width/r.height<2.6||r.width/r.height>8||r.width<60||r.height<12)return false;
  const W=64,H=16,ref='9999977777777777777777788778978997799877777777777777777779999999999999968999998799999999999979999999998247999999200000001999999999999981037983218999999999970279999999400232379920000000199999999999995000197031899889999991001699999910000002992012221009999999999999961039936899304999999610019999970000000079201222100999999999999954847999999930143379997107999994002672007920000000099999999999981014999999983000000899974999999200899300792000000009999999999997100089995971000000049999999996900299910093100030000279999999999984029994056000058004836999993063159970039000001000007999999999997887993001814006800650089982003999993006900000000000799999999999205972000298920450183008971000299998000890040000040079999999999900230000289993029769300110000399999400399002000002007999999999991000000399999600899960000000499999810079900000000000799999999999400001699999980069998200002799999940029990000010000079999999999994225899999999116999985347999999997206999102444003007999999999999999999999999978999999999999999999997999999999999999999999';
  const cells=[];
  let mean=0;
  for(let y=1;y<H-1;y++)for(let x=2;x<W-2;x++){const v=Number(ref[y*W+x])/9;cells.push({x,y,v});mean+=v;}
  mean/=cells.length;let refVar=0;for(const c of cells){c.v-=mean;refVar+=c.v*c.v;}
  const clamp=(v,max)=>Math.max(0,Math.min(max-1,Math.floor(v)));
  let best=0;
  for(const left of [0,.035,.065,.095])for(const right of [0,.025,.05])for(const top of [0,.06,.12])for(const bottom of [0,.06,.12])for(const tilt of [-.14,-.07,0,.07,.14]){
    let sum=0,sq=0,cross=0;
    for(const c of cells){
      let value=0;
      for(const dy of [.25,.75])for(const dx of [.25,.75]){
        const nx=(c.x+dx)/W,ny=(c.y+dy)/H;
        const x=clamp(r.left+r.width*(left+nx*(1-left-right)),w);
        const y=clamp(r.top+r.height*(top+ny*(1-top-bottom)+tilt*(nx-.5)),h);
        value+=mask[y*w+x]*.25;
      }
      sum+=value;sq+=value*value;cross+=c.v*value;
    }
    const variance=sq-sum*sum/cells.length;
    if(variance>cells.length*.01){
      const score=cross/Math.sqrt(variance*refVar);
      if(score>best)best=score;
      if(best>=.80)return true;
    }
  }
  return false;
}
async function readTagHeading(worker,image,modelWorker,needHeading=true,priceTopRatio=null) {
  if (!image.complete || !image.naturalWidth) await image.decode();
  const source=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
  const w=source.width=Math.round(image.naturalWidth*scale),h=source.height=Math.round(image.naturalHeight*scale);
  const c=source.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0,w,h);
  const d=c.getImageData(0,0,w,h),row=new Uint32Array(h),mask=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const n=y*w+x,i=n*4,r=d.data[i],g=d.data[i+1],b=d.data[i+2];
    if(g>50&&g-r>22&&g-b>6&&g>r*1.2){mask[n]=1;row[y]++;}
  }
  const bands=[];
  let start=-1,last=-1;
  for(let y=0;y<h;y++)if(row[y]>w*.075){
    if(start<0||y-last>Math.max(2,h*.003)){if(start>=0)bands.push([start,last+1]);start=y;}
    last=y;
  }
  if(start>=0)bands.push([start,last+1]);
  const regions=[];
  for(const [top,bottom] of bands){
    const height=bottom-top;
    if(height<Math.max(5,h*.006)||height>h*.26)continue;
    let left=w,right=-1,area=0;
    for(let x=0;x<w;x++){
      let count=0;for(let y=top;y<bottom;y++)count+=mask[y*w+x];
      if(count>=height*.13){left=Math.min(left,x);right=Math.max(right,x);area+=count;}
    }
    const width=right-left+1;
    if(width<w*.12||width/height<2||width/height>14||area<width*height*.24)continue;
    regions.push({left,right,top,bottom,height,width,area});
  }
  regions.sort((a,b)=>b.area-a.area||a.top-b.top);
  const r=regions[0];
  const read=async (left,top,right,bottom,invert=false,engine=worker,contrast=2,verticalScale=1)=>{
    left=Math.max(0,Math.floor(left));top=Math.max(0,Math.floor(top));
    right=Math.min(w,Math.ceil(right));bottom=Math.min(h,Math.ceil(bottom));
    if(right-left<5||bottom-top<5)return {text:'',confidence:0};
    const canvas=document.createElement('canvas'),pad=16;
    const factor=Math.min(8,Math.max(1,1250/(right-left)));
    const dw=Math.round((right-left)*factor),dh=Math.round((bottom-top)*factor*verticalScale);
    canvas.width=dw+pad*2;canvas.height=dh+pad*2;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(source,left,top,right-left,bottom-top,pad,pad,dw,dh);
    const data=ctx.getImageData(pad,pad,dw,dh);
    for(let i=0;i<data.data.length;i+=4){
      let gray=.299*data.data[i]+.587*data.data[i+1]+.114*data.data[i+2];
      if(invert==='green'){
        const r=data.data[i],g=data.data[i+1],b=data.data[i+2];
        gray=(g-r>18&&g-b>3&&g>r*1.14)?255:0;
      }else if(invert==='black'){
        const r=data.data[i],g=data.data[i+1],b=data.data[i+2];
        if(g-r>9&&g-b>2)gray=255;
      }else if(invert)gray=255-gray;
      gray=Math.max(0,Math.min(255,(gray-105)*contrast+128));
      data.data[i]=data.data[i+1]=data.data[i+2]=gray;
    }
    ctx.putImageData(data,pad,pad);
    const {data:scan}=await engine.recognize(canvas);
    return {text:scan.text||'',confidence:scan.confidence||0};
  };
  const output={heading:'',categoryText:'',category:'',conditionText:'',conditionPrimary:'',modelReads:[],brandReads:[],junkHeader:matchesJunkHeader(mask,w,h,r)};
  if(r&&modelWorker){
    // On this label format, the model is to the right of the manufacturer,
    // beneath the colored header. Read the row and the narrower model zone separately.
    try{
      await modelWorker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-./ '});
      output.modelReads.push(await read(r.left-r.width*.03,r.bottom+r.height*.12,r.right+r.width*.03,r.bottom+r.height*1.65,false,modelWorker,1.05));
      await modelWorker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-./ '});
      output.modelReads.push(await read(r.left+r.width*.48,r.bottom+r.height*.40,r.right+r.width*.03,r.bottom+r.height*.95,false,modelWorker,1.1));
      output.modelReads.push(await read(r.left+r.width*.55,r.bottom+r.height*.40,r.right+r.width*.03,r.bottom+r.height*.95,false,modelWorker,1.3));
      // Extend to the lower part of the row: characters may sit much lower than the printed labels.
      // Remove the green form ink before recognizing black manufacturer and model text.
      output.brandReads.push(await read(r.left+r.width*.13,r.bottom+r.height*.61,r.left+r.width*.50,r.bottom+r.height*1.13,'black',modelWorker,2));
      output.modelReads.push({...await read(r.left+r.width*.57,r.bottom+r.height*.59,r.right+r.width*.015,r.bottom+r.height*1.13,'black',modelWorker,2),dedicated:true});
      await modelWorker.setParameters({tessedit_pageseg_mode:'11'});
      output.brandReads.push(await read(r.left+r.width*.13,r.bottom+r.height*.54,r.left+r.width*.52,r.bottom+r.height*1.24,'black',modelWorker,2));
      output.modelReads.push({...await read(r.left+r.width*.52,r.bottom+r.height*.54,r.right+r.width*.015,r.bottom+r.height*1.24,'black',modelWorker,2),dedicated:true});
      if(!output.brandReads.some(read=>photoCandidates(read.text).brand)){
        output.brandReads.push(await read(r.left+r.width*.07,r.bottom+r.height*.32,r.left+r.width*.53,r.bottom+r.height*1.35,false,modelWorker,1.15));
      }
      await modelWorker.setParameters({tessedit_pageseg_mode:'7'});
      if(!output.modelReads.slice(1).every(entry=>/[A-Z]+[-A-Z]*\d{2,}/i.test(entry.text)))output.modelReads.push(await read(r.left+r.width*.43,r.bottom+r.height*.45,r.right+r.width*.03,r.bottom+r.height*1.4,false,modelWorker,1.4));
    }catch(error){console.warn('Model row OCR failed',error);}
    finally{await modelWorker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}
  }
  if(worker&&needHeading){
    try{
      await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:''});
      if(r){
        const heading=await read(r.left,r.top,r.right+1,r.bottom,true);
        let headingText=heading.text;
        if(!/ジ[ャヤ][ンソ]ク|JUNK|中古|新品/i.test(headingText.replace(/\s/g,''))){
          const alternate=await read(r.left,r.top,r.right+1,r.bottom,'green',worker,1);
          headingText+='\n'+alternate.text;
        }
        await worker.setParameters({tessedit_pageseg_mode:'6'});
        const title=await read(r.left-r.width*.03,r.bottom-r.height*.06,r.right+r.width*.03,r.bottom+r.height*1.65);
        output.heading=headingText+'\n'+title.text;
        // Separate the centered item type from the product model and fault details.
        await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:''});
        const itemLine=await read(r.left+r.width*.13,r.bottom-r.height*.03,r.right-r.width*.04,r.bottom+r.height*.40,false,worker,1.3);
        const itemLine2=await read(r.left+r.width*.20,r.bottom-r.height*.015,r.right-r.width*.08,r.bottom+r.height*.48,false,worker,1.1);
        output.categoryText=[itemLine.text,itemLine2.text].join('\n');
        for(const line of [itemLine.text,itemLine2.text]){
          const category=photoCandidates(line).category;
          if(category){output.category=category;break;}
        }
        // Both dedicated item-name crops must contain CD before using a partial read.
        if(!output.category && [itemLine.text,itemLine2.text].every(line=>/^\s*(?:品名\s*)?CD(?:\s|[^A-Z0-9]|$)/i.test(line)) &&
          !/MD|DVD|レコーダ|アンプ|コンポ/i.test(output.categoryText))output.category='cd';
        output.heading+='\n'+output.categoryText;
      }else{
        await worker.setParameters({tessedit_pageseg_mode:'6'});
        output.heading=(await read(w*.08,h*.04,w*.92,h*.67)).text;
      }
    }catch(error){console.warn('Japanese heading OCR failed',error);}
    finally{await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}
  }
  // Read only the description/check area, not the large price or the fine-print footer.
  if(worker&&r){
    try{
      await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
      const top=r.bottom+r.width*.19;
      const estimatedBottom=r.bottom+r.width*.66;
      const bottom=Number.isFinite(priceTopRatio)&&priceTopRatio*h>top+r.width*.12
        ? Math.min(estimatedBottom,priceTopRatio*h-r.width*.012) : estimatedBottom;
      const symptomRead=await read(r.left-r.width*.025,top,r.right+r.width*.025,bottom,false,worker,1.5);
      output.conditionText=symptomRead.text.trim();
      output.conditionPrimary=symptomRead.text.trim();
      // Tall condensed Japanese printing is common just above the bold red price.
      // Read that line by itself with a corrected character aspect ratio.
      if(Number.isFinite(priceTopRatio)){
        const end=priceTopRatio*h;
        if(end>top+r.width*.12&&end<=h){
          await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:''});
          const lastLine=await read(r.left-r.width*.018,end-r.width*.104,r.right+r.width*.018,end-r.width*.007,false,worker,1.25,.55);
          await worker.setParameters({tessedit_pageseg_mode:'6'});
          const compressed=await read(r.left-r.width*.025,top,r.right+r.width*.025,bottom,false,worker,1.25,.66);
          const faultBand=await read(r.left-r.width*.018,Math.max(top,end-r.width*.27),r.right+r.width*.018,end-r.width*.015,false,worker,1.2,.85);
          // First description line often starts after the printed checkbox label.
          await worker.setParameters({tessedit_pageseg_mode:'7'});
          const firstNote=await read(r.left+r.width*.20,Math.max(top,end-r.width*.315),r.right+r.width*.02,end-r.width*.212,false,worker,1.15,.72);
          // The description is a multi-line block, not a single line. Keep its OCR verbatim.
          await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
          const allNotes=await read(r.left-r.width*.025,Math.max(r.bottom+r.width*.17,end-r.width*.47),r.right+r.width*.025,end-r.width*.003,'black',worker,1.2,1);
          const japaneseCount=value=>(value.match(/[一-龯ぁ-んァ-ヶ]/g)||[]).length;
          if(japaneseCount(allNotes.text)>=japaneseCount(output.conditionPrimary)*.75&&japaneseCount(allNotes.text)>=4)output.conditionPrimary=allNotes.text.trim();
          // Detect the actual printed lines using their dark ink, independent of the words they contain.
          const x0=Math.max(0,Math.floor(r.left-r.width*.01)),x1=Math.min(w,Math.ceil(r.right+r.width*.02));
          const y0=Math.max(0,Math.floor(Math.max(r.bottom+r.width*.20,end-r.width*.46))),y1=Math.min(h,Math.floor(end-r.width*.004));
          const inkThreshold=Math.max(3,(x1-x0)*.018);
          const bands=[];let start=-1,last=-1;
          for(let y=y0;y<y1;y++){
            let ink=0;
            for(let x=x0;x<x1;x++){
              const i=(y*w+x)*4,R=d.data[i],G=d.data[i+1],B=d.data[i+2];
              if(G-R>8&&G-B>2)continue;
              if(R>G+18&&R>B+14)continue;
              if(.299*R+.587*G+.114*B<115)ink++;
            }
            // Ignore horizontal form rules (very dense rows).
            if(ink>=inkThreshold&&ink<(x1-x0)*.60){
              if(start<0||y-last>Math.max(2,r.width*.007)){if(start>=0)bands.push([start,last+1]);start=y;}
              last=y;
            }
          }
          if(start>=0)bands.push([start,last+1]);
          const rowReads=[];
          await worker.setParameters({tessedit_pageseg_mode:'7'});
          for(const [a,b] of bands.filter(([a,b])=>b-a>=r.width*.012&&b-a<=r.width*.19).slice(0,7)){
            const pad=Math.max(3,r.width*.01);
            const row=await read(x0,a-pad,x1,b+pad,'black',worker,1.2,1);
            if(japaneseCount(row.text)>=4){
              const alt=await read(x0,a-pad,x1,b+pad,false,worker,1.2,.75);
              const quality=value=>japaneseCount(value.text)+value.confidence/7;
              rowReads.push(quality(alt)>quality(row)?alt.text.trim():row.text.trim());
            }
          }
          // Keep the stronger complete block, but retain individual lines for recovery.
          if(rowReads.length&&japaneseCount(rowReads.join('\n'))>japaneseCount(output.conditionPrimary)*1.10)output.conditionPrimary=rowReads.join('\n');
          output.conditionText=[output.conditionPrimary,allNotes.text,...rowReads,firstNote.text,lastLine.text,faultBand.text,compressed.text,output.conditionText].filter(Boolean).join('\n').trim();
          if(!equipmentPurchase.tagCondition(output.conditionText).notes){
            // If the block read failed, isolate the individual description lines.
            await worker.setParameters({tessedit_pageseg_mode:'7'});
            const row1=await read(r.left-r.width*.018,Math.max(top,end-r.width*.30),r.right+r.width*.018,end-r.width*.175,false,worker,1.2,.85);
            const row2=await read(r.left-r.width*.018,Math.max(top,end-r.width*.19),r.right+r.width*.018,end-r.width*.075,false,worker,1.15,.85);
            output.conditionText=[row1.text,row2.text,output.conditionText].filter(Boolean).join('\n').trim();
            if(!equipmentPurchase.tagCondition(output.conditionText).notes){
              // Short remarks (e.g. no power) start at the left, not centered.
              // Sweep overlapping crops above the red price with normal character height.
              for(const [upper,lower] of [[.25,.10],[.20,.065],[.32,.16]]){
                const short=await read(r.left-r.width*.04,Math.max(top,end-r.width*upper),r.left+r.width*.76,end-r.width*lower,false,worker,1.1,1.1);
                output.conditionText=[short.text,output.conditionText].filter(Boolean).join('\n').trim();
                if(equipmentPurchase.tagCondition(output.conditionText).notes)break;
              }
            }
          }
        }
      }
    }catch(error){console.warn('Condition OCR failed',error);}
    finally{await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}
  }
  if(output.junkHeader)output.heading+='\nジャンク品';
  return output;
}
async function readRedTagPrice(worker,image,diagnostics={}) {
  if (!image.complete || !image.naturalWidth) await image.decode();
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,2300/Math.max(image.naturalWidth,image.naturalHeight));
  const w=canvas.width=Math.round(image.naturalWidth*scale),h=canvas.height=Math.round(image.naturalHeight*scale);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h);
  // Locate the main green label header to exclude wood/metal and neighboring tags.
  const greenRows=new Uint32Array(h),greenMask=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const n=y*w+x,i=n*4,r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2];
    if(g>50&&g-r>22&&g-b>6&&g>r*1.2){greenMask[n]=1;greenRows[y]++;}
  }
  const greenBands=[];let gs=-1,gl=-1;
  for(let y=0;y<h;y++)if(greenRows[y]>w*.075){
    if(gs<0||y-gl>Math.max(2,h*.003)){if(gs>=0)greenBands.push([gs,gl+1]);gs=y;}
    gl=y;
  }
  if(gs>=0)greenBands.push([gs,gl+1]);
  const headers=[];
  for(const [top,bottom] of greenBands){
    const ht=bottom-top;if(ht<Math.max(5,h*.006)||ht>h*.26)continue;
    let left=w,right=-1,area=0;
    for(let x=0;x<w;x++){let count=0;for(let y=top;y<bottom;y++)count+=greenMask[y*w+x];if(count>=ht*.13){left=Math.min(left,x);right=Math.max(right,x);area+=count;}}
    const width=right-left+1;
    if(width>=w*.12&&width/ht>=2&&width/ht<=14&&area>=width*ht*.24)headers.push({top,bottom,left,right,width,area});
  }
  headers.sort((a,b)=>b.area-a.area);
  const header=headers[0];
  diagnostics.hasColoredHeader=Boolean(header);
  const xMin=header?Math.max(0,Math.floor(header.left+header.width*.10)):0;
  const xMax=header?Math.min(w,Math.ceil(header.right-header.width*.06)):w;
  const yMin=header?Math.max(0,Math.floor(header.bottom+header.width*.20)):0;
  const yMax=header?Math.min(h,Math.ceil(header.bottom+header.width*.98)):h;
  function findPriceRegions(strong){
  const mask=new Uint8Array(w*h),rows=new Uint32Array(h);
  // Keep dim red and thin antialiased strokes, not only bright red.
  for(let y=yMin;y<yMax;y++)for(let x=xMin;x<xMax;x++){
    const n=y*w+x,i=n*4,r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2];
    if(strong ? (r>100&&r-g>35&&r-b>30&&r>g*1.35&&r>b*1.25) : (r>55&&r-g>18&&r-b>15&&r>g*1.18&&r>b*1.12)){mask[n]=1;rows[y]++;}
  }
  const bands=[];
  let start=-1,last=-1;
  for(let y=0;y<h;y++)if(rows[y]>Math.max(2,w*.003)){
    if(start<0||y-last>Math.max(2,h*.002)){if(start>=0)bands.push([start,last+1]);start=y;}
    last=y;
  }
  if(start>=0)bands.push([start,last+1]);
  const regions=[];
  for(const [y0,y1] of bands){
    const height=y1-y0;
    if(height<Math.max(5,h*.003)||height>h*.35)continue;
    let x0=w,x1=-1,area=0;
    for(let x=0;x<w;x++){
      let count=0;for(let y=y0;y<y1;y++)count+=mask[y*w+x];
      if(count>=Math.max(1,height*.045)){x0=Math.min(x0,x);x1=Math.max(x1,x);area+=count;}
    }
    const width=x1-x0+1;
    if(width<height*1.35||width>height*12||area<width*height*.06||area>width*height*.85)continue;
    regions.push({x0,x1,y0,y1,height,width,area});
  }
  regions.sort((a,b)=>b.height-a.height||b.area-a.area);
  return regions;
  }
  let regions=findPriceRegions(true);
  if(!regions.length)regions=findPriceRegions(false);
  diagnostics.hasRedPrice=Boolean(regions.length);
  if(header&&regions.length)diagnostics.priceTopRatio=regions[0].y0/h;
  if(!regions.length)return null;
  // Extract each price in its own region, magnify, and straighten italic digits.
  function priceCrop(region,shear,threshold=0,tilt=0){
    const {x0,x1,y0,y1,height}=region;
    const m=Math.max(2,Math.round(height*.13)),left=Math.max(0,x0-m),top=Math.max(0,y0-m);
    const right=Math.min(w,x1+1+m),bottom=Math.min(h,y1+m);
    const raw=document.createElement('canvas');raw.width=right-left;raw.height=bottom-top;
    const rc=raw.getContext('2d'),out=rc.createImageData(raw.width,raw.height);
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const i=(y*w+x)*4,k=((y-top)*raw.width+x-left)*4;
      const r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2];
      const red=Math.max(0,r-(g+b)/2);
      const gray=Math.max(0,Math.min(255,255-(red-8)*3.0));
      out.data[k]=out.data[k+1]=out.data[k+2]=gray;out.data[k+3]=255;
    }
    rc.putImageData(out,0,0);
    const factor=Math.max(1,Math.min(10,125/height)),dw=Math.round(raw.width*factor),dh=Math.round(raw.height*factor);
    const pad=25+Math.ceil(Math.abs(shear)*dh);
    const crop=document.createElement('canvas');crop.width=dw+pad*2;crop.height=dh+40+Math.ceil(Math.abs(tilt)*dw);
    const c=crop.getContext('2d',{willReadFrequently:true});
    c.fillStyle='#fff';c.fillRect(0,0,crop.width,crop.height);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.setTransform(1,tilt,shear,1,pad-shear*dh/2,20+Math.max(0,-tilt*dw));
    c.drawImage(raw,0,0,dw,dh);
    c.resetTransform();
    if(threshold){
      const d=c.getImageData(0,0,crop.width,crop.height);
      for(let i=0;i<d.data.length;i+=4)d.data[i]=d.data[i+1]=d.data[i+2]=d.data[i]<threshold?0:255;
      c.putImageData(d,0,0);
    }
    return crop;
  }
  async function readRegion(region){
    const readings=[];
    for(const [shear,threshold,tilt,psm] of [[.32,0,0,'7'],[0,0,0,'7'],[.32,160,0,'7'],[.32,0,0,'13'],[0,0,0,'13'],[.32,160,0,'13'],[.18,180,-.07,'8'],[.32,0,-.07,'8'],[.32,180,-.07,'13'],[.32,215,-.07,'7']]){
      await worker.setParameters({tessedit_pageseg_mode:psm});
      const {data:scan}=await worker.recognize(priceCrop(region,shear,threshold,tilt));
      const value=scan.text.trim().replace(/\s/g,'').replace(/，/g,',');
      if(!/^(?:[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d{2,6})$/.test(value))continue;
      const price=Number(value.replace(/,/g,''));
      if(price<100||price>9999999||scan.confidence<5)continue;
      readings.push({price,confidence:scan.confidence,comma:value.includes(','),psm});
      if(readings.filter(r=>r.price===price&&r.confidence>=45).length>=2 && readings.some(r=>r.price===price&&r.confidence>=85))return {best:{price,confidence:Math.max(...readings.filter(r=>r.price===price).map(r=>r.confidence)),agreed:true},readings};
    }
    // A strong alternative segmentation can resolve a low-confidence italic price.
    const groups=[...new Set(readings.map(r=>r.price))].map(price=>({price,items:readings.filter(r=>r.price===price)}));
    const consensus=groups.find(g=>g.items.length>=3&&new Set(g.items.map(r=>r.psm)).size>=2&&g.items.some(r=>r.confidence>=70)&&!readings.some(r=>r.price!==g.price&&r.confidence>=65));
    if(consensus)return {best:{price:consensus.price,confidence:Math.max(...consensus.items.map(r=>r.confidence)),agreed:true,strongConsensus:true},readings};
    readings.sort((a,b)=>b.confidence-a.confidence);
    const best=readings[0];
    if(best&&best.confidence>=78&&(best.comma||best.confidence>=90)&&!readings.some(r=>r.price!==best.price&&r.confidence>=best.confidence-8))return {best,readings};
    return {best:null,readings};
  }
  try{
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789,'});
    const first=regions[0],primary=await readRegion(first),main=primary.best;
    // Larger, prominent red price wins only when reasonably unambiguous.
    const second=regions.find(r=>r!==first&&r.y0>first.y0&&r.y0-first.y1<Math.max(20,first.height*1.8)&&r.height>=first.height*.4&&r.height<=first.height*1.1);
    if(second){
      
      const secondary=await readRegion(second),base=secondary.best;
      if(main&&base&&Math.abs(main.price-base.price*1.1)<=1)return main.price;
      const pairs=[...new Set(primary.readings.flatMap(a=>secondary.readings.filter(b=>a.confidence>=45&&b.confidence>=45&&Math.abs(a.price-b.price*1.1)<=1).map(()=>a.price)))];
      if(pairs.length===1)return pairs[0];
      if(main?.agreed && (main.confidence>=85||main.strongConsensus) && first.height>=second.height*1.22)return main.price;
      return null;
    }
    if(main?.agreed&&(main.confidence>=85||main.strongConsensus)&&(!regions[1]||first.height>=regions[1].height*1.18))return main.price;
    return null;
  }finally{await worker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});}
}
function applyPhotoArchitecture() {
  const field = form.elements.spec0;
  if (type === 'opamp' && field && !field.value && detectedArchitecture) field.value = detectedArchitecture;
}

/* Temporary reference viewer: reads unsaved draft photos without changing their
   contents, crop settings or storage. Stay in the same form while dictating. */
function mountPhotoReference(){
  const style=document.createElement('style');
  style.textContent=`
    #ocr-reference-toggle{width:100%;border-color:#e4b689;background:#49331f;color:#ffe2c0;font-weight:700}
    #ocr-reference-panel{position:fixed;z-index:10000;box-sizing:border-box;display:grid;gap:5px;padding:7px;background:#211912;border:1px solid #d8a775;border-radius:10px;box-shadow:0 5px 20px #0009;transform:translateX(-50%);max-width:420px}
    #ocr-reference-toolbar{display:flex;gap:4px;align-items:center;justify-content:space-between}
    #ocr-reference-toolbar button{min-width:38px;min-height:40px;padding:4px 7px;font-size:16px;flex:none}
    #ocr-reference-counter{font-size:14px;white-space:nowrap;color:#f5d4ad}
    #ocr-reference-image-window{overflow:auto;overscroll-behavior:contain;touch-action:pan-x pan-y;background:#130f0d;border-radius:5px}
    #ocr-reference-image{display:block;max-width:none;object-fit:contain;user-select:none;-webkit-user-drag:none}
    #read-text{width:100%;min-height:6em;font-size:16px;resize:vertical}
    #ocr-apply{width:100%;margin-top:5px}
    #ocr-correction-status{margin:6px 0 0}
  `;
  document.head.append(style);
  const toggle=document.createElement('button');toggle.id='ocr-reference-toggle';toggle.type='button';toggle.hidden=true;
  toggle.textContent=tr('写真を見ながら入力','Edit while viewing photo');
  form.querySelector('.photo-review').after(toggle);
  const panel=document.createElement('aside');panel.id='ocr-reference-panel';panel.hidden=true;
  panel.setAttribute('aria-label',tr('入力中の参照写真','Photo reference while editing'));
  const bar=document.createElement('div');bar.id='ocr-reference-toolbar';
  const control=(label,aria,fn)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',aria);
    // Do not blur the active input when changing images or zoom during dictation.
    b.addEventListener('pointerdown',e=>e.preventDefault());b.onclick=fn;bar.append(b);return b;
  };
  let latest=null,active=null,url='',zoom=1,dismissed=false,frame=0,savedPhotos=[],savedOwner=null;
  const prev=control('‹',tr('前の写真','Previous photo'),()=>step(-1));
  const counter=document.createElement('span');counter.id='ocr-reference-counter';bar.append(counter);
  const next=control('›',tr('次の写真','Next photo'),()=>step(1));
  const minus=control('−',tr('写真を縮小','Zoom out'),()=>setZoom(zoom-.5));
  const plus=control('＋',tr('写真を拡大','Zoom in'),()=>setZoom(zoom+.5));
  control('×',tr('写真を閉じる','Close photo'),()=>close(true));
  const imageWindow=document.createElement('div');imageWindow.id='ocr-reference-image-window';
  const image=document.createElement('img');image.id='ocr-reference-image';image.alt=tr('参照写真','Reference photo');image.draggable=false;
  imageWindow.append(image);panel.append(bar,imageWindow);document.body.append(panel);
  function sources(){
    const drafts=photoAlbum.referencePhotos();
    const draftKeys=new Set(drafts.map(x=>x.key));
    const inherited=savedOwner&&activeWanted?.id===savedOwner?savedPhotos.filter(x=>!photoAlbum.removed(x.key)&&!draftKeys.has(x.key)):[];
    const photos=[...new Set([...inherited,...drafts].map(x=>x.file))];
    if(latest&&!photos.includes(latest))photos.push(latest);
    return photos;
  }
  function updateToggle(){toggle.hidden=!sources().length;}
  function updateSize(){
    if(panel.hidden)return;
    const v=window.visualViewport,w=v?.width||window.innerWidth,h=v?.height||window.innerHeight;
    panel.style.left=((v?.offsetLeft||0)+w/2)+'px';
    panel.style.top=((v?.offsetTop||0)+5)+'px';
    panel.style.width=Math.min(420,w-16)+'px';
    imageWindow.style.height=Math.max(72,Math.min(200,h*.34))+'px';
    image.style.width=(zoom*100)+'%';image.style.height=(zoom*parseFloat(imageWindow.style.height))+'px';
  }
  function editable(el){return el&&form.contains(el)&&el.matches('textarea:not([readonly]),input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=range]):not([readonly])')&&!el.disabled;}
  function layout(adjust=false){
    updateSize();if(!adjust||panel.hidden||frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;const target=document.activeElement;if(!editable(target)||panel.hidden)return;
      const r=target.getBoundingClientRect(),p=panel.getBoundingClientRect(),bottom=(window.visualViewport?.offsetTop||0)+(window.visualViewport?.height||window.innerHeight)-8;
      if(r.top<p.bottom+8)window.scrollBy(0,r.top-p.bottom-8);
      else if(r.bottom>bottom&&r.height<bottom-p.bottom-16)window.scrollBy(0,r.bottom-bottom);
    });
  }
  function setZoom(n){zoom=Math.min(4,Math.max(1,n));minus.disabled=zoom===1;plus.disabled=zoom===4;updateSize();}
  function show(file){
    const photos=sources();if(!photos.length){close(false);return;}
    if(!photos.includes(file))file=photos.at(-1);
    if(active!==file){if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);image.src=url;active=file;zoom=1;imageWindow.scrollTop=0;imageWindow.scrollLeft=0;}
    const index=photos.indexOf(file);counter.textContent=(index+1)+' / '+photos.length;
    prev.disabled=index===0;next.disabled=index===photos.length-1;
    panel.hidden=false;toggle.setAttribute('aria-expanded','true');setZoom(zoom);layout(true);
  }
  function step(direction){const photos=sources(),i=photos.indexOf(active);show(photos[Math.max(0,Math.min(photos.length-1,i+direction))]);}
  function close(manual){if(manual)dismissed=true;panel.hidden=true;toggle.setAttribute('aria-expanded','false');image.removeAttribute('src');if(url)URL.revokeObjectURL(url);url='';active=null;}
  toggle.setAttribute('aria-controls',panel.id);toggle.setAttribute('aria-expanded','false');
  toggle.onclick=()=>{if(!panel.hidden){close(true);return;}dismissed=false;show(latest||sources().at(-1));};
  function chooseFromGallery(event){
    const img=event.target.closest?.('img');if(!img||!draftPhotoGallery.contains(img))return;
    if(event.type==='keydown'&&!['Enter',' '].includes(event.key))return;
    event.preventDefault();const index=[...draftPhotoGallery.querySelectorAll('img')].indexOf(img);
    const file=photoAlbum.referencePhotos()[index]?.file;if(file){dismissed=false;latest=file;show(file);}
  }
  draftPhotoGallery.addEventListener('click',chooseFromGallery);draftPhotoGallery.addEventListener('keydown',chooseFromGallery);
  form.addEventListener('focusin',e=>{if(editable(e.target)&&sources().length&&!dismissed){if(!panel.hidden)layout(true);else if(window.innerWidth<=840)show(latest||sources().at(-1));}});
  form.addEventListener('reset',()=>{close(false);latest=null;savedPhotos=[];savedOwner=null;dismissed=false;queueMicrotask(updateToggle);});
  window.addEventListener('resize',()=>layout(true));window.visualViewport?.addEventListener('resize',()=>layout(true));window.visualViewport?.addEventListener('scroll',()=>layout(false));
  return {setLatest(file){latest=file;dismissed=false;close(false);updateToggle();},setSavedPhotos(entries,owner){savedPhotos=entries;savedOwner=owner;updateToggle();if(!panel.hidden)show(active);},refresh(){updateToggle();if(!panel.hidden)show(active);}};
}
function enableOcrCorrection(){
  const edit=$('read-text'),details=$('photo-text'),hint=$('photo-hint');
  edit.readOnly=false;edit.rows=5;
  $('photo-result-label').textContent=tr('OCR読み取り内容（修正可能）','OCR text (editable)');
  hint.textContent=tr('誤認識を修正して反映するか、メーカー・型番・価格・状態・故障内容の各登録欄を直接編集してください。iPhoneではキーボードのマイクで音声入力できます。','Correct the OCR text and apply it, or edit the registration fields directly. Use the iPhone keyboard microphone to dictate.');
  const apply=document.createElement('button');apply.type='button';apply.id='ocr-apply';
  apply.textContent=tr('OCR修正内容を登録欄に反映','Apply corrected OCR to registration');
  const status=document.createElement('p');status.id='ocr-correction-status';status.setAttribute('role','status');status.hidden=true;
  details.append(apply,status);edit.addEventListener('input',()=>{status.hidden=true;});
  apply.onclick=()=>{
    if(form.dataset.saving||$('take-photo').disabled)return;
    const value=edit.value.trim();if(!value)return;
    const r=photoCandidates(value),changed=[];
    if(r.brand){setBrandChoice(r.brand);changed.push(tr('メーカー','Manufacturer'));}
    if(r.model&&(r.trusted||r.labeled||r.candidates.length===1)){form.elements.model.value=r.model;form.elements.model.dispatchEvent(new Event('input',{bubbles:true}));changed.push(tr('型番','Model'));}
    if(r.category&&Object.hasOwn(categories,r.category)){$('category').value=r.category;$('category').onchange();changed.push(tr('機器の種類','Equipment type'));}
    const salePrice=(!/メーカー希望小売価格|標準小売価格|定価/.test(value)||/販売価格|店頭価格|値札価格/.test(value))?equipmentPurchase.tagPrice(value):null;
    if(salePrice!=null){$('purchase-price').value=salePrice;$('purchase-price').dispatchEvent(new Event('input',{bubbles:true}));changed.push(tr('価格','Price'));}
    const kind=equipmentPurchase.tagCondition(value).kind;
    if(kind&&kind!=='unknown'){$('purchase-condition').value=kind;$('purchase-condition').dispatchEvent(new Event('change',{bubbles:true}));changed.push(tr('状態','Condition'));}
    const note=equipmentPurchase.conditionDraft(value);
    if(note){$('purchase-notes').value=note;$('purchase-notes').dispatchEvent(new Event('input',{bubbles:true}));changed.push(tr('故障内容','Fault description'));}
    updateCatalogReference();status.hidden=false;status.textContent=changed.length?tr(changed.join('・')+' に反映しました。登録欄を確認してください。','Applied to '+changed.join(', ')+'. Review the registration fields.'):tr('反映できる項目が見つかりません。登録欄を直接修正してください。','No recognized fields to apply. Edit the registration fields directly.');
  };
  form.addEventListener('reset',()=>{edit.value='';status.hidden=true;details.open=false;});
}

let previewURL;
function resetPhotoPreview() {
  const thumbnail = $('photo-preview');
  if (previewURL) URL.revokeObjectURL(previewURL);
  previewURL = undefined;
  thumbnail.removeAttribute('src');
  thumbnail.hidden = true;
  detectedArchitecture = '';
  $('photo-architecture').hidden = true;
  photoReference?.setLatest(null);
}
let ocrWorker;
let englishWorker;
let ocrScript;
const photoButtons = [$('take-photo'), $('choose-photo'), $('enter-text'), $('clear-shop-scan'), $('remember'), $('temporary'), $('keep-candidate'), $('shop-to-equipment')].filter(Boolean);
const clearShopScan = $('clear-shop-scan');
if(clearShopScan && shopView){
  clearShopScan.hidden = false;
  clearShopScan.textContent = tr('↻ 読み取りをクリア','↻ Clear scan');
  clearShopScan.onclick = () => {
    if(form.dataset.saving || clearShopScan.disabled)return;
    // Disconnect the current draft from any saved record without editing or deleting it.
    clearWantConfirmation();
    activeWanted = undefined;
    form.reset();
    photoAlbum.reset();
    purchaseFlow.reset(true);
    resetPhotoPreview();
    $('camera').value = '';
    $('photo').value = '';
    setBrandChoice('');
    $('category').value = '';
    $('category').onchange();
    $('read-text').value = '';
    $('photo-text').open = false;
    $('photo-text').hidden = true;
    $('photo-candidates').replaceChildren();
    $('photo-candidates').hidden = true;
    $('photo-session').textContent = '';
    $('notice').textContent = '';
    $('photo-status').textContent = tr('クリアしました。販売タグを撮るか、写真を選んでください。','Cleared. Take or choose a new photo.');
    updateCatalogReference();
    $('take-photo').focus({preventScroll:true});
    $('add-panel').scrollIntoView({block:'start',behavior:'smooth'});
  };
}
$('take-photo').onclick = () => {
  revealRegistrationForm();
  $('camera').click();
};
$('choose-photo').onclick = () => {
  revealRegistrationForm();
  $('photo').click();
};
$('enter-text').onclick = () => {
  revealRegistrationForm();
  (brandChoice.value === otherBrand ? brandInput : brandChoice).focus();
};
function showPhotoPreview(file) {
  previewURL = URL.createObjectURL(file);
  const thumbnail = $('photo-preview');
  thumbnail.alt = tr('読み取りに使った写真','Photo used for recognition');
  thumbnail.src = previewURL;
  thumbnail.hidden = false;
  photoReference?.setLatest(file);
  return thumbnail;
}
// Determine tag orientation before *all* OCR passes, including the price and condition crops.
// The large green heading should be horizontal, with a band of red price digits below it.
function tagOrientationScores(pixels,w,h,allowBlue=false){
  const scores=[];
  for(let turn=0;turn<4;turn++){
    const W=turn%2?h:w,H=turn%2?w:h;
    const green=new Uint8Array(W*H),red=new Uint8Array(W*H),rows=new Uint32Array(H);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2];
      const X=turn===0?x:turn===1?h-1-y:turn===2?w-1-x:y;
      const Y=turn===0?y:turn===1?x:turn===2?h-1-y:w-1-x;
      const n=Y*W+X;
      if((g>50&&g-r>22&&g-b>6&&g>r*1.2)||(allowBlue&&b>65&&b-r>25&&b-g>12&&b>r*1.2)){green[n]=1;rows[Y]++;}
      if(r>75&&r-g>25&&r-b>22&&r>g*1.25&&r>b*1.18)red[n]=1;
    }
    let best=0,start=-1,last=-1;
    const bands=[];
    for(let y=0;y<H;y++)if(rows[y]>W*.075){
      if(start<0||y-last>Math.max(2,H*.004)){if(start>=0)bands.push([start,last+1]);start=y;}
      last=y;
    }
    if(start>=0)bands.push([start,last+1]);
    for(const [top,bottom] of bands){
      const ht=bottom-top;
      if(ht<4||ht>H*.30)continue;
      let left=W,right=-1,area=0;
      for(let x=0;x<W;x++){let n=0;for(let y=top;y<bottom;y++)n+=green[y*W+x];if(n>=ht*.13){left=Math.min(left,x);right=Math.max(right,x);area+=n;}}
      const width=right-left+1;
      if(width<W*.12||width/ht<2||width/ht>12||area<width*ht*.24)continue;
      // Look for a red price row in the expected region, rejecting a solid red background.
      const x0=Math.max(0,Math.floor(left+width*.10)),x1=Math.min(W,Math.ceil(right-width*.06));
      const y0=Math.max(0,Math.floor(bottom+width*.20)),y1=Math.min(H,Math.ceil(bottom+width*.98));
      let a=-1,z=-1;const redBands=[];
      for(let y=y0;y<y1;y++){
        let n=0;for(let x=x0;x<x1;x++)n+=red[y*W+x];
        if(n>=Math.max(2,width*.012)){if(a<0||y-z>2){if(a>=0)redBands.push([a,z+1]);a=y;}z=y;}
      }
      if(a>=0)redBands.push([a,z+1]);
      for(const [rt,rb] of redBands){
        const rh=rb-rt;if(rh<3||rh>width*.30)continue;
        let l=x1,r=x0-1,count=0;
        for(let x=x0;x<x1;x++){let n=0;for(let y=rt;y<rb;y++)n+=red[y*W+x];if(n){l=Math.min(l,x);r=Math.max(r,x);count+=n;}}
        const rw=r-l+1,fill=count/(rw*rh);
        if(rw<rh*1.3||rw>rh*12||rw<width*.12||fill<.08||fill>.85)continue;
        best=Math.max(best,area/(W*H)*Math.min(1,count/(width*width*.008)));
      }
    }
    scores.push({turn,score:best});
  }
  return scores.sort((a,b)=>b.score-a.score||a.turn-b.turn);
}
function rotatedLabelCanvas(image,turn,maxSize=1900){
  const factor=Math.min(1,maxSize/Math.max(image.naturalWidth,image.naturalHeight));
  const w=Math.max(1,Math.round(image.naturalWidth*factor)),h=Math.max(1,Math.round(image.naturalHeight*factor));
  const canvas=document.createElement('canvas');
  canvas.width=turn%2?h:w;canvas.height=turn%2?w:h;
  const ctx=canvas.getContext('2d');
  ctx.translate(canvas.width/2,canvas.height/2);
  ctx.rotate(turn*Math.PI/2);
  ctx.drawImage(image,-w/2,-h/2,w,h);
  return canvas;
}
function preferredTagTurn(image){
  const small=rotatedLabelCanvas(image,0,480),ctx=small.getContext('2d');
  const ranked=tagOrientationScores(ctx.getImageData(0,0,small.width,small.height).data,small.width,small.height,myView&&!shopView);
  return ranked[0].score>=.002&&ranked[0].score>ranked[1].score*1.3?ranked[0].turn:0;
}
function orientationReadScore(scan){
  const result=photoCandidates(scan.text||'');
  const text=(scan.text||'').normalize('NFKC').replace(/\s/g,'');
  const tagWords=[/ジ[ャヤ][ンソ]ク|JUNK/i,/型番|メーカー/,/プリメイン|アンプ|プレイヤ|コンポ|スピーカー/,/税込|本体価格|HARD.?OFF/i].filter(p=>p.test(text)).length;
  return (result.trusted?15:0)+(result.brand?9:0)+(result.category?6:0)+(result.model?2:0)+tagWords*5+(scan.confidence||0)/12;
}
// Locate the largest filled green header and estimate the slope of its top edge.
function greenHeaderGeometry(pixels,w,h,blue=false){
  const mask=new Uint8Array(w*h),queue=new Int32Array(w*h);
  for(let i=0;i<mask.length;i++){const r=pixels[i*4],g=pixels[i*4+1],b=pixels[i*4+2];if(blue?(b>65&&b-r>25&&b-g>12&&b>r*1.2):(g>50&&g-r>22&&g-b>5&&g>r*1.18))mask[i]=1;}
  let best=null;
  for(let n=0;n<mask.length;n++){
    if(!mask[n])continue;
    let head=0,tail=1,left=w,right=0,top=h,bottom=0;queue[0]=n;mask[n]=0;
    let tl,tr,bl,br;
    const edge=new Int32Array(w);edge.fill(h);
    while(head<tail){
      const i=queue[head++],x=i%w,y=Math.floor(i/w);
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);edge[x]=Math.min(edge[x],y);
      if(!tl||x+y<tl[0]+tl[1])tl=[x,y];
      if(!br||x+y>br[0]+br[1])br=[x,y];
      if(!tr||x-y>tr[0]-tr[1])tr=[x,y];
      if(!bl||x-y<bl[0]-bl[1])bl=[x,y];
      for(const j of [x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1])if(j>=0&&mask[j]){mask[j]=0;queue[tail++]=j;}
    }
    const width=right-left+1,height=bottom-top+1;
    if(width<Math.max(32,w*.15)||width/height<1.35||width/height>12||tail<Math.max(w*h*.003,width*height*.18))continue;
    if(best&&tail<=best.area)continue;
    const points=[];
    for(let x=Math.ceil(left+width*.15);x<=right-width*.15;x++)if(edge[x]<h)points.push([x,edge[x]]);
    if(points.length<width*.5)continue;
    // The median pairwise slope is robust to the white letters and small reflections.
    const slopes=[];
    const step=Math.max(1,Math.floor(points.length/30));
    for(let a=0;a<points.length;a+=step)for(let b=a+step;b<points.length;b+=step)
      if(points[b][0]-points[a][0]>width*.20)slopes.push((points[b][1]-points[a][1])/(points[b][0]-points[a][0]));
    if(!slopes.length)continue;
    slopes.sort((a,b)=>a-b);
    best={left,right,top,bottom,width,height,area:tail,corners:[tl,tr,br,bl],angle:Math.atan(slopes[Math.floor(slopes.length/2)])};
  }
  return best;
}
function headerOnCanvas(canvas){
  const scale=Math.min(1,480/Math.max(canvas.width,canvas.height));
  const small=document.createElement('canvas');
  small.width=Math.max(1,Math.round(canvas.width*scale));small.height=Math.max(1,Math.round(canvas.height*scale));
  const ctx=small.getContext('2d',{willReadFrequently:true});ctx.drawImage(canvas,0,0,small.width,small.height);
  const pixels=ctx.getImageData(0,0,small.width,small.height).data;
  const green=greenHeaderGeometry(pixels,small.width,small.height);
  const blue=myView&&!shopView?greenHeaderGeometry(pixels,small.width,small.height,true):null;
  const r=green||blue;
  return r?{...r,left:r.left/scale,right:r.right/scale,top:r.top/scale,bottom:r.bottom/scale,width:r.width/scale,height:r.height/scale,corners:r.corners.map(p=>p.map(v=>v/scale))}:null;
}
// Estimate the tag's plane from the rectangular green header. The perspective
// warp is used only for obvious trapezoids with a plausible extrapolated tag.
function tagProjection(corners){
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=corners;
  const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3;
  const dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3;
  const det=dx1*dy2-dx2*dy1;
  if(Math.abs(det)<1)return null;
  const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
  const a=x1-x0+g*x1,b=x3-x0+h*x3,d=y1-y0+g*y1,e=y3-y0+h*y3;
  return (u,v)=>{const q=1+g*u+h*v;return q>.25?[(a*u+b*v+x0)/q,(d*u+e*v+y0)/q]:null;};
}
function straightenTagPerspective(canvas,r){
  if(!r?.corners)return null;
  const [tl,tr,br,bl]=r.corners,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const top=dist(tl,tr),bottom=dist(bl,br),left=dist(tl,bl),right=dist(tr,br);
  if(top<80||bottom<top*.63||bottom>top*1.4||Math.min(left,right)<top*.09||Math.max(left,right)>top*.38)return null;
  if(Math.abs(left-right)<top*.025&&Math.abs(top-bottom)<top*.045&&Math.abs(r.angle)<.045)return null;
  const project=tagProjection(r.corners);if(!project)return null;
  const bounds=[-.05,1.05,-.22,6.55],probes=[[bounds[0],bounds[2]],[bounds[1],bounds[2]],[bounds[0],bounds[3]],[bounds[1],bounds[3]]].map(([u,v])=>project(u,v));
  if(probes.some(p=>!p||p[0]<-canvas.width*.18||p[0]>canvas.width*1.18||p[1]<-canvas.height*.18||p[1]>canvas.height*1.18))return null;
  const W=Math.min(1500,Math.max(800,Math.round(top*1.1))),H=Math.round(W*1.25);
  const input=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height);
  const out=document.createElement('canvas');out.width=W;out.height=H;
  const ctx=out.getContext('2d'),data=ctx.createImageData(W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const p=project(bounds[0]+x/W*(bounds[1]-bounds[0]),bounds[2]+y/H*(bounds[3]-bounds[2])),i=(y*W+x)*4;
    if(!p||p[0]<0||p[1]<0||p[0]>=canvas.width-1||p[1]>=canvas.height-1){data.data[i]=data.data[i+1]=data.data[i+2]=data.data[i+3]=255;continue;}
    const px=Math.floor(p[0]),py=Math.floor(p[1]),fx=p[0]-px,fy=p[1]-py,j=(py*canvas.width+px)*4;
    for(let c=0;c<3;c++)data.data[i+c]=(input.data[j+c]*(1-fx)+input.data[j+4+c]*fx)*(1-fy)+(input.data[j+canvas.width*4+c]*(1-fx)+input.data[j+canvas.width*4+4+c]*fx)*fy;
    data.data[i+3]=255;
  }
  ctx.putImageData(data,0,0);return out;
}
function prepareUprightTag(canvas){
  const header=headerOnCanvas(canvas);
  if(!header||Math.abs(header.angle)>.52)return null;
  let straight=canvas,changed=false;
  if(Math.abs(header.angle)>.045){
    const angle=-header.angle,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
    straight=document.createElement('canvas');
    straight.width=Math.ceil(canvas.width*c+canvas.height*s);straight.height=Math.ceil(canvas.height*c+canvas.width*s);
    const ctx=straight.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,straight.width,straight.height);
    ctx.translate(straight.width/2,straight.height/2);ctx.rotate(angle);ctx.drawImage(canvas,-canvas.width/2,-canvas.height/2);changed=true;
  }
  const r=headerOnCanvas(straight);
  const perspective=straightenTagPerspective(straight,r);
  if(perspective)return perspective;
  if(!r||Math.abs(r.angle)>.095)return changed?straight:null;
  // Include the full tag, with generous margins for trapezoidal perspective.
  const left=Math.max(0,Math.floor(r.left-r.width*.18)),right=Math.min(straight.width,Math.ceil(r.right+r.width*.18));
  const top=Math.max(0,Math.floor(r.top-r.width*.09)),bottom=Math.min(straight.height,Math.ceil(r.bottom+r.width*1.4));
  if(right-left<30||bottom-top<r.height*2)return changed?straight:null;
  const crop=document.createElement('canvas');crop.width=right-left;crop.height=bottom-top;
  crop.getContext('2d').drawImage(straight,left,top,crop.width,crop.height,0,0,crop.width,crop.height);
  return crop;
}
async function canvasToOcrImage(canvas){
  // A real, decoded PNG is used consistently for OCR and the dedicated field crops.
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG conversion failed')),'image/png'));
  const image=new Image(),url=URL.createObjectURL(blob);
  try{image.src=url;await image.decode();return {blob,image};}
  finally{URL.revokeObjectURL(url);}
}
// Recognize a store sale tag even when it was selected via normal MY GEAR photo entry.
function looksLikeStorePriceTag(raw,image){
  const t=String(raw||'').normalize('NFKC').replace(/\s/g,'');
  const tax=/税込|本体価格|税抜|税別/.test(t);
  const store=/HARD[・.\-]?OFF|ハードオフ|ジ[ャヤ][ンソ][クケ]品|JUNK品|中古品|販売価格|店頭価格/i.test(t);
  const currency=/¥\d|\d円/.test(t);
  const msrp=/メーカー希望小売価格|標準小売価格|定価/.test(t);
  if((tax&&(store||currency)&&(!msrp||store))||(store&&currency))return true;
  if(!image?.naturalWidth)return false;
  try{
    const small=rotatedLabelCanvas(image,0,480),ctx=small.getContext('2d');
    const ranked=tagOrientationScores(ctx.getImageData(0,0,small.width,small.height).data,small.width,small.height,true);
    return ranked[0].score>=.002&&ranked[0].score>ranked[1].score*1.3;
  }catch{return false;}
}
async function scanPhoto(event, role = 'label', autoPurchase = false) {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  const appendTag=myView&&!shopView&&role==='tag'&&['camera','photo'].includes(input.id)&&photoAlbum.hasPhoto('tag');
  const appendPhoto=myView&&!shopView&&(role==='label'||appendTag);
  const isMyRegistration=myView&&!shopView;
  const previousText=isMyRegistration&&photoAlbum.draftCount()?$('read-text').value.trim():'';
  if(myView&&!shopView&&(!photoAlbum.remainingDraftSlots()||(appendPhoto&&photoAlbum.selectedCount()>=6))){$('photo-status').textContent=tr('機材写真は6枚までです。登録してから次の機材を追加してください。','Up to six equipment photos. Save before adding another item.');input.value='';return;}
  photoButtons.forEach(button => { button.disabled = true; });
  photoAlbum.setLocked(true);
  resetPhotoPreview();
  let albumApplied=false;
  const keepLabelPhoto=()=>{if(!albumApplied){if(appendPhoto){if(!photoAlbum.addSelected(file))throw Error('photo limit');}else photoAlbum.set(role,file);if(role==='tag'&&!appendTag)purchaseFlow.setPhoto(file);albumApplied=true;}};
  if(!autoPurchase)keepLabelPhoto();
  const thumbnail = showPhotoPreview(file);
  $('photo-text').hidden = true;
  const hints = $('photo-candidates');
  hints.hidden = true;
  hints.replaceChildren();
  $('photo-status').textContent = tr('写真から文字を読み取っています…','Reading text from photo…');
  try {
    if(!window.Tesseract){ocrScript ||= new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
      script.onload = resolve;
      script.onerror = () => { ocrScript = undefined; script.remove(); reject(new Error('OCR load failed')); };
      document.head.append(script);
    });
    await ocrScript;}
    let fullImage=file,scanImage=thumbnail,uprightScanImage=null,turn=0,decoded=false,orientationCorrected=false;
    try {
      if(!thumbnail.complete||!thumbnail.naturalWidth)await thumbnail.decode();
      decoded=true;
      if(role==='tag')turn=preferredTagTurn(thumbnail);
      // Use the same decoded pixels for both full OCR and the dedicated crops.
      fullImage=(await canvasToOcrImage(rotatedLabelCanvas(thumbnail,turn))).blob;
    }catch(error){console.warn('Image preparation failed',error);}
    let scan,initialWorker;
    try {
      if (!ocrWorker) {
        ocrWorker = await window.Tesseract.createWorker(['jpn','eng']);
        await ocrWorker.setParameters({tessedit_pageseg_mode:'11'});
      }
      initialWorker=ocrWorker;
      ({data:scan}=await ocrWorker.recognize(fullImage));
    } catch(error) {
      console.warn('Japanese OCR unavailable; trying English OCR',error);
      if (!englishWorker) englishWorker=await window.Tesseract.createWorker('eng');
      await englishWorker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
      initialWorker=englishWorker;
      ({data:scan}=await englishWorker.recognize(fullImage));
    }
    // Uploaded item labels and purchase screenshots share a single entry point.
    if(autoPurchase&&looksLikePurchaseScreenshot(scan.text)){
      try{await ocrWorker?.terminate();}catch{}ocrWorker=undefined;
      try{await englishWorker?.terminate();}catch{}englishWorker=undefined;
      resetPhotoPreview();$('photo-status').textContent='';
      document.body.classList.add('purchase-handoff');purchaseFlow.selectMode(true);mountOnlinePurchase(activeWanted||null,scan.text,file);return;
    }
    keepLabelPhoto();
    // A small tag on the body can be missed by whole-image OCR. Retry its colored header area.
    const initialPhotoReads=[scan.text||''];
    if(isMyRegistration&&role==='label'&&decoded&&!looksLikeStorePriceTag(scan.text,thumbnail)){
      try{
        const source=rotatedLabelCanvas(thumbnail,0,2300),header=headerOnCanvas(source);
        if(header){
          const crop=prepareUprightTag(source);
          if(crop){
            $('photo-status').textContent=tr('値札・ラベルの部分を拡大して読み取っています…','Reading enlarged tag or label area…');
            const focused=await canvasToOcrImage(crop);
            const {data:read}=await initialWorker.recognize(focused.blob);
            if(read.text?.trim())initialPhotoReads.push(read.text);
            if(orientationReadScore(read)>orientationReadScore(scan))scan=read;
          }
        }
      }catch(error){console.warn('Focused label retry failed',error);}
    }
    // Keep the original photo in its existing album slot; promote only its OCR pipeline.
    if(myView&&!shopView&&role==='label'&&looksLikeStorePriceTag(initialPhotoReads.join('\n'),thumbnail)){
      role='tag';
      if(decoded)turn=preferredTagTurn(thumbnail);
    }
    // Retry alternate cardinal orientations only if the initial read is weak.
    if(role==='tag'&&decoded){
      const first=photoCandidates(scan.text||'');
      if(!first.trusted || !first.brand || (!first.category&&orientationReadScore(scan)<28)){
        $('photo-status').textContent=tr('写真の向きを確認しています…','Checking photo orientation…');
        const initialTurn=turn;
        let bestScore=orientationReadScore(scan);
        for(const alt of [1,3,2].map(n=>(initialTurn+n)%4)){
          try{
            const candidate=rotatedLabelCanvas(thumbnail,alt);
            const {blob}=await canvasToOcrImage(candidate);
            const {data:read}=await initialWorker.recognize(blob);
            const score=orientationReadScore(read);
            if(score>bestScore+3){scan=read;fullImage=blob;turn=alt;bestScore=score;}
          }catch(error){console.warn('Orientation retry failed',error);}
        }
      }
      try {
        const upright=rotatedLabelCanvas(thumbnail,turn,2300);
        const corrected=await canvasToOcrImage(upright);
        fullImage=corrected.blob;scanImage=corrected.image;uprightScanImage=corrected.image;
        if(turn){thumbnail.src=upright.toDataURL('image/jpeg',.94);orientationCorrected=true;}
        // Explicitly rerun OCR on the normalized PNG; don't retain a sideways or stale result.
        $('photo-status').textContent=tr('補正した写真から文字を読み直しています…','Reading the corrected photo…');
        await initialWorker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});
        const {data:uprightRead}=await initialWorker.recognize(corrected.blob);
        scan=uprightRead;
        const first=photoCandidates(scan.text||'');
        const header=headerOnCanvas(upright);
        if((header&&Math.abs(header.angle)>.045)||!first.trusted||!first.category){
          const prepared=prepareUprightTag(upright);
          if(prepared){
            const focused=await canvasToOcrImage(prepared);
            scanImage=focused.image;fullImage=focused.blob;
            await initialWorker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
            const {data:focusedRead}=await initialWorker.recognize(focused.blob);
            // Keep full-image text when better, but use the deskewed crop for field recognition.
            if(orientationReadScore(focusedRead)>=orientationReadScore(scan)-2)scan=focusedRead;
            await initialWorker.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:''});
          }
        }
      } catch(error){console.warn('Corrected image OCR failed',error);}
    }
    let result = photoCandidates(scan.text);
    const texts = [scan.text];
    let priceHint = null;
    const priceDiagnostics = {};
    let conditionText = '', conditionPrimary='', hardOffTag = false;
    const getEnglish = async () => {
      if (!englishWorker) englishWorker = await window.Tesseract.createWorker('eng');
      return englishWorker;
    };
    const consider = (text,prefer=false) => {
      if (!text.trim()) return;
      texts.push(text);
      const next = photoCandidates(text);
      if ((next.trusted && !result.trusted) || next.score>result.score || (prefer && next.trusted && next.model===result.model)) {
        result={...next,category:next.category||result.category,architecture:next.architecture||result.architecture};
      } else {
        result.category ||= next.category;
        if (next.model===result.model) result.architecture ||= next.architecture;
      }
    };
    if(isMyRegistration)for(const read of new Set(initialPhotoReads))if(read&&read!==scan.text)consider(read);
    if(role==='tag' || !result.trusted || !result.brand || (result.opamp && !result.architecture)){
      try{
        const worker=await getEnglish();
        $('photo-status').textContent=tr('メーカー・型番を再確認しています…','Checking manufacturer and model…');
        await worker.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
        const {data:english}=await worker.recognize(fullImage);
        consider(english.text,true);
        if(!result.trusted || !result.brand){
          await worker.setParameters({tessedit_pageseg_mode:'11'});
          consider(await readLabelCrop(worker,scanImage,0,.6));
          if(!result.trusted)consider(await readLabelCrop(worker,scanImage,.15,.7));
          if(isMyRegistration&&role==='label'&&(!result.trusted||!result.brand))consider(await readLabelCrop(worker,scanImage,.45,1));
        }
      }catch(error){console.warn('Additional label OCR failed',error);}
    }
    if(role==='tag'){
      try{
        $('photo-status').textContent=tr('値札の価格を読み取っています…','Reading the price…');
        priceHint=await readRedTagPrice(await getEnglish(),scanImage,priceDiagnostics);
      }catch(error){
        console.warn('Price OCR failed, retrying with another worker',error);
        try{
          if(englishWorker)await englishWorker.terminate();
          englishWorker=undefined;
          priceHint=await readRedTagPrice(await getEnglish(),scanImage,priceDiagnostics);
        }catch(retryError){console.warn('Price retry failed',retryError);}
      }
      if(!priceHint&&uprightScanImage&&uprightScanImage!==scanImage){
        try{
          const backup={};
          priceHint=await readRedTagPrice(await getEnglish(),uprightScanImage,backup);
          // The backup coordinates are not valid for the perspective-corrected crop.
          priceDiagnostics.hasRedPrice ||= backup.hasRedPrice;
          priceDiagnostics.hasColoredHeader ||= backup.hasColoredHeader;
        }catch(error){console.warn('Upright price fallback failed',error);}
      }
      if(priceHint && !$('purchase-price').value){
        $('purchase-price').value=priceHint;
        $('purchase-price').dispatchEvent(new Event('input',{bubbles:true}));
      }
    }
    if(role==='tag'){
      try{
        $('photo-status').textContent=tr('型番欄・機器の種類・状態を再確認しています…','Checking model area, type and condition…');
        const needHeading=true; // Dedicated item type line takes priority.
        let output=await readTagHeading(ocrWorker,scanImage,await getEnglish(),needHeading,priceDiagnostics.priceTopRatio);
        if(uprightScanImage&&uprightScanImage!==scanImage&&(!output.conditionText||!output.category||!output.modelReads.some(r=>photoCandidates(r.text).model))){
          try{
            const backup=await readTagHeading(ocrWorker,uprightScanImage,await getEnglish(),needHeading,null);
            output={...output,heading:[output.heading,backup.heading].filter(Boolean).join('\n'),category:output.category||backup.category,conditionText:output.conditionText||backup.conditionText,conditionPrimary:output.conditionPrimary||backup.conditionPrimary,junkHeader:output.junkHeader||backup.junkHeader,modelReads:output.modelReads.some(r=>photoCandidates(r.text).model)?output.modelReads:backup.modelReads,brandReads:[...output.brandReads,...backup.brandReads]};
          }catch(error){console.warn('Upright heading fallback failed',error);}
        }
        conditionText=output.conditionText || '';
        conditionPrimary=output.conditionPrimary||'';
        hardOffTag=output.junkHeader;
        if(output.heading.trim()){
          texts.push(output.heading);
          result.category = output.category || photoCandidates(output.heading).category || result.category;
        }
        const brandReads=output.brandReads||[];
        for(const read of brandReads)if(read.text.trim())texts.push(read.text);
        if(!result.brand){
          const recognized=brandReads.map(read=>({brand:photoCandidates(read.text).brand,confidence:read.confidence})).filter(a=>a.brand&&a.confidence>=45);
          const agreement=recognized.find(a=>recognized.filter(b=>b.brand===a.brand).length>=2);
          if(agreement||recognized.length&&recognized.every(a=>a.brand===recognized[0].brand))result.brand=(agreement||recognized[0]).brand;
        }
        const family=model=>model.match(/^([A-Z]+(?:[-/][A-Z]+)*[-/]?)\d{2,}[A-Z0-9]*$/i)?.[1]?.toUpperCase();
        const compatible=(a,b)=>a&&b&&(a===b||(family(a)&&family(a)===family(b)&&Math.abs(a.length-b.length)<=1));
        const numericPrefix=result.trusted&&result.model?.match(/^([A-Z]+(?:[-/][A-Z]+)*[-/]?)(\d{2,})$/i);
        const repairNumericModel=model=>{
          if(!numericPrefix||!model)return model;
          const prefix=numericPrefix[1].toUpperCase(),upper=model.toUpperCase();
          if(!upper.startsWith(prefix))return model;
          const suffix=upper.slice(prefix.length);
          if(suffix.length!==numericPrefix[2].length||!/\d/.test(suffix)||!/^[0-9OBISGZL]+$/.test(suffix))return model;
          const fixed=suffix.replace(/[OBISGZL]/g,ch=>({O:'0',B:'8',I:'1',S:'5',G:'6',Z:'2',L:'1'})[ch]);
          return prefix+fixed;
        };
        const rawLocal=output.modelReads.map(read=>{
          if(read.text.trim())texts.push(read.text);
          const parsed=photoCandidates(read.text);
          const model=repairNumericModel(parsed.model);
          const standalone=Boolean(parsed.model && read.text.trim().replace(/^[\s.,;:'"-]+|[\s.,;:'"]+$/g,'').replace(/\s+/g,'').toUpperCase()===parsed.model.toUpperCase());
          return {...read,...parsed,model,standalone,normalizedGuess:model!==parsed.model};
        });
        const directPrefix=model=>model?.match(/^[A-Z]+-/i)?.[0]?.toUpperCase();
        const rowBrand=rawLocal[0]?.brand;
        const local=rawLocal.filter(read=>read.model&&(read.confidence>=35||read.standalone)&&(!read.brand||!result.brand||read.brand===result.brand)&&(!result.model||!result.trusted||compatible(read.model,result.model)||(read.standalone&&rowBrand===result.brand&&directPrefix(read.model)&&directPrefix(read.model)===directPrefix(result.model))));
        const allPasses=texts.map(text=>photoCandidates(text)).filter(item=>item.model&&item.brand===result.brand&&compatible(item.model,result.model));
        const alternativeModels=[...new Set([...local.map(r=>r.model),...allPasses.map(r=>r.model),...result.candidates])];
        const precise=rawLocal.filter(r=>r.dedicated&&r.standalone&&!r.normalizedGuess&&r.model&&r.confidence>=45&&/^[A-Z]{1,10}-[A-Z]*\d{2,}[A-Z0-9/-]*$/i.test(r.model));
        const dedicatedAgreement=precise.find(r=>precise.filter(other=>other.model===r.model).length>=2);
        const agreed=dedicatedAgreement||local.find(r=>!r.normalizedGuess&&((r.confidence>=55&&local.filter(other=>!other.normalizedGuess&&other.model===r.model).length>=2)||(r.standalone&&local.filter(other=>other.standalone&&!other.normalizedGuess&&other.model===r.model).length>=2)));
        if(agreed && (result.trusted||result.brand||agreed.standalone)){
          result.model=agreed.model;
          result.modelConfirmed=true;
          result.candidateBrands[agreed.model]=result.brand;
        }
        if(!result.model){
          const strong=local.filter(r=>r.standalone&&!r.normalizedGuess&&r.confidence>=65&&/^[A-Z]{1,10}-[A-Z]*\d{2,}[A-Z0-9/-]*$/i.test(r.model));
          if(strong.length&&strong.every(r=>r.model===strong[0].model)){
            result.model=strong[0].model;
            result.candidateBrands[result.model]=result.brand;
          }
        }
        for(const model of alternativeModels)if(compatible(model,result.model)&&!result.candidateBrands[model])result.candidateBrands[model]=result.brand;
        result.modelConflict=!result.modelConfirmed&&alternativeModels.some(model=>model!==result.model&&(compatible(model,result.model)||local.some(read=>read.model===model&&read.standalone)));
        result.candidates=[...new Set(result.modelConflict?[...local.map(r=>r.model),result.model,...alternativeModels]:[result.model,...alternativeModels])].filter(model=>model&&(!result.modelConfirmed||model===result.model||(!compatible(model,result.model)&&directPrefix(model)!==directPrefix(result.model)&&!(dedicatedAgreement&&!result.trusted)))).slice(0,6);
      }catch(error){console.warn('Tag heading OCR failed',error);}
    }
    if (!result.brand && result.model) {
      const evidence=texts.map(text=>photoCandidates(text));
      const exact=[...new Set(evidence.filter(item=>item.model===result.model&&item.brand).map(item=>item.brand))];
      const known=[...new Set(evidence.filter(item=>item.brand&&!item.model).map(item=>item.brand))];
      if(exact.length===1)result.brand=exact[0];
      else if(/^A-S\d{3,4}[A-Z]?$/i.test(result.model)){
        result.brand='Yamaha';
        result.brandInferred=true;
      }else if(known.length===1)result.brand=known[0];
    }
    scan.text=texts.map(text=>text.trim()).filter(Boolean).join('\n\n');
    if(conditionText)scan.text+='\n\n'+tr('状態欄の読み取り：','Condition area OCR:')+'\n'+conditionText;
    if(priceHint) scan.text += '\n'+tr('赤字価格の読み取り：¥','Detected red price: ¥')+priceHint.toLocaleString('en-US');
    $('read-text').value = [previousText,scan.text.trim()].filter(Boolean).join('\n\n');
    // Do not let a failed red-price read fall back to a model number or a single uncertain text scan.
    const textPrices=texts.map(text=>equipmentPurchase.tagPrice(text)).filter(value=>value!==null);
    const modelDigits=Number(result.model?.match(/\d+$/)?.[0]);
    const textualPrice=!priceDiagnostics.hasColoredHeader&&!priceDiagnostics.hasRedPrice
      ? textPrices.find(value=>value!==modelDigits&&textPrices.filter(other=>other===value).length>=2) : undefined;
    // In MY GEAR, two explicitly tax-inclusive OCR readings may rescue a failed red-price OCR.
    // Never infer a price from a standalone model number or from the original MSRP.
    const explicitTaxPrices=myView&&!shopView&&role==='tag'?texts.filter(t=>/税込/.test(t.normalize('NFKC').replace(/\s/g,''))).map(t=>equipmentPurchase.tagPrice(t)).filter(v=>v!==null&&v!==modelDigits):[];
    const confirmedTaxPrice=explicitTaxPrices.length>=2&&explicitTaxPrices.every(v=>v===explicitTaxPrices[0])?explicitTaxPrices[0]:undefined;
    purchaseFlow.setText(scan.text, role==='tag' ? (priceHint ?? confirmedTaxPrice ?? textualPrice ?? '') : null, conditionText, hardOffTag, conditionPrimary);
    detectedArchitecture = result.architecture;
    $('photo-architecture').hidden = !detectedArchitecture;
    $('photo-architecture').textContent = tr('読み取った入力方式：','Detected input architecture: ') + detectedArchitecture;
    // Run again after the dedicated model-row OCR, which can correct the earlier model.
    const knownCategory=categoryForKnownModel(result.brand,result.model);
    if(knownCategory&&!result.modelConflict)result.category=knownCategory;
    if (!result.category && result.brand && result.model) {
      if ((result.brand==='Sansui' && /^AU[-A]/i.test(result.model)) || (result.brand==='Yamaha' && /^A-S\d/i.test(result.model)) || (result.brand==='DENON' && /^PMA-/i.test(result.model)) || (result.brand==='Pioneer' && /^SA-\d{3,5}[A-Z]*$/i.test(result.model))) result.category='integrated';
    }
    if (myView && !type && result.category) {
      $('category').value = result.category;
      $('category').onchange();
    }
    applyPhotoArchitecture();
    if (result.brand && !brandChoice.value) setBrandChoice(result.brand);
    const keepExistingModel=isMyRegistration&&Boolean(form.elements.model.value.trim());
    const differentModel=keepExistingModel&&result.model&&result.trusted&&form.elements.model.value.trim().toUpperCase()!==result.model.toUpperCase();
    if(result.modelConflict&&!keepExistingModel)form.elements.model.value='';
    else if (!form.elements.model.value || (result.modelConfirmed&&!keepExistingModel)) form.elements.model.value = result.trusted || result.modelConfirmed || (result.model && result.candidates.length<=1) ? result.model : (result.candidates.length === 1 ? result.candidates[0] : '');
    const alternatives = result.candidates.filter(candidate => candidate !== form.elements.model.value);
    for (const candidate of alternatives) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = [result.candidateBrands[candidate],candidate].filter(Boolean).join(' ');
      if(result.modelConflict)button.classList.add('model-choice');
      button.onclick = () => {
        if(result.candidateBrands[candidate])setBrandChoice(result.candidateBrands[candidate]);
        form.elements.model.value = candidate;
        const selectedCategory=categoryForKnownModel(brandInput.value,candidate);
        if(myView&&selectedCategory&&(!type||type===result.category)&&type!==selectedCategory){$('category').value=selectedCategory;$('category').onchange();}
        result.modelConflict=false;
        hints.hidden=true;
        $('photo-status').textContent = tr('型番を '+candidate+' に確定しました。','Model selected: '+candidate+'.')+(role==='tag'&&!$('purchase-notes').value.trim()?tr(' 故障内容は未認識です。写真またはOCR原文をご確認ください。',' Fault description not recognized; check the photo or OCR text.'):'');
        updateCatalogReference();
      };
      hints.append(button);
    }
    updateCatalogReference();
    hints.hidden = !alternatives.length;
    $('photo-text').hidden = !$('read-text').value;
    photoReference?.refresh();
    const missing=[];
    if(!brandInput.value.trim())missing.push(tr('メーカー','Manufacturer'));
    if(!form.elements.model.value.trim())missing.push(tr('型番','Model'));
    if(role==='tag'&&!$('purchase-price').value)missing.push(tr('価格','Price'));
    if(role==='tag'&&!$('category').value)missing.push(tr('機器の種類','Equipment type'));
    if(role==='tag'&&$('purchase-condition').value==='unknown')missing.push(tr('状態','Condition'));
    if(role==='tag'&&$('purchase-condition').value==='junk'&&!$('purchase-notes').value.trim())missing.push(tr('故障内容','Fault description'));
    const detected=(isMyRegistration?tr('OCR完了：','OCR complete: '):'')+(orientationCorrected?tr('写真の向きを自動補正しました。','Photo orientation corrected. '):'')+(result.brandInferred?tr('メーカーは型番から推定しました。','Manufacturer inferred from the model. '):'');
    $('photo-status').textContent = result.modelConflict||differentModel
      ? detected+(keepExistingModel?tr('型番の読み取り結果に違いがあります。入力済みの型番を保持しています。候補を確認してください。','Model readings differ. The existing model is retained; review the candidates.'):tr('型番の読み取り結果に違いがあります。型番欄は空欄にしています。正しい候補をタップしてください。','Model readings differ. Check the photo and choose the correct candidate.'))
      : missing.length ? detected+tr('未認識：'+missing.join('・')+'。写真を見ながら入力してください。','Not recognized: '+missing.join(', ')+'. Check the photo and enter these fields.')
      : detected+tr('写真と照らし合わせて、メーカー・型番・価格・状態を確認してください。','Check the manufacturer, model, price and condition against the photo.');
  } catch {
    keepLabelPhoto();
    try { await ocrWorker?.terminate(); } catch {}
    ocrWorker = undefined;
    try { await englishWorker?.terminate(); } catch {}
    englishWorker = undefined;
    if(previousText){$('read-text').value=previousText;$('photo-text').hidden=false;}
    $('photo-status').textContent = isMyRegistration?tr('OCRを実行しましたが、この写真は読み取れませんでした。ラベルや値札を近くから撮り直してください。','OCR was attempted but this photo could not be read. Try a close-up of the label or price tag.'):tr('読み取れませんでした。ラベルを撮り直すか、メーカーと型番を入力してください。','Could not read the label. Try another photo or enter the manufacturer and model.');
  } finally {
    photoButtons.forEach(button => { button.disabled = false; });
    photoAlbum.setLocked(false);
    if(myView&&!shopView&&!$('online-purchase-import')&&photoAlbum.draftCount())$('photo-status').textContent+=' '+tr('登録予定の写真：'+photoAlbum.draftCount()+' / 6枚。','Photos to save: '+photoAlbum.draftCount()+' / 6.');
    input.value = '';
  }
}
$('camera').onchange = event => scanPhoto(event,purchaseFlow.enabled() ? 'tag' : 'label');
$('photo').onchange = event => scanPhoto(event,purchaseFlow.enabled() ? 'tag' : 'label',myView&&!shopView&&!purchaseFlow.enabled());
render();
const shopMapPanel=$('shop-map-panel');
let leaflet, shopMap, shopMarkers, shopMapRun=0, shopMapPhotos=[];
function loadShopMap(){
  if(!leaflet){
    leaflet=new Promise((resolve,reject)=>{
      const base='https://unpkg.com/leaflet@1.9.4/dist/leaflet';
      const css=document.createElement('link');
      css.rel='stylesheet';css.href=base+'.css';
      document.head.append(css);
      const script=document.createElement('script');
      script.src=base+'.js';
      script.onload=()=>resolve(window.L);
      script.onerror=()=>{script.remove();css.remove();reject(new Error('Map unavailable'));};
      document.head.append(script);
    }).catch(error=>{leaflet=undefined;throw error;});
  }
  return leaflet;
}
async function renderShopMap(){
  const run=++shopMapRun, status=$('shop-map-status'), container=$('shop-map');
  const pins=wanted.filter(({record})=>Number.isFinite(record.location?.lat)&&Number.isFinite(record.location?.lng));
  if(!pins.length){
    container.hidden=true;
    status.textContent=tr('現在地を記録して保存すると、ここに表示されます。','Save an item with its location to show it here.');
    return;
  }
  status.textContent=tr('地図を読み込み中…','Loading map…');
  try{
    const L=await loadShopMap();
    if(run!==shopMapRun||!shopMapPanel.open)return;
    container.hidden=false;
    if(!shopMap){
      shopMap=L.map(container).setView([36.1,138.1],5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(shopMap);
      shopMarkers=L.layerGroup().addTo(shopMap);
    }
    shopMarkers.clearLayers();
    shopMapPhotos.forEach(url=>URL.revokeObjectURL(url));
    shopMapPhotos=[];
    for(const item of pins){
      const location=item.record.location, image=document.createElement('span');
      image.textContent='●';
      const marker=L.marker([location.lat,location.lng],{
        icon:L.divIcon({className:'shop-map-marker',html:image,iconSize:[48,44],iconAnchor:[24,42]}),
        title:item.brand+' '+item.model
      }).addTo(shopMarkers);
      const popup=document.createElement('div');
      const description=document.createElement('p');
      description.textContent=[item.brand+' '+item.model,item.record.shop,item.record.price?new Intl.NumberFormat().format(item.record.price)+' 円':''].filter(Boolean).join(' · ');
      const button=document.createElement('button');
      button.type='button';button.textContent=tr('記録を開く','Open record');
      button.onclick=()=>openWanted(item);
      popup.append(description,button);
      marker.bindPopup(popup);
      if(item.record.tag)equipmentPurchase.readTag(item.record.tag).then(blob=>{
        if(!blob||run!==shopMapRun)return;
        const photo=document.createElement('img');
        photo.alt=tr('値札','Sale tag');photo.src=URL.createObjectURL(blob);
        shopMapPhotos.push(photo.src);
        image.replaceChildren(photo);
      }).catch(()=>{});
    }
    shopMap.invalidateSize();
    shopMap.fitBounds(pins.map(({record})=>[record.location.lat,record.location.lng]),{padding:[35,35],maxZoom:12});
    status.textContent='';
  }catch{
    if(run===shopMapRun)status.textContent=tr('地図を読み込めませんでした。保存した記録は一覧で確認できます。','Could not load the map. Your saved records are still in the list.');
  }
}
if(shopView&&shopMapPanel){
  shopMapPanel.hidden=false;
  $('shop-map-title').textContent=tr('地図で見る','View on map');
  shopMapPanel.addEventListener('toggle',()=>{if(shopMapPanel.open)renderShopMap();});
}
renderWanted();

let onlinePurchaseReview,onlinePurchaseCleanup;
function onlineProductURL(value){
  try{
    const raw=String(value||'').trim();
    const links=[...raw.matchAll(/https:\/\/(?:(?:auctions|page\.auctions)\.yahoo\.co\.jp\/(?:jp\/)?auction\/[a-z0-9]{6,}|jp\.mercari\.com\/item\/m\d+)\/?/gi)].map(m=>m[0]);
    if(new Set(links).size!==1)return null;
    const u=new URL(links[0]);
    if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
    if(['auctions.yahoo.co.jp','page.auctions.yahoo.co.jp'].includes(u.hostname)&&/^\/(?:jp\/)?auction\/[a-z0-9]{6,}\/?$/i.test(u.pathname))
      return {url:u.origin+u.pathname.replace(/\/$/,''),source:'Yahoo!オークション'};
    if(u.hostname==='jp.mercari.com'&&/^\/item\/m\d+\/?$/i.test(u.pathname))
      return {url:u.origin+u.pathname.replace(/\/$/,''),source:'メルカリ'};
  }catch{}
  return null;
}
function onlinePurchaseFields(raw,source){
  const text=String(raw||'').normalize('NFKC').replace(/\r/g,'').replace(/(\d)\s*,\s*(?=\d)/g,'$1,').replace(/(\d{1,3})[\s.]+(\d{3})(?=\s*(?:円|\(税込\)))/g,'$1,$2').replace(/([\u3040-\u30ff\u3400-\u9fff])[ \t]+(?=[\u3040-\u30ff\u3400-\u9fff])/g,'$1').slice(0,60000);
  const amount='(?:¥\\s*)?([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,9})(?:\\s*円)?';
  function collect(labels){
    const pattern=new RegExp('(?:'+labels+')\\s*[:：]?\\s*'+amount,'g');
    return [...new Set([...text.matchAll(pattern)].map(m=>Number(m[1].replaceAll(',',''))).filter(n=>Number.isSafeInteger(n)&&n>=0))];
  }
  // Yahoo! Auctions' iPhone result summary lists the start price and
  // bid increment before the final amount. The "で落札" amount is decisive.
  const soldAmounts=[...new Set([...text.matchAll(/(?<![\d,.])([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,9})\s*円\s*(?:\(\s*税\s*込\s*\))?\s*で\s*落\s*札\s*(?:され|し)/g)].map(m=>Number(m[1].replaceAll(',',''))).filter(n=>n>0))];
  const amounts=soldAmounts.length?soldAmounts:collect('落札価格|落札金額|商品代金|商品価格|購入価格|購入金額|販売価格|商品金額');
  // A completed auction's current price and final result should agree. Refuse a partial OCR value (e.g. 850 vs 14,850).
  if(source==='Yahoo!オークション'&&/落札|オークション結果/.test(text)&&amounts.length===1){
    const current=collect('現在(?:価格)?').filter(n=>n>0);
    if(current.some(n=>n!==amounts[0]))amounts.push(...current.filter(n=>n!==amounts[0]));
  }
  // A generic page price is not evidence that the listing was purchased.
  // Mercari sold-out pages may show one unlabelled price.
  if(!amounts.length&&source==='メルカリ'&&/売り切れ|SOLD\s*OUT|取引完了|購入済み/i.test(text)){
    const prices=[...new Set([...text.matchAll(/(?:¥\s*([0-9,]+)|([0-9,]+)\s*円)/g)].map(m=>Number((m[1]||m[2]).replaceAll(',',''))).filter(n=>n>0))];
    if(prices.length===1)amounts.push(prices[0]);
  }
  const ship=collect('送料(?:金額)?|配送料');
  if(/送料無料|送料込み|送料出品者負担/.test(text))ship.push(0);
  const dateMatch=text.match(/(?:購入日(?:時)?|落札日(?:時)?|取引成立日)\s*[:：]?\s*(20\d{2})[年/.-](\d{1,2})[月/.-](\d{1,2})日?/);
  let date='';
  if(dateMatch){const [,y,m,d]=dateMatch;const dt=new Date(Number(y),Number(m)-1,Number(d));if(dt.getFullYear()===Number(y)&&dt.getMonth()===Number(m)-1&&dt.getDate()===Number(d)&&dt<=new Date())date=[y,m.padStart(2,'0'),d.padStart(2,'0')].join('-');}
  const kind=/ジャンク品|ジャンク(?:扱い)?|JUNK/i.test(text)?'junk':/中古品|中古|USED|傷や汚れあり|現状品/i.test(text)?'used':/未使用|新品/.test(text)?'new':'unknown';
  // Only accept labelled physical measurements, never infer from a photo.
  const dimensions=['幅','高さ','奥行(?:き)?'].map(key=>{
    if(!/(?:サイズ|外寸|寸法)/.test(text))return null;
    const items=[...new Set([...text.matchAll(new RegExp(key+'\\s*[:：]?\\s*(\\d{1,4}(?:\\.\\d+)?)\\s*(cm|mm|センチメートル|ミリメートル)','gi'))].map(m=>Math.round(Number(m[1])*(/^(?:cm|センチメートル)$/i.test(m[2])?10:1)*10)/10).filter(n=>n>0&&n<10000))];
    return items.length===1?items[0]:null;
  });
  const notes=[...new Set(text.split(/[\n。]+/).map(line=>line.replace(/^[・\s]+/,'').trim()).filter(line=>line.length>2&&line.length<200&&/傷や汚れあり|汚れ[、, ]*傷|通電.{0,50}(?:確認|点灯)|パイロットランプ.{0,30}確認|動作未確認|機能を試したわけでは|動作や精度.{0,30}保証|メンテナンス前提|現状品として|動作保証なし/.test(line)))].join('。\n').slice(0,850);
  return {price:amounts.length===1&&amounts[0]>0?amounts[0]:null,shipping:new Set(ship).size===1?ship[0]:null,date,kind,dimensions,notes};
}
function looksLikePurchaseScreenshot(raw){
  const t=String(raw||'').normalize('NFKC').replace(/\s/g,'');
  return /落札|オークション結果|取引ナビ|Yahoo!?オークション|メルカリ|mercari|売り切れ|SOLDOUT|取引完了/i.test(t)||(/商品説明|商品状態/.test(t)&&/送料|商品価格|出品|取引|購入/.test(t));
}
function mountOnlinePurchase(candidate=null,initialText='',initialFile=null){
  if($('online-purchase-import')){$('online-purchase-import').scrollIntoView({block:'start'});return $('online-screenshot-pick');}
  document.body.classList.add('online-import-active');
  const box=document.createElement('section');box.id='online-purchase-import';box.className='extra-specs';box.style.cssText='border:1px solid #82b1d3;background:#243949;padding:12px;border-radius:8px;display:grid;gap:10px';
  const heading=document.createElement('strong');heading.textContent=tr('購入した商品の写真を読み取る','Read purchased item screenshots');
  const intro=document.createElement('small');intro.textContent=tr('落札結果や商品説明の画面を、1枚ずつ選んでください。最大6枚まで。読み取りに使った写真も機材と一緒に保存します。','Choose up to six sale result or description screenshots one at a time. The photos are saved with the equipment.');
  const label=(ja,en,field)=>{const l=document.createElement('label');l.textContent=tr(ja,en);l.append(field);return l;};
  const source=document.createElement('select');source.id='online-source';source.append(new Option('Yahoo!オークション','Yahoo!オークション'),new Option(tr('メルカリ','Mercari'),'メルカリ'),new Option(tr('その他（購入先を手入力）','Other (enter store below)'),''));
  const url=document.createElement('input');url.id='online-product-url';url.type='text';url.inputMode='url';url.placeholder=tr('商品URLまたは共有した文字（任意）','Optional listing URL or shared text');
  const button=(id,ja,en)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=tr(ja,en);return b;};
  const image=document.createElement('input');image.id='online-screenshot';image.type='file';image.accept='image/*';image.multiple=false;image.hidden=true;
  const pick=button('online-screenshot-pick','写真を選ぶ','Choose photo');pick.style.cssText='width:100%;background:#315b78;color:#fff;border-color:#82b1d3;font-weight:700;min-height:52px;font-size:1.1em';pick.onclick=()=>{if(!image.disabled)image.click();};
  const thumbs=document.createElement('div');thumbs.id='online-screenshot-previews';thumbs.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
  thumbs.style.cssText='display:block';
  photoAlbum.attachGallery(thumbs,true,removeScreenshot);
  onlinePurchaseCleanup=()=>{photoAlbum.attachGallery(draftPhotoGallery,false,onDraftPhotoRemoved);};
  const clear=button('online-screenshot-clear','読み取りをやり直す','Clear and restart reading');clear.disabled=true;
  const copied=document.createElement('textarea');copied.id='online-copied-text';copied.rows=3;copied.placeholder=tr('落札価格・送料・購入日時など','Purchase amount, shipping, date…');
  const paste=button('online-text-read','貼り付けた文字を読み取る','Read copied text');
  const status=document.createElement('p');status.id='online-import-status';status.setAttribute('role','status');
  const checked=document.createElement('p');checked.id='online-purchase-confirm-row';checked.textContent=tr('読み取った購入情報を確認してください。分からない項目は空欄のまま登録できます。','Review recognized purchase details. Unknown fields may remain blank.');
  const optional=document.createElement('details');optional.id='online-optional-input';const optionalTitle=document.createElement('summary');optionalTitle.textContent=tr('URL・文字の入力（任意）','Optional URL or copied text');
  optional.append(optionalTitle,label('商品URL（記録用・自動取得なし）','Listing URL (reference only)',url),label('取引情報の文字を貼り付け','Paste transaction text',copied),paste);
  box.append(heading,intro,image,pick,thumbs,status,clear,label('購入先','Marketplace',source),optional);
  form.querySelector('.photo-actions').after(box);
  $('remember').parentElement.before(checked);
  purchaseFlow.beginOnlinePurchase(source.value);
  let token=0,busy=false,identityConflict=false,screenshotTexts=new Map();
  const dimensionFields=['purchase-width','purchase-height','purchase-depth'].map(id=>$(id));
  const initialDimensions=dimensionFields.map(input=>input.value);
  let recognizedDimensions=[];
  function addScreenshot(file,text=''){
    const index=Array.from({length:6},(_,i)=>i).find(i=>!screenshotTexts.has(i));
    if(index===undefined)throw Error('Photo limit');
    if(file)photoAlbum.setReceipt(index,file);
    screenshotTexts.set(index,text);return index;
  }
  function updateCount(){
    const n=photoAlbum.draftCount();
    image.disabled=pick.disabled=busy||n>=6;
    pick.textContent=busy?tr('読み取り中…','Reading…'):n===6?tr('6枚取り込み済み','Six photos imported'):n?tr('＋ 次の写真を追加','Add next photo'):tr('写真を選ぶ','Choose photo');
    clear.hidden=!screenshotTexts.size;clear.disabled=busy||!screenshotTexts.size;
  }
  function setBusy(value){busy=value;photoAlbum.setLocked(value);paste.disabled=source.disabled=url.disabled=value;updateCount();}
  function removeScreenshot(key){
    if(/^purchase[1-6]$/.test(key))screenshotTexts.delete(Number(key.slice(8))-1);
    const raw=[url.value,...screenshotTexts.values()].join('\n');
    const detected=readIdentity(raw,false),target=normIdentity(candidate?.model||'');
    const normalized=normIdentity(raw.replace(/https?:\/\/[^\s]+/gi,''));
    identityConflict=detected.conflict||!!(target&&!normalized.includes(target)&&detected.identity.trusted&&detected.identity.model&&normIdentity(detected.identity.model)!==target);
    status.textContent=tr('写真を登録予定から削除しました。入力済みの購入情報はそのままです。必要に応じて確認・修正してください。','Photo removed. Entered purchase details are unchanged; review and edit as needed.');
    updateCount();
  }
  clear.onclick=()=>{
    if(busy)return;
    screenshotTexts.clear();identityConflict=false;photoAlbum.clearReceipts();image.value='';copied.value='';
    dimensionFields.forEach((input,i)=>{if(recognizedDimensions[i]!=null&&input.value===String(recognizedDimensions[i]))input.value=initialDimensions[i];});
    recognizedDimensions=[];
    purchaseFlow.beginOnlinePurchase(currentSource());
    status.textContent=tr('読み取った購入情報を消去しました。写真を追加してください。','Cleared recognized purchase information. Add screenshots to restart.');
    updateCount();
  };
  updateCount();
  function currentSource(){return source.value||$('purchase-shop').value.trim();}
  function syncSource(){const parsed=onlineProductURL(url.value);if(parsed)source.value=parsed.source;purchaseFlow.setOnlineSource(currentSource());return parsed;}
  source.onchange=()=>{if(source.value)purchaseFlow.setOnlineSource(source.value);else $('purchase-shop').value='';status.textContent='';};
  url.oninput=()=>{syncSource();status.textContent='';};
  url.onchange=()=>{if(!candidate&&readIdentity(url.value).conflict){status.textContent=tr('共有テキストと登録欄の型番が異なります。確認してください。','The shared model differs from the entered model. Check it.');}};
  const normIdentity=value=>String(value||'').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g,'');
  function readIdentity(raw,fill=true){
    const text=String(raw||'').replace(/https?:\/\/[^\s]+/gi,'');
    const identity=photoCandidates(text);
    if(!candidate&&identity.trusted&&identity.brand&&identity.model){
      const enteredBrand=standardBrand(brandInput.value),enteredModel=form.elements.model.value.trim();
      if((enteredModel&&normIdentity(enteredModel)!==normIdentity(identity.model))||(enteredBrand&&normIdentity(enteredBrand)!==normIdentity(identity.brand)))return {identity,conflict:true};
      if(fill){
        if(!enteredBrand)setBrandChoice(identity.brand);
        if(!enteredModel)form.elements.model.value=identity.model;
        if(!$('category').value&&Object.hasOwn(categories,identity.category)){$('category').value=identity.category;$('category').onchange();}
        updateCatalogReference();
      }
    }
    return {identity,conflict:false};
  }
  function apply(raw){
    const normalized=normIdentity(String(raw||'').replace(/https?:\/\/[^\s]+/gi,''));
    const target=normIdentity(candidate?.model||'');
    const detected=readIdentity(raw),identity=detected.identity;
    if(detected.conflict){identityConflict=true;
      purchaseFlow.beginOnlinePurchase(currentSource());
      status.textContent=tr('登録欄と異なる機種が検出されました。メーカー・型番を確認してください。','The detected model differs from the entered model. Review manufacturer and model.');return;
    }
    if(target&&!normalized.includes(target)&&identity.trusted&&identity.model&&identity.model.toUpperCase().replace(/[^A-Z0-9]/g,'')!==target){identityConflict=true;
      purchaseFlow.beginOnlinePurchase(currentSource());
      status.textContent=tr('異なる型番が読み取られました。対象機材のページを確認してください。','A different model was detected. Check the listing.');return;
    }
    identityConflict=false;
    const data=onlinePurchaseFields(raw,currentSource());
    purchaseFlow.applyOnlinePurchase(data,currentSource());
    if(Array.isArray(data.dimensions))data.dimensions.forEach((value,i)=>{if(value!=null)recognizedDimensions[i]=value;});
    
    const missing=[data.price===null?tr('購入価格','price'):'',data.shipping===null?tr('送料','shipping'):'',!data.date?tr('購入日','purchase date'):'',target&&!normalized.includes(target)?tr('型番（WANT LISTの機種を引き継ぎ）','model (retained from WANT LIST)'):'',!candidate&&(!brandInput.value.trim()||!form.elements.model.value.trim())?tr('メーカー・型番','manufacturer/model'):'',!candidate&&!$('category').value?tr('機器の種類','equipment type'):''].filter(Boolean);
    status.textContent=tr('読み取った項目を購入情報に反映しました。','Recognized fields were entered.')+(missing.length?tr(' 未確認：'+missing.join('・')+'。下の欄で確認・入力してください。',' Not confirmed: '+missing.join(', ')+'. Review and enter below.'):' '+tr('登録前に内容を確認してください。','Review before saving.'));
  }
  paste.onclick=()=>{syncSource();if(!copied.value.trim()){status.textContent=tr('取引情報を貼り付けてください。','Paste transaction information.');return;}apply([url.value,copied.value].join('\n'));};
  image.onchange=async()=>{
    const selected=Array.from(image.files);image.value='';if(busy||!selected.length)return;
    const files=selected.slice(0,photoAlbum.remainingDraftSlots());if(!files.length)return;
    syncSource();const id=++token;const indexes=files.map(file=>addScreenshot(file));setBusy(true);status.textContent=tr('画像から文字を読み取っています…','Reading screenshot…');let worker;
    try{
      if(!window.Tesseract){ocrScript ||= new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';script.onload=resolve;script.onerror=()=>{ocrScript=undefined;script.remove();reject(Error('OCR'));};document.head.append(script);});await ocrScript;}
      worker=await window.Tesseract.createWorker(['jpn','eng']);
      await worker.setParameters({tessedit_pageseg_mode:'6'});
      const recognized=[];
      for(const [index,file] of files.entries()){
        if(id!==token)return;
        status.textContent=tr('画像を読み取っています ('+(index+1)+'/'+files.length+')…','Reading screenshot ('+(index+1)+'/'+files.length+')…');
        const {data}=await worker.recognize(file);
        if(data.text?.trim()){recognized.push(data.text);screenshotTexts.set(indexes[index],data.text);}
      }
      if(id===token){if(!recognized.length)throw Error('empty OCR');apply([url.value,...screenshotTexts.values()].join('\n'));if(selected.length>files.length)status.textContent+=' '+tr('最大6枚まで読み取ります。','Only the first six screenshots are read.');updateCount();}
    }catch{if(id===token)status.textContent=tr('写真は取り込みましたが、文字を読み取れませんでした。写真は登録時に保存し、以前の読み取り内容も保持します。','Photo imported, but text could not be recognized. The photo will be saved and earlier readings are retained.');}
    finally{try{await worker?.terminate();}catch{}if(id===token)setBusy(false);}
  };
  onlinePurchaseReview=()=>{
    if(busy){gearSaveError(tr('写真の読み取りが終わってから登録してください。','Wait for photo reading to finish.'));return false;}
    if(identityConflict){gearSaveError(tr('異なる型番の写真が読み込まれています。正しい写真を読み直してください。','A different model was detected. Restart with the correct photos.'));return false;}
    const parsed=onlineProductURL(url.value);
    purchaseFlow.setOnlineSource(currentSource());
    if(parsed||url.value.trim()){const notes=$('purchase-notes');const line=(parsed?tr('購入商品URL：','Purchased listing URL: '):tr('購入先メモ（URL未確認）：','Listing note (unverified URL): '))+(parsed?.url||url.value.trim());if(!notes.value.includes(line)){notes.value=[notes.value,line].filter(Boolean).join('\n').slice(0,1200);}}
    return true;
  };
  if(initialText.trim()||initialFile){
    const t=initialText.normalize('NFKC').replace(/\s/g,'');
    if(/メルカリ|mercari|売り切れ|SOLDOUT/i.test(t)&&! /落札|オークション/.test(t))source.value='メルカリ';
    purchaseFlow.setOnlineSource(currentSource());if(initialFile)addScreenshot(initialFile,initialText);if(initialText.trim())apply(initialText);updateCount();
  }
  box.scrollIntoView({block:'start'});
  return pick;
}

if(myView&&!shopView){
  $('choose-photo').textContent=tr('写真を選ぶ','Choose photo');
  $('enter-text').textContent=tr('手入力','Enter manually');
  const help=document.createElement('small');help.id='photo-registration-help';help.textContent=tr('Yahoo!オークションの落札画面・メルカリの購入画面のスクショもOK。','Choose photo for both equipment labels and online purchase screenshots.');
  form.querySelector('.photo-actions').after(help);
}
if(myView&&!shopView&&params.has('candidate')){
  const candidate=wanted.find(item=>item.id===params.get('candidate'));
  if(candidate){if(params.get('online')==='1'){openWanted(candidate).then(()=>mountOnlinePurchase(candidate));}else openWanted(candidate);}
  else {
    revealRegistrationForm();
    $('notice').textContent=tr('引き継ぐ店頭記録が見つかりませんでした。','The saved store check was not found.');
  }
}else if(myView&&!shopView&&params.get('online')==='1'){
  revealRegistrationForm();
  document.body.classList.add('purchase-handoff');
  $('add-panel').open=true;
  purchaseFlow.selectMode(true);
  mountOnlinePurchase();
}else if(myView&&!shopView&&(params.get('register')==='1'||location.hash==='#add-panel')){
  revealRegistrationForm();
  $('add-panel').open=true;
  $('add-panel').scrollIntoView({block:'start'});
}


if (myView && !shopView) {
  const codec = equipmentTransfer.createCodec({
    tr,categories,fieldsFor,referenceFields,standardBrand,modelKey,safeReference,
    conditions:equipmentPurchase.conditions,stages:equipmentPurchase.stages
  });
  const readNoteFile=window.CvalGearWorkbook?.mountNoteImport?.({
    canImport:()=>!form.dataset.saving,
    onCommit:(next,entries)=>{
      saved=next;
      personalModels=new Map((Array.isArray(saved[type])?saved[type]:[]).map(model=>[model.key,model]));
      render();showGearSaveConfirmation(entries);
    }
  });
  CvalGearRepairStatus.mount({anchor:$('my-gear-register'),readOwned:readOwnedForRegistration,save:saveRepairStatusData,tr});
  CvalGearNotePhotos.mount({anchor:$('my-gear-register'),readOwned:readOwnedForRegistration,canImport:()=>!form.dataset.saving,
    save:next=>{localStorage.setItem(storageKey,JSON.stringify(next));saved=next;personalModels=new Map((Array.isArray(saved[type])?saved[type]:[]).map(model=>[model.key,model]));},
    refresh:render,tr});
  mountPublicOpampImport();
  mountProductBulkFill();
  equipmentTransfer.mount({
    $,tr,codec,readNoteFile,
    getSaved:() => JSON.parse(localStorage.getItem(storageKey) || '{}') || {},
    canImport:() => !form.dataset.saving,
    save:(next,entries=[]) => {
      localStorage.setItem(storageKey, JSON.stringify(next));
      saved = next;
      personalModels = new Map((Array.isArray(saved[type]) ? saved[type] : []).map(model => [model.key,model]));
      render();showGearSaveConfirmation(entries);
    }
  });
}

initSpecCandidates();
if(!myView){
  const openComparison=!specOnly&&location.hash===comparisonAnchor;
  const readJSON=async path=>{
    const response=await fetch(path);
    if(!response.ok)throw Error(path);
    return response.json();
  };
  Promise.allSettled([readJSON('recordings.json'),readJSON('equipment-catalog.json')]).then(([recordings,catalog])=>{
    specPublicReady=recordings.status==='fulfilled';
    specPublicError=!specPublicReady;
    const catalogData=catalog.value||{};
    if(!myView&&type!=='opamp'){
      for(const model of catalogData[type]||[]){
        const key=modelKey(model.brand,model.model);
        publicModels.set(key,{...model,key});
      }
    }
    specPublished=recordedSpecOptions(recordings.value?.recordings||[],catalogData,data);
    restoreWantComparison();
    render();
    if(openComparison){
      requestAnimationFrame(()=>$('spec-compare-panel').scrollIntoView({block:'start'}));
    }
  });
}
