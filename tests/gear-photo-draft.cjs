const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
class Element {
  constructor(tag){this.tagName=tag;this.children=[];this.style={};this.attributes={};}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  setAttribute(k,v){this.attributes[k]=v;}
  removeAttribute(k){delete this.attributes[k];}
}
const uploaded=[],cleared=[],revoked=[];
let urlId=0;
const context=vm.createContext({
  document:{createElement:tag=>new Element(tag)},
  URL:{createObjectURL:()=>String(++urlId),revokeObjectURL:id=>revoked.push(id)},
  equipmentPurchase:{savePhoto:async file=>{uploaded.push(file.name);return file.name;},readTag:async()=>null,deleteTag:async()=>{}}
});
vm.runInContext(fs.readFileSync('sound-lab/equipment-photos.js','utf8')+'\nthis.albumAPI=equipmentPhotos;',context);
const mount=new Element('div'),gallery=new Element('div');
const album=context.albumAPI.mount(mount,(ja)=>ja,()=>{},()=>{},key=>cleared.push(key));
let removed=[];
album.attachGallery(gallery,false,key=>removed.push(key));
const buttons=()=>gallery.children[1]?.children.map(figure=>figure.children[2])||[];
const file=name=>({name});
(async()=>{
  album.addSelected(file('first'));
  album.addSelected(file('wrong'));
  album.addSelected(file('last'));
  album.setLocked(true);
  assert.equal(buttons()[1].disabled,true);
  buttons()[1].onclick();
  assert.equal(album.draftCount(),3);
  album.setLocked(false);
  buttons()[1].onclick();
  assert.equal(album.draftCount(),2);
  assert.equal(removed[0],'selected2');
  assert.equal(buttons().length,2);
  assert.equal(buttons()[1].attributes['aria-label'],'写真 2 を削除');
  assert.equal(album.remainingDraftSlots(),4);
  assert(revoked.length>0);
  album.addSelected(file('replacement'));
  let saved=await album.save({front:'existing'});
  assert.equal(saved.refs.front,'existing');
  assert.deepEqual([...uploaded].sort(),['first','last','replacement']);
  assert(!Object.values(saved.refs).includes('wrong'));
  album.reset();uploaded.length=0;
  album.attachGallery(gallery,true,key=>removed.push(key));
  for(let i=0;i<6;i++)album.setReceipt(i,file('receipt'+i));
  assert.equal(album.remainingDraftSlots(),0);
  assert.match(gallery.children[0].textContent,/6 \/ 6/);
  buttons()[2].onclick();
  assert.equal(removed.at(-1),'purchase3');
  assert.match(gallery.children[0].textContent,/5 \/ 6/);
  assert.equal(album.remainingDraftSlots(),1);
  album.setReceipt(2,file('new-receipt'));
  saved=await album.save();
  assert.equal(Object.keys(saved.refs).length,6);
  assert(!uploaded.includes('receipt2'));
  assert(uploaded.includes('new-receipt'));
  album.clearReceipts();
  assert.equal(album.draftCount(),0);
  assert.match(gallery.children[0].textContent,/0 \/ 6/);
  album.reset();album.attachGallery(gallery,false);
  album.set('tag',file('wrong-tag'));
  buttons()[0].onclick();
  assert.equal(album.draftCount(),0);
  assert.equal(cleared.at(-1),'tag');
  saved=await album.save({tag:'old-tag'});
  assert.equal(saved.refs.tag,'old-tag');
  console.log('Draft photo deletion, lock, replacement, saved-photo preservation and 6-photo limit passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
