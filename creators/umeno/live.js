(()=>{
'use strict';
const $=s=>document.querySelector(s), header=$('.real-stage'), songs=$('#songs'), releases=[...songs.querySelectorAll('.original-release')];
const en=()=>document.documentElement.lang==='en', t=(ja,eng)=>en()?eng:ja;
const make=(tag,cls,parent,txt='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;parent.append(e);return e};
const ext=(parent,url,label)=>{if(!/^https:\/\//.test(url))return; const a=make('a','',parent,label+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer'};
const covers={
 ce4SaAXE:['221/v4/3f/cd/8f/3fcd8f19-c9a4-8146-8264-31b0694a42b4/4550709805735_cover.png',1402210,'晴れの日のお祝いに、笑顔を贈りたいときに。2025年のシングル。','A 2025 single for celebrating a special day.'],
 XUM8ynSq:['211/v4/b1/ef/93/b1ef93de-bdc5-3a7f-4543-005fc53eeef5/0198448460521_cover.png',1187292,'コーヒーから始まり、時を越えて最寄駅へ。曲名をたどるだけでも小さな物語が浮かぶ3曲。','Coffee, time travel and the nearest station. Three titles that suggest a little story.'],
 UnxY6bev:['221/v4/51/4d/af/514daf9a-81f1-2b7a-5ba8-4019a5e7c6d7/0198448293563_cover.png',1173278,'新しい一日を始める朝に選びたい、天気予報を思わせるタイトルの一曲。','A weather-inspired title to start your morning.'],
 PbNPZ87z:['124/v4/30/cc/15/30cc15db-e2ab-b56c-2c2b-c3785326af83/859756357162_cover.png',713188,'笑顔を誰かに手渡すように。大切な人と一緒に聴きたい2020年のシングル。','A 2020 single to share with someone who makes you smile.'],
 d1XEsNDC:['123/v4/a2/4c/42/a24c4279-e495-0b16-49de-43e351974394/859755923818_cover.jpg',655935,'「Fuzzy」「echo」から「ハローをありがとう」へ。3曲続けて、言葉の響きの変化も楽しんで。','Listen for the changing sound of the words across Fuzzy, echo and the closing track.'],
 n0pTXfdt:['113/v4/32/c9/28/32c92849-f566-d5c6-5c21-82d6d273c371/859755898390_cover.jpg',652742,'魔法、メルヘン、ユートピア。想像が広がる3つのタイトルを集めた2019年の作品。','Magic, fairy tales and utopia meet in this three-song collection from 2019.'],
 q1sfMfHp:['113/v4/de/02/d9/de02d93c-91c0-b1bb-4d73-a0b18bb352df/859755829387_cover.jpg',643518,'須坂市役所のテーマソングにもなった表題曲と、「やさしい日」「カレバナ」を収録。','The theme song for Suzaka City Hall, paired with Yasashii Hi and Karebana.']
};
const shell=make('div','venue',header);
shell.innerHTML=`<div class="room-grid"><div class="scene"><div class="rays"></div><div class="bloom"></div></div>
<div class="live-dates"><aside class="slate"><b>NEXT LIVE</b><div class="gig"></div></aside><ul class="upcoming-gigs" hidden></ul></div></div>
<div class="housebar"><button class="start-show" aria-pressed="false">LIVE START</button><span data-ja="LIVE START で万博のライブ映像を音声付きで再生します。" data-en="LIVE START plays the Expo concert with sound."></span></div><div class="live-slot"></div>`;
const scene=$('.scene'),start=$('.start-show'),credit=$('.stage-credit');
const names=[['オリジナル曲','Songs'],['ライブ・MV','Live & MV'],['出演予定','Events'],['セトリ','Setlist'],['曲リスト','Repertoire'],['ラジオ','Radio'],['写真','Photos'],['グッズ','Shop'],['ゲーム','Games'],['プロフィール','About']];
const star=make('div','artist-spot',scene);
star.setAttribute('aria-hidden','true');
star.innerHTML='<div class="cone"></div><div class="performer"><video muted playsinline preload="none" src="Umeno-Guitar-v2.mp4"></video><small>AI</small></div>';
const clip=star.querySelector('video'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
clip.muted=true;
function perform(on){
 scene.classList.toggle('singing',on);
 if(!on){clip.pause();return}
 if(reduce.matches){if(!clip.readyState)clip.load();return}
 clip.currentTime=0;clip.play().catch(()=>{});
}
const bar=$('.housebar'), mode=make('button','stage-mode',bar),cd=make('button','stage-cd',bar);
const screen=make('div','expo-screen',scene),hint=make('div','expo-hint',shell);
screen.hidden=hint.hidden=true;
const message=make('span','',hint);
const playConcert=make('button','audio-retry',hint);
playConcert.onclick=()=>{
 if(yt&&typeof yt.playVideo==='function'){
 yt.unMute();if(yt.getVolume()===0)yt.setVolume(55);yt.playVideo();
 }else expo();
};
ext(hint,'https://www.youtube.com/watch?v=2ZRPjnm-LC8','YouTube');
const spotify=make('div','stage-spotify',shell);spotify.hidden=true;
const notice=make('div','',spotify),mount=make('div','',spotify);
const retry=make('button','audio-retry',spotify);
spotify.insertBefore(retry,mount);
let controller,ready=false,wanted=false,loading=false,yt,round=0,kind='',playing=false;
function modeLabel(){
 mode.textContent=kind==='songs'?t('■ 停止','■ Stop'):t('▶ オリジナル曲','▶ Songs');
 cd.textContent=t('CDショップ','CD shop');
 start.textContent=kind==='expo'?'LIVE END':'LIVE START';
 start.setAttribute('aria-pressed',String(kind==='expo'));
 mode.setAttribute('aria-pressed',String(kind==='songs'));
 retry.textContent=t('▶ 音を出す','▶ Play');
}
function quiet(){
 round++;kind='';live=false;wanted=playing=false;
 if(controller&&ready)controller.pause();
 spotify.hidden=true;perform(false);
 header.classList.remove('showtime','expo-on');
 screen.hidden=hint.hidden=true;
 if(yt){yt.destroy();yt=null}
 screen.replaceChildren();
 modeLabel();
}
function begin(type){
 quiet();
 document.querySelectorAll('.original-release details[open]').forEach(d=>d.open=false);
 album.replaceChildren();records.forEach(r=>r.btn.setAttribute('aria-pressed','false'));
 const mv=$('#mv iframe');if(mv&&!$('#mv').hidden)mv.src=mv.src;
 kind=type;live=true;header.classList.add('showtime');modeLabel();
}
function focusStage(){
 const rect=scene.getBoundingClientRect();
 if(rect.top<0||rect.bottom>innerHeight-160)scene.scrollIntoView({block:'start',behavior:'instant'});
}
function listen(){
 if(kind!=='songs')return;
 wanted=true;
 notice.textContent=t('音が出ないときは、下の曲名の横の ▶ を押してください。','If silent, press ▶ beside a song below.');
 if(ready){wanted=false;controller.play()}
 else prepare();
}
function prepare(){
 if(loading||controller)return;
 loading=true;
 const frame=make('iframe','',mount);
 frame.title='古舞梅乃 · Spotify';
 frame.style.cssText='width:100%;height:352px;border:0;border-radius:12px';
 frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
 frame.src='stage-spotify.html';
 const send=action=>frame.contentWindow?.postMessage({type:'umeno-stage-command',action},location.origin);
 controller={play:()=>send('play'),pause:()=>send('pause')};
 window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==frame.contentWindow)return;
 const d=e.data;if(d?.type!=='umeno-stage-status')return;
 if(d.status==='ready'){ready=true;loading=false;if(wanted&&kind==='songs')listen();return}
 if(d.status==='error'){notice.textContent=t('Spotifyを開けない場合は、CDショップで試聴できます。','Try the CD shop if Spotify is unavailable.');return}
 if(d.status==='playback'){
 if(kind!=='songs'){if(d.playing)controller.pause();return}
 if(playing!==d.playing)perform(d.playing);
 playing=d.playing;retry.hidden=playing;
 notice.textContent=playing?t('再生中 · Spotify','Playing · Spotify'):t('プレーヤーの ▶ で試聴できます。','Press play in the player.');
 }
 });
}
function originals(){
 begin('songs');spotify.hidden=false;retry.hidden=false;perform(true);focusStage();listen();
}
retry.onclick=listen;
mode.onclick=()=>kind==='songs'?quiet():originals();

function expo(){
 begin('expo');const tag=round;let started=false;
 screen.hidden=hint.hidden=false;header.classList.add('expo-on');
 const help=()=>{if(tag===round)message.textContent=t('音が出ないときは映像の ▶ と音量をご確認ください。','Use the play and volume controls in the video.')};
 playConcert.textContent=t('▶ 音声付きで再生','▶ Play with sound');
 playConcert.hidden=false;help();
 setTimeout(()=>{
 if(tag!==round||started)return;
 message.textContent=t('始まらないときは「音声付きで再生」を押すか、「オリジナル曲」で歌を聴けます。','Press Play with sound or choose Songs for a preview.');
 },6500);
 const frame=make('iframe','',screen);
 frame.title='古舞梅乃 · EXPO 2025 LIVE';
 frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
 frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.src='https://www.youtube-nocookie.com/embed/2ZRPjnm-LC8?autoplay=1&playsinline=1&enablejsapi=1&origin='+encodeURIComponent(location.origin);
 focusStage();
 function bind(){
 if(tag!==round)return;
 yt=new YT.Player(frame,{events:{
 onReady(e){if(tag!==round)return;const p=e.target;p.unMute();if(p.getVolume()===0)p.setVolume(55);if(p.getPlayerState()!==1)p.playVideo()},
 onAutoplayBlocked:help,
 onStateChange(e){if(tag!==round)return;
 if(e.data===0){screen.classList.add('curtain-up');setTimeout(()=>{if(tag===round)quiet()},reduce.matches?0:650)}
 if(e.data===1){started=true;playConcert.hidden=!e.target.isMuted();if(e.target.isMuted())help();else message.textContent=t('大阪・関西万博  ·  魔法のスパイス ／ 笑顔のファンファーレ','Expo 2025 · Mahou no Spice / Egao no Fanfare')}
 },
 onError(){if(tag===round)message.textContent=t('再生できない場合はYouTubeでご覧ください。','Watch directly on YouTube if unavailable.')}
 }});
 }
 screen.classList.remove('curtain-up');
 if(window.YT?.Player)bind();
 else{window.onYouTubeIframeAPIReady=bind;
 if(!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')){
 const script=make('script','',document.head);script.src='https://www.youtube.com/iframe_api';script.onerror=()=>script.remove();
 }}
}
start.onclick=()=>kind==='expo'?quiet():expo();
const points=[
[33,61,'songs','ギター · オリジナル15曲','Guitar · 15 songs'],
[54,26,'mv','マイク · ライブ映像・MV','Mic · Live & MV'],
[12,20,'calendar','カレンダー · 出演予定','Calendar · Events'],
[65,49,'setlist','譜面台 · 当日セトリ','Music stand · Setlist'],
[13,70,'repertoire','本棚 · 曲リスト','Books · Repertoire'],
[11,43,'links','ラジオ · 出演・配信','Radio · Broadcasts'],
[87,31,'photos','壁の写真 · ギャラリー','Frame · Gallery'],
[86,58,'shop','物販テーブル · グッズ','Table · Shop'],
[68,13,'game','梅の花 · ゲーム','Blossom · Games'],
[45,86,'intro','客席 · プロフィール','Seats · About']];
const pins=points.map(([x,y,id])=>{
 const a=make('a','pin',scene);a.href='#'+id;a.style.left=x+'%';a.style.top=y+'%';
 make('span','pin-name',a);if(x<20)a.classList.add('edge-left');if(x>80)a.classList.add('edge-right');
 if(id==='songs')a.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();originals()});
 return a;
});
for(let i=0;i<15;i++){
 const petal=make('i','petal',$('.bloom'));petal.style.cssText='left:'+(13+i*17%86)+'%;animation-duration:'+(7+i%5)+'s;animation-delay:'+i*.58+'s';
}
const radio=make('div','broadcast',$('#links'));$('#links h2').after(radio);
const gallery=make('div','live-gallery',$('#photos'));
const stagePic=make('img','',gallery);stagePic.src='https://assets.st-note.com/img/1670911242423-T8C5Ps8Oid.png?width=1200';stagePic.loading='lazy';stagePic.alt='MuchU LIVE · 2022';
gallery.append(credit.firstElementChild.cloneNode(true));$('#photos h2').after(gallery);
const home=make('div','cd-home',songs);songs.querySelector('h2').after(home);
const shop=make('div','cd-room',home);
shop.innerHTML=`<div class="cd-head"><strong>UMENO <i>CD SHOP</i></strong><small data-ja="ジャケットを選んで試聴" data-en="Choose a cover to preview"></small></div><div class="rack"></div><div class="album"></div>`;
const rack=$('.rack'),album=$('.album');
let chosen=-1,live=false;
const records=releases.map((release,i)=>{
 const id=release.querySelector('[data-embed]').dataset.embed,title=release.querySelector('h3').textContent,info=covers[id],btn=make('button','sleeve',rack);
 const img=make('img','',btn);img.alt='';img.loading='lazy';img.src='https://is1-ssl.mzstatic.com/image/thumb/Music'+info[0]+(id==='XUM8ynSq'?'/316x316bb.webp':'/316x316bf.webp');
 img.onerror=()=>img.style.opacity='0';make('span','',btn,title);btn.onclick=()=>select(i,true);
 return {release,id,title,info,btn,img};
});
function select(i,play){
 if(live&&play)quiet();chosen=i;const {release,id,title,info,img}=records[i];
 records.forEach((r,k)=>r.btn.setAttribute('aria-pressed',String(k===i)));
 document.querySelectorAll('.original-release details[open]').forEach(d=>d.open=false);
 album.replaceChildren();
 const left=make('div','album-left',album),holder=make('div','jewel',left);
 make('div','disc',holder);const art=img.cloneNode();art.loading='eager';art.alt=title;holder.append(art);
 const text=make('div','album-info',left);
 make('small','',text,release.querySelector('.note').textContent);
 make('h3','',text,title);const desc=make('p','',text,t(info[2],info[3]));desc.dataset.ja=info[2];desc.dataset.en=info[3];
 const list=make('ol','',text);
 release.querySelectorAll('li>span:first-child').forEach(li=>make('li','',list,li.textContent));
 const services=make('div','stores',left);
 const storeUrl=service=>'https://www.tunecore.co.jp/to/'+service+'/'+info[1]+'?lang='+document.documentElement.lang;
 ext(services,storeUrl('apple_music'),'Apple Music');
 ext(services,storeUrl('spotify'),'Spotify');
 ext(services,storeUrl('youtube_music_key'),'YouTube Music');
 const buy=make('div','buy-links',left);
 ext(buy,'https://linkco.re/'+id,t('公式配信・購入','Official stores'));
 ext(buy,'https://komaiumeno.thebase.in/',t('公式ショップ','Artist shop'));
 const player=make('div','official',album);
 const f=make('iframe','',player);f.title='TuneCore · '+title;f.src='https://linkco.re/embed/'+id+'?lang='+document.documentElement.lang;f.allow='encrypted-media';f.referrerPolicy='strict-origin-when-cross-origin';
 if(play&&matchMedia('(max-width:700px)').matches)album.scrollIntoView({block:'start'});
}
function dock(){
 if(shop.parentNode!==home)home.append(shop);
 if(!album.querySelector('iframe'))select(Math.max(0,chosen),false);
}
cd.onclick=()=>{quiet();dock();if(songs.hidden)$('#artistMenu a[href="#songs"]').click();else home.scrollIntoView({block:'start'})};
$('.hero-copy a[href="#songs"]').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();originals()});
const listenBtn=make('button','listen-top',home);home.prepend(listenBtn);
listenBtn.dataset.ja='▶ ステージでオリジナル曲を聴く';listenBtn.dataset.en='▶ Play songs on stage';listenBtn.textContent=t(listenBtn.dataset.ja,listenBtn.dataset.en);listenBtn.onclick=originals;
new MutationObserver(()=>{
 if(!songs.hidden){quiet();dock()}
 else {album.replaceChildren();releases.forEach(r=>r.querySelector('details').open=false)}
}).observe(songs,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(()=>{if(!$('#mv').hidden)quiet()}).observe($('#mv'),{attributes:true,attributeFilter:['hidden']});
releases.forEach(r=>r.querySelector('details').addEventListener('toggle',e=>{
 if(!e.target.open)return;quiet();
 album.replaceChildren();records.forEach(r=>r.btn.setAttribute('aria-pressed','false'));
 releases.forEach(other=>{if(other!==r)other.querySelector('details').open=false});
}));
let events=(window.umenoSchedule||[]).slice().sort((a,b)=>(a[0]+a[1]).localeCompare(b[0]+b[1]));
const tokyoDay=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const eligible=(rows,today)=>rows.filter(e=>e[0]>=today&&!/公演中止|開催中止|出演キャンセル|ラジオ放送|配信のみ|アーカイブ配信/.test(e[2])).sort((a,b)=>a[0].localeCompare(b[0])||(a[1]||'').localeCompare(b[1]||''));
function compactDate(date){
 const d=new Date(date+'T00:00:00Z');
 return en()?new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric',weekday:'short'}).format(d):(d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日（'+'日月火水木金土'[d.getUTCDay()]+'）';
}
function region(row){
 if(en()&&row[12])return row[12];
 if(row[11])return row[11];
 const venue=(row[3]||'').split('。')[0];
 const area=venue.match(/^(東京都|東京|大阪府|大阪|京都府|京都|北海道|神奈川|愛知|埼玉|千葉|福岡|兵庫|奈良|静岡|長野|沖縄|岐阜|三重|広島|宮城|新潟|岡山|滋賀|茨城|栃木|群馬|山梨|和歌山|石川|福井|富山|山形|福島|青森|岩手|秋田|鳥取|島根|山口|香川|徳島|高知|愛媛|佐賀|大分|長崎|熊本|宮崎|鹿児島)(?:県|市|[・、\s]|$)/);
 return area?area[1]:t('場所未確認','Venue TBA');
}
function board(){
 const box=$('.gig'),list=$('.upcoming-gigs');box.replaceChildren();list.replaceChildren();
 const today=tokyoDay(new Date()),upcoming=eligible(events,today),row=upcoming[0];
 list.hidden=upcoming.length<2;
 list.setAttribute('aria-label',t('次回以降の公演','Following events'));
 for(const item of upcoming.slice(1)){
 const li=make('li','upcoming-gig',list);
 const date=make('time','upcoming-date',li,compactDate(item[0]));date.dateTime=item[0];
 make('span','upcoming-name',li,(en()&&item[6]?item[6]:item[2])+'・'+region(item));
 }
 if(row){
 const [date,time,title,detail,url]=row,days=Math.round((Date.parse(date)-Date.parse(today))/86400000);
 const venue=detail.split('。')[0],label=en()&&row[7]?row[7].split('. ')[0]:venue;
 make('strong','when',box,date.replaceAll('-','.')+'　'+(days?t('あと'+days+'日',days+'d to go'):t('本日開催','Today')));
 make('div','gig-title',box,en()&&row[6]?row[6]:title);
 make('div','',box,label);make('div','',box,t('開演 ','Start ')+(time||t('未定','TBA')));
 if(/予約は各出演者/.test(detail))make('small','',box,t('予約は各出演者へ','Reserve through the artists'));
 const links=make('div','gig-links',box);
 if(venue&&!/未定|オンライン/.test(venue))ext(links,'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(venue.replace(/^東京・/,'')),'Google Maps');
 ext(links,url,/予約は各出演者/.test(detail)?t('公演詳細','Details'):t('詳細・予約','Details / tickets'));
 if(/予約は各出演者/.test(detail))ext(links,'https://x.com/komaiumeno',t('本人のX','Artist X'));
 }else make('div','',box,t('次の公演は告知をお待ちください','New dates coming soon'));
 make('a','calendar-jump',box,t('出演予定一覧 →','All events →')).href='#calendar';
}
function language(){
 modeLabel();
 document.querySelectorAll('.venue [data-ja],.cd-room [data-ja]').forEach(el=>el.textContent=el.dataset[en()?'en':'ja']);
 pins.forEach((a,i)=>{const str=points[i][en()?4:3];a.setAttribute('aria-label',str);a.dataset.tip=str;a.firstChild.textContent=names[i][en()?1:0]});
 radio.replaceChildren();make('h3','',radio,t('ラジオ出演・配信','Radio & streams'));
 ext(radio,'https://fm-egao.jp/timetable.php?day=0',t('エフエムEGAO 番組表','FM EGAO schedule'));
 ext(radio,'https://www.youtube.com/channel/UC9O9IVPjeAZTZvRlDPhsyRw','EGAO TV');
 ext(radio,'https://muchulive.com/web-profile/55','MuchU LIVE');
 board();
 if(album.firstChild){
 album.querySelectorAll('.stores a').forEach(a=>{a.search='?lang='+document.documentElement.lang});
 const buy=$('.buy-links').children;buy[0].textContent=t('公式配信・購入','Official stores')+' ↗';buy[1].textContent=t('公式ショップ','Artist shop')+' ↗'}
}
document.addEventListener('umeno-events',e=>{events=e.detail.slice().sort((a,b)=>(a[0]+a[1]).localeCompare(b[0]+b[1]));board()});
setInterval(board,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)board()});
new MutationObserver(language).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
language();if(!songs.hidden)dock();header.classList.add('venue-ready');
})();
