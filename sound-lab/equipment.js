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
const type = Object.hasOwn(categories, params.get('type')) ? params.get('type') : myView ? 'cd' : 'other';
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
const fields = [...(fieldsByType[type] || []), ['周波数特性・測定条件','Frequency response and test conditions'], ['機能・備考','Features and notes']];
const labels = {
  'category-label':['登録する機器の種類','Equipment type'],
  export:['マイ機材を書き出す（JSON）','Export My Equipment (JSON)'],
  back:['← 機器の種類へ','← Equipment types'], 'choose-title':['機種一覧','Models'],
  'maker-label':['メーカー（任意）','Manufacturer (optional)'], 'search-label':['メーカー・型番で検索','Search by manufacturer or model'],
  'add-title':['一覧にない機種を追加','Add an unlisted model'], 'photo-label':['型番ラベルの写真から入力（任意）','Read a model label from a photo (optional)'],
  'photo-result-label':['写真から読み取った文字','Text read from photo'], 'photo-hint':['読み取った文字を確認し、メーカーと型番に転記してください。','Check the extracted text and copy the manufacturer and model.'],
  'brand-label':['メーカー','Manufacturer'], 'model-label':['型番','Model'],
  lookup:['メーカーの仕様を検索 ↗','Search for manufacturer specifications ↗'],
  'source-label':['仕様の出典URL（任意）','Specification source URL (optional)'],
  temporary:['今回の比較に追加','Add to this comparison'], remember:['追加してマイ機材に保存','Add and save to My Equipment'],
  'compare-title':['STEP 3　スペックを比較','STEP 3 — Compare specifications']
};
for (const [id, words] of Object.entries(labels)) $(id).textContent = tr(...words);
$('heading').textContent = tr('STEP 2　機種を選ぶ','STEP 2 — Choose models') + ' · ' + tr(...categories[type]);
$('back').href = './?lang=' + tr('ja', 'en') + '#comparison-categories';
const form = $('add');
const publicModels = new Map();
const personalModels = new Map(Array.isArray(saved[type]) ? saved[type].map(model => [model.key, model]) : []);
const temporaryModels = new Map();
const chosen = new Set();
if (type === 'opamp' && !myView) {
  for (const record of data) {
    const key = modelKey(record.brand, record.name);
    publicModels.set(key, {
      key, brand:record.brand, model:record.name, source:record.source || '',
      specs:[record.input, record.ch, record.voltage, record.package, record.sr, record.gbw].map(value => value == null ? '' : String(value))
    });
  }
}
if (myView) {
  $('my-options').hidden = false;
  $('heading').textContent = tr('マイ機材登録','My Equipment registration');
  $('add-panel').open = true;
  const order = ['cd','lp','dac','preamp','power','integrated','opamp','speaker','other'];
  $('category').replaceChildren(...order.map(key => new Option(tr(...categories[key]), key, false, key === type)));
  $('category').onchange = () => {
    params.set('type', $('category').value);
    location.search = params.toString();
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
for (const [i, words] of fields.entries()) {
  const label = document.createElement('label');
  label.textContent = tr(...words);
  const input = document.createElement('input');
  input.name = 'spec' + i;
  input.maxLength = 240;
  label.append(input);
  $('specs').append(label);
}
function render() {
  const models = listedModels();
  $('export').disabled = !Object.values(saved).some(list => Array.isArray(list) && list.length);
  const maker = $('maker');
  const previous = maker.value;
  const makers = [...new Set([...models.values()].map(model => model.brand))].sort((a,b) => a.localeCompare(b));
  maker.replaceChildren(new Option(tr('すべてのメーカー','All manufacturers'), ''), ...makers.map(name => new Option(name,name)));
  maker.value = makers.includes(previous) ? previous : '';
  const query = $('search').value.trim().toLowerCase();
  const visible = [...models.values()].filter(model => (!maker.value || maker.value === model.brand) && (model.brand + ' ' + model.model).toLowerCase().includes(query));
  $('models').replaceChildren();
  if (!visible.length) $('models').textContent = models.size ? tr('条件に一致する機種がありません。','No models match.') : tr('機種一覧は準備中です。下から機種を追加できます。','The catalog is in preparation. You can add your own models below.');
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
    $('models').append(label);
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
  sources.insertCell().textContent = tr('出典','Source');
  for (const m of entries) {
    const cell = sources.insertCell();
    if (!/^https?:\/\//i.test(m.source)) { cell.textContent = '—'; continue; }
    const link = document.createElement('a');
    link.href = m.source;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = tr('参照元 ↗','Source ↗');
    cell.append(link);
  }
  box.append(table);
}
$('maker').onchange = render;
$('search').oninput = render;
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
form.onsubmit = event => {
  event.preventDefault();
  const data = new FormData(form);
  const brand = data.get('brand').trim(), model = data.get('model').trim();
  if (!brand || !model) return;
  const key = modelKey(brand, model);
  const entry = {key, brand, model, source:data.get('source').trim(), specs:fields.map((_, i) => data.get('spec'+i).trim())};
  temporaryModels.set(key, entry);
  if (chosen.size < 8) chosen.add(key);
  let message = chosen.has(key) ? tr('比較に追加しました。','Added to the comparison.') : tr('機種一覧に追加しました。比較は最大8機種です。','Added to the list. Compare up to 8 models.');
  if (event.submitter?.value === 'save') {
    saved[type] = [...(saved[type] || []).filter(item => item.key !== key), entry];
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved));
      personalModels.set(key, entry);
      message += tr(' このブラウザに保存しました。',' Saved in this browser.');
    } catch {
      message += tr(' ブラウザに保存できませんでした。',' The browser could not save it.');
    }
  }
  $('notice').textContent = message;
  render();
};
let ocrScript;
$('photo').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  const input = event.target;
  input.disabled = true;
  $('photo-text').hidden = true;
  $('photo-status').textContent = tr('写真から文字を読み取っています…','Reading text from photo…');
  let worker;
  try {
    ocrScript ||= new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
      script.onload = resolve;
      script.onerror = () => { ocrScript = undefined; script.remove(); reject(new Error('OCR load failed')); };
      document.head.append(script);
    });
    await ocrScript;
    worker = await window.Tesseract.createWorker(['eng','jpn']);
    const {data} = await worker.recognize(file);
    $('read-text').value = data.text.trim();
    const modelLine = data.text.match(/^(?:MODEL(?: NO\.?)?|型番|品番)\s*[:：]?\s*([A-Z0-9][A-Z0-9._/ -]{1,40})\s*$/im);
    const makerLine = data.text.match(/^(?:MANUFACTURER|BRAND|メーカー)\s*[:：]\s*(.+)$/im);
    if (modelLine && !form.elements.model.value) form.elements.model.value = modelLine[1].trim();
    if (makerLine && !form.elements.brand.value) form.elements.brand.value = makerLine[1].trim();
    $('photo-text').hidden = !$('read-text').value;
    $('photo-status').textContent = $('read-text').value ? '' : tr('文字が見つかりませんでした。','No text was detected.');
  } catch {
    $('photo-status').textContent = tr('読み取れませんでした。ラベルを明るく撮り直すか、メーカーと型番を入力してください。','Could not read the photo. Try a clearer photo or enter the manufacturer and model.');
  } finally {
    try { await worker?.terminate(); } finally { input.disabled = false; input.value = ''; }
  }
};
render();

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
