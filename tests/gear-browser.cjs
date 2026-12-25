const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
const page=await browser.newPage();
await page.route('https://gear.test/**',r=>r.fulfill({contentType:'text/html',body:'<div><button id="export-excel">Excel</button></div>'}));
await page.goto('https://gear.test/?view=my');
await page.addScriptTag({path:'sound-lab/gear-workbook.js'});
await page.getByText('機材データのバックアップ・復元',{exact:true}).click();
const data={format:'CVAL-GEAR',version:1,owned:{amp:[{key:'a',gearId:'a',brand:'Test',model:'A'}]},wanted:[]};
const upload=async d=>page.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(d))});
const restore=page.getByRole('button',{name:'確認して復元'});
await upload({...data,version:2});
await page.getByText(/読み込み失敗/).waitFor();
assert(await restore.isDisabled());
await upload(data);
await page.getByText('1 件の機材記録を確認しました。').waitFor();
await page.evaluate(()=>localStorage.setItem('sound-lab-my-equipment-v1',JSON.stringify({amp:[{key:'existing'}]})));
await restore.click();
await page.getByText(/既存データがあるため復元を中止/).waitFor();
assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1')).amp[0].key),'existing');
await page.evaluate(()=>localStorage.clear());
page.once('dialog',d=>d.accept());
await Promise.all([page.waitForEvent('load'),restore.click()]);
assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1'))),data.owned);
assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-want-list-v1'))),[]);
console.log('Chromium backup UI regression passed');
await page.addScriptTag({path:'sound-lab/gear-card.js'});
await page.evaluate(()=>{
 window.item={purchase:{date:'2026-12-01',price:15000,events:[{stage:'repair',date:'2026-12-02',action:'部品交換'}]}};
 window.draw=()=>{document.body.replaceChildren(CvalGearCard.render(window.item,(ja)=>ja,card=>{window.item.gearCard=card;localStorage.setItem('test-card',JSON.stringify(card));window.draw();return true;}));document.querySelector('details').open=true;};window.draw();
});
await page.locator('select:has(option[value="listening"])').selectOption('expense');
await page.locator('[name=price]').fill('3000');
await page.getByRole('button',{name:'記録を追加'}).click();
await page.getByText('記録上の取得総額：18,000 円',{exact:true}).waitFor();
await page.locator('[name=music]').fill('Test jazz');
await page.getByRole('button',{name:'記録を追加'}).click();
await page.getByText(/試聴.*Test jazz/).waitFor();
await page.locator('select:has(option[value="listening"])').selectOption('sale');
await page.locator('[name=price]').fill('25000');
await page.locator('[name=fees]').fill('3000');
await page.locator('[name=shipping]').fill('1000');
page.once('dialog',d=>d.accept());
await page.getByRole('button',{name:'記録を追加'}).click();
await page.getByText('記録上の実質所有費：-3,000 円',{exact:true}).waitFor();
await page.getByText(/修理.*部品交換/).waitFor();
assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('test-card')).events.length),3);
assert.equal(await page.locator('select option[value=sale]').count(),0);
console.log('Gear card cost, listening and sale UI passed');
await page.evaluate(()=>{
 document.body.innerHTML='<section id="abx"></section><iframe id="cval-analysis-frame"></iframe>';
 const doc=document.querySelector('iframe').contentDocument;
 doc.body.innerHTML='<p id="status">解析完了：test</p><table><thead id="band-head"><tr><th>Hz</th><th>dB</th></tr></thead><tbody id="bands"><tr><td>20–60</td><td>0.2</td></tr></tbody></table>';
 localStorage.setItem('sound-lab-my-equipment-v1',JSON.stringify({amp:[{key:'a',gearId:'a',brand:'Test',model:'Amp'},{key:'sold',brand:'Test',model:'Sold',gearCard:{events:[{type:'sale'}]}}],speaker:[{key:'b',gearId:'b',brand:'Test',model:'Speaker'}]}));
});
await page.addScriptTag({path:'sound-lab/gear-session.js'});
await page.getByText('MY GEARに試聴記録を保存',{exact:true}).click();
await page.getByLabel(/amp \/ Test Amp/).check();
await page.getByLabel(/speaker \/ Test Speaker/).check();
assert.equal(await page.getByLabel(/Test Sold/).count(),0);
await page.getByLabel('曲名・比較音源名').fill('Jazz');
await page.getByRole('button',{name:'選んだ機材に共通記録を保存'}).click();
await page.getByText('解析結果と共通試聴記録を保存しました。',{exact:true}).waitFor();
const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1')));
const e1=saved.amp[0].gearCard.events[0],e2=saved.speaker[0].gearCard.events[0];
assert.deepEqual(e1,e2);assert.equal(e1.gear.length,2);assert.equal(e1.analysis.rows[0][1],'0.2');
assert.equal(saved.amp[1].gearCard.events.length,1);
await page.addScriptTag({path:'sound-lab/gear-workbook.js'});
const rows=await page.evaluate(()=>CvalGearWorkbook.tables(JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1')),[]).find(s=>s.name==='試聴').rows);
assert.equal(rows.length,3);assert.equal(rows[1][6],rows[2][6]);assert.equal(JSON.parse(rows[1][11]).rows[0][1],'0.2');
console.log('Shared SOUND LAB session and workbook integration passed');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'cval-xlsx-'));
try{
 await page.addScriptTag({path:'sound-lab/equipment-transfer.js'});
 const download=page.waitForEvent('download');
 await page.evaluate(()=>{const data=CvalGearWorkbook.tables(JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1')),[]);window.exportPromise=equipmentTransfer.download(data,'xlsx','test-gear');});
 await page.evaluate(()=>window.exportPromise);
 const file=path.join(temp,'test-gear.xlsx');await (await download).saveAs(file);
 assert.equal(fs.readFileSync(file).subarray(0,2).toString(),'PK');
 const {execFileSync}=require('node:child_process');console.log('Raw XLSX XML:',execFileSync('python3',['-c',"import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); print(z.read('xl/workbook.xml').decode('utf-8')); print(z.read('xl/worksheets/sheet2.xml').decode('utf-8')[:1500])",file],{encoding:'utf8'}));
 page.on('console',m=>console.log('browser:',m.text()));
 const restored=await page.evaluate(async bytes=>CvalGearWorkbook.fromTables(await CvalGearWorkbook.readWorkbook(new File([new Uint8Array(bytes)],'test-gear.xlsx'))),Array.from(fs.readFileSync(file)));assert.deepEqual(restored.owned,saved);
 console.log('Actual XLSX download and reimport passed');
 const edited=path.join(temp,'edited.xlsx');
 execFileSync('python3',['-c',`import zipfile,sys,xml.etree.ElementTree as E
ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
q=lambda s:'{'+ns+'}'+s
with zipfile.ZipFile(sys.argv[1]) as src, zipfile.ZipFile(sys.argv[2],'w',zipfile.ZIP_DEFLATED) as dst:
 for name in src.namelist():
  data=src.read(name)
  if name in ['xl/worksheets/sheet2.xml','xl/worksheets/sheet3.xml']:
   root=E.fromstring(data)
   for c in root.iter(q('c')):
    if c.get('t')=='str':
     v=c.find(q('v'))
     if v is not None:
      val=v.text or '';c.remove(v);c.set('t','inlineStr');E.SubElement(E.SubElement(c,q('is')),q('t')).text=val
   data=E.tostring(root,encoding='utf-8',xml_declaration=True)
  dst.writestr(name,data)`,file,edited]);
 const inlineRestored=await page.evaluate(async bytes=>CvalGearWorkbook.fromTables(await CvalGearWorkbook.readWorkbook(new File([new Uint8Array(bytes)],'edited.xlsx'))),Array.from(fs.readFileSync(edited)));assert.deepEqual(inlineRestored.owned,saved);
 console.log('Alternative inline-string XLSX encoding passed');

}finally{fs.rmSync(temp,{recursive:true,force:true});}

const http=require('node:http');
const server=http.createServer((req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const root=process.cwd(),target=path.resolve(root,'.'+pathname);if(!target.startsWith(root+path.sep)||!fs.statSync(target).isFile()){res.writeHead(404);res.end();return;}const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.json':'application/json'};res.setHeader('Content-Type',mime[path.extname(target)]||'application/octet-stream');fs.createReadStream(target).pipe(res);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 const actual=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];actual.on('pageerror',e=>errors.push(e.message));
 const origin='http://127.0.0.1:'+server.address().port;
 await actual.goto(origin+'/sound-lab/equipment.html?view=my&lang=ja');
 await actual.getByRole('button',{name:'統合Excel（全履歴）',includeHidden:true}).waitFor({state:'attached'});
 await actual.evaluate(()=>localStorage.setItem('sound-lab-my-equipment-v1',JSON.stringify({power:[{key:'actual-a',gearId:'actual-a',brand:'Test',model:'Actual amp',gearCard:{events:[]}}]})));
 await actual.reload();
 await actual.getByRole('button',{name:/登録済み機材をすべて表示/}).click();
 await actual.locator('#models').getByText(/Actual amp/).first().waitFor();
 assert.equal(await actual.evaluate(()=>typeof CvalGearWorkbook.readWorkbook),'function');
 await actual.getByText('機材データのバックアップ・復元',{exact:true}).click();
 const realDownload=actual.waitForEvent('download');
 await actual.getByRole('button',{name:'記録バックアップを保存'}).click();
 const backupFile=await (await realDownload).path();
 const backup=JSON.parse(fs.readFileSync(backupFile,'utf8'));
 assert.equal(backup.owned.power[0].gearId,'actual-a');
 await actual.locator('input[accept^=".json,.xlsx"]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await actual.getByText('1 件の機材記録を確認しました。').waitFor();
 await actual.getByRole('button',{name:'確認して復元'}).click();
 await actual.getByText(/既存データがあるため復元を中止/).waitFor();
 assert.equal(await actual.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1')).power[0].gearId),'actual-a');
 console.log('Actual MY GEAR backup and overwrite protection passed');
 // Verify that a sale recorded on the actual MY GEAR page survives reload.
 await actual.reload();
 await actual.getByRole('button',{name:/登録済み機材をすべて表示/}).click();
 const card=actual.locator('#models details').filter({has:actual.locator('select option[value="sale"]')}).first();
 await card.locator(':scope > summary').click();
 await card.locator('select:has(option[value="listening"])').selectOption('sale');
 await card.locator('[name=price]').fill('25000');
 await card.locator('[name=fees]').fill('3000');
 await card.locator('[name=shipping]').fill('1000');
 actual.once('dialog',d=>d.accept());
 await card.getByRole('button',{name:'記録を追加'}).click();
 await actual.waitForFunction(()=>JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1')).power[0].gearCard.events.some(e=>e.type==='sale'));
 await actual.reload();
 const sold=await actual.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1')).power[0]);
 assert.equal(sold.gearId,'actual-a');
 assert.equal(sold.gearCard.events.find(e=>e.type==='sale').price,25000);
 console.log('Actual MY GEAR sale persistence passed');


 assert.deepEqual(errors,[]);
 await actual.goto(origin+'/sound-lab/shop-check.html?view=my&mode=shop');
 await actual.locator('#brand-choice').waitFor({state:'attached'});
 assert.deepEqual(errors,[]);
 console.log('Actual MY GEAR and SHOP CHECK mobile viewport smoke test passed');
 // Exercise the two shared SHOP CHECK save entry paths on a mobile viewport.
 // External OCR output is deterministic here; the image input, recognition flow,
 // form population, IndexedDB write, and WANT LIST UI are real.
 const checkSavedWant=async(name,expectedCount)=>{
   await actual.locator('#keep-candidate').click();
   await actual.locator('#want-save-confirmation').filter({hasText:name+' をWANT LISTに入れました'}).waitFor();
   await actual.waitForFunction(()=>window.scrollY===0);
   assert.equal(await actual.locator('#want-list-group').evaluate(e=>e.open),true);
   const top=actual.locator('#candidates-list .want-item').first();
   assert.equal(await top.locator('summary strong').textContent(),name);
   assert(await top.evaluate(e=>e.classList.contains('want-item--recent')&&e.getBoundingClientRect().top>=0&&e.getBoundingClientRect().bottom<=innerHeight));
   const stored=await actual.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-want-list-v1')));
   assert.equal(stored.length,expectedCount);
   assert.equal(stored[0].brand+' '+stored[0].model,name);
   assert.equal(await actual.locator('input[name=model]').inputValue(),'');
   return stored[0];
 };
 await actual.locator('#enter-text').click();
 await actual.locator('#brand-choice').selectOption('Yamaha');
 await actual.locator('input[name=model]').fill('QA-MANUAL-123');
 const manual=await checkSavedWant('Yamaha QA-MANUAL-123',1);
 await actual.route('https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js',route=>route.fulfill({
   contentType:'application/javascript',body:`window.Tesseract={createWorker:async()=>({setParameters:async()=>{},recognize:async()=>({data:{text:'YAMAHA\\nCA-2000\\nAMPLIFIER\\n19,800 yen',confidence:95,words:[],lines:[],blocks:[]}}),terminate:async()=>{}})};`
 }));
 const [chooser]=await Promise.all([actual.waitForEvent('filechooser'),actual.locator('#choose-photo').click()]);
 await chooser.setFiles({name:'qa-tag.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="white"/><text x="30" y="95" font-size="45">YAMAHA CA-2000</text><text x="30" y="180" font-size="40">19,800 yen</text></svg>')});
 await actual.waitForFunction(()=>document.querySelector('input[name=model]').value==='CA-2000'&&!document.getElementById('keep-candidate').disabled);
 assert.equal(await actual.locator('#brand-choice').inputValue(),'Yamaha');
 assert(await actual.locator('#photo-preview').isVisible());
 const photographed=await checkSavedWant('Yamaha CA-2000',2);
 assert(photographed.photos.tag||photographed.record.tag);
 assert.equal(await actual.evaluate(async id=>!!(await equipmentPurchase.readTag(id)),photographed.photos.tag||photographed.record.tag),true);
 assert.equal(await actual.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-want-list-v1'))[1].id),manual.id);
 await actual.reload();
 assert.equal(await actual.locator('#candidates-list .want-item').first().locator('summary strong').textContent(),'Yamaha CA-2000');
 assert.equal(await actual.locator('#want-save-confirmation').isVisible(),false);
 await actual.evaluate(()=>localStorage.removeItem('sound-lab-want-list-v1'));
 await actual.reload();
 console.log('SHOP CHECK manual and photo registration confirmation, top scroll, highlighting, and saved photo preservation passed');

 await actual.evaluate(()=>localStorage.setItem('sound-lab-want-list-v1',JSON.stringify([{id:'legacy',brand:'Test',model:'Legacy amp',category:'power',record:{price:1000,condition:'unknown',marketListings:[{price:800,date:'2026-12-19',url:'https://example.com/listing'}],observations:[{price:1200,date:'2026-12-18'},{price:1000,date:'2026-12-20'}]},references:{manual:'https://example.com/manual'}},{id:'other',brand:'Test',model:'Other amp',category:'power',record:{price:2000,condition:'unknown'}}])));
 await actual.goto(origin+'/sound-lab/shop-check.html?view=my&mode=shop&lang=ja#candidate-panel');
 const firstWant=actual.locator('.want-item').filter({hasText:'Legacy amp'});
 const openWant=async()=>{if(!(await firstWant.evaluate(e=>e.open)))await firstWant.locator(':scope > summary').click();};
 await openWant();
 const alerts=actual.getByLabel('入荷・価格通知（準備中）');
 await alerts.first().waitFor();
 assert.equal(await alerts.count(),2);
 assert.equal(await alerts.first().isChecked(),false);
 await alerts.first().check();
 await actual.reload();
 assert.equal(await alerts.first().isChecked(),true);
 assert.equal(await alerts.nth(1).isChecked(),false);
 await openWant();
 await firstWant.getByText('追加巡回先の設定（任意）',{exact:true}).click();
 assert.equal(await firstWant.getByLabel('ハイファイ堂',{exact:true}).isChecked(),false);
 assert.equal(await firstWant.getByLabel('アフロオーディオ',{exact:true}).isChecked(),false);
 assert.equal(await firstWant.getByLabel('Yahoo!オークション',{exact:true}).isChecked(),false);
 assert.equal(await firstWant.getByLabel('メルカリ',{exact:true}).isChecked(),false);
 await firstWant.getByLabel('Yahoo!オークション',{exact:true}).check();
 await firstWant.getByLabel('メルカリ',{exact:true}).check();
 await firstWant.getByLabel('ハイファイ堂',{exact:true}).check();
 await actual.reload();
 await openWant();
 await firstWant.getByText('追加巡回先の設定（任意）',{exact:true}).click();
 assert.equal(await firstWant.getByLabel('ハイファイ堂',{exact:true}).isChecked(),true);
 assert.equal(await firstWant.getByLabel('Yahoo!オークション',{exact:true}).isChecked(),true);
 assert.equal(await firstWant.getByLabel('メルカリ',{exact:true}).isChecked(),true);
 const bulkSources=actual.locator('[data-bulk-sources]');
 await bulkSources.locator(':scope > summary').click();
 const auctionRow=bulkSources.locator('.row').filter({has:actual.getByRole('link',{name:'Yahoo!オークション ↗',exact:true})});
 const mercariRow=bulkSources.locator('.row').filter({has:actual.getByRole('link',{name:'メルカリ ↗',exact:true})});
 assert.equal(await auctionRow.getByRole('link').getAttribute('href'),'https://auctions.yahoo.co.jp/');
 assert.equal(await mercariRow.getByRole('link').getAttribute('href'),'https://jp.mercari.com/');
 actual.once('dialog',d=>d.accept());
 await auctionRow.getByRole('button',{name:'全件ON',exact:true}).click();
 actual.once('dialog',d=>d.accept());
 await mercariRow.getByRole('button',{name:'全件OFF',exact:true}).click();
 const settings=await actual.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-want-list-v1')).map(x=>({id:x.id,sources:x.monitoringSources,enabled:x.monitoringEnabled===true})));
 assert.equal(settings.length,2);
 assert(settings.every(x=>x.sources.yahooauctions===true&&x.sources.mercari===false));
 assert.equal(settings[0].sources.hifido,true);
 assert.deepEqual(settings.map(x=>x.enabled),[true,false]);
 console.log('Yahoo! Auctions and Mercari per-item and bulk opt-in, links and alert settings passed');
 // Manual on-demand searches respect each candidate's selected sources without changing storage.
 await firstWant.getByLabel('メルカリ',{exact:true}).check();
 const beforeSearch=await actual.evaluate(()=>localStorage.getItem('sound-lab-want-list-v1'));
 await actual.evaluate(()=>{window.qaSearchOpens=[];window.open=(url,target,features)=>{window.qaSearchOpens.push({url,target,features});return null;};});
 const otherWant=actual.locator('.want-item').filter({hasText:'Other amp'});
 const buttonName='この機材を今すぐ巡回';
 assert.equal(await actual.locator('#want-run-now,#want-run-panel').count(),0);
 // Collapsed cards never expose the manual search button or any destinations.
 for(const card of [firstWant,otherWant]){
   if(await card.evaluate(el=>el.open))await card.locator(':scope > summary').click();
   assert.equal(await card.getByRole('button',{name:buttonName}).count(),0);
 }
 assert.equal(await actual.getByRole('button',{name:buttonName}).count(),0);
 await openWant();
 assert.equal(await actual.getByRole('button',{name:buttonName}).count(),1);
 assert(await firstWant.getByRole('button',{name:buttonName}).evaluate(el=>el.previousElementSibling.matches('[data-extra-sources]')));
 await firstWant.getByRole('button',{name:buttonName}).click();
 const firstPanel=firstWant.locator('.want-run-item-panel');
 assert(await firstPanel.isVisible());
 assert.equal(await firstPanel.locator('details a').count(),6);
 const planned=await firstPanel.locator('details a').evaluateAll(links=>links.map(a=>a.href));
 assert.equal(new URL(planned[0]).searchParams.get('q'),'Test Legacy amp');
 assert.equal(new URL(planned[1]).searchParams.get('q'),'site:www.hifido.co.jp Test Legacy amp');
 assert.equal(new URL(planned[2]).searchParams.get('p'),'Test Legacy amp');
 assert.equal(new URL(planned[3]).searchParams.get('keyword'),'Test Legacy amp');
 assert.equal(new URL(planned[3]).searchParams.get('status'),'on_sale');
 assert.equal(new URL(planned[4]).pathname,'/closedsearch/closedsearch');
 assert.equal(new URL(planned[4]).searchParams.get('p'),'Test Legacy amp');
 assert.equal(new URL(planned[5]).searchParams.get('keyword'),'Test Legacy amp');
 assert.equal(new URL(planned[5]).searchParams.get('status'),'sold_out');
 assert.equal(new URL(planned[5]).searchParams.get('sort'),'created_time');
 assert.equal(new URL(planned[5]).searchParams.get('order'),'desc');
 assert.match(await firstPanel.locator('.want-history-note').textContent(),/\d{4}\/\d{2}\/\d{2} ～ \d{4}\/\d{2}\/\d{2}（直近1か月）/);
 assert.match(await firstPanel.locator('.want-history-note').textContent(),/自動絞り込みできない/);
 assert.equal(await actual.evaluate(()=>window.qaSearchOpens.length),1);
 assert.equal(await actual.evaluate(()=>window.qaSearchOpens[0].url),planned[0]);
 await firstPanel.getByRole('button',{name:'次の巡回先を開く',exact:true}).click();
 assert.equal(await actual.evaluate(()=>window.qaSearchOpens[1].url),planned[1]);
 assert.equal(await actual.evaluate(()=>localStorage.getItem('sound-lab-want-list-v1')),beforeSearch);
 await firstPanel.getByRole('button',{name:'閉じる',exact:true}).click();
 await firstWant.locator(':scope > summary').click();
 await otherWant.locator(':scope > summary').click();
 assert.equal(await actual.getByRole('button',{name:buttonName}).count(),1);
 await otherWant.getByRole('button',{name:buttonName}).click();
 const ownPanel=otherWant.locator('.want-run-item-panel');
 assert(await ownPanel.isVisible());
 assert.equal(await firstPanel.isVisible(),false);
 assert.equal(await ownPanel.locator('details a').count(),3);
 assert(await ownPanel.locator('details').evaluate(el=>el.open));
 const otherPlanned=await ownPanel.locator('details a').evaluateAll(links=>links.map(a=>a.href));
 assert.equal(new URL(otherPlanned[0]).searchParams.get('q'),'Test Other amp');
 assert.equal(new URL(otherPlanned[1]).searchParams.get('p'),'Test Other amp');
 assert.equal(new URL(otherPlanned[2]).pathname,'/closedsearch/closedsearch');
 assert.equal(new URL(otherPlanned[2]).searchParams.get('p'),'Test Other amp');
 assert.equal(await actual.evaluate(()=>window.qaSearchOpens[2].url),otherPlanned[0]);
 await ownPanel.getByRole('button',{name:'次の巡回先を開く',exact:true}).click();
 assert.equal(await actual.evaluate(()=>window.qaSearchOpens[3].url),otherPlanned[1]);
 await ownPanel.getByRole('button',{name:'次の巡回先を開く',exact:true}).click();
 assert.equal(await actual.evaluate(()=>window.qaSearchOpens[4].url),otherPlanned[2]);
 assert(await ownPanel.getByRole('button',{name:'最後の検索先です',exact:true}).isDisabled());
 assert.equal(await actual.evaluate(()=>localStorage.getItem('sound-lab-want-list-v1')),beforeSearch);
 await ownPanel.getByRole('button',{name:'閉じる',exact:true}).click();
 await otherWant.locator(':scope > summary').click();
 await openWant();
 console.log('WANT LIST search now: individual cards only, active and sold search links, one-month review range and next link passed');

 assert.equal(await firstWant.getByLabel('アフロオーディオ',{exact:true}).isChecked(),false);
 assert.equal(await actual.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-want-list-v1'))[0].record.price),1000);
 assert.deepEqual(errors,[]);
 console.log('WANTS legacy defaults, per-item opt-in and advanced source persistence passed');

 // Store a real image blob using the existing photo database, then attach it to the candidate.
 const photoId=await actual.evaluate(async()=>{
   const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
   const id=await equipmentPurchase.savePhoto(new Blob([bytes],{type:'image/png'}));
   const items=JSON.parse(localStorage.getItem('sound-lab-want-list-v1'));
   items.find(x=>x.id==='legacy').photos={front:id};
   localStorage.setItem('sound-lab-want-list-v1',JSON.stringify(items));
   return id;
 });
 await actual.reload();
 // Purchase a saved candidate using the actual registration form.
 await openWant();
 await firstWant.getByRole('link',{name:'購入したのでマイ機材へ →'}).click();
 await actual.waitForURL(/equipment\.html.*candidate=legacy/);
 await actual.locator('input[name=model]').waitFor();
 await actual.waitForFunction(()=>document.querySelector('input[name=model]').value==='Legacy amp');
 await actual.locator('#remember').click();
 await actual.waitForFunction(()=>JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1')).power.some(x=>x.gearId==='legacy'));
 const moved=await actual.evaluate(()=>({owned:JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1')),wanted:JSON.parse(localStorage.getItem('sound-lab-want-list-v1'))}));
 const bought=moved.owned.power.filter(x=>x.gearId==='legacy');
 assert.equal(bought.length,1);
 assert.equal(bought[0].discoveryRecord.price,1000);
 assert.equal(bought[0].discoveryRecord.marketListings[0].price,800);
 assert.equal(bought[0].discoveryRecord.observations.length,2);
 assert.equal(bought[0].discoveryReferences.manual,'https://example.com/manual');
 assert.equal(bought[0].purchase.price,1000);
 assert.equal(bought[0].photos.front,photoId);
 assert.equal(await actual.evaluate(async id=>(await equipmentPurchase.readTag(id))?.type,photoId),'image/png');
 assert.deepEqual(moved.wanted.map(x=>x.id),['other']);
 assert.deepEqual(errors,[]);
 console.log('Actual WANTS purchase handoff and identity preservation passed');
 // Online handoff does not mistake the old discovery price for the paid price.
 await actual.goto(origin+'/sound-lab/shop-check.html?view=my&mode=shop&lang=ja#candidate-panel');
 const onlineCard=actual.locator('.want-item').filter({hasText:'Other amp'});
 await onlineCard.locator(':scope > summary').click();
 await onlineCard.getByRole('link',{name:'ヤフオク・メルカリから購入情報を取り込む'}).click();
 await actual.waitForURL(/equipment\.html.*candidate=other.*online=1/);
 await actual.locator('#online-purchase-import').waitFor();
 await actual.locator('#online-optional-input > summary').click();
 assert.equal(await actual.locator('#purchase-price').inputValue(),'');
 assert.equal(await actual.locator('#purchase-date').inputValue(),'');
 assert.equal(await actual.locator('#purchase-shop').inputValue(),'Yahoo!オークション');
 const listing='https://auctions.yahoo.co.jp/jp/auction/a123456789';
 await actual.locator('#online-product-url').fill('Test Other amp'+listing+'?tracking=1');
 assert.equal(await actual.locator('#online-url-read').count(),0);
 assert.equal(await actual.locator('#purchase-price').inputValue(),'');
 await actual.locator('#online-copied-text').fill('Test Other amp\n落札価格 12,345円\n送料 500円\n落札日時 2024年11月17日');
 await actual.locator('#online-text-read').click();
 await actual.waitForFunction(()=>document.querySelector('#purchase-price').value==='12345');
 assert.equal(await actual.locator('#purchase-shipping').inputValue(),'500');
 assert.equal(await actual.locator('#purchase-date').inputValue(),'2024-11-17');
 assert.equal(await actual.locator('#online-purchase-confirm').isChecked(),false);
 const failed='https://auctions.yahoo.co.jp/jp/auction/a987654321';
 // Adding or editing the optional listing reference must not erase read data.
 await actual.locator('#online-product-url').fill(failed);
 assert.equal(await actual.locator('#purchase-price').inputValue(),'12345');
 await actual.evaluate(()=>{window.Tesseract={createWorker:async()=>({setParameters:async()=>{},recognize:async()=>({data:{text:'Test Other amp\n落札価格 18,500円\n送料 800円\n購入日 2024/12/01\n中古品'}}),terminate:async()=>{}})};});
 await actual.locator('#online-screenshot').setInputFiles({name:'receipt.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=','base64')});
 await actual.waitForFunction(()=>document.querySelector('#purchase-price').value==='18500');
 assert.equal(await actual.locator('#purchase-shipping').inputValue(),'800');
 assert.equal(await actual.locator('#purchase-date').inputValue(),'2024-12-01');
 // Reproduce the supplied iPhone auction screenshot's wording and quantities.
 const screenshotResult='DENON POA-1001 パワーアンプ\n現在 14,850円(税込)\nオークション結果\n1,100円（税込）の開始価格が、+13,750円競り上がり、\n14,850円（税込）で落札されました。\n約8日間で、36件のウォッチ、14件の入札がありました。\n商品状態は「傷や汚れあり」です。';
 const screenshotDescription='DENON POA-1001 パワーアンプ\n経年品につき、汚れ、傷などあります。\n通電しパイロットランプの点灯のみ確認しました。\n全ての機能を試したわけではありません。\n動作や精度などの保証はできません。\nメンテナンス前提の現状品としてご理解ください。\n[ サイズ(約) ]\n幅:41cm 高さ:18cm 奥行:27cm\n送料は下部「送料欄」にてご確認頂けます。';
 const interpreted=await actual.evaluate(({a,b})=>onlinePurchaseFields(a+'\n'+b,'Yahoo!オークション'),{a:screenshotResult,b:screenshotDescription});
 assert.equal(interpreted.price,14850);
 assert.equal(interpreted.shipping,null);
 assert.equal(interpreted.date,'');
 assert.deepEqual(interpreted.dimensions,[410,180,270]);
 assert.equal(interpreted.kind,'used');
 assert.match(interpreted.notes,/パイロットランプの点灯のみ確認/);
 assert.match(interpreted.notes,/メンテナンス前提/);
 // Restart explicitly, then exercise one-at-a-time screenshot additions with the saved candidate's title.
 await actual.locator('#online-screenshot-clear').click();
 assert.equal(await actual.locator('#purchase-price').inputValue(),'');
 assert.match(await actual.locator('#online-screenshot-count').textContent(),/0 \/ 6/);
 await actual.locator('#online-product-url').fill('Test Other amp'+failed);
 await actual.evaluate(({a,b})=>{window.Tesseract={createWorker:async()=>({setParameters:async()=>{},recognize:async(file)=>({data:{text:(file.name==='result.png'?a:b).replaceAll('DENON POA-1001 パワーアンプ','Test Other amp')}}),terminate:async()=>{}})};},{a:screenshotResult,b:screenshotDescription});
 const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=','base64');
 assert.equal(await actual.locator('#online-screenshot').getAttribute('multiple'),null);
 const [firstPhoto]=await Promise.all([actual.waitForEvent('filechooser'),actual.locator('#online-screenshot-pick').click()]);
 await firstPhoto.setFiles({name:'result.png',mimeType:'image/png',buffer:bytes});
 await actual.waitForFunction(()=>document.querySelector('#online-screenshot-count').textContent.includes('1 / 6')&&!document.querySelector('#online-screenshot').disabled);
 assert.equal(await actual.locator('#purchase-price').inputValue(),'14850');
 assert.equal(await actual.locator('#online-screenshot-pick').textContent(),'＋ 次の写真を追加');
 const [nextPhoto]=await Promise.all([actual.waitForEvent('filechooser'),actual.locator('#online-screenshot-pick').click()]);
 await nextPhoto.setFiles({name:'description.png',mimeType:'image/png',buffer:bytes});
 await actual.waitForFunction(()=>document.querySelector('#online-screenshot-count').textContent.includes('2 / 6')&&!document.querySelector('#online-screenshot').disabled);
 assert.equal(await actual.locator('#purchase-price').inputValue(),'14850');
 assert.equal(await actual.locator('#purchase-shipping').inputValue(),'');
 assert.equal(await actual.locator('#purchase-date').inputValue(),'');
 assert.equal(await actual.locator('#purchase-width').inputValue(),'410');
 assert.equal(await actual.locator('#purchase-height').inputValue(),'180');
 assert.equal(await actual.locator('#purchase-depth').inputValue(),'270');
 assert.match(await actual.locator('#purchase-notes').inputValue(),/点灯のみ確認/);
 assert.equal(await actual.locator('#online-purchase-confirm').isChecked(),false);
 console.log('Supplied Yahoo! Auctions screenshot text: 14850 final price, no invented shipping/date, dimensions and condition notes passed; Sequential screenshot additions passed');
 await actual.locator('#remember').click();
 assert.equal(await actual.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-want-list-v1')).length),1);
 // Explicitly reset before an unrelated purchase.
 await actual.locator('#online-screenshot-clear').click();
 assert.equal(await actual.locator('#purchase-price').inputValue(),'');
 assert.match(await actual.locator('#online-screenshot-count').textContent(),/0 \/ 6/);
 // Test Mercari copy-text extraction and source validation without an external server.
 await actual.locator('#online-product-url').fill('https://jp.mercari.com/item/m12345678901');
 await actual.locator('#online-copied-text').fill('Test Other amp\n売り切れ\n商品価格 ¥19,000\n送料込み\n購入日 2024/12/02\n中古品');
 await actual.locator('#online-text-read').click();
 assert.equal(await actual.locator('#purchase-price').inputValue(),'19000');
 assert.equal(await actual.locator('#purchase-shipping').inputValue(),'0');
 assert.equal(await actual.locator('#purchase-shop').inputValue(),'メルカリ');
 assert.equal(await actual.locator('#purchase-date').inputValue(),'2024-12-02');
 await actual.locator('#online-purchase-confirm').check();
 await actual.locator('#remember').click();
 await actual.waitForFunction(()=>Object.values(JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1'))).flat().some(x=>x.gearId==='other'));
 const importedPurchase=await actual.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1'))).flat().find(x=>x.gearId==='other'));
 assert.equal(importedPurchase.purchase.basePrice,19000);
 assert.equal(importedPurchase.purchase.shop,'メルカリ');
 assert.equal(importedPurchase.purchase.date,'2024-12-02');
 assert.match(importedPurchase.purchase.events[0].symptoms,/jp\.mercari\.com\/item\/m12345678901/);
 assert.equal(importedPurchase.discoveryRecord.price,2000);
 assert.deepEqual(await actual.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-want-list-v1'))),[]);
 console.log('Online purchase handoff: optional reference URL, screenshot OCR fixture, Mercari pasted text, confirmation and discovery preservation passed');
 // New ownership can be registered directly on MY GEAR, independently of WANT LIST.
 await actual.goto(origin+'/sound-lab/equipment.html?view=my&lang=ja');
 assert(await actual.getByRole('link',{name:'＋ 新しい機材を登録'}).isVisible());
 assert.equal(await actual.locator('#my-gear-register a').count(),1);
 assert.equal(await actual.locator('#add-panel').isVisible(),false);
 await actual.getByRole('link',{name:'＋ 新しい機材を登録'}).click();
 await actual.waitForURL(/register=1/);
 assert(await actual.locator('input[name=model]').isVisible());
 assert(await actual.locator('#remember').isVisible());
 assert.equal(await actual.locator('#purchase-screen-read').count(),0);
 await actual.evaluate(text=>{window.Tesseract={createWorker:async()=>({setParameters:async()=>{},recognize:async()=>({data:{text}}),terminate:async()=>{}})};},screenshotResult);
 const [directPhoto]=await Promise.all([actual.waitForEvent('filechooser'),actual.locator('#choose-photo').click()]);
 assert.equal(await directPhoto.isMultiple(),false);
 await directPhoto.setFiles({name:'result.png',mimeType:'image/png',buffer:bytes});
 await actual.locator('#online-purchase-import').waitFor();
 await actual.waitForFunction(()=>document.querySelector('#online-screenshot-count').textContent.includes('1 / 6'));
 assert.equal(await actual.locator('.photo-actions').isVisible(),false);
 assert.equal(await actual.locator('details:has(> #equipment-photos-title)').isVisible(),false);
 assert.equal(await actual.locator('#online-screenshot-previews img').count(),1);
 assert.equal(await actual.locator('#purchase-price').inputValue(),'14850');
 assert.equal(await actual.locator('#purchase-shop').inputValue(),'Yahoo!オークション');
 await actual.evaluate(()=>{window.Tesseract={createWorker:async()=>({setParameters:async()=>{},recognize:async()=>({data:{text:'DENON POA-1001 パワーアンプ\\n購入日 2024/12/02\\n送料 1,200円\\n商品状態は「傷や汚れあり」です。'}}),terminate:async()=>{}})};});
 const [extraPhoto]=await Promise.all([actual.waitForEvent('filechooser'),actual.locator('#online-screenshot-pick').click()]);
 await extraPhoto.setFiles({name:'details.png',mimeType:'image/png',buffer:bytes});
 await actual.waitForFunction(()=>document.querySelector('#online-screenshot-count').textContent.includes('2 / 6')&&!document.querySelector('#online-screenshot-pick').disabled);
 // A photograph with no recognized text is still retained as a photo, without wiping earlier OCR.
 await actual.evaluate(()=>{window.Tesseract={createWorker:async()=>({setParameters:async()=>{},recognize:async()=>({data:{text:''}}),terminate:async()=>{}})};});
 const [thirdPhoto]=await Promise.all([actual.waitForEvent('filechooser'),actual.locator('#online-screenshot-pick').click()]);
 await thirdPhoto.setFiles({name:'front.png',mimeType:'image/png',buffer:bytes});
 await actual.waitForFunction(()=>document.querySelector('#online-screenshot-count').textContent.includes('3 / 6')&&!document.querySelector('#online-screenshot-pick').disabled);
 assert.equal(await actual.locator('#online-screenshot-previews img').count(),3);
 assert.equal(await actual.locator('#brand-choice').inputValue(),'DENON');
 assert.equal(await actual.locator('input[name=model]').inputValue(),'POA-1001');
 assert.equal(await actual.locator('#category').inputValue(),'power');
 assert.equal(await actual.locator('#purchase-price').inputValue(),'14850');
 assert.equal(await actual.locator('#purchase-shipping').inputValue(),'1200');
 await actual.locator('#online-purchase-confirm').check();
 await actual.locator('#remember').click();
 await actual.waitForFunction(()=>Object.values(JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1'))).flat().some(x=>x.model==='POA-1001'));
 const direct=await actual.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1'))).flat().find(x=>x.model==='POA-1001'));
 assert.equal(direct.brand,'DENON');assert.equal(direct.purchase.price,16050);
 assert.deepEqual(Object.keys(direct.photos).sort(),['purchase1','purchase2','purchase3']);
 for(const id of Object.values(direct.photos))assert.deepEqual(Buffer.from(await actual.evaluate(async id=>Array.from(new Uint8Array(await (await equipmentPurchase.readTag(id)).arrayBuffer())),id)),bytes);
 console.log('Three purchase screenshots saved as photos automatically, including a text-free photo; no second photo-entry panel');
 assert.equal(direct.discoveryRecord,undefined);
 assert.deepEqual(await actual.evaluate(()=>JSON.parse(localStorage.getItem('sound-lab-want-list-v1'))),[]);
 assert(!(await actual.url()).includes('online=1'));
 console.log('MY GEAR direct registration: one photo entry, automatic screenshot detection, sequential additions and independent purchase saved without WANT LIST passed');
 await actual.goto(origin+'/sound-lab/equipment.html?view=my&lang=ja&register=1');
 await actual.evaluate(()=>{window.Tesseract={createWorker:async()=>({setParameters:async()=>{},recognize:async()=>({data:{text:'YAMAHA A-S501 INTEGRATED AMPLIFIER'}}),terminate:async()=>{}})};});
 const [labelPhoto]=await Promise.all([actual.waitForEvent('filechooser'),actual.locator('#choose-photo').click()]);
 await labelPhoto.setFiles({name:'label.png',mimeType:'image/png',buffer:bytes});
 await actual.waitForFunction(()=>document.querySelector('input[name=model]').value==='A-S501'&&!document.querySelector('#choose-photo').disabled);
 assert.equal(await actual.locator('#online-purchase-import').count(),0);
 console.log('Same chooser: ordinary equipment labels remain ordinary registration');
 await actual.goto(origin+'/sound-lab/equipment.html?view=my&lang=ja');
 await actual.getByRole('button',{name:/登録済み機材をすべて表示/}).click();
 await actual.getByText('機材データのバックアップ・復元',{exact:true}).click();
 const photoDownload=actual.waitForEvent('download');
 await actual.getByRole('button',{name:'写真付きバックアップを保存'}).click();
 const photoBackup=JSON.parse(fs.readFileSync(await (await photoDownload).path(),'utf8'));
 assert.equal(photoBackup.images.length,4);
 const originalPhoto=photoBackup.images.find(image=>image.id===photoId);assert(originalPhoto);
 for(const id of Object.values(direct.photos))assert(photoBackup.images.some(image=>image.id===id));
 await actual.evaluate(()=>{localStorage.removeItem('sound-lab-my-equipment-v1');localStorage.removeItem('sound-lab-want-list-v1');});
 await actual.locator('input[accept^=".json,.xlsx"]').setInputFiles({name:'photos.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(photoBackup))});
 await actual.getByRole('button',{name:'確認して復元'}).waitFor();
 await actual.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent==='確認して復元'&&!b.disabled));
 actual.once('dialog',d=>d.accept());
 await Promise.all([actual.waitForEvent('load'),actual.getByRole('button',{name:'確認して復元'}).click()]);
 const restoredPhoto=await actual.evaluate(async()=>{
 const item=JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1')).power.find(x=>x.gearId==='legacy');
 const blob=await equipmentPurchase.readTag(item.photos.front);
 return {id:item.photos.front,bytes:Array.from(new Uint8Array(await blob.arrayBuffer()))};
 });
 assert.notEqual(restoredPhoto.id,photoId);
 assert.deepEqual(Buffer.from(restoredPhoto.bytes),Buffer.from(originalPhoto.base64,'base64'));
 const restoredReceipts=await actual.evaluate(async()=>{
   const item=Object.values(JSON.parse(localStorage.getItem('sound-lab-my-equipment-v1'))).flat().find(x=>x.model==='POA-1001');
   return Promise.all(Object.values(item.photos).map(async id=>Array.from(new Uint8Array(await (await equipmentPurchase.readTag(id)).arrayBuffer()))));
 });
 assert.equal(restoredReceipts.length,3);
 for(const photo of restoredReceipts)assert.deepEqual(Buffer.from(photo),bytes);
 console.log('Photo-inclusive backup and restore byte equality passed');
 await actual.close();
}finally{await new Promise(r=>server.close(r));}
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
