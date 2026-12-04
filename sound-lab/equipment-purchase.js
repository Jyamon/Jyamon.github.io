'use strict';

const equipmentPurchase = (() => {
  const stages = [
    ['purchased','購入済み','Purchased'], ['repairing','修理中','Under repair'],
    ['repaired','修理後・確認中','Repaired / testing'], ['partial','一部未修復','Partially repaired'],
    ['working','完動確認済み','Fully working'], ['unrepaired','修理不可','Not repaired']
  ];
  const conditions = [
    ['unknown','未確認','Unverified'], ['junk','ジャンク','Junk / as-is'],
    ['used','中古','Used'], ['new','新品','New'], ['working','動作確認の表示あり','Listed as working']
  ];
  const isoToday = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0,10);
  const formatNumber = value => new Intl.NumberFormat().format(value);
  const positive = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : null;
  function tagPrice(text) {
    const normalized = text.normalize('NFKC');
    const tax = normalized.match(/税込[価格み\s:：￥¥]*([\d,]+)\s*円/);
    const values = [...new Set(Array.from(normalized.matchAll(/(?:[¥￥]\s*([\d,]+)|([\d,]+)\s*円)/g),match => positive((match[1] || match[2]).replaceAll(',',''))).filter(Boolean))];
    return tax ? positive(tax[1].replaceAll(',','')) : values.length === 1 ? values[0] : null;
  }
  function tagDimensions(text) {
    const normalized = text.normalize('NFKC');
    return [['幅','W'],['高さ','H'],['奥行き?','D']].map(([ja,en]) => {
      const match = normalized.match(new RegExp('(?:'+ja+'|\\b'+en+')[\\s:：]*(\\d+(?:\\.\\d+)?)\\s*(mm|cm)\\b','i'));
      return match ? Number(match[1]) * (match[2].toLowerCase() === 'cm' ? 10 : 1) : null;
    });
  }
  let databasePromise;
  function database() {
    databasePromise ||= new Promise((resolve,reject) => {
      const open = indexedDB.open('sound-lab-equipment-tags',1);
      open.onupgradeneeded = () => open.result.createObjectStore('tags');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    }).catch(error => { databasePromise = null; throw error; });
    return databasePromise;
  }
  async function tagStore(mode, operation) {
    const db = await database();
    return new Promise((resolve,reject) => {
      const transaction = db.transaction('tags',mode);
      const request = operation(transaction.objectStore('tags'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  }
  async function savePhoto(blob) {
    const key = crypto.randomUUID();
    await tagStore('readwrite',store => store.put(blob,key));
    return key;
  }
  const readTag = key => tagStore('readonly',store => store.get(key));
  const deleteTag = key => tagStore('readwrite',store => store.delete(key));
  function notesInput(label, name, value = '') {
    const wrapper = document.createElement('label');
    wrapper.textContent = label;
    const input = document.createElement('textarea');
    input.name = name;
    input.rows = 2;
    input.maxLength = 1200;
    input.value = value;
    wrapper.append(input);
    return wrapper;
  }
  function mount(form,tr,onMode) {
    const by = id => document.getElementById(id);
    const purchase = by('purchase-panel');
    const mode = by('purchase-mode');
    const price = by('purchase-price');
    const date = by('purchase-date');
    const condition = by('purchase-condition');
    const dimensions = ['purchase-width','purchase-height','purchase-depth'].map(by);
    const available = ['available-width','available-height','available-depth'].map(by);
    let photoFile, text = '';
    const label = (id,ja,en) => { by(id).textContent = tr(ja,en); };
    label('purchase-mode-label','ハードオフなどで中古機材をチェック','Check used equipment in store');
    label('purchase-price-label','値札・購入価格（税込・円）','Tag or purchase price (JPY, tax included)');
    label('purchase-date-label','購入日','Purchase date');
    label('purchase-shop-label','店舗名（支店まで）','Store and branch');
    label('purchase-shop-map','近くのハードオフを地図で探す ↗','Find a nearby Hard Off ↗');
    by('purchase-shop').placeholder = tr('例：ハードオフ ○○店','Example: Hard Off, branch name');
    by('purchase-shop-map').onclick = () => window.open(
      'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('ハードオフ'),
      '_blank','noopener,noreferrer'
    );
    label('purchase-condition-label','購入時の区分','Condition at purchase');
    label('purchase-size-title','置き場所を確認（幅 × 高さ × 奥行、mm）','Check fit (width × height × depth, mm)');
    label('purchase-device-size','機材の外寸','Equipment dimensions');
    label('purchase-space-size','置き場所の内寸','Available space');
    label('purchase-size-search','メーカーの外寸を調べる ↗','Search for dimensions ↗');
    label('purchase-comps-label','比較する価格（円、改行で複数）','Comparable prices (JPY, one per line)');
    label('purchase-notes-label','購入時の症状・値札の備考','Symptoms / tag notes at purchase');
    condition.replaceChildren(...conditions.filter(([key]) => key !== 'working').map(([key,ja,en]) => new Option(tr(ja,en),key)));
    const provider = by('market-provider');
    const providers = [
      ['hardoff',tr('ハードオフ公式通販','Hard Off official store')], ['google','Google'],
      ['yahoo','Yahoo! JAPAN'], ['chatgpt','ChatGPT'], ['muse','Muse']
    ];
    const otherProviders = [['bing','Bing'], ['duckduckgo','DuckDuckGo'], ['perplexity','Perplexity']];
    const museResult = by('market-muse-result');
    const musePrompt = by('market-muse-prompt');
    if (provider) {
      label('market-title','中古市場の価格をチェック','Check used-market prices');
      label('market-provider-label','検索先','Search with');
      label('market-hint-text','検索先は別タブで開きます。同じ型番・状態で見つけた価格を下に入れると、店頭価格との差が分かります。販売中の価格と成約価格は分けて比べてください。','Search opens in a new tab. Enter prices for the same model and condition below. Compare asking prices and sold prices separately.');
      const other = document.createElement('optgroup');
      other.label = tr('その他','Other');
      other.append(...otherProviders.map(([value,name]) => new Option(name,value)));
      provider.replaceChildren(...providers.map(([value,name]) => new Option(name,value)),other);
      if (musePrompt) label('market-muse-label','Museに貼り付ける検索文','Search prompt for Muse');
      try {
        const saved = localStorage.getItem('cval-market-provider');
        if (providers.concat(otherProviders).some(([value]) => value === saved)) provider.value = saved;
      } catch {}
      provider.addEventListener('change', () => {
        try { localStorage.setItem('cval-market-provider',provider.value); } catch {}
        if (museResult) museResult.hidden = true;
        evaluate();
      });
    }
    const inputs = [price,...dimensions,...available,by('purchase-comps')];
    function evaluate() {
      label('purchase-sold-search', ...(provider?.value === 'muse' && musePrompt
        ? ['Muse用の検索文をコピー','Copy search prompt for Muse']
        : condition.value === 'new'
        ? ['新品の販売価格を調べる ↗','Search for new prices ↗']
        : ['中古価格を検索 ↗','Search used-market prices ↗']));
      const market = by('purchase-price-result');
      const prices = by('purchase-comps').value.normalize('NFKC').split(/\n|、/).map(value =>
        positive(value.trim().replace(/^[¥￥]\s*/, '').replace(/\s*円$/, '').replaceAll(',',''))
      ).filter(Boolean).sort((a,b)=>a-b);
      market.toggleAttribute('data-compared',Boolean(prices.length && positive(price.value)));
      if (prices.length && positive(price.value)) {
        const low = prices[0], high = prices.at(-1);
        const actual = Number(price.value);
        const band = actual < low ? tr('範囲より低い','below the range') : actual > high ? tr('範囲より高い','above the range') : tr('範囲内','within the range');
        const middle = Math.floor(prices.length/2);
        const median = prices.length%2 ? prices[middle] : (prices[middle-1]+prices[middle])/2;
        const delta = actual-median, difference = formatNumber(Math.abs(delta));
        const baseline = prices.length === 1 ? tr('比較価格','Comparable price') : tr('比較価格の中央値','Median comparable price');
        const verdict = delta === 0 ? tr('同額','same price') : delta < 0
          ? tr(difference+' 円安い','¥'+difference+' lower') : tr(difference+' 円高い','¥'+difference+' higher');
        market.textContent = tr(`店頭 ${formatNumber(actual)} 円／${baseline} ${formatNumber(median)} 円。店頭価格は${verdict}。`,
          `In store ¥${formatNumber(actual)} / ${baseline} ¥${formatNumber(median)}. In-store price: ${verdict}.`);
        if (prices.length > 1) market.textContent += tr(` ${prices.length}件の範囲（${formatNumber(low)}〜${formatNumber(high)} 円）に対して${band}です。`,
          ` ${band} of ${prices.length} prices (¥${formatNumber(low)}–¥${formatNumber(high)}).`);
      } else {
        market.textContent = tr('同じ型番・同じ区分の価格を入力すると、値札・購入価格と比べられます。','Enter prices for the same model and condition to compare.');
      }
      const gaps = dimensions.map((input,index) => {
        const size = positive(input.value), space = positive(available[index].value);
        return size && space ? Math.round((space-size)*10)/10 : null;
      });
      const axis = [tr('幅','Width'),tr('高さ','Height'),tr('奥行','Depth')];
      by('purchase-fit').textContent = gaps.map((gap,index) => gap === null ? '' :
        `${axis[index]} ${gap < 0 ? tr('不足','short by') : tr('余り','remaining')} ${formatNumber(Math.abs(gap))} mm`).filter(Boolean).join(' / ');
    }
    function fill() {
      if (!mode.checked) return;
      if (!price.value) price.value = tagPrice(text) ?? '';
      tagDimensions(text).forEach((number,index) => {
        if (number && !dimensions[index].value) dimensions[index].value = number;
      });
      if (condition.value === 'unknown') {
        if (/ジャンク|\bJUNK\b|AS[ -]IS/i.test(text)) condition.value = 'junk';
        else if (/中古|\bUSED\b/i.test(text)) condition.value = 'used';
        else if (/(?:^|[\s：:])新品(?:$|[\s：:])/m.test(text)) condition.value = 'new';
      }
      evaluate();
    }
    function selectMode(enabled) {
      mode.checked = enabled;
      purchase.hidden = !enabled;
      purchase.disabled = !enabled;
      if (enabled && !date.value) date.value = isoToday();
      onMode(enabled);
      fill();
    }
    mode.onchange = () => selectMode(mode.checked);
    inputs.forEach(element => element.addEventListener('input',evaluate));
    condition.addEventListener('change',evaluate);
    function search(suffix) {
      if (!form.elements.model.value.trim()) { form.elements.model.focus(); return; }
      const query = [form.elements.brand.value,form.elements.model.value,suffix].filter(Boolean).join(' ');
      window.open('https://www.google.com/search?q='+encodeURIComponent(query),'_blank','noopener,noreferrer');
    }
    by('purchase-sold-search').onclick = async () => {
      const model = form.elements.model;
      if (!model.value.trim()) { model.focus(); return; }
      const device = [form.elements.brand.value.trim(),model.value.trim()].filter(Boolean).join(' ');
      const kind = {junk:'ジャンク',used:'中古',new:'新品'}[condition.value] || '中古';
      const query = device + ' ' + kind + (kind === '新品' ? ' 販売価格' : ' 販売価格 成約 相場');
      const prompt = tr(
        '日本で「'+device+'」の'+kind+'価格をウェブ検索してください。ハードオフ（オフモール）などを調べ、同じ型番・状態の価格を円で示し、販売中と成約済みを分けてください。価格ごとに状態と出典URLを添え、確認できない価格は推測しないでください。',
        'Search the web for Japanese prices for "'+device+'" ('+kind+'). Check Hard Off and other listings for the exact model and condition. Show prices in JPY, separate asking prices from completed sales, cite each listing URL, and omit unverified prices.'
      );
      if (provider?.value === 'muse' && musePrompt) {
        musePrompt.value = prompt;
        museResult.hidden = false;
        try {
          await navigator.clipboard.writeText(prompt);
          label('market-muse-status','コピーしました。Museを開いて貼り付けてください。','Copied. Open Muse and paste the prompt.');
        } catch {
          musePrompt.focus();
          musePrompt.select();
          label('market-muse-status','検索文をコピーしてMuseに貼り付けてください。','Copy the selected prompt and paste it into Muse.');
        }
        return;
      }
      const encode = encodeURIComponent;
      const urls = {
        google:'https://www.google.com/search?q='+encode(query),
        yahoo:'https://search.yahoo.co.jp/search?p='+encode(query),
        bing:'https://www.bing.com/search?q='+encode(query),
        duckduckgo:'https://duckduckgo.com/?q='+encode(query),
        hardoff:'https://www.google.com/search?q='+encode('site:netmall.hardoff.co.jp '+device+' '+kind),
        chatgpt:'https://chatgpt.com/?q='+encode(prompt),
        perplexity:'https://www.perplexity.ai/search?q='+encode(prompt)
      };
      window.open(urls[provider?.value] || urls.google,'_blank','noopener,noreferrer');
    };
    by('purchase-size-search').onclick = () => search(tr('メーカー 外形寸法 幅 高さ 奥行','manufacturer dimensions width height depth'));
    evaluate();
    return {
      enabled:() => mode.checked,
      selectMode,
      setPhoto(file) { photoFile = file; text = ''; },
      setText(value) { text = value; fill(); },
      reset(keepMode) { photoFile = null; text = ''; selectMode(keepMode); evaluate(); },
      restore(record) {
        selectMode(true);
        date.value = isoToday();
        by('purchase-shop').value = record.shop || '';
        price.value = record.price ?? '';
        condition.value = record.condition;
        dimensions.forEach((input,index) => { input.value = record.dimensions?.[index] ?? ''; });
        available.forEach((input,index) => { input.value = record.space?.[index] ?? ''; });
        by('purchase-comps').value = record.comparables || '';
        by('purchase-notes').value = record.notes || '';
        evaluate();
      },
      async record(candidate = false, savedTag) {
        if (!mode.checked) return undefined;
        const id = crypto.randomUUID();
        const purchaseDate = date.value || isoToday();
        const notes = by('purchase-notes').value.trim();
        const record = {
          id, date:candidate ? isoToday() : purchaseDate, price:positive(price.value), condition:condition.value,
          shop:by('purchase-shop').value.trim(),
          dimensions:dimensions.map(input=>positive(input.value)),
          space:available.map(input=>positive(input.value))
        };
        if (candidate) {
          record.notes = notes;
          record.comparables = by('purchase-comps').value.trim().slice(0,1600);
        } else {
          record.events = [{date:purchaseDate,stage:'purchased',symptoms:notes,action:'',remaining:''}];
        }
        const capture = photoFile;
        if (savedTag) record.tag = savedTag;
        else if (capture) {
          await tagStore('readwrite', store=>store.put(capture,id));
          record.tag = id;
        }
        return record;
      }
    };
  }
  function renderHistory(purchase,tr,onSave) {
    const statusText = stage => tr(...(stages.find(item=>item[0]===stage) || stages[0]).slice(1));
    const selectLabel = (list,key) => tr(...(list.find(item=>item[0]===key) || list[0]).slice(1));
    const box = document.createElement('details');
    const heading = document.createElement('summary');
    const last = purchase.events.at(-1);
    heading.textContent = tr('購入・修理記録','Purchase and repair') + ' · ' + statusText(last.stage);
    box.append(heading);
    const purchaseLine = document.createElement('p');
    purchaseLine.textContent = [purchase.date,purchase.shop,purchase.price ? tr(formatNumber(purchase.price)+' 円','¥'+formatNumber(purchase.price)) : '',selectLabel(conditions,purchase.condition)].filter(Boolean).join(' ・ ');
    box.append(purchaseLine);
    if (purchase.dimensions?.some(Boolean)) {
      const size = document.createElement('p');
      size.textContent = tr('外寸 W × H × D','Dimensions W × H × D') + '：' +
        purchase.dimensions.map(value => value ?? '—').join(' × ') + ' mm';
      box.append(size);
    }
    if (purchase.condition === 'junk') heading.textContent += tr(' · ジャンク',' · Junk');
    if (purchase.tag) {
      const img = document.createElement('img');
      img.alt = tr('保存した販売タグ','Saved sale tag');
      img.className = 'saved-sale-tag';
      img.hidden = true;
      box.addEventListener('toggle',async () => {
        if (!box.open || img.src) return;
        try {
          const blob = await readTag(purchase.tag);
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          img.onload = img.onerror = () => URL.revokeObjectURL(url);
          img.src = url;
          img.hidden = false;
        } catch { }
      });
      box.append(img);
    }
    const list = document.createElement('ol');
    for (const event of purchase.events) {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = event.date + ' · ' + statusText(event.stage);
      item.append(title);
      for (const [value,ja,en] of [[event.symptoms,'症状','Symptoms'],[event.action,'対処','Work done'],[event.remaining,'直らなかった箇所','Remaining faults']]) {
        if (!value) continue;
        const line = document.createElement('p');
        line.textContent = tr(ja,en) + '：' + value;
        item.append(line);
      }
      list.append(item);
    }
    box.append(list);
    const form = document.createElement('form');
    const controls = document.createElement('div');
    controls.className = 'fields';
    const date = document.createElement('input');
    date.type = 'date';
    date.value = isoToday();
    date.required = true;
    const dateLabel = document.createElement('label');
    dateLabel.textContent = tr('記録日','Date');
    dateLabel.append(date);
    const status = document.createElement('select');
    status.replaceChildren(...stages.map(([key,ja,en]) => new Option(tr(ja,en),key)));
    status.value = last.stage === 'purchased' ? 'repairing' : last.stage;
    const statusLabel = document.createElement('label');
    statusLabel.textContent = tr('状態','Status');
    statusLabel.append(status);
    controls.append(dateLabel,statusLabel,notesInput(tr('症状','Symptoms'),'symptoms'),
      notesInput(tr('対処した内容','Work done'),'action'),notesInput(tr('直らなかった箇所','Remaining faults'),'remaining'));
    const save = document.createElement('button');
    save.textContent = tr('修理記録を追加','Add repair entry');
    const feedback = document.createElement('span');
    feedback.setAttribute('role','status');
    form.append(controls,save,feedback);
    form.onsubmit = event => {
      event.preventDefault();
      const updated = {...purchase,events:[...purchase.events,{
        date:date.value,stage:status.value,symptoms:form.elements.symptoms.value.trim(),
        action:form.elements.action.value.trim(),remaining:form.elements.remaining.value.trim()
      }]};
      if (!onSave(updated)) feedback.textContent = tr('保存できませんでした。','Could not save the repair entry.');
    };
    box.append(form);
    return box;
  }
  return {mount,renderHistory,savePhoto,readTag,deleteTag,tagPrice,tagDimensions,stages,conditions};
})();
