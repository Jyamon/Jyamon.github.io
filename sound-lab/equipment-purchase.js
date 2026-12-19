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
    const normalized=text.normalize('NFKC').replace(/(\d)\s*,\s*(?=\d)/g,'$1,');
    const amount='([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{2,9})';
    const lines=normalized.split('\n').map(line=>line.trim()).filter(Boolean);
    const candidates=[], commaPrices=[];
    for(let i=0;i<lines.length;i++){
      const line=lines[i];
      const excluded=/税抜|税別|本体価格/.test(line);
      const tax=!excluded&&(line.match(new RegExp('税込[価格み\\s:：()¥]*'+amount))||
        line.match(new RegExp(amount+'\\s*円?\\s*[（(]?\\s*税込')));
      if(tax)return positive(tax[1].replaceAll(',',''));
      const alone=line.match(new RegExp('^[¥￥\\s]*'+amount+'\\s*(?:円)?$'));
      if(alone&&/,\d{3}/.test(alone[1])){
        const value=positive(alone[1].replaceAll(',',''));
        if(value)commaPrices.push({value,i});
        if(!excluded&&/^(?:税込[み価格]*|[（(]税込[）)])$/.test(lines[i+1]||''))return value;
        if(!excluded&&/^(?:¥|税込[み価格]*)$/.test(lines[i-1]||''))candidates.push(value);
      }
      if(excluded){
        const base=line.match(/\d{1,3}(?:,\d{3})+/);
        if(base)commaPrices.push({value:positive(base[0].replaceAll(',','')),i});
        continue;
      }
      for(const match of line.matchAll(new RegExp('(?:¥\\s*'+amount+'|'+amount+'\\s*円)','g'))){
        const value=positive((match[1]||match[2]).replaceAll(',',''));
        if(value){candidates.push(value);commaPrices.push({value,i});}
      }
    }
    // Japanese shop tags commonly place a larger tax-inclusive price above the pre-tax price.
    const pairs=[...new Set(commaPrices.flatMap(a=>commaPrices.filter(b=>b.i>a.i&&b.i-a.i<=4&&Math.abs(a.value-b.value*1.1)<=1).map(()=>a.value)))];
    if(pairs.length===1)return pairs[0];
    const values=[...new Set(candidates.filter(Boolean))];
    return values.length===1?values[0]:null;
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
    let tagMode = false;
    const price = by('purchase-price');
    const shipping = by('purchase-shipping');
    const listPrice = by('purchase-list-price');
    const releaseYear = by('purchase-release-year');
    const totalDisplay = by('purchase-total');
    const shopView = document.body.classList.contains('shop-view');
    const myGearView = !shopView && document.body.classList.contains('my-equipment-view');
    const priceParts = () => {
      const basePrice = positive(price.value);
      const shippingValue = String(shipping?.value ?? '').trim();
      const amount = Number(shippingValue);
      const shippingCost = shippingValue && Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
      return {basePrice, shippingCost, total:basePrice === null ? null : basePrice+(shippingCost ?? 0)};
    };
    const date = by('purchase-date');
    const condition = by('purchase-condition');
    const dimensions = ['purchase-width','purchase-height','purchase-depth'].map(by);
    const available = ['available-width','available-height','available-depth'].map(by);
    let photoFile, text = '', locationPin, locationRequest=0;
    const label = (id,ja,en) => { const element=by(id); if(element)element.textContent=tr(ja,en); };
    const priceLabel = shopView ? tr('値札価格','Tag price') : myGearView ? tr('自分の購入価格','Your purchase price') : tr('購入価格','Purchase price');
    by('purchase-price-label').textContent = priceLabel;
    label('purchase-shipping-label','送料（任意・円）','Shipping (optional, JPY)');
    label('purchase-list-price-label','定価（発売当時の価格・円）','Original list price (JPY)');
    label('purchase-release-year-label','発売年','Release year');
    label('purchase-date-label','購入日','Purchase date');
    label('purchase-shop-label','店舗名（支店まで）','Store and branch');
    label('purchase-shop-map','近くのハードオフを地図で探す ↗','Find a nearby Hard Off ↗');
    by('purchase-shop').placeholder = tr('例：ハードオフ ○○店','Example: Hard Off, branch name');
    by('purchase-shop-map').onclick = () => window.open(
      'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('ハードオフ'),
      '_blank','noopener,noreferrer'
    );
    label('purchase-condition-label',...(shopView?['状態','Condition']:['購入時の区分','Condition at purchase']));
    label('purchase-size-title','置き場所を確認（幅 × 高さ × 奥行、mm）','Check fit (width × height × depth, mm)');
    label('purchase-device-size','機材の外寸','Equipment dimensions');
    label('purchase-space-size','置き場所の内寸','Available space');
    label('purchase-size-search','メーカーの外寸を調べる ↗','Search for dimensions ↗');
    label('purchase-comps-label','比較する価格（円、改行で複数）','Comparable prices (JPY, one per line)');
    label('purchase-notes-label',...(shopView?['状態・値札の備考','Condition / tag notes']:['購入時の症状・値札の備考','Symptoms / tag notes at purchase']));
    condition.replaceChildren(...conditions.filter(([key]) => key !== 'working').map(([key,ja,en]) => new Option(tr(ja,en),key)));
    const aiSearch = by('market-ai-search');
    const purchaseOptions = by('purchase-options');
    const productOptions = by('my-product-info');
    const shop = by('purchase-shop');
    const notes = by('purchase-notes');
    const comparables = by('purchase-comps');
    const hasPurchaseInfo = () => tagMode || (myGearView && (
      condition.value !== 'unknown' ||
      [price,shipping,date,shop,notes,comparables,...dimensions,...available].some(input => input.value.trim())
    ));
    const productDetails = () => {
      const year=positive(releaseYear?.value);
      return {listPrice:positive(listPrice?.value),releaseYear:Number.isInteger(year)&&year<=9999?year:null};
    };
    if (aiSearch) {
      label('market-title','中古市場の価格をチェック','Check used-market prices');
      label('market-ai-search','AI検索 ↗','AI search ↗');
      label('market-hint-text','AI検索はPerplexityで開きます。同じ型番・状態で見つけた価格を下に入れると、送料込みの合計との差が分かります。','AI search opens in Perplexity. Enter prices for the same model and condition below to compare them with the total including shipping.');
    }
    if (myGearView) {
      const marketSearch = by('my-market-search');
      const quickMarketSearch = aiSearch.cloneNode(true);
      quickMarketSearch.id = 'my-quick-market-search';
      quickMarketSearch.textContent = tr('今の中古相場を調べる ↗','Check current used prices ↗');
      quickMarketSearch.onclick = () => searchMarket(true);
      marketSearch.append(quickMarketSearch);
      marketSearch.hidden = false;
      label('my-basic-hint','メーカー・型番・機器の種類で登録できます。','Choose the manufacturer and equipment type, and enter the model to register.');
      by('my-basic-hint').hidden = false;
      label('my-product-info-title','製品情報を追加（任意）','Add product information (optional)');
      productOptions.append(by('product-details'));
      productOptions.hidden = false;
      label('purchase-options-title','購入情報を追加（任意）','Add purchase information (optional)');
      purchaseOptions.append(purchase);
      purchaseOptions.hidden = false;
      const marketCheck = by('market-check');
      totalDisplay.style.gridColumn = '1 / -1';
      marketCheck.style.gridColumn = '1 / -1';
      totalDisplay.after(marketCheck);
      by('purchase-shop-map').parentElement.hidden = true;
      form.addEventListener('invalid', ({target}) => {
        const options = target.closest('#my-product-info, #purchase-options');
        if (options) options.open = true;
      }, true);
    }
    const inputs = [price,shipping,...dimensions,...available,comparables].filter(Boolean);
    function evaluate() {
      label('purchase-sold-search','ハードオフ公式通販 ↗','Hard Off official store ↗');
      const market = by('purchase-price-result');
      const prices = by('purchase-comps').value.normalize('NFKC').split(/\n|、/).map(value =>
        positive(value.trim().replace(/^[¥￥]\s*/, '').replace(/\s*円$/, '').replaceAll(',',''))
      ).filter(Boolean).sort((a,b)=>a-b);
      const {basePrice,shippingCost,total:actual} = priceParts();
      if(totalDisplay){
        totalDisplay.textContent = actual === null
          ? tr(priceLabel+' ＋ 送料 ＝ 合計（円）',priceLabel+' + shipping = total (JPY)')
          : tr(priceLabel+' '+formatNumber(basePrice)+' 円 ＋ 送料 '+formatNumber(shippingCost ?? 0)+' 円 ＝ 合計 '+formatNumber(actual)+' 円',
            priceLabel+' ¥'+formatNumber(basePrice)+' + shipping ¥'+formatNumber(shippingCost ?? 0)+' = total ¥'+formatNumber(actual));
      }
      market.toggleAttribute('data-compared',Boolean(prices.length && actual !== null));
      if (prices.length && actual !== null) {
        const low = prices[0], high = prices.at(-1);
        const band = actual < low ? tr('範囲より低い','below the range') : actual > high ? tr('範囲より高い','above the range') : tr('範囲内','within the range');
        const middle = Math.floor(prices.length/2);
        const median = prices.length%2 ? prices[middle] : (prices[middle-1]+prices[middle])/2;
        const delta = actual-median, difference = formatNumber(Math.abs(delta));
        const baseline = prices.length === 1 ? tr('比較価格','Comparable price') : tr('比較価格の中央値','Median comparable price');
        const verdict = delta === 0 ? tr('同額','same price') : delta < 0
          ? tr(difference+' 円安い','¥'+difference+' lower') : tr(difference+' 円高い','¥'+difference+' higher');
        market.textContent = tr(`送料込みの合計 ${formatNumber(actual)} 円／${baseline} ${formatNumber(median)} 円。合計は${verdict}。`,
          `Total including shipping ¥${formatNumber(actual)} / ${baseline} ¥${formatNumber(median)}. Total: ${verdict}.`);
        if (prices.length > 1) market.textContent += tr(` ${prices.length}件の範囲（${formatNumber(low)}〜${formatNumber(high)} 円）に対して${band}です。`,
          ` ${band} of ${prices.length} prices (¥${formatNumber(low)}–¥${formatNumber(high)}).`);
      } else {
        market.textContent = tr('同じ型番・同じ区分の価格を入力すると、送料込みの合計と比べられます。','Enter prices for the same model and condition to compare.');
      }
      const gaps = dimensions.map((input,index) => {
        const size = positive(input.value), space = positive(available[index].value);
        return size && space ? Math.round((space-size)*10)/10 : null;
      });
      const axis = [tr('幅','Width'),tr('高さ','Height'),tr('奥行','Depth')];
      by('purchase-fit').textContent = gaps.map((gap,index) => gap === null ? '' :
        `${axis[index]} ${gap < 0 ? tr('不足','short by') : tr('余り','remaining')} ${formatNumber(Math.abs(gap))} mm`).filter(Boolean).join(' / ');
    }
    function fill(priceHint = null) {
      if (!tagMode) return;
      if (!price.value) price.value = priceHint ?? tagPrice(text) ?? '';
      tagDimensions(text).forEach((number,index) => {
        if (number && !dimensions[index].value) dimensions[index].value = number;
      });
      if (condition.value === 'unknown') {
        const compact=text.normalize('NFKC').replace(/[\s　]+/g,'');
        if (/ジ[ャヤ][ンソ]ク/.test(compact) || /\bJUNK\b|AS[ -]IS/i.test(text)) condition.value = 'junk';
        else if (/中古/.test(compact) || /\bUSED\b/i.test(text)) condition.value = 'used';
        else if (/(?:^|[\s：:])新品(?:$|[\s：:])/m.test(text)) condition.value = 'new';
      }
      evaluate();
    }
    function setLocation(pin) {
      locationPin=pin;
      const status=by('shop-location-status');
      if(status)status.textContent=pin?tr('地図に記録する位置を取得しました。','Location ready to save on the map.'):'';
    }
    const locate=by('shop-use-location');
    if(locate){
      label('shop-use-location','現在地を記録する（任意）','Record current location (optional)');
      locate.onclick=()=>{
        const request=++locationRequest, status=by('shop-location-status');
        if(!navigator.geolocation){status.textContent=tr('位置情報を利用できません。','Location unavailable.');return;}
        status.textContent=tr('現在地を取得中…','Getting your location…');
        navigator.geolocation.getCurrentPosition(
          ({coords})=>{if(request===locationRequest)setLocation({lat:coords.latitude,lng:coords.longitude});},
          ()=>{if(request===locationRequest)status.textContent=tr('現在地を取得できません。店名・場所は手入力で保存できます。','Could not get your location. You can still save the store name or address.');},
          {timeout:10000,maximumAge:30000}
        );
      };
    }
    function selectMode(enabled) {
      tagMode = enabled;
      purchase.hidden = !(enabled || myGearView);
      purchase.disabled = purchase.hidden;
      if (myGearView) {
        purchaseOptions.open = enabled;
        productOptions.open = enabled;
      }
      if (enabled && !date.value) date.value = isoToday();
      onMode(enabled);
      fill();
    }
    inputs.forEach(element => element.addEventListener('input',evaluate));
    condition.addEventListener('change',evaluate);
    function search(suffix) {
      if (!form.elements.model.value.trim()) { form.elements.model.focus(); return; }
      const query = [form.elements.brand.value,form.elements.model.value,suffix].filter(Boolean).join(' ');
      window.open('https://www.google.com/search?q='+encodeURIComponent(query),'_blank','noopener,noreferrer');
    }
    function searchMarket(useAI) {
      const model = form.elements.model;
      const brand = form.elements.brand;
      if (myGearView && !brand.value.trim()) {
        (by('brand-other-control').hidden ? by('brand-choice') : brand).focus();
        return;
      }
      if (!model.value.trim()) { model.focus(); return; }
      const device = [brand.value.trim(),model.value.trim()].filter(Boolean).join(' ');
      const kind = (tagMode ? {junk:'ジャンク',used:'中古',new:'新品'}[condition.value] : null) || '中古';
      if (!useAI) {
        window.open('https://netmall.hardoff.co.jp/search/?q='+encodeURIComponent(device)+'&s=7','_blank','noopener,noreferrer');
        return;
      }
      const prompt = myGearView ? tr(
        '日本で「'+device+'」の現在の中古相場を調べてください。同じ型番の販売中と成約済みを分け、価格（円）・状態・出典URLを表形式で示してください。確認できない情報は推測しないでください。',
        'Find current used prices in Japan for "'+device+'". Match the exact model and separate current listings from completed sales. Present prices in JPY, condition, and source URLs in a table. Omit unverified information.'
      ) : tr(
        '日本で「'+device+'」の'+kind+'価格をウェブ検索してください。ハードオフ（オフモール）などで同じ型番・状態を確認し、販売中と成約済みを分けて価格を円で示してください。定価（発売当時の価格・円）と発売年も調べてください。結果は表形式で示してください（列：価格／状態・備考／出典）。定価と発売年も表に含め、各行に出典URLを添え、確認できない情報は推測しないでください。',
        'Search the web for Japanese prices for "'+device+'" ('+kind+'). Check Hard Off and other listings for the exact model and condition. Show prices in JPY, separate asking prices from completed sales, find the original list price and release year, and present the results in a table with columns Price / Condition and notes / Source. Include the original list price and release year in the table, cite the URL for every row, and omit unverified information.'
      );
      window.open('https://www.perplexity.ai/search?q='+encodeURIComponent(prompt),'_blank','noopener,noreferrer');
    }
    by('purchase-sold-search').onclick = () => searchMarket(false);
    if (aiSearch) aiSearch.onclick = () => searchMarket(true);
    by('purchase-size-search').onclick = () => search(tr('メーカー 外形寸法 幅 高さ 奥行','manufacturer dimensions width height depth'));
    evaluate();
    return {
      enabled:() => tagMode,
      hasPurchaseInfo,
      productDetails,
      selectMode,
      setPhoto(file) { photoFile = file; text = ''; },
      setText(value, priceHint = null) { text = value; fill(priceHint); },
      reset(keepMode) { photoFile = null; text = ''; locationRequest++; setLocation(undefined); selectMode(keepMode); evaluate(); },
      restore(record) {
        selectMode(true);
        date.value = isoToday();
        by('purchase-shop').value = record.shop || '';
        setLocation(record.location);
        price.value = record.basePrice ?? record.price ?? '';
        if(shipping)shipping.value = record.shippingCost ?? '';
        if(listPrice)listPrice.value = record.listPrice ?? '';
        if(releaseYear)releaseYear.value = record.releaseYear ?? '';
        condition.value = record.condition;
        dimensions.forEach((input,index) => { input.value = record.dimensions?.[index] ?? ''; });
        available.forEach((input,index) => { input.value = record.space?.[index] ?? ''; });
        by('purchase-comps').value = record.comparables || '';
        by('purchase-notes').value = record.notes || '';
        evaluate();
      },
      async record(candidate = false, savedTag) {
        if (!hasPurchaseInfo()) return undefined;
        const id = crypto.randomUUID();
        const purchaseDate = date.value;
        const notes = by('purchase-notes').value.trim();
        const {basePrice,shippingCost,total} = priceParts();
        const record = {
          id, date:candidate ? isoToday() : purchaseDate, price:total, basePrice, shippingCost,
          ...productDetails(),
          condition:condition.value,
          shop:by('purchase-shop').value.trim(),
          ...(locationPin?{location:locationPin}:{}),
          dimensions:dimensions.map(input=>positive(input.value)),
          space:available.map(input=>positive(input.value))
        };
        record.comparables = by('purchase-comps').value.trim();
        if (candidate) {
          record.notes = notes;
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
    const purchaseDetails = [];
    if(purchase.price !== null && purchase.basePrice && purchase.shippingCost !== null && purchase.shippingCost !== undefined){
      purchaseDetails.push(tr('本体 '+formatNumber(purchase.basePrice)+' 円 ＋ 送料 '+formatNumber(purchase.shippingCost)+' 円',
        'Item ¥'+formatNumber(purchase.basePrice)+' + shipping ¥'+formatNumber(purchase.shippingCost)));
    }
    if(purchase.listPrice)purchaseDetails.push(tr('定価 '+formatNumber(purchase.listPrice)+' 円','Original list price ¥'+formatNumber(purchase.listPrice)));
    if(purchase.releaseYear)purchaseDetails.push(tr('発売年 '+purchase.releaseYear+' 年','Release year '+purchase.releaseYear));
    if(purchaseDetails.length){
      const details=document.createElement('p');
      details.textContent=purchaseDetails.join(' ・ ');
      box.append(details);
    }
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
      title.textContent = [event.date,statusText(event.stage)].filter(Boolean).join(' · ');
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
