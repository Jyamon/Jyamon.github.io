'use strict';

const equipmentTransfer = (() => {
  const dimensions = [
    ['width', '外寸 幅（mm）', 'Width (mm)'],
    ['height', '外寸 高さ（mm）', 'Height (mm)'],
    ['depth', '外寸 奥行（mm）', 'Depth (mm)']
  ];
  const space = [
    ['spaceWidth', '置き場所の内寸 幅（mm）', 'Available width (mm)'],
    ['spaceHeight', '置き場所の内寸 高さ（mm）', 'Available height (mm)'],
    ['spaceDepth', '置き場所の内寸 奥行（mm）', 'Available depth (mm)']
  ];
  const excelSpecFields = {
    cd:[
      ['周波数特性','Frequency response','周波数特性・測定条件','Frequency response and test conditions'],
      ['S/N比','S/N ratio','Signal-to-noise ratio'],
      ['出力レベル','Output level','アナログ出力レベル','Analog output level'],
      ['デジタル出力（光・同軸）','Digital outputs (optical / coaxial)','デジタル出力'],
      ['対応ディスク','Supported discs']
    ],
    dvd:[['対応ディスク','Supported discs'],['出力端子','Outputs'],['周波数特性','Frequency response','周波数特性・測定条件','Frequency response and test conditions']],
    lp:[
      ['回転数','Speeds'],
      ['回転数偏差','Speed deviation'],
      ['ワウ・フラッター','Wow and flutter'],
      ['S/N比','S/N ratio','Signal-to-noise ratio'],
      ['ドライブ方式','Drive type','駆動方式'],
      ['トーンアーム形式','Tonearm type'],
      ['カートリッジ','Cartridge','対応カートリッジ','Compatible cartridges']
    ],
    dac:[
      ['入力（USB・光・同軸・Bluetooth）','Inputs (USB / optical / coaxial / Bluetooth)','入力端子','Inputs'],
      ['対応フォーマット（PCM・DSDの上限）','Supported formats (max PCM / DSD)','対応PCM・DSD','Supported PCM and DSD formats','対応サンプリング周波数','Supported sample rates'],
      ['出力端子（RCA・XLR）','Outputs (RCA / XLR)','出力端子','Outputs'],
      ['出力レベル','Output level','アナログ出力レベル','Analog output level'],
      ['DACチップ','DAC chip']
    ],
    preamp:[
      ['入力端子数','Number of inputs'],
      ['出力端子','Outputs'],
      ['ゲイン','Gain','ゲイン（dB）','Gain (dB)'],
      ['S/N比','S/N ratio','Signal-to-noise ratio'],
      ['周波数特性','Frequency response','周波数特性・測定条件','Frequency response and test conditions'],
      ['フォノ入力（MM・MC）','Phono input (MM / MC)','フォノ入力（MM／MC）']
    ],
    integrated:[
      ['出力（W×ch）','Output (W × ch)','定格出力（W・負荷Ω・測定条件）','Rated power (W, load Ω and test conditions)'],
      ['S/N比','S/N ratio','Signal-to-noise ratio'],
      ['周波数特性','Frequency response','周波数特性・測定条件','Frequency response and test conditions'],
      ['入力端子数','Number of inputs'],
      ['フォノ入力（MM・MC）','Phono input (MM / MC)','フォノ入力（MM／MC）'],
      ['トーンコントロール','Tone control']
    ],
    power:[
      ['出力（W×ch）','Output (W × ch)','定格出力（W・負荷Ω・測定条件）','Rated power (W, load Ω and test conditions)'],
      ['S/N比','S/N ratio','Signal-to-noise ratio'],
      ['周波数特性','Frequency response','周波数特性・測定条件','Frequency response and test conditions'],
      ['入力感度','Input sensitivity'],
      ['ダンピングファクター','Damping factor']
    ],
    opamp:[
      ['回路数','Channels'],
      ['入力方式','Input architecture'],
      ['スルーレート','Slew rate','スルーレート（V/µs）','Slew rate (V/µs)'],
      ['GBW','GBW','ゲイン帯域幅（MHz）','Gain bandwidth (MHz)','ゲイン帯域幅','Gain bandwidth'],
      ['電源電圧','Supply voltage'],
      ['ノイズ','Noise','入力電圧ノイズ','Input voltage noise'],
      ['パッケージ','Package']
    ],
    speaker:[
      ['方式','Enclosure type'],
      ['ユニット構成','Driver configuration'],
      ['再生周波数帯域','Frequency range','周波数特性','Frequency response','周波数特性・測定条件','Frequency response and test conditions'],
      ['能率','Sensitivity','感度（dB・測定条件）','Sensitivity (dB and test conditions)'],
      ['インピーダンス','Impedance','公称インピーダンス（Ω）','Nominal impedance (Ω)'],
      ['許容入力','Power handling']
    ],
    other:[['仕様（自由記入）','Specifications (free text)','仕様','Specifications']]
  };
  const excelCommonColumns = [
    ['brand','メーカー','Manufacturer'], ['model','型番','Model'],
    ['listPrice','定価','Original list price (JPY)'], ['releaseYear','発売年','Release year'],
    ['basePrice','自分の購入価格','Purchase price before shipping (JPY)'], ['shippingCost','送料','Shipping (JPY)'],
    ['date','購入日','Purchase date'], ['condition','購入時の区分','Condition at purchase'],
    ['shop','店舗名','Store and branch'], ['size','外寸','Dimensions (W × H × D in mm)'], ['notes','備考','Notes'], ['sacdSupport','SACD対応','SACD support']
  ];
  const text = value => String(value ?? '').trim();
  const normalize = value => text(value).normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const modelsFor = (saved,category) => Array.isArray(saved[category]) ? saved[category] : [];
  const specKey = label => 'named:' + label;
  function formatSize(values) {
    return values?.some(Boolean) ? values.map(value => value ?? '—').join(' × ') + ' mm' : '';
  }
  function readSize(value) {
    const parts = text(value).normalize('NFKC').split(/[×xX*、,]/).map(part => part.trim());
    if (parts.length !== 3) return null;
    const match = part => part.match(/^(\d+(?:\.\d+)?)\s*(mm|cm|m)?$/i);
    const overallUnit = match(parts[2])?.[2]?.toLowerCase() || 'mm';
    const scale = {mm:1,cm:10,m:1000};
    const values = parts.map(part => {
      if (!part || /^[—–-]$/.test(part)) return null;
      const parsed = match(part);
      return parsed ? Number(parsed[1]) * scale[parsed[2]?.toLowerCase() || overallUnit] : NaN;
    });
    return values.every(value => value === null || (Number.isFinite(value) && value >= 0.1)) ? values : null;
  }
  const unsafeCsv = /^[\s']*[=+\-@]|^[\t\r\n]/;
  const escapeCsv = value => {
    const raw = typeof value === 'string' && unsafeCsv.test(value) ? "'" + value : String(value ?? '');
    return /[",\r\n]/.test(raw) ? '"' + raw.replaceAll('"', '""') + '"' : raw;
  };
  const writeCsv = rows => '\uFEFF' + rows.map(row => row.map(escapeCsv).join(',')).join('\r\n') + '\r\n';

  function readCsv(bytes) {
    let input;
    try { input = new TextDecoder('utf-8', {fatal:true}).decode(bytes); }
    catch { input = new TextDecoder('shift_jis', {fatal:true}).decode(bytes); }
    const rows = [];
    let row = [], cell = '', quoted = false, closed = false;
    const pushCell = () => {
      row.push(cell.startsWith("'") && unsafeCsv.test(cell.slice(1)) ? cell.slice(1) : cell);
      cell = '';
      closed = false;
    };
    for (let i = 0; i < input.length; i++) {
      const char = input[i];
      if (quoted) {
        if (char === '"' && input[i + 1] === '"') { cell += '"'; i++; }
        else if (char === '"') { quoted = false; closed = true; }
        else cell += char;
      } else if (char === ',') {
        pushCell();
      } else if (char === '\r' || char === '\n') {
        if (char === '\r' && input[i + 1] === '\n') i++;
        pushCell();
        rows.push(row);
        row = [];
      } else if (char === '"' && !cell && !closed) {
        quoted = true;
      } else {
        if (closed || char === '"') throw new Error('Invalid CSV quoting');
        cell += char;
      }
    }
    if (quoted) throw new Error('Unclosed CSV field');
    if (row.length || cell || closed) { pushCell(); rows.push(row); }
    return rows;
  }

  function createCodec({tr,categories,fieldsFor,referenceFields,conditions,stages,standardBrand,modelKey,safeReference}) {
    const specFields = [...new Map(Object.keys(categories).flatMap(fieldsFor).map(names => [names[0],names])).values()];
    const columns = [
      ['brand','メーカー','Manufacturer','ブランド','Brand'],
      ['model','型番','Model','機種名'],
      ['category','登録する機器の種類','Equipment type','機器の種類','種類'],
      ['sacdSupport','SACD対応','SACD support','SACD再生（SACD層）','SACD playback (SACD layer)'],
      ['listPrice','定価（円）','Original list price (JPY)','定価','定価（発売当時の価格・円）'],
      ['releaseYear','発売年','Release year'],
      ['basePrice','購入価格（本体・円）','Purchase price before shipping (JPY)','購入価格','自分の購入価格','購入価格（円）'],
      ['shippingCost','送料（円）','Shipping (JPY)','送料','送料（任意・円）'],
      ['date','購入日','Purchase date'],
      ['condition','購入時の区分','Condition at purchase','区分'],
      ['shop','店舗名','Store and branch','店舗名（支店まで）'],
      ...dimensions, ...space,
      ['comparables','比較する価格','Comparable prices','比較する価格（円、改行で複数）'],
      ...specFields.map(([ja,en]) => ['spec:' + ja, ja, en]),
      ['specifications','追加仕様（項目: 値）','Additional specifications (name: value)','追加仕様','仕様'],
      ['notes','購入時の症状・値札の備考','Symptoms / tag notes at purchase','備考'],
      ...referenceFields,
      ['backup','保存情報（自動出力）','Backup metadata (generated)']
    ];
    const aliases = new Map([...columns,...excelCommonColumns].flatMap(([key,...labels]) => labels.map(label => [normalize(label),key])));
    const commonKeys = new Set(excelCommonColumns.map(([key]) => key));
    const categoryAliases = new Map(Object.entries(categories).flatMap(([key,names]) =>
      [key,...names].map(name => [normalize(name),key])));
    for (const [key, labels] of Object.entries({dvd:['DVDプレーヤー','Blu-rayプレーヤー','ブルーレイプレーヤー','DVD player','Blu-ray player'],lp:['LPプレーヤー','レコードプレーヤー'],power:['メインアンプ'],speaker:['スピーカ','Speaker'],opamp:['OP AMP','オペアンプIC']})) {
      labels.forEach(label => categoryAliases.set(normalize(label),key));
    }
    const conditionAliases = new Map(conditions.flatMap(([key,...labels]) =>
      [key,...labels].map(label => [normalize(label), key])));
    const isObject = value => value && typeof value === 'object' && !Array.isArray(value);

    function exportRows(saved,sheetType) {
      const sheetSpecs = sheetType ? (excelSpecFields[sheetType]||[]) : [];
      const outputColumns = sheetType ? [
        ...excelCommonColumns,...sheetSpecs.map(([ja,en]) => [specKey(ja),ja,en])
      ] : columns;
      const header = outputColumns.map(([,ja,en]) => tr(ja,en));
      const types = sheetType ? [[sheetType,categories[sheetType]]] : Object.entries(categories);
      const canonical=CvalGearBrands.labeler(CvalGearBrands.registered(saved));
      const rows = types.flatMap(([category,names]) => modelsFor(saved,category).map(model => {
        const purchase = model.purchase;
        const events = purchase?.events || [];
        const values = {
          brand:canonical(model.brand), model:model.model, category:tr(...names),
          sacdSupport:['cd','dvd'].includes(category)?({yes:tr('対応','Supported'),no:tr('非対応','Not supported'),unknown:tr('未確認','Not verified')}[model.sacdSupport]||''):'',
          listPrice:purchase?.listPrice ?? model.listPrice, releaseYear:purchase?.releaseYear ?? model.releaseYear,
          basePrice:purchase?.basePrice ?? purchase?.price, shippingCost:purchase?.shippingCost,
          date:purchase?.date, condition:conditions.find(([key]) => key === purchase?.condition)?.slice(1) ?? [],
          shop:purchase?.shop, comparables:purchase?.comparables, notes:events[0]?.symptoms ?? purchase?.notes,
          specifications:model.specifications && Object.keys(model.specifications).length ? JSON.stringify(model.specifications) : '',
          backup:purchase || model.specSources ? JSON.stringify({id:purchase?.id, events:purchase?.events, location:purchase?.location, sources:model.specSources}) : ''
        };
        values.condition = tr(...values.condition) || '';
        const size = purchase?.dimensions ?? model.dimensions;
        if (sheetType) {
          values.size = formatSize(size);
          const formSpecs = fieldsFor(category).map((labels,index) => [labels,model.specs?.[index]])
            .filter(([,value]) => text(value));
          const namedSpecs = Object.entries(model.specifications || {}).filter(([,value]) => text(value));
          const localized = formSpecs.flatMap(([labels,value]) => labels.map(label => [label,value]));
          const known = new Map([...localized,...namedSpecs].map(([label,value]) => [normalize(label),value]));
          values.notes ||= known.get(normalize('機能・備考')) || known.get(normalize('備考')) || known.get('notes');
          for (const labels of sheetSpecs) {
            const match = labels.map(normalize).find(label => known.has(label));
            values[specKey(labels[0])] = known.get(match);
          }
          if (category === 'other' && !values[specKey('仕様（自由記入）')]) {
            const fallback = [...formSpecs.map(([[ja,en],value]) => [tr(ja,en),value]),...namedSpecs];
            values[specKey('仕様（自由記入）')] = fallback
              .filter(([label]) => !['機能・備考','Features and notes','備考','Notes'].includes(label))
              .map(([label,value]) => label + ': ' + value).join('\n');
          }
        } else {
          dimensions.forEach(([key],index) => { values[key] = size?.[index]; });
          space.forEach(([key],index) => { values[key] = purchase?.space?.[index]; });
          fieldsFor(category).forEach(([ja],index) => { values['spec:'+ja] = model.specs?.[index]; });
          referenceFields.forEach(([key]) => { values[key] = safeReference(model[key]); });
        }
        return outputColumns.map(([key]) => values[key] ?? '');
      }));
      return [header,...rows];
    }

    function exportTables(saved,format) {
      if (format === 'csv') return [{rows:exportRows(saved)}];
      return Object.entries(categories).map(([category,names]) => ({
        name:tr(...names),
        rows:exportRows(saved,category)
      }));
    }

    function manufacturerTemplate(saved={}){
      const header=exportRows({})[0],used=new Set();
      return [...CvalGearBrands.unique([...CvalGearBrands.all,...CvalGearBrands.registered(saved)]),'その他メーカー'].map(brand=>({name:CvalGearBrands.sheetName('メーカー_'+brand,used),rows:[header.slice()]}));
    }
    const legacyNames = new Set(['マイ機材','My Equipment'].map(normalize));
    const legacyRepairNames = new Set(['購入・修理記録','Purchases and Repairs'].map(normalize));
    function inspectTables({tables,excelDate},saved) {
      const seen = new Map(Object.keys(categories).map(category => [category, [...modelsFor(saved,category)]]));
      const legacyWorkbook = tables.some(({name}) => legacyNames.has(normalize(name)));
      const canonical=CvalGearBrands.labeler(CvalGearBrands.registered(saved));
      return tables.flatMap(({name,rows,firstRow = 0}) => {
        if (legacyWorkbook && legacyRepairNames.has(normalize(name))) return [];
        return inspectSheet(name,rows,firstRow,seen,excelDate,tables.length === 1,canonical);
      });
    }

    function inspectSheet(name,rows,firstRow,seen,excelDate,allowLegacySingleSheet,canonical) {
      const headerIndex = rows.findIndex(row => row.some(value => text(value)));
      if (headerIndex < 0) return [];
      const sheetType = categoryAliases.get(normalize(name));
      const manufacturerSheet=String(name||'').startsWith('メーカー_');
      const namedBrand=manufacturerSheet?CvalGearBrands.all.find(brand=>CvalGearBrands.identity('メーカー_'+brand)===CvalGearBrands.identity(name)):'';
      const sheetSpecs = excelSpecFields[sheetType] || [];
      const namedHeaders = new Map(sheetSpecs.flatMap(([ja,en]) =>
        [ja,en].map(label => [normalize(label),specKey(ja)])));
      const normalizedHeaders = rows[headerIndex].map(normalize);
      // Older workbooks used three separate columns for dimensions.
      const typedLayout = sheetType && normalizedHeaders.some(label => aliases.get(label) === 'size');
      const header = normalizedHeaders.map(label => {
        const key = aliases.get(label);
        return namedHeaders.get(label) || (!typedLayout || commonKeys.has(key) ? key : undefined);
      });
      const sheetError = message => [{sheet:name,line:firstRow + headerIndex + 1,details:[],reasons:[message]}];
      const legacySheet = !name || manufacturerSheet || legacyNames.has(normalize(name)) || (allowLegacySingleSheet && header.includes('category'));
      if (!sheetType && !legacySheet) {
        return sheetError(tr('シート名を機器の種類に合わせてください。','Use an equipment type as the worksheet name.'));
      }
      const required = sheetType ? ['brand','model'] : ['brand','model','category'];
      if (!required.every(key => header.includes(key))) {
        return sheetError(sheetType
          ? tr('「メーカー」と「型番」の列が必要です。','Manufacturer and Model columns are required.')
          : tr('「メーカー」「型番」「登録する機器の種類」の列が必要です。テンプレートをご確認ください。','Manufacturer, Model, and Equipment type columns are required. Check the template.'));
      }
      const recognized = header.filter(Boolean);
      if (new Set(recognized).size !== recognized.length) {
        return sheetError(tr('同じ項目の列が複数あります。','The file has duplicate columns.'));
      }
      const signature = purchase => JSON.stringify([
        purchase?.basePrice ?? purchase?.price ?? null, purchase?.shippingCost ?? null, purchase?.date || '',
        purchase?.condition || 'unknown', normalize(purchase?.shop)
      ]);
      return rows.slice(headerIndex + 1).flatMap((cells,index) => {
        if (!cells.some(value => text(value))) return [];
        const values = Object.fromEntries(header.flatMap((key,column) => key ? [[key,cells[column]]] : []));
        const report = {
          sheet:name,
          line:firstRow + headerIndex + index + 2,
          title:[text(values.brand), text(values.model)].filter(Boolean).join(' '),
          type:text(values.category),
          details:header.flatMap((key,column) =>
            key && key !== 'backup' && !(sheetType && key === 'category') && text(cells[column])
              ? [[text(rows[headerIndex][column]), text(cells[column])]] : []),
          reasons:[]
        };
        const error = message => report.reasons.push(message);
        const invalid = key => {
          const [,ja,en] = [...excelCommonColumns,...columns].find(column => column[0] === key);
          error(tr(tr(ja,en) + 'の値を確認してください。', 'Check the value for ' + tr(ja,en) + '.'));
        };
        const number = (key, min, max = Number.MAX_SAFE_INTEGER, integer = true) => {
          if (!text(values[key])) return null;
          const raw = text(values[key]).normalize('NFKC').replace(/^[¥￥]\s*|\s*円$/g, '').trim();
          const result = Number(raw.replaceAll(',', ''));
          if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(raw) || !Number.isFinite(result) ||
            result < min || result > max || (integer && !Number.isInteger(result))) {
            invalid(key);
            return null;
          }
          return result;
        };
        const json = key => {
          if (!text(values[key])) return {};
          try {
            const value = JSON.parse(text(values[key]));
            if (isObject(value)) return value;
          } catch {}
          invalid(key);
          return {};
        };
        const unsupported = cells.flatMap((value,column) => text(value) && !header[column]
          ? [text(rows[headerIndex][column]) || tr(`${column + 1}列目`, `column ${column + 1}`)] : []);
        if (unsupported.length) error(tr('対応していない列があります: ', 'Unsupported columns: ') + unsupported.join(' / '));
        const brand = canonical(text(values.brand)||namedBrand||''), model = text(values.model);
        report.title=[brand,model].filter(Boolean).join(' ');
        const category = sheetType || categoryAliases.get(normalize(values.category));
        if (!brand || brand.length > 80) invalid('brand');
        if (!model || model.length > 100) invalid('model');
        if (!category) invalid('category');
        else report.type = tr(...categories[category]);
        const sacdRaw=normalize(values.sacdSupport);const sacdMap={'対応':'yes','supported':'yes','yes':'yes','非対応':'no','notsupported':'no','no':'no','未確認':'unknown','notverified':'unknown','unknown':'unknown'};const sacdStatus=Object.hasOwn(sacdMap,sacdRaw)?sacdMap[sacdRaw]:undefined;
        if(sacdRaw&&!sacdStatus)invalid('sacdSupport');
        const listPrice = number('listPrice',1), releaseYear = number('releaseYear',1,9999);
        const basePrice = number('basePrice',1), shippingCost = number('shippingCost',0);
        const price = basePrice === null ? null : basePrice + (shippingCost ?? 0);
        if (price !== null && !Number.isSafeInteger(price)) invalid('basePrice');
        const condition = conditionAliases.get(normalize(values.condition)) || 'unknown';
        if (text(values.condition) && !conditionAliases.has(normalize(values.condition))) invalid('condition');
        const date = parseDate(values.date, excelDate);
        if (text(values.date) && !date) invalid('date');
        const shop = text(values.shop), notes = text(values.notes), comparables = text(values.comparables);
        if (shop.length > 120) invalid('shop');
        if (notes.length > 1200) invalid('notes');
        const separateSize = dimensions.map(([key]) => number(key,0.1,Number.MAX_SAFE_INTEGER,false));
        const combinedSize = text(values.size) ? readSize(values.size) : null;
        if (text(values.size) && !combinedSize) {
          error(tr('外寸は幅 × 高さ × 奥行（mm）で入力してください。','Enter dimensions as W × H × D in mm.'));
        }
        const size = combinedSize || separateSize;
        const available = space.map(([key]) => number(key,0.1,Number.MAX_SAFE_INTEGER,false));
        const backup = json('backup');
        const id = typeof backup.id === 'string' && /^[\w-]{1,128}$/.test(backup.id) ? backup.id : '';
        if (backup.id && !id) invalid('backup');
        const hasEvents = Array.isArray(backup.events) && backup.events.length && backup.events.every(event =>
          isObject(event) && typeof event.date === 'string' && (!event.date || parseDate(event.date)) &&
          stages.some(([key]) => key === event.stage) &&
          ['symptoms','action','remaining'].every(key => typeof event[key] === 'string'));
        if (backup.events !== undefined && !hasEvents) invalid('backup');
        const location = backup.location;
        if (location !== undefined && (!isObject(location) || !Number.isFinite(location.lat) || Math.abs(location.lat) > 90 ||
          !Number.isFinite(location.lng) || Math.abs(location.lng) > 180)) invalid('backup');
        const sources = isObject(backup.sources) ? Object.fromEntries(Object.entries(backup.sources)
          .map(([name,value]) => [name,safeReference(value)]).filter(([,value]) => value)) : {};
        const specsText = text(values.specifications);
        let specifications = {};
        if (specsText.startsWith('{')) {
          specifications = json('specifications');
          if (Object.values(specifications).some(value => !['string','number'].includes(typeof value))) invalid('specifications');
        } else if (specsText) {
          const lines = specsText.split(/\r?\n/).filter(line => line.trim());
          const pairs = lines.map(line => /^\s*([^:：]+?)\s*[:：]\s*(.+?)\s*$/.exec(line));
          if (pairs.every(Boolean)) specifications = Object.fromEntries(pairs.map(([,key,value]) => [key,value]));
          else specifications = { [tr('仕様','Specifications')]:specsText };
        }
        specifications = {...specifications,...Object.fromEntries(sheetSpecs.flatMap(([ja]) => {
          const value = text(values[specKey(ja)]);
          return value ? [[ja,value]] : [];
        }))};
        const references = Object.fromEntries(referenceFields.map(([key]) => {
          const value = text(values[key]), safe = safeReference(value);
          if (value && !safe) invalid(key);
          return [key,safe];
        }));
        if (report.reasons.length) return [report];
        const identity = modelKey(brand,model);
        const hasPurchase = Boolean(id || hasEvents || location || date || shop || notes || comparables ||
          condition !== 'unknown' || basePrice !== null || shippingCost !== null || size.some(Boolean) || available.some(Boolean));
        const existing = seen.get(category);
        if (existing.some(item => modelKey(canonical(item.brand),item.model) === identity &&
          (id ? item.purchase?.id === id : !hasPurchase || signature(item.purchase) === signature({
            basePrice,shippingCost,date,condition,shop
          })))) {
          error(tr('同じ機材の記録が登録済みか、このファイル内で重複しています。','This record already exists or is duplicated in this file.'));
          return [report];
        }
        const purchaseId = hasPurchase ? id || crypto.randomUUID() : '';
        const entry = {
          key:hasPurchase ? JSON.stringify([identity,purchaseId]) : identity,
          brand,model,...references,
          ...(sacdStatus?{sacdSupport:sacdStatus}:{}),
          specs:fieldsFor(category).map(([ja]) => text(values['spec:'+ja])),
          ...(Object.keys(specifications).length ? {specifications} : {}),
          ...(Object.keys(sources).length ? {specSources:sources} : {})
        };
        if (hasPurchase) {
          const events = hasEvents ? backup.events.map(({date,stage,symptoms,action,remaining}) =>
            ({date,stage,symptoms,action,remaining})) : [{date,stage:'purchased',symptoms:notes,action:'',remaining:''}];
          events[0].symptoms = notes;
          entry.purchase = {id:purchaseId,date,price,basePrice,shippingCost,listPrice,releaseYear,condition,shop,
            dimensions:size,space:available,comparables,events,...(location ? {location:{lat:location.lat,lng:location.lng}} : {})};
        } else {
          Object.assign(entry,{listPrice,releaseYear,dimensions:size});
        }
        existing.push(entry);
        return [{...report,category,entry}];
      });
    }
    return {exportTables,inspectTables,manufacturerTemplate};
  }

  function parseDate(value, excelDate) {
    if (!text(value)) return '';
    const parsed = typeof value === 'number' ? excelDate?.(value) : null;
    const match = text(value).normalize('NFKC').match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})(?:日)?$/);
    const parts = parsed ? [parsed.y,parsed.m,parsed.d] : match?.slice(1).map(Number);
    if (!parts) return '';
    const [year,month,day] = parts;
    if (year < 1000 || year > 9999) return '';
    const date = new Date(Date.UTC(year,month - 1,day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
      ? [year,month,day].map(part => String(part).padStart(2,'0')).join('-') : '';
  }

  let sheetLibrary;
  function loadExcel() {
    sheetLibrary ||= new Promise((resolve,reject) => {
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
    return sheetLibrary;
  }

  async function readFile(file) {
    const format = file.name.split('.').at(-1).toLowerCase();
    if (format === 'csv') return {tables:[{rows:readCsv(await file.arrayBuffer())}]};
    if (format !== 'xlsx') throw new Error('Unsupported file extension');
    const [xlsx, bytes] = await Promise.all([loadExcel(),file.arrayBuffer()]);
    const workbook = xlsx.read(bytes);
    return {
      tables:workbook.SheetNames.map(name => {
        const sheet = workbook.Sheets[name];
        const range = sheet?.['!ref'] && xlsx.utils.decode_range(sheet['!ref']);
        const rows = range ? xlsx.utils.sheet_to_json(sheet,{header:1,raw:true,defval:''}) : [];
        return {name,rows,firstRow:range ? range.s.r : 0};
      }),
      excelDate:value => xlsx.SSF.parse_date_code(value,{date1904:Boolean(workbook.Workbook?.WBProps?.date1904)})
    };
  }

  async function download(tables,format,name) {
    if (format === 'xlsx') {
      const xlsx = await loadExcel();
      const workbook = xlsx.utils.book_new();
      for (const {name:sheetName,rows} of tables) {
        const sheet = xlsx.utils.aoa_to_sheet(rows);
        if(sheetName==='関連資料'){
          const col=rows[0].indexOf('動画URL');
          if(col>=0)for(let i=1;i<rows.length;i++){
            const cell=sheet[xlsx.utils.encode_cell({r:i,c:col})];
            if(!cell||typeof cell.v!=='string')continue;
            try{const url=new URL(cell.v);if(url.protocol==='https:'&&['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(url.hostname)&&!url.username&&!url.password)cell.l={Target:url.href};}catch{}
          }
        }
        sheet['!autofilter'] = {ref:sheet['!ref']};
        sheet['!cols'] = rows[0].map(label => ({wch:Math.max(16,Math.min(42,label.length * 2))}));
        xlsx.utils.book_append_sheet(workbook,sheet,sheetName);
      }
      xlsx.writeFile(workbook,name+'.xlsx',{compression:true});
      return;
    }
    const url = URL.createObjectURL(new Blob([writeCsv(tables[0].rows)],{type:'text/csv;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = name+'.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }

  function mount({$,tr,codec,getSaved,save,canImport,readNoteFile}) {
    const fileInput = $('gear-import-file');
    const status = $('gear-import-status');
    const review = $('gear-import-review');
    const preview = $('gear-import-preview');
    const confirm = $('gear-import-confirm');
    let batch, reports = [], reading = 0;

    const words = {
      'gear-transfer-title':['Excel・CSVで一括登録','Import equipment from Excel or CSV'],
      'gear-transfer-help':['Excelは機器の種類に合うシートに記入し、外寸は幅 × 高さ × 奥行（mm）で入力してください。CSVでは「登録する機器の種類」列も入力してください。資料リンクや修理履歴を含めた書き出しにはCSVを使えます。Excel・CSVは写真を含みません。写真付きメモの登録ファイル（.json / .cvalgear）もこの欄から選択できます。','In Excel, use the worksheet for the equipment type. Enter dimensions as width × height × depth in mm. In CSV, also fill in the Equipment type column. Export CSV to include reference links and repair history. Excel and CSV do not include photos. A prepared photo-note file (.json or .cvalgear) can also be selected here.'],
      'gear-template-xlsx':['Excelテンプレート（機種別）','Excel template (equipment type)'],
      'gear-template-csv':['CSVテンプレート','CSV template'],
      'gear-import-label':readNoteFile?['読み込むファイル（.xlsx / .csv / .json / .cvalgear）','File to import (.xlsx / .csv / .json / .cvalgear)']:['読み込むファイル（.xlsx / .csv）','File to import (.xlsx / .csv)'],
      'gear-import-review-title':['登録前の確認','Review before importing'],
      'export-csv':['CSVで書き出す','Export CSV']
    };
    for (const [id,labels] of Object.entries(words)) $(id).textContent = tr(...labels);
    const manufacturerButton=document.createElement('button');manufacturerButton.type='button';manufacturerButton.textContent=tr('Excelテンプレート（メーカー別）','Excel template (manufacturer)');
    $('gear-template-xlsx').before(manufacturerButton);
    manufacturerButton.onclick=async()=>{manufacturerButton.disabled=true;status.textContent=tr('ファイルを作成しています…','Preparing file…');try{await download(codec.manufacturerTemplate(getSaved()),'xlsx',tr('マイ機材テンプレート_メーカー別','my-equipment-template-by-brand'));status.textContent=tr('メーカー別テンプレートを書き出しました。','Manufacturer template downloaded.');}catch{status.textContent=tr('ファイルを作成できませんでした。','Could not create the file.');}finally{manufacturerButton.disabled=false;}};
    $('gear-transfer-help').textContent+=tr(' メーカー別テンプレートでは機器の種類も入力してください。メーカー名は大文字・小文字を区別せず、未知のメーカーも登録できます。',' For manufacturer templates, enter the equipment type. Manufacturer names are case-insensitive; new manufacturers are accepted.');
    if(readNoteFile) fileInput.accept='.xlsx,.csv,.json,.cvalgear,application/json,application/octet-stream';
    $('gear-transfer').hidden = false;
    $('export-csv').hidden = false;

    function display(nextReports,message) {
      reports = nextReports;
      const count = reports.filter(row => row.entry).length;
      status.textContent = message || (reports.length
        ? tr(`${reports.length}件を読み込みました。登録できる行は${count}件です。`, `Read ${reports.length} rows. ${count} can be imported.`)
        : tr('登録する行がありません。テンプレートに機材を記入してください。','No records to import. Add equipment to the template.'));
      review.hidden = !reports.length;
      confirm.disabled = !count;
      confirm.textContent = tr(`${count}件をまとめて登録`, `Import ${count} records`);
      preview.replaceChildren(...reports.map(row => {
        const item = document.createElement('li');
        const title = document.createElement('strong');
        const position = [row.sheet,tr(`${row.line}行目`, `Row ${row.line}`)].filter(Boolean).join(' ');
        title.textContent = [position,row.title,row.type !== row.sheet ? row.type : ''].filter(Boolean).join(' · ');
        item.append(title);
        if (row.reasons.length) {
          const error = document.createElement('div');
          error.className = 'row-error';
          error.textContent = row.reasons.join(' ');
          item.append(error);
        }
        if (row.details.length) {
          const details = document.createElement('details');
          const summary = document.createElement('summary');
          const fields = document.createElement('dl');
          summary.textContent = tr('読み込んだ項目','Imported fields');
          for (const [label,value] of row.details) {
            const term = document.createElement('dt'), data = document.createElement('dd');
            term.textContent = label;
            data.textContent = value;
            fields.append(term,data);
          }
          details.append(summary,fields);
          item.append(details);
        }
        return item;
      }));
    }

    fileInput.onchange = async () => {
      const file = fileInput.files[0], request = ++reading;
      batch = undefined;
      display([],file ? tr('ファイルを読み込んでいます…','Reading file…') : '');
      if (!file) return;
      if (readNoteFile && /\.(json|cvalgear)$/i.test(file.name)) {
        fileInput.value = '';
        display([],tr('写真付きメモ登録欄で確認してください。','Review in the photo-note import section.'));
        await readNoteFile(file,{redirected:true});
        return;
      }
      let parsed;
      try {
        parsed = await readFile(file);
      } catch {
        if (request === reading) display([],tr('ファイルを開けませんでした。.xlsx または .csv の形式と内容を確認してください。','Could not open the file. Check that it is a valid .xlsx or .csv file.'));
        return;
      }
      if (request !== reading) return;
      try {
        display(codec.inspectTables(parsed,getSaved()));
        batch = parsed;
      } catch (error) {
        display([],error.message);
      }
    };

    confirm.onclick = () => {
      if (!batch || !canImport()) return;
      try {
        const current = getSaved();
        const checked = codec.inspectTables(batch,current);
        const selected = checked.filter(row => row.entry);
        const previous = reports.filter(row => row.entry);
        if (selected.length !== previous.length || selected.some((row,index) =>
          row.sheet !== previous[index].sheet || row.line !== previous[index].line)) {
          display(checked,tr('登録済みの機材が変わりました。確認一覧を見直してください。','Saved equipment changed. Review the list again.'));
          return;
        }
        const next = {...current};
        for (const {category,entry} of selected) next[category] = [...modelsFor(next,category),entry];
        save(next,selected.map(({entry})=>entry));
        batch = undefined;
        fileInput.value = '';
        display([],tr(`${selected.length}件を登録しました。`, `Imported ${selected.length} records.`));
      } catch {
        status.textContent = tr('この端末に保存できませんでした。空き容量などを確認して、もう一度お試しください。','Could not save to this device. Check available storage and try again.');
      }
    };

    for (const format of ['xlsx','csv']) {
      const template = $('gear-template-'+format);
      const exportButton = $(format === 'xlsx' ? 'export-excel' : 'export-csv');
      const write = async (button,isTemplate) => {
        const report = isTemplate ? status : $('export-status');
        button.disabled = true;
        report.textContent = tr('ファイルを作成しています…','Preparing file…');
        try {
          const saved = isTemplate ? {} : getSaved();
          const name = isTemplate ? tr('マイ機材テンプレート','my-equipment-template') : tr('マイ機材','my-equipment');
          await download(codec.exportTables(saved,format),format,name);
          report.textContent = tr(name+'.'+format+' をダウンロードしました。','Downloaded '+name+'.'+format+'.');
        } catch {
          report.textContent = tr('ファイルを作成できませんでした。','Could not create the file.');
        } finally {
          button.disabled = false;
        }
      };
      template.onclick = () => write(template,true);
      exportButton.onclick = () => write(exportButton,false);
    }
  }

  return {createCodec,readFile,download,mount};
})();
