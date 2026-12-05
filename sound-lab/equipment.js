'use strict';
const params = new URLSearchParams(location.search);
const storageKey = 'sound-lab-my-equipment-v1';
const $ = id => document.getElementById(id);
let lang = params.get('lang');
let saved = {};
try {
  lang ||= localStorage.getItem('library-language');
  saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
} catch {}
const tr = (ja, en) => lang === 'en' ? en : ja;
document.documentElement.lang = tr('ja', 'en');
const categories = {
  cd: ['CDプレーヤー', 'CD players'], lp: ['アナログ（LP）プレーヤー', 'Turntables'],
  dac: ['DAC', 'DACs'], preamp: ['プリアンプ', 'Preamplifiers'],
  power: ['パワーアンプ', 'Power amplifiers'], integrated: ['プリメインアンプ', 'Integrated amplifiers'],
  speaker: ['スピーカー', 'Speakers'], opamp: ['オペアンプ', 'Op amps'], other: ['その他', 'Other']
};
const myView = params.get('view') === 'my';
const shopView = myView && params.get('mode') === 'shop';
if(myView)document.body.classList.add('my-equipment-view');
if(shopView)document.body.classList.add('shop-view');
let type = Object.hasOwn(categories, params.get('type')) ? params.get('type') : myView ? '' : 'other';
const modelKey = (brand, model) => JSON.stringify([brand.trim().toLowerCase(), model.trim().toLowerCase()]);
const fieldsByType = {
  opamp: [['入力方式','Input architecture'], ['回路数','Channels'], ['電源電圧','Supply voltage'],
    ['パッケージ','Package'], ['スルーレート（V/µs）','Slew rate (V/µs)'], ['ゲイン帯域幅（MHz）','Gain bandwidth (MHz)']],
  cd: [['出力端子','Outputs'],['対応ディスク','Supported discs']],
  lp: [['駆動方式','Drive type'],['回転数','Speeds']],
  dac: [['対応サンプリング周波数','Supported sample rates'],['入力端子','Inputs'],['出力端子','Outputs']],
  preamp: [['ゲイン（dB）','Gain (dB)'],['入力端子','Inputs'],['出力端子','Outputs']],
  power: [['定格出力（W・負荷Ω・測定条件）','Rated power (W, load Ω and test conditions)'],['入力端子','Inputs']],
  speaker: [['公称インピーダンス（Ω）','Nominal impedance (Ω)'],['感度（dB・測定条件）','Sensitivity (dB and test conditions)']]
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
  back:['← 機器の種類へ','← Equipment types'], 'choose-title':['機種一覧','Models'],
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
$('heading').textContent = tr('STEP 2　機種を選ぶ','STEP 2 — Choose models') + ' · ' + tr(...(categories[type] || categories.other));
$('back').href = shopView ? '../?lang='+tr('ja','en') : './?lang='+tr('ja','en')+'#comparison-categories';
if(shopView){
  $('back').textContent=tr('← トップページへ','← Homepage');
  $('keep-candidate').textContent=tr('あとで見返すために保存','Save for later');
  $('candidate-title').textContent=tr('保存した店頭チェック','Saved store checks');
  if($('shop-to-equipment')){
    $('shop-to-equipment').hidden=false;
    $('shop-to-equipment').textContent=tr('購入したのでマイ機材へ →','Purchased: open My Equipment →');
    $('shop-location').hidden=false;
  }
}
const form = $('add');
const purchaseFlow = equipmentPurchase.mount(form,tr,enabled => {
  $('keep-candidate').hidden = !(myView && enabled);
  $('take-photo').textContent = enabled ? tr('販売タグを撮る','Photograph the sale tag') : tr('ラベルを撮る','Take photo');
  if (myView) $('remember').textContent = enabled
    ? tr('購入した機材として登録','Save as purchased equipment')
    : tr('保存して次の機材へ','Save and register another');
});
if(shopView)$('purchase-shop-label').textContent=tr('店舗名・支店名や住所','Store, branch, or address');
const photoAlbum = equipmentPhotos.mount($('equipment-photos'),tr,
  input => scanPhoto({target:input},'tag'), input => scanPhoto({target:input},'label'),
  key => { if (key === 'tag') purchaseFlow.setPhoto(null); });
const knownBrands = [
  'Accuphase','AIYIMA','AKAI','Analog Devices','Audio-Technica','Bose','Cambridge Audio',
  'DENON','ELAC','Focal','Fosi Audio','JBL','JVC','KEF','Kenwood','LUXMAN','Marantz',
  'McIntosh','NAD','Nisshinbo Micro Devices','Onkyo','Panasonic','Pioneer','Rotel','Sansui',
  'Sharp','Shure','SMSL','Sony','SOULNOTE','STMicroelectronics','TEAC','Technics',
  'Texas Instruments','Topping','Yamaha'
];
const manufacturerAliases = new Map([
  ['ti','Texas Instruments'], ['texasinstrument','Texas Instruments'], ['テキサスインスツルメンツ','Texas Instruments'],
  ['adi','Analog Devices'], ['アナログデバイセズ','Analog Devices'],
  ['njr','Nisshinbo Micro Devices'], ['jrc','Nisshinbo Micro Devices'], ['日清紡','Nisshinbo Micro Devices'],
  ['日清紡マイクロデバイス','Nisshinbo Micro Devices'], ['st','STMicroelectronics'],
  ['デノン','DENON'], ['デンオン','DENON'], ['マランツ','Marantz'], ['ヤマハ','Yamaha'],
  ['ソニー','Sony'], ['テクニクス','Technics'], ['ラックスマン','LUXMAN'], ['オンキヨー','Onkyo'],
  ['パイオニア','Pioneer'], ['アキュフェーズ','Accuphase']
]);
const manufacturerKey = value => value.normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3000-\u9fff]/g,'');
function standardBrand(value) {
  const key = manufacturerKey(value);
  return manufacturerAliases.get(key) || knownBrands.find(brand => manufacturerKey(brand) === key) || value.trim();
}
const brandChoice = $('brand-choice');
const brandInput = form.elements.brand;
const otherBrand = '__other__';
brandChoice.replaceChildren(
  new Option(tr('メーカーを選ぶ','Choose manufacturer'), ''),
  ...knownBrands.map(brand => new Option(brand, brand)),
  new Option(tr('その他（手入力）','Other (enter manually)'), otherBrand)
);
function setBrandChoice(value) {
  const standard = standardBrand(value);
  const option = !standard ? '' : knownBrands.includes(standard) ? standard : otherBrand;
  brandChoice.value = option;
  brandInput.value = standard;
  brandInput.required = option === otherBrand;
  $('brand-other-control').hidden = option !== otherBrand;
}
brandChoice.onchange = () => {
  if (brandChoice.value === otherBrand) {
    brandInput.value = '';
    brandInput.required = true;
    $('brand-other-control').hidden = false;
    brandInput.focus();
  } else {
    setBrandChoice(brandChoice.value);
  }
  updateCatalogReference();
};

const publicModels = new Map();
let personalModels = new Map(Array.isArray(saved[type]) ? saved[type].map(model => [model.key, model]) : []);
const temporaryModels = new Map();
const chosen = new Set();
const referenceFields = [
  ['manufacturerUrl','メーカー製品ページ','Manufacturer product page'],
  ['manualUrl','取扱説明書・データシート','Manual / datasheet'],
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
function appendReferences(container, model) {
  const links = document.createElement('span');
  links.className = 'reference-links';
  for (const [key, ja, en] of referenceFields) {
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
function editReferences(model) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = tr('リンクを編集','Edit links');
  const editor = document.createElement('form');
  const inputs = document.createElement('div');
  inputs.className = 'fields';
  makeReferenceInputs(inputs, model);
  const save = document.createElement('button');
  save.textContent = tr('リンクを保存','Save links');
  editor.append(inputs, save);
  details.append(summary, editor);
  editor.onsubmit = event => {
    event.preventDefault();
    const updated = {...model, ...referenceValues(new FormData(editor))};
    const next = {...saved, [type]: saved[type].map(item => item.key === model.key ? updated : item)};
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch {
      $('model-list-status').textContent = tr('リンクを保存できませんでした。','Could not save links.');
      return;
    }
    saved = next;
    personalModels.set(model.key, updated);
    temporaryModels.delete(model.key);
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
try {
  const stored = JSON.parse(localStorage.getItem(wantStorageKey) || '[]');
  if (Array.isArray(stored)) wanted = stored;
} catch {}
function saveWanted(next) {
  localStorage.setItem(wantStorageKey, JSON.stringify(next));
  wanted = next;
  renderWanted();
}
function renderWanted() {
  const list = $('candidates-list');
  $('candidate-panel').hidden = !shopView;
  if (!shopView) return;
  if ($('shop-map-panel')?.open) renderShopMap();
  list.replaceChildren();
  if (!wanted.length) {
    list.textContent = tr('気になった機材は、購入せずにここへ保存できます。','Save equipment here before you decide to buy.');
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
    entry.append(name,detail,open,purchased);
    const album = equipmentPhotos.render(candidate.photos || {},tr);
    if (album) entry.append(album);
    list.append(entry);
  }
}
async function openWanted(candidate) {
  if (form.dataset.saving) return;
  activeWanted = candidate;
  if(myView&&!shopView)document.body.classList.add('purchase-handoff');
  resetPhotoPreview();
  photoAlbum.inherit(candidate.photos);
  $('photo-text').hidden = true;
  $('photo-candidates').replaceChildren();
  $('photo-candidates').hidden = true;
  $('photo-status').textContent = '';
  setBrandChoice(candidate.brand);
  form.elements.model.value = candidate.model;
  $('category').value = Object.hasOwn(categories,candidate.category) ? candidate.category : '';
  $('category').onchange();
  const savedRefs = candidate.references || {};
  for (const [name] of referenceFields) form.elements[name].value = savedRefs[name] || '';
  purchaseFlow.reset(true);
  purchaseFlow.restore(candidate.record);
  updateCatalogReference();
  $('add-panel').open = true;
  $('add-panel').scrollIntoView({block:'start'});
  if (!candidate.record.tag) return;
  const original = activeWanted;
  try {
    const photo = await equipmentPurchase.readTag(candidate.record.tag);
    if (photo && activeWanted === original && !previewURL) {
      purchaseFlow.setPhoto(photo);
      showPhotoPreview(photo);
    }
  } catch {
    $('notice').textContent = tr('保存した値札写真を開けませんでした。','Could not open the saved tag photo.');
  }
}
function purchaseRegistrationURL(id){
  return 'equipment.html?view=my&lang='+tr('ja','en')+'&candidate='+encodeURIComponent(id)+'#add-panel';
}
async function saveStoreCheck(goToEquipment=false) {
  if (form.dataset.saving) return;
  const brand = standardBrand(brandInput.value);
  const model = form.elements.model.value.trim();
  const status = $('notice');
  if (!brand || !model) {
    status.textContent = tr('メーカーと型番を確認してください。','Check the manufacturer and model.');
    (!brand ? brandChoice.value === otherBrand ? brandInput : brandChoice : form.elements.model).focus();
    return;
  }
  if(goToEquipment&&!Object.hasOwn(categories,$('category').value)){
    status.textContent=tr('登録する機器の種類を選んでください。','Choose the equipment type before continuing.');
    $('category').focus();
    return;
  }
  form.dataset.saving = 'true';
  photoButtons.forEach(button => { button.disabled = true; });
  const previous = activeWanted;
  let record, album;
  try {
    album = await photoAlbum.save(previous?.photos);
    record = await purchaseFlow.record(true,album.refs.tag);
    if (!record.tag && !photoAlbum.removed('tag') && previous?.record.tag) record.tag = previous.record.tag;
    const references = referenceValues(new FormData(form));
    const candidate = {id:previous?.id || record.id,category:$('category').value,brand,model,record,references,photos:album.refs};
    saveWanted([candidate,...wanted.filter(item => item.id !== candidate.id)]);
    if (previous?.record.tag && previous.record.tag !== record.tag) equipmentPurchase.deleteTag(previous.record.tag).catch(() => {});
    if(goToEquipment){location.href=purchaseRegistrationURL(candidate.id);return;}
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
    $('photo-session').textContent = model + tr(' を店頭チェックに保存しました。',' saved to store checks.');
    status.textContent = '';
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
if($('shop-to-equipment'))$('shop-to-equipment').onclick=()=>saveStoreCheck(true);
if (myView) {
  $('purchase-switch').hidden = false;
  $('my-options').hidden = false;
  $('model-list').before($('my-options'));
  $('heading').textContent = shopView ? tr('店頭チェック','In-store price check') : tr('マイ機材登録','My Equipment registration');
  $('add-panel').open = true;
  $('add-title').textContent = tr('機材を登録','Register equipment');
  $('my-options').before($('add-panel'));
  $('temporary').hidden = true;
  purchaseFlow.selectMode(shopView);
  const order = ['cd','lp','dac','preamp','power','integrated','opamp','speaker','other'];
  $('category-control').hidden = false;
  const category = $('category');
  category.required = !shopView;
  category.replaceChildren(new Option(tr('機器の種類を選ぶ','Choose equipment type'), ''), ...order.map(key => new Option(tr(...categories[key]), key)));
  category.value = type;
  category.onchange = () => {
    type = category.value;
    fields = fieldsFor(type);
    personalModels = new Map(Array.isArray(saved[type]) ? saved[type].map(model => [model.key, model]) : []);
    temporaryModels.clear();
    chosen.clear();
    renderSpecFields();
    applyPhotoArchitecture();
    updateCatalogReference();
    render();
  };
  $('export-excel').onclick = exportMyEquipmentExcel;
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
let excelExporting = false;
let sheetLibrary;
function buildMyEquipmentWorkbook(xlsx, entriesByCategory) {
  const entries = Object.entries(categories).flatMap(([category, names]) =>
    (Array.isArray(entriesByCategory[category]) ? entriesByCategory[category] : [])
      .map(model => ({model, names, fields:fieldsFor(category)})));
  const specColumns = new Map();
  for (const {fields, model} of entries) {
    fields.forEach((names, index) => {
      if (model.specs?.[index]) specColumns.set(names[0], tr(...names));
    });
  }
  const rows = [[tr('機器の種類','Equipment type'), tr('メーカー','Manufacturer'), tr('型番','Model'),
    ...referenceFields.map(([, ja, en]) => tr(ja, en)), ...specColumns.values()]];
  for (const {model, names, fields} of entries) {
    const values = new Map(fields.map(([name], index) => [name, model.specs?.[index] || '']));
    rows.push([tr(...names), model.brand, model.model, ...referenceFields.map(([key]) => safeReference(model[key])),
      ...Array.from(specColumns.keys(), name => values.get(name) || '')]);
  }
  const sheet = xlsx.utils.aoa_to_sheet(rows);
  sheet['!autofilter'] = {ref:sheet['!ref']};
  sheet['!cols'] = [22, 24, 24, ...referenceFields.map(() => 48), ...Array(specColumns.size).fill(32)].map(wch => ({wch}));
  rows.slice(1).forEach((row, index) => {
    referenceFields.forEach((_, column) => {
      const value = row[column + 3];
      if (value) sheet[xlsx.utils.encode_cell({r:index + 1, c:column + 3})].l = {Target:value};
    });
  });
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, sheet, tr('マイ機材','My Equipment'));
  const purchases = entries.filter(({model}) => model.purchase);
  if (purchases.length) {
    const repairRows = [[tr('機器の種類','Equipment type'),tr('メーカー','Manufacturer'),tr('型番','Model'),
      tr('購入日','Purchase date'),tr('購入価格（円）','Purchase price (JPY)'),tr('購入時の区分','Condition at purchase'),
      tr('外寸 W × H × D（mm）','Dimensions W × H × D (mm)'),tr('記録日','Entry date'),tr('状態','Status'),
      tr('症状','Symptoms'),tr('対処','Work done'),tr('直らなかった箇所','Remaining faults'),tr('店舗名','Store and branch')]];
    for (const {model,names} of purchases) {
      const purchase = model.purchase;
      const condition = equipmentPurchase.conditions.find(item => item[0] === purchase.condition);
      for (const event of purchase.events) {
        const status = equipmentPurchase.stages.find(item => item[0] === event.stage);
        repairRows.push([tr(...names), model.brand, model.model, purchase.date, purchase.price ?? '',
          condition ? tr(...condition.slice(1)) : '', (purchase.dimensions || []).some(Boolean) ? purchase.dimensions.map(value => value ?? '—').join(' × ') : '',
          event.date, status ? tr(...status.slice(1)) : '', event.symptoms, event.action, event.remaining,purchase.shop || '']);
      }
    }
    const repairs = xlsx.utils.aoa_to_sheet(repairRows);
    repairs['!autofilter'] = {ref:repairs['!ref']};
    repairs['!cols'] = [22,24,24,14,16,22,26,14,22,34,34,34,28].map(wch=>({wch}));
    xlsx.utils.book_append_sheet(workbook, repairs, tr('購入・修理記録','Purchases and Repairs'));
  }
  return workbook;
}
async function exportMyEquipmentExcel() {
  excelExporting = true;
  $('export-excel').disabled = true;
  const status = $('export-status');
  status.textContent = tr('Excelを作成しています…','Creating the Excel file…');
  try {
    sheetLibrary ||= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      script.integrity = 'sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT';
      script.crossOrigin = 'anonymous';
      script.onload = () => resolve(window.XLSX);
      script.onerror = () => {
        sheetLibrary = undefined;
        script.remove();
        reject(new Error('Excel library could not load'));
      };
      document.head.append(script);
    });
    const xlsx = await sheetLibrary;
    xlsx.writeFile(buildMyEquipmentWorkbook(xlsx, saved), tr('マイ機材.xlsx','my-equipment.xlsx'), {compression:true});
    status.textContent = tr('マイ機材.xlsxを書き出しました。','Exported my-equipment.xlsx.');
  } catch {
    status.textContent = tr('Excelを書き出せませんでした。通信を確認してもう一度お試しください。','Could not export Excel. Check your connection and try again.');
  } finally {
    excelExporting = false;
    $('export-excel').disabled = !Object.values(saved).some(list => Array.isArray(list) && list.length);
  }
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
function render() {
  const models = listedModels();
  const hasSavedModels = Object.values(saved).some(list => Array.isArray(list) && list.length);
  $('export').disabled = !hasSavedModels;
  $('export-excel').disabled = !hasSavedModels || excelExporting;
  const maker = $('maker');
  const previous = maker.value;
  const makers = [...new Set([...models.values()].map(model => model.brand))].sort((a,b) => a.localeCompare(b));
  maker.replaceChildren(new Option(tr('すべてのメーカー','All manufacturers'), ''), ...makers.map(name => new Option(name,name)));
  maker.value = makers.includes(previous) ? previous : '';
  const query = $('search').value.trim().toLowerCase();
  const visible = [...models.values()].filter(model => (!maker.value || maker.value === model.brand) && (model.brand + ' ' + model.model).toLowerCase().includes(query));
  $('models').replaceChildren();
  if (!type) $('models').textContent = tr('機器の種類を選ぶと登録済みの機材を表示します。','Choose an equipment type to see saved models.');
  else if (!visible.length) $('models').textContent = models.size ? tr('条件に一致する機種がありません。','No models match.') : tr('機種一覧は準備中です。下から機種を追加できます。','The catalog is in preparation. You can add your own models below.');
  for (const model of visible) {
    const label = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = chosen.has(model.key);
    check.disabled = !check.checked && chosen.size >= 8;
    check.onchange = () => {
      if (check.checked) chosen.add(model.key);
      else chosen.delete(model.key);
      render();
    };
    label.append(check, model.brand + ' ' + model.model);
    const entry = document.createElement('div');
    entry.className = 'model-entry';
    entry.append(label);
    const notes = document.createElement('div');
    notes.className = 'model-references';
    if (appendReferences(notes, model)) {
      const caption = document.createElement('small');
      caption.textContent = tr('備考','Notes');
      notes.prepend(caption);
      entry.append(notes);
    }
    if (myView && personalModels.has(model.key)) {
      const personal = personalModels.get(model.key);
      entry.append(editReferences(personal));
      const album = equipmentPhotos.render(personal.photos || {},tr);
      if (album) entry.append(album);
      if(!personal.purchase && (personal.listPrice || personal.releaseYear)){
        const details=document.createElement('p');
        details.textContent=[personal.listPrice?tr('定価 '+new Intl.NumberFormat().format(personal.listPrice)+' 円','Original list price ¥'+new Intl.NumberFormat().format(personal.listPrice)):'',personal.releaseYear?tr('発売年 '+personal.releaseYear+' 年','Release year '+personal.releaseYear):''].filter(Boolean).join(' ・ ');
        entry.append(details);
      }
      if (personal.purchase) entry.append(equipmentPurchase.renderHistory(personal.purchase,tr,purchase => {
        const updated = {...personal,purchase};
        const next = {...saved,[type]:saved[type].map(item => item.key === personal.key ? updated : item)};
        try { localStorage.setItem(storageKey, JSON.stringify(next)); }
        catch { return false; }
        saved = next;
        personalModels.set(personal.key,updated);
        temporaryModels.delete(personal.key);
        $('model-list-status').textContent = personal.model + tr(' の修理記録を追加しました。',' repair entry saved.');
        render();
        return true;
      }));
    }
    $('models').append(entry);
  }
  $('selected').textContent = tr('選択中 ','Selected ') + chosen.size + ' / 8';
  renderComparison([...chosen].map(key => models.get(key)));
}
function renderComparison(entries) {
  const box = $('compare');
  box.replaceChildren();
  if (!entries.length) {
    box.textContent = tr('比較する機種を選んでください。','Choose models to compare.');
    return;
  }
  const table = document.createElement('table');
  const title = table.createTHead().insertRow();
  for (const name of [tr('比較項目','Specification'), ...entries.map(m => m.brand + ' ' + m.model)]) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = name;
    title.append(cell);
  }
  const rows = table.createTBody();
  for (const [i, words] of fields.entries()) {
    const row = rows.insertRow();
    row.insertCell().textContent = tr(...words);
    for (const m of entries) row.insertCell().textContent = m.specs?.[i] || '—';
  }
  const sources = rows.insertRow();
  sources.insertCell().textContent = tr('備考・参照リンク','Notes and links');
  for (const model of entries) {
    const cell = sources.insertCell();
    if (!appendReferences(cell, model)) cell.textContent = '—';
  }
  box.append(table);
}
$('maker').onchange = render;
$('search').oninput = render;
function updateCatalogReference() {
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
form.onsubmit = async event => {
  event.preventDefault();
  if (shopView) return;
  if (form.dataset.saving) return;
  const data = new FormData(form);
  const brand = standardBrand(data.get('brand')), model = data.get('model').trim();
  if (!brand || !model || !type) return;
  const buying = myView && purchaseFlow.enabled();
  const previousWant = activeWanted;
  const normalizedKey = modelKey(brand, model);
  const existing = !buying && [...personalModels.values()].find(item => modelKey(standardBrand(item.brand), item.model) === normalizedKey);
  let purchase, album;
  if (myView || event.submitter?.value === 'save') {
    form.dataset.saving = 'true';
    photoButtons.forEach(button => { button.disabled = true; });
    try {
      album = await photoAlbum.save(previousWant?.photos || existing?.photos);
      if (buying) purchase = await purchaseFlow.record(false,album.refs.tag || (!photoAlbum.removed('tag') && previousWant?.record.tag));
    } catch {
      equipmentPhotos.discard(album?.created);
      $('notice').textContent = tr('写真を保存できませんでした。もう一度お試しください。','Could not save the photos. Please try again.');
      return;
    } finally {
      delete form.dataset.saving;
      photoButtons.forEach(button => { button.disabled = false; });
    }
  }
  const key = purchase ? JSON.stringify([normalizedKey,purchase.id]) : existing?.key || normalizedKey;
  const references = referenceValues(data);
  for (const [name] of referenceFields) references[name] ||= existing?.[name] || '';
  const productDetails = myView && !purchase ? purchaseFlow.productDetails?.() : undefined;
  const entry = {...existing,key, brand, model, ...references, ...(purchase ? {purchase} : productDetails), ...(album ? {photos:album.refs} : {}),
    specs:fields.map((_, i) => data.get('spec'+i).trim() || existing?.specs?.[i] || '')};
  temporaryModels.set(key, entry);
  if (chosen.size < 8) chosen.add(key);
  let message = chosen.has(key) ? tr('比較に追加しました。','Added to the comparison.') : tr('機種一覧に追加しました。比較は最大8機種です。','Added to the list. Compare up to 8 models.');
  if (myView || event.submitter?.value === 'save') {
    const nextSaved = {...saved, [type]:[...(saved[type] || []).filter(item => item.key !== key), entry]};
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextSaved));
      saved = nextSaved;
      personalModels.set(key, entry);
      message += tr(' このブラウザに保存しました。',' Saved in this browser.');
      if (myView) {
        if (purchase && previousWant) {
          try {
            saveWanted(wanted.filter(item => item.id !== previousWant.id));
            if (previousWant.record.tag && previousWant.record.tag !== purchase.tag) equipmentPurchase.deleteTag(previousWant.record.tag).catch(() => {});
          } catch {
            message += tr(' WANT LISTには候補が残っています。',' The original is still in WANT LIST.');
          }
        }
        activeWanted = undefined;
        document.body.classList.remove('purchase-handoff');
        if(params.has('candidate')){
          params.delete('candidate');
          const url=new URL(location.href);
          url.searchParams.delete('candidate');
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
        $('take-photo').focus();
      }
    } catch {
      equipmentPhotos.discard(album?.created);
      if (purchase?.tag && purchase.tag !== previousWant?.record.tag && purchase.tag !== album?.refs.tag) equipmentPurchase.deleteTag(purchase.tag).catch(() => {});
      if (purchase) {
        temporaryModels.delete(key);
        chosen.delete(key);
      }
      message = tr('ブラウザに保存できませんでした。','The browser could not save it.');
    }
  }
  $('notice').textContent = message;
  render();
};
function photoCandidates(text) {
  const normalized = text.normalize('NFKC').replace(/[‐‑–—−]/g, '-');
  const uppercase = normalized.toUpperCase();
  const makerLine = normalized.match(/^(?:MANUFACTURER|BRAND|メーカー)[ \t]*:[ \t]*(.+)$/im);
  const isTexasInstruments = /\bTEXAS[ \t]+INSTRUMENTS?\b/i.test(normalized) || /^\s*TI\s*$/im.test(normalized);
  const known = knownBrands.find(brand => new RegExp('(?:^|[^A-Z0-9])' + brand + '(?:$|[^A-Z0-9])', 'i').test(normalized));
  const labeled = uppercase.match(/(?:\bMODEL(?:[ \t]+(?:NO\.?|NUMBER))?|型番|品番)[ \t]*[:#]?[ \t]*(?:\n[ \t]*)?([A-Z0-9][A-Z0-9._/-]{1,30})\b/)?.[1];
  const labeledModel = labeled && /\d/.test(labeled) ? labeled : '';
  const tokens = uppercase.match(/\b[A-Z]{1,9}[- ]?\d{2,7}[A-Z0-9]{0,8}(?:[-/][A-Z0-9]{1,8})?\b/g) || [];
  const matches = tokens.map(value => {
    const token = value.replace(/^(OPA\d+)I1D$/, '$1ID');
    const record = data.find(item => {
      const name = item.name.toUpperCase();
      return token === name || (token.startsWith(name) && (item.package || '').toUpperCase().includes(token));
    });
    return {token, record};
  });
  const catalogMatches = matches.filter(match => match.record);
  const catalogModels = catalogMatches.filter(({token, record}) =>
    !catalogMatches.some(other => other.record === record && other.token !== token && other.token.startsWith(token)));
  const maker = isTexasInstruments ? 'Texas Instruments' : makerLine?.[1].trim() || known;
  const catalogMakers = [...new Set(catalogModels.map(({record}) => record.brand).filter(Boolean))];
  const inferredMaker = catalogMakers.length === 1 && !catalogMakers[0].includes('/') ? catalogMakers[0] : '';
  const plausible = maker ? tokens.filter(token =>
    /^(?:[A-Z]{2,9}\d|[A-Z]{1,9}-\d)/.test(token)
    && !/^(?:AC|DC|NO|SN|FAX|TEL)[-]?\d|(?:V|HZ|W)$/i.test(token)) : [];
  const preferred = [labeledModel, ...catalogModels.map(model => model.token)].filter(Boolean);
  const candidates = [...new Set(preferred.length ? preferred : plausible)].slice(0,4);
  const architecture = uppercase.match(/\b(JFET|MOSFET|CMOS|FET|BJT)\s*(?:入力|INPUT)/)?.[1]
    || uppercase.match(/\b(JFET|MOSFET|CMOS|FET|BJT)\b/)?.[1]
    || (isTexasInstruments && /(?:^|[\n|])\s*FET(?:A|ATZ)\b|TEXAS[ \t]+INSTRUMENTS?[^\n]*\bFETA\b/m.test(uppercase) ? 'FET' : '');
  return {
    brand: maker || inferredMaker,
    labeled: labeledModel,
    candidates,
    trusted: preferred.length > 0,
    architecture,
    opamp: catalogModels.length > 0 || /OP\s*アンプ|オペアンプ|\bOP(?:ERATIONAL)?[ -]+AMP(?:LIFIER)?\b/i.test(normalized)
  };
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
function applyPhotoArchitecture() {
  const field = form.elements.spec0;
  if (type === 'opamp' && field && !field.value && detectedArchitecture) field.value = detectedArchitecture;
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
}
let ocrWorker;
let englishWorker;
let ocrScript;
const photoButtons = [$('take-photo'), $('choose-photo'), $('enter-text'), $('remember'), $('temporary'), $('keep-candidate'), $('shop-to-equipment')].filter(Boolean);
$('take-photo').onclick = () => $('camera').click();
$('choose-photo').onclick = () => $('photo').click();
$('enter-text').onclick = () => (brandChoice.value === otherBrand ? brandInput : brandChoice).focus();
function showPhotoPreview(file) {
  previewURL = URL.createObjectURL(file);
  const thumbnail = $('photo-preview');
  thumbnail.alt = tr('読み取りに使った写真','Photo used for recognition');
  thumbnail.src = previewURL;
  thumbnail.hidden = false;
  return thumbnail;
}
async function scanPhoto(event, role = 'label') {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  photoButtons.forEach(button => { button.disabled = true; });
  resetPhotoPreview();
  photoAlbum.set(role,file);
  if (role === 'tag') purchaseFlow.setPhoto(file);
  const thumbnail = showPhotoPreview(file);
  $('photo-text').hidden = true;
  const hints = $('photo-candidates');
  hints.hidden = true;
  hints.replaceChildren();
  $('photo-status').textContent = tr('写真から文字を読み取っています…','Reading text from photo…');
  try {
    ocrScript ||= new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
      script.onload = resolve;
      script.onerror = () => { ocrScript = undefined; script.remove(); reject(new Error('OCR load failed')); };
      document.head.append(script);
    });
    await ocrScript;
    if (!ocrWorker) {
      ocrWorker = await window.Tesseract.createWorker(['eng','jpn']);
      await ocrWorker.setParameters({tessedit_pageseg_mode:'11'});
    }
    let {data:scan} = await ocrWorker.recognize(file);
    let result = photoCandidates(scan.text);
    if (!result.trusted || !result.brand || (result.opamp && !result.architecture)) {
      if (!englishWorker) {
        englishWorker = await window.Tesseract.createWorker('eng');
        await englishWorker.setParameters({tessedit_pageseg_mode:'11'});
      }
      const appendScan = text => {
        scan.text += '\n' + text.trim();
        result = photoCandidates(scan.text);
      };
      try {
        appendScan(await readLabelCrop(englishWorker, thumbnail, 0, .5));
        if (!result.trusted) appendScan(await readLabelCrop(englishWorker, thumbnail, .06, .36));
      } catch {
        // A crop can fail on an image format the OCR worker can still decode.
      }
      if (!result.trusted || !result.brand) {
        const {data:english} = await englishWorker.recognize(file);
        appendScan(english.text);
      }
    }
    $('read-text').value = scan.text.trim();
    purchaseFlow.setText(scan.text);
    detectedArchitecture = result.architecture;
    $('photo-architecture').hidden = !detectedArchitecture;
    $('photo-architecture').textContent = tr('読み取った入力方式：','Detected input architecture: ') + detectedArchitecture;
    if (myView && !type && result.opamp) {
      $('category').value = 'opamp';
      $('category').onchange();
    }
    applyPhotoArchitecture();
    if (result.brand && !brandChoice.value) setBrandChoice(result.brand);
    if (!form.elements.model.value) form.elements.model.value = result.labeled || (result.candidates.length === 1 ? result.candidates[0] : '');
    const alternatives = result.candidates.filter(candidate => candidate !== form.elements.model.value);
    for (const candidate of alternatives) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = candidate;
      button.onclick = () => {
        form.elements.model.value = candidate;
        updateCatalogReference();
      };
      hints.append(button);
    }
    updateCatalogReference();
    hints.hidden = !alternatives.length;
    $('photo-text').hidden = !$('read-text').value;
    $('photo-status').textContent = result.candidates.length
      ? tr('写真と照らし合わせて、メーカーと型番を確認してください。','Check the manufacturer and model against the photo.')
      : tr('型番を読み取れませんでした。写真を見ながら入力できます。','No model was recognized. You can enter it using the photo.');
  } catch {
    try { await ocrWorker?.terminate(); } catch {}
    ocrWorker = undefined;
    try { await englishWorker?.terminate(); } catch {}
    englishWorker = undefined;
    $('photo-status').textContent = tr('読み取れませんでした。ラベルを撮り直すか、メーカーと型番を入力してください。','Could not read the label. Try another photo or enter the manufacturer and model.');
  } finally {
    photoButtons.forEach(button => { button.disabled = false; });
    input.value = '';
  }
}
$('camera').onchange = event => scanPhoto(event,purchaseFlow.enabled() ? 'tag' : 'label');
$('photo').onchange = event => scanPhoto(event,purchaseFlow.enabled() ? 'tag' : 'label');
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
if(myView&&!shopView&&params.has('candidate')){
  const candidate=wanted.find(item=>item.id===params.get('candidate'));
  if(candidate)openWanted(candidate);
  else $('notice').textContent=tr('引き継ぐ店頭記録が見つかりませんでした。','The saved store check was not found.');
}


if (!myView && type !== 'opamp') {
  fetch('equipment-catalog.json')
    .then(response => response.ok ? response.json() : {})
    .then(catalog => {
      for (const model of catalog[type] || []) {
        const key = modelKey(model.brand, model.model);
        publicModels.set(key, {...model, key});
      }
      render();
    })
    .catch(() => {});
}
