const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({document:{readyState:'loading',addEventListener(){}}});
for(const file of ['gear-db.js','gear-workbook.js'])vm.runInContext(fs.readFileSync('sound-lab/'+file,'utf8'),ctx,{filename:file});
const owned={amp:[{key:'a',gearId:'unit-a',brand:'Test',model:'A',purchase:{date:'2026-12-01',price:15000,events:[{stage:'repair',action:'parts'}]},gearCard:{events:[{type:'listening',sessionId:'s',analysis:{rows:[['20–60','0.2']]}},{type:'sale',price:25000,fees:3000,shipping:1000}]}},{key:'b',gearId:'unit-b',brand:'Test',model:'A'}]};
const wanted=[{id:'c',gearId:'unit-c',brand:'Test',model:'A',category:'amp',record:{price:1000}}];
const sheets=ctx.CvalGearWorkbook.tables(owned,wanted);
assert.equal(sheets.length,10);
const sheet=n=>sheets.find(s=>s.name===n).rows;
assert.equal(sheet('全機材').length,4);
assert.equal(new Set(sheet('全機材').slice(1).map(r=>r[sheet('全機材')[0].indexOf('機材ID')])).size,3);
assert.equal(sheet('全機材')[1][sheet('全機材')[0].indexOf('状態')],'売却済み');
assert.equal(sheet('購入')[1][6],15000);
assert.equal(sheet('修理')[1][8],'parts');
assert.equal(sheet('試聴')[1][6],'s');
assert.equal(JSON.parse(sheet('試聴')[1][11]).rows[0][1],'0.2');
assert.equal(sheet('売却')[1][6],25000);
assert.equal(sheet('WANTS')[1][0],'unit-c');
assert.equal(JSON.parse(sheet('MY GEAR')[1][5]).gearId,'unit-a');
console.log('Workbook identity and history tests passed');

const validate=ctx.CvalGearWorkbook.validate;
const backup={format:'CVAL-GEAR',version:1,owned,wanted};
assert.equal(validate(JSON.parse(JSON.stringify(backup))),3);
assert.throws(()=>validate({...backup,version:2}));
assert.throws(()=>validate({...backup,wanted:[{...wanted[0],gearId:'unit-a'}]}));
assert.throws(()=>validate({...backup,owned:{amp:[{brand:'Test',model:'A'}]}}));
assert.throws(()=>validate({...backup,owned:JSON.parse('{"__proto__":[]}')}));
assert.equal(validate({format:'CVAL-GEAR',version:1,owned:{},wanted:[]}),0);
console.log('Backup validation and duplicate rejection passed');

assert.throws(()=>validate({...backup,owned:{amp:[owned.amp[0],{...owned.amp[1],key:'a'}]}}));
console.log('Duplicate storage key rejection passed');

const observed={...wanted[0],record:{price:1000,marketListings:[{price:1200,url:'https://example.test/item'}],observations:[{price:1500},{price:1000}]}};
const history=ctx.CvalGearWorkbook.tables({},[observed]).find(s=>s.name==='発見・価格履歴').rows;
assert.equal(JSON.parse(history[1][6]).marketListings[0].price,1200);
assert.equal(JSON.parse(history[1][6]).observations.length,2);
console.log('SHOP CHECK price history export passed');

const restored=ctx.CvalGearWorkbook.fromTables(sheets);
assert.deepEqual(JSON.parse(JSON.stringify(restored.owned)),owned);
assert.deepEqual(JSON.parse(JSON.stringify(restored.wanted)),wanted);
assert.throws(()=>ctx.CvalGearWorkbook.fromTables(sheets.filter(s=>s.name!=='WANTS')));
const bad=JSON.parse(JSON.stringify(sheets));bad.find(s=>s.name==='MY GEAR').rows[1][0]='wrong';
assert.throws(()=>ctx.CvalGearWorkbook.fromTables(bad));
console.log('Integrated Excel table round trip passed');

const fixture=JSON.parse(JSON.stringify(owned));
fixture.amp[0].gearCard.memo='修理済み・動作確認';
fixture.amp[0].gearCard.videos=[{title:'修理動画',url:'https://youtu.be/example'}];
fixture.amp[0].gearCard.events.push({type:'expense',expenseKind:'repair',price:1500},{type:'expense',expenseKind:'other',price:500},{type:'expense',price:1000});
const ledger=ctx.CvalGearWorkbook.tables(fixture,[]);
const [header,row,unknown]=ledger.find(s=>s.name==='全機材').rows;
const col=(name,r=row)=>r[header.indexOf(name)];
assert.equal(col('登録済み修理費用'),1500);
assert.equal(col('その他費用'),500);
assert.equal(col('未分類費用'),1000);
assert.equal(col('記録上の取得総額'),18000);
assert.equal(col('売却手取り'),21000);
assert.equal(col('記録上の売却収支'),3000);
assert.equal(col('購入価格（送料込）',unknown),'');
assert.equal(col('備考'),'修理済み・動作確認');
assert.match(col('関連YouTube動画'),/https:\/\/youtu.be\/example/);
assert.equal(ledger.find(s=>s.name==='関連資料').rows[2].at(-1),'https://youtu.be/example');
assert.deepEqual(JSON.parse(JSON.stringify(ctx.CvalGearWorkbook.fromTables(ledger).owned)),fixture);
console.log('Ledger cost, notes, video and round trip passed');

const ja=ctx.CvalGearWorkbook.tables({integrated:[{key:'ja',brand:'Yamaha',model:'A',purchase:{condition:'junk',price:16500}}]},[{id:'ja-w',brand:'Pioneer',model:'B',category:'integrated',record:{condition:'junk',price:5500}}]).find(s=>s.name==='全機材').rows;
for(const [i,label] of [[1,'所有中'],[2,'購入候補']]){assert.equal(ja[i][ja[0].indexOf('分類')],'プリメインアンプ');assert.equal(ja[i][ja[0].indexOf('状態')],label);assert.equal(ja[i][ja[0].indexOf('購入時の状態')],'ジャンク');}
assert.equal(ja[2][ja[0].indexOf('購入候補・店頭価格')],5500);
assert.equal(ja[2][ja[0].indexOf('購入価格（送料込）')],'');
