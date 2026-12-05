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
  const text = value => String(value ?? '').trim();
  const normalize = value => text(value).normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const modelsFor = (saved,category) => Array.isArray(saved[category]) ? saved[category] : [];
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
    const aliases = new Map(columns.flatMap(([key,...labels]) => labels.map(label => [normalize(label),key])));
    const categoryAliases = new Map(Object.entries(categories).flatMap(([key,names]) =>
      [key,...names].map(name => [normalize(name),key])));
    for (const [key, labels] of Object.entries({lp:['LPプレーヤー','レコードプレーヤー'],speaker:['スピーカ','Speaker'],opamp:['OP AMP','オペアンプIC']})) {
      labels.forEach(label => categoryAliases.set(normalize(label),key));
    }
    const conditionAliases = new Map(conditions.flatMap(([key,...labels]) =>
      [key,...labels].map(label => [normalize(label), key])));
    const isObject = value => value && typeof value === 'object' && !Array.isArray(value);

    function exportRows(saved) {
      const header = columns.map(([,ja,en]) => tr(ja,en));
      const rows = Object.entries(categories).flatMap(([category,names]) => modelsFor(saved,category).map(model => {
        const purchase = model.purchase;
        const events = purchase?.events || [];
        const values = {
          brand:model.brand, model:model.model, category:tr(...names),
          listPrice:purchase?.listPrice ?? model.listPrice, releaseYear:purchase?.releaseYear ?? model.releaseYear,
          basePrice:purchase?.basePrice ?? purchase?.price, shippingCost:purchase?.shippingCost,
          date:purchase?.date, condition:conditions.find(([key]) => key === purchase?.condition)?.slice(1) ?? [],
          shop:purchase?.shop, comparables:purchase?.comparables, notes:events[0]?.symptoms ?? purchase?.notes,
          specifications:model.specifications && Object.keys(model.specifications).length ? JSON.stringify(model.specifications) : '',
          backup:purchase || model.specSources ? JSON.stringify({id:purchase?.id, events:purchase?.events, location:purchase?.location, sources:model.specSources}) : ''
        };
        values.condition = tr(...values.condition) || '';
        dimensions.forEach(([key],index) => { values[key] = (purchase?.dimensions ?? model.dimensions)?.[index]; });
        space.forEach(([key],index) => { values[key] = purchase?.space?.[index]; });
        fieldsFor(category).forEach(([ja],index) => { values['spec:'+ja] = model.specs?.[index]; });
        referenceFields.forEach(([key]) => { values[key] = safeReference(model[key]); });
        return columns.map(([key]) => values[key] ?? '');
      }));
      return [header,...rows];
    }

    function inspectRows(rows, saved, excelDate) {
      const headerIndex = rows.findIndex(row => row.some(value => text(value)));
      if (headerIndex < 0) throw new Error(tr('ファイルが空です。','The file is empty.'));
      const header = rows[headerIndex].map(name => aliases.get(normalize(name)));
      if (!['brand','model','category'].every(key => header.includes(key))) {
        throw new Error(tr('「メーカー」「型番」「登録する機器の種類」の列が必要です。テンプレートをご確認ください。','Manufacturer, Model, and Equipment type columns are required. Check the template.'));
      }
      const recognized = header.filter(Boolean);
      if (new Set(recognized).size !== recognized.length) {
        throw new Error(tr('同じ項目の列が複数あります。','The file has duplicate columns.'));
      }
      const seen = new Map(Object.keys(categories).map(category => [category, [...modelsFor(saved,category)]]));
      const signature = purchase => JSON.stringify([
        purchase?.basePrice ?? purchase?.price ?? null, purchase?.shippingCost ?? null, purchase?.date || '',
        purchase?.condition || 'unknown', normalize(purchase?.shop)
      ]);
      return rows.slice(headerIndex + 1).flatMap((cells,index) => {
        if (!cells.some(value => text(value))) return [];
        const values = Object.fromEntries(header.flatMap((key,column) => key ? [[key,cells[column]]] : []));
        const report = {
          line:headerIndex + index + 2,
          title:[text(values.brand), text(values.model)].filter(Boolean).join(' '),
          type:text(values.category),
          details:header.flatMap((key,column) =>
            key && key !== 'backup' && text(cells[column]) ? [[text(rows[headerIndex][column]), text(cells[column])]] : []),
          reasons:[]
        };
        const error = message => report.reasons.push(message);
        const invalid = key => {
          const [,ja,en] = columns.find(column => column[0] === key);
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
        const brand = standardBrand(text(values.brand)), model = text(values.model);
        const category = categoryAliases.get(normalize(values.category));
        if (!brand || brand.length > 80) invalid('brand');
        if (!model || model.length > 100) invalid('model');
        if (!category) invalid('category');
        else report.type = tr(...categories[category]);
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
        const size = dimensions.map(([key]) => number(key,0.1,Number.MAX_SAFE_INTEGER,false));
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
        if (existing.some(item => modelKey(standardBrand(item.brand),item.model) === identity &&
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
    function repairRows(saved) {
      const rows = [[tr('機器の種類','Equipment type'),tr('メーカー','Manufacturer'),tr('型番','Model'),
        tr('購入日','Purchase date'),tr('購入価格（円）','Purchase price (JPY)'),tr('購入時の区分','Condition at purchase'),
        tr('外寸 W × H × D（mm）','Dimensions W × H × D (mm)'),tr('記録日','Entry date'),tr('状態','Status'),
        tr('症状','Symptoms'),tr('対処','Work done'),tr('直らなかった箇所','Remaining faults'),tr('店舗名','Store and branch')]];
      for (const [category,names] of Object.entries(categories)) {
        for (const {brand,model,purchase} of modelsFor(saved,category)) {
          if (!purchase) continue;
          const condition = conditions.find(([key]) => key === purchase.condition);
          const size = purchase.dimensions?.some(Boolean) ? purchase.dimensions.map(value => value ?? '—').join(' × ') : '';
          for (const event of purchase.events || []) {
            const stage = stages.find(([key]) => key === event.stage);
            rows.push([tr(...names),brand,model,purchase.date || '',purchase.price ?? '',
              condition ? tr(...condition.slice(1)) : '',size,event.date,stage ? tr(...stage.slice(1)) : '',
              event.symptoms,event.action,event.remaining,purchase.shop || '']);
          }
        }
      }
      return rows;
    }
    return {exportRows,inspectRows,repairRows};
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
    if (format === 'csv') return {rows:readCsv(await file.arrayBuffer())};
    if (format !== 'xlsx') throw new Error('Unsupported file extension');
    const [xlsx, bytes] = await Promise.all([loadExcel(),file.arrayBuffer()]);
    const workbook = xlsx.read(bytes);
    const sheet = workbook.Sheets['マイ機材'] || workbook.Sheets['My Equipment'] || workbook.Sheets[workbook.SheetNames[0]];
    return {
      rows:sheet ? xlsx.utils.sheet_to_json(sheet,{header:1,raw:true,defval:''}) : [],
      excelDate:value => xlsx.SSF.parse_date_code(value,{date1904:Boolean(workbook.Workbook?.WBProps?.date1904)})
    };
  }

  async function download(rows,format,name,sheetName,repairs,repairSheetName) {
    if (format === 'xlsx') {
      const xlsx = await loadExcel();
      const workbook = xlsx.utils.book_new();
      const sheet = xlsx.utils.aoa_to_sheet(rows);
      sheet['!autofilter'] = {ref:sheet['!ref']};
      sheet['!cols'] = rows[0].map(label => ({wch:Math.max(16,Math.min(42,label.length * 2))}));
      xlsx.utils.book_append_sheet(workbook,sheet,sheetName);
      if (repairs?.length > 1) {
        const repairSheet = xlsx.utils.aoa_to_sheet(repairs);
        repairSheet['!autofilter'] = {ref:repairSheet['!ref']};
        repairSheet['!cols'] = [22,24,24,14,16,22,26,14,22,34,34,34,28].map(wch => ({wch}));
        xlsx.utils.book_append_sheet(workbook,repairSheet,repairSheetName);
      }
      xlsx.writeFile(workbook,name+'.xlsx',{compression:true});
      return;
    }
    const url = URL.createObjectURL(new Blob([writeCsv(rows)],{type:'text/csv;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = name+'.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }

  function mount({$,tr,codec,getSaved,save,canImport}) {
    const fileInput = $('gear-import-file');
    const status = $('gear-import-status');
    const review = $('gear-import-review');
    const preview = $('gear-import-preview');
    const confirm = $('gear-import-confirm');
    let batch, reports = [], reading = 0;

    const words = {
      'gear-transfer-title':['Excel・CSVで一括登録','Import equipment from Excel or CSV'],
      'gear-transfer-help':['テンプレートにメーカー・型番・機器の種類を記入し、保存したファイルを選んでください。写真は一括登録・書き出しの対象外です。','Fill in the manufacturer, model, and equipment type in the template, then select the saved file. Photos are excluded from import and export.'],
      'gear-template-xlsx':['Excelテンプレート','Excel template'],
      'gear-template-csv':['CSVテンプレート','CSV template'],
      'gear-import-label':['読み込むファイル（.xlsx / .csv）','File to import (.xlsx / .csv)'],
      'gear-import-review-title':['登録前の確認','Review before importing'],
      'export-csv':['CSVで書き出す','Export CSV']
    };
    for (const [id,labels] of Object.entries(words)) $(id).textContent = tr(...labels);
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
        title.textContent = tr(`${row.line}行目`, `Row ${row.line}`) + ' · ' +
          [row.title || tr('機材名なし','Unnamed equipment'),row.type].filter(Boolean).join(' · ');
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
      let parsed;
      try {
        parsed = await readFile(file);
      } catch {
        if (request === reading) display([],tr('ファイルを開けませんでした。.xlsx または .csv の形式と内容を確認してください。','Could not open the file. Check that it is a valid .xlsx or .csv file.'));
        return;
      }
      if (request !== reading) return;
      try {
        display(codec.inspectRows(parsed.rows,getSaved(),parsed.excelDate));
        batch = parsed;
      } catch (error) {
        display([],error.message);
      }
    };

    confirm.onclick = () => {
      if (!batch || !canImport()) return;
      try {
        const current = getSaved();
        const checked = codec.inspectRows(batch.rows,current,batch.excelDate);
        const selected = checked.filter(row => row.entry);
        const previous = reports.filter(row => row.entry);
        if (selected.length !== previous.length || selected.some((row,index) => row.line !== previous[index].line)) {
          display(checked,tr('登録済みの機材が変わりました。確認一覧を見直してください。','Saved equipment changed. Review the list again.'));
          return;
        }
        const next = {...current};
        for (const {category,entry} of selected) next[category] = [...modelsFor(next,category),entry];
        save(next);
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
          await download(codec.exportRows(saved),format,name,tr('マイ機材','My Equipment'),
            format === 'xlsx' && !isTemplate ? codec.repairRows(saved) : null,tr('購入・修理記録','Purchases and Repairs'));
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
