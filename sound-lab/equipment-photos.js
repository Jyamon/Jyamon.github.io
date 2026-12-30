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
    let gallery=null, galleryOnline=false, galleryRemove=null, locked=false;
    const galleryURLs=new Map();
    const draftEntries=()=>[...pending].filter(([,file])=>!!file);
    const draftCount=()=>draftEntries().length;
    const remainingDraftSlots=()=>Math.max(0,6-draftCount());
    function updateGallery(){
      if(!gallery)return;
      // Reconcile by slot so previously selected photos stay visible when a new one arrives.
      const entries=draftEntries();
      const active=new Set(entries.map(([key])=>key));
      for(const [key,item] of galleryURLs){if(!active.has(key)||pending.get(key)!==item.file){URL.revokeObjectURL(item.url);galleryURLs.delete(key);}}
      gallery.replaceChildren();
      gallery.hidden=!galleryOnline&&!entries.length;
      if(!entries.length&&!galleryOnline)return;
      const title=document.createElement('p');title.style.cssText='margin:0 0 6px;font-weight:700';
      if(galleryOnline){
        title.id='online-screenshot-count';title.style.color='#d2edff';title.setAttribute('aria-live','polite');
        title.textContent=tr('登録予定の写真：'+entries.length+' / 6枚'+(entries.length>=6?'（上限）':''),'Photos to save: '+entries.length+' / 6'+(entries.length>=6?' (limit reached)':''));
      }else title.textContent=tr('登録予定の写真：'+entries.length+'枚','Photos to save: '+entries.length);
      const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px';
      for(const [index,[key,file]] of entries.entries()){
        let item=galleryURLs.get(key);
        if(!item){
          const url=URL.createObjectURL(file),figure=document.createElement('figure'),image=document.createElement('img'),caption=document.createElement('figcaption');
          figure.style.cssText='margin:0;min-width:0';
          image.src=url;image.style.cssText='width:100%;height:92px;object-fit:contain;background:#211b16;border:1px solid #916d49;border-radius:5px';
          const remove=document.createElement('button');remove.type='button';remove.className='draft-photo-remove';
          remove.textContent=tr('写真を削除','Remove photo');
          remove.style.cssText='display:block;width:100%;min-height:44px;margin-top:4px;padding:4px;font-size:.8em;border-color:#ca9383;color:#ffd4c5';
          remove.onclick=()=>{
            if(locked||pending.get(key)!==file)return;
            pending.delete(key);
            const card=cards.get(key);
            if(card){
              card.file.value='';preview(key,null);card.remove.hidden=true;
              const id=inherited[key],version=generation;
              if(id)equipmentPurchase.readTag(id).then(blob=>{
                if(!blob||version!==generation||pending.has(key))return;
                preview(key,blob);card.remove.hidden=false;
              }).catch(()=>{});
              onClear(key);
            }
            updateGallery();galleryRemove?.(key);
          };
          figure.append(image,caption,remove);item={file,url,figure,image,caption,remove};galleryURLs.set(key,item);
        }
        item.caption.textContent=tr('写真 '+(index+1),'Photo '+(index+1));item.image.alt=item.caption.textContent;
        if(gallery.id==='draft-photo-gallery'){item.image.tabIndex=0;item.image.setAttribute('role','button');item.image.setAttribute('aria-label',tr('写真 '+(index+1)+' を見ながら入力','Refer to photo '+(index+1)+' while editing'));item.image.style.cursor='zoom-in';}
        else{item.image.removeAttribute('tabindex');item.image.removeAttribute('role');item.image.removeAttribute('aria-label');item.image.style.cursor='';}
        item.remove.disabled=locked;item.remove.setAttribute('aria-label',tr('写真 '+(index+1)+' を削除','Remove photo '+(index+1)));
        grid.append(item.figure);
      }
      gallery.append(title,grid);
    }
    function attachGallery(root,online=false,onRemove=null){
      if(gallery&&gallery!==root){gallery.replaceChildren();gallery.hidden=true;}
      gallery=root;galleryOnline=online;galleryRemove=onRemove;
      updateGallery();
    }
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
      updateGallery();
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
        updateGallery();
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
      updateGallery();
    }
    return {
      reset, set, attachGallery, referencePhotos(){return draftEntries().map(([key,file])=>({key,file}));}, setLocked(value){locked=!!value;for(const item of galleryURLs.values())item.remove.disabled=locked;}, draftCount, remainingDraftSlots, hasPhoto:key => pending.has(key)?!!pending.get(key):!!inherited[key], removed:key => pending.get(key) === null,
      selectedCount(){return selectedSlots.filter(([key])=>pending.get(key)||inherited[key]).length;},
      addSelected(file){if(!remainingDraftSlots())return false;const slot=selectedSlots.find(([key])=>!pending.get(key)&&!inherited[key]);if(!slot)return false;pending.set(slot[0],file);updateGallery();return true;},
      setReceipt(index,file){const slot=purchaseSlots[index];if(!slot||!file)throw Error('Invalid purchase screenshot');if(!pending.get(slot[0])&&!remainingDraftSlots())throw Error('Photo limit');pending.set(slot[0],file);updateGallery();},
      clearReceipts(){for(const [key] of purchaseSlots)pending.delete(key);updateGallery();},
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
          const uploads=[];
          const occupied=new Set(Object.keys(refs).filter(key=>refs[key]));
          for (const [key,file] of pending) {
            if(!file){delete refs[key];occupied.delete(key);continue;}
            let target=key;
            const family=selectedSlots.some(([slot])=>slot===key)?selectedSlots:purchaseSlots.some(([slot])=>slot===key)?purchaseSlots:null;
            if(family&&occupied.has(target)){
              const free=family.find(([slot])=>!occupied.has(slot));
              if(!free)throw new Error('Photo limit: existing photos retained');
              target=free[0];
            }
            occupied.add(target);uploads.push([target,file]);
          }
          for(const [key,file] of uploads){
            refs[key]=await equipmentPurchase.savePhoto(file);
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
  function representative(refs,presentation,tr) {
    const slot=presentation?.representative;
    if(!slot||!refs[slot])return null;
    const box=document.createElement('figure');box.className='gear-representative-photo';
    box.style.cssText='margin:0 0 10px;max-width:320px';
    const caption=document.createElement('figcaption');caption.style.cssText='font-size:.82em;color:#d4c4b0';
    const category=presentation.categories?.[slot]||'unknown',crop=presentation.crops?.[slot];
    caption.textContent=crop&&category==='purchase'?tr('代表写真（購入画面から切り出し）','Cover (cropped from purchase screen)'):category==='reference'?tr('代表写真（製品資料）','Cover (reference material)'):tr('代表写真（元メモ）','Cover (from note)');
    box.append(caption);
    const load=async()=>{
      try{
        const blob=await equipmentPurchase.readTag(refs[slot]);if(!blob||!box.isConnected)return;
        const url=URL.createObjectURL(blob),img=new Image();
        img.onload=()=>{
          if(CvalGearNotePhotos.validCrop(crop)){
            const [x,y,w,h]=crop,canvas=document.createElement('canvas');
            const sw=img.naturalWidth*w,sh=img.naturalHeight*h,scale=Math.min(1,640/Math.max(sw,sh));
            canvas.width=Math.max(1,Math.round(sw*scale));canvas.height=Math.max(1,Math.round(sh*scale));
            canvas.getContext('2d').drawImage(img,img.naturalWidth*x,img.naturalHeight*y,sw,sh,0,0,canvas.width,canvas.height);
            canvas.style.cssText='display:block;max-width:100%;max-height:190px;object-fit:contain;border-radius:5px';box.prepend(canvas);
          }else{img.style.cssText='display:block;max-width:100%;max-height:190px;object-fit:contain;border-radius:5px';img.alt=caption.textContent;box.prepend(img);}
          URL.revokeObjectURL(url);
        };
        img.onerror=()=>{URL.revokeObjectURL(url);box.remove();};img.src=url;
      }catch{box.remove();}
    };
    if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();load();}});observer.observe(box);setTimeout(()=>{if(!box.isConnected)observer.disconnect();},30000);}
    else queueMicrotask(load);
    return box;
  }
  function renderClassified(refs,presentation,tr,onSave) {
    const notes=Object.keys(refs).filter(k=>CvalGearNotePhotos.validSlot(k)).sort((a,b)=>Number(a.slice(4))-Number(b.slice(4)));
    if(!notes.length)return render(refs,tr);
    const details=document.createElement('details'),summary=document.createElement('summary');
    details.className='gear-classified-album';summary.textContent=tr('機材の写真・購入／修理記録・資料','Equipment photos, purchase/repair records and materials')+' ('+notes.length+')';
    const content=document.createElement('div');details.append(summary,content);
    const urls=[];let generation=0;
    const cleanup=()=>{for(const url of urls.splice(0))URL.revokeObjectURL(url);};
    details.addEventListener('toggle',()=>{
      generation++;cleanup();content.replaceChildren();if(!details.open)return;
      const g=generation,base=presentation||{},draft={...base,categories:{...base.categories},crops:{...base.crops},representative:base.representative??null};
      const status=document.createElement('p');status.setAttribute('role','status');
      const save=document.createElement('button');save.type='button';save.textContent=tr('写真の分類・代表写真を保存','Save photo categories and cover');save.disabled=true;
      const changed=()=>{save.disabled=false;status.textContent=tr('変更を保存してください','Save changes');};
      save.onclick=()=>{try{onSave(draft);status.textContent=tr('保存しました','Saved');save.disabled=true;}catch(e){status.textContent=tr('保存できませんでした：','Could not save: ')+e.message;}};
      const hint=document.createElement('p');hint.textContent=tr('元画像は加工せず保存しています。分類・代表写真の設定は変更できます。','Originals are kept unchanged. Change photo categories and the cover as needed.');
      content.append(hint);
      const rep=document.createElement('select');rep.setAttribute('aria-label',tr('代表写真を選ぶ','Choose cover photo'));rep.append(new Option(tr('代表写真なし','No cover'),''));
      for(const slot of notes)rep.append(new Option(tr('元メモ写真 ','Note photo ')+slot.slice(4),slot));
      rep.value=draft.representative||'';rep.onchange=()=>{draft.representative=rep.value||null;changed();};
      const repLabel=document.createElement('label');repLabel.textContent=tr('代表写真','Cover photo');repLabel.append(rep);content.append(repLabel);
      for(const category of Object.keys(CvalGearNotePhotos.labels)){
        const slots=notes.filter(k=>(Object.hasOwn(CvalGearNotePhotos.labels,draft.categories[k])?draft.categories[k]:'unknown')===category);
        if(!slots.length)continue;
        const section=document.createElement('details');section.className='gear-photo-category';section.open=category==='equipment';
        const heading=document.createElement('summary');heading.textContent=tr(...CvalGearNotePhotos.labels[category])+' ('+slots.length+')';section.append(heading);content.append(section);
        const grid=document.createElement('div');grid.className='equipment-photo-grid';section.append(grid);
        let loaded=false;
        const fill=()=>{
          if(loaded||!section.open||generation!==g)return;loaded=true;
          for(const slot of slots){
            const figure=document.createElement('figure');figure.style.cssText='border:1px solid #73583e;border-radius:6px;padding:6px;min-width:0';
            const title=document.createElement('figcaption');title.textContent=tr('元メモ写真 ','Note photo ')+slot.slice(4);figure.append(title);grid.append(figure);
            const select=document.createElement('select');select.setAttribute('aria-label',tr('写真','Photo')+slot.slice(4)+tr('の分類',' category'));select.style.width='100%';
            for(const [key,words] of Object.entries(CvalGearNotePhotos.labels))select.append(new Option(tr(...words),key));
            select.value=category;select.onchange=()=>{draft.categories[slot]=select.value;changed();};figure.append(select);
            const original=refs[CvalGearNotePhotos.originalSlot(slot)];
            if(original){
              const download=document.createElement('button');download.type='button';download.style.cssText='width:100%;font-size:.85em';
              download.textContent=tr('元画像を保存','Save original image');
              download.onclick=async()=>{download.disabled=true;try{
                const blob=await equipmentPurchase.readTag(original);if(!blob)throw Error('元画像が見つかりません');
                const url=URL.createObjectURL(blob),a=document.createElement('a');
                const ext=({'image/jpeg':'jpg','image/png':'png','image/heic':'heic','image/heif':'heif','image/gif':'gif','image/webp':'webp','image/tiff':'tiff','image/bmp':'bmp','image/avif':'avif'})[blob.type]||'img';
                a.href=url;a.download='CVAL-note-'+slot.slice(4)+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
              }catch(e){status.textContent=e.message;}finally{download.disabled=false;}};
              figure.append(download);
            }
            equipmentPurchase.readTag(refs[slot]).then(blob=>{
              if(!blob||generation!==g)return;const url=URL.createObjectURL(blob);urls.push(url);
              const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';
              const image=document.createElement('img');image.src=url;image.alt=title.textContent;link.append(image);figure.prepend(link);
              const cover=document.createElement('button');cover.type='button';cover.textContent=tr('代表写真にする','Use as cover');cover.style.cssText='width:100%;font-size:.85em';
              cover.onclick=()=>{draft.representative=slot;rep.value=slot;changed();};figure.append(cover);
              const cropButton=document.createElement('button');cropButton.type='button';cropButton.textContent=tr('機材部分を切り出す','Crop equipment area');cropButton.style.cssText='width:100%;font-size:.85em';
              cropButton.onclick=()=>{
                const old=figure.nextElementSibling;if(old?.classList.contains('gear-crop-editor')){old.remove();return;}
                // Keep the selection outside the narrow photo grid on mobile.
                const panel=document.createElement('div');panel.className='gear-crop-editor';panel.style.cssText='grid-column:1/-1;border:1px solid #82b1d3;padding:8px;border-radius:6px';
                const instructions=document.createElement('p');instructions.textContent=tr('写真の機材部分を指で囲んでください。元画像は変更しません。','Drag across the equipment area. The original stays unchanged.');
                const surface=document.createElement('div');surface.style.cssText='position:relative;touch-action:none;user-select:none;display:block;max-width:520px;margin:auto';
                const img=document.createElement('img');img.src=url;img.draggable=false;img.style.cssText='display:block;width:100%;height:auto;max-height:none;pointer-events:none';
                const rect=document.createElement('div');rect.style.cssText='position:absolute;border:2px solid #7ce7b0;background:#7ce7b026;pointer-events:none;box-sizing:border-box';rect.hidden=true;
                const apply=document.createElement('button');apply.type='button';apply.textContent=tr('この範囲を代表写真にする','Use selected area as cover');apply.disabled=true;
                const cancel=document.createElement('button');cancel.type='button';cancel.textContent=tr('閉じる','Close');cancel.onclick=()=>panel.remove();
                let start=null,selection=null,pointerId=null;
                const point=e=>{const b=surface.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))];};
                const present=()=>{if(!selection)return;rect.hidden=false;const [x,y,w,h]=selection;Object.assign(rect.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});apply.disabled=!CvalGearNotePhotos.validCrop(selection);};
                surface.onpointerdown=e=>{e.preventDefault();pointerId=e.pointerId;surface.setPointerCapture(pointerId);start=point(e);selection=null;rect.hidden=true;apply.disabled=true;};
                surface.onpointermove=e=>{if(!start||pointerId!==e.pointerId)return;const p=point(e);selection=[Math.min(start[0],p[0]),Math.min(start[1],p[1]),Math.abs(start[0]-p[0]),Math.abs(start[1]-p[1])];present();};
                surface.onpointerup=e=>{if(pointerId===e.pointerId){surface.onpointermove(e);start=null;pointerId=null;}};surface.onpointercancel=()=>{start=null;pointerId=null;};
                if(CvalGearNotePhotos.validCrop(draft.crops[slot])){selection=draft.crops[slot];present();}
                apply.onclick=()=>{if(!CvalGearNotePhotos.validCrop(selection))return;draft.crops[slot]=selection;draft.representative=slot;rep.value=slot;panel.remove();changed();};
                surface.append(img,rect);panel.append(instructions,surface,apply,cancel);figure.after(panel);panel.scrollIntoView({block:'nearest'});
              };figure.append(cropButton);
              if(CvalGearNotePhotos.validCrop(draft.crops[slot])){const clear=document.createElement('button');clear.type='button';clear.textContent=tr('切り出しを解除','Remove crop');clear.onclick=()=>{delete draft.crops[slot];clear.remove();changed();};figure.append(clear);}
            }).catch(()=>{});
          }
        };
        section.addEventListener('toggle',fill);fill();
      }
      const other=Object.fromEntries(Object.entries(refs).filter(([k])=>!CvalGearNotePhotos.validSlot(k)&&!/^original[1-9][0-9]{0,3}$/.test(k)));
      const extras=render(other,tr);if(extras){extras.querySelector('summary').textContent=tr('その他の登録写真','Other registered photos');content.append(extras);}
      content.append(save,status);
    });
    return details;
  }
  return {mount,render,renderClassified,representative,discard};

})();
