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
<aside class="slate"><b>NEXT LIVE</b><div class="gig"></div></aside></div>
<div class="housebar"><button class="start-show" aria-pressed="false">LIVE START</button><span data-ja="光る目印はショートカットです。下のメニューからも選べます。" data-en="Tap objects for shortcuts or use the full menu below."></span></div><div class="live-slot"></div>`;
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
const mode=make('button','stage-mode',$('.housebar'));
const spotify=make('div','stage-spotify',shell);spotify.hidden=true;
let api=null,controller=null,loading=false,serial=0;
function modeLabel(){
 mode.textContent=spotify.hidden?'Spotify Live':t('CDショップ','CD Shop');
 mode.hidden=!live;
}
function closeSpotify(){
 serial++;if(controller){controller.destroy();controller=null}
 spotify.replaceChildren();spotify.hidden=true;modeLabel();
}
function openSpotify(){
 closeSpotify();const token=serial;
 album.replaceChildren();shop.remove();spotify.hidden=false;modeLabel();perform(false);
 const notice=make('div','',spotify,t('Spotifyで再生すると、ステージが点灯します。','Press play in Spotify to light up the stage.'));
 const mount=make('div','',spotify);
 const failed=()=>{if(token===serial)notice.textContent=t('プレーヤーを開けない場合はCDショップをお試しください。','If the player is unavailable, try the CD shop.')};
 function attach(){
 if(token!==serial)return;
 try{api.createController(mount,{uri:'spotify:artist:675u01eZvAaVxurY0DkzP8',width:'100%',height:352},c=>{
 if(token!==serial){c.destroy();return}
 controller=c;let active=false,track='';
 function sync(on,uri){
  if(token!==serial)return;
  if(active!==on||(on&&uri&&uri!==track))perform(on);
  active=on;if(uri)track=uri;
 }
 c.addListener('playback_started',e=>sync(true,e.data?.playingURI));
 c.addListener('playback_update',({data:d})=>{
 if(!d||d.isBuffering)return;
 sync(d.isPaused===false&&(!d.duration||d.position<d.duration),d.playingURI);
 });
 })}catch{failed()}
 }
 if(api){attach();return}
 window.onSpotifyIframeApiReady=value=>{loading=false;api=value;attach()};
 if(!loading){
 loading=true;const s=make('script','',document.head);s.src='https://open.spotify.com/embed/iframe-api/v1';s.async=true;
 s.onerror=()=>{loading=false;failed();s.remove()};
 }
 setTimeout(()=>{if(!controller)failed()},10000);
}
mode.onclick=()=>{if(spotify.hidden)openSpotify();else{dock(true);perform(true)}};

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
 if(id==='songs')a.addEventListener('click',()=>dock(false));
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
 if(live&&play)perform(true);chosen=i;const {release,id,title,info,img}=records[i];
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
function dock(top){
 if(!spotify.hidden){closeSpotify();perform(live)}
 const slot=top?$('.live-slot'):home;
 if(shop.parentNode!==slot)slot.append(shop);
 if(chosen===-1||!album.querySelector('iframe'))select(Math.max(0,chosen),false);
}
function lighting(on){
 live=on;closeSpotify();perform(on);header.classList.toggle('showtime',on);
 start.textContent=on?'LIVE END':'LIVE START';start.setAttribute('aria-pressed',on);
 if(on){dock(true)}
 else{album.replaceChildren();home.append(shop);chosen=-1;records.forEach(r=>r.btn.setAttribute('aria-pressed','false'));if(!songs.hidden)dock(false)}
}
start.onclick=()=>lighting(!live);
new MutationObserver(()=>{
 if(!songs.hidden)dock(false);else releases.forEach(r=>r.querySelector('details').open=false);
 if(songs.hidden&&live)dock(true);
 else if(songs.hidden){album.replaceChildren();records.forEach(r=>r.btn.setAttribute('aria-pressed','false'))}
}).observe(songs,{attributes:true,attributeFilter:['hidden']});
releases.forEach(r=>r.querySelector('details').addEventListener('toggle',e=>{
 if(!e.target.open)return;
 album.replaceChildren();records.forEach(r=>r.btn.setAttribute('aria-pressed','false'));
 releases.forEach(other=>{if(other!==r)other.querySelector('details').open=false});
}));
let events=(window.umenoSchedule||[]).slice().sort((a,b)=>(a[0]+a[1]).localeCompare(b[0]+b[1]));
function board(){
 const box=$('.gig');box.replaceChildren();
 const now=new Date(),today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'}).format(now);
 const row=events.find(e=>e[0]>=today&&!/公演中止|開催中止|出演キャンセル|ラジオ放送|配信のみ/.test(e[2])&&
 (e[0]!==today||!(e[1].match(/\d{1,2}:\d{2}/g)||[]).length||e[1].match(/\d{1,2}:\d{2}/g).some(s=>Date.parse(today+'T'+s.padStart(5,'0')+':00+09:00')>=now)));
 if(row){
 const [date,time,title,detail,url]=row,days=Math.round((Date.parse(date)-Date.parse(today))/86400000);
 const venue=detail.split('。')[0],label=en()&&row[7]?row[7].split('. ')[0]:venue;
 make('strong','when',box,date.replaceAll('-','.')+'　'+(days?t('あと'+days+'日',days+'d to go'):t('本日','Today')));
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
new MutationObserver(language).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
language();if(!songs.hidden)dock(false);header.classList.add('venue-ready');
})();
