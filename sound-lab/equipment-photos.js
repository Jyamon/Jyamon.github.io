'use strict';

const equipmentPhotos = (() => {
  const slots = [
    ['front','前面','Front'], ['rear','背面','Rear'],
    ['label','型番ラベル','Model label'], ['tag','販売タグ（価格・商品説明）','Sale tag (price and description)']
  ];
  const purchaseSlots=Array.from({length:6},(_,i)=>['purchase'+(i+1),'購入画面 '+(i+1),'Purchase screenshot '+(i+1)]);
  const selectedSlots=Array.from({length:6},(_,i)=>['selected'+(i+1),'機材写真 '+(i+1),'Equipment photo '+(i+1)]);
  const allSlots=[...slots,...purchaseSlots,...selectedSlots];
  function mount(root,tr,onTag,onLabel,onClear) {
    let inherited = {};
    const pending = new Map();
    const previews = new Map();
    const cards = new Map();
    let generation = 0;
    function preview(key,blob) {
      if (previews.has(key)) URL.revokeObjectURL(previews.get(key));
      previews.delete(key);
      const img = cards.get(key).img;
      img.removeAttribute('src');
      img.hidden = !blob;
      if (blob) {
        const url = URL.createObjectURL(blob);
        previews.set(key,url);
        img.src = url;
      }
    }
    function set(key,file) {
      pending.set(key,file);
      preview(key,file);
      cards.get(key).remove.hidden = false;
    }
    for (const [key,ja,en] of slots) {
      const box = document.createElement('div');
      box.className = 'equipment-photo-slot';
      const title = document.createElement('label');
      title.textContent = tr(ja,en);
      const file = document.createElement('input');
      file.type = 'file';
      file.accept = 'image/*';
      const img = document.createElement('img');
      img.alt = tr(ja,en);
      img.hidden = true;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = tr('選択を外す','Clear photo');
      remove.hidden = true;
      remove.onclick = () => {
        pending.set(key,null);
        file.value = '';
        preview(key,null);
        remove.hidden = true;
        onClear(key);
      };
      file.onchange = () => {
        const photo = file.files[0];
        if (!photo) return;
        set(key,photo);
        if (key === 'tag') onTag(file);
        else if (key === 'label') onLabel(file);
        else file.value = '';
      };
      cards.set(key,{img,remove,file});
      title.append(file);
      box.append(title,img,remove);
      root.append(box);
    }
    function reset() {
      generation++;
      inherited = {};
      pending.clear();
      for (const [key,card] of cards) {
        card.file.value = '';
        card.remove.hidden = true;
        preview(key,null);
      }
    }
    return {
      reset, set, removed:key => pending.get(key) === null,
      selectedCount(){return selectedSlots.filter(([key])=>pending.get(key)||inherited[key]).length;},
      addSelected(file){const slot=selectedSlots.find(([key])=>!pending.get(key)&&!inherited[key]);if(!slot)return false;pending.set(slot[0],file);return true;},
      setReceipt(index,file){const slot=purchaseSlots[index];if(!slot||!file)throw Error('Invalid purchase screenshot');pending.set(slot[0],file);},
      clearReceipts(){for(const [key] of purchaseSlots)pending.delete(key);},
      inherit(refs = {}) {
        reset();
        inherited = {...refs};
        const version = generation;
        for (const [key,id] of Object.entries(inherited)) {
          if (!cards.has(key)) continue;
          equipmentPurchase.readTag(id).then(blob => {
            if (!blob || version !== generation || pending.has(key)) return;
            preview(key,blob);
            cards.get(key).remove.hidden = false;
          }).catch(() => {});
        }
      },
      async save(prior = {}) {
        const refs = {...prior,...inherited};
        const created = [];
        try {
          for (const [key,file] of pending) {
            if (!file) { delete refs[key]; continue; }
            refs[key] = await equipmentPurchase.savePhoto(file);
            created.push(refs[key]);
          }
          return {refs,created};
        } catch (error) {
          discard(created);
          throw error;
        }
      }
    };
  }
  function discard(ids = []) {
    for (const id of ids) equipmentPurchase.deleteTag(id).catch(() => {});
  }
  function render(refs,tr) {
    const noteSlots=Object.keys(refs).filter(key=>/^note[1-9][0-9]{0,3}$/.test(key)).sort((a,b)=>Number(a.slice(4))-Number(b.slice(4))).map(key=>[key,'メモ添付写真 '+key.slice(4),'Note attachment '+key.slice(4)]);
    const visibleSlots=[...allSlots,...noteSlots];
    if (!visibleSlots.some(([key]) => refs[key])) return null;
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = tr('機材の写真','Equipment photos');
    const grid = document.createElement('div');
    grid.className = 'equipment-photo-grid';
    const urls = [];
    let generation = 0;
    details.append(summary,grid);
    details.addEventListener('toggle',() => {
      generation++;
      for (const url of urls.splice(0)) URL.revokeObjectURL(url);
      grid.replaceChildren();
      if (!details.open) return;
      const version = generation;
      for (const [key,ja,en] of visibleSlots) {
        if (!refs[key]) continue;
        const item = document.createElement('figure');
        const caption = document.createElement('figcaption');
        caption.textContent = tr(ja,en);
        item.append(caption);
        grid.append(item);
        equipmentPurchase.readTag(refs[key]).then(blob => {
          if (!blob || version !== generation) return;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          const link = document.createElement('a');
          link.href = url;
          link.target = '_blank';
          link.rel = 'noopener';
          const image = document.createElement('img');
          image.src = url;
          image.alt = tr(ja,en);
          link.append(image);
          item.prepend(link);
        }).catch(() => {});
      }
    });
    return details;
  }
  return {mount,render,discard};
})();
