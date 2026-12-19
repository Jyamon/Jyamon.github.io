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
assert.equal(new Set(sheet('全機材').slice(1).map(r=>r[0])).size,3);
assert.equal(sheet('全機材')[1][4],'SOLD');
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
