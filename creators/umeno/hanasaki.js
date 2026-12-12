(()=>{'use strict';
const KEY='cval.hanasaki.v1',DAY=86400000,day=()=>Math.floor((Date.now()+9*3600000)/DAY);
const songs=['笑顔のふりかけ','やさしい日','カレバナ','魔法のスパイス','メルヘンチックが足りてないわ','ユートピア','Fuzzy','echo','ハローをありがとう','笑顔のバトン','晴レ予報','ブラックコーヒー','タイムスリップ','最寄駅','笑顔のファンファーレ'];
// Daily rotation starts 2026-12-03 (JST). Only add audio supplied for authorized site playback.
const rotationStart=Date.UTC(2026,11,3)/DAY;
const todaySong=d=>((d-rotationStart)%songs.length+songs.length)%songs.length;
const spotifyTracks=[
  '6vRCiPkhSJji5D7Cm2BonM','54qKpvchwcH4nI3oPcwoVa','4E46T2karcT2fVdSNQL1ff',
  '6t6Br1ziFpGTcwyELqgDsB','4j9CJSFakcmv0PtHovIluT','39okuioKQN7FkiKCekQOJM',
  '1H7vxQVyee3BBdGFllS7aj','3rMVUOCv7lZaSvHH38FDyb','6mmnruoK9VOO0TqzkezAvM',
  '0SsEU7cV8WOhqk86phIjX6','4pip0oMzOZCS4XHKUy7nut',
  '3eixal8l4yihgJoBnrMDv3','2pe8rlIJl7N0z2wnvLSpnq','4Lv3AS2HwMDcurrv7RhpPV',
  '13N2EbbkPlrRpysxpBir0C'
];
const spotifyUrl=index=>'https://open.spotify.com/track/'+spotifyTracks[index];
const colors=['#f3a3bb','#fff6e5','#d98eac','#f4b482','#e4b9ec','#e6d5a5','#bda3d8','#b7c9e6','#f8ccd7','#f08c9f','#fff0cc','#aa6c91','#e9c5a8','#e4b1cf','#eead8d'];
const BLOOM=15, PREVIEW_SECONDS=29, CREDIT='cval.hanasaki.listened.', POWDER='cval.hanasaki.powder';
let storageOK=true;
function load(){
  try {
    const s=JSON.parse(localStorage.getItem(KEY));
    if(s&&Number.isFinite(s.visits)&&Number.isFinite(s.streak))return s;
  } catch(e){storageOK=false}
  return {visits:0,streak:0,lastVisit:null};
}
let s=load();
const listened=new Set();
let powderDay=null;
function readPowder(){
  try{const value=localStorage.getItem(POWDER);if(value!==null)powderDay=Number(value)}catch(e){storageOK=false}
}
function unlockPowder(d){
  powderDay=d;
  try{localStorage.setItem(POWDER,String(d))}catch(e){storageOK=false}
}
readPowder();
function readCredits(){
  try {
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key?.startsWith(CREDIT)){
        const d=Number(key.slice(CREDIT.length));
        if(Number.isInteger(d)&&localStorage.getItem(key)==='1')listened.add(d);
      }
    }
  } catch(e){storageOK=false}
}
function credit(d){
  if(listened.has(d))return;
  listened.add(d);
  try{localStorage.setItem(CREDIT+d,'1')}catch(e){storageOK=false}
}
function growth(){
  const counts=songs.map(()=>0);
  for(const d of listened) {
    const index=todaySong(d);
    counts[index]=Math.min(BLOOM,counts[index]+1);
  }
  return counts;
}
function visit(d){
  if(s.lastVisit===d)return;
  s.streak=s.lastVisit===d-1?s.streak+1:1;
  s.visits++;
  s.lastVisit=d;
  try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){storageOK=false}
}
readCredits();
const style=document.createElement('style');style.textContent=
'.hg-launch{width:100%;min-height:78px;display:flex;align-items:center;gap:10px;padding:5px 12px;margin-top:10px;text-align:left;border:1px solid #ffdab878;border-radius:14px;color:#fff5ec;background:linear-gradient(115deg,#471739ed,#75445be8);box-shadow:0 8px 22px #31102825}.hg-launch svg{width:66px;height:72px;flex:none}.hg-copy{flex:1;min-width:0;line-height:1.35}.hg-copy strong{display:block;color:#ffe4b6;font-size:1rem}.hg-copy small{display:block;color:#f5cfdb;font-size:.72rem}.hg-copy b{font:700 1.3rem Georgia,serif;color:#ffdfa5}.hg-arrow{color:#ffe0ad}.hg-launch:hover{border-color:#ffdfa5}#hg-dialog{width:min(94vw,520px);max-height:90vh;max-height:90dvh;padding:0;border:1px solid #d5a8bb;border-radius:18px;background:#fff9f3;color:#58374a;overflow:auto;box-shadow:0 18px 70px #30132488}#hg-dialog::backdrop{background:#301528bc;backdrop-filter:blur(3px)}.hg-wrap{padding:16px}.hg-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.hg-head h2{margin:0;padding:0;border:0;color:#783e58}.hg-close{width:42px;height:42px;border-radius:50%;background:#fff;border:1px solid #d8bac5;color:#763d59}.hg-kicker{color:#a06c80;font-size:.68rem;letter-spacing:.15em}.hg-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:12px 0}.hg-stat{background:#f5e7e7;border-radius:9px;text-align:center;padding:6px 2px;font-size:.72rem}.hg-stat b{display:block;font-size:1.35rem;color:#7d4760}.hg-scene{position:relative;height:208px;display:grid;place-items:center;overflow:hidden;border-radius:14px;background:linear-gradient(#e7e8f1,#f8e3d0 70%,#d3d8b7 70%)}.hg-scene svg{height:200px;width:100%}.hg-scene-label{position:absolute;top:8px;left:10px;border-radius:6px;background:#fff8ebc9;padding:2px 7px;font-size:.74rem}.hg-meter{background:#eadce0;height:9px;border-radius:20px;overflow:hidden;margin:7px 0}.hg-meter i{display:block;height:100%;background:linear-gradient(90deg,#c57c9d,#e9b789);transition:width .2s}.hg-note{font-size:.76rem;color:#826373;line-height:1.55}.hg-actions{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0}.hg-action{min-height:44px;flex:1;border-radius:9px;border:1px solid #c68fa5;background:#8a4364;color:white;padding:8px 12px;font-weight:700}.hg-action:disabled{opacity:.5;cursor:default}.hg-select{width:100%;padding:8px;border:1px solid #dbbac7;border-radius:8px;background:#fff;color:#713b56;font:inherit}.hg-collection{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}.hg-flower{background:#f5e8e7;padding:6px 4px;border-radius:8px;text-align:center;font-size:.68rem;overflow-wrap:anywhere}.hg-flower svg{display:block;width:40px;height:40px;margin:auto}.hg-flower.locked{opacity:.45}.hg-flower.locked svg{filter:grayscale(1)}.hg-gold{color:#92651f;font-weight:700}.hg-scene .hg-petal{animation:hg-fall 4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes hg-fall{from{transform:translate(0,-18px) rotate(0);opacity:0}30%{opacity:1}to{transform:translate(20px,62px) rotate(75deg);opacity:0}}@media(prefers-reduced-motion:reduce){.hg-petal{animation:none!important}}';style.textContent+=".real-stage .hg-launch{display:flex;align-items:center;width:fit-content;max-width:100%;min-height:48px;gap:8px;padding:4px 9px;margin:10px 0 0;border-radius:9px;box-shadow:none}.real-stage .hg-launch svg{width:40px;height:40px;flex:none}.hg-copy{display:block;flex:0 1 auto;min-width:0;line-height:1.3}.hg-line{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.hg-copy strong{display:inline;font-size:.88rem;line-height:1.3;white-space:nowrap}.hg-visit{white-space:nowrap;font-size:.79rem;color:#ffe5cb}.hg-copy b{font-size:1rem}.hg-copy small{display:block;font-size:.68rem;line-height:1.4;white-space:normal}.hg-arrow{flex:none;font-size:1rem;margin-left:2px}.real-stage .hero-inner>.hg-launch{grid-column:1/-1;grid-row:2;justify-self:start;margin:0}.real-stage .hero-inner:has(>.hg-launch){row-gap:8px}@media(max-width:760px){.real-stage .hero-inner>.hg-launch{width:100%;min-height:48px;gap:7px;padding:4px 9px;justify-content:flex-start}.real-stage .hero-inner>.hg-launch .hg-copy{flex:1}.hg-line{gap:3px 9px}.hg-copy strong{font-size:.83rem}.hg-visit{font-size:.75rem}.hg-copy small{font-size:.65rem}}";style.textContent+='.hg-daily{margin:10px 0;padding:10px 12px;border:1px solid #e4c5d0;border-radius:10px;background:#fff}.hg-daily strong{display:block;color:#783e58;font-size:1.12rem}.hg-daily a{display:inline-block;margin-top:5px;font-size:.8rem;text-decoration:underline}.hg-daily small{display:block;color:#826373;font-size:.74rem}';style.textContent+=".hg-scene #hg-tree{position:absolute;left:34%;right:0;bottom:0;height:200px}.hg-scene #hg-tree svg{width:100%;height:100%}.hg-mascot{position:absolute;left:3%;bottom:8px;display:flex;flex-direction:column;align-items:center;width:34%;max-width:130px;text-decoration:none;z-index:3;border-radius:10px;padding:3px;line-height:1.2}.hg-scene .hg-mascot svg{width:100%;height:110px;display:block}.hg-mascot span{display:inline-block;font-size:clamp(.65rem,2.5vw,.78rem);padding:6px 7px;border-radius:999px;color:#fff5e5;background:#8b4868;white-space:nowrap;font-weight:700}.hg-mascot:focus-visible{outline:3px solid #b47896}.hg-mascot:hover svg{transform:rotate(-3deg)}#hg-sparkles{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:4}.hg-spark{position:absolute;left:32%;top:54%;width:6px;height:6px;background:#ffe5a1;border-radius:50%;box-shadow:0 0 8px 2px #fff5c6;animation:hg-sprinkle 1.2s ease-out both;animation-delay:var(--delay)}.hg-spark:nth-child(3n){background:#ff9ec2;width:8px;height:5px;border-radius:55% 45%}@keyframes hg-sprinkle{0%{opacity:0;transform:translate(0,0) scale(.5)}18%{opacity:1}50%{transform:translate(var(--dx),var(--dy)) scale(1)}100%{transform:translate(var(--dx2),var(--dy2)) scale(.3);opacity:0}}.hg-mascot.hg-throw svg{animation:hg-throw .65s ease-in-out}@keyframes hg-throw{0%,100%{transform:rotate(0)}35%{transform:rotate(-10deg) translateY(-4px)}65%{transform:rotate(7deg)}}@media(prefers-reduced-motion:reduce){.hg-spark,.hg-mascot.hg-throw svg{animation:none!important}.hg-spark{display:none}}";style.textContent+='.hg-mascot{border:0;background:transparent;color:inherit;pointer-events:none}#hg-powder[hidden]{display:none}#hg-volume-note{font-size:.83rem}';style.textContent += '.hg-music-actions{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.hg-music-actions button,.hg-music-actions a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin:0;padding:6px 12px;border-radius:8px;font-size:.9rem;font-weight:650;text-decoration:none}.hg-music-actions button{border:1px solid #d8bac5;background:#f5e7ed;color:#68354d}#hg-listen{background:#8a4364;border-color:#8a4364;color:#fff}.hg-player iframe{display:block;width:100%!important;height:152px!important;margin:8px 0;border:0;border-radius:12px}.hg-player.hg-player-large iframe{height:352px!important}.hg-player p{text-align:left;font-size:.83rem}#hg-daily-title{color:#783e58;text-decoration:underline;text-underline-offset:3px}@media(max-width:480px){#hg-dialog{width:min(calc(100% - 12px),520px)}#hg-dialog .hg-wrap{padding:10px}#hg-dialog .hg-daily{padding:8px}.hg-scene{height:154px}.hg-scene #hg-tree{height:150px}}';document.head.append(style);
const en=()=>document.documentElement.lang==='en',tr=(j,e)=>en()?e:j;
const flower=(x,y,c,scale=1)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+[0,72,144,216,288].map(a=>'<ellipse cy="-9" rx="7" ry="10" transform="rotate('+a+')" fill="'+c+'"/>').join('')+'<circle r="5" fill="#e7bd70"/><circle r="1.5" fill="#fff4d4"/></g>';
function treeSVG(t,mini=false){const g=t.growth,scale=g===0?.17:Math.min(1,.3+g/21),points=[[-43,-67],[-20,-105],[3,-88],[39,-91],[54,-58],[-23,-68],[24,-59],[-6,-121],[-55,-88],[40,-115],[8,-64],[-30,-39]];let art='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 176" aria-hidden="true"><ellipse cx="80" cy="161" rx="37" ry="6" fill="#75565a" opacity=".2"/><path d="M49 135L56 160H104L111 135Z" fill="#b37a72" stroke="#dca698"/><ellipse cx="80" cy="135" rx="31" ry="7" fill="#76554b"/>';
if(g===0)art+='<ellipse cx="80" cy="133" rx="6" ry="3" fill="#e5c18d"/>';
else{art+='<g transform="translate(80 135) scale('+scale+')"><path d="M0 0Q-8 -45 0 -92M-3 -35Q-25 -43 -43 -67M0 -53Q22 -72 39 -91M0 -79L-20 -105M0 -90L-6 -121M28 -74L54 -58M-21 -55L-55 -88M30 -82L40 -115" fill="none" stroke="#936c58" stroke-width="5" stroke-linecap="round"/>';
const count=Math.min(12,Math.ceil(g*12/BLOOM));for(let i=0;i<count;i++){const [x,y]=points[i];art+=g>=4?flower(x,y,colors[t.seed],g>=BLOOM?.95:.37+g/30):'<ellipse cx="'+x+'" cy="'+y+'" rx="9" ry="5" fill="#8aa678" transform="rotate(-28 '+x+' '+y+')"/>'}art+='</g>'}
if(g===BLOOM&&!mini)for(let i=0;i<4;i++)art+='<ellipse class="hg-petal" style="animation-delay:'+(-i)+'s" cx="'+(28+i*31)+'" cy="'+(35+i%2*19)+'" rx="3" ry="5" fill="'+colors[t.seed]+'"/>';return art+'</svg>'}
const launch=document.createElement('button');launch.type='button';launch.className='hg-launch';launch.id='hanasaki-launch';launch.setAttribute('aria-haspopup','dialog');const hero=document.querySelector('.real-stage .hero-inner'),copy=hero&&hero.querySelector('.hero-copy');if(!hero||!copy)return;const compact=matchMedia('(max-width:760px)');function placeLaunch(){(compact.matches?hero:copy).append(launch)}placeLaunch();if(compact.addEventListener)compact.addEventListener('change',placeLaunch);else compact.addListener(placeLaunch);
const dlg=document.createElement('dialog');dlg.id='hg-dialog';dlg.setAttribute('aria-labelledby','hg-title');dlg.innerHTML='<div class="hg-wrap"><div class="hg-head"><div><div class="hg-kicker">HANASAKI UMECHAN</div><h2 id="hg-title">花咲うめちゃん</h2></div><button type="button" class="hg-close" aria-label="Close">×</button></div><div id="hg-stats" class="hg-stats"></div><div class="hg-scene"><div id="hg-tree"></div><div id="hg-mascot" class="hg-mascot" aria-hidden="true"><svg viewBox="0 0 100 112" aria-hidden="true"><ellipse cx="49" cy="106" rx="31" ry="5" fill="#865a64" opacity=".19"/><path d="M27 87L22 106H40L44 88M57 88L63 106H80L71 87" fill="#89546c"/><path d="M22 94Q22 70 37 53L64 54Q78 71 80 94Z" fill="#c57995" stroke="#9b5974" stroke-width="1.5"/><path d="M39 55L56 77L66 55M27 81H74" stroke="#fce5c9" stroke-width="6" fill="none"/><path d="M64 59Q80 58 93 43L98 53Q88 70 71 77" fill="#e9a9b9"/><circle cx="94" cy="46" r="6" fill="#f4cfb7"/><path d="M29 60Q12 64 13 85L28 85L37 70" fill="#e9a9b9"/><path d="M13 73Q20 66 29 73L34 90H8Z" fill="#e1bd8c" stroke="#a17b56"/><circle cx="49" cy="32" r="28" fill="#523040"/><circle cx="50" cy="36" r="23" fill="#f8d6bf"/><path d="M27 30Q22 7 48 6Q77 6 74 36Q58 33 47 19Q40 30 27 30Z" fill="#523040"/><circle cx="41" cy="37" r="2" fill="#523040"/><circle cx="60" cy="37" r="2" fill="#523040"/><path d="M46 46Q50 50 55 46" stroke="#ad6074" stroke-width="1.8" stroke-linecap="round" fill="none"/><ellipse cx="35" cy="43" rx="4" ry="2" fill="#eea4a7"/><ellipse cx="65" cy="43" rx="4" ry="2" fill="#eea4a7"/><g transform="translate(72 16)"><ellipse cy="-7" rx="5" ry="7" transform="rotate(0)" fill="#f4a1b9"/><ellipse cy="-7" rx="5" ry="7" transform="rotate(72)" fill="#f4a1b9"/><ellipse cy="-7" rx="5" ry="7" transform="rotate(144)" fill="#f4a1b9"/><ellipse cy="-7" rx="5" ry="7" transform="rotate(216)" fill="#f4a1b9"/><ellipse cy="-7" rx="5" ry="7" transform="rotate(288)" fill="#f4a1b9"/><circle r="4" fill="#eec67c"/></g></svg></div><div id="hg-sparkles" aria-hidden="true"></div><span class="hg-scene-label" id="hg-health"></span></div><p id="hg-status" role="status"></p><div class="hg-actions"><button id="hg-powder" class="hg-action" type="button" hidden></button></div><div class="hg-meter"><i id="hg-meter"></i></div><div id="hg-progress"></div><div class="hg-daily"><small id="hg-daily-label"></small><strong><a id="hg-daily-title" target="_blank" rel="noopener noreferrer"></a></strong><div class="hg-music-actions"><button id="hg-listen" type="button" aria-controls="hg-player" aria-expanded="false" aria-describedby="hg-theme hg-volume-note"></button></div><p id="hg-theme" class="hg-note"></p><p id="hg-volume-note" class="hg-note"></p><div id="hg-player" class="hg-player" hidden><div id="hg-embed"></div><div class="hg-music-actions"><button id="hg-preview-size" type="button" aria-expanded="false" aria-controls="hg-embed"></button><button id="hg-preview-close" type="button"></button></div><p id="hg-player-help" class="hg-note"></p><p class="hg-note"><a id="hg-spotify-primary" target="_blank" rel="noopener noreferrer"></a></p></div><small id="hg-tomorrow"></small></div><p id="hg-guide" class="hg-note"></p><h3 id="hg-collection-title"></h3><div id="hg-collection" class="hg-collection"></div><p id="hg-awards" class="hg-gold"></p><p id="hg-storage" class="hg-note"></p></div>';document.body.append(dlg);
const $=id=>document.getElementById(id);
const preview=$('hg-player'),embed=$('hg-embed'),size=$('hg-preview-size');
let controller=null, spotifyReady, embedIndex=null, requestedPlay=false, ready=false;
let playerTimer=null;
let request=0, seconds=0, sample=null, cursor=null, sessionDay=null, playerFailed=false, playing=false;
function destroyPlayer(){
  request++;
  clearTimeout(playerTimer);
  if(controller){try{controller.destroy()}catch(e){}}
  controller=null;
  embed.replaceChildren();
  embedIndex=null;
  ready=false;
  requestedPlay=false;
  sample=null;
  cursor=null;
  seconds=0;
  playing=false;
}
function closePreview(){
  destroyPlayer();
  preview.hidden=true;
  $('hg-listen').setAttribute('aria-expanded','false');
  preview.classList.remove('hg-player-large');
  size.setAttribute('aria-expanded','false');
}
function renderMusic(index){
  const title=songs[index],link=$('hg-daily-title');
  link.textContent=title;
  link.href=spotifyUrl(index);
  const spotify=$('hg-spotify-primary');
  spotify.href=link.href;
  spotify.textContent=tr('Spotify本体で開く（別画面）','Open in Spotify (separate screen)');
  $('hg-listen').textContent=playerFailed?tr('再試行','Retry'):tr('今日の曲を聴く','Listen to today’s song');
  link.setAttribute('aria-label',tr(title+'をSpotifyで開く','Open '+title+' on Spotify'));
  size.textContent=preview.classList.contains('hg-player-large')?tr('小さくする','Make smaller'):tr('大きくする','Expand');
  $('hg-preview-close').textContent=tr('閉じる','Close player');
  $('hg-player-help').textContent=playerFailed
    ?tr('小窓を読み込めませんでした。「再試行」を押してください。Spotify本体でも聴けますが、育成には小窓での再生が必要です。','Player failed to load. Tap Retry. Growth requires playback in the mini player.')
    :playing?'':!ready?tr('Spotifyを読み込み中…','Loading Spotify…'):tr('表示されたSpotifyプレーヤーの▶で再生できます。','Use play on the visible Spotify player.');
}
function loadSpotify(){
  if(!spotifyReady)spotifyReady=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://open.spotify.com/embed/iframe-api/v1';
    script.async=true;
    const timeout=setTimeout(()=>{script.remove();reject()},15000);
    script.onerror=()=>{clearTimeout(timeout);script.remove();reject()};
    window.onSpotifyIframeApiReady=api=>{clearTimeout(timeout);resolve(api)};
    document.head.append(script);
  }).catch(error=>{spotifyReady=null;throw error});
  return spotifyReady;
}
function preparePlayer(index){
  if(embedIndex===index)return;
  destroyPlayer();
  embedIndex=index;playerFailed=false;
  const token=request,uri='spotify:track:'+spotifyTracks[index];
  embed.style.minHeight='152px';
  const fail=()=>{if(token!==request||ready)return;clearTimeout(playerTimer);playerFailed=true;embedIndex=null;embed.replaceChildren();embed.style.minHeight='0';renderMusic(index)};
  playerTimer=setTimeout(fail,20000);
  loadSpotify().then(api=>{
    if(token!==request||playerFailed)return;
    const target=document.createElement('div');
    embed.append(target);
    api.createController(target,{uri,width:'100%',height:152},player=>{
      if(token!==request||playerFailed){player.destroy();return}
      controller=player;
      player.addListener('ready',()=>{
        if(token!==request)return;
        if(playerFailed)return;
        clearTimeout(playerTimer);
        ready=true;
        renderMusic(index);
        if(requestedPlay){try{player.play()}catch(e){}}
      });
      player.addListener('playback_update',event=>{
        if(token!==request)return;
        updatePlayback(index,uri,event.data);
      });
    });
  }).catch(fail);
}
size.onclick=()=>{
  const expanded=preview.classList.toggle('hg-player-large');
  size.setAttribute('aria-expanded',String(expanded));
  renderMusic(todaySong(day()));
};
$('hg-preview-close').onclick=()=>{closePreview();renderProgress();$('hg-listen').focus()};
function render(){
  const d=day();visit(d);
  if(sessionDay!==d){sessionDay=d;seconds=0;sample=null;closePreview()}
  const idx=todaySong(d),counts=growth(),tree={seed:idx,growth:counts[idx]};
  const full=tree.growth===BLOOM,done=listened.has(d),canScatter=powderDay===d&&!done&&!full,bloomed=counts.filter(n=>n===BLOOM).length;
  launch.innerHTML=treeSVG(tree,true).replace('viewBox="0 0 160 176"',tree.growth===0?'viewBox="36 110 88 62"':'viewBox="0 0 160 176"')+'<span class="hg-copy"><span class="hg-line"><strong>'+tr('花咲うめちゃん','Hanasaki Umechan')+'</strong><span class="hg-visit">'+tr('訪問','Visit day ')+' <b>'+s.visits+'</b>'+tr('日目','')+'</span></span><small>'+tr('連続 '+s.streak+'日 ／ 開花 '+tree.growth+'/'+BLOOM,'Streak '+s.streak+' · bloom '+tree.growth+'/'+BLOOM)+' · '+(done?tr('本日完了','Done today'):tr('今日のお世話','Daily care'))+'</small></span><span class="hg-arrow" aria-hidden="true">›</span>';
  $('hg-title').textContent=tr('花咲うめちゃん','Hanasaki Umechan');
  $('hg-stats').innerHTML=[[s.visits,tr('累計訪問','Visit days')],[s.streak,tr('連続訪問','Streak')],[tree.growth+'/'+BLOOM,tr('今日の曲の開花','Today’s bloom')]].map(([n,l])=>'<div class="hg-stat"><b>'+n+'</b>'+l+'</div>').join('');
  $('hg-tree').innerHTML=treeSVG(tree);
  $('hg-health').textContent=full?tr('満開・図鑑に追加済み','In full bloom · collected'):tree.growth>=11?tr('花盛り','Flowering'):tree.growth>=4?tr('咲き始め','First blooms'):tree.growth?tr('芽吹き','Sprouting'):tr('種','Seed');
  $('hg-status').textContent=full?tr('「'+songs[idx]+'」の梅が満開です。','“'+songs[idx]+'” is in full bloom.'):done?tr('今日の曲で梅が育ちました！','Today’s song helped the plum grow!'):canScatter?tr('魔法の粉が手に入りました！','You earned magic flower dust!'):tr('今日の曲を聴いて、魔法の粉を手に入れよう。','Listen to today’s song to earn magic flower dust.');
  renderProgress();
  $('hg-daily-label').textContent=tr('今日の梅ちゃんオリジナル曲','Today’s Umeno original song');
  renderMusic(idx);
  $('hg-powder').hidden=!canScatter;
  $('hg-powder').textContent=tr('魔法の粉をまく','Scatter magic flower dust');
  $('hg-volume-note').textContent=tr('ボタンを押すと曲が流れます。音を出したくない場合は、音量を下げてからボタンを押してください。','Pressing the button plays music. If you prefer no sound, turn down the volume before pressing it.');
  $('hg-tomorrow').textContent=tr('明日の曲：','Tomorrow: ')+songs[todaySong(d+1)];
  $('hg-theme').textContent=tr('今日の曲を約29秒聴くと、魔法の粉がゲットできます！','Listen to about 29 seconds of today’s song to earn magic flower dust!');
  $('hg-guide').textContent=tr('今日の曲のSpotify試聴を約29秒聴き、魔法の粉をまくと、その曲の梅が1段階育ちます。日本時間で1日1回。15回で満開です。お休みしても育成の続きから再開できます。','Listen to about 29 seconds of today’s Spotify preview and scatter the dust to grow its plum once per day (JST). It blooms after 15 listening days. Progress carries over.');
  $('hg-collection-title').textContent=tr('花図鑑・私の梅園','Flower collection & garden')+' '+bloomed+' / '+songs.length;
  $('hg-collection').innerHTML=songs.map((v,i)=>{
    const n=counts[i];
    const art=n>=4?flower(30,30,colors[i],.55+n/20):'<ellipse cx="30" cy="30" rx="8" ry="5" fill="'+(n?'#8aa678':'#e5c18d')+'"/>';
    return '<div class="hg-flower'+(n?'':' locked')+'"><svg viewBox="0 0 60 60" aria-hidden="true">'+art+'</svg>'+v+'<br>'+n+' / '+BLOOM+(n===BLOOM?tr(' · 満開',' · Bloomed'):'')+'</div>';
  }).join('');
  $('hg-awards').textContent=tr('満開の梅 ','Bloomed plums ')+bloomed+tr(' 種類','')+(s.visits>=100?tr('　✦ 100日記念花',' · 100-day flower'):'')+(s.visits>=365?tr('　✦ 365日記念花',' · 365-day flower'):'')+(bloomed===songs.length?tr('　✦ 黄金の梅',' · Golden plum'):'');
  $('hg-storage').textContent=storageOK?tr('記録はこのブラウザに保存します。端末変更・データ消去で失われることがあります。','Saved in this browser. Changing devices or clearing site data may erase records.'):tr('保存できない環境です。閉じると記録が失われる可能性があります。','Storage unavailable; progress may be lost.');
}
function renderProgress(){
  const progress=(listened.has(sessionDay)||powderDay===sessionDay)?PREVIEW_SECONDS:seconds;
  $('hg-meter').style.width=(progress/PREVIEW_SECONDS*100)+'%';
  $('hg-progress').textContent=tr('今日の再生 ','Playback today ')+Math.floor(progress)+' / '+PREVIEW_SECONDS+' '+tr('秒','sec');
}
let sparkleTimeout=null;
function sprinkle(){const box=$('hg-sparkles'),mascot=$('hg-mascot');if(sparkleTimeout!==null)clearTimeout(sparkleTimeout);box.replaceChildren();mascot.classList.remove('hg-throw');void mascot.offsetWidth;mascot.classList.add('hg-throw');const w=box.clientWidth,h=box.clientHeight;for(let i=0;i<24;i++){const p=document.createElement('i'),x=w*(.20+Math.random()*.43),y=-h*(.16+Math.random()*.43);p.className='hg-spark';p.style.setProperty('--dx',x*.7+'px');p.style.setProperty('--dy',y+'px');p.style.setProperty('--dx2',x+'px');p.style.setProperty('--dy2',y+h*.48+'px');p.style.setProperty('--delay',i*.022+'s');box.append(p)}sparkleTimeout=setTimeout(()=>{box.replaceChildren();mascot.classList.remove('hg-throw');sparkleTimeout=null},1800)}

function playbackDelta(previous,current){
  if(!previous)return 0;
  const elapsed=current.wall-previous.wall,moved=current.media-previous.media;
  if(elapsed<=0||elapsed>5000||moved<=0||moved>elapsed+180)return 0;
  return moved/1000;
}
function updatePlayback(index,uri,state){
  const d=day();
  if(!dlg.open||preview.hidden||document.hidden||d!==sessionDay||todaySong(d)!==index||
    (state?.playingURI&&state.playingURI!==uri)||!Number.isFinite(state?.position)){
    sample=null;
    return;
  }
  const active=state.isPaused===false&&!state.isBuffering;
  if(playing!==active){playing=active;renderMusic(index)}
  if(listened.has(d)||powderDay===d||growth()[index]===BLOOM)return;
  const next={wall:performance.now(),media:state.position};
  if(cursor!==null&&next.media+350<cursor)seconds=0;
  cursor=next.media;
  // The final Spotify event can report the clip endpoint and pause together.
  const advanced=state.isBuffering?0:playbackDelta(sample,next);
  seconds=Math.min(PREVIEW_SECONDS,seconds+advanced);
  sample=active?next:null;
  // Spotify can stop reporting positions just before the end of its short preview.
  if(seconds>=PREVIEW_SECONDS-1&&next.media>=(PREVIEW_SECONDS-1)*1000){
    unlockPowder(d);sample=null;render();
  }
  else renderProgress();
}
$('hg-powder').onclick=()=>{
  const d=day();
  readCredits();
  if(powderDay!==d||listened.has(d)||growth()[todaySong(d)]===BLOOM){render();return}
  credit(d);
  render();
  sprinkle();
};
$('hg-listen').onclick=()=>{
  render();
  const index=todaySong(day());
  preview.hidden=false;
  preparePlayer(index);
  $('hg-listen').setAttribute('aria-expanded','true');
  requestedPlay=true;
  if(ready&&controller)controller.play();
  renderMusic(index);
};
launch.onclick=()=>{
  render();
  if(!dlg.open)dlg.showModal();
};
document.querySelectorAll('[data-hg-open]').forEach(el=>el.addEventListener('click',()=>launch.click()));
dlg.querySelector('.hg-close').onclick=()=>dlg.close();
dlg.addEventListener('close',()=>{closePreview();launch.focus()});
document.addEventListener('visibilitychange',()=>{sample=null;if(!document.hidden)render()});
window.addEventListener('storage',e=>{
  if(e.key?.startsWith(CREDIT)){readCredits();render()}
  else if(e.key===POWDER){readPowder();render()}
  else if(e.key===KEY){s=load();render()}
});
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
setInterval(()=>{if(!document.hidden&&day()!==sessionDay){render();if(dlg.open)preparePlayer(todaySong(day()))}},15000);
render();
})();