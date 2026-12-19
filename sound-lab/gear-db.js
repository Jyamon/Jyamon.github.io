// C-VAL gear database foundation. Read-only legacy projection; no automatic migration.
(function(root){
  'use strict';
  const modelId=(category,brand,model)=>JSON.stringify([category||'',String(brand||'').normalize('NFKC').trim().toUpperCase(),String(model||'').normalize('NFKC').trim().toUpperCase()]);
  function project(owned,wanted){
    if(!owned||typeof owned!=='object'||Array.isArray(owned)||!Array.isArray(wanted))throw new Error('Invalid legacy data');
    const models=new Map(), gear=new Map(), conflicts=[];
    function add(category,item,status,legacyId){
      if(!item||typeof item!=='object'||!legacyId){conflicts.push({reason:'missing identity',category,status});return;}
      const mid=modelId(category,item.brand,item.model);
      const id=String(item.gearId||JSON.stringify([status,category,legacyId]));
      if(gear.has(id)){conflicts.push({reason:'duplicate identity',id});return;}
      if(!models.has(mid))models.set(mid,{id:mid,category,brand:item.brand||'',model:item.model||''});
      gear.set(id,{id,modelId:mid,status,legacyId,legacy:JSON.parse(JSON.stringify(item))});
    }
    for(const [category,items] of Object.entries(owned)){
      if(!Array.isArray(items))throw new Error('Invalid category: '+category);
      for(const item of items)add(category,item,'OWNED',item?.key);
    }
    for(const item of wanted)add(item?.category||'',item,'WANT',item?.id);
    return {version:1,models:[...models.values()],gear:[...gear.values()],conflicts};
  }
  function readLegacy(storage){
    return project(JSON.parse(storage.getItem('sound-lab-my-equipment-v1')||'{}'),JSON.parse(storage.getItem('sound-lab-want-list-v1')||'[]'));
  }
  root.CvalGearDB=Object.freeze({modelId,project,readLegacy});
})(globalThis);
