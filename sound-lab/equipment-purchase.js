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
  // Listed prices are not completed sales. Only accept unambiguous tax-inclusive amounts.
  function offMallURL(value){
    try{
      const url=new URL(String(value||'').trim());
      if(url.protocol==='https:'&&url.hostname==='netmall.hardoff.co.jp'&&/^\/product\/\d+\/?$/.test(url.pathname))return url.origin+url.pathname.replace(/\/?$/,'/');
    }catch{}
    return '';
  }
  function offMallPrice(value){
    const text=String(value||'').normalize('NFKC').replace(/(\d)\s*,\s*(?=\d)/g,'$1,').replace(/(\d)\s*\n\s*(?=\(?税込)/g,'$1 ');
    const amounts=[];
    const amount='([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{2,9})';
    for(const line of text.split(/\n/)){
      if(/送料|税抜|税別|定価|本体価格|参考価格/.test(line))continue;
      for(const m of line.matchAll(new RegExp(amount+'\\s*(?:円\\s*)?[（(]?\\s*税込(?:み)?','g')))amounts.push(Number(m[1].replaceAll(',','')));
      for(const m of line.matchAll(new RegExp('税込(?:み)?[価格\\s:：()¥]*'+amount,'g')))amounts.push(Number(m[1].replaceAll(',','')));
    }
    const unique=[...new Set(amounts.filter(n=>Number.isSafeInteger(n)&&n>0))];
    return unique.length===1?unique[0]:null;
  }
  function offMallTextDetails(value){
    const text=String(value||'').normalize('NFKC');
    const shop=text.match(/(?:ハードオフ|オーディオサロン)[^\n/]{1,35}?店/);
    const model=text.match(/型番\s*[:：]?\s*([A-Z0-9][A-Z0-9‐\-ー /]{1,32})/i);
    return {price:offMallPrice(text),shop:shop?.[0]?.trim()||'',model:model?.[1]?.trim()||'',condition:/ジャンク品/.test(text)?'junk':''};
  }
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
  // Printed checkboxes are not evidence of a checked status. Extract only explicit symptom phrases.
  function tagCondition(text, detail='', primary='') {
    const normalize=value=>String(value||'').normalize('NFKC');
    const full=normalize(text),compact=full.replace(/[\s　]+/g,'');
    const kind=/ジ[ャヤ][ンソ][クケ]品?|\bJUNK\b|AS[ -]IS/i.test(compact)?'junk':
      /中古品|\bUSED\b/i.test(full)?'used':/(?:^|[\s：:])新品(?:$|[\s：:])/m.test(full)?'new':'unknown';
    const patterns=[
      /(?:電源|通電)[^。\n]{0,18}(?:入らない|入リません|入りません|しない|しません|落ちる|落ちてしま|切れる|切れてしま|不良|不可)/,
      /(?:音|出力)[^。\n]{0,12}(?:出ない|出ません|出ず|出力なし|途切|不良)/,
      /(?:片側|片ch|左右|両ch|片チャンネル)[^。\n]{0,20}(?:出ない|出ません|不良|出力確認|音出し確認)/i,
      /ガリ|接点不良|固着|ノイズ|ハム音|異音|歪み|破損|欠品|液漏れ|腐食|ショート|保護回路|プロテクション|ヒューズ切れ/,
      /(?:再生|録音|読み込み|読込|開閉|回転)[^。\n]{0,18}(?:できない|出来ない|しない|不良|不可|悪い|不安定|誤動作|確認|ジャンク)/,
      /(?:端子|接続|状態|接触)[^。\n]{0,16}(?:悪い|悪く|不良|腐食|破損|折れ|ぐらつ|取れ)/,
      /(?:CD|MD|DVD|カセット|テープ)[^。\n]{0,15}(?:未チェック|未確認|チェック未|読まない|再生せず)/i,
      /パーツ取り|部品取り|修理できる方|直せる方|修理前提|要修理/,
      /動作不良|動作不可|動作しない|動きません|通電確認済|音出し確認済|動作確認済|動作未確認のため/,
      /(?:音量|ボリューム|VOL)[^。\n]{0,22}(?:音(?:が)?出|鳴[るり]|音漏れ|下がらない|効かない)/i,
      /(?:AUX|CD|LINE|PHONO|入力|チェック時|確認時)[^。\n]{0,24}(?:音(?:が)?出(?:ま[しす]|た|る)|音出し(?:確認)?|出力確認)/i
    ];
    const lines=[...normalize(detail).split(/[\n。！？]/),...full.split(/[\n。！？]/)];
    const found=[],seen=new Set(),summary=new Map();
    for(const raw of lines){
      const line=raw.trim().replace(/^[□☐☑✓○◯●・]+\s*/,'').replace(/[ \t　]+/g,'');
      if(!line||line.length>180||/^状態欄の読み取り/.test(line)||/保証するものでは|返品・交換|商品保証|買い取り時|返品返金不可だけ/.test(line))continue;
      // The form itself lists 動作未確認／電源は入りました／動作確認; don't interpret those options as checked.
      // Summarize only clearly recognized facts; do not infer a negative test from "チェック".
      let matched=false;
      for(const match of line.matchAll(/(CD|MD|DVD|カセット|テープ)(?:は|の)?(?:未チェック|未確認|チェック未)/gi)){
        const device=match[1].toUpperCase();
        summary.set('unchecked:'+device,device+'未チェック');matched=true;
      }
      for(const match of line.matchAll(/(CD|MD|DVD|カセット|テープ)(?:の)?再生(?:の)?(?:調子(?:が)?悪い|不良|不安定|誤動作|できない|出来ない|しない|不可)/gi)){
        const device=match[1].toUpperCase(),negative=/できない|出来ない|しない|不可/.test(match[0]);
        summary.set('play:'+device,device+(negative?'再生不可':'再生の調子が悪い'));matched=true;
      }
      // A short explicit power-failure remark can include OCR variants of 電.
      // In the actual narrow tag OCR, 通 is sometimes dropped or read as 下/目/昌/量.
      // Only recover this specific missing character when the full explicit junk reason remains.
      const noPowerWithJunk=/^[^A-Za-z0-9一-龯ぁ-んァ-ヶ]*(?:[下目昌量通逝])?[電雷竜龍](?:は|が)?し(?:な|奈)[いぃ](?:為|ため|タメ)ジ[ャヤ][ンソ][クケ]/.test(line);
      if(noPowerWithJunk||/(?:通[電雷竜龍]|逝電|通電)(?:は|が)?し(?:な|奈)[いぃ]|(?:電源|通電)(?:が|は)?入[らリ]?(?:ない|りません)/.test(line)){
        const note=/ジャンク|ジ[ャヤ][ンソ][クケ]/.test(line)?'通電しないためジャンク':'通電しない';
        if(!summary.has('power')||note.includes('ジャンク'))summary.set('power',note);
        matched=true;
        if(!/音出|出力|ノイズ|ガリ|固着|異音|破損|欠品|液漏れ|腐食|ショート|プロテクション|保護回路|ヒューズ|再生|録音|端子|接触|部品|パーツ/.test(line))continue;
      }
      // A positive output test is a condition observation, not a promise of normal operation.
      const inputTest=line.match(/(?:チェック時|確認時|点検時)?[、,:：]?(AUX|CD|LINE|PHONO|TUNER)(?:入力)?(?:から|で|にて)音(?:が)?出(?:ました|た|ます|る)/i);
      const zeroSound=/(?:音量|ボリューム|VOL)(?:を)?(?:0|ゼロ)(?:にしても|でも|にしているのに|に下げても)[^。\n]{0,20}(?:音(?:が)?出(?:ます|ました|る|た)|鳴(?:ります|る)|音漏れ)/i.test(line);
      if(inputTest){summary.set('input-test:'+inputTest[1].toUpperCase(),inputTest[1].toUpperCase()+'入力で音出し確認');matched=true;}
      if(zeroSound){summary.set('zero-sound',/ス[ピヒビ]ーカー/.test(line)?'音量0でもスピーカーから音が出る':'音量0でも音が出る');matched=true;}
      if((inputTest||zeroSound)&&!/ガリ|固着|ノイズ|ハム音|異音|歪み|破損|欠品|液漏れ|腐食|ショート|保護回路|プロテクション|ヒューズ切れ|再生|録音|端子|接触|落ち|切れ/.test(line))continue;
      // Recognize explicit notes (rather than the preprinted checkbox options). 
      // Group equivalent facts from overlapping OCR passes, without adding unchecked items.
      let generalFact=false;
      if(/(?:チェック時|確認時|点検時)[、,:：]?通電(?:し[まマ]した|確認(?:済み?|しました))|通電確認済[み]?/.test(line)){
        summary.set('power-ok','チェック時に通電を確認');generalFact=matched=true;
      }
      if(/(?:各|名)?ツマミ(?:に|の)?ガリ(?:あり|有り)|(?:各|名)?つまみ(?:に|の)?ガリ(?:あり|有り)/.test(line)){
        if(/(?:各|名)(?:ツマミ|つまみ)/.test(line))summary.set('knob-noise','各ツマミにガリあり');else if(!summary.has('knob-noise'))summary.set('knob-noise','ツマミにガリあり');generalFact=matched=true;
      }
      if(/(?:サビ|錆|さび)[・、*＊\s]*(?:ヨゴレ|汚れ|よごれ)(?:あり|有り|有)/.test(line)){
        if(!summary.has('rust-dirt'))summary.set('rust-dirt','サビ・汚れあり');generalFact=matched=true;
        if(/全体的に/.test(line))summary.set('rust-dirt','全体的にサビ・汚れあり');
      }
      if(/本体(?:のみ|だけ)/.test(line)){summary.set('unit-only','本体のみ');generalFact=matched=true;}
      if(/現状(?:渡し|わたし|出品)/.test(line)){summary.set('as-is','現状渡し');generalFact=matched=true;}
      if(generalFact&&!/固着|接点不良|ハム音|異音|歪み|破損|欠品|液漏れ|腐食|ショート|保護回路|プロテクション|ヒューズ切れ|再生|録音|読み込み|端子|出力|音出|落ち|切れ|部品|パーツ/.test(line))continue;
      // The same narrow tag row is read several times. Common OCR substitutions
      // in speaker/connection/terminal must not become extra fault descriptions.
      const speakerConnector=/(?:ス[ピヒビ]ーカー|スピーカ)との.{0,6}続.{0,2}子(?:も|の)?(?:状態(?:が)?悪い|不良|(?:の)?接触不良)/.test(line);
      if(speakerConnector||/接続端子(?:も|の)?状態(?:が)?悪い|接続端子不良|接続端子(?:の)?接触不良/.test(line)){
        const note=speakerConnector||/(?:ス[ピヒビ]ーカー|スピーカ)との接続端子/.test(line)?'スピーカーとの接続端子の状態が悪い':'接続端子の状態が悪い';
        if(!summary.has('connector')||note.startsWith('スピーカー'))summary.set('connector',note);
        matched=true;
      }
      if(/(?:パーツ|部品)取[りリ]/.test(line)){
        const note=/直せる方|修理できる方/.test(line)?'修理できる方・部品取りにおすすめ':'部品取りの記載あり';
        if(!summary.has('parts')||note.startsWith('修理'))summary.set('parts',note);
        matched=true;
      }
      if(matched&&!/ガリ|固着|ノイズ|ハム音|異音|歪み|破損|欠品|液漏れ|腐食|ショート|保護回路|プロテクション|ヒューズ切れ|電源[^。]{0,15}(?:落ち|切れ|入らない)|通電しない/.test(line))continue;
      if(!patterns.some(pattern=>pattern.test(line)))continue;
      const cleaned=line.replace(/^[^A-Za-z0-9一-龯ぁ-んァ-ヶ]+|[^A-Za-z0-9一-龯ぁ-んァ-ヶ。？！]+$/g,'');
      const key=cleaned.replace(/[、。,.]/g,'');
      if(!seen.has(key)&&found.length<6){seen.add(key);found.push(cleaned);}
    }
    const order=[...summary.entries()].sort((a,b)=>{
      const rank=key=>key.startsWith('unchecked:')?0:key.startsWith('play:')?1:key==='connector'?2:3;
      return rank(a[0])-rank(b[0]);
    }).map(([,value])=>value);
    // Truncated duplicate advice from another OCR pass is not a new symptom.
    // Keep the original OCR untouched in the separate review disclosure.
    const similar=(left,right)=>{
      const clean=value=>value.replace(/[\s、。,.・*＊]/g,'');
      const a=clean(left),b=clean(right);
      if(a===b)return true;
      if(Math.min(a.length,b.length)<9||Math.abs(a.length-b.length)>3)return false;
      let row=Array.from({length:b.length+1},(_,i)=>i);
      for(let i=1;i<=a.length;i++){
        const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next;
      }
      // Keep different polarity, channels and numbers as distinct facts.
      if(/ない|不可|不良|未確認|未チェック|済|できる|できない/.test(a)!==/ない|不可|不良|未確認|未チェック|済|できる|できない/.test(b))return false;
      if((a.match(/[A-Za-z0-9]+/g)||[]).join()!==(b.match(/[A-Za-z0-9]+/g)||[]).join())return false;
      return row[b.length]<=Math.min(2,Math.floor(Math.max(a.length,b.length)*.12));
    };
    const uniqueFaults=found.filter((line,index)=>{
      if(summary.has('parts')&&/^(?:直せる方|修理できる方)[、。,.：:・]?[0-9０-９\s、。,.：:・]*$/.test(line))return false;
      return !order.some(other=>similar(other,line))&&!found.slice(0,index).some(other=>similar(other,line));
    });
    const recognized=[...order,...uniqueFaults];
    // Preserve unfamiliar condition descriptions from the isolated description region.
    // This is OCR evidence, not generated text; exclude only form labels, prices and non-text noise.
    const cleanDescription=value=>String(value||'').split(/[\n。！？]/).map(raw=>raw.normalize('NFKC').trim()
      .replace(/^[□☐☑✓○◯●・\s]+/,'')
      .replace(/^(?:(?:動作未確認|電源は入りました|動作確認)[□☐☑✓○◯●・\s]*)+/, '')
      .trim()).filter(line=>{
        const jp=(line.match(/[一-龯ぁ-んァ-ヶ]/g)||[]).length;
        if(jp<4||line.length>180||jp/Math.max(1,line.length)<.32)return false;
        if(/保証するものでは|返品・交換|商品保証|買い取り時|返品返金不可だけ|本体価格|税込|メーカー名|^型番|^品名|^ハードオフ|^状態欄の読み取り|^ジャンク品$|^中古品$|^新品$|^プリメインアンプ$/.test(line))return false;
        if(/^(?:動作未確認|電源は入りました|動作確認|通電確認|チェック時|確認時|点検時)[\s・]*$/.test(line))return false;
        return /[ぁ-ん]{2,}|(?:不良|確認|不可|欠品|破損|現状|異音|出力|端子|ガリ|入力|ノイズ|操作|動作|音量|接続)/.test(line);
      });
    let originals=cleanDescription(primary);
    // If none of the focused text made it through, retain recognizable original
    // lines from the alternate condition-region reads rather than returning blank.
    if(!originals.length&&!recognized.length)originals=cleanDescription(detail);
    originals=originals.filter((line,index)=>!originals.slice(0,index).some(other=>similar(other,line)));
    const covered=new Set();
    for(const line of originals){
      const known=tagCondition(line).notes.split('\n').filter(Boolean);
      for(const note of known)for(const candidate of recognized)if(similar(candidate,note)||candidate===note)covered.add(candidate);
    }
    const combined=[...originals,...recognized.filter(line=>!covered.has(line)&&!originals.some(other=>similar(other,line)))];
    return {kind,notes:combined.join('\n')};
  }
  // Use the focused condition read for editing; the alternate OCR passes remain
  // available as evidence, but must not flood the saved notes with repetitions.
  function conditionDraft(text, detail='', primary='') {
    const focused=primary ? tagCondition(primary,'',primary).notes : '';
    return (focused || tagCondition(text,detail,primary).notes).trim().slice(0,1200);
  }
  function suggestedCeiling(prices,condition,confirmed) {
    const values=prices.filter(n=>Number.isFinite(n)&&n>0).sort((a,b)=>a-b);
    if(!confirmed||condition==='unknown'||values.length<2)return null;
    // Conservative lower quartile of equivalent completed sales, rounded down to ¥100.
    const at=(values.length-1)*.25,lo=Math.floor(at),hi=Math.ceil(at);
    const quartile=values[lo]+(values[hi]-values[lo])*(at-lo);
    return Math.floor(quartile/100)*100||null;
  }
  function tagDimensions(text) {
    const normalized = text.normalize('NFKC');
    return [['幅','W'],['高さ','H'],['奥行き?','D']].map(([ja,en]) => {
      const match = normalized.match(new RegExp('(?:'+ja+'|\\b'+en+')[\\s:：]*(\\d+(?:\\.\\d+)?)\\s*(mm|cm)\\b','i'));
      return match ? Number(match[1]) * (match[2].toLowerCase() === 'cm' ? 10 : 1) : null;
    });
  }
  // A nationwide public map-data query contains no device position. GPS distance
  // calculation and store selection stay in the browser.
  const hardOffStoreCache='cval-hardoff-osm-japan-v1';
  const hardOffDirectoryURL='hardoff-stores-jp.json?v=20261219';
  const hardOffMapQuery='[out:json][timeout:20];(nwr["name"~"ハード[・ 　]?オフ|hard[ .・-]?off",i](20,122,46,154);nwr["name:ja"~"ハード[・ 　]?オフ"](20,122,46,154);nwr["brand"~"ハード[・ 　]?オフ|hard[ .・-]?off",i]["branch"](20,122,46,154););out center;';
  const hardOffName=/ハード[・\s]*オフ|hard[ .・-]*off/i;
  function namedHardOff(tags={}){
    const names=[tags['name:ja'],tags.name,tags['name:en']].filter(value=>typeof value==='string');
    for(const raw of names){
      const name=raw.normalize('NFKC').trim().replace(/\s+/g,' ');
      if(!hardOffName.test(name))continue;
      const rest=name.replace(/ハード[・\s]*オフ|hard[ .・-]*off/ig,'')
        .replace(/オフハウス|ホビーオフ|ブックオフ|ガレージオフ|off[ -]*house|hobby[ -]*off|book[ -]*off|garage[ -]*off/ig,'')
        .replace(/[\s・&＋+／/、,()（）\-]/g,'');
      if(rest&&rest!=='店'&&rest!=='店舗')return name;
    }
    if(hardOffName.test([tags.brand,...names].join(' '))&&typeof tags.branch==='string'&&tags.branch.trim()){
      const branch=tags.branch.trim();
      return hardOffName.test(branch)?branch:'ハードオフ '+branch;
    }
    return '';
  }
  function nearbyHardOff(elements,lat,lng,maxMeters=50000){
    const rad=Math.PI/180;
    const distance=(a,b)=>{
      const v=Math.sin((a-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(a*rad)*Math.sin((b-lng)*rad/2)**2;
      return 6371000*2*Math.asin(Math.sqrt(Math.min(1,v)));
    };
    const stores=[];
    for(const element of elements||[]){
      const tags=element.tags||{}, name=namedHardOff(tags);
      const a=element.lat??element.center?.lat,b=element.lon??element.center?.lon;
      if(!name||!Number.isFinite(a)||!Number.isFinite(b)||tags.disused==='yes'||tags.abandoned==='yes'||tags.shop==='vacant'||tags.shop==='closed')continue;
      const meters=distance(a,b);
      if(meters<=maxMeters)stores.push({name,lat:a,lng:b,meters});
    }
    stores.sort((a,b)=>a.meters-b.meters);
    const distinct=[];
    const key=value=>value.normalize('NFKC').toLowerCase().replace(/ハード[・\s]*オフ|hard[ .・-]*off/ig,'').replace(/[\s・\-]/g,'');
    for(const item of stores){
      if(!distinct.some(other=>key(other.name)===key(item.name)&&Math.abs(item.lat-other.lat)<.003&&Math.abs(item.lng-other.lng)<.003))distinct.push(item);
      if(distinct.length===5)break;
    }
    return distinct;
  }
  let exifReaderPromise;
  function getExifReader(){
    if(window.exifr?.gps)return Promise.resolve(window.exifr);
    if(!exifReaderPromise){
      exifReaderPromise=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src='https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/full.umd.js';
        script.referrerPolicy='no-referrer';
        const timer=setTimeout(()=>{script.remove();reject(Error('EXIF reader timeout'));},10000);
        script.onload=()=>{clearTimeout(timer);window.exifr?.gps?resolve(window.exifr):reject(Error('EXIF reader missing'));};
        script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('EXIF reader failed'));};
        document.head.append(script);
      }).catch(error=>{exifReaderPromise=null;throw error;});
    }
    return exifReaderPromise;
  }
  function validPhotoGPS(gps){
    const latitude=gps?.latitude,longitude=gps?.longitude;
    return Number.isFinite(latitude)&&Number.isFinite(longitude)&&Math.abs(latitude)<=90&&Math.abs(longitude)<=180&&(latitude!==0||longitude!==0)
      ? {latitude,longitude}:null;
  }
  async function photoGPSInput(file){
    // WebP EXIF chunks may wrap TIFF data in an optional Exif header.
    const head=new Uint8Array(await file.slice(0,12).arrayBuffer());
    const ascii=(bytes,offset,length)=>String.fromCharCode(...bytes.slice(offset,offset+length));
    if(ascii(head,0,4)!=='RIFF'||ascii(head,8,4)!=='WEBP')return file;
    let offset=12;
    while(offset+8<=file.size){
      const header=await file.slice(offset,offset+8).arrayBuffer();
      const bytes=new Uint8Array(header),size=new DataView(header).getUint32(4,true);
      const start=offset+8;
      if(start+size>file.size)break;
      if(ascii(bytes,0,4)==='EXIF'){
        const prefix=new Uint8Array(await file.slice(start,start+6).arrayBuffer());
        return file.slice(start+(ascii(prefix,0,4)==='Exif'?6:0),start+size);
      }
      offset=start+size+(size%2);
    }
    return null;
  }
  async function readPhotoGPS(file){
    const input=await photoGPSInput(file);
    if(!input)return null;
    const reader=await getExifReader();
    return validPhotoGPS(await reader.gps(input));
  }
  let hardOffStoreRequest;
  async function loadHardOffStores(){
    let cached;
    try{cached=JSON.parse(localStorage.getItem(hardOffStoreCache)||'null');}catch{}
    if(!hardOffStoreRequest){
      hardOffStoreRequest=(async()=>{
        // The official public store directory is bundled on this site; GPS never leaves the device.
        try{
          const result=await fetch(hardOffDirectoryURL,{credentials:'same-origin'});
          if(!result.ok)throw Error('Store directory unavailable');
          const directory=await result.json();
          if(!Array.isArray(directory.elements)||directory.elements.length<300||directory.elements.length!==directory.expected)throw Error('Incomplete official directory');
          return directory.elements;
        }catch(error){
          console.warn('Bundled Hard Off directory unavailable; using map fallback',error);
        }
        if(Array.isArray(cached?.elements)&&cached.elements.length&&Date.now()-cached.time<7*86400000)return cached.elements;
        const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
        try{
          const response=await fetch('https://overpass.private.coffee/api/interpreter?data='+encodeURIComponent(hardOffMapQuery),{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
          if(!response.ok)throw Error('Map data unavailable');
          const data=await response.json();
          if(!Array.isArray(data.elements)||!data.elements.length||data.remark)throw Error('Incomplete map data');
          try{localStorage.setItem(hardOffStoreCache,JSON.stringify({time:Date.now(),elements:data.elements}));}catch{}
          return data.elements;
        }catch(error){
          if(Array.isArray(cached?.elements)&&cached.elements.length)return cached.elements;
          throw error;
        }finally{clearTimeout(timer);}
      })().finally(()=>{hardOffStoreRequest=null;});
    }
    return hardOffStoreRequest;
  }
  let databasePromise;
  function database() {
    databasePromise ||= new Promise((resolve,reject) => {
      const open = indexedDB.open('sound-lab-equipment-tags',1);
      const timeout=setTimeout(()=>reject(Error('Photo database open timed out')),10000);
      const finish=(fn,value)=>{clearTimeout(timeout);fn(value);};
      open.onupgradeneeded = () => {if(!open.result.objectStoreNames.contains('tags'))open.result.createObjectStore('tags');};
      open.onsuccess = () => finish(resolve,open.result);
      open.onerror = () => finish(reject,open.error);
      open.onblocked = () => finish(reject,Error('Photo database blocked'));
    }).catch(error => { databasePromise = null; throw error; });
    return databasePromise;
  }
  async function tagStore(mode, operation) {
    const db = await database();
    return new Promise((resolve,reject) => {
      const transaction = db.transaction('tags',mode);
      const request = operation(transaction.objectStore('tags'));
      const timeout=setTimeout(()=>{try{transaction.abort();}catch{}reject(Error('Photo storage timed out'));},10000);
      transaction.oncomplete = () => {clearTimeout(timeout);resolve(request.result);};
      transaction.onerror = transaction.onabort = () => {clearTimeout(timeout);reject(transaction.error||request.error||Error('Photo storage failed'));};
    });
  }
  async function savePhoto(blob) {
    const key = crypto.randomUUID();
    try{await tagStore('readwrite',store => store.put(blob,key));}
    catch(error){
      // WebKit can reject direct Blob writes. Store identical bytes instead, never drop the photo.
      const bytes=await blob.arrayBuffer();
      await tagStore('readwrite',store=>store.put({cvalPhotoBytes:bytes,type:blob.type},key));
    }
    return key;
  }
  const readTag = async key => {const value=await tagStore('readonly',store=>store.get(key));return value?.cvalPhotoBytes instanceof ArrayBuffer?new Blob([value.cvalPhotoBytes],{type:value.type}):value;};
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
  const productCatalogue = {
      'TRIO|KA-3300': {year:1975,approx:true,price:34500,dimensions:[380,140,255],schematicUrl:'https://www.audioservicemanuals.com/k/kenwood/kenwood-ka/160995-kenwood-ka-3300-schematic',ja:'資料掲載：1975年頃・定価34,500円。',en:'Archive: circa 1975, list price ¥34,500.',url:'https://audio-heritage.jp/TRIO-KENWOOD/amp/ka-3300.html'},
      'ONKYO|FR-UN7': {year:2005, ja:'X-UN7セットは84,000円（税込）。本体FR-UN7単体の定価は未確認。', en:'The X-UN7 set cost ¥84,000 incl. tax; standalone FR-UN7 list price unverified.', url:'https://av.watch.impress.co.jp/docs/20050914/onkyo.htm'},
      'ONKYO|FR-UN9': {year:2005, ja:'X-UN9セットは94,500円（税込）。本体単体の定価は未確認。', en:'The X-UN9 set cost ¥94,500 incl. tax; standalone list price unverified.', url:'https://av.watch.impress.co.jp/docs/20050914/onkyo.htm'},
      'DENON|POA-1001': {year:1976,approx:true,price:178000,ja:'発売時資料：1976年頃・定価178,000円。',en:'Archive: circa 1976, original list price ¥178,000.',url:'https://audio-heritage.jp/DENON/amp/poa-1001.html'},
      'YAMAHA|A-S501': {year:2014,price:60000,ja:'メーカー発表の発売時本体価格（税抜）。',en:'Manufacturer launch price, before tax.',url:'https://archive.yamaha.com/ja/news_release/2014/14082601.html'},
      'YAMAHA|A-S301': {year:2014,price:40000,ja:'メーカー発表の発売時本体価格（税抜）。',en:'Manufacturer launch price, before tax.',url:'https://archive.yamaha.com/ja/news_release/2014/14082601.html'},
      'YAMAHA|A-S801': {year:2014,price:100000,ja:'メーカー発表の発売時本体価格（税抜）。',en:'Manufacturer launch price, before tax.',url:'https://archive.yamaha.com/ja/news_release/2014/14082601.html'},
      'PIONEER|SA-8900': {year:1975,price:78000,ja:'資料掲載：1975年頃・78,000円。',en:'Archive: circa 1975, ¥78,000.',url:'https://audio-heritage.jp/PIONEER-EXCLUSIVE/amp/sa-8900.html'},
      'SANSUI|AU-A607': {year:1986,price:79800,ja:'AU-α607として資料掲載。',en:'Listed as AU-α607 in the archive.',url:'https://audio-heritage.jp/SANSUI/amp/au-alpha607.html'}
    };

  function productKeyFor(brand,model){
    const b=String(brand||'').normalize('NFKC').toUpperCase().replace(/[\s・._/-]/g,'');
    const aliases={'トリオ':'TRIO','KENWOOD':'TRIO','ケンウッド':'TRIO','TRIOKENWOOD':'TRIO','デノン':'DENON','デンオン':'DENON','オンキヨー':'ONKYO','オンキョー':'ONKYO','ヤマハ':'YAMAHA','パイオニア':'PIONEER','サンスイ':'SANSUI','山水':'SANSUI'};
    return (aliases[b]||b)+'|'+String(model||'').normalize('NFKC').toUpperCase().replace(/[‐‑–—−ー-]/g,'').replace(/\s+/g,'').replace(/[Αα]/g,'A');
  }
  function findProduct(brand,model){
    const key=productKeyFor(brand,model);
    return Object.entries(productCatalogue).find(([name])=>productKeyFor(...name.split('|'))===key)?.[1]||null;
  }
  function productURL(value){
    try{const u=new URL(String(value||'').trim());return /^https?:$/.test(u.protocol)?u.href:'';}catch{return '';}
  }
  const productEndpoint='https://cval-product-lookup-20261226.sp82fgtsgh.chatgpt.site/api/product';
  async function lookupProduct(brand,model,category=''){
    if(!String(brand).trim()||!String(model).trim())return null;
    const url=productEndpoint+'?'+new URLSearchParams({brand,model,category});
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await fetch(url,{signal:controller.signal,credentials:'omit'});
      if(response.status===404||response.status===400)return null;
      if(!response.ok){const error=Error('lookup_unavailable');error.status=response.status;throw error;}
      const ref=(await response.json()).product;
      if(!ref||productKeyFor(ref.brand,ref.model)!==productKeyFor(brand,model))return null;
      const source=new URL(ref.url);if(source.origin!=='https://audio-heritage.jp')return null;
      return {url:source.href,price:positive(ref.price),year:positive(ref.year),approx:!!ref.approx,dimensions:Array.isArray(ref.dimensions)?ref.dimensions.slice(0,3).map(positive):null,weightKg:positive(ref.weightKg)};
    }finally{clearTimeout(timeout);}
  }
  function productValues(item){
    const value=item.purchase||item;
    return {
      listPrice:value.listPrice??item.listPrice??null,releaseYear:value.releaseYear??item.releaseYear??null,
      releaseYearApprox:value.releaseYearApprox??item.releaseYearApprox??false,
      dimensions:value.dimensions||item.dimensions||[],weightKg:value.weightKg??item.weightKg??null,productSources:{...(item.productSources||{}),...(value.productSources||{})}
    };
  }
  function fillProduct(item,ref){
    if(!ref)return null;
    const current=productValues(item),updated={...current,productSources:{...current.productSources}};
    let changed=false;
    if(!positive(current.listPrice)&&ref.price){updated.listPrice=ref.price;updated.productSources.listPrice=ref.url;changed=true;}
    if(!positive(current.releaseYear)&&ref.year){updated.releaseYear=ref.year;updated.releaseYearApprox=!!ref.approx;updated.productSources.releaseYear=ref.url;changed=true;}
    if(!positive(current.weightKg)&&ref.weightKg){updated.weightKg=ref.weightKg;updated.productSources.weightKg=ref.url;changed=true;}
    if(ref.dimensions){
      updated.dimensions=[0,1,2].map(i=>positive(current.dimensions[i])||ref.dimensions[i]||null);
      if(updated.dimensions.some((n,i)=>n!== (current.dimensions[i]??null))){if(!current.dimensions.some(positive))updated.productSources.dimensions=ref.url;changed=true;}
    }
    return changed?updated:null;
  }
  function withProduct(item,values){
    // Only change metadata on the selected individual. Preserve the full purchase,
    // photos, repair history, price, shop and other existing fields.
    if(item.purchase)return {...item,purchase:{...item.purchase,...values}};
    return {...item,...values};
  }
  function productSearch(brand,model,tr){
    if(!String(brand).trim()||!String(model).trim())return false;
    const prompt=tr(
      '「'+brand+' '+model+'」の製品情報を調べてください。メーカー公式資料・当時のカタログを優先し、同じ型番の日本国内発売当時の定価（円）、発売年、外寸（幅×高さ×奥行、mm）、オーディオの足跡の機種別ページURL、回路図またはサービスマニュアルの機種別公開ページURLを調べてください。資料は同じ型番のみ（末尾のD等も厳密一致）。中古相場とは区別し、不明は確認できず。Markdown表のみ（項目｜値｜出典URL）。メーカーと型番も独立した行に必ず含め、各数値の根拠URLを記載してください。',
      'Research the exact model '+brand+' '+model+'. Prefer manufacturer or period catalogues. Report the original Japanese list price in JPY (not used prices), release year and dimensions (W × H × D in mm), exact-model Audio Heritage page URL (row label: Audio Heritage), and schematic or service-manual page URL (row label: Schematic). Exclude similar models or suffix variants. Return only a Markdown table Item | Value | Source URL, including separate Manufacturer and Model rows. Mark unverified values unknown and cite source URLs.');
    window.open('https://www.perplexity.ai/search?q='+encodeURIComponent(prompt),'_blank','noopener,noreferrer');return true;
  }
  function parseProductText(text,brand,model){
    const rows=[];
    for(const line of String(text||'').normalize('NFKC').split(/\r?\n/)){
      const cells=(line.includes('\t')?line.split('\t'):line.trim().replace(/^\||\|$/g,'').split('|')).map(x=>x.trim().replace(/\*\*/g,''));
      if(cells.length<2)continue;rows.push(cells);
    }
    const find=re=>rows.find(r=>re.test(r[0]));
    const b=find(/^(メーカー(?:名)?|manufacturer|brand)$/i)?.[1],m=find(/^(型番|機種名|モデル|model(?: number)?)$/i)?.[1];
    if(!b||!m||productKeyFor(b,m)!==productKeyFor(brand,model))return null;
    const result={productSources:{}};
    for(const [key,re] of [['listPrice',/^(定価(?:\s*[(（].*?[)）])?|発売当時の価格|original list price(?:\s*\(jpy\))?)$/i],['releaseYear',/^(発売年|release year)$/i],['dimensions',/^(外寸(?:\s*\(.*?\))?|外形寸法(?:\s*\(.*?\))?|dimensions(?:\s*\(.*?\))?)$/i]]){
      const r=find(re);if(!r)continue;
      const source=productURL(r[2]?.match(/https?:\/\/[^\s<>()[\]]+/i)?.[0]);if(!source)continue;
      let v=r[1].replace(/\s/g,'');
      if(key==='listPrice'){
        const n=v.match(/^(?:￥|¥|JPY)?([\d,]+)(?:円|JPY)?(?:\((?:税込|税抜|税別)\))?$/i);
        if(n&&Number.isSafeInteger(Number(n[1].replaceAll(',','')))&&Number(n[1].replaceAll(',',''))>0)result[key]=Number(n[1].replaceAll(',',''));
      }else if(key==='releaseYear'){
        const n=v.match(/^(?:circa|c\.)?(\d{4})(?:年)?(?:頃|ごろ|前後)?$/i);
        if(n){result[key]=Number(n[1]);result.releaseYearApprox=/頃|ごろ|前後|circa|^c\./i.test(v);}
      }else{
        const n=v.match(/^(\d+(?:\.\d+)?)(?:mm)?[×xX*](\d+(?:\.\d+)?)(?:mm)?[×xX*](\d+(?:\.\d+)?)(?:mm)?$/i);
        if(n&&n.slice(1).every(x=>Number(x)>0))result[key]=n.slice(1).map(Number);
      }
      if(result[key])result.productSources[key]=source;
    }
    for(const [key,re] of [['audioHeritageUrl',/^(オーディオの足跡|Audio Heritage)$/i],['schematicUrl',/^(回路図(?:・サービスマニュアル)?|サービスマニュアル|schematic|service manual)$/i]]){
      const row=find(re);if(!row||/^(不明|確認できず|unknown|unverified|n\/a|[-—]+)$/i.test(row[1]))continue;
      const url=productURL([row[1],row[2]].filter(Boolean).join(' ').match(/https?:\/\/[^\s<>()[\]]+/i)?.[0]);
      if(!url)continue;
      if(key==='audioHeritageUrl'&&new URL(url).hostname.toLowerCase().replace(/^www\./,'')!=='audio-heritage.jp')continue;
      result[key]=url;
    }
    return Object.keys(result.productSources).length||result.audioHeritageUrl||result.schematicUrl?result:null;
  }
  function productImportControls(tr,identity,apply){
    const box=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent=tr('検索結果を取り込む','Import search results');box.append(summary);
    const hint=document.createElement('small');hint.textContent=tr('検索結果の表（メーカー・型番・定価・発売年・外寸・資料リンク・出典）をコピーして貼り付けてください。','Paste the search table including manufacturer, model, list price, release year, dimensions, reference links and sources.');
    const input=document.createElement('textarea');input.rows=4;input.maxLength=16000;input.placeholder=tr('検索結果の表をここに貼り付け','Paste search table here');
    input.addEventListener('paste',event=>{
      const html=event.clipboardData?.getData('text/html');if(!html)return;
      const doc=new DOMParser().parseFromString(html,'text/html');
      const rows=Array.from(doc.querySelectorAll('table tr'),r=>Array.from(r.cells,(c,i)=>i===2?(c.querySelector('a[href]')?.getAttribute('href')||c.textContent.trim()):c.textContent.trim()));
      if(!rows.length)return;event.preventDefault();input.setRangeText(rows.map(r=>r.join('\t')).join('\n').slice(0,input.maxLength),input.selectionStart,input.selectionEnd,'end');
    });
    const search=document.createElement('button');search.type='button';search.textContent=tr('AIで製品情報を調べる ↗','Find product information with AI ↗');search.onclick=()=>{const [brand,model]=identity();if(!productSearch(brand,model,tr))message.textContent=tr('メーカー・型番を入力してください。','Enter manufacturer and model.');};
    const take=document.createElement('button');take.type='button';take.textContent=tr('検索結果を入力欄に反映','Fill fields from search results');
    const message=document.createElement('p');message.setAttribute('role','status');
    take.onclick=()=>{const [brand,model]=identity(),result=parseProductText(input.value,brand,model);if(!result){message.textContent=tr('メーカー・型番の一致と、数値・出典URLを確認してください。','Check matching manufacturer and model, values and source URLs.');return;}apply(result);message.textContent=tr('反映しました。内容と出典を確認して保存してください。','Fields filled. Check values and sources before saving.');};
    box.append(hint,search,input,take,message);return box;
  }

  function mount(form,tr,onMode) {
    const by = id => document.getElementById(id);
    const purchase = by('purchase-panel');
    let tagMode = false;
    const price = by('purchase-price');
    const shipping = by('purchase-shipping');
    const listPrice = by('purchase-list-price');
    const releaseYear = by('purchase-release-year');
    const weight=document.createElement('input');weight.type='number';weight.min='0.1';weight.step='any';weight.inputMode='decimal';weight.id='purchase-weight';
    const weightLabel=document.createElement('label');weightLabel.textContent=tr('重量（kg）','Weight (kg)');weightLabel.append(weight);releaseYear.closest('label').after(weightLabel);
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
    let photoFile, text = '', conditionText='', conditionPrimary='', autoNotes='', notesEdited=false, autoCondition='', locationPin, locationRequest=0;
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
    const faultDefs=[
      ['junk','ジャンク品','Junk',/ジャンク/],
      ['no_power','電源が入らない','No power',/通電しない|通電しません|通電せず|通電不可|電源が?入らない|電源入らず/],
      ['power_drop','電源が途中で落ちる','Power shuts off',/電源.{0,12}落ち|点灯後.{0,12}落ち/],
      ['one_channel','片チャンネル音が出ない','One channel silent',/片[側チャンネル]{1,7}.{0,8}音が?出ない|[左右LR]チャンネル.{0,8}音が?出ない/],
      ['volume_fault','音量調整異常','Volume control fault',/ボリューム.{0,8}[0０ゼロ].{0,12}音が?出|音量が?下がらない/],
      ['scratch','ガリ・接触不良','Scratchy controls',/ガリあり|ガリがある|接触不良/],
      ['noise','ノイズ・異音','Noise',/ノイズあり|異音あり|ハム音あり/],
      ['disc_spin','ディスクが回らない','Disc does not spin',/ディスクが?回らない|CDが?回らない/],
      ['disc_read','ディスク読み取り不良','Disc read failure',/読み込まない|読み取り不良|認識しない/],
      ['tray','トレイ開閉不良','Tray fault',/トレイ.{0,8}(開かない|閉まらない|開閉不良)/],
      ['remote','リモコンなし','Remote missing',/リモコン(?:が?ない|なし|無し|欠品)/],
      ['remote_present','リモコンあり','Remote included',/リモコン(?:付き|付属|あり|有り)/],
      ['panel_damage','前面パネル破損','Front panel damage',/(?:前面|フロント)パネル.{0,5}(?:割れ|破損|ひび)/],
      ['cosmetic_damage','傷・へこみ','Scratches / dents',/傷あり|キズあり|へこみあり|凹みあり/],
      ['knob_missing','つまみ欠品','Knob missing',/(?:つまみ|ツマミ|ノブ).{0,5}(?:欠品|なし|無し)/],
      ['untested','動作未確認','Untested',/動作未確認|動作確認していません/]
    ];
    const faultBox=document.createElement('div');faultBox.style.gridColumn='1/-1';
    const faultTitle=document.createElement('strong');faultTitle.textContent=tr('故障チェック（自動候補を確認・修正）','Fault checklist (review suggestions)');faultBox.append(faultTitle);
    const raw=document.createElement('details'),rawTitle=document.createElement('summary'),rawText=document.createElement('p');rawTitle.textContent=tr('OCR原文','Original OCR');rawText.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';raw.append(rawTitle,rawText);faultBox.append(raw);
    const cropBox=document.createElement('div'),cropTitle=document.createElement('strong');cropTitle.textContent=tr('症状の写真（範囲を調整）','Fault photo (adjust crop)');cropBox.append(cropTitle);cropBox.hidden=true;faultBox.prepend(cropBox);
    const cropImage=document.createElement('img');cropImage.style.cssText='width:100%;max-height:360px;object-fit:contain';cropImage.hidden=true;
    const cropControls=document.createElement('details'),adjustTitle=document.createElement('summary');adjustTitle.textContent=tr('微調整・回転','Fine adjustment / rotation');cropControls.append(adjustTitle);cropBox.append(cropControls);
    let cropURL='',cropRegion=[0,0,100,100],cropRotation=0;
    const cropCanvas=document.createElement('canvas');cropCanvas.style.cssText='width:100%;height:auto;cursor:zoom-in';cropBox.insertBefore(cropCanvas,cropControls);
    const sliders=['左','上','幅','高さ'].map((name,i)=>{const l=document.createElement('label'),input=document.createElement('input');l.textContent=name;input.type='range';input.min=i<2?'0':'5';input.max='100';input.value=cropRegion[i];input.oninput=()=>{cropRegion[i]=Number(input.value);drawCrop();};l.append(input);cropControls.append(l);return input;});
    const rotate=document.createElement('button');rotate.type='button';rotate.textContent=tr('写真を90°回転','Rotate 90°');rotate.onclick=()=>{cropRotation=(cropRotation+90)%360;drawCrop();};cropControls.append(rotate);const resetCrop=document.createElement('button');resetCrop.type='button';resetCrop.textContent=tr('全体に戻す','Reset crop');resetCrop.onclick=()=>{cropRegion=[0,0,100,100];sliders.forEach((input,i)=>input.value=cropRegion[i]);drawCrop();};cropControls.append(resetCrop);
    function drawCrop(){if(!cropImage.naturalWidth)return;const src=document.createElement('canvas'),turn=cropRotation%180!==0;src.width=turn?cropImage.naturalHeight:cropImage.naturalWidth;src.height=turn?cropImage.naturalWidth:cropImage.naturalHeight;const ctx=src.getContext('2d');ctx.translate(src.width/2,src.height/2);ctx.rotate(cropRotation*Math.PI/180);ctx.drawImage(cropImage,-cropImage.naturalWidth/2,-cropImage.naturalHeight/2);const [x,y,w,h]=cropRegion;const sx=Math.min(src.width-1,src.width*x/100),sy=Math.min(src.height-1,src.height*y/100),sw=Math.max(1,Math.min(src.width-sx,src.width*w/100)),sh=Math.max(1,Math.min(src.height-sy,src.height*h/100));const scale=Math.min(1,1200/sw,1200/sh);cropCanvas.width=Math.max(1,Math.round(sw*scale));cropCanvas.height=Math.max(1,Math.round(sh*scale));cropCanvas.getContext('2d').drawImage(src,sx,sy,sw,sh,0,0,cropCanvas.width,cropCanvas.height);}
    cropCanvas.style.touchAction='none';const pointers=new Map();let gesture=null;
    function syncCrop(){sliders.forEach((input,i)=>input.value=cropRegion[i]);drawCrop();}
    function startGesture(){const pts=[...pointers.values()];gesture=pts.length?{x:pts.reduce((a,p)=>a+p.x,0)/pts.length,y:pts.reduce((a,p)=>a+p.y,0)/pts.length,d:pts.length===2?Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y):0,region:cropRegion.slice()}:null;}
    cropCanvas.onpointerdown=e=>{cropCanvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});startGesture();};
    cropCanvas.onpointermove=e=>{if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const pts=[...pointers.values()],x=pts.reduce((a,p)=>a+p.x,0)/pts.length,y=pts.reduce((a,p)=>a+p.y,0)/pts.length;const rect=cropCanvas.getBoundingClientRect(),g=gesture.region;const ratio=pts.length===2&&gesture.d>0?gesture.d/Math.max(1,Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)):1;const w=Math.max(5,Math.min(100,g[2]*ratio)),h=Math.max(5,Math.min(100,g[3]*ratio));cropRegion=[Math.max(0,Math.min(100-w,g[0]+(g[2]-w)/2-(x-gesture.x)*g[2]/Math.max(1,rect.width))),Math.max(0,Math.min(100-h,g[1]+(g[3]-h)/2-(y-gesture.y)*g[3]/Math.max(1,rect.height))),w,h];syncCrop();};
    cropCanvas.onpointerup=cropCanvas.onpointercancel=e=>{pointers.delete(e.pointerId);startGesture();};
    cropCanvas.ondblclick=()=>{const win=window.open('','_blank');if(win){const img=win.document.createElement('img');img.src=cropCanvas.toDataURL();img.style.width='100%';win.document.body.append(img);}};
    function cropPhoto(file,keep=false){if(cropURL)URL.revokeObjectURL(cropURL);cropURL='';cropBox.hidden=!file;if(!keep){cropRegion=[0,0,100,100];cropRotation=0;}sliders.forEach((input,i)=>input.value=cropRegion[i]);if(file){cropURL=URL.createObjectURL(file);cropImage.onload=drawCrop;cropImage.src=cropURL;}else{cropImage.removeAttribute('src');cropCanvas.width=1;cropCanvas.height=1;}}
    const faultInputs=new Map();for(const [id,ja,en] of faultDefs){const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.style.width='20px';l.style.display='flex';l.style.alignItems='center';l.style.gap='8px';l.append(c,document.createTextNode(tr(ja,en)));faultBox.append(l);faultInputs.set(id,c);c.onchange=()=>{if(id==='junk'){if(c.checked)condition.value='junk';else if(condition.value==='junk')condition.value='unknown';condition.dispatchEvent(new Event('change'));}if(c.checked&&id==='remote')faultInputs.get('remote_present').checked=false;if(c.checked&&id==='remote_present')faultInputs.get('remote').checked=false;};}
    const notesLabel=notes.closest('label');
    notesLabel.before(faultBox);
    if(shopView){
      // Keep the actual saved textarea directly beneath the photographed tag.
      // Do not introduce a second field that could disagree with record.notes.
      faultBox.insertBefore(notesLabel,faultTitle);
      notesLabel.style.margin='10px 0';
      notes.style.minHeight='6em';
      notes.placeholder=tr('値札の状態・故障内容を入力／修正','Enter or edit the tag condition and faults');
      const hint=document.createElement('small');
      hint.textContent=tr('読み取った状態をここで修正・削除してください。この欄の内容が登録されます。故障チェックも必要に応じて修正してください。','Edit or delete the OCR draft here. This field is saved. Review the fault checklist separately.');
      notesLabel.insertBefore(hint,notes);
      rawTitle.textContent=tr('OCR原文（参考・編集不可）','Original OCR (reference only)');
      faultBox.append(raw);
      raw.hidden=true;
    }
    condition.addEventListener('change',()=>{faultInputs.get('junk').checked=condition.value==='junk';});
    function setFaults(ids=[],original=''){for(const [id,c] of faultInputs)c.checked=ids.includes(id);rawText.textContent=original;raw.open=false;if(shopView)raw.hidden=!original;}
    function suggestFaults(original){const normalized=original.replace(/\s+/g,'');const ids=faultDefs.filter(([id,ja,en,re])=>re.test(normalized)).map(x=>x[0]);if(ids.includes('remote')&&ids.includes('remote_present')){ids.splice(ids.indexOf('remote'),1);ids.splice(ids.indexOf('remote_present'),1);}setFaults(ids,original);if(condition.value==='junk')faultInputs.get('junk').checked=true;if(ids.includes('junk'))condition.value='junk';}

    // Grow the editable field to show every OCR line, including wrapping on phones.
    function resizeNotes(){
      if(!notes.getClientRects().length)return;
      notes.style.height='auto';
      notes.style.height=Math.ceil(notes.scrollHeight+notes.offsetHeight-notes.clientHeight+2)+'px';
    }
    notes.style.overflowY='hidden';
    notes.addEventListener('input',()=>{notesEdited=true;resizeNotes();});
    window.addEventListener('resize',resizeNotes);
    if(typeof ResizeObserver!=='undefined'){
      let width=0;
      new ResizeObserver(entries=>{
        const next=entries[0].contentRect.width;
        if(next>0&&next!==width){width=next;resizeNotes();}
      }).observe(notes);
    }
    let productKey='',autoPrice='',autoYear='',autoShop='', productSources={},yearApprox=false,productDimensions=null,autoWeight='',autoDims=[],autoLink='',lookupTimer,lookupTask=null,lookupDone=false,lookupVersion=0;
    const productMessage=by('purchase-product-message'), productSource=by('purchase-product-source'),shopMessage=by('purchase-shop-message');
    const searchButton=by('purchase-product-search');
    function applyReference(ref){
      if(!ref)return;
      if(ref.price&&!listPrice.value){listPrice.value=ref.price;autoPrice=listPrice.value;productSources.listPrice=ref.url;}
      if(ref.year&&!releaseYear.value){releaseYear.value=ref.year;autoYear=releaseYear.value;productSources.releaseYear=ref.url;yearApprox=!!ref.approx;}
      if(ref.weightKg&&!weight.value){weight.value=ref.weightKg;autoWeight=weight.value;productSources.weightKg=ref.url;}
      if(ref.dimensions){const empty=dimensions.every(i=>!i.value);dimensions.forEach((i,n)=>{if(!i.value&&ref.dimensions[n]){i.value=ref.dimensions[n];autoDims[n]=i.value;}});if(empty&&dimensions.some(i=>i.value))productSources.dimensions=ref.url;}
      if(productSource){productSource.hidden=false;productSource.href=ref.url;}
      const link=form.elements.audioHeritageUrl;if(ref.url.startsWith('https://audio-heritage.jp/')&&link&&!link.value){link.value=ref.url;autoLink=link.value;}
      if(productMessage)productMessage.textContent=tr('製品情報を取得しました（出典：オーディオの足跡等）。','Product information retrieved (source linked).');
      evaluate();
    }
    function updateProductReference(force=false){
      if(!shopView&&!myGearView)return Promise.resolve();
      const brand=form.elements.brand.value.trim(),model=form.elements.model.value.trim(),key=brand&&model?productKeyFor(brand,model):'';
      if(key!==productKey){
        clearTimeout(lookupTimer);lookupVersion++;lookupTask=null;lookupDone=false;
        if(autoPrice&&listPrice.value===autoPrice)listPrice.value='';
        if(autoYear&&releaseYear.value===autoYear)releaseYear.value='';
        if(autoWeight&&weight.value===autoWeight)weight.value='';
        const link=form.elements.audioHeritageUrl;if(autoLink&&link&&link.value===autoLink)link.value='';autoLink='';
        dimensions.forEach((i,n)=>{if(autoDims[n]&&i.value===autoDims[n])i.value='';});
        autoPrice='';autoYear='';autoWeight='';autoDims=[];productSources={};yearApprox=false;productDimensions=null;productKey=key;
        if(productSource)productSource.hidden=true;
        if(productMessage)productMessage.textContent='';
        const ref=findProduct(brand,model);if(ref)applyReference(ref);
      }
      if(!key)return Promise.resolve();
      if(lookupTask)return lookupTask;
      if(lookupDone&&force!=='retry')return Promise.resolve();
      clearTimeout(lookupTimer);
      const run=()=>{
        if(key!==productKey)return Promise.resolve();
        const version=lookupVersion;
        if(productMessage)productMessage.textContent=tr('オーディオの足跡から検索中…','Searching Audio Heritage…');
        lookupTask=lookupProduct(brand,model,by('category')?.value||'').then(ref=>{
          if(version!==lookupVersion)return;
          lookupDone=true;
          if(ref)applyReference(ref);
          else if(productMessage)productMessage.textContent=tr('一致する資料が見つかりません。確認済みの値は保持しています。','No matching source found. Existing values kept.');
        }).catch(()=>{if(version===lookupVersion){lookupDone=true;if(productMessage)productMessage.textContent=tr('製品情報を取得できませんでした。再検索できます。','Lookup unavailable. You can retry.');}}).finally(()=>{if(version===lookupVersion)lookupTask=null;});
        return lookupTask;
      };
      if(force)return run();
      lookupTimer=setTimeout(run,1000);return Promise.resolve();
    }
    function fillShop(isHardOffTag){
      if(!shopView)return;
      const normalized=text.normalize('NFKC');
      const branch=normalized.match(/(?:ハード[・\s]*オフ|HARD[・.\s-]*OFF)[ \t]*([一-龯ぁ-んァ-ヶA-Za-z0-9・ー]{1,30}店)(?=\s|$|[、。])/i);
      const chain=Boolean(branch||/(?:ハード[・\s]*オフ|HARD[・.\s-]*OFF)/i.test(normalized)||isHardOffTag);
      // Do not replace an already inferred branch with just the chain name.
      if(chain&&(!shop.value||shop.value===autoShop&&(branch||/^(?:ハードオフ|hard[ -]?off)$/i.test(shop.value.trim())))){
        const nextShop=branch?'ハードオフ '+branch[1]:'ハードオフ';
        if(photoAutoPin&&shop.value!==nextShop){setLocation(undefined);photoAutoPin=false;}
        shop.value=nextShop;
        autoShop=shop.value;
        if(shopMessage)shopMessage.textContent=branch?tr('タグの支店名を確認してください。','Check the branch name against the tag.'):tr('ハードオフのタグと判定。支店名は未確認です。地図で確認して追記してください。','Hard Off tag detected; branch not confirmed. Check the map and enter the branch.');
      }
    }
    if(searchButton){searchButton.textContent=tr('製品情報を自動取得','Automatically retrieve product information');searchButton.addEventListener('click',()=>updateProductReference('retry'));}
    form.elements.model.addEventListener('change',()=>{updateProductReference();if(myGearView&&form.elements.brand.value.trim()&&form.elements.model.value.trim())productOptions.open=true;});
    listPrice.addEventListener('input',()=>{delete productSources.listPrice;autoPrice='';});
    releaseYear.addEventListener('input',()=>{delete productSources.releaseYear;yearApprox=false;autoYear='';});
    weight.addEventListener('input',()=>{delete productSources.weightKg;autoWeight='';});
    dimensions.forEach((input,i)=>input.addEventListener('input',()=>{delete productSources.dimensions;productDimensions=null;autoDims[i]='';}));
    const resultImport=productImportControls(tr,()=>[form.elements.brand.value.trim(),form.elements.model.value.trim()],result=>{
      if(result.listPrice&&!listPrice.value){listPrice.value=result.listPrice;autoPrice=listPrice.value;productSources.listPrice=result.productSources.listPrice;}
      if(result.releaseYear&&!releaseYear.value){releaseYear.value=result.releaseYear;autoYear=releaseYear.value;yearApprox=!!result.releaseYearApprox;productSources.releaseYear=result.productSources.releaseYear;}
      if(result.dimensions&&!dimensions.some(x=>x.value)){productDimensions=result.dimensions;productSources.dimensions=result.productSources.dimensions;}
      for(const key of ['audioHeritageUrl','schematicUrl']){const input=form.elements[key];if(input&&!input.value&&result[key])input.value=result[key];}
    });
    by('purchase-product-search')?.parentElement?.after(resultImport);
    shop.addEventListener('input',()=>{if(shopMessage)shopMessage.textContent='';if(photoAutoPin){setLocation(undefined);photoAutoPin=false;}clearBranchSearch();});
    const confirmedComps=by('purchase-comps-confirmed'),recommendation=by('purchase-recommendation'),rawCondition=by('purchase-condition-ocr'),conditionReview=by('purchase-condition-review');
    const hasPurchaseInfo = () => tagMode || (myGearView && (
      condition.value !== 'unknown' ||
      [price,shipping,date,shop,notes,comparables,...dimensions,...available].some(input => input.value.trim())
    ));
    const productDetails = () => {
      const year=positive(releaseYear?.value);
      const sizes=dimensions.map((i,n)=>positive(i.value)??productDimensions?.[n]??null);
      return {listPrice:positive(listPrice?.value),releaseYear:Number.isInteger(year)&&year<=9999?year:null,releaseYearApprox:yearApprox,...(positive(weight.value)?{weightKg:positive(weight.value)}:{}),productSources:{...productSources},...(sizes.some(Boolean)?{dimensions:sizes}:{})};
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
      // One canonical price field: visible before the collapsed optional purchase details.
      const quickPrice=price.closest('label');
      quickPrice.style.gridColumn='1/-1';
      form.elements.model.closest('label').after(quickPrice);
      label('purchase-price-label','購入価格（任意・円）','Purchase price (optional, JPY)');
      price.placeholder=tr('実際に支払った金額','Amount actually paid');
      const priceHelp=document.createElement('small');priceHelp.textContent=tr('値札から読み取った価格は、実際に支払った金額か確認してください。','If read from a price tag, verify that it matches the amount actually paid.');quickPrice.append(priceHelp);
      // Use the same saved fields, not duplicate copies hidden in the purchase options.
      const quickCondition=condition.closest('label');quickCondition.style.gridColumn='1/-1';
      quickPrice.after(quickCondition);quickCondition.after(notesLabel);notesLabel.style.gridColumn='1/-1';
      label('purchase-notes-label','状態・故障内容（編集・保存用）','Condition and faults (edit and save)');
      notes.placeholder=tr('読み取った状態・故障内容を修正、または音声入力','Edit the detected condition or dictate');
      notes.style.minHeight='4em';
      label('my-product-info-title','製品情報（定価・発売年）','Product information (list price / release year)');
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
    function marketShopLabel(id,ja,en,placeJa,placeEn){
      const button=by(id);if(!button)return;
      const name=document.createElement('span'),place=document.createElement('span');
      name.className='market-name';name.textContent=tr(ja,en)+' ↗';
      place.className='market-place';place.textContent=tr('（'+placeJa+'）','('+placeEn+')');
      button.replaceChildren(name,place);
    }
    if(shopView){
      label('purchase-notes-label','状態・故障内容（編集・保存用）','Condition and faults (edit and save)');
      label('market-ai-search',by('market-ai-help')?'中古市場をAIで一括検索 ↗':'状態込みで購入目安をAI検索 ↗',by('market-ai-help')?'AI search across used markets ↗':'AI search for buying limit ↗');
      if(by('market-ai-help')){
        by('market-ai-help').querySelector('small').textContent=tr('Perplexityにログイン済みの方は、複数サイトの中古相場・状態・購入目安をAIでまとめて調べられます。アカウント登録・基本検索は無料です（2026年12月現在）。取得できない情報もあります。','Signed-in Perplexity users can ask AI to compare used prices, condition and buying limits across sites. Account registration and basic search are free (as of December 2026). Some information may be unavailable.');
        by('market-individual-help').querySelector('small').textContent=tr('型番をコピーして専門店の公式サイトを開き、移動先の検索欄に貼り付けてください。','Copy the model number, open a specialist shop, and paste it into the search box on the official website.');
      }
      if(by('market-mercari-search')){
        marketShopLabel('market-hifido-search','ハイファイ堂','HiFi-Do','名古屋・大須ほか','Osu, Nagoya +');
        marketShopLabel('market-afro-search','アフロオーディオ','Afro Audio','横浜・通販拠点','Yokohama, online base');
        marketShopLabel('market-uaudio-search','U-AUDIO','U-AUDIO','東京・神保町','Jimbocho, Tokyo');
        marketShopLabel('market-avac-search','アバック','AVAC','神奈川・横浜ほか','Yokohama +');
        marketShopLabel('market-audiounion-search','オーディオユニオン','Audio Union','東京・御茶ノ水ほか','Ochanomizu, Tokyo +');
        marketShopLabel('market-ippinkan-search','逸品館','Ippinkan','大阪・日本橋','Nipponbashi, Osaka');
        marketShopLabel('market-tereon-search','テレオン','Tereon','東京・秋葉原','Akihabara, Tokyo');
        marketShopLabel('market-otai-search','オタイオーディオ','OTAI AUDIO','愛知・北名古屋','Kitanagoya, Aichi');
        marketShopLabel('market-kloss-search','クロスオーディオ','Kloss Audio','静岡・磐田','Iwata, Shizuoka');
        label('market-mercari-search','メルカリで検索 ↗','Search Mercari ↗');
        label('market-yahoo-search','ヤフオクで検索 ↗','Search Yahoo! Auctions ↗');
        label('market-yahoo-closed-search',by('market-ai-help')?'ヤフオク落札相場 ↗':'ヤフオクの落札相場 ↗',by('market-ai-help')?'Yahoo! sold prices ↗':'Yahoo! Auctions sold prices ↗');
      }
      label('market-hint-text','AI検索はPerplexityで開きます。型番・状態・故障内容・値札価格を渡します。購入目安の計算は、同程度の状態の成約価格（送料込み）を2件以上入力して確認してください。','AI search opens in Perplexity with the model, condition, faults and tag price. Enter at least two equivalent completed-sale totals to calculate a buying limit.');
      if(by('market-mercari-search')) label('market-hint-text','検索結果は各サイトの検索機能に依存します。メーカー名・型番を正しく指定しても類似機種が表示される場合があります。商品ページで型番を確認してください。括弧内は代表的な店舗の所在地・通販拠点です。アフロオーディオは横浜の通販拠点で、来社は予約制です。専門店は公式サイトを開きます。検索欄や中古品一覧で型番をご確認ください。メルカリは販売中を指定します（解除されていたら「販売中のみ表示」を選択）。ヤフオクは開催中と落札相場を別々に確認できます。出品価格と成約価格は別物です。購入目安の手動計算には同程度の状態の成約価格（送料込み）を2件以上入力してください。','Search results depend on each website’s search engine. Similar models may appear even with the correct brand and model; verify the exact model on the listing. Locations refer to representative stores or online-sales bases. Afro Audio is an online sales base in Yokohama; visits require an appointment. Specialist shop links open the official websites. Check the model in their search box or used listings. Mercari requests on-sale listings (select the on-sale filter if cleared). Yahoo! Auctions has separate active and completed listings. Asking prices differ from completed prices. For manual calculation, enter at least two comparable completed-sale totals including shipping.');
      label('purchase-comps-confirmed-label','同じ型番・同程度の故障や状態の成約価格（送料込み）を入力した','These are completed sales of the same model and comparable condition, including shipping');
      label('purchase-comps-label','成約価格（送料込み・円、1行1件）','Completed sale totals (JPY, one per line)');
    }
    let marketListings=[], observations=[], marketReadToken=0, marketUI;
    function resetMarket(){
      marketReadToken++;
      marketListings=[]; observations=[];
      if(marketUI){marketUI.url.value='';marketUI.paste.value='';marketUI.amount.value='';marketUI.shipping.value='';marketUI.store.value='';marketUI.model.value='';marketUI.kind.value='unknown';marketUI.status.textContent='';marketUI.file.value='';marketUI.read.disabled=false;renderMarket();}
    }
    function renderMarket(){
      if(!marketUI)return;
      const {list,history}=marketUI;
      list.replaceChildren();
      for(const entry of marketListings){
        const row=document.createElement('div');row.style.cssText='border-top:1px solid #916d49;padding:8px 0;display:grid;gap:5px';
        const title=document.createElement('strong');
        title.textContent=entry.date+' · '+formatNumber(entry.price)+tr(' 円（税込・掲載価格）',' JPY incl. tax (listing)')+(entry.shipping==null?tr('／送料未確認',' / shipping unknown'):tr('／送料 ',' / shipping ')+formatNumber(entry.shipping)+tr(' 円',' JPY'));
        const detail=document.createElement('small');detail.textContent=[entry.model,entry.shop,conditions.find(x=>x[0]===entry.condition)?.[tr(1,2)]].filter(Boolean).join(' · ');
        row.append(title,detail);
        if(positive(price.value)){const difference=entry.price-Number(price.value);const compare=document.createElement('small');compare.textContent=tr('店頭の値札との差（送料別）：','Difference from store tag (before shipping): ')+(difference===0?tr('同額','same price'):formatNumber(Math.abs(difference))+tr(difference>0?' 円高い':' 円安い',difference>0?' JPY higher':' JPY lower'));row.append(compare);}

        if(offMallURL(entry.url)){const link=document.createElement('a');link.href=offMallURL(entry.url);link.target='_blank';link.rel='noopener noreferrer';link.textContent=tr('掲載商品を開く ↗','Open listing ↗');row.append(link);}
        const remove=document.createElement('button');remove.type='button';remove.textContent=tr('この比較記録を削除','Remove this comparison');remove.onclick=()=>{marketListings=marketListings.filter(x=>x!==entry);renderMarket();};row.append(remove);list.append(row);
      }
      if(!marketListings.length)list.textContent=tr('掲載価格の記録はまだありません。','No saved listing prices yet.');
      history.replaceChildren();
      for(const h of observations){
        const line=document.createElement('div');
        line.textContent=[h.date,h.shop,h.condition?conditions.find(x=>x[0]===h.condition)?.[tr(1,2)]:null,h.basePrice!=null?formatNumber(h.basePrice)+tr(' 円（値札）',' JPY (tag)'):''].filter(Boolean).join(' · ');
        history.append(line);
      }
    }
    if(shopView&&!by('market-offmall-direct')){
      const section=document.createElement('div');
      section.style.cssText='display:grid;gap:8px;border-top:1px solid #916d49;margin-top:12px;padding-top:12px';
      const heading=document.createElement('strong');heading.textContent=tr('オフモール掲載価格の記録','Off Mall listing price records');
      const help=document.createElement('small');help.textContent=tr('商品ページのURLを貼り付けて取得。取得できない場合は、商品ページのスクリーンショットかコピーした文字から価格を読み取れます。成約価格とは別に保存します。','Paste a product URL to retrieve it. If blocked, read a screenshot or copied page text. Listing prices are saved separately from completed sales.');
      const field=(title, control)=>{const l=document.createElement('label');l.textContent=title;l.append(control);section.append(l);return control;};
      const input=(type='text')=>{const el=document.createElement('input');el.type=type;return el;};
      const button=(ja,en)=>{const el=document.createElement('button');el.type='button';el.textContent=tr(ja,en);return el;};
      section.append(heading,help);
      const url=field(tr('商品ページURL（任意）','Product URL (optional)'),input('url'));url.placeholder='https://netmall.hardoff.co.jp/product/…';
      const read=button('URLから価格を取得','Retrieve price from URL');section.append(read);
      const file=input('file');file.accept='image/*';file.hidden=true;section.append(file);
      const scan=button('商品画面のスクリーンショットを読む','Read product screenshot');section.append(scan);scan.onclick=()=>file.click();
      const paste=field(tr('商品ページの文字を貼り付け（任意）','Paste product page text (optional)'),document.createElement('textarea'));paste.rows=2;
      const parse=button('貼り付けた内容から価格を読む','Read price from pasted text');section.append(parse);
      const amount=field(tr('掲載価格（税込・円）','Listing price (tax included, JPY)'),input('number'));amount.min='1';amount.inputMode='numeric';
      const shipping=field(tr('通販の送料（判明時のみ・円）','Online shipping (if known, JPY)'),input('number'));shipping.min='0';shipping.inputMode='numeric';
      const model=field(tr('通販商品の型番（確認）','Listed model (verify)'),input());
      const store=field(tr('通販の店舗名（任意）','Online store branch (optional)'),input());
      const kind=field(tr('通販商品の状態（確認）','Listed condition (verify)'),document.createElement('select'));
      kind.append(...conditions.map(([key,ja,en])=>new Option(tr(ja,en),key)));
      const add=button('この掲載価格を記録する','Record this listing price');section.append(add);
      const status=document.createElement('p');status.setAttribute('role','status');status.style.margin='0';section.append(status);
      const list=document.createElement('div');section.append(list);
      const historyTitle=document.createElement('strong');historyTitle.textContent=tr('店頭価格の保存履歴','Saved tag price history');const history=document.createElement('div');section.append(historyTitle,history);
      by('market-hint').after(section);
      marketUI={url,read,file,paste,amount,shipping,model,store,kind,status,list,history};
      function clearListingFields(){amount.value='';shipping.value='';model.value='';store.value='';kind.value='unknown';}
      url.addEventListener('input',()=>{++marketReadToken;clearListingFields();paste.value='';read.disabled=false;status.textContent='';});
      function fillListing(value){
        const result=offMallTextDetails(value);
        if(result.price)amount.value=result.price;
        if(result.model)model.value=result.model;
        if(result.shop)store.value=result.shop;
        if(result.condition)kind.value=result.condition;
        if(!url.value){const match=String(value).match(/https:\/\/netmall\.hardoff\.co\.jp\/product\/\d+\/?/);if(match)url.value=match[0];}
        status.textContent=result.price?tr('価格を読み取りました。商品・状態を照合して記録してください。','Price read. Verify the listing and condition, then record it.'):tr('税込価格を一つに特定できませんでした。商品画面を確認してください。','Could not identify a single tax-inclusive price. Verify the product page.');
      }
      parse.onclick=()=>{++marketReadToken;read.disabled=false;clearListingFields();fillListing(paste.value);};
      read.onclick=async()=>{
        const source=offMallURL(url.value);
        if(!source){status.textContent=tr('オフモールの商品詳細ページのURLを貼り付けてください。','Paste an Off Mall product-detail URL.');return;}
        const token=++marketReadToken;read.disabled=true;clearListingFields();status.textContent=tr('取得中…','Retrieving…');
        const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),10000);
        try{
          const response=await fetch(source,{mode:'cors',credentials:'omit',signal:controller.signal});
          if(!response.ok)throw new Error('fetch');
          const doc=new DOMParser().parseFromString(await response.text(),'text/html');doc.querySelectorAll('script,style,template').forEach(el=>el.remove());doc.querySelectorAll('div,p,li,br,dt,dd,h1,h2,h3,section').forEach(el=>el.after(doc.createTextNode('\n')));
          if(token===marketReadToken)fillListing(doc.body.innerText||doc.body.textContent);
        }catch{if(token===marketReadToken)status.textContent=tr('外部サイトから直接取得できません。商品画面のスクリーンショットまたはコピーした文字を読み込んでください。','Direct access is unavailable. Read a screenshot or copied product text instead.');}
        finally{clearTimeout(timer);if(token===marketReadToken)read.disabled=false;}
      };
      file.onchange=async()=>{
        const image=file.files[0];if(!image)return;file.value='';const token=++marketReadToken;read.disabled=true;scan.disabled=true;clearListingFields();status.textContent=tr('商品画面を認識中…','Reading screenshot…');
        let worker;
        try{
          if(!window.Tesseract)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script);});
          worker=await window.Tesseract.createWorker(['jpn','eng']);await worker.setParameters({tessedit_pageseg_mode:'11'});
          const {data}=await worker.recognize(image);
          if(token===marketReadToken){paste.value=data.text;fillListing(data.text);}
        }catch{if(token===marketReadToken)status.textContent=tr('画像を読み取れませんでした。文字の貼り付けも利用できます。','Could not read image. Try pasting text.');}
        finally{try{await worker?.terminate();}catch{}scan.disabled=false;if(token===marketReadToken)read.disabled=false;}
      };
      add.onclick=()=>{
        if(read.disabled||scan.disabled){status.textContent=tr('読み取り完了までお待ちください。','Wait until reading finishes.');return;}
        const n=positive(amount.value),shippingValue=shipping.value.trim(),ship=shippingValue===''?null:Number(shippingValue);
        if(!Number.isSafeInteger(n)||n<=0||ship!==null&&(!Number.isSafeInteger(ship)||ship<0)){status.textContent=tr('価格・送料を確認してください。','Check price and shipping.');return;}
        if(url.value.trim()&&!offMallURL(url.value)){status.textContent=tr('商品URLを確認してください。','Check product URL.');return;}
        if(!model.value.trim()){status.textContent=tr('通販商品の型番を確認してください。','Verify the listed model.');model.focus();return;}
        const entry={date:isoToday(),price:n,shipping:ship,url:offMallURL(url.value),shop:store.value.trim(),model:model.value.trim(),condition:kind.value,source:'offmall'};
        if(!marketListings.some(old=>JSON.stringify(old)===JSON.stringify(entry)))marketListings.push(entry);
        url.value='';paste.value='';amount.value='';shipping.value='';store.value='';model.value='';kind.value='unknown';
        status.textContent=tr('比較記録に追加しました。下の「あとで見返すために保存」で機材と一緒に保存します。','Added to comparisons. Save for later to keep it with the equipment.');
        renderMarket();
      };
      renderMarket();
    }

    const inputs = [price,shipping,...dimensions,...available,comparables].filter(Boolean);
    function evaluate() {
      renderMarket();
      if(shopView&&by('market-avac-search')){
        if(!by('purchase-sold-search').querySelector('.market-place'))marketShopLabel('purchase-sold-search',by('market-offmall-direct')?'オフモール（ハードオフ公式）':'ハードオフ公式',by('market-offmall-direct')?'Off Mall (Hard Off)':'Hard Off store','全国','Nationwide');
      }else label('purchase-sold-search',shopView?'ハードオフ公式 ↗':'ハードオフ公式通販 ↗',shopView?'Hard Off store ↗':'Hard Off official store ↗');
      if(shopView)by('purchase-sold-search').title=tr('ハードオフ公式通販（オフモール）','Hard Off official online store');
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
      if(shopView&&recommendation){
        const ceiling=suggestedCeiling(prices,condition.value,confirmedComps?.checked);
        if(ceiling===null){
          recommendation.textContent=tr('おすすめ上限：相場資料待ち（同程度の成約価格が2件以上必要）','Suggested limit: waiting for at least two comparable completed sales.');
        }else{
          const comparison=actual===null?'':actual<=ceiling?tr('・値札は目安以下',' · tag is within the limit'):tr('・値札は目安超過（'+formatNumber(actual-ceiling)+'円）',' · tag exceeds the limit by ¥'+formatNumber(actual-ceiling));
          recommendation.textContent=tr('おすすめ購入上限（送料込み・成約価格の下位25%目安）：'+formatNumber(ceiling)+'円','Suggested buying limit incl. shipping (25th percentile): ¥'+formatNumber(ceiling))+comparison;
        }
        recommendation.toggleAttribute('data-compared',ceiling!==null);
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
      if (!tagMode && !(myGearView && priceHint !== null)) return;
      if (!price.value) price.value = priceHint ?? tagPrice(text) ?? '';
      tagDimensions(text).forEach((number,index) => {
        if (number && !dimensions[index].value) dimensions[index].value = number;
      });
      const detected=tagCondition(text,conditionText,conditionPrimary);
      if(condition.value==='unknown'&&detected.kind!=='unknown'){condition.value=detected.kind;autoCondition=detected.kind;}
      if((shopView||myGearView)&&text){
        if(!notesEdited && (!notes.value || notes.value===autoNotes)){
          const draft=conditionDraft(text,conditionText,conditionPrimary);
          if(shopView){notes.value=draft;autoNotes=draft;}
          else if(draft){notes.value=[...new Set([notes.value,draft].flatMap(x=>x.split('\n')).map(x=>x.trim()).filter(Boolean))].join('\n').slice(0,1200);autoNotes=notes.value;}
        }
        // A single collapsed full-OCR reference is already shown by setFaults.
        if(conditionReview)conditionReview.hidden=true;
      }
      resizeNotes();
      requestAnimationFrame(resizeNotes);
      evaluate();
    }
    function setLocation(pin) {
      locationPin=pin;
      const status=by('shop-location-status');
      if(status)status.textContent=pin?tr('地図に記録する位置を取得しました。','Location ready to save on the map.'):'';
    }
    const findBranch=by('shop-find-branch'),findPhotoBranch=by('shop-find-photo-branch'),branchResults=by('shop-branch-results'),branchStatus=by('shop-branch-status'),photoGPSStatus=by('shop-photo-gps-status');
    let branchRequest=0, photoRequest=0, photoCoords=null, photoOCRReady=false, photoHardOff=false, photoLookupStarted=false, photoAutoPin=false;
    function clearBranchSearch(){
      branchRequest++;
      if(branchResults){branchResults.replaceChildren();branchResults.hidden=true;}
      if(branchStatus)branchStatus.textContent='';
      if(findBranch)findBranch.disabled=false;
      if(findPhotoBranch)findPhotoBranch.disabled=!photoCoords;
    }
    function resetPhotoGPS(){
      photoRequest++;photoCoords=null;photoOCRReady=false;photoHardOff=false;photoLookupStarted=false;
      if(photoAutoPin){setLocation(undefined);photoAutoPin=false;}
      if(photoGPSStatus)photoGPSStatus.textContent='';
      clearBranchSearch();
      if(findPhotoBranch)findPhotoBranch.hidden=true;
    }
    function beginPhotoGPS(file){
      if(!shopView||!photoGPSStatus)return;
      resetPhotoGPS();
      const request=photoRequest;
      photoGPSStatus.textContent=tr('写真の位置情報を確認中…','Checking photo location…');
      readPhotoGPS(file).then(coords=>{
        if(request!==photoRequest)return;
        photoCoords=coords;
        if(!coords){
          photoGPSStatus.textContent=tr('写真に位置情報がありません。現在地または手入力で店舗を指定できます。','No photo GPS. Use current location or enter the branch manually.');
          return;
        }
        photoGPSStatus.textContent=tr('写真の撮影位置を取得しました。','Photo GPS found.');
        if(findPhotoBranch){findPhotoBranch.hidden=false;findPhotoBranch.disabled=false;}
        maybeLookupPhoto();
      }).catch(()=>{
        if(request===photoRequest)photoGPSStatus.textContent=tr('写真の位置情報を読み取れませんでした。現在地または手入力を利用してください。','Could not read photo GPS. Use current location or manual entry.');
      });
    }
    function maybeLookupPhoto(){
      if(photoCoords&&photoOCRReady&&photoHardOff&&!photoLookupStarted&&findPhotoBranch&&!findBranch?.disabled){
        photoLookupStarted=true;
        lookupPhotoBranch();
      }
    }
    function lookupPhotoBranch(){
      if(!photoCoords||!findPhotoBranch)return;
      clearBranchSearch();
      findPhotoBranch.disabled=true;
      if(findBranch)findBranch.disabled=true;
      matchBranches(photoCoords,branchRequest,'photo');
    }
    async function matchBranches(coords,request,source){
      if(request!==branchRequest)return;
      const fromPhoto=source==='photo';
      branchStatus.textContent=fromPhoto?tr('撮影場所周辺の店舗データを照合中…','Matching stores near photo location…'):tr('現在地周辺の店舗データを照合中…','Matching nearby stores…');
      try{
        const stores=nearbyHardOff(await loadHardOffStores(),coords.latitude,coords.longitude,fromPhoto?Infinity:50000);
        if(request!==branchRequest)return;
        if(!stores.length){
          branchStatus.textContent=fromPhoto?tr('店舗データ内に支店が見つかりません。地図で確認してください。','No branches found in the store data. Check the map.'):tr('50 km以内に支店名の登録がありません。地図で確認してください。','No named branches in the map data within 50 km. Check the map.');return;
        }
        const nearest=stores[0],closeUnique=nearest.meters<=150&&(!stores[1]||stores[1].meters-nearest.meters>=300);
        const formatDistance=store=>store.meters<1000?Math.round(store.meters)+' m':(store.meters/1000).toFixed(1)+' km';
        // Both explicitly requested current-location searches and photo-GPS searches
        // can prefill a clear nearby branch. Never overwrite an entered/confirmed branch.
        const genericChain=/^(?:ハードオフ|hard[ -]?off)$/i.test(shop.value.trim());
        const reliablePosition=fromPhoto?true:Number.isFinite(coords.accuracy)&&coords.accuracy<=100&&closeUnique;
        if(reliablePosition&&(!shop.value.trim()||genericChain||shop.value===autoShop&&photoAutoPin)){
          shop.value=nearest.name;autoShop=shop.value;
          if(shopMessage)shopMessage.textContent=fromPhoto
            ?tr('撮影位置に最も近い店舗を自動入力しました（'+formatDistance(nearest)+'・直線距離）。実際の支店かご確認ください。','Closest branch from photo GPS entered ('+formatDistance(nearest)+'). Please verify.')
            :tr('現在地から支店名を推定しました。店名を確認してください。','Closest branch inferred from current location. Please verify.');
          locationRequest++;setLocation({lat:nearest.lat,lng:nearest.lng});photoAutoPin=true;
        }
        branchStatus.textContent=(fromPhoto?tr('撮影場所から近い順（直線距離）。違う場合は下の店舗を選び直せます。','Closest branches by straight-line distance from photo; tap to correct.'):tr('現在地から近い順です。実際にいる店舗を選んでください（直線距離）。','Choose the actual store, sorted by distance from your location.'))+
          (coords.accuracy>200?tr(' ※位置情報の誤差が大きいため要確認。',' Location accuracy is low; verify carefully.'):'')+(fromPhoto&&nearest.meters>1000?tr(' ※最寄り店舗まで1 km以上あります。撮影店舗か要確認。',' The nearest branch is more than 1 km away; verify the photographed store.'):'');
        for(const store of stores){
          const button=document.createElement('button');
          button.type='button';
          button.style.cssText='display:block;width:100%;text-align:left;margin:6px 0';
          const distance=formatDistance(store);
          button.textContent=store.name+'（'+distance+'）';
          button.onclick=()=>{
            if(request!==branchRequest)return;
            shop.value=store.name;autoShop='';photoAutoPin=false;
            clearBranchSearch();
            if(shopMessage)shopMessage.textContent=tr('選択した支店名を入力しました。','Selected branch entered.');
            locationRequest++;setLocation({lat:store.lat,lng:store.lng});
            const status=by('shop-location-status');
            if(status)status.textContent=tr('選択した店舗の位置を地図記録に使用します。','The selected store location will be used for the map record.');
          };
          branchResults.append(button);
        }
        branchResults.hidden=false;
      }catch(error){
        if(request===branchRequest)branchStatus.textContent=tr('店舗データを取得できませんでした。地図で探すか店名を手入力してください。','Could not retrieve store data. Use the map or enter the name manually.');
      }finally{
        if(request===branchRequest){
          if(findBranch)findBranch.disabled=false;
          if(findPhotoBranch)findPhotoBranch.disabled=!photoCoords;
        }
      }
    }
    if(findPhotoBranch){
      label('shop-find-photo-branch','写真の撮影場所から支店名を探す','Find branch using photo GPS');
      findPhotoBranch.onclick=lookupPhotoBranch;
    }
    if(findBranch&&branchResults&&branchStatus){
      label('shop-find-branch','現在地から支店名を探す','Find nearby Hard Off branches');
      findBranch.onclick=()=>{
        clearBranchSearch();
        const request=branchRequest;
        if(!navigator.geolocation){branchStatus.textContent=tr('位置情報を利用できません。店名を手入力してください。','Location unavailable. Enter the branch manually.');return;}
        findBranch.disabled=true;
        if(findPhotoBranch)findPhotoBranch.disabled=true;
        branchStatus.textContent=tr('現在地を取得中…','Getting your location…');
        navigator.geolocation.getCurrentPosition(({coords})=>matchBranches(coords,request,'current'),()=>{
          if(request!==branchRequest)return;
          findBranch.disabled=false;
          if(findPhotoBranch)findPhotoBranch.disabled=!photoCoords;
          branchStatus.textContent=tr('位置情報を取得できません。位置情報の許可を確認するか、地図で探してください。','Could not get location. Check permission or use the map.');
        },{enableHighAccuracy:true,timeout:15000,maximumAge:30000});
      };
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
    condition.addEventListener('change',()=>{if(confirmedComps)confirmedComps.checked=false;evaluate();});
    if(confirmedComps){
      confirmedComps.addEventListener('change',evaluate);
      const invalidate=()=>{confirmedComps.checked=false;evaluate();};
      comparables.addEventListener('input',invalidate);
      notes.addEventListener('input',invalidate);
      form.elements.model.addEventListener('input',invalidate);
      by('brand-choice')?.addEventListener('change',invalidate);
    }
    function search(suffix) {
      if (!form.elements.model.value.trim()) { form.elements.model.focus(); return; }
      const query = [form.elements.brand.value,form.elements.model.value,suffix].filter(Boolean).join(' ');
      window.open('https://www.google.com/search?q='+encodeURIComponent(query),'_blank','noopener,noreferrer');
    }
    function copyMarketModel(){
      const model=form.elements.model, value=model.value.trim(), status=by('market-copy-status');
      if(!status)return;
      const report=(message)=>{status.textContent=message;status.hidden=false;};
      if(!value){report(tr('型番を入力してからコピーしてください。','Enter a model number before copying.'));model.focus();return;}
      const success=()=>report(tr('型番「'+value+'」をコピーしました。移動先の検索欄に貼り付けてください。','Model "'+value+'" copied. Paste it into the destination search box.'));
      const failure=()=>report(tr('自動コピーできませんでした。「型番をコピー」を押すか、型番欄から手動でコピーしてください。','Copy failed. Use Copy model or copy the model field manually.'));
      let copied=false;
      const field=document.createElement('textarea'), active=document.activeElement;
      field.value=value;field.readOnly=true;
      field.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;font-size:16px;';
      document.body.appendChild(field);
      try{field.focus({preventScroll:true});field.select();field.setSelectionRange(0,value.length);copied=document.execCommand('copy');}
      catch{}finally{field.remove();if(active&&typeof active.focus==='function')active.focus({preventScroll:true});}
      if(copied){success();return;}
      if(navigator.clipboard?.writeText){
        try{navigator.clipboard.writeText(value).then(success,failure);}catch{failure();}
      }else failure();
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
      const shopCondition=({junk:tr('ジャンク','Junk'),used:tr('中古','Used'),new:tr('新品','New')})[condition.value]||tr('未確認','Unknown');
      const prompt = shopView ? tr(
        '日本で「'+device+'」の中古品・完動品・ジャンク品・新品の現在の相場をウェブ検索してください。機器の状態ごとに分け、販売中と成約済み、価格・送料・状態・出典URLを区別してください。定価（発売当時の価格）と発売年も確認できれば示してください。',
        'Find current Japanese market prices for "'+device+'", including working used items, junk or faulty items, and new items. Separate conditions, active listings and completed sales; show prices, shipping, condition and source URLs. Include original list price and release year if verified.'
      ) : myGearView ? tr(
        '日本で「'+device+'」の現在の中古相場を調べてください。同じ型番の販売中と成約済みを分け、価格（円）・状態・出典URLを表形式で示してください。確認できない情報は推測しないでください。',
        'Find current used prices in Japan for "'+device+'". Match the exact model and separate current listings from completed sales. Present prices in JPY, condition, and source URLs in a table. Omit unverified information.'
      ) : tr(
        '日本で「'+device+'」の'+kind+'価格をウェブ検索してください。ハードオフ（オフモール）などで同じ型番・状態を確認し、販売中と成約済みを分けて価格を円で示してください。定価（発売当時の価格・円）と発売年も調べてください。結果は表形式で示してください（列：価格／状態・備考／出典）。定価と発売年も表に含め、各行に出典URLを添え、確認できない情報は推測しないでください。',
        'Search the web for Japanese prices for "'+device+'" ('+kind+'). Check Hard Off and other listings for the exact model and condition. Show prices in JPY, separate asking prices from completed sales, find the original list price and release year, and present the results in a table with columns Price / Condition and notes / Source. Include the original list price and release year in the table, cite the URL for every row, and omit unverified information.'
      );
      const marketSites=tr('ハードオフ公式通販（オフモール）、ハイファイ堂（HiFi-Do）、アフロオーディオ（Afro Audio）、U-AUDIO、アバック、逸品館、オーディオユニオン、オタイオーディオ、クロスオーディオ、テレオン、メルカリ（販売中）、Yahoo!オークション（開催中・落札済み）を個別に確認し、サイトごとに価格・送料（不明なら不明）・状態・商品URLを一覧にしてください。完全一致する型番だけを対象にし、類似機種は除外してください。取得できないサイトは未確認と明記し、価格を推測しないでください。','Check Hard Off (Off Mall), HiFi-Do, Afro Audio, U-AUDIO, AVAC, Ippinkan, Audio Union, OTAI AUDIO, Kloss Audio, Tereon, Mercari (on sale), and Yahoo! Auctions (active and completed) separately. List prices, shipping (unknown if unavailable), condition and item URLs by site. Include only exact model matches and exclude similar models. Mark unavailable sources as unverified; do not guess prices.');
      const buyingPrompt=shopView?prompt+'\n'+marketSites+'\n'+tr(
        '見ている商品の状態区分：'+shopCondition+'。タグのOCR・確認済みではない備考：'+(notes.value.trim()||'不明')+'。値札・送料込み合計：'+(priceParts().total??'不明')+'円。店頭商品と同じ状態の成約例を優先し、送料込みのおすすめ購入上限（円）と理由を示してください。中古完動品・新品・ジャンク品の価格を混同せず、故障がある場合に限り修理費や未確認のリスクも示してください。状態が未確認の場合や根拠となる成約例が不足する場合は上限を断定せず、不足と明記してください。',
        'Condition: '+shopCondition+'. Unverified OCR / notes: '+(notes.value.trim()||'unknown')+'. Total including shipping: '+(priceParts().total??'unknown')+' JPY. Prioritize completed sales matching the condition of the store item and suggest a conservative buying limit including shipping. Separate working used, new and junk items; discuss repair costs and risks only when faults apply. If condition is unknown or comparable evidence is insufficient, do not assert a buying limit.'):prompt;
      window.open('https://www.perplexity.ai/search?q='+encodeURIComponent(buyingPrompt),'_blank','noopener,noreferrer');
    }
    function searchMarketplace(source) {
      const model = form.elements.model;
      const status = by('market-search-status');
      if (!model.value.trim()) {
        status.textContent = tr('型番を入力してから検索してください。','Enter a model number before searching.');
        status.hidden = false;
        model.focus();
        return;
      }
      status.hidden = true;
      status.textContent = '';
      const device = [form.elements.brand.value.trim(),model.value.trim()].filter(Boolean).join(' ');
      const query = encodeURIComponent(device);
      const urls = {
        hifido: 'https://www.hifido.co.jp/',
        afro: 'https://www.afroaudio.jp/',
        uaudio: 'https://www.u-audio.com/',
        avac: 'https://www.avac.co.jp/used/',
        audiounion: 'https://www.audiounion.jp/',
        ippinkan: 'https://e.ippinkan.com/',
        tereon: 'https://www.tereon-tsuhan.com/',
        otai: 'https://www.otaiweb.com/audio/shop-category-used.html',
        kloss: 'https://www.kloss.co.jp/',
        mercari: 'https://jp.mercari.com/search?keyword='+query+'&status=on_sale',
        yahoo: 'https://auctions.yahoo.co.jp/search/search/'+query+'/0',
        yahooClosed: 'https://auctions.yahoo.co.jp/closedsearch/closedsearch/'+query+'/0'
      };
      if(by('market-copy-model')&&!['mercari','yahoo','yahooClosed'].includes(source))copyMarketModel();
      window.open(urls[source],'_blank','noopener,noreferrer');
    }
    if(shopView && by('market-mercari-search')){
      const copyButton=by('market-copy-model');
      if(copyButton){copyButton.textContent=tr('STEP 1　型番をコピー','STEP 1 · Copy model number');copyButton.onclick=copyMarketModel;}
      label('market-step2','STEP 2　検索先を選ぶ','STEP 2 · Choose a search site');
      label('market-specialist-title','オーディオ専門店で探す','Search audio specialist shops');
      label('market-offmall-auto','メーカー・型番を指定して自動検索（コピー不要）','Automatic brand and model search (no copying needed)');
      label('market-auction-auto','メーカー・型番を指定して自動検索（コピー不要）','Automatic brand and model search (no copying needed)');
      label('market-group-auctions','フリマ・オークション','Marketplaces and auctions');
      label('market-group-used','中古中心の専門店','Used-focused audio shops');
      label('market-group-mixed','新品・中古を扱う専門店（五十音順）','New and used audio shops (Japanese alphabetical order)');
      for(const source of ["hifido","afro","uaudio","avac","audiounion","ippinkan","tereon","otai","kloss"]){
        const button=by('market-'+source+'-search');
        if(button)button.onclick=()=>searchMarketplace(source);
      }
      by('market-mercari-search').onclick = () => searchMarketplace('mercari');
      by('market-yahoo-search').onclick = () => searchMarketplace('yahoo');
      by('market-yahoo-closed-search').onclick = () => searchMarketplace('yahooClosed');
      form.elements.model.addEventListener('input',()=>{
        const copyStatus=by('market-copy-status');if(copyStatus){copyStatus.hidden=true;copyStatus.textContent='';}
        if(form.elements.model.value.trim()){
          by('market-search-status').hidden=true;
          by('market-search-status').textContent='';
        }
      });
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
      setPhoto(file, restored=false) {
        if(restored){photoFile=file;cropPhoto(file,true);return;}cropPhoto(file);
        resetPhotoGPS();
        setFaults();photoFile = file;text='';conditionText='';conditionPrimary='';
        if(autoShop&&shop.value===autoShop)shop.value='';
        autoShop='';if(shopMessage)shopMessage.textContent='';
        if(!notesEdited&&notes.value===autoNotes)notes.value='';
        notesEdited=Boolean(notes.value);
        if(autoCondition&&condition.value===autoCondition)condition.value='unknown';
        autoNotes='';autoCondition='';
        if(conditionReview)conditionReview.hidden=true;
        if(confirmedComps)confirmedComps.checked=false;
        beginPhotoGPS(file);
      },
      setText(value, priceHint = null, detail='',hardOffTag=false,primary='') { text = value;conditionText=detail;conditionPrimary=primary;fill(priceHint);if(shopView)suggestFaults([detail,primary,value].filter(Boolean).join('\n'));fillShop(hardOffTag);photoOCRReady=true;photoHardOff=hardOffTag||hardOffName.test(shop.value);maybeLookupPhoto(); },
      updateProductReference,
      beginOnlinePurchase(source) {
        // The original store observation stays on the WANT record. Do not
        // carry its price, shop, date, coordinates or condition into this purchase.
        resetPhotoGPS();locationRequest++;setLocation(undefined);autoShop='';autoNotes='';notesEdited=false;autoCondition='';
        price.value='';shipping.value='';date.value='';condition.value='unknown';notes.value='';shop.value=source;
        setFaults();if(confirmedComps)confirmedComps.checked=false;evaluate();
      },
      setOnlineSource(source) {shop.value=source;setLocation(undefined);evaluate();},
      applyOnlinePurchase(data,source) {
        shop.value=source;setLocation(undefined);
        price.value=data.price??'';
        shipping.value=data.shipping??'';
        date.value=data.date||'';
        condition.value=data.kind||'unknown';
        if(Array.isArray(data.dimensions))dimensions.forEach((input,i)=>{if(data.dimensions[i]!=null)input.value=data.dimensions[i];});
        if(data.notes)notes.value=data.notes;
        evaluate();resizeNotes();
      },
      reset(keepMode) { cropPhoto(null);setFaults();resetMarket(); resetPhotoGPS();clearTimeout(lookupTimer);lookupVersion++;lookupTask=null;lookupDone=false;productKey='';autoPrice='';autoYear='';autoWeight='';autoDims=[];autoLink='';weight.value='';autoShop='';productSources={};yearApprox=false;productDimensions=null;resultImport.open=false;resultImport.querySelector('textarea').value='';if(productMessage)productMessage.textContent='';if(productSource)productSource.hidden=true;if(shopMessage)shopMessage.textContent='';photoFile = null;text='';conditionText='';conditionPrimary='';autoNotes='';notesEdited=false;autoCondition='';if(conditionReview)conditionReview.hidden=true;if(confirmedComps)confirmedComps.checked=false;locationRequest++;setLocation(undefined);selectMode(keepMode);evaluate(); },
      restore(record) {
        cropPhoto(null);if(Array.isArray(record.faultCrop?.region)&&record.faultCrop.region.length===4){cropRegion=record.faultCrop.region.slice();cropRotation=record.faultCrop.rotation||0;}setFaults(record.faultIds||[],record.faultOCR||'');resetMarket(); marketListings=Array.isArray(record.marketListings)?record.marketListings.slice():[]; observations=Array.isArray(record.observations)?record.observations.slice():[]; if(!observations.length&&record.date)observations.push({date:record.date,shop:record.shop,condition:record.condition,basePrice:record.basePrice??record.price,shippingCost:record.shippingCost,total:record.price,notes:record.notes}); renderMarket();
        resetPhotoGPS();locationRequest++;
        autoPrice='';autoYear='';autoShop='';productKey='';if(shopMessage)shopMessage.textContent='';
        text='';conditionText='';conditionPrimary='';autoNotes='';notesEdited=true;autoCondition='';if(conditionReview)conditionReview.hidden=true;if(confirmedComps)confirmedComps.checked=false;
        selectMode(true);
        date.value = isoToday();
        by('purchase-shop').value = record.shop || '';
        setLocation(record.location);
        price.value = record.basePrice ?? record.price ?? '';
        if(shipping)shipping.value = record.shippingCost ?? '';
        if(listPrice)listPrice.value = record.listPrice ?? '';
        if(releaseYear)releaseYear.value = record.releaseYear ?? '';
        weight.value=record.weightKg??'';clearTimeout(lookupTimer);lookupVersion++;lookupTask=null;lookupDone=false;autoWeight='';autoDims=[];autoLink='';
        productSources={...(record.productSources||{})};yearApprox=!!record.releaseYearApprox;productDimensions=null;productKey=productKeyFor(form.elements.brand.value,form.elements.model.value);
        condition.value = record.condition;faultInputs.get('junk').checked=condition.value==='junk';
        dimensions.forEach((input,index) => { input.value = record.dimensions?.[index] ?? ''; });
        available.forEach((input,index) => { input.value = record.space?.[index] ?? ''; });
        by('purchase-comps').value = record.comparables || '';
        if(confirmedComps)confirmedComps.checked=record.comparablesConfirmed===true;
        by('purchase-notes').value = record.notes || '';
        resizeNotes();requestAnimationFrame(resizeNotes);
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
          dimensions:dimensions.map((input,i)=>positive(input.value)??productDimensions?.[i]??null),
          space:available.map(input=>positive(input.value))
        };
        faultInputs.get('junk').checked=condition.value==='junk';record.faultIds=[...faultInputs].filter(([id,c])=>c.checked).map(([id])=>id);record.faultOCR=rawText.textContent;if(photoFile)record.faultCrop={region:cropRegion.slice(),rotation:cropRotation};
        record.comparables = by('purchase-comps').value.trim();
        record.comparablesConfirmed=Boolean(confirmedComps?.checked);
        record.marketListings=marketListings.slice();
        record.observations=observations.slice();
        if(candidate){const observation={date:isoToday(),shop:record.shop,condition:record.condition,basePrice,shippingCost,total,notes};const last=record.observations.at(-1);if(!last||JSON.stringify(last)!==JSON.stringify(observation))record.observations.push(observation);}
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
    if(purchase.price == null && purchase.basePrice != null){
      purchaseDetails.push(tr('購入金額 '+formatNumber(purchase.basePrice)+' 円（送料未確認）','Item ¥'+formatNumber(purchase.basePrice)+' (shipping unknown)'));
    }
    if(purchase.listPrice)purchaseDetails.push(tr('定価 '+formatNumber(purchase.listPrice)+' 円','Original list price ¥'+formatNumber(purchase.listPrice)));
    if(purchase.releaseYear)purchaseDetails.push(tr('発売年 '+purchase.releaseYear+' 年'+(purchase.releaseYearApprox?'頃':''),'Release year '+(purchase.releaseYearApprox?'circa ':'')+purchase.releaseYear));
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
  return {mount,renderHistory,findProduct,lookupProduct,productIdentity:productKeyFor,productValues,fillProduct,withProduct,productSearch,productImportControls,productURL,parseProductText,savePhoto,readTag,deleteTag,offMallPrice,offMallTextDetails,offMallURL,tagPrice,tagDimensions,tagCondition,conditionDraft,suggestedCeiling,nearbyHardOff,stages,conditions};
})();
