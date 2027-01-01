/* C-VAL manufacturer master: labels and display defaults; never a registration whitelist. */
(function(){
'use strict';
const amplifier=['Accuphase','A&D','AIWA','AKAI','Anthem','Arcam','Audio Research','Aurex','Cambridge Audio','Carver','Cayin','Chord','Classé','Creek','DENON','Douk Audio','EAR','Electrocompaniet','Esoteric','Exposure','Fosi Audio','Harman Kardon','Hegel','Jadis','JVC','KENWOOD','Krell','LEAK','Leben','Line Magnetic','Linn','Lo-D','LUXMAN','Marantz','Mark Levinson','McIntosh','Musical Fidelity','NAD','Naim','Nakamichi','NEC','ONKYO','OPTONICA','OTTO','Panasonic','Pioneer','PS Audio','QUAD','Rega','Rotel','Sansui','SANYO','Sharp','Sony','SOULNOTE','SUNVALLEY','TEAC','Technics','TRIO','TRIODE','Unison Research','Victor','Vincent','Willsenton','Yamaha','YAQIN','YBA','AIR TIGHT','ELEKIT','Phasemation','山本音響工芸'];
const speaker=['Acoustic Energy','Acoustic Research','Altec Lansing','ATC','Avantgarde Acoustic','B&W','Bang & Olufsen','BOSE','Boston Acoustics','Canton','Celestion','DALI','DIATONE','Dynaudio','Edifier','ELAC','Focal','Fostex','FYNE AUDIO','Harbeth','HECO','HiVi','Infinity','JBL','KEF','Klipsch','Magnat','MartinLogan','Mission','Monitor Audio','Paradigm','Polk Audio','Q Acoustics','QUAD','Spendor','SVS','TAD','TANNOY','Thiel','Triangle','Lo-D','Wharfedale','Wilson Audio','Victor','Yamaha','ONKYO','KENWOOD','Pioneer','DENON','Sony','Technics','Sansui','LUXMAN','Marantz','Sharp','AIWA'];
const digital=['AIYIMA','Aune','Auralic','Cambridge Audio','Chord','Denafrips','DENON','Esoteric','FiiO','Fosi Audio','Gustard','HIFIMAN','iFi audio','Matrix Audio','NAD','OPPO','Sabaj','Shanling','SMSL','Topping','xDuoo','Accuphase','ELAC','JVC','KENWOOD','LUXMAN','Marantz','ONKYO','Panasonic','Pioneer','Sony','SOULNOTE','TASCAM','TEAC','Technics','Victor','Yamaha'];
const opamp=['Analog Devices','BURSON Audio','JRC','Linear Technology','Maxim Integrated','Microchip','MUSES','National Semiconductor','Nisshinbo Micro Devices','onsemi','ROHM','Sonic Imagery Labs','Sparkos Labs','STMicroelectronics','Texas Instruments','Toshiba','NEC'];
const other=['Audio-Technica','GRADO','LSA','Focal','Mogami','Ortofon','Shure','STAX','Sanken','不明'];
const defaults={
 integrated:['Accuphase','DENON','KENWOOD','LUXMAN','Marantz','ONKYO','Pioneer','Sansui','Sony','SOULNOTE','Technics','TRIO','Victor','Willsenton','Yamaha','Lo-D'],
 power:['Accuphase','DENON','KENWOOD','LUXMAN','Marantz','McIntosh','ONKYO','Pioneer','Sansui','Sony','SOULNOTE','TRIO','Yamaha','Lo-D'],
 preamp:['Accuphase','Audio Research','DENON','KENWOOD','LUXMAN','Marantz','McIntosh','ONKYO','Pioneer','Sansui','Sony','SOULNOTE','TRIO','Yamaha','Lo-D'],
 speaker:['B&W','BOSE','DALI','DIATONE','ELAC','Focal','Fostex','JBL','KEF','TANNOY','Wharfedale','Yamaha','Lo-D'],
 cd:['DENON','Esoteric','KENWOOD','LUXMAN','Marantz','ONKYO','Pioneer','Sony','SOULNOTE','TASCAM','TEAC','Technics','TRIO','Victor','Yamaha','Lo-D'],
 lp:['Audio-Technica','DENON','KENWOOD','LUXMAN','Marantz','ONKYO','Pioneer','Sansui','Sony','Technics','TRIO','Victor','Yamaha','Lo-D'],
 dac:['Accuphase','DENON','FiiO','Gustard','LUXMAN','Marantz','SMSL','Sony','SOULNOTE','Topping','Yamaha'],
 compo:['AIWA','DENON','JVC','KENWOOD','ONKYO','Panasonic','Pioneer','Sharp','Sony','Technics','TRIO','Victor','Yamaha','Lo-D'],
 opamp,other:['Audio-Technica','Fostex','Lo-D','Shure','STAX','TASCAM','不明']
};
const raw=v=>String(v??'').normalize('NFKC').trim();
const key=v=>{const n=raw(v).toLowerCase(),compact=n.replace(/[\s.]/g,'');if(compact==='smsl')return 'smsl';if(['b&w','bowers&wilkins','bowersandwilkins'].includes(compact))return 'b&w';return n;};
const known=new Map();for(const v of [...amplifier,...speaker,...digital,...opamp,...other])if(!known.has(key(v)))known.set(key(v),v);
const aliases=new Map([['オンキヨー','ONKYO'],['オンキョー','ONKYO'],['ケンウッド','KENWOOD'],['トリオ','TRIO'],['タンノイ','TANNOY'],['ウィルセント','Willsenton'],['デノン','DENON'],['デンオン','DENON'],['マランツ','Marantz'],['ヤマハ','Yamaha'],['ソニー','Sony'],['テクニクス','Technics'],['ラックスマン','LUXMAN'],['パイオニア','Pioneer'],['アキュフェーズ','Accuphase'],['ti','Texas Instruments'],['texasinstrument','Texas Instruments'],['テキサスインスツルメンツ','Texas Instruments'],['adi','Analog Devices'],['アナログデバイセズ','Analog Devices'],['njr','Nisshinbo Micro Devices'],['日清紡','Nisshinbo Micro Devices'],['日清紡マイクロデバイス','Nisshinbo Micro Devices'],['st','STMicroelectronics']]);
const canonical=v=>aliases.get(key(v))||known.get(key(v))||raw(v);
const identity=v=>key(canonical(v));
const unique=values=>{const m=new Map();for(const v of values){const name=canonical(v),k=identity(name);if(k&&!m.has(k))m.set(k,name);}return [...m.values()].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));};
const all=unique([...known.values()]);
const registered=(saved,types=[])=>Object.entries(saved||{}).flatMap(([category,list])=>(!types.length||types.includes(category))&&Array.isArray(list)?list.map(x=>x?.brand):[]);
const basic=(types=[])=>unique(types.length?types.flatMap(t=>defaults[t]||[]):[...defaults.integrated,...defaults.speaker,...defaults.dac,...defaults.compo]);
const related=type=>unique(type==='opamp'?opamp:type==='speaker'?speaker:['integrated','power','preamp'].includes(type)?[...amplifier,...digital]:['cd','dvd','dac','compo'].includes(type)?[...digital,...amplifier]:[...amplifier,...speaker,...digital,...other]);
const options=(saved,types=[],expanded=false)=>unique([...basic(types),...registered(saved,types),...(expanded?(types.length?types.flatMap(related):all):[])]);
const labeler=values=>{const m=new Map();for(const v of values||[]){const name=canonical(v),k=identity(name);if(k&&!m.has(k))m.set(k,name);}return v=>{const name=canonical(v),k=identity(name);if(!k)return '';if(!m.has(k))m.set(k,name);return m.get(k);};};
function sheetName(label,used){const base=String(label).replace(/[\\/\?\*\[\]:]/g,'_').replace(/^'+|'+$/g,'').trim()||'メーカー';let n=2,result=base.slice(0,31);while(used.has(key(result))){const suffix='_'+n++;result=base.slice(0,31-suffix.length)+suffix;}used.add(key(result));return result;}
globalThis.CvalGearBrands=Object.freeze({all:Object.freeze(all),canonical,identity,unique,registered,basic,related,options,labeler,sheetName});
})();
