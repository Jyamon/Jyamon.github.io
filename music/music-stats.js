/* C-VAL shared music reactions and approximate listening statistics. */
(function(){
  'use strict';
  const base='https://corosuke-audio.goatcounter.com';
  const prefix='cval-music-like-v1:';
  const cards=[...document.querySelectorAll('[data-track-id]')];
  if(!cards.length)return;
  const groups=new Map(),played=new Set(),downloadClicks=new Map(),pending=new Set(),memory=new Set(),loaded=new Set();
  const en=()=>document.documentElement.lang==='en';
  const tr=(ja,english)=>en()?english:ja;
  function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
  function liked(id){try{return localStorage.getItem(prefix+id)==='1'||memory.has(id);}catch(e){return memory.has(id);}}
  function save(id){memory.add(id);try{localStorage.setItem(prefix+id,'1');}catch(e){}}
  function eventName(kind,id){return 'music-'+kind+'-'+id;}
  function statsURL(kind,id){return base+'/counter/'+encodeURIComponent(eventName(kind,id))+'.json';}
  function titleOf(card){return (card.querySelector('.track-name,h3')?.dataset.ja||card.querySelector('.track-name,h3')?.textContent||card.dataset.trackId).trim();}
  function render(g){
    for(const v of g.views){
      const yes=liked(g.id),busy=pending.has(g.id);
      v.button.textContent=(yes?'♥':'♡')+' '+(busy?tr('送信中','Sending'):yes?tr('いいね済み','Liked'):tr('いいね','Like'))+' '+(g.counts.like??'—');
      v.button.disabled=yes||busy;
      v.button.setAttribute('aria-pressed',String(yes));
      v.button.title=tr('このブラウザから1曲につき1回（取り消し不可）','One like per browser per track; cannot be undone');
      v.plays.textContent=tr('再生','Plays')+' '+(g.counts.play??'—');
      v.downloads.textContent=tr('DL','Downloads')+' '+(g.counts.download??'—');
      v.status.textContent=g.error?tr('集計サービスに接続できません。','Statistics unavailable.'):g.sent?tr('送信済み・累計への反映には時間がかかります。','Sent; totals update later.'):tr('全訪問者の参考集計・反映に時間がかかります。','Approximate shared totals; delayed updates.');
    }
  }
  async function readCount(g,kind){
    try{
      const res=await fetch(statsURL(kind,g.id),{credentials:'omit',cache:'no-store'});
      if(!res.ok)throw Error(String(res.status));
      const obj=await res.json(),raw=String(obj.count??'');
      if(!/^\d[\d,.\s]*$/.test(raw))throw Error('count');
      const num=Number(raw.replace(/[^0-9]/g,''));
      if(!Number.isSafeInteger(num)||num<0)throw Error('count');
      g.counts[kind]=num.toLocaleString(en()?'en-US':'ja-JP');
    }catch(e){g.counts[kind]=null;}
    render(g);
  }
  function refresh(g,force=false){
    if(loaded.has(g.id)&&!force)return;
    loaded.add(g.id);
    ['like','play','download'].forEach(kind=>readCount(g,kind));
  }
  // Load an official tracking pixel only after an actual user action.
  // A successful pixel load means the request was sent, not that it was counted.
  function send(g,kind){
    return new Promise((resolve,reject)=>{
      const img=new Image();
      const timer=setTimeout(()=>{img.onload=img.onerror=null;reject(Error('timeout'));},8000);
      function done(ok){clearTimeout(timer);img.onload=img.onerror=null;ok?resolve():reject(Error('network'));}
      img.onload=()=>done(true);img.onerror=()=>done(false);
      const q=new URLSearchParams({p:eventName(kind,g.id),t:'Music '+kind+': '+g.title,e:'true',rnd:String(Date.now())});
      img.referrerPolicy='strict-origin-when-cross-origin';
      img.src=base+'/count?'+q.toString();
    });
  }
  async function like(g){
    if(liked(g.id)||pending.has(g.id))return;
    pending.add(g.id);g.error=false;render(g);
    try{await send(g,'like');save(g.id);g.sent=true;refresh(g,true);}
    catch(e){g.error=true;}
    finally{pending.delete(g.id);render(g);}
  }
  function countActivity(g,kind){
    send(g,kind).then(()=>{g.sent=true;refresh(g,true);}).catch(()=>{g.error=true;render(g);});
  }
  for(const card of cards){
    const id=card.dataset.trackId;
    if(!/^cval-[a-z0-9-]+$/.test(id))continue;
    let g=groups.get(id);
    if(!g){g={id,title:titleOf(card),views:[],counts:{},error:false,sent:false};groups.set(id,g);}
    const panel=el('div','cval-music-stats');
    const line=el('div','cval-music-stats-line');
    const button=el('button','cval-like');button.type='button';
    const plays=el('span','cval-stat-count'),downloads=el('span','cval-stat-count');
    const status=el('small','cval-stat-status');
    status.setAttribute('role','status');
    line.append(button,plays,downloads);panel.append(line,status);
    const body=card.querySelector('.track-body');
    if(body){body.prepend(panel);card.addEventListener('toggle',()=>{if(card.open)refresh(g);});if(card.open)refresh(g);}
    else{const heading=card.querySelector('h3');if(heading)heading.after(panel);else card.prepend(panel);}
    g.views.push({button,plays,downloads,status});render(g);
    button.addEventListener('click',()=>like(g));
    for(const audio of card.querySelectorAll('audio')){
      audio.addEventListener('playing',()=>{if(played.has(id))return;played.add(id);countActivity(g,'play');});
      audio.addEventListener('ended',()=>played.delete(id));
    }
    for(const link of card.querySelectorAll('a[download]')){
      link.addEventListener('click',()=>{const now=Date.now();if(now-(downloadClicks.get(id)||0)<1500)return;downloadClicks.set(id,now);countActivity(g,'download');});
    }
    if(!body){
      if('IntersectionObserver' in window){const obs=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){refresh(g);obs.disconnect();}},{rootMargin:'100px'});obs.observe(panel);}
      else refresh(g);
    }
  }
  window.addEventListener('storage',e=>{if(e.key?.startsWith(prefix)){const g=groups.get(e.key.slice(prefix.length));if(g)render(g);}});
  new MutationObserver(()=>groups.forEach(render)).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
