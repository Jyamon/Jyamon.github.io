(()=>{
const host=document.getElementById('cval-room')
const root=host.attachShadow({mode:'open'})
let musicBus
root.innerHTML="<style>\n*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:radial-gradient(ellipse at top,#35251c,#0e0b09 76%);color:#eed7af;font:15px system-ui}main{width:min(100%,1440px,calc((100svh - 270px)*1.777));min-width:min(100%,740px);box-shadow:0 26px 80px #0009}#room{position:relative;overflow:hidden;background:black}img,canvas{display:block;width:100%}canvas{position:absolute;inset:0}img{opacity:.66;filter:saturate(.72);transition:1.65s}main.on img{opacity:1;filter:none}#lamp{position:absolute;inset:0;opacity:0;transition:opacity 1.9s;mix-blend-mode:screen;background:radial-gradient(ellipse 8% 17% at 3.4% 71%,#ff8612a8,transparent),radial-gradient(circle at 36% 31%,#ffb73970,transparent 11%),radial-gradient(circle at 69.5% 27%,#ffa126a0,transparent 8%)}.on #lamp{opacity:1}\n#disc{position:absolute;left:0;bottom:0;width:22%;height:15%;background:none;border:none}\nsection{background:linear-gradient(#38332d,#201e1b 9%,#161513 95%,#090908);border-top:2px solid #b78d52;padding:22px 4%;display:flex;align-items:center;gap:3.5%}button{cursor:pointer;color:inherit;font:inherit}#power{flex:none;display:grid;justify-items:center;gap:6px;background:none;border:0;font-size:11px;letter-spacing:2px}svg{width:63px;padding:15px;border-radius:100%;background:linear-gradient(145deg,#524e47,#13120f);box-shadow:0 0 0 2px #92734a,0 0 0 5px #0b0908,0 4px 9px #000;stroke:#ffcf7a}.on svg{stroke:#9af9dc;box-shadow:0 0 12px #72fcce99,0 0 0 2px #87dec4}#power:hover svg{filter:brightness(1.4)}\n#screen{flex:1;padding:12px 20px;background:#0f100e;border:1px solid #514637;border-radius:5px;box-shadow:inset 0 3px 10px #000}small{display:block;color:#cbab78;font-size:11px;letter-spacing:2px}strong{display:block;font:26px Georgia;margin:4px 0;color:#ffdb92}#status{font-size:13px;color:#d4bea1}.on #status{color:#93d5b8}#change{border:1px solid #80694a;padding:12px 14px;background:#211f1c;border-radius:6px;font-size:13px}#change:hover{background:#47392a}input{accent-color:#daaa62;width:145px;cursor:pointer}label{display:grid;gap:10px}button:focus-visible{outline:3px solid white}\n@media(max-width:640px){main{width:100%}section{display:grid;grid-template-columns:82px 1fr;gap:20px 10px;padding:18px 12px}#screen{padding:10px}strong{font-size:22px}#status{font-size:11px}#change{padding:10px 0}label{display:flex;align-items:center;gap:6px}input{width:100%;min-width:48px}#disc{height:26%}#lamp{background:radial-gradient(circle at 19% 44%,#ffbe5088,transparent 12%),radial-gradient(circle at 81% 39%,#ffa126a0,transparent 10%)}}\n</style><style>#recover{color:#ffdb96;font-size:12px;text-decoration:underline;background:none;border:none;padding:7px 0;cursor:pointer}#plain{width:100%;max-width:340px;height:34px}#plain[hidden]{display:none}#screen{min-width:0}</style><main><div id=\"room\"><picture><source media=\"(max-width:640px)\" srcset=\"hero-mobile.jpg\"><img alt=\"コロ助のジャンクオーディオライブラリー\" src=\"hero-pc.jpg\"></picture><div id=\"lamp\"></div><canvas></canvas><button id=\"disc\" aria-label=\"レコードジャケットと曲の解説\"></button></div>\n<section><button id=\"power\" aria-pressed=\"false\"><svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-width=\"2.6\" stroke-linecap=\"round\"><path d=\"M16 3v13 M9 7a12 12 0 1 0 14 0\"/></svg>POWER</button>\n<div id=\"screen\"><button id=\"sleeve\" type=\"button\"><small id=\"tag\">SIDE A　/　33⅓ RPM</small><strong>Amber Hours</strong></button><div id=\"status\" aria-live=\"polite\">Suno版　3:50　／　POWER で再生</div><button id=\"recover\">音が出ないときは直接再生</button><audio id=\"plain\" playsinline preload=\"none\" hidden></audio></div>\n<button id=\"change\">曲切替 ⇄</button><label><small>VOLUME</small><input aria-label=\"音量\" type=\"range\" min=\"0\" max=\"100\" value=\"28\"></label></section></main>\n\n<style>\ndialog{background:#201a15;color:#f8e6ce;border:1px solid #957247;padding:20px;width:min(90vw,430px);border-radius:10px}dialog::backdrop{background:#080502ce}#cover{aspect-ratio:1;display:flex;flex-direction:column;justify-content:space-between;padding:7%;background:radial-gradient(circle at 68% 53%,#ffe0a1 0 16%,transparent 16.4%),repeating-radial-gradient(circle at 68% 53%,transparent 0 9px,#f8cb7730 10px 11px),linear-gradient(150deg,#281921,#aa4523 65%,#32191a);box-shadow:0 6px 14px #0007}#cover.rock{background:repeating-linear-gradient(120deg,transparent 0 22px,#071620 23px 35px),linear-gradient(45deg,#006871,#ea9d46)}#cover b{font:italic 42px Georgia;color:#fff6d9;text-shadow:0 2px 6px black}#cover span{letter-spacing:4px;font: bold 13px monospace;text-shadow:0 1px 4px black}dialog p{line-height:1.8;font-size:14px}dialog button{background:none;border:1px solid #ae916e;padding:10px;width:100%}#disc:hover{box-shadow:inset 0 -25px 35px #ffbb501f}#sleeve{border:0;background:none;text-align:left;padding:0}#sleeve:hover{text-decoration:underline}\n</style>\n<dialog><div id=\"cover\"><b></b><span></span></div><p></p><form method=\"dialog\"><button>試聴室に戻る</button></form></dialog>\n\n\n<style>\n#room{isolation:isolate}#room:after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 36% 34%,transparent,#130b05ab 75%);opacity:0;transition:opacity 1s}\nmain[data-light=\"2\"] #room:after{opacity:.86}\nmain[data-light=\"1\"] img{opacity:1;filter:brightness(1.12)}\nmain[data-light=\"2\"] img{opacity:.8}\nmain[data-light=\"1\"] #lamp{opacity:1}\nmain[data-light=\"2\"] #lamp{opacity:.4}\n#room button,#room a{z-index:2}\n.point{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);width:44px;height:44px;border:none;background:none;display:grid;place-items:center;text-decoration:none}\n.point:before{content:'';width:5px;height:5px;background:#ffedbb;border-radius:50%;box-shadow:0 0 0 2px #35160885,0 0 0 3px #ffe5af88,0 0 10px 2px #ffb63880;opacity:0;transition:.3s}\n.point span{pointer-events:none;white-space:nowrap;position:absolute;bottom:94%;background:#170e08f5;color:#ffe3af;font-size:13px;border:1px solid #af8953;padding:5px 10px;border-radius:5px;opacity:0;transition:.2s}\n.guide .point:before,.point:is(:hover,:focus-visible):before,.point:is(:hover,:focus-visible) span{opacity:1}\n.point:is(:hover,:focus-visible){z-index:4!important}\n#actions{display:flex;justify-content:center;gap:10px;padding:13px 10px;background:#191511;border-top:1px solid #473824;flex-wrap:wrap}\n#actions>*{background:transparent;font-size:13px;padding:9px 14px;color:#edd2a0;border-radius:20px;border:1px solid #756044;text-decoration:none}\n#actions>*:hover,#actions #guide:hover{background:#49321c;color:#fff2c3}\n#collection{width:min(94vw,630px);padding:24px}#collection h2{font:26px Georgia;margin:0 0 8px}#albums{display:flex;gap:12px;margin:20px 0}#albums button{padding:0 0 14px;overflow:hidden;flex:1;border-radius:3px}#albums button:hover{border-color:white;background:#38281d}\n#albums b{display:flex;align-items:end;text-align:left;aspect-ratio:1;margin-bottom:12px;padding:10%;font:italic clamp(19px,4vw,33px) Georgia;color:white;text-shadow:0 1px 5px black;background:radial-gradient(circle at 68% 35%,#ffe1a0 0 16%,transparent 16.6%),repeating-radial-gradient(circle at 68% 35%,transparent 0 9px,#f8cb7730 10px 11px),linear-gradient(150deg,#281921,#aa4523 65%,#32191a)}\n#albums button+button b{background:repeating-linear-gradient(120deg,transparent 0 22px,#071620 23px 35px),linear-gradient(45deg,#006871,#ea9d46)}\n#albums em{font:12px system-ui}\n#disc:after{content:'ジャケット';position:absolute;left:8%;bottom:10%;padding:6px;background:#160c05df;color:#ffe3af;border:1px solid #99754b;border-radius:4px;opacity:0;font-size:12px}\n#disc:focus-visible:after{opacity:1}\n@media(max-width:640px){.point{left:var(--mx);top:var(--my)}.point span{font-size:11px;padding:5px}.point:last-child span{right:4px}#actions{gap:6px}#actions>*{font-size:12px;padding:10px}#collection{padding:14px}#room:after{background:radial-gradient(circle at 20% 45%,transparent,#130b05ac 72%)}}\n</style>\n<nav id=\"actions\" aria-label=\"試聴室の操作\"><button id=\"guide\" title=\"目印の明るさを切り替える\">目印 · ほのか</button><button id=\"shelf\">レコード棚</button><button id=\"light\">照明 · 自動</button><a href=\"https://jyamon.github.io/sound-lab/\" target=\"_blank\" rel=\"noopener\">音の実験室 ↗</a><a href=\"https://jyamon.github.io/jazz-map/\" target=\"_blank\" rel=\"noopener\">ジャズ喫茶 ↗</a></nav>\n<dialog id=\"collection\"><h2>Record Shelf</h2><div id=\"choices\"><button aria-pressed=\"true\">試聴室で聴く</button><button aria-pressed=\"false\">配信サービスで探す</button></div><div id=\"localMusic\">ジャケットか曲名を選ぶと、曲の最初から再生します。<div id=\"albums\"><button><b>Amber Hours</b><em>A 面　Suno版　3:50　▶ 再生</em></button><button><b>Jazzy Rock</b><em>B 面　▶ 再生</em></button></div></div><form method=\"dialog\"><button>試聴室に戻る</button></form></dialog>\n\n<style>\n#nine{display:grid;grid-template-columns:repeat(9,1fr);gap:1px;background:#443426;border-top:1px solid #654f34}\n#nine>*{background:#201a15;display:grid;justify-items:center;align-content:center;gap:5px;text-align:center;padding:10px 1px;color:#f3d29c;text-decoration:none;border:none;font:12px Georgia}\n#nine small{font:12px system-ui;letter-spacing:0;color:#e2cbb0}\n#nine i{display:grid;place-items:center;font:15px Georgia;width:25px;height:25px;border-radius:50%;background:#291b11ed;color:#ffdfa2;border:1px solid #edc07b}\n\n#nine i{width:19px;height:19px;font-size:12px}\n#nine :is(a,button):is(:hover,:focus-visible,.lit){background:#51351e}\n.point:is(.lit,:hover,:focus-visible):before{opacity:1;background:#ffdb93;color:#251205}\n.point.lit span{opacity:1}\n.point span{font-size:12px;background:#1b100bd9;border:1px solid #eac18755;border-radius:12px;bottom:84%}\n@media(hover:none){.point:not(:focus-visible) span{opacity:0!important}}\n@media(hover:hover){#disc:hover:after{opacity:1}}\n#collection>a{display:block;text-align:center;color:#ffda93;padding:12px;margin-bottom:12px}\n.point[data-num=\"6\"] span,.point[data-num=\"8\"] span,.point[data-num=\"3\"] span{right:2px;left:auto}\n.point[data-num=\"4\"] span,.point:last-child span{left:4px;right:auto}\n@media(max-width:1100px){#nine{grid-template-columns:repeat(3,1fr)}#nine>*{position:relative;padding-left:16px}#nine i{position:absolute;left:6%;top:calc(50% - 10px)}}\n@media(max-width:640px){#nine>*{font-size:10px;padding:8px 0;gap:2px}#nine i{position:static}#nine small{font-size:11px}#actions{padding:9px 2px}#actions>*{padding:9px 7px;font-size:11px}}\n@media(max-width:380px){.point{width:35px;height:35px}}\n\n#room[data-hint=soft] .point:before{\n opacity:.88;width:5px;height:5px;background:#fff2bb;\n box-shadow:0 0 0 1px #57300dcc,0 0 5px 2px #ffac3fba,0 0 11px 4px #f781172a\n}\n#room[data-hint=soft] .point:after{\n content:'';position:absolute;width:13px;height:13px;box-sizing:border-box;\n border:1px solid #ffe4a89c;border-radius:50%;pointer-events:none;\n animation:halo 5.8s ease-in-out infinite\n}\n#room .point:nth-child(3n):after{animation-delay:-2s}\n#room .point:nth-child(3n+1):after{animation-delay:-4s}\n@keyframes halo{0%,65%,100%{opacity:.55;transform:scale(.86)}80%{opacity:1;transform:scale(1.15)}}\n#room[data-hint=bright] .point:before,#room .point:is(:focus-visible,.lit):before{\n opacity:1;width:7px;height:7px;box-shadow:0 0 0 5px #281204ac,0 0 0 6px #ffde89,0 0 15px 5px #ffae468a\n}\n@media(hover:hover){#room[data-hint] .point:hover:before{opacity:1;transform:scale(1.45);box-shadow:0 0 0 4px #45220c,0 0 0 5px #ffe7a6,0 0 15px 5px #ffb24199}}\n@media(prefers-reduced-motion:reduce){#room[data-hint=soft] .point:after{animation:none}}\n</style>\n<style>\n#collection{max-height:90svh;overscroll-behavior:contain}\n#albums{justify-content:center;margin:12px auto}\n#albums button{max-width:188px}\n#albums b{font-size:clamp(18px,4vw,26px)}\n#findSong{width:100%;padding:11px;border:1px solid #83613d;color:#ffeaca;background:#14110f;border-radius:6px;font-size:16px}\n#songs button{display:flex;justify-content:space-between;gap:10px;text-align:left;padding:12px;border:0;border-bottom:1px solid #60482e;align-items:center}\n#songs button:hover,#songs button:focus{background:#503421}\n#songs small{letter-spacing:0;flex:none;max-width:30%;text-align:right}\n#sleeve strong{overflow-wrap:anywhere;font-size:clamp(16px,2vw,24px)}\n#screen{min-width:0}#cover b{overflow-wrap:anywhere}#cover.long b{font-size:clamp(19px,4vw,26px)}\n#songCount{margin:12px 0;letter-spacing:1px}\n</style>\n\n<style>\n#choices,#services,#groups{display:grid;gap:6px;grid-template-columns:1fr 1fr;margin:12px 0}\n#collection button[aria-pressed=true]{background:#efcc8c;color:#22160b;border-color:#ffe1aa}\n#collection :is(#choices,#services,#groups) button{font-size:13px;border-radius:5px;padding:11px 3px}\n#services button{border-color:#826947}#stream small{letter-spacing:0;line-height:1.6}\n#lookup{display:flex;gap:6px;margin:10px 0}\n#term{background:#120e0b;color:white;border:1px solid #92734a;border-radius:4px;padding:10px;min-width:0;flex:1;font-size:16px}\n#stream a{color:#ffdfaa;text-decoration:none}\n#lookup a{padding:10px 6px;font-size:13px}\n#results{max-height:36svh;overflow:auto;overscroll-behavior:contain}\n#results a{display:flex;align-items:center;gap:10px;justify-content:space-between;border-bottom:1px solid #5a4531;padding:10px 4px}\n#results a:hover{background:#463122}\n#results i{white-space:nowrap;font:12px system-ui;color:#aadbc8}\n#collection{position:relative}#collection h2{padding-right:46px}#collection .exit{position:absolute;right:10px;top:10px;width:40px;border:none;font-size:22px;padding:4px}\n</style>\n\n<style>\n#room #now{position:absolute;bottom:4%;right:3%;width:14%;z-index:3;display:block;transform:translateY(140%) rotate(5deg);opacity:0;transition:transform .75s cubic-bezier(.2,.75,.25,1),opacity .45s;pointer-events:none;background:#17100b;border:1px solid #996538;box-shadow:0 10px 26px #000c;padding:3px;container-type:inline-size}\n#room.spinning #now{transform:perspective(650px) rotateY(-9deg) rotateZ(3deg);opacity:1;pointer-events:auto}\n#room.spinning #now:hover{transform:scale(1.06)}\n#now div{aspect-ratio:1;position:relative;background-size:cover;background-position:center}\n#now div:after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,#ffffff26,transparent 28%,transparent 70%,#1609004a);box-shadow:inset 4px 0 4px #0006}\n#now span{display:block;font: bold 7cqw Georgia;letter-spacing:.16em;color:#ffda9c;padding:4% 0}\n#now b{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;font:9cqw Georgia;color:#fff1ce;padding:2% 0 4%}\n#now:after{content:'';position:absolute;height:6px;bottom:-5px;left:-6%;width:112%;background:linear-gradient(#bb7d47,#5f321a 45%,#26170e);box-shadow:0 4px 7px #0008}\n#cover.photo{background-color:#120e0b;background-position:center;background-size:contain;background-repeat:no-repeat}\n#cover.photo>*{visibility:hidden}\n#songs button{justify-content:start}\n#songs button small{margin-left:auto}\n#songs .mini{width:42px;height:42px;flex:none;background-size:cover;background-position:center}\n@media(max-width:640px){#room #now{width:21%;bottom:3%;right:4%}}\n</style>\n<style>\n#roomHelp{display:flex;justify-content:center;gap:5px 28px;flex-wrap:wrap;background:#16120f;color:#ddccaf;padding:10px 12px;border-top:1px solid #483625;font-size:13px;line-height:1.65}\n#roomHelp b{color:#f4ca82;font-weight:600}\n#roomHelp div:first-child b:before{content:'●';font-size:9px;color:#ffebad;text-shadow:0 0 6px #f90;margin-right:8px;vertical-align:2px}\n#roomHelp div+div b:before{content:'↓';margin-right:6px}\n@media(max-width:970px){#roomHelp{display:grid;justify-content:start;font-size:12px;padding:10px 4%}}\n</style><style>:host{display:block;font:15px system-ui;color:#eed7af;text-align:left;letter-spacing:normal;line-height:normal}main{margin:auto;width:100%;max-width:1440px;min-width:0;box-shadow:none}#room img{aspect-ratio:1672/941}#room picture{display:block}#room img{height:auto}#nine{display:none}dialog{line-height:1.5}#roomHelp{text-align:center}#actions{padding:7px}section{padding:16px 4%}#actions button{min-height:38px}#roomHelp{padding:7px}#recover{min-height:32px}button{font-family:inherit}#screen{padding:7px 14px}@media(max-width:640px){#room img{aspect-ratio:1016/941}section{gap:12px;padding:15px 10px}#roomHelp{text-align:left}#roomHelp div{line-height:1.55}}@media(min-width:641px) and (max-width:800px){section{gap:2%;padding:14px 2%}input{width:105px}}</style>"

const $=s=>root.querySelector(s),cv=$('canvas'),c=cv.getContext('2d'),mq=matchMedia('(max-width:640px)'),names=['Amber Hours','Jazzy Rock'],tracks=['amber-hours-suno-71c0c68b.mp3','1.mp3'].map(src=>{let a=new Audio();a.preload='none';a.src='listening-room/'+src;a.loop=false;return a});
let ctx,vol,fft,data,on=false,which=0,hasSelection=false,angle=0,speed=0,last=0,timer,small,raf=0,levels=Array(9).fill(0);
function size(){small=mq.matches;cv.width=small?1016:1672;cv.height=941;draw()}
function draw(){
 c.clearRect(0,0,cv.width,941);
 player()
 if(!on||direct||!fft)return;
 fft.getByteFrequencyData(data);
 let x=small?508:262,y=small?78:390;
 c.save();c.translate(x,y);let mask=c.createRadialGradient(0,-26,0,0,-26,74);mask.addColorStop(0,"#100803");mask.addColorStop(.84,"#100803");mask.addColorStop(1,"#10080300");c.fillStyle=mask;c.beginPath();c.ellipse(0,-26,69,48,0,0,7);c.fill();
 let gr=c.createLinearGradient(0,0,0,-72);gr.addColorStop(0,'#c87422');gr.addColorStop(.62,'#ffd572');gr.addColorStop(1,'#fffbd2');c.fillStyle=gr;c.shadowColor='#ff9616';c.shadowBlur=6;
 for(let i=0;i<9;i++){let a=[1,3,5,9,15,26,46,85,155,300],v=0;for(let j=a[i];j<a[i+1];j++)v+=data[j];v/=255*(a[i+1]-a[i]);levels[i]+=(v-levels[i])*.44;let h=Math.min(79,5+levels[i]**1.55*88);c.fillRect((i-4)*(small?13.2:14.25)-4,0,8,-h)}
 c.restore();
 c.fillStyle='#ffce62';c.shadowColor='#ff8000';c.shadowBlur=10;c.beginPath();c.arc(small?203:504,small?927:371,4,0,7);c.fill();c.shadowBlur=0
}
var swing=0,lift=.38,motion=null,serial=0,phase='rest',cueSound=null
function player(){
 const cx=small?-50:114,cy=small?800:880,R=small?240:266,maskY=cy-134,py=cy-(small?107:116)
 c.save()
 // Mask the photographed arm below the lettering.
 const wash=c.createLinearGradient(0,maskY-28,0,cy-54)
 wash.addColorStop(0,'#160b0400');wash.addColorStop(.36,'#180c05');wash.addColorStop(1,'#0c0704')
 c.fillStyle=wash;c.beginPath()
 if(small)c.rect(0,maskY-28,94,190)
 else{c.moveTo(103,maskY-28);c.lineTo(245,maskY+11);c.lineTo(271,maskY+46);c.lineTo(271,cy-25);c.lineTo(92,cy-25);c.closePath()}
 c.fill()
 const ellipse=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,-.059,0,7);c.fill()}
 const metal=c.createLinearGradient(cx-R,0,cx+R,0)
 ;['#34251a','#c98647','#1a100a','#edb978','#402211','#110f0e','#d28d49'].forEach((v,i)=>metal.addColorStop(i/6,v))
 for(let i=16;i>=0;i-=4){ellipse(cx,cy+i,R+5,R*.358,'#0e0906');ellipse(cx,cy+i-2,R+4,R*.357,metal)}
 c.save();c.translate(cx,cy);c.transform(1,-.059,0,.35,0,0)
 c.fillStyle='#100c0b';c.beginPath();c.arc(0,0,R,0,7);c.fill();c.clip()
 const sheen=c.createConicGradient(0,0,0)
 for(let i=0;i<=160;i++){let a=i*Math.PI/80,v=Math.pow(Math.abs(Math.cos(a-.58)),70)*.88+Math.pow(Math.abs(Math.cos(a-1.59)),145)*.5+.04;sheen.addColorStop(i/160,'rgba(246,139,64,'+v+')')}
 c.fillStyle=sheen;c.fillRect(-R,-R,R*2,R*2)
 for(let r=89;r<R;r+=1.9){c.strokeStyle=r%39<2?'#080503cc':'#08050355';c.lineWidth=1;c.beginPath();c.arc(0,0,r,0,7);c.stroke()}
 c.rotate(angle)
 for(let i=0;i<8;i++){c.beginPath();c.strokeStyle='#fff1c345';c.lineWidth=1.6;c.arc(0,0,108+16*i,i*1.81,i*1.81+.65);c.stroke()}
 c.fillStyle=['#ab2c17','#126068','#67411d'][which];c.beginPath();c.arc(0,0,84,0,7);c.fill()
 c.fillStyle='#ffe0a0';c.font='bold 19px Georgia';c.textAlign='center';c.fillText('C-VAL',0,-34);c.font='12px Georgia';c.fillText(which===2?'LP':which?'SIDE B':'SIDE A',0,44)
 c.restore();ellipse(cx,cy,7,4,'#3a1c0c');ellipse(cx,cy-8,4,8,'#c49269');ellipse(cx,cy-15,3,2,'#fff')
 const px=cx+33
 ellipse(px,py+24,50,16,'#080505');ellipse(px,py+17,42,14,metal);ellipse(px,py+9,35,13,'#211712')
 // Horizontal pivot, stylus arc projected into the tilted platter plane.
 const len=small?246:266,inner=small?.188:.167,outer=small?.692:.724
 const theta=swing<.48?.98+(.98-outer)*(-swing/.48):outer+(inner-outer)*(swing-.48)/.52
 const dx=Math.sin(theta)*len,dy=Math.cos(theta)*len
 const tipX=px+dx,tipY=py+dy*.38-dx*.059
 // Padded cradle and a short brass stem under the arm at rest.
 const rx=px+len*.566,ry=py+len*.110-28
 ellipse(rx,ry+27,17,6,'#100b08')
 ellipse(rx,ry+24,14,5,metal)
 c.fillStyle='#463124';c.fillRect(rx-5,ry,10,25)
 c.fillStyle='#cca273';c.fillRect(rx-3,ry,2,23)
 c.fillStyle='#18120d';c.fillRect(rx-12,ry-10,24,16)
 c.fillStyle='#866142';c.fillRect(rx-12,ry+4,24,3)
 function arm(shadow){
 c.save();c.translate(px,py+(shadow?24:-6))
 const X=dx,Y=tipY-py+(shadow?0:-lift*27-16)
 c.beginPath();c.moveTo(0,0);c.lineTo(X*.82+14,Y*.68-4);c.quadraticCurveTo(X+6,Y*.78,X,Y)
 c.lineCap='round';c.lineJoin='round'
 for(const [w,col] of (shadow?[[17,'#0008']]:[[14,'#140b08'],[11,'#8e5032'],[7,'#e1aa79'],[3,'#fff0c7']])){c.lineWidth=w;c.strokeStyle=col;c.stroke();c.translate(0,-1)}
 c.translate(X,Y+4);c.rotate((.98-swing*.74)*-.29)
 if(!shadow){c.fillStyle='#f1cf93';c.fillRect(-1,14,2,9)}
 c.fillStyle=shadow?'#0007':'#110e0c';c.fillRect(-16,-13,32,30)
 if(!shadow){c.fillStyle='#785038';c.fillRect(-15,-12,30,7);c.fillStyle='#dea039';c.fillRect(-11,5,22,7);c.fillStyle='#fceac9';c.fillRect(-10,-10,4,3);c.fillRect(6,-10,4,3)}
 c.restore()}
 arm(true);arm(false);
 c.fillStyle='#251913';c.fillRect(rx-10,ry-2,20,9)
 c.fillStyle='#dcab71';c.fillRect(rx-9,ry-2,18,2)
 ellipse(px,py,26,21,metal);ellipse(px,py-6,20,14,'#261a14');ellipse(px,py-9,15,9,metal);ellipse(px,py-10,6,4,'#17110c')
 c.restore()
}
let delayNode,lag=0,received=false,direct=false,signalAt=0,plain=$('#plain'),sources=[],watch
function currentAudio(){return direct?plain:tracks[which]}
const bg=document.createElement('button')
bg.id='bgListen';bg.type='button'
$('#recover').before(bg)
const bgStyle=document.createElement('style')
bgStyle.textContent='#bgListen{display:block;margin:8px auto 3px;border:1px solid #aa8350;color:#ffe2ac;background:linear-gradient(#352d21,#191712);border-radius:20px;padding:8px 12px;min-height:38px;max-width:100%;font-size:12px;line-height:1.35;letter-spacing:0}#bgListen.active{background:#16352b;color:#adffdc;border-color:#70cdaa}#plain:not([hidden]){display:block;margin:auto}#recover[hidden]{display:none}'
root.append(bgStyle)
let background=false,oldSession
function bgLabel(){
 const en=document.documentElement.lang==='en'
 bg.textContent=background?(plain.paused?(en?'Resume playback':'▶ 再開'):(en?'Pause background audio':'Ⅱ 一時停止')):(en?'Background playback':'バックグラウンド再生')
 bg.classList.toggle('active',background)
 $('#recover').hidden=background
}
function sessionInfo(){
 if(!background)return
 const idx=which===2?catalog.findIndex(r=>r[0]===names[2])+2:which
 const image=artFiles[idx]
 try{
 const ms=navigator.mediaSession
 if(!ms)return
 ms.metadata=new MediaMetadata({title:names[which],artist:which?'NICK JYAMON':'コロ助',album:'C-VAL',artwork:image?[{src:new URL('listening-room/'+image,document.baseURI).href}]:[]})
 ms.setActionHandler('play',()=>plain.play().catch(()=>{}))
 ms.setActionHandler('pause',()=>plain.pause())
 }catch{}
}
// Device changes can include Bluetooth disconnection. Never restart on reconnection.
navigator.mediaDevices?.addEventListener?.('devicechange',()=>{
 if(!on)return
 if(direct){plain.pause();return}
 toggle()
})
function endBG(){
 if(!background)return
 background=false
 try{if(oldSession!=null)navigator.audioSession.type=oldSession}catch{}
 try{const ms=navigator.mediaSession;ms.metadata=null;ms.setActionHandler('play',null);ms.setActionHandler('pause',null)}catch{}
 bgLabel()
}
bg.onclick=()=>{
 if(background){if(plain.paused)plain.play().catch(()=>{});else plain.pause();return}
 background=true
 try{oldSession=navigator.audioSession.type;navigator.audioSession.type='playback'}catch{}
 if(on&&direct){
   if(plain.paused)plain.play().catch(()=>{})
 }else if(on){
   const a=tracks[which]
   const pos=Math.max(0,a.currentTime-lag+(a.ended&&tailTime?(performance.now()-tailTime)/1000:0))
   switchDirect(pos)
 }else{direct=true;toggle()}
 if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{})
 sessionInfo();bgLabel()
}
function switchDirect(position=0){
 const a=tracks[which]
 if(!on){direct=true;toggle();return}
 serial++;clearTimeout(watch);clearTimeout(timer)
 a.pause();if(delayNode)delayNode.disconnect()
 direct=true;lag=0;phase='play';motion=null;lift=0;swing=.48
 plain.src=a.src;plain.hidden=false;plain.controls=true;plain.volume=Number($('input').value)/100
 $('#status').textContent='直接再生を準備中…'
 if(typeof position==='number'&&position>0){
   const ticket=serial
   const seek=()=>{if(ticket===serial&&direct&&on)plain.currentTime=Math.min(position,plain.duration||position)}
   if(plain.readyState)seek();else plain.addEventListener('loadedmetadata',seek,{once:true})
 }
 plain.play().catch(()=>{if(direct&&on)$('#status').textContent='下の ▶ を押して再生してください'})
}
$('#recover').onclick=switchDirect
plain.onplaying=()=>{bgLabel();$('#status').textContent=background?(document.documentElement.lang==='en'?'Lock your screen. Keep this tab open.':'バックグラウンド再生中'):'直接再生中　•　'+names[which]}
plain.onpause=()=>{bgLabel();if(on&&direct&&plain.paused&&!plain.ended)$('#status').textContent=document.documentElement.lang==='en'?'Paused':'一時停止中'}
plain.onended=()=>{if(on&&direct)toggle()}
plain.onerror=()=>{if(on&&direct)$('#status').textContent='音源を読み込めません。レコード棚から曲を選び直してください。'}
function cue(start){
 if(start)closeExternal()
 const t=performance.now(),token=++serial,a=tracks[which]
 clearTimeout(watch);received=false;clearTimeout(timer)
 if(delayNode){delayNode.disconnect();delayNode=null}
 for(const source of sources)source.disconnect()
 if(!start){endBG();direct=false;plain.pause();plain.hidden=true;plain.removeAttribute('src');plain.load()}
 if(cueSound){try{cueSound.stop()}catch{}cueSound=null}
 if(ctx&&musicBus){const gain=musicBus.gain;gain.cancelScheduledValues(ctx.currentTime);gain.setValueAtTime(1,ctx.currentTime)}
 a.pause()
 const up=(1-lift)*650,move=start?1300:1150
 motion={t,up,move,from:swing,height:lift,start}
 if(start)showSleeve();phase=start?'cue':'return'
 $('#status').textContent=start?'アームを移動中…':'針を上げています…'
 if(start){
 if(direct||!sources[which])switchDirect()
 else{
 lag=(up+move+1050)/1000
 delayNode=ctx.createDelay(5);delayNode.delayTime.value=lag
 sources[which].connect(delayNode);delayNode.connect(fft)
 a.currentTime=0
 a.play().catch(e=>{if(on&&token===serial){if(e.name==='AbortError')toggle();else switchDirect()}})
 watch=setTimeout(()=>{if(on&&!a.paused&&token===serial&&!received&&+$("input").value>0)switchDirect()},lag*1000+6000)
 }
 }
 if(!raf)raf=requestAnimationFrame(frame)
}
function advance(t){
 const a=currentAudio(),ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 if(motion){
 let m=motion,d=t-m.t-m.up
 if(d<0){lift=m.height+(1-m.height)*ease(1+d/m.up);return}
 const target=m.start?.48:0
 swing=m.from+(target-m.from)*ease(d/m.move);lift=1
 if(d<m.move)return
 if(!m.start){
 lift=1-.62*ease((d-m.move)/480)
 if(d<m.move+480)return
 motion=null;phase="rest";room.classList.remove("spinning");nowCard.tabIndex=-1;if(m.error)return;$('#status').textContent='STANDBY　／　停止中';return}
 lift=1-ease((d-m.move)/1050)
 $('#status').textContent='針を下ろしています…'
 if(lift>0)return
 motion=null;phase='play';signalAt=t
 $('#status').textContent='音声を確認中…'
 dropNeedle()
 }
 if(phase==='play'&&!direct&&!received&&t>signalAt+550&&fft){
 fft.getByteFrequencyData(data)
 if(data.some(v=>v>12)&&ctx.state==='running'&&vol.gain.value>0){
 received=true;clearTimeout(watch);$('#status').textContent='再生中　•　'+(which?'NICK JYAMON':'Suno版　3:50')
 }
 }
 if(phase==='runout'&&t>=endAt){toggle();return}
 if(phase==='play'&&Number.isFinite(a.duration)&&a.duration>0){
 const pos=Math.max(0,a.currentTime-lag+(a.ended&&!direct?(t-tailTime)/1000:0)),remaining=a.duration-pos
 swing=.48+.44*Math.min(1,pos/a.duration)+.08*ease(1-remaining/2.8)
 }
}

function frame(t){advance(t);let dt=Math.min(.08,(t-last)/1000);last=t;speed=Math.max(0,Math.min(1,speed+dt*(on?1:-.54)));angle+=dt*speed*2*Math.PI/1.8;draw();raf=on||speed||motion?requestAnimationFrame(frame):0}
function tick(){let o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=870;g.gain.value=.21;g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.035);o.connect(g).connect(vol);o.start();o.stop(ctx.currentTime+.04)}
function volume(){plain.volume=Number($('input').value)/100;if(vol)vol.gain.setTargetAtTime(+$('input').value/100,ctx.currentTime,.03)}
function toggle(){
 if(!hasSelection&&!on){$('#shelf').click();return}
 if(!background){
 try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();vol=ctx.createGain();vol.gain.value=0;vol.connect(ctx.destination);volume();fft=ctx.createAnalyser();fft.fftSize=2048;fft.smoothingTimeConstant=.62;data=new Uint8Array(fft.frequencyBinCount);musicBus=ctx.createGain();fft.connect(musicBus);musicBus.connect(vol);for(let a of tracks)sources.push(ctx.createMediaElementSource(a))}
 ctx.resume();tick()}catch(e){direct=true}}on=!on;clearTimeout(timer);$('main').classList.toggle('on',on);$('#power').setAttribute('aria-pressed',on);
 cue(on)
}
$('#disc').onclick=$('#power').onclick=toggle;$('input').oninput=()=>{volume()};
$('#change').onclick=()=>$('#shelf').click();
mq.addEventListener('change',size);size()


$('#disc').setAttribute('aria-label','レコードジャケットと曲の解説');$('#disc').title='ジャケットを見る';
$('#sleeve').onclick=()=>$('#shelf').click();
$('#disc').onclick=()=>{
 if(!hasSelection){$('#shelf').click();return}
 $('#cover').classList.toggle('rock',!!which);$('#cover b').textContent=names[which];$('#cover span').textContent=which?'B   /   NICK JYAMON':'A   /   NICK JYAMON  •  SUNO';
 $('dialog p').textContent=which?'コロ助のオリジナル曲「Jazzy Rock」。C-VALの音源比較でも使っている一曲です。A面から切り替えたとき、金色のバーの動きがどう変わるかにもご注目ください。':'コロ助がこの試聴室のためにSunoで制作した「Amber Hours」（約3分50秒）。屋根裏の灯りを少し落として、レコードに針を下ろす夜をイメージしました。';
 if(which===2){$('#cover span').textContent='NICK JYAMON';$('dialog p').textContent=currentGenre+'　／　コロ助のオリジナル楽曲集より。'}
 $('dialog').showModal()
}
$('dialog').onclick=e=>{if(e.target===$('dialog'))$('dialog').close()}


function dropNeedle(){
 const t=ctx.currentTime
 const buf=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.47),ctx.sampleRate),x=buf.getChannelData(0);
 let f=0;for(let i=0;i<x.length;i++){let s=i/ctx.sampleRate;f=.78*f+.22*(Math.random()*2-1);x[i]=(.15*Math.sin(610*s)+.18*f)*Math.exp(-45*s)+.018*f*(1-s/.47)+(Math.random()<.0004?.042:0)}
 let b=ctx.createBufferSource();b.buffer=buf;b.connect(vol);cueSound=b;b.start(t)
}
const room=$('#room'),main=$('main');main.append($('#actions'));
let guideMode=0
room.dataset.hint='soft'
$('#guide').onclick=()=>{
 guideMode=(guideMode+1)%3
 room.dataset.hint=['soft','bright','off'][guideMode]
 room.classList.toggle('guide',guideMode===1)
 $('#guide').textContent='目印 · '+['ほのか','明るめ','なし'][guideMode]
}
let light=0;$('#light').onclick=()=>{light=(light+1)%3;main.dataset.light=light;main.dataset.lightStarted='true';$('#light').textContent='照明 · '+['自動','明るめ','深夜'][light]}
$('#shelf').onclick=()=>$('#collection').showModal()
root.querySelectorAll('#albums button').forEach((el,i)=>el.onclick=()=>{$('#collection').close();if(on)toggle();setSide(i);tracks[i].currentTime=0;toggle()})
const corners=[
['NEWS','お知らせ',55,17,53,48,'#news'],
['SHOP CHECK','店頭チェック',74,56,74,67,'sound-lab/equipment.html?view=my&mode=shop'],
['MY GEAR','マイ機材',78,35,91,45,'sound-lab/equipment.html?view=my&lang=ja'],
['SOUND LAB','音質比較',27,43,6,57,'#sound-lab'],
['AUDIO APPS','測定ツール',35,53,17,70,'#audio-apps'],
['MUSIC','音源・音楽',92,41,92,63,'shelf'],
['REPAIR & VIDEO','修理・動画',20,27,45,75,'#repair'],
['CREATORS','創作の輪',76,12,90,22,'#creators'],
['JAZZ MAP','ジャズ喫茶マップ',40,40,28,55,'jazz-map/']
]
const bar=document.createElement('nav');bar.id='nine';bar.setAttribute('aria-label','C-VAL メインメニュー')
$('#actions').querySelectorAll('a').forEach(e=>e.remove())
main.append(bar)
bar.insertAdjacentHTML('beforebegin','<aside id="roomHelp"><div><b>写真の光はショートカット</b>　レコード棚を押すと、すぐに選曲できます。</div></aside>')
const base='https://jyamon.github.io/'
function element(target){
 let el=document.createElement(target==='shelf'?'button':'a')
 if(target==='shelf')el.onclick=()=>$('#shelf').click()
 else{el.href=base+target;el.target='_blank';el.rel='noopener'}
 return el
}
function pin(a,x,y,mx,my){
 a.className='point';a.style.cssText='--x:'+x+'%;--y:'+y+'%;--mx:'+mx+'%;--my:'+my+'%';room.append(a)
}
corners.forEach(([en,ja,x,y,mx,my,target],i)=>{
 let a=element(target),b=document.getElementById("tab-"+en.toLowerCase().replace(" & video","").replaceAll(" ","-")),num=String(i+1)
 a.dataset.num=num;a.setAttribute('aria-label',num+' '+en+' '+ja)
 a.innerHTML='<span>'+ja+'</span>';pin(a,x,y,mx,my)
 if(target!=='shelf'){
  a.removeAttribute('target')
  a.onclick=e=>{e.preventDefault();b.click()}
 }
 for(let [one,other] of [[a,b],[b,a]])for(let ev of ['mouseenter','mouseleave','focus','blur'])one.addEventListener(ev,()=>other.classList.toggle('lit',ev==='mouseenter'||ev==='focus'))
})
for(let [name,x,y,mx,my,target] of [['照明',36,31,17,43,'#light'],['ジャケット',8,93,9,87,'#disc']]){
 let a=document.createElement('button');a.innerHTML='<span>'+name+'</span>';a.onclick=()=>$(target).click();pin(a,x,y,mx,my)
 if(target==='#light'){
  a.id='lightStartPoint';a.setAttribute('aria-label','ライトを点灯・調整');
  const arrow=document.createElement('strong');arrow.id='lightStartArrow';arrow.textContent='←';arrow.setAttribute('aria-hidden','true');a.append(arrow);
 }
}
const lightStartHint=document.createElement('div');lightStartHint.id='lightStartHint';lightStartHint.textContent='まずはライトをタップ！';room.append(lightStartHint);
const lightStartStyle=document.createElement('style');lightStartStyle.textContent=`
 #room #lightStartHint{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:5;pointer-events:none;white-space:nowrap;font:600 clamp(12px,3vw,15px)/1.4 system-ui,sans-serif;color:#fff1d0;text-shadow:0 1px 4px #000;background:#1b130dcc;border:1px solid #c29a58;border-radius:7px;padding:5px 10px}
 #room #lightStartPoint{z-index:4}
 #room #lightStartArrow{position:absolute;left:calc(50% + 9px);top:50%;transform:translateY(-50%);pointer-events:none;color:#ffe19a;font:900 clamp(24px,5.5vw,38px)/1 system-ui,sans-serif;text-shadow:0 1px 4px #000,0 0 8px #ffa62b;animation:light-start-pulse 1.65s ease-in-out infinite;white-space:nowrap}
 @keyframes light-start-pulse{0%,100%{opacity:1}50%{opacity:.28}}
 main[data-light-started] :is(#lightStartHint,#lightStartArrow),:host([data-immersive]) :is(#lightStartHint,#lightStartArrow){display:none!important}
 @media(prefers-reduced-motion:reduce){#room #lightStartArrow{animation:none}}
`;root.append(lightStartStyle);
let more=element('#music');more.textContent='MUSIC　全曲一覧を開く ↗';$('#collection form').before(more)
more.onclick=e=>{e.preventDefault();$('#collection').close();document.getElementById('tab-music').click()}
document.addEventListener('play',e=>{if(on&&e.target instanceof HTMLMediaElement)toggle()},true)
root.addEventListener('play',()=>{for(const el of document.querySelectorAll('audio,video'))if(!el.paused)el.pause()},true)



const catalog=[["This Road Leading to Tommorrow--明日へと続くこの道", "J-POP・ポップス", "/cval-media/music/audio/This%20Road%20Leading%20to%20Tommorrow--%E6%98%8E%E6%97%A5%E3%81%B8%E3%81%A8%E7%B6%9A%E3%81%8F%E3%81%93%E3%81%AE%E9%81%93.mp3"], ["あの日の続き", "J-POP・ポップス", "/cval-media/music/audio/%E3%81%82%E3%81%AE%E6%97%A5%E3%81%AE%E7%B6%9A%E3%81%8D.mp3"], ["幻影のオペラ-Phantom Diva Ver", "J-POP・ポップス", "/cval-media/music/audio/%E5%B9%BB%E5%BD%B1%E3%81%AE%E3%82%AA%E3%83%9A%E3%83%A9-Phantom%20Diva%20Ver.mp3"], ["星のきれいな夜には---On a Starry Night", "J-POP・ポップス", "/cval-media/music/audio/%E6%98%9F%E3%81%AE%E3%81%8D%E3%82%8C%E3%81%84%E3%81%AA%E5%A4%9C%E3%81%AB%E3%81%AF---On%20a%20Starry%20Night.mp3"], ["曲⑤【情報量・ポップス｜Detail Separation】", "J-POP・ポップス", "/cval-media/music/audio/%E6%9B%B2%E2%91%A4%E3%80%90%E6%83%85%E5%A0%B1%E9%87%8F%E3%83%BB%E3%83%9D%E3%83%83%E3%83%97%E3%82%B9%EF%BD%9CDetail%20Separation%E3%80%91.mp3"], ["白い足跡 〜blanc〜", "J-POP・ポップス", "/cval-media/music/audio/%E7%99%BD%E3%81%84%E8%B6%B3%E8%B7%A1%20%E3%80%9Cblanc%E3%80%9C.mp3"], ["遠くて近い、その場所の君と", "J-POP・ポップス", "/cval-media/music/audio/%E9%81%A0%E3%81%8F%E3%81%A6%E8%BF%91%E3%81%84%E3%80%81%E3%81%9D%E3%81%AE%E5%A0%B4%E6%89%80%E3%81%AE%E5%90%9B%E3%81%A8.mp3"], ["描きかけのストーリー", "J-POP・ポップス", "/cval-media/03-egakikake-no-story.mp3"], ["旅鳥 (Tabidori)", "J-POP・ポップス", "/cval-media/04-tabidori.mp3"], ["越えてゆけ (Go Beyond)", "J-POP・ポップス", "/cval-media/01-koete-yuke.mp3"], ["ことばより先に", "バラード", "/cval-media/music/audio/%E3%81%93%E3%81%A8%E3%81%B0%E3%82%88%E3%82%8A%E5%85%88%E3%81%AB.mp3"], ["透明な鼓動 — Translucent Heartbeat", "バラード", "/cval-media/music/audio/%E9%80%8F%E6%98%8E%E3%81%AA%E9%BC%93%E5%8B%95%20%E2%80%94%20Translucent%20Heartbeat.mp3"], ["Espresso coffee (Remastered)", "ジャズ", "/cval-media/music/audio/Espresso%20coffee%20(Remastered).mp3"], ["Snow Bossa Serenade2— 軽やかでおしゃれなボサノバクリスマス", "ボサノバ", "/cval-media/music/audio/Snow%20Bossa%20Serenade2%E2%80%94%20%E8%BB%BD%E3%82%84%E3%81%8B%E3%81%A7%E3%81%8A%E3%81%97%E3%82%83%E3%82%8C%E3%81%AA%E3%83%9C%E3%82%B5%E3%83%8E%E3%83%90%E3%82%AF%E3%83%AA%E3%82%B9%E3%83%9E%E3%82%B9.mp3"], ["泰然自若（TA I ZEN JI JYA KU）", "ロック", "/cval-media/music/audio/%E6%B3%B0%E7%84%B6%E8%87%AA%E8%8B%A5%EF%BC%88TA%20I%20ZEN%20JI%20JYA%20KU%EF%BC%89.mp3"], ["破裂する衝動 – Explosive Instinct", "ロック", "/cval-media/music/audio/%E7%A0%B4%E8%A3%82%E3%81%99%E3%82%8B%E8%A1%9D%E5%8B%95%20%E2%80%93%20Explosive%20Instinct.mp3"], ["Sunset Sugar", "ファンク・ソウル", "/cval-media/music/audio/Sunset%20Sugar.mp3"], ["ROMIJURI 2 deep night – DARK CLUB PIGMON MIX", "ダンス・EDM", "/cval-media/music/audio/ROMIJURI%202%20deep%20night%20%E2%80%93%20DARK%20CLUB%20PIGMON%20MIX.mp3"], ["評価用 クラシック", "クラシック", "/cval-media/08-check-classic.mp3"], ["Reveal Cue", "映画音楽・劇伴", "/cval-media/music/audio/Reveal%20Cue.mp3"], ["Temple of the Future", "映画音楽・劇伴", "/cval-media/music/audio/Temple%20of%20the%20Future.mp3"], ["ONE HEALTH — 叡智を結べ、未来を拓け —", "その他・企画曲", "/cval-media/music/audio/one-health.mp3"], ["声と楽器の星空", "その他・企画曲", "/cval-media/music/audio/%E5%A3%B0%E3%81%A8%E6%A5%BD%E5%99%A8%E3%81%AE%E6%98%9F%E7%A9%BA.mp3"], ["低域チェック", "その他・企画曲", "/cval-media/05-check-teiiki.mp3"], ["定位チェック", "その他・企画曲", "/cval-media/06-check-teii.mp3"], ["会長流儀 - Chairman's Taste", "その他・企画曲", "/cval-media/music/audio/%E4%BC%9A%E9%95%B7%E6%B5%81%E5%84%80%20-%20Chairman%27s%20Taste.mp3"]]
let currentGenre=''
const extra=new Audio()
extra.crossOrigin='anonymous';extra.loop=false;tracks.push(extra)
let endAt=0,tailTime=0
for(const a of tracks)a.addEventListener('ended',()=>{
 if(a!==tracks[which]||!on||phase!=='play')return
 tailTime=performance.now();timer=setTimeout(()=>{if(on&&!direct&&tracks[which]===a){swing=1;phase='runout';endAt=performance.now()+680;$('#status').textContent='演奏終了'}},lag*1000)
})
function setSide(i){
 hasSelection=true;main.classList.add('has-selection');which=i;updateCover()
 $('strong').textContent=names[i]
 $('#tag').textContent=(i===2?'C-VAL ORIGINAL':'SIDE '+(i?'B':'A'))+'　/　33⅓ RPM'
 $('#cover').classList.toggle('long',names[i].length>18)
}
$('#albums').insertAdjacentHTML('afterend','<input id="findSong" type="search" placeholder="曲名・ジャンルで絞り込み" aria-label="曲名・ジャンルで絞り込み"><small id="songCount"></small><div id="songs"></div>')
function listSongs(){
 const q=$('#findSong').value.trim().toLowerCase()
 const shelfRows=[{name:names[0],genre:'オリジナル・Suno版',side:0,art:0},{name:names[1],genre:'オリジナル・ジャズロック',side:1,art:1},...catalog.map(([name,genre,path],i)=>({name,genre,path,side:2,art:i+2}))]
 $('#songs').replaceChildren()
 for(const item of shelfRows){
 const {name,genre,path,side,art}=item
 if(!(name+' '+genre).toLowerCase().includes(q))continue
 const b=document.createElement('button'),info=document.createElement('small')
 b.textContent='▶　'+name;info.textContent=genre;const thumb=document.createElement('i');thumb.className='mini';thumb.style.backgroundImage=artwork(art);b.prepend(thumb);b.append(info)
 b.onclick=()=>{
 $('#collection').close()
 if(on)toggle()
 if(side===2){extra.src=new URL(path,base).href;currentGenre=genre;names[2]=name}
 setSide(side);try{tracks[side].currentTime=0}catch{};toggle()
 }
 $('#songs').append(b)
 }
 $('#songCount').textContent='収録曲　'+$('#songs').childElementCount+' / '+shelfRows.length+' 曲'
}
$('#findSong').oninput=listSongs
$('#shelf').onclick=()=>{$('#findSong').value='';listSongs();root.querySelector('#choices button').click();if(!$('#collection').open)$('#collection').showModal();$('#collection').scrollTop=0}
$('#change').onclick=()=>$('#shelf').click()


const library=[["クラシック音楽104選", "Antonio Vivaldi", "ヴィヴァルディ", "四季（全4協奏曲） RV 269, 315, 293, 297", "Antonio Vivaldi The Four Seasons I Musici", "https://open.spotify.com/search/Antonio%20Vivaldi%20The%20Four%20Seasons%20I%20Musici"], ["クラシック音楽104選", "Antonio Vivaldi", "ヴィヴァルディ", "調和の霊感 第6番 RV 356", "Antonio Vivaldi L'estro armonico Concerto No. 6 RV 356 I Musici", "https://open.spotify.com/search/Antonio%20Vivaldi%20L'estro%20armonico%20Concerto%20No.%206%20RV%20356%20I%20Musici"], ["クラシック音楽104選", "Antonio Vivaldi", "ヴィヴァルディ", "グローリア RV 589", "Antonio Vivaldi Gloria RV 589 John Eliot Gardiner", "https://open.spotify.com/search/Antonio%20Vivaldi%20Gloria%20RV%20589%20John%20Eliot%20Gardiner"], ["クラシック音楽104選", "Antonio Vivaldi", "ヴィヴァルディ", "2つのトランペットのための協奏曲 RV 537", "Antonio Vivaldi Concerto for Two Trumpets RV 537 Maurice André", "https://open.spotify.com/search/Antonio%20Vivaldi%20Concerto%20for%20Two%20Trumpets%20RV%20537%20Maurice%20Andr%C3%A9"], ["クラシック音楽104選", "Johann Sebastian Bach", "J.S.バッハ", "ゴルトベルク変奏曲 BWV 988", "Johann Sebastian Bach Goldberg Variations BWV 988 Glenn Gould", "https://open.spotify.com/search/Johann%20Sebastian%20Bach%20Goldberg%20Variations%20BWV%20988%20Glenn%20Gould"], ["クラシック音楽104選", "Johann Sebastian Bach", "J.S.バッハ", "無伴奏チェロ組曲 BWV 1007–1012", "Johann Sebastian Bach Cello Suites BWV 1007–1012 Yo-Yo Ma", "https://open.spotify.com/search/Johann%20Sebastian%20Bach%20Cello%20Suites%20BWV%201007%E2%80%931012%20Yo-Yo%20Ma"], ["クラシック音楽104選", "Johann Sebastian Bach", "J.S.バッハ", "ブランデンブルク協奏曲 BWV 1046–1051", "Johann Sebastian Bach Brandenburg Concertos Trevor Pinnock", "https://open.spotify.com/search/Johann%20Sebastian%20Bach%20Brandenburg%20Concertos%20Trevor%20Pinnock"], ["クラシック音楽104選", "Johann Sebastian Bach", "J.S.バッハ", "マタイ受難曲 BWV 244", "Johann Sebastian Bach St Matthew Passion BWV 244 John Eliot Gardiner", "https://open.spotify.com/search/Johann%20Sebastian%20Bach%20St%20Matthew%20Passion%20BWV%20244%20John%20Eliot%20Gardiner"], ["クラシック音楽104選", "George Frideric Handel", "ヘンデル", "メサイア HWV 56", "George Frideric Handel Messiah HWV 56 Christopher Hogwood", "https://open.spotify.com/search/George%20Frideric%20Handel%20Messiah%20HWV%2056%20Christopher%20Hogwood"], ["クラシック音楽104選", "George Frideric Handel", "ヘンデル", "水上の音楽 HWV 348–350", "George Frideric Handel Water Music Trevor Pinnock", "https://open.spotify.com/search/George%20Frideric%20Handel%20Water%20Music%20Trevor%20Pinnock"], ["クラシック音楽104選", "George Frideric Handel", "ヘンデル", "王宮の花火の音楽 HWV 351", "George Frideric Handel Music for the Royal Fireworks HWV 351 John Eliot Gardiner", "https://open.spotify.com/search/George%20Frideric%20Handel%20Music%20for%20the%20Royal%20Fireworks%20HWV%20351%20John%20Eliot%20Gardiner"], ["クラシック音楽104選", "George Frideric Handel", "ヘンデル", "ハープ協奏曲 変ロ長調 HWV 294", "George Frideric Handel Harp Concerto HWV 294 Marisa Robles", "https://open.spotify.com/search/George%20Frideric%20Handel%20Harp%20Concerto%20HWV%20294%20Marisa%20Robles"], ["クラシック音楽104選", "Joseph Haydn", "ハイドン", "交響曲第94番《驚愕》", "Joseph Haydn Symphony No. 94 Surprise Antal Dorati", "https://open.spotify.com/search/Joseph%20Haydn%20Symphony%20No.%2094%20Surprise%20Antal%20Dorati"], ["クラシック音楽104選", "Joseph Haydn", "ハイドン", "交響曲第104番《ロンドン》", "Joseph Haydn Symphony No. 104 London Colin Davis", "https://open.spotify.com/search/Joseph%20Haydn%20Symphony%20No.%20104%20London%20Colin%20Davis"], ["クラシック音楽104選", "Joseph Haydn", "ハイドン", "弦楽四重奏曲 Op.76-3《皇帝》", "Joseph Haydn String Quartet Op. 76 No. 3 Emperor Amadeus Quartet", "https://open.spotify.com/search/Joseph%20Haydn%20String%20Quartet%20Op.%2076%20No.%203%20Emperor%20Amadeus%20Quartet"], ["クラシック音楽104選", "Joseph Haydn", "ハイドン", "チェロ協奏曲第1番 ハ長調 Hob.VIIb:1", "Joseph Haydn Cello Concerto No. 1 C major Jacqueline du Pré", "https://open.spotify.com/search/Joseph%20Haydn%20Cello%20Concerto%20No.%201%20C%20major%20Jacqueline%20du%20Pr%C3%A9"], ["クラシック音楽104選", "Wolfgang Amadeus Mozart", "モーツァルト", "交響曲第40番 K.550", "Wolfgang Amadeus Mozart Symphony No. 40 K.550 Karl Böhm", "https://open.spotify.com/search/Wolfgang%20Amadeus%20Mozart%20Symphony%20No.%2040%20K.550%20Karl%20B%C3%B6hm"], ["クラシック音楽104選", "Wolfgang Amadeus Mozart", "モーツァルト", "ピアノ協奏曲第21番 K.467", "Wolfgang Amadeus Mozart Piano Concerto No. 21 K.467 Daniel Barenboim", "https://open.spotify.com/search/Wolfgang%20Amadeus%20Mozart%20Piano%20Concerto%20No.%2021%20K.467%20Daniel%20Barenboim"], ["クラシック音楽104選", "Wolfgang Amadeus Mozart", "モーツァルト", "レクイエム K.626", "Wolfgang Amadeus Mozart Requiem K.626 John Eliot Gardiner", "https://open.spotify.com/search/Wolfgang%20Amadeus%20Mozart%20Requiem%20K.626%20John%20Eliot%20Gardiner"], ["クラシック音楽104選", "Wolfgang Amadeus Mozart", "モーツァルト", "歌劇《魔笛》 K.620", "Wolfgang Amadeus Mozart Die Zauberflöte K.620 Karl Böhm", "https://open.spotify.com/search/Wolfgang%20Amadeus%20Mozart%20Die%20Zauberfl%C3%B6te%20K.620%20Karl%20B%C3%B6hm"], ["クラシック音楽104選", "Ludwig van Beethoven", "ベートーヴェン", "交響曲第5番《運命》 Op.67", "Ludwig van Beethoven Symphony No. 5 Op.67 Carlos Kleiber", "https://open.spotify.com/search/Ludwig%20van%20Beethoven%20Symphony%20No.%205%20Op.67%20Carlos%20Kleiber"], ["クラシック音楽104選", "Ludwig van Beethoven", "ベートーヴェン", "交響曲第9番《合唱付き》 Op.125", "Ludwig van Beethoven Symphony No. 9 Op.125 Wilhelm Furtwängler", "https://open.spotify.com/search/Ludwig%20van%20Beethoven%20Symphony%20No.%209%20Op.125%20Wilhelm%20Furtw%C3%A4ngler"], ["クラシック音楽104選", "Ludwig van Beethoven", "ベートーヴェン", "ピアノソナタ第14番《月光》 Op.27-2", "Ludwig van Beethoven Piano Sonata No. 14 Moonlight Wilhelm Kempff", "https://open.spotify.com/search/Ludwig%20van%20Beethoven%20Piano%20Sonata%20No.%2014%20Moonlight%20Wilhelm%20Kempff"], ["クラシック音楽104選", "Ludwig van Beethoven", "ベートーヴェン", "ヴァイオリン協奏曲 Op.61", "Ludwig van Beethoven Violin Concerto Op.61 David Oistrakh", "https://open.spotify.com/search/Ludwig%20van%20Beethoven%20Violin%20Concerto%20Op.61%20David%20Oistrakh"], ["クラシック音楽104選", "Franz Schubert", "シューベルト", "歌曲集《冬の旅》 D.911", "Franz Schubert Winterreise D.911 Dietrich Fischer-Dieskau Gerald Moore", "https://open.spotify.com/search/Franz%20Schubert%20Winterreise%20D.911%20Dietrich%20Fischer-Dieskau%20Gerald%20Moore"], ["クラシック音楽104選", "Franz Schubert", "シューベルト", "ピアノ五重奏曲《ます》 D.667", "Franz Schubert Trout Quintet D.667 Alfred Brendel", "https://open.spotify.com/search/Franz%20Schubert%20Trout%20Quintet%20D.667%20Alfred%20Brendel"], ["クラシック音楽104選", "Franz Schubert", "シューベルト", "交響曲《未完成》 D.759", "Franz Schubert Unfinished Symphony D.759 Carlos Kleiber", "https://open.spotify.com/search/Franz%20Schubert%20Unfinished%20Symphony%20D.759%20Carlos%20Kleiber"], ["クラシック音楽104選", "Franz Schubert", "シューベルト", "ピアノソナタ第21番 D.960", "Franz Schubert Piano Sonata D.960 Mitsuko Uchida", "https://open.spotify.com/search/Franz%20Schubert%20Piano%20Sonata%20D.960%20Mitsuko%20Uchida"], ["クラシック音楽104選", "Felix Mendelssohn", "メンデルスゾーン", "ヴァイオリン協奏曲 ホ短調 Op.64", "Felix Mendelssohn Violin Concerto Op.64 Jascha Heifetz", "https://open.spotify.com/search/Felix%20Mendelssohn%20Violin%20Concerto%20Op.64%20Jascha%20Heifetz"], ["クラシック音楽104選", "Felix Mendelssohn", "メンデルスゾーン", "交響曲第4番《イタリア》 Op.90", "Felix Mendelssohn Symphony No. 4 Italian Claudio Abbado", "https://open.spotify.com/search/Felix%20Mendelssohn%20Symphony%20No.%204%20Italian%20Claudio%20Abbado"], ["クラシック音楽104選", "Felix Mendelssohn", "メンデルスゾーン", "劇音楽《夏の夜の夢》", "Felix Mendelssohn A Midsummer Night's Dream André Previn", "https://open.spotify.com/search/Felix%20Mendelssohn%20A%20Midsummer%20Night's%20Dream%20Andr%C3%A9%20Previn"], ["クラシック音楽104選", "Felix Mendelssohn", "メンデルスゾーン", "無言歌集", "Felix Mendelssohn Songs Without Words Daniel Barenboim", "https://open.spotify.com/search/Felix%20Mendelssohn%20Songs%20Without%20Words%20Daniel%20Barenboim"], ["クラシック音楽104選", "Robert Schumann", "シューマン", "子供の情景 Op.15", "Robert Schumann Kinderszenen Op.15 Vladimir Horowitz", "https://open.spotify.com/search/Robert%20Schumann%20Kinderszenen%20Op.15%20Vladimir%20Horowitz"], ["クラシック音楽104選", "Robert Schumann", "シューマン", "ピアノ協奏曲 イ短調 Op.54", "Robert Schumann Piano Concerto Op.54 Martha Argerich", "https://open.spotify.com/search/Robert%20Schumann%20Piano%20Concerto%20Op.54%20Martha%20Argerich"], ["クラシック音楽104選", "Robert Schumann", "シューマン", "幻想曲 ハ長調 Op.17", "Robert Schumann Fantaisie Op.17 Sviatoslav Richter", "https://open.spotify.com/search/Robert%20Schumann%20Fantaisie%20Op.17%20Sviatoslav%20Richter"], ["クラシック音楽104選", "Robert Schumann", "シューマン", "交響曲第3番《ライン》 Op.97", "Robert Schumann Symphony No. 3 Rhenish George Szell", "https://open.spotify.com/search/Robert%20Schumann%20Symphony%20No.%203%20Rhenish%20George%20Szell"], ["クラシック音楽104選", "Frédéric Chopin", "ショパン", "ノクターン第2番 変ホ長調 Op.9-2", "Frédéric Chopin Nocturne Op.9 No.2 Arthur Rubinstein", "https://open.spotify.com/search/Fr%C3%A9d%C3%A9ric%20Chopin%20Nocturne%20Op.9%20No.2%20Arthur%20Rubinstein"], ["クラシック音楽104選", "Frédéric Chopin", "ショパン", "バラード第1番 Op.23", "Frédéric Chopin Ballade No.1 Op.23 Krystian Zimerman", "https://open.spotify.com/search/Fr%C3%A9d%C3%A9ric%20Chopin%20Ballade%20No.1%20Op.23%20Krystian%20Zimerman"], ["クラシック音楽104選", "Frédéric Chopin", "ショパン", "ピアノ協奏曲第1番 Op.11", "Frédéric Chopin Piano Concerto No.1 Op.11 Martha Argerich", "https://open.spotify.com/search/Fr%C3%A9d%C3%A9ric%20Chopin%20Piano%20Concerto%20No.1%20Op.11%20Martha%20Argerich"], ["クラシック音楽104選", "Frédéric Chopin", "ショパン", "練習曲集 Op.10", "Frédéric Chopin Études Op.10 Maurizio Pollini", "https://open.spotify.com/search/Fr%C3%A9d%C3%A9ric%20Chopin%20%C3%89tudes%20Op.10%20Maurizio%20Pollini"], ["クラシック音楽104選", "Franz Liszt", "リスト", "愛の夢 第3番 S.541-3", "Franz Liszt Liebestraum No.3 Jorge Bolet", "https://open.spotify.com/search/Franz%20Liszt%20Liebestraum%20No.3%20Jorge%20Bolet"], ["クラシック音楽104選", "Franz Liszt", "リスト", "ラ・カンパネラ S.141-3", "Franz Liszt La campanella Evgeny Kissin", "https://open.spotify.com/search/Franz%20Liszt%20La%20campanella%20Evgeny%20Kissin"], ["クラシック音楽104選", "Franz Liszt", "リスト", "ピアノソナタ ロ短調 S.178", "Franz Liszt Piano Sonata in B minor Martha Argerich", "https://open.spotify.com/search/Franz%20Liszt%20Piano%20Sonata%20in%20B%20minor%20Martha%20Argerich"], ["クラシック音楽104選", "Franz Liszt", "リスト", "交響詩《前奏曲》 S.97", "Franz Liszt Les préludes Herbert von Karajan", "https://open.spotify.com/search/Franz%20Liszt%20Les%20pr%C3%A9ludes%20Herbert%20von%20Karajan"], ["クラシック音楽104選", "Johannes Brahms", "ブラームス", "交響曲第1番 Op.68", "Johannes Brahms Symphony No.1 Op.68 Karl Böhm", "https://open.spotify.com/search/Johannes%20Brahms%20Symphony%20No.1%20Op.68%20Karl%20B%C3%B6hm"], ["クラシック音楽104選", "Johannes Brahms", "ブラームス", "交響曲第4番 Op.98", "Johannes Brahms Symphony No.4 Op.98 Carlos Kleiber", "https://open.spotify.com/search/Johannes%20Brahms%20Symphony%20No.4%20Op.98%20Carlos%20Kleiber"], ["クラシック音楽104選", "Johannes Brahms", "ブラームス", "ヴァイオリン協奏曲 Op.77", "Johannes Brahms Violin Concerto Op.77 Anne-Sophie Mutter", "https://open.spotify.com/search/Johannes%20Brahms%20Violin%20Concerto%20Op.77%20Anne-Sophie%20Mutter"], ["クラシック音楽104選", "Johannes Brahms", "ブラームス", "間奏曲 イ長調 Op.118-2", "Johannes Brahms Intermezzo Op.118 No.2 Radu Lupu", "https://open.spotify.com/search/Johannes%20Brahms%20Intermezzo%20Op.118%20No.2%20Radu%20Lupu"], ["クラシック音楽104選", "Richard Wagner", "ワーグナー", "楽劇《トリスタンとイゾルデ》前奏曲と愛の死", "Richard Wagner Tristan und Isolde Prelude and Liebestod Wilhelm Furtwängler", "https://open.spotify.com/search/Richard%20Wagner%20Tristan%20und%20Isolde%20Prelude%20and%20Liebestod%20Wilhelm%20Furtw%C3%A4ngler"], ["クラシック音楽104選", "Richard Wagner", "ワーグナー", "楽劇《ワルキューレ》 ワルキューレの騎行", "Richard Wagner Ride of the Valkyries Georg Solti", "https://open.spotify.com/search/Richard%20Wagner%20Ride%20of%20the%20Valkyries%20Georg%20Solti"], ["クラシック音楽104選", "Richard Wagner", "ワーグナー", "歌劇《タンホイザー》序曲", "Richard Wagner Tannhäuser Overture Herbert von Karajan", "https://open.spotify.com/search/Richard%20Wagner%20Tannh%C3%A4user%20Overture%20Herbert%20von%20Karajan"], ["クラシック音楽104選", "Richard Wagner", "ワーグナー", "楽劇《パルジファル》前奏曲", "Richard Wagner Parsifal Prelude Hans Knappertsbusch", "https://open.spotify.com/search/Richard%20Wagner%20Parsifal%20Prelude%20Hans%20Knappertsbusch"], ["クラシック音楽104選", "Giuseppe Verdi", "ヴェルディ", "歌劇《椿姫》", "Giuseppe Verdi La traviata Maria Callas", "https://open.spotify.com/search/Giuseppe%20Verdi%20La%20traviata%20Maria%20Callas"], ["クラシック音楽104選", "Giuseppe Verdi", "ヴェルディ", "歌劇《リゴレット》", "Giuseppe Verdi Rigoletto Luciano Pavarotti Joan Sutherland", "https://open.spotify.com/search/Giuseppe%20Verdi%20Rigoletto%20Luciano%20Pavarotti%20Joan%20Sutherland"], ["クラシック音楽104選", "Giuseppe Verdi", "ヴェルディ", "歌劇《アイーダ》", "Giuseppe Verdi Aida Leontyne Price", "https://open.spotify.com/search/Giuseppe%20Verdi%20Aida%20Leontyne%20Price"], ["クラシック音楽104選", "Giuseppe Verdi", "ヴェルディ", "レクイエム", "Giuseppe Verdi Messa da Requiem Riccardo Muti", "https://open.spotify.com/search/Giuseppe%20Verdi%20Messa%20da%20Requiem%20Riccardo%20Muti"], ["クラシック音楽104選", "Pyotr Ilyich Tchaikovsky", "チャイコフスキー", "ピアノ協奏曲第1番 Op.23", "Pyotr Ilyich Tchaikovsky Piano Concerto No.1 Op.23 Van Cliburn", "https://open.spotify.com/search/Pyotr%20Ilyich%20Tchaikovsky%20Piano%20Concerto%20No.1%20Op.23%20Van%20Cliburn"], ["クラシック音楽104選", "Pyotr Ilyich Tchaikovsky", "チャイコフスキー", "ヴァイオリン協奏曲 Op.35", "Pyotr Ilyich Tchaikovsky Violin Concerto Op.35 Itzhak Perlman", "https://open.spotify.com/search/Pyotr%20Ilyich%20Tchaikovsky%20Violin%20Concerto%20Op.35%20Itzhak%20Perlman"], ["クラシック音楽104選", "Pyotr Ilyich Tchaikovsky", "チャイコフスキー", "バレエ《白鳥の湖》 Op.20", "Pyotr Ilyich Tchaikovsky Swan Lake Op.20 André Previn", "https://open.spotify.com/search/Pyotr%20Ilyich%20Tchaikovsky%20Swan%20Lake%20Op.20%20Andr%C3%A9%20Previn"], ["クラシック音楽104選", "Pyotr Ilyich Tchaikovsky", "チャイコフスキー", "交響曲第6番《悲愴》 Op.74", "Pyotr Ilyich Tchaikovsky Symphony No.6 Pathétique Evgeny Mravinsky", "https://open.spotify.com/search/Pyotr%20Ilyich%20Tchaikovsky%20Symphony%20No.6%20Path%C3%A9tique%20Evgeny%20Mravinsky"], ["クラシック音楽104選", "Antonín Dvořák", "ドヴォルザーク", "交響曲第9番《新世界より》 Op.95", "Antonín Dvořák Symphony No.9 From the New World Rafael Kubelík", "https://open.spotify.com/search/Anton%C3%ADn%20Dvo%C5%99%C3%A1k%20Symphony%20No.9%20From%20the%20New%20World%20Rafael%20Kubel%C3%ADk"], ["クラシック音楽104選", "Antonín Dvořák", "ドヴォルザーク", "チェロ協奏曲 ロ短調 Op.104", "Antonín Dvořák Cello Concerto Op.104 Mstislav Rostropovich", "https://open.spotify.com/search/Anton%C3%ADn%20Dvo%C5%99%C3%A1k%20Cello%20Concerto%20Op.104%20Mstislav%20Rostropovich"], ["クラシック音楽104選", "Antonín Dvořák", "ドヴォルザーク", "弦楽四重奏曲第12番《アメリカ》 Op.96", "Antonín Dvořák American Quartet Op.96 Juilliard Quartet", "https://open.spotify.com/search/Anton%C3%ADn%20Dvo%C5%99%C3%A1k%20American%20Quartet%20Op.96%20Juilliard%20Quartet"], ["クラシック音楽104選", "Antonín Dvořák", "ドヴォルザーク", "スラヴ舞曲集 Op.46", "Antonín Dvořák Slavonic Dances Op.46 Rafael Kubelík", "https://open.spotify.com/search/Anton%C3%ADn%20Dvo%C5%99%C3%A1k%20Slavonic%20Dances%20Op.46%20Rafael%20Kubel%C3%ADk"], ["クラシック音楽104選", "Camille Saint-Saëns", "サン＝サーンス", "組曲《動物の謝肉祭》", "Camille Saint-Saëns Carnival of the Animals Martha Argerich", "https://open.spotify.com/search/Camille%20Saint-Sa%C3%ABns%20Carnival%20of%20the%20Animals%20Martha%20Argerich"], ["クラシック音楽104選", "Camille Saint-Saëns", "サン＝サーンス", "交響曲第3番《オルガン付き》 Op.78", "Camille Saint-Saëns Symphony No.3 Organ Charles Munch", "https://open.spotify.com/search/Camille%20Saint-Sa%C3%ABns%20Symphony%20No.3%20Organ%20Charles%20Munch"], ["クラシック音楽104選", "Camille Saint-Saëns", "サン＝サーンス", "序奏とロンド・カプリチオーソ Op.28", "Camille Saint-Saëns Introduction and Rondo Capriccioso Jascha Heifetz", "https://open.spotify.com/search/Camille%20Saint-Sa%C3%ABns%20Introduction%20and%20Rondo%20Capriccioso%20Jascha%20Heifetz"], ["クラシック音楽104選", "Camille Saint-Saëns", "サン＝サーンス", "ピアノ協奏曲第2番 Op.22", "Camille Saint-Saëns Piano Concerto No.2 Op.22 Jean-Yves Thibaudet", "https://open.spotify.com/search/Camille%20Saint-Sa%C3%ABns%20Piano%20Concerto%20No.2%20Op.22%20Jean-Yves%20Thibaudet"], ["クラシック音楽104選", "Edvard Grieg", "グリーグ", "ピアノ協奏曲 イ短調 Op.16", "Edvard Grieg Piano Concerto Op.16 Leif Ove Andsnes", "https://open.spotify.com/search/Edvard%20Grieg%20Piano%20Concerto%20Op.16%20Leif%20Ove%20Andsnes"], ["クラシック音楽104選", "Edvard Grieg", "グリーグ", "《ペール・ギュント》第1組曲 Op.46", "Edvard Grieg Peer Gynt Suite No.1 Op.46 Herbert von Karajan", "https://open.spotify.com/search/Edvard%20Grieg%20Peer%20Gynt%20Suite%20No.1%20Op.46%20Herbert%20von%20Karajan"], ["クラシック音楽104選", "Edvard Grieg", "グリーグ", "《ペール・ギュント》第2組曲 Op.55", "Edvard Grieg Peer Gynt Suite No.2 Op.55 Herbert von Karajan", "https://open.spotify.com/search/Edvard%20Grieg%20Peer%20Gynt%20Suite%20No.2%20Op.55%20Herbert%20von%20Karajan"], ["クラシック音楽104選", "Edvard Grieg", "グリーグ", "ホルベルク組曲 Op.40", "Edvard Grieg Holberg Suite Op.40 Neville Marriner", "https://open.spotify.com/search/Edvard%20Grieg%20Holberg%20Suite%20Op.40%20Neville%20Marriner"], ["クラシック音楽104選", "Enrique Granados", "エンリケ・グラナドス", "詩的なワルツ集", "Enrique Granados Valses poéticos Alicia de Larrocha", "https://open.spotify.com/track/0ZRCrFeFpM07l3e0a49wgP"], ["クラシック音楽104選", "Enrique Granados", "エンリケ・グラナドス", "スペイン舞曲集（12曲）", "Enrique Granados 12 Danzas españolas Alicia de Larrocha", "https://open.spotify.com/album/3QjsmiMRrN776Q7Z4wA7Dx"], ["クラシック音楽104選", "Enrique Granados", "エンリケ・グラナドス", "ゴイェスカス（ピアノ組曲）", "Enrique Granados Goyescas piano suite Alicia de Larrocha", "https://open.spotify.com/search/Enrique%20Granados%20Goyescas%20piano%20suite%20Alicia%20de%20Larrocha"], ["クラシック音楽104選", "Enrique Granados", "エンリケ・グラナドス", "演奏会用アレグロ", "Enrique Granados Allegro de concierto Alicia de Larrocha", "https://open.spotify.com/search/Enrique%20Granados%20Allegro%20de%20concierto%20Alicia%20de%20Larrocha"], ["クラシック音楽104選", "Claude Debussy", "ドビュッシー", "ベルガマスク組曲《月の光》", "Claude Debussy Clair de lune Pascal Rogé", "https://open.spotify.com/search/Claude%20Debussy%20Clair%20de%20lune%20Pascal%20Rog%C3%A9"], ["クラシック音楽104選", "Claude Debussy", "ドビュッシー", "牧神の午後への前奏曲", "Claude Debussy Prélude à l'après-midi d'un faune Pierre Boulez", "https://open.spotify.com/search/Claude%20Debussy%20Pr%C3%A9lude%20%C3%A0%20l'apr%C3%A8s-midi%20d'un%20faune%20Pierre%20Boulez"], ["クラシック音楽104選", "Claude Debussy", "ドビュッシー", "交響詩《海》", "Claude Debussy La mer Pierre Boulez", "https://open.spotify.com/search/Claude%20Debussy%20La%20mer%20Pierre%20Boulez"], ["クラシック音楽104選", "Claude Debussy", "ドビュッシー", "前奏曲集 第1巻", "Claude Debussy Préludes Book 1 Arturo Benedetti Michelangeli", "https://open.spotify.com/search/Claude%20Debussy%20Pr%C3%A9ludes%20Book%201%20Arturo%20Benedetti%20Michelangeli"], ["クラシック音楽104選", "Maurice Ravel", "ラヴェル", "ボレロ", "Maurice Ravel Boléro Charles Dutoit", "https://open.spotify.com/search/Maurice%20Ravel%20Bol%C3%A9ro%20Charles%20Dutoit"], ["クラシック音楽104選", "Maurice Ravel", "ラヴェル", "ダフニスとクロエ 第2組曲", "Maurice Ravel Daphnis et Chloé Suite No.2 Charles Dutoit", "https://open.spotify.com/search/Maurice%20Ravel%20Daphnis%20et%20Chlo%C3%A9%20Suite%20No.2%20Charles%20Dutoit"], ["クラシック音楽104選", "Maurice Ravel", "ラヴェル", "ピアノ協奏曲 ト長調", "Maurice Ravel Piano Concerto in G Martha Argerich", "https://open.spotify.com/search/Maurice%20Ravel%20Piano%20Concerto%20in%20G%20Martha%20Argerich"], ["クラシック音楽104選", "Maurice Ravel", "ラヴェル", "亡き王女のためのパヴァーヌ", "Maurice Ravel Pavane pour une infante défunte Pascal Rogé", "https://open.spotify.com/search/Maurice%20Ravel%20Pavane%20pour%20une%20infante%20d%C3%A9funte%20Pascal%20Rog%C3%A9"], ["クラシック音楽104選", "Sergei Rachmaninoff", "ラフマニノフ", "ピアノ協奏曲第2番 Op.18", "Sergei Rachmaninoff Piano Concerto No.2 Op.18 Sviatoslav Richter", "https://open.spotify.com/search/Sergei%20Rachmaninoff%20Piano%20Concerto%20No.2%20Op.18%20Sviatoslav%20Richter"], ["クラシック音楽104選", "Sergei Rachmaninoff", "ラフマニノフ", "ピアノ協奏曲第3番 Op.30", "Sergei Rachmaninoff Piano Concerto No.3 Op.30 Vladimir Horowitz", "https://open.spotify.com/search/Sergei%20Rachmaninoff%20Piano%20Concerto%20No.3%20Op.30%20Vladimir%20Horowitz"], ["クラシック音楽104選", "Sergei Rachmaninoff", "ラフマニノフ", "パガニーニの主題による狂詩曲 Op.43", "Sergei Rachmaninoff Rhapsody on a Theme of Paganini Artur Rubinstein", "https://open.spotify.com/search/Sergei%20Rachmaninoff%20Rhapsody%20on%20a%20Theme%20of%20Paganini%20Artur%20Rubinstein"], ["クラシック音楽104選", "Sergei Rachmaninoff", "ラフマニノフ", "前奏曲 嬰ハ短調 Op.3-2", "Sergei Rachmaninoff Prelude Op.3 No.2 Sergei Rachmaninoff", "https://open.spotify.com/search/Sergei%20Rachmaninoff%20Prelude%20Op.3%20No.2%20Sergei%20Rachmaninoff"], ["クラシック音楽104選", "Gustav Mahler", "マーラー", "交響曲第1番《巨人》", "Gustav Mahler Symphony No.1 Titan Leonard Bernstein", "https://open.spotify.com/search/Gustav%20Mahler%20Symphony%20No.1%20Titan%20Leonard%20Bernstein"], ["クラシック音楽104選", "Gustav Mahler", "マーラー", "交響曲第2番《復活》", "Gustav Mahler Symphony No.2 Resurrection Leonard Bernstein", "https://open.spotify.com/search/Gustav%20Mahler%20Symphony%20No.2%20Resurrection%20Leonard%20Bernstein"], ["クラシック音楽104選", "Gustav Mahler", "マーラー", "交響曲第5番", "Gustav Mahler Symphony No.5 Claudio Abbado", "https://open.spotify.com/search/Gustav%20Mahler%20Symphony%20No.5%20Claudio%20Abbado"], ["クラシック音楽104選", "Gustav Mahler", "マーラー", "大地の歌", "Gustav Mahler Das Lied von der Erde Bruno Walter", "https://open.spotify.com/search/Gustav%20Mahler%20Das%20Lied%20von%20der%20Erde%20Bruno%20Walter"], ["クラシック音楽104選", "Giacomo Puccini", "プッチーニ", "歌劇《ラ・ボエーム》", "Giacomo Puccini La bohème Luciano Pavarotti Mirella Freni", "https://open.spotify.com/search/Giacomo%20Puccini%20La%20boh%C3%A8me%20Luciano%20Pavarotti%20Mirella%20Freni"], ["クラシック音楽104選", "Giacomo Puccini", "プッチーニ", "歌劇《トスカ》", "Giacomo Puccini Tosca Maria Callas", "https://open.spotify.com/search/Giacomo%20Puccini%20Tosca%20Maria%20Callas"], ["クラシック音楽104選", "Giacomo Puccini", "プッチーニ", "歌劇《蝶々夫人》", "Giacomo Puccini Madama Butterfly Renata Tebaldi", "https://open.spotify.com/search/Giacomo%20Puccini%20Madama%20Butterfly%20Renata%20Tebaldi"], ["クラシック音楽104選", "Giacomo Puccini", "プッチーニ", "歌劇《トゥーランドット》", "Giacomo Puccini Turandot Joan Sutherland Luciano Pavarotti", "https://open.spotify.com/search/Giacomo%20Puccini%20Turandot%20Joan%20Sutherland%20Luciano%20Pavarotti"], ["クラシック音楽104選", "Igor Stravinsky", "ストラヴィンスキー", "バレエ《火の鳥》組曲", "Igor Stravinsky The Firebird Suite Igor Stravinsky", "https://open.spotify.com/search/Igor%20Stravinsky%20The%20Firebird%20Suite%20Igor%20Stravinsky"], ["クラシック音楽104選", "Igor Stravinsky", "ストラヴィンスキー", "バレエ《春の祭典》", "Igor Stravinsky The Rite of Spring Pierre Boulez", "https://open.spotify.com/search/Igor%20Stravinsky%20The%20Rite%20of%20Spring%20Pierre%20Boulez"], ["クラシック音楽104選", "Igor Stravinsky", "ストラヴィンスキー", "バレエ《ペトルーシュカ》", "Igor Stravinsky Petrushka Igor Stravinsky", "https://open.spotify.com/search/Igor%20Stravinsky%20Petrushka%20Igor%20Stravinsky"], ["クラシック音楽104選", "Igor Stravinsky", "ストラヴィンスキー", "バレエ《プルチネルラ》組曲", "Igor Stravinsky Pulcinella Suite Claudio Abbado", "https://open.spotify.com/search/Igor%20Stravinsky%20Pulcinella%20Suite%20Claudio%20Abbado"], ["クラシック音楽104選", "Dmitri Shostakovich", "ショスタコーヴィチ", "交響曲第5番 Op.47", "Dmitri Shostakovich Symphony No.5 Op.47 Evgeny Mravinsky", "https://open.spotify.com/search/Dmitri%20Shostakovich%20Symphony%20No.5%20Op.47%20Evgeny%20Mravinsky"], ["クラシック音楽104選", "Dmitri Shostakovich", "ショスタコーヴィチ", "交響曲第7番《レニングラード》 Op.60", "Dmitri Shostakovich Symphony No.7 Leningrad Leonard Bernstein", "https://open.spotify.com/search/Dmitri%20Shostakovich%20Symphony%20No.7%20Leningrad%20Leonard%20Bernstein"], ["クラシック音楽104選", "Dmitri Shostakovich", "ショスタコーヴィチ", "弦楽四重奏曲第8番 Op.110", "Dmitri Shostakovich String Quartet No.8 Op.110 Borodin Quartet", "https://open.spotify.com/search/Dmitri%20Shostakovich%20String%20Quartet%20No.8%20Op.110%20Borodin%20Quartet"], ["クラシック音楽104選", "Dmitri Shostakovich", "ショスタコーヴィチ", "ピアノ協奏曲第2番 Op.102", "Dmitri Shostakovich Piano Concerto No.2 Op.102 Dmitri Shostakovich", "https://open.spotify.com/search/Dmitri%20Shostakovich%20Piano%20Concerto%20No.2%20Op.102%20Dmitri%20Shostakovich"], ["ジャズ（海外編）", "Bill Evans", "ビル・エヴァンス", "Waltz for Debby", "Bill Evans Waltz for Debby", "https://open.spotify.com/track/7zHB4WkRyH9CzAUkJTljDQ"], ["ジャズ（海外編）", "Bill Evans", "ビル・エヴァンス", "My Foolish Heart", "Bill Evans My Foolish Heart", "https://open.spotify.com/search/Bill%20Evans%20My%20Foolish%20Heart"], ["ジャズ（海外編）", "Bill Evans", "ビル・エヴァンス", "Alice in Wonderland", "Bill Evans Alice in Wonderland", "https://open.spotify.com/search/Bill%20Evans%20Alice%20in%20Wonderland"], ["ジャズ（海外編）", "Bill Evans", "ビル・エヴァンス", "Nardis", "Bill Evans Nardis", "https://open.spotify.com/search/Bill%20Evans%20Nardis"], ["ジャズ（海外編）", "Bill Evans", "ビル・エヴァンス", "You Must Believe in Spring", "Bill Evans You Must Believe in Spring", "https://open.spotify.com/search/Bill%20Evans%20You%20Must%20Believe%20in%20Spring"], ["ジャズ（海外編）", "Oscar Peterson Trio", "オスカー・ピーターソン", "Hymn to Freedom", "Oscar Peterson Trio Hymn to Freedom", "https://open.spotify.com/search/Oscar%20Peterson%20Trio%20Hymn%20to%20Freedom"], ["ジャズ（海外編）", "Oscar Peterson Trio", "オスカー・ピーターソン", "Night Train", "Oscar Peterson Trio Night Train", "https://open.spotify.com/search/Oscar%20Peterson%20Trio%20Night%20Train"], ["ジャズ（海外編）", "Oscar Peterson Trio", "オスカー・ピーターソン", "C Jam Blues", "Oscar Peterson Trio C Jam Blues", "https://open.spotify.com/search/Oscar%20Peterson%20Trio%20C%20Jam%20Blues"], ["ジャズ（海外編）", "Oscar Peterson Trio", "オスカー・ピーターソン", "Georgia on My Mind", "Oscar Peterson Trio Georgia on My Mind", "https://open.spotify.com/search/Oscar%20Peterson%20Trio%20Georgia%20on%20My%20Mind"], ["ジャズ（海外編）", "Oscar Peterson Trio", "オスカー・ピーターソン", "I Got It Bad (and That Ain't Good)", "Oscar Peterson Trio I Got It Bad (and That Ain't Good)", "https://open.spotify.com/search/Oscar%20Peterson%20Trio%20I%20Got%20It%20Bad%20(and%20That%20Ain't%20Good)"], ["ジャズ（海外編）", "Miles Davis", "マイルス・デイヴィス", "So What", "Miles Davis So What", "https://open.spotify.com/track/7jeR2pp25RQz7zZBK8H9sl"], ["ジャズ（海外編）", "Miles Davis", "マイルス・デイヴィス", "Blue in Green", "Miles Davis Blue in Green", "https://open.spotify.com/search/Miles%20Davis%20Blue%20in%20Green"], ["ジャズ（海外編）", "Miles Davis", "マイルス・デイヴィス", "Bye Bye Blackbird", "Miles Davis Bye Bye Blackbird", "https://open.spotify.com/search/Miles%20Davis%20Bye%20Bye%20Blackbird"], ["ジャズ（海外編）", "Miles Davis", "マイルス・デイヴィス", "Someday My Prince Will Come", "Miles Davis Someday My Prince Will Come", "https://open.spotify.com/search/Miles%20Davis%20Someday%20My%20Prince%20Will%20Come"], ["ジャズ（海外編）", "Miles Davis", "マイルス・デイヴィス", "If I Were a Bell", "Miles Davis If I Were a Bell", "https://open.spotify.com/search/Miles%20Davis%20If%20I%20Were%20a%20Bell"], ["ジャズ（海外編）", "John Coltrane", "ジョン・コルトレーン", "My Favorite Things", "John Coltrane My Favorite Things", "https://open.spotify.com/track/0Reqt79VqO5dsYkzNZSk17"], ["ジャズ（海外編）", "John Coltrane", "ジョン・コルトレーン", "Naima", "John Coltrane Naima", "https://open.spotify.com/search/John%20Coltrane%20Naima"], ["ジャズ（海外編）", "John Coltrane", "ジョン・コルトレーン", "Giant Steps", "John Coltrane Giant Steps", "https://open.spotify.com/search/John%20Coltrane%20Giant%20Steps"], ["ジャズ（海外編）", "John Coltrane", "ジョン・コルトレーン", "I'm Old Fashioned", "John Coltrane I'm Old Fashioned", "https://open.spotify.com/search/John%20Coltrane%20I'm%20Old%20Fashioned"], ["ジャズ（海外編）", "John Coltrane", "ジョン・コルトレーン", "Blue Train", "John Coltrane Blue Train", "https://open.spotify.com/search/John%20Coltrane%20Blue%20Train"], ["ジャズ（海外編）", "Chet Baker", "チェット・ベイカー", "My Funny Valentine", "Chet Baker My Funny Valentine", "https://open.spotify.com/track/6YfPY2QwAhlUQRhnsHVYWW"], ["ジャズ（海外編）", "Chet Baker", "チェット・ベイカー", "I Fall in Love Too Easily", "Chet Baker I Fall in Love Too Easily", "https://open.spotify.com/search/Chet%20Baker%20I%20Fall%20in%20Love%20Too%20Easily"], ["ジャズ（海外編）", "Chet Baker", "チェット・ベイカー", "But Not for Me", "Chet Baker But Not for Me", "https://open.spotify.com/search/Chet%20Baker%20But%20Not%20for%20Me"], ["ジャズ（海外編）", "Chet Baker", "チェット・ベイカー", "Time After Time", "Chet Baker Time After Time", "https://open.spotify.com/search/Chet%20Baker%20Time%20After%20Time"], ["ジャズ（海外編）", "Chet Baker", "チェット・ベイカー", "There Will Never Be Another You", "Chet Baker There Will Never Be Another You", "https://open.spotify.com/search/Chet%20Baker%20There%20Will%20Never%20Be%20Another%20You"], ["ジャズ（海外編）", "Ella Fitzgerald", "エラ・フィッツジェラルド", "SummertimeElla Fitzgerald Louis Armstrong", "Ella Fitzgerald SummertimeElla Fitzgerald Louis Armstrong Ella Fitzgerald Louis Armstrong", "https://open.spotify.com/track/6eghid1Zc93mHbKtHFaTyp"], ["ジャズ（海外編）", "Ella Fitzgerald", "エラ・フィッツジェラルド", "Cheek to CheekElla Fitzgerald Louis Armstrong", "Ella Fitzgerald Louis Armstrong Cheek to Cheek", "https://open.spotify.com/search/Ella%20Fitzgerald%20Louis%20Armstrong%20Cheek%20to%20Cheek"], ["ジャズ（海外編）", "Ella Fitzgerald", "エラ・フィッツジェラルド", "Dream a Little Dream of MeElla Fitzgerald Louis Armstrong", "Ella Fitzgerald Louis Armstrong Dream a Little Dream of Me", "https://open.spotify.com/search/Ella%20Fitzgerald%20Louis%20Armstrong%20Dream%20a%20Little%20Dream%20of%20Me"], ["ジャズ（海外編）", "Ella Fitzgerald", "エラ・フィッツジェラルド", "Someone to Watch Over Me", "Ella Fitzgerald Someone to Watch Over Me", "https://open.spotify.com/search/Ella%20Fitzgerald%20Someone%20to%20Watch%20Over%20Me"], ["ジャズ（海外編）", "Ella Fitzgerald", "エラ・フィッツジェラルド", "How High the Moon", "Ella Fitzgerald How High the Moon", "https://open.spotify.com/search/Ella%20Fitzgerald%20How%20High%20the%20Moon"], ["ジャズ（海外編）", "Thelonious Monk", "セロニアス・モンク", "'Round Midnight", "Thelonious Monk 'Round Midnight", "https://open.spotify.com/search/Thelonious%20Monk%20'Round%20Midnight"], ["ジャズ（海外編）", "Thelonious Monk", "セロニアス・モンク", "Blue Monk", "Thelonious Monk Blue Monk", "https://open.spotify.com/search/Thelonious%20Monk%20Blue%20Monk"], ["ジャズ（海外編）", "Thelonious Monk", "セロニアス・モンク", "Straight, No Chaser", "Thelonious Monk Straight, No Chaser", "https://open.spotify.com/search/Thelonious%20Monk%20Straight%2C%20No%20Chaser"], ["ジャズ（海外編）", "Thelonious Monk", "セロニアス・モンク", "Ruby, My Dear", "Thelonious Monk Ruby, My Dear", "https://open.spotify.com/search/Thelonious%20Monk%20Ruby%2C%20My%20Dear"], ["ジャズ（海外編）", "Thelonious Monk", "セロニアス・モンク", "Well, You Needn't", "Thelonious Monk Well, You Needn't", "https://open.spotify.com/search/Thelonious%20Monk%20Well%2C%20You%20Needn't"], ["ジャズ（海外編）", "Art Blakey & The Jazz Messengers", "アート・ブレイキー", "Moanin'", "Art Blakey & The Jazz Messengers Moanin'", "https://open.spotify.com/track/4Tq2fWpX1nLCkMSOPkYb1Y"], ["ジャズ（海外編）", "Art Blakey & The Jazz Messengers", "アート・ブレイキー", "Along Came Betty", "Art Blakey & The Jazz Messengers Along Came Betty", "https://open.spotify.com/search/Art%20Blakey%20%26%20The%20Jazz%20Messengers%20Along%20Came%20Betty"], ["ジャズ（海外編）", "Art Blakey & The Jazz Messengers", "アート・ブレイキー", "Blues March", "Art Blakey & The Jazz Messengers Blues March", "https://open.spotify.com/search/Art%20Blakey%20%26%20The%20Jazz%20Messengers%20Blues%20March"], ["ジャズ（海外編）", "Art Blakey & The Jazz Messengers", "アート・ブレイキー", "Come Rain or Come Shine", "Art Blakey & The Jazz Messengers Come Rain or Come Shine", "https://open.spotify.com/search/Art%20Blakey%20%26%20The%20Jazz%20Messengers%20Come%20Rain%20or%20Come%20Shine"], ["ジャズ（海外編）", "Art Blakey & The Jazz Messengers", "アート・ブレイキー", "A Night in Tunisia", "Art Blakey & The Jazz Messengers A Night in Tunisia", "https://open.spotify.com/search/Art%20Blakey%20%26%20The%20Jazz%20Messengers%20A%20Night%20in%20Tunisia"], ["ジャズ（海外編）", "Stan Getz", "スタン・ゲッツ", "The Girl from IpanemaStan Getz João Gilberto Astrud Gilberto", "Stan Getz The Girl from IpanemaStan Getz João Gilberto Astrud Gilberto Stan Getz João Gilberto Astrud Gilberto", "https://open.spotify.com/track/5Bp4n6DzELDgb8IaombxrI"], ["ジャズ（海外編）", "Stan Getz", "スタン・ゲッツ", "DesafinadoStan Getz Charlie Byrd", "Stan Getz Charlie Byrd Desafinado", "https://open.spotify.com/search/Stan%20Getz%20Charlie%20Byrd%20Desafinado"], ["ジャズ（海外編）", "Stan Getz", "スタン・ゲッツ", "Corcovado (Quiet Nights of Quiet Stars)Stan Getz João Gilberto", "Stan Getz João Gilberto Corcovado (Quiet Nights of Quiet Stars)", "https://open.spotify.com/search/Stan%20Getz%20Jo%C3%A3o%20Gilberto%20Corcovado%20(Quiet%20Nights%20of%20Quiet%20Stars)"], ["ジャズ（海外編）", "Stan Getz", "スタン・ゲッツ", "East of the Sun (and West of the Moon)", "Stan Getz East of the Sun (and West of the Moon)", "https://open.spotify.com/search/Stan%20Getz%20East%20of%20the%20Sun%20(and%20West%20of%20the%20Moon)"], ["ジャズ（海外編）", "Stan Getz", "スタン・ゲッツ", "Night and DayStan Getz Bill Evans", "Stan Getz Bill Evans Night and Day", "https://open.spotify.com/search/Stan%20Getz%20Bill%20Evans%20Night%20and%20Day"], ["ジャズ（海外編）", "The Dave Brubeck Quartet", "デイヴ・ブルーベック", "Take Five", "The Dave Brubeck Quartet Take Five", "https://open.spotify.com/search/The%20Dave%20Brubeck%20Quartet%20Take%20Five"], ["ジャズ（海外編）", "The Dave Brubeck Quartet", "デイヴ・ブルーベック", "Blue Rondo à la Turk", "The Dave Brubeck Quartet Blue Rondo à la Turk", "https://open.spotify.com/search/The%20Dave%20Brubeck%20Quartet%20Blue%20Rondo%20%C3%A0%20la%20Turk"], ["ジャズ（海外編）", "The Dave Brubeck Quartet", "デイヴ・ブルーベック", "In Your Own Sweet WayDave Brubeck", "Dave Brubeck In Your Own Sweet Way", "https://open.spotify.com/search/Dave%20Brubeck%20In%20Your%20Own%20Sweet%20Way"], ["ジャズ（海外編）", "The Dave Brubeck Quartet", "デイヴ・ブルーベック", "The DukeDave Brubeck", "Dave Brubeck The Duke", "https://open.spotify.com/search/Dave%20Brubeck%20The%20Duke"], ["ジャズ（海外編）", "The Dave Brubeck Quartet", "デイヴ・ブルーベック", "It's a Raggy Waltz", "The Dave Brubeck Quartet It's a Raggy Waltz", "https://open.spotify.com/search/The%20Dave%20Brubeck%20Quartet%20It's%20a%20Raggy%20Waltz"], ["ジャズ（海外編）", "Sonny Rollins", "ソニー・ロリンズ", "St. Thomas", "Sonny Rollins St. Thomas", "https://open.spotify.com/search/Sonny%20Rollins%20St.%20Thomas"], ["ジャズ（海外編）", "Sonny Rollins", "ソニー・ロリンズ", "Moritat", "Sonny Rollins Moritat", "https://open.spotify.com/search/Sonny%20Rollins%20Moritat"], ["ジャズ（海外編）", "Sonny Rollins", "ソニー・ロリンズ", "Blue Seven", "Sonny Rollins Blue Seven", "https://open.spotify.com/search/Sonny%20Rollins%20Blue%20Seven"], ["ジャズ（海外編）", "Sonny Rollins", "ソニー・ロリンズ", "Oleo", "Sonny Rollins Oleo", "https://open.spotify.com/search/Sonny%20Rollins%20Oleo"], ["ジャズ（海外編）", "Sonny Rollins", "ソニー・ロリンズ", "The Bridge", "Sonny Rollins The Bridge", "https://open.spotify.com/search/Sonny%20Rollins%20The%20Bridge"], ["ジャズ（海外編）", "Chick Corea", "チック・コリア", "Spain", "Chick Corea Spain", "https://open.spotify.com/search/Chick%20Corea%20Spain"], ["ジャズ（海外編）", "Chick Corea", "チック・コリア", "Windows", "Chick Corea Windows", "https://open.spotify.com/search/Chick%20Corea%20Windows"], ["ジャズ（海外編）", "Chick Corea", "チック・コリア", "Armando's Rhumba", "Chick Corea Armando's Rhumba", "https://open.spotify.com/search/Chick%20Corea%20Armando's%20Rhumba"], ["ジャズ（海外編）", "Chick Corea", "チック・コリア", "500 Miles High", "Chick Corea 500 Miles High", "https://open.spotify.com/search/Chick%20Corea%20500%20Miles%20High"], ["ジャズ（海外編）", "Chick Corea", "チック・コリア", "Crystal Silence", "Chick Corea Crystal Silence", "https://open.spotify.com/search/Chick%20Corea%20Crystal%20Silence"], ["ジャズ（海外編）", "Herbie Hancock", "ハービー・ハンコック", "Watermelon Man", "Herbie Hancock Watermelon Man", "https://open.spotify.com/search/Herbie%20Hancock%20Watermelon%20Man"], ["ジャズ（海外編）", "Herbie Hancock", "ハービー・ハンコック", "Maiden Voyage", "Herbie Hancock Maiden Voyage", "https://open.spotify.com/search/Herbie%20Hancock%20Maiden%20Voyage"], ["ジャズ（海外編）", "Herbie Hancock", "ハービー・ハンコック", "Dolphin Dance", "Herbie Hancock Dolphin Dance", "https://open.spotify.com/search/Herbie%20Hancock%20Dolphin%20Dance"], ["ジャズ（海外編）", "Herbie Hancock", "ハービー・ハンコック", "Cantaloupe Island", "Herbie Hancock Cantaloupe Island", "https://open.spotify.com/search/Herbie%20Hancock%20Cantaloupe%20Island"], ["ジャズ（海外編）", "Herbie Hancock", "ハービー・ハンコック", "Chameleon", "Herbie Hancock Chameleon", "https://open.spotify.com/search/Herbie%20Hancock%20Chameleon"], ["ジャズ（海外編）", "McCoy Tyner", "マッコイ・タイナー", "Passion Dance", "McCoy Tyner Passion Dance", "https://open.spotify.com/search/McCoy%20Tyner%20Passion%20Dance"], ["ジャズ（海外編）", "McCoy Tyner", "マッコイ・タイナー", "Search for Peace", "McCoy Tyner Search for Peace", "https://open.spotify.com/search/McCoy%20Tyner%20Search%20for%20Peace"], ["ジャズ（海外編）", "McCoy Tyner", "マッコイ・タイナー", "Blues on the Corner", "McCoy Tyner Blues on the Corner", "https://open.spotify.com/search/McCoy%20Tyner%20Blues%20on%20the%20Corner"], ["ジャズ（海外編）", "McCoy Tyner", "マッコイ・タイナー", "Fly with the Wind", "McCoy Tyner Fly with the Wind", "https://open.spotify.com/search/McCoy%20Tyner%20Fly%20with%20the%20Wind"], ["ジャズ（海外編）", "McCoy Tyner", "マッコイ・タイナー", "Inception", "McCoy Tyner Inception", "https://open.spotify.com/search/McCoy%20Tyner%20Inception"], ["ジャズ（海外編）", "Keith Jarrett", "キース・ジャレット", "The Köln Concert, Part I", "Keith Jarrett The Köln Concert, Part I", "https://open.spotify.com/search/Keith%20Jarrett%20The%20K%C3%B6ln%20Concert%2C%20Part%20I"], ["ジャズ（海外編）", "Keith Jarrett", "キース・ジャレット", "Autumn Leaves", "Keith Jarrett Autumn Leaves", "https://open.spotify.com/search/Keith%20Jarrett%20Autumn%20Leaves"], ["ジャズ（海外編）", "Keith Jarrett", "キース・ジャレット", "All the Things You Are", "Keith Jarrett All the Things You Are", "https://open.spotify.com/search/Keith%20Jarrett%20All%20the%20Things%20You%20Are"], ["ジャズ（海外編）", "Keith Jarrett", "キース・ジャレット", "I Fall in Love Too Easily", "Keith Jarrett I Fall in Love Too Easily", "https://open.spotify.com/search/Keith%20Jarrett%20I%20Fall%20in%20Love%20Too%20Easily"], ["ジャズ（海外編）", "Keith Jarrett", "キース・ジャレット", "My Song", "Keith Jarrett My Song", "https://open.spotify.com/search/Keith%20Jarrett%20My%20Song"], ["ジャズ（海外編）", "Sarah Vaughan", "サラ・ヴォーン", "Lullaby of Birdland", "Sarah Vaughan Lullaby of Birdland", "https://open.spotify.com/search/Sarah%20Vaughan%20Lullaby%20of%20Birdland"], ["ジャズ（海外編）", "Sarah Vaughan", "サラ・ヴォーン", "Misty", "Sarah Vaughan Misty", "https://open.spotify.com/search/Sarah%20Vaughan%20Misty"], ["ジャズ（海外編）", "Sarah Vaughan", "サラ・ヴォーン", "September Song", "Sarah Vaughan September Song", "https://open.spotify.com/search/Sarah%20Vaughan%20September%20Song"], ["ジャズ（海外編）", "Sarah Vaughan", "サラ・ヴォーン", "Tenderly", "Sarah Vaughan Tenderly", "https://open.spotify.com/search/Sarah%20Vaughan%20Tenderly"], ["ジャズ（海外編）", "Sarah Vaughan", "サラ・ヴォーン", "Over the Rainbow", "Sarah Vaughan Over the Rainbow", "https://open.spotify.com/search/Sarah%20Vaughan%20Over%20the%20Rainbow"], ["ジャズ（海外編）", "Billie Holiday", "ビリー・ホリデイ", "Strange Fruit", "Billie Holiday Strange Fruit", "https://open.spotify.com/search/Billie%20Holiday%20Strange%20Fruit"], ["ジャズ（海外編）", "Billie Holiday", "ビリー・ホリデイ", "God Bless the Child", "Billie Holiday God Bless the Child", "https://open.spotify.com/search/Billie%20Holiday%20God%20Bless%20the%20Child"], ["ジャズ（海外編）", "Billie Holiday", "ビリー・ホリデイ", "All of Me", "Billie Holiday All of Me", "https://open.spotify.com/search/Billie%20Holiday%20All%20of%20Me"], ["ジャズ（海外編）", "Billie Holiday", "ビリー・ホリデイ", "Don't Explain", "Billie Holiday Don't Explain", "https://open.spotify.com/search/Billie%20Holiday%20Don't%20Explain"], ["ジャズ（海外編）", "Billie Holiday", "ビリー・ホリデイ", "I'll Be Seeing You", "Billie Holiday I'll Be Seeing You", "https://open.spotify.com/search/Billie%20Holiday%20I'll%20Be%20Seeing%20You"], ["ジャズ（海外編）", "Nina Simone", "ニーナ・シモン", "My Baby Just Cares for Me", "Nina Simone My Baby Just Cares for Me", "https://open.spotify.com/search/Nina%20Simone%20My%20Baby%20Just%20Cares%20for%20Me"], ["ジャズ（海外編）", "Nina Simone", "ニーナ・シモン", "I Loves You, Porgy", "Nina Simone I Loves You, Porgy", "https://open.spotify.com/search/Nina%20Simone%20I%20Loves%20You%2C%20Porgy"], ["ジャズ（海外編）", "Nina Simone", "ニーナ・シモン", "Feeling Good", "Nina Simone Feeling Good", "https://open.spotify.com/search/Nina%20Simone%20Feeling%20Good"], ["ジャズ（海外編）", "Nina Simone", "ニーナ・シモン", "Don't Let Me Be Misunderstood", "Nina Simone Don't Let Me Be Misunderstood", "https://open.spotify.com/search/Nina%20Simone%20Don't%20Let%20Me%20Be%20Misunderstood"], ["ジャズ（海外編）", "Nina Simone", "ニーナ・シモン", "Wild Is the Wind", "Nina Simone Wild Is the Wind", "https://open.spotify.com/search/Nina%20Simone%20Wild%20Is%20the%20Wind"], ["ジャズ（海外編）", "Diana Krall", "ダイアナ・クラール", "The Look of Love", "Diana Krall The Look of Love", "https://open.spotify.com/search/Diana%20Krall%20The%20Look%20of%20Love"], ["ジャズ（海外編）", "Diana Krall", "ダイアナ・クラール", "Cry Me a River", "Diana Krall Cry Me a River", "https://open.spotify.com/search/Diana%20Krall%20Cry%20Me%20a%20River"], ["ジャズ（海外編）", "Diana Krall", "ダイアナ・クラール", "Let's Fall in Love", "Diana Krall Let's Fall in Love", "https://open.spotify.com/search/Diana%20Krall%20Let's%20Fall%20in%20Love"], ["ジャズ（海外編）", "Diana Krall", "ダイアナ・クラール", "Peel Me a Grape", "Diana Krall Peel Me a Grape", "https://open.spotify.com/search/Diana%20Krall%20Peel%20Me%20a%20Grape"], ["ジャズ（海外編）", "Diana Krall", "ダイアナ・クラール", "S'Wonderful", "Diana Krall S'Wonderful", "https://open.spotify.com/search/Diana%20Krall%20S'Wonderful"], ["ジャズ（海外編）", "Dinah Washington", "ダイナ・ワシントン", "What a Diff'rence a Day Makes", "Dinah Washington What a Diff'rence a Day Makes", "https://open.spotify.com/search/Dinah%20Washington%20What%20a%20Diff'rence%20a%20Day%20Makes"], ["ジャズ（海外編）", "Dinah Washington", "ダイナ・ワシントン", "Teach Me Tonight", "Dinah Washington Teach Me Tonight", "https://open.spotify.com/search/Dinah%20Washington%20Teach%20Me%20Tonight"], ["ジャズ（海外編）", "Dinah Washington", "ダイナ・ワシントン", "This Bitter Earth", "Dinah Washington This Bitter Earth", "https://open.spotify.com/search/Dinah%20Washington%20This%20Bitter%20Earth"], ["ジャズ（海外編）", "Dinah Washington", "ダイナ・ワシントン", "I Could Write a Book", "Dinah Washington I Could Write a Book", "https://open.spotify.com/search/Dinah%20Washington%20I%20Could%20Write%20a%20Book"], ["ジャズ（海外編）", "Dinah Washington", "ダイナ・ワシントン", "Unforgettable", "Dinah Washington Unforgettable", "https://open.spotify.com/search/Dinah%20Washington%20Unforgettable"], ["日本のジャズ", "Junko Onishi", "大西順子", "The Jungular", "Junko Onishi The Jungular", "https://open.spotify.com/search/Junko%20Onishi%20The%20Jungular"], ["日本のジャズ", "Junko Onishi", "大西順子", "WOW", "Junko Onishi WOW", "https://open.spotify.com/search/Junko%20Onishi%20WOW"], ["日本のジャズ", "Junko Onishi", "大西順子", "Blue Skies", "Junko Onishi Blue Skies", "https://open.spotify.com/search/Junko%20Onishi%20Blue%20Skies"], ["日本のジャズ", "Junko Onishi", "大西順子", "So Long Eric", "Junko Onishi So Long Eric", "https://open.spotify.com/search/Junko%20Onishi%20So%20Long%20Eric"], ["日本のジャズ", "Junko Onishi", "大西順子", "Essential", "Junko Onishi Essential", "https://open.spotify.com/search/Junko%20Onishi%20Essential"], ["日本のジャズ", "Junko Mine", "峰純子", "A Child Is Born", "Junko Mine A Child Is Born", "https://open.spotify.com/search/Junko%20Mine%20A%20Child%20Is%20Born"], ["日本のジャズ", "Junko Mine", "峰純子", "The Man I Love", "Junko Mine The Man I Love", "https://open.spotify.com/search/Junko%20Mine%20The%20Man%20I%20Love"], ["日本のジャズ", "Junko Mine", "峰純子", "That Old Feeling", "Junko Mine That Old Feeling", "https://open.spotify.com/search/Junko%20Mine%20That%20Old%20Feeling"], ["日本のジャズ", "Junko Mine", "峰純子", "On the Sunny Side of the Street", "Junko Mine On the Sunny Side of the Street", "https://open.spotify.com/search/Junko%20Mine%20On%20the%20Sunny%20Side%20of%20the%20Street"], ["日本のジャズ", "Junko Mine", "峰純子", "A Song for You", "Junko Mine A Song for You", "https://open.spotify.com/search/Junko%20Mine%20A%20Song%20for%20You"], ["日本のジャズ", "Hiromi", "上原ひろみ", "XYZ", "Hiromi XYZ", "https://open.spotify.com/search/Hiromi%20XYZ"], ["日本のジャズ", "Hiromi", "上原ひろみ", "The Tom and Jerry Show", "Hiromi The Tom and Jerry Show", "https://open.spotify.com/search/Hiromi%20The%20Tom%20and%20Jerry%20Show"], ["日本のジャズ", "Hiromi", "上原ひろみ", "Return of Kung-Fu World Champion", "Hiromi Return of Kung-Fu World Champion", "https://open.spotify.com/search/Hiromi%20Return%20of%20Kung-Fu%20World%20Champion"], ["日本のジャズ", "Hiromi", "上原ひろみ", "Place to Be", "Hiromi Place to Be", "https://open.spotify.com/search/Hiromi%20Place%20to%20Be"], ["日本のジャズ", "Hiromi", "上原ひろみ", "Sonicwonderland", "Hiromi Sonicwonderland", "https://open.spotify.com/search/Hiromi%20Sonicwonderland"], ["日本のジャズ", "Tsuyoshi Yamamoto Trio", "山本剛", "Misty", "Tsuyoshi Yamamoto Trio Misty", "https://open.spotify.com/search/Tsuyoshi%20Yamamoto%20Trio%20Misty"], ["日本のジャズ", "Tsuyoshi Yamamoto Trio", "山本剛", "Midnight Sugar", "Tsuyoshi Yamamoto Trio Midnight Sugar", "https://open.spotify.com/search/Tsuyoshi%20Yamamoto%20Trio%20Midnight%20Sugar"], ["日本のジャズ", "Tsuyoshi Yamamoto Trio", "山本剛", "Yesterdays", "Tsuyoshi Yamamoto Trio Yesterdays", "https://open.spotify.com/search/Tsuyoshi%20Yamamoto%20Trio%20Yesterdays"], ["日本のジャズ", "Tsuyoshi Yamamoto Trio", "山本剛", "The Nearness of You", "Tsuyoshi Yamamoto Trio The Nearness of You", "https://open.spotify.com/search/Tsuyoshi%20Yamamoto%20Trio%20The%20Nearness%20of%20You"], ["日本のジャズ", "Tsuyoshi Yamamoto Trio", "山本剛", "Angel Eyes", "Tsuyoshi Yamamoto Trio Angel Eyes", "https://open.spotify.com/search/Tsuyoshi%20Yamamoto%20Trio%20Angel%20Eyes"], ["日本のジャズ", "Erena Terakubo", "寺久保エレナ", "Bird Lives", "Erena Terakubo Bird Lives", "https://open.spotify.com/search/Erena%20Terakubo%20Bird%20Lives"], ["日本のジャズ", "Erena Terakubo", "寺久保エレナ", "Stompin' at the Savoy", "Erena Terakubo Stompin' at the Savoy", "https://open.spotify.com/search/Erena%20Terakubo%20Stompin'%20at%20the%20Savoy"], ["日本のジャズ", "Erena Terakubo", "寺久保エレナ", "Little Girl Power", "Erena Terakubo Little Girl Power", "https://open.spotify.com/search/Erena%20Terakubo%20Little%20Girl%20Power"], ["日本のジャズ", "Erena Terakubo", "寺久保エレナ", "Skylark", "Erena Terakubo Skylark", "https://open.spotify.com/search/Erena%20Terakubo%20Skylark"], ["日本のジャズ", "Erena Terakubo", "寺久保エレナ", "Bud Powell", "Erena Terakubo Bud Powell", "https://open.spotify.com/search/Erena%20Terakubo%20Bud%20Powell"], ["日本のジャズ", "Sadao Watanabe", "渡辺貞夫", "California Shower", "Sadao Watanabe California Shower", "https://open.spotify.com/search/Sadao%20Watanabe%20California%20Shower"], ["日本のジャズ", "Sadao Watanabe", "渡辺貞夫", "Morning Island", "Sadao Watanabe Morning Island", "https://open.spotify.com/search/Sadao%20Watanabe%20Morning%20Island"], ["日本のジャズ", "Sadao Watanabe", "渡辺貞夫", "My Dear Life", "Sadao Watanabe My Dear Life", "https://open.spotify.com/search/Sadao%20Watanabe%20My%20Dear%20Life"], ["日本のジャズ", "Sadao Watanabe", "渡辺貞夫", "Orange Express", "Sadao Watanabe Orange Express", "https://open.spotify.com/search/Sadao%20Watanabe%20Orange%20Express"], ["日本のジャズ", "Sadao Watanabe", "渡辺貞夫", "Samba de Orfeu", "Sadao Watanabe Samba de Orfeu", "https://open.spotify.com/search/Sadao%20Watanabe%20Samba%20de%20Orfeu"], ["日本のジャズ", "Toshiko Akiyoshi", "秋吉敏子", "Kogun", "Toshiko Akiyoshi Kogun", "https://open.spotify.com/search/Toshiko%20Akiyoshi%20Kogun"], ["日本のジャズ", "Toshiko Akiyoshi", "秋吉敏子", "Long Yellow Road", "Toshiko Akiyoshi Long Yellow Road", "https://open.spotify.com/search/Toshiko%20Akiyoshi%20Long%20Yellow%20Road"], ["日本のジャズ", "Toshiko Akiyoshi", "秋吉敏子", "Since Perry Yet", "Toshiko Akiyoshi Since Perry Yet", "https://open.spotify.com/search/Toshiko%20Akiyoshi%20Since%20Perry%20Yet"], ["日本のジャズ", "Toshiko Akiyoshi", "秋吉敏子", "Tales of a Courtesan", "Toshiko Akiyoshi Tales of a Courtesan", "https://open.spotify.com/search/Toshiko%20Akiyoshi%20Tales%20of%20a%20Courtesan"], ["日本のジャズ", "Toshiko Akiyoshi", "秋吉敏子", "The Village", "Toshiko Akiyoshi The Village", "https://open.spotify.com/search/Toshiko%20Akiyoshi%20The%20Village"], ["日本のジャズ", "Terumasa Hino", "日野皓正", "Hi-nology", "Terumasa Hino Hi-nology", "https://open.spotify.com/search/Terumasa%20Hino%20Hi-nology"], ["日本のジャズ", "Terumasa Hino", "日野皓正", "Alone, Alone and Alone", "Terumasa Hino Alone, Alone and Alone", "https://open.spotify.com/search/Terumasa%20Hino%20Alone%2C%20Alone%20and%20Alone"], ["日本のジャズ", "Terumasa Hino", "日野皓正", "Be and Know", "Terumasa Hino Be and Know", "https://open.spotify.com/search/Terumasa%20Hino%20Be%20and%20Know"], ["日本のジャズ", "Terumasa Hino", "日野皓正", "City Connection", "Terumasa Hino City Connection", "https://open.spotify.com/search/Terumasa%20Hino%20City%20Connection"], ["日本のジャズ", "Terumasa Hino", "日野皓正", "Antigua", "Terumasa Hino Antigua", "https://open.spotify.com/search/Terumasa%20Hino%20Antigua"], ["日本のジャズ", "Kimiko Kasai", "笠井紀美子", "Butterfly", "Kimiko Kasai Butterfly", "https://open.spotify.com/search/Kimiko%20Kasai%20Butterfly"], ["日本のジャズ", "Kimiko Kasai", "笠井紀美子", "I Thought It Was You", "Kimiko Kasai I Thought It Was You", "https://open.spotify.com/search/Kimiko%20Kasai%20I%20Thought%20It%20Was%20You"], ["日本のジャズ", "Kimiko Kasai", "笠井紀美子", "Satin Doll", "Kimiko Kasai Satin Doll", "https://open.spotify.com/search/Kimiko%20Kasai%20Satin%20Doll"], ["日本のジャズ", "Kimiko Kasai", "笠井紀美子", "Tell Me a Bedtime Story", "Kimiko Kasai Tell Me a Bedtime Story", "https://open.spotify.com/search/Kimiko%20Kasai%20Tell%20Me%20a%20Bedtime%20Story"], ["日本のジャズ", "Kimiko Kasai", "笠井紀美子", "As", "Kimiko Kasai As", "https://open.spotify.com/search/Kimiko%20Kasai%20As"]], box=$('#collection')
box.insertAdjacentHTML('afterbegin','<button class="exit" aria-label="閉じる">×</button>')
$('.exit').onclick=()=>box.close()
$('#localMusic').insertAdjacentHTML('afterend','<div id="stream" hidden><div id="services"></div><small>選んだサービスを別タブで開き、試聴室の再生を止めます。配信の有無は各サービスでご確認ください。</small><div id="groups"></div><div id="lookup"><input type="search" id="term" placeholder="曲名・アーティスト名" aria-label="配信曲を絞り込み"><a target="_blank" rel="noopener noreferrer">検索 ↗</a></div><small id="counts"></small><div id="results"></div></div>')
const platforms=['Spotify','Apple Music','YouTube Music','Amazon Music'],urls=['https://open.spotify.com/search/','https://music.apple.com/jp/search?term=','https://music.youtube.com/search?q=','https://music.amazon.co.jp/search/']
const sections=['ジャズ（海外編）','日本のジャズ','クラシック音楽104選','オリジナル']
let service=0,sectionIndex=0
function selectButtons(sel,titles,fn){
 titles.forEach((title,i)=>{let b=document.createElement('button');b.textContent=title;b.setAttribute('aria-pressed',i===0);b.onclick=()=>{for(let x of $(sel).children)x.setAttribute('aria-pressed',x===b);fn(i);renderLibrary()};$(sel).append(b)})
}
selectButtons('#services',platforms,i=>service=i)
selectButtons('#groups',['海外ジャズ 100','日本のジャズ 45','クラシック 104','オリジナル 28'],i=>{sectionIndex=i;$('#term').value=''})
function pauseRoom(){if(on)toggle()}
const original=[...names.slice(0,2),...catalog.map(x=>x[0])].map(x=>['オリジナル','NICK JYAMON','コロ助',x,'NICK JYAMON '+x,''])
function renderLibrary(){
 let term=$('#term').value.trim(),rows=$('#results'),link=$('#lookup a')
 link.hidden=!term;link.href=urls[service]+encodeURIComponent(term);link.onclick=pauseRoom
 rows.replaceChildren()
 for(const [group,artist,jp,title,query,spotify] of [...library,...original]){
 if(group!==sections[sectionIndex]||!term.toLowerCase().split(/\s+/).every(w=>[artist,jp,title,query].join(' ').toLowerCase().includes(w)))continue
 const direct=service===0&&spotify&&!spotify.includes('/search/')
 let a=document.createElement('a'),d=document.createElement('div'),sub=document.createElement('small'),mark=document.createElement('i')
 a.target='_blank';a.rel='noopener noreferrer';a.href=service===0&&spotify?spotify:urls[service]+encodeURIComponent(query);a.onclick=pauseRoom
 d.textContent=title;sub.textContent=artist+' · '+jp;mark.textContent=direct?'開く ↗':'検索 ↗'
 d.append(sub);a.append(d,mark);rows.append(a)
 }
 rows.scrollTop=0;$('#counts').textContent=platforms[service]+'　'+rows.childElementCount+' 件'+(sectionIndex===3?'　配信未確認。試聴室では直接再生できます。':'')
}
$('#term').oninput=renderLibrary
root.querySelectorAll('#choices button').forEach((b,i)=>b.onclick=()=>{for(let x of $('#choices').children)x.setAttribute('aria-pressed',x===b);$('#localMusic').hidden=!!i;$('#stream').hidden=!i;renderLibrary();box.scrollTop=0})


const artFiles=["amber.jpg", "art0.jpg", "art1.jpg", "art2.jpg", "art3.jpg", "art4.jpg", "art5.jpg", "art6.jpg", "art7.jpg", null, "art9.jpg", null, "art11.jpg", "art12.jpg", "art13.jpg", "art14.jpg", null, "art16.jpg", "art17.jpg", "art18.jpg", "art19.jpg", "art20.jpg", "art21.jpg", "art22.jpg", "art23.jpg", "art24.jpg", "art25.jpg", "art26.jpg"]
const nowCard=document.createElement('button');nowCard.id='now';nowCard.innerHTML='<span>NOW PLAYING</span><div></div><b></b>';room.append(nowCard);nowCard.tabIndex=-1
nowCard.onclick=()=>$('#disc').click()
function artwork(index){return artFiles[index]?'url("listening-room/'+artFiles[index]+'")':'repeating-radial-gradient(circle at 60% 40%,#ffe6ad44 0 1px,transparent 1px 7px),linear-gradient(135deg,hsl('+index*47+' 45% 30%),#201408)'}
function updateCover(){
 const index=which===2?catalog.findIndex(r=>r[0]===names[2])+2:which
 $('#now div').style.backgroundImage=artwork(index);$('#now b').textContent=names[which]
 $('#cover').classList.toggle('photo',!!artFiles[index]);$('#cover').style.backgroundImage=artwork(index)
}
function showSleeve(){nowCard.tabIndex=0;updateCover();room.classList.add('spinning')}
root.querySelectorAll('#albums b').forEach((b,i)=>{b.style.background=artwork(i)+' center/cover';b.style.textShadow='0 1px 4px black,0 2px 10px black'})
updateCover();listSongs()

function setRoomLanguage(){
 bgLabel()
 const english=document.documentElement.lang==='en'
 lightStartHint.textContent=english?'First, tap the lamp!':'まずはライトをタップ！';
 $('#lightStartPoint').setAttribute('aria-label',english?'Turn on or adjust the lamp':'ライトを点灯・調整');
 const hints=root.querySelectorAll('#roomHelp div')
 hints[0].innerHTML=english?'<b>Light points are shortcuts.</b>':'<b>写真の光はショートカット</b>'
 root.querySelectorAll('.point[data-num]').forEach((a,i)=>{a.querySelector('span').textContent=corners[i][english?0:1]})
 $('#shelf').textContent=english?'Record shelf':'レコード棚'
 $('#sleeve').title=english?'Open record shelf':'レコード棚を開く';if(!hasSelection){$('#sleeve strong').textContent=english?'Choose from record shelf':'レコード棚から曲を選ぶ';$('#status').textContent=''}
 $('#recover').textContent=english?'No sound? Play directly':'音が出ないときは直接再生'
}

// One clear entry into the existing shelf. No track is selected on page load.
const shelfStyle=document.createElement('style');
shelfStyle.textContent=`
#albums,#actions #shelf,#immersiveNext,#change{display:none!important}
main:not(.has-selection) #bgListen,main:not(.has-selection) #recover,main:not(.has-selection) #status{display:none!important}
#screen #sleeve{display:block;position:relative;width:100%;min-height:44px;padding:0 20px 0 0;text-align:left;text-decoration:none}
#screen #sleeve:after{content:'›';position:absolute;right:0;top:50%;transform:translateY(-50%);font:24px/1 system-ui;color:inherit;opacity:.85}
#screen #sleeve:hover strong,#screen #sleeve:focus-visible strong{color:#ffe6b8}
#screen #sleeve strong{overflow-wrap:anywhere}
main:not(.has-selection) #screen #sleeve strong{font-size:clamp(16px,3.1vw,23px);font-weight:500;margin:4px 0 0}
#immersiveTrack{grid-template-columns:46px minmax(0,1fr)}
@media(max-width:640px){main>section{grid-template-columns:72px minmax(0,1fr);gap:10px 12px;padding:12px 10px}main>section #power{grid-row:1;grid-column:1}main>section #screen{grid-row:1;grid-column:2;min-width:0}main>section>label{grid-column:1/-1;grid-row:2;display:flex;gap:10px;align-items:center}main>section>label input{flex:1;width:auto}#immersiveTrack{grid-template-columns:46px minmax(0,1fr)}}
`;
root.append(shelfStyle);
$('#tag').textContent='RECORD SHELF';
$('#sleeve strong').textContent='レコード棚から曲を選ぶ';
$('#status').textContent='';
$('#power').setAttribute('aria-label','曲を選ぶ・再生停止');

setRoomLanguage()
new MutationObserver(setRoomLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})


/* Listening-room appearance: three independent room scenes, one shared player. */
const themeKey='cval-listening-room-theme-v1'
const modes=['original','modern','jazz','sea','lounge','living']
const themeBar=document.createElement('div')
themeBar.id='roomThemes'
themeBar.innerHTML='<span id="themeLabel">試聴室の表示</span><div role="group" aria-labelledby="themeLabel"><button type="button" data-theme="original">ORIGINAL</button><button type="button" data-theme="modern">MODERN</button><button type="button" data-theme="jazz">JAZZ</button><button type="button" data-theme="sea">海のカフェ</button><button type="button" data-theme="lounge">ジャズラウンジ</button><button type="button" data-theme="living">オーディオリビング</button></div>'
main.prepend(themeBar)
const scene=document.createElement('div')
scene.id='themeScene'
scene.innerHTML='<div class="themeBrand"><span> COROSUKE’S </span><b>コロ助のジャンクオーディオライブラリー</b></div>'
room.append(scene)
const themeAssets=document.createElement('link')
themeAssets.rel='stylesheet';themeAssets.href='/listening-room/room-scenes-objects.css?v=1'
root.append(themeAssets)
const sceneStyles=new Set()
function loadSceneStyle(mode){
 if(!['sea','lounge','living'].includes(mode)||sceneStyles.has(mode))return
 sceneStyles.add(mode)
 const link=document.createElement('link');link.rel='stylesheet';link.href='/listening-room/room-scene-'+mode+'.css?v=1';root.append(link)
}
const themeCss=document.createElement('style')
themeCss.textContent=`
#roomThemes{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;background:#1d1915;border-bottom:1px solid #7e6542;color:#f3d9ac;font:13px system-ui}
#roomThemes>div{display:grid;grid-template-columns:repeat(6,minmax(0,auto));gap:5px;margin-right:auto;min-width:0}
@media(min-width:641px){#roomThemes{padding-right:230px}}
@media(min-width:641px) and (max-width:1050px){#roomThemes{padding-top:50px;padding-right:14px}#roomThemes>div{grid-template-columns:repeat(3,minmax(0,auto))}}
#roomThemes button{border:1px solid #786346;border-radius:6px;padding:9px 12px;background:#29231c;color:#f4d8ae;font:600 11px system-ui;letter-spacing:.07em}
#roomThemes button[aria-pressed=true]{background:#edcb91;color:#20160c;border-color:#ffe0aa}
#themeScene{display:none}
main[data-theme=modern],main[data-theme=jazz]{--theme-accent:#b9e4e8;--theme-bg:#14232a;--theme-border:#38616a;--theme-ink:#e5f4f6}
main[data-theme=jazz],main[data-theme=lounge]{--theme-accent:#e4bf79;--theme-bg:#291918;--theme-border:#88654b;--theme-ink:#fff1d9}
main[data-theme=sea]{--theme-accent:#bce6ef;--theme-bg:#193740;--theme-border:#527c88;--theme-ink:#f0fbff}
main[data-theme=living]{--theme-accent:#e0c6a4;--theme-bg:#302b25;--theme-border:#85705a;--theme-ink:#fff3df}
main:not([data-theme=original]) #room{background:var(--theme-bg);min-height:0!important}
main:not([data-theme=original]) #room>picture,main:not([data-theme=original]) #room>canvas,main:not([data-theme=original]) #room>#lamp,main:not([data-theme=original]) #room>#disc{display:none!important}
main:not([data-theme=original]) #room:after{display:none}
main:not([data-theme=original]) #room>.point{left:var(--alt-x);top:var(--alt-y);z-index:2}
@media(max-width:640px){main:not([data-theme=original]) #room>.point{left:var(--alt-mx);top:var(--alt-my)}}
main:not([data-theme=original]) #themeScene{display:block;position:relative;isolation:isolate;width:100%;aspect-ratio:16/9;max-height:none;background-position:center;background-size:100% 100%;background-repeat:no-repeat;overflow:hidden;color:var(--theme-ink);transition:filter .8s}
#themeScene:after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,#090b0bcf 0%,#090b0b36 30%,transparent 60%);pointer-events:none;z-index:-1}
.themeBrand{position:absolute;left:4%;bottom:3%;max-width:94%;text-shadow:0 2px 8px #000,0 1px 18px #000;font-family:Georgia,serif;color:#fff6e9}
.themeBrand span{display:block;font-size:clamp(10px,1.6vw,17px);letter-spacing:.28em;margin-bottom:6px;font-weight:600}
.themeBrand b{display:block;font-size:clamp(16px,2.5vw,34px);line-height:1.2;letter-spacing:.04em}
main[data-theme=modern] .themeBrand{font-family:system-ui,sans-serif}
main:not([data-theme=original]) #room #now{width:13%;bottom:6%;right:4%}
main:not([data-theme=original]) #now :is(span,b){display:none}
main:not([data-theme=original]) :is(section,#actions,#roomThemes,#screen,#nine,#nine>* ,#roomHelp){background:var(--theme-bg);border-color:var(--theme-border);color:var(--theme-ink)}
main:not([data-theme=original]) :is(#actions>*,#change,#nine i,#roomThemes button){border-color:var(--theme-border);color:var(--theme-ink);background:transparent}
main:not([data-theme=original]) #roomThemes button[aria-pressed=true]{background:var(--theme-accent);color:#132024;border-color:var(--theme-accent)}
main:not([data-theme=original]) :is(#screen strong,#screen small,#nine small,#nine i,#recover){color:var(--theme-accent)}
main:not([data-theme=original]) #nine :is(a,button):is(:hover,:focus-visible,.lit){background:#ffffff18}
main:not([data-theme=original])[data-light="1"] #themeScene{filter:brightness(1.13)}
main:not([data-theme=original])[data-light="2"] #themeScene{filter:brightness(.62)}
@media(max-width:640px){
 #roomThemes{flex-wrap:wrap;justify-content:center;padding:46px 6px 8px;gap:5px}
 #roomThemes>div{grid-template-columns:repeat(3,minmax(0,1fr));justify-content:center;width:100%;margin:0}#roomThemes button{width:100%;max-width:none;padding:9px 4px;font-size:clamp(9px,2.8vw,11px);letter-spacing:0;white-space:nowrap}
 main:not([data-theme=original]) #themeScene{aspect-ratio:16/9;max-height:none}
 main:not([data-theme=original]) .themeBrand{bottom:3%;left:3%;max-width:94%;pointer-events:none}
 main:not([data-theme=original]) .themeBrand b{font-size:clamp(12px,3.5vw,20px)}
 main:not([data-theme=original]) .themeBrand span{font-size:8px;margin-bottom:2px}
 main:not([data-theme=original]) #room>.point{width:36px;height:36px}
 @media(max-width:360px){main:not([data-theme=original]) #room>.point{width:32px;height:32px}}
 main:not([data-theme=original]) #room #now{width:19%;bottom:5%;right:4%}
 main:not([data-theme=original]) section{padding:12px 10px;gap:10px}
 main:not([data-theme=original]) #screen{padding:10px}
 main:not([data-theme=original]) #bgListen{margin:6px auto 2px;padding:6px 10px;min-height:33px}
 main:not([data-theme=original]) #recover{padding:4px 0}
}
`
root.append(themeCss)
function themeLanguage(){
 const en=document.documentElement.lang==='en'
 $('#themeLabel').textContent=en?'Room display':'試聴室の表示'
 const labels={sea:en?'SEA CAFÉ':'海のカフェ',lounge:en?'JAZZ LOUNGE':'ジャズラウンジ',living:en?'AUDIO LIVING':'オーディオリビング'};for(const [key,label] of Object.entries(labels))themeBar.querySelector('[data-theme="'+key+'"]').textContent=label
 scene.querySelector('b').textContent=en?'Junk Audio Library':'コロ助のジャンクオーディオライブラリー'
 nowCard.setAttribute('aria-label',en?'View album cover':'ジャケットを見る')
}
// Keep original hotspots unchanged; use separate positions for each new room.
// The coordinates below refer to the actual 16:9 image pixels.
// NEWS newspaper; SHOP price tag; MY GEAR amplifier; SOUND LAB spectrum analyzer;
// AUDIO APPS tablet; MUSIC turntable; REPAIR tools; CREATORS guitar; JAZZ MAP map;
// LIGHT lamp; JACKET album sleeve. Same coordinates at every viewport.
const alternatePins={
 modern:[[10,63],[32,51.5],[47.8,33.6],[44.8,50.1],[30.3,72.8],[62.2,48.5],[48.2,77.3],[84.5,47.8],[68.5,78.9],[17.5,24.9],[65,30.2]],
 jazz:[[11.5,54.5],[24.7,27.9],[52.9,35.3],[62,53.6],[50.7,56],[33,55],[70,71.8],[83.8,30.7],[41.4,71.4],[8.1,19.9],[80.5,52.8]],
 sea:[[36,69.5],[95,36.5],[67.5,36],[84.5,38],[61.5,55],[12.5,42],[95,15.5],[38,39],[66,72],[52.5,24],[77,13]],
 lounge:[[31,69],[82,18],[56,39],[80,42],[49,60],[24,38],[83,33],[90,57],[60.5,72],[12,23],[37,34]],
 living:[[36,70],[43.5,60],[52,36],[67,37],[57,60],[93,39],[95,20],[25.5,37],[53,72],[21,10],[74.5,67]]
}
function setTheme(mode,persist){
 if(!modes.includes(mode))mode='original'
 main.dataset.theme=mode
 loadSceneStyle(mode)
 if(alternatePins[mode])room.querySelectorAll('.point').forEach((pin,i)=>{
  const pos=alternatePins[mode][i];if(!pos)return
  ;['--alt-x','--alt-y','--alt-mx','--alt-my'].forEach((key,j)=>pin.style.setProperty(key,pos[j%2]+'%'))
 })
 themeBar.querySelectorAll('button[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===mode)))
 if(persist){try{localStorage.setItem(themeKey,mode)}catch(e){}}
}
themeBar.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>setTheme(b.dataset.theme,true)))
let initialTheme='original';try{initialTheme=localStorage.getItem(themeKey)||'original'}catch(e){}
setTheme(initialTheme,false);themeLanguage()
new MutationObserver(themeLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})


/* Immersive listening mode: the same player, with a viewport-sized room and compact controls. */
const immersiveEntry=document.createElement('button')
immersiveEntry.id='immersiveEntry';immersiveEntry.type='button';themeBar.append(immersiveEntry)
const immersiveBackdrop=document.createElement('div');immersiveBackdrop.id='immersiveBackdrop';immersiveBackdrop.setAttribute('aria-hidden','true');main.prepend(immersiveBackdrop)
const immersiveTop=document.createElement('div');immersiveTop.id='immersiveTop'
immersiveTop.innerHTML='<button type="button" id="immersiveControls" aria-pressed="true">操作を隠す</button><button type="button" id="immersiveExit">× ホームへ</button>'
main.append(immersiveTop)
const dock=document.createElement('div');dock.id='immersiveDock'
dock.innerHTML='<div id="immersiveTrack"><button type="button" id="immersivePlay" aria-pressed="false">▶</button><div id="immersiveTitle"><strong></strong><small></small></div><button type="button" id="immersiveNext">⇄</button></div><div id="immersiveOptions"><button type="button" id="immersiveShelf">レコード棚</button><button type="button" id="immersiveLight">照明</button><button type="button" id="immersiveGuide">目印</button><label><span>VOL</span><input type="range" min="0" max="100" aria-label="音量"></label></div><div id="immersiveExtra"><button type="button" id="immersiveBackground">バックグラウンド再生</button><button type="button" id="immersiveRecover">音が出ないとき</button></div>'
main.append(dock)
const immersiveCss=document.createElement('style')
immersiveCss.textContent=
`
#immersiveEntry{flex:none;white-space:nowrap;border-color:#ffe0a5!important;background:#e6c28a!important;color:#21170e!important;min-height:36px;box-shadow:0 1px 5px #0004}
#roomThemes #immersiveEntry{font-size:12px;letter-spacing:0;width:auto;padding:8px 12px;border-radius:6px;font-weight:700}
#roomThemes #immersiveEntry:hover{background:#ffe1ab!important;border-color:#fff3d7!important}
@media(max-width:640px){
 :host(:not([data-immersive])) #roomThemes{position:relative;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:5px;align-items:stretch;padding:46px 6px 8px}
 :host(:not([data-immersive])) #roomThemes #themeLabel{position:absolute;top:12px;left:10px;text-align:left;font-size:12px;line-height:30px}
 :host(:not([data-immersive])) #roomThemes>div{display:contents}
 :host(:not([data-immersive])) #roomThemes button{width:100%;min-width:0;min-height:35px;padding:5px 2px;font-size:clamp(10px,2.7vw,12px);line-height:1.2;white-space:normal;overflow-wrap:anywhere;letter-spacing:0}
 :host(:not([data-immersive])) #roomThemes button[data-theme=original]{grid-column:1/4;grid-row:1}
 :host(:not([data-immersive])) #roomThemes button[data-theme=modern]{grid-column:4/7;grid-row:1}
 :host(:not([data-immersive])) #roomThemes button[data-theme=jazz]{grid-column:7/10;grid-row:1}
 :host(:not([data-immersive])) #roomThemes #immersiveEntry{grid-column:10/13;grid-row:1;justify-self:stretch;width:100%;min-height:35px;padding:3px 2px;font-size:clamp(10px,2.7vw,12px);line-height:1.15;white-space:normal;overflow-wrap:anywhere}
 :host(:not([data-immersive])) #roomThemes button[data-theme=sea]{grid-column:1/5;grid-row:2}
 :host(:not([data-immersive])) #roomThemes button[data-theme=lounge]{grid-column:5/9;grid-row:2}
 :host(:not([data-immersive])) #roomThemes button[data-theme=living]{grid-column:9/13;grid-row:2}
}
#immersiveTop,#immersiveDock,#immersiveBackdrop{display:none}
:host([data-immersive]){position:fixed!important;inset:0!important;z-index:2147483646!important;width:100%!important;height:100vh!important;height:100dvh!important;max-width:none!important;overflow:hidden!important;background:#090909!important;touch-action:manipulation}
:host([data-immersive]) main{position:relative!important;width:100%!important;height:100%!important;max-width:none!important;min-width:0!important;overflow:hidden!important;background:#111;isolation:isolate;--immersive-ratio:1.77778}
:host([data-immersive]) #immersiveBackdrop{display:block;position:absolute;inset:-32px;z-index:-1;background-position:center;background-size:cover;filter:blur(25px) brightness(.38);opacity:.85;pointer-events:none}
:host([data-immersive]) #room{position:absolute!important;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,calc(100vh * var(--immersive-ratio)));width:min(100vw,calc(100dvh * var(--immersive-ratio)));height:auto;max-height:100%;overflow:hidden;min-height:0!important;box-shadow:0 0 80px #0007}
:host([data-immersive]) #room #themeScene{max-height:none!important}
:host([data-immersive]) #room .themeBrand{display:none}
:host([data-immersive]) #themeScene:after{background:linear-gradient(0deg,#090b0b35,transparent 30%)}
:host([data-immersive]) main>section,:host([data-immersive]) #actions,:host([data-immersive]) #roomHelp,:host([data-immersive]) #nine,:host([data-immersive]) #immersiveEntry{display:none!important}
:host([data-immersive]) #roomThemes{position:absolute;z-index:8;top:calc(env(safe-area-inset-top,0px) + 54px);left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);padding:8px!important;gap:6px;justify-content:center;border:1px solid #ffffff35;border-radius:12px;background:#100f0de8;box-shadow:0 8px 24px #0006;backdrop-filter:blur(12px);transition:opacity .28s}
:host([data-immersive]) #roomThemes #themeLabel{display:none}
:host([data-immersive]) #roomThemes>div{display:grid;grid-template-columns:repeat(6,minmax(0,auto));gap:5px;margin:0;width:auto}
:host([data-immersive]) #roomThemes button{padding:9px 10px;white-space:nowrap;font-size:12px;min-height:36px;letter-spacing:0}
:host([data-immersive]) #immersiveTop{display:flex;position:absolute;z-index:10;top:calc(env(safe-area-inset-top,0px) + 8px);right:calc(env(safe-area-inset-right,0px) + 10px);gap:7px}
:host([data-immersive]) #immersiveTop button{background:#12100ed9;color:#fff4dd;border:1px solid #ffffff45;border-radius:22px;padding:8px 13px;min-height:40px;font-size:12px;box-shadow:0 2px 10px #0007}
:host([data-immersive]) #immersiveDock{display:grid;position:absolute;z-index:9;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);left:50%;transform:translateX(-50%);width:min(690px,calc(100% - 24px));padding:12px 16px;gap:8px;border:1px solid #e0c29855;border-radius:16px;background:#11100ee8;color:#fff1d6;box-shadow:0 10px 36px #000a;backdrop-filter:blur(16px);transition:opacity .28s}
#immersiveDock button{color:#fbe5bf;background:#ffffff0c;border:1px solid #bda27b55;border-radius:8px;padding:7px 10px;min-height:36px;font-size:12px;white-space:nowrap}
#immersiveTrack{display:grid;grid-template-columns:46px minmax(0,1fr) 42px;align-items:center;gap:12px}
#immersiveDock #immersivePlay{border-radius:50%;width:46px;height:46px;font-size:20px;background:#e6c589;color:#15110c;border:0}
#immersiveTitle{min-width:0}
#immersiveTitle strong{font:600 clamp(17px,3vw,23px) Georgia,serif;color:#fff0d5;margin:0 0 3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#immersiveTitle small{font:11px system-ui;color:#d4c9b4;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#immersiveOptions{display:flex;gap:6px;align-items:center}
#immersiveOptions label{display:flex;flex:1;align-items:center;gap:6px;min-width:60px;color:#e6d5b9;font:10px system-ui}
#immersiveOptions input{flex:1;width:100%;min-width:35px;accent-color:#e6c589}
#immersiveExtra{display:flex;gap:6px;justify-content:flex-end}
#immersiveExtra button{min-height:28px;padding:4px 8px;font-size:10px}
:host([data-immersive][data-controls-hidden]) :is(#roomThemes,#immersiveDock){opacity:0;pointer-events:none;visibility:hidden}
:host([data-immersive][data-controls-hidden]) #room>.point,:host([data-immersive][data-controls-hidden]) #room #now,:host([data-immersive][data-controls-hidden]) #room>#disc{opacity:0!important;pointer-events:none!important}
:host([data-immersive][data-controls-hidden]) #immersiveTop{opacity:.65}
:host([data-immersive]) dialog{max-height:calc(100dvh - 28px);overflow:auto}
@media(max-width:640px){
 :host([data-immersive]) main[data-theme=original]{--immersive-ratio:1.0797}
 :host([data-immersive]) #roomThemes>div{grid-template-columns:repeat(3,minmax(0,1fr));width:100%}
 :host([data-immersive]) #roomThemes{width:calc(100% - 20px);max-width:none}
 :host([data-immersive]) #roomThemes button{padding:9px 3px;font-size:clamp(9px,2.6vw,11px)}
 :host([data-immersive]) #immersiveDock{padding:10px;gap:7px}
 #immersiveOptions button{padding:7px;font-size:11px}
 #immersiveOptions label{min-width:52px;gap:3px}
 #immersiveTrack{gap:8px}
}
@media(max-height:500px) and (orientation:landscape){
 :host([data-immersive]) #roomThemes{top:6px;left:8px;transform:none;max-width:calc(100% - 205px);padding:4px!important}
 :host([data-immersive]) #roomThemes>div{grid-template-columns:repeat(3,minmax(0,1fr))}
 :host([data-immersive]) #roomThemes button{min-height:27px;padding:5px 7px;font-size:10px}
 :host([data-immersive]) #immersiveDock{bottom:6px;gap:4px;padding:7px 11px;max-width:600px}
 #immersiveTrack{grid-template-columns:36px minmax(0,1fr) 36px;gap:8px}
 #immersiveDock #immersivePlay{width:36px;height:36px;font-size:16px}
 #immersiveDock button{min-height:28px;padding:4px 7px}
 #immersiveExtra{display:none}
}
`
root.append(immersiveCss)
let immersiveActive=false,immersiveTimer=0,immersiveNative=false,immersivePrior=null
function immersiveLang(){
 const en=document.documentElement.lang==='en'
 immersiveEntry.textContent=en?'⛶ Full-screen listening':'⛶ 全画面リスニング';immersiveEntry.title=en?'Full-screen listening':'全画面リスニング';immersiveEntry.setAttribute('aria-label',immersiveEntry.title)
 $('#immersiveExit').textContent=en?'× Home':'× ホームへ'
 $('#immersiveShelf').textContent=en?'Record shelf':'レコード棚'
 $('#immersiveRecover').textContent=en?'No sound?':'音が出ないとき'
 $('#immersiveNext').setAttribute('aria-label',en?'Record shelf':'レコード棚')
 $('#immersiveOptions input').setAttribute('aria-label',en?'Volume':'音量')
 syncImmersive()
}
function syncImmersive(){
 const en=document.documentElement.lang==='en',hidden=host.hasAttribute('data-controls-hidden')
 $('#immersiveControls').textContent=hidden?(en?'Show controls':'操作を表示'):(en?'Hide controls':'操作を隠す')
 $('#immersiveControls').setAttribute('aria-pressed',String(!hidden))
 $('#immersivePlay').textContent=on?'Ⅱ':'▶'
 $('#immersivePlay').setAttribute('aria-pressed',String(on))
 $('#immersivePlay').setAttribute('aria-label',on?(en?'Stop playback':'停止'):!hasSelection?(en?'Choose a track':'曲を選ぶ'):(en?'Play':'再生'))
 $('#immersiveTitle strong').textContent=$('#sleeve strong').textContent
 $('#immersiveTitle small').textContent=$('#status').textContent
 $('#immersiveOptions input').value=$('section input').value
 $('#immersiveLight').textContent=en?'Light: '+['Auto','Bright','Night'][light]:'照明 · '+['自動','明るめ','深夜'][light]
 $('#immersiveGuide').textContent=en?'Markers: '+['Soft','Bright','Off'][guideMode]:'目印 · '+['ほのか','明るめ','なし'][guideMode]
 $('#immersiveBackground').textContent=$('#bgListen').textContent
 $('#immersiveBackground').hidden=!hasSelection;$('#immersiveRecover').hidden=!hasSelection||$('#recover').hidden
}
function refreshImmersiveBackdrop(){
 if(!immersiveActive)return
 const source=main.dataset.theme==='original'?'url("'+$('#room img').currentSrc+'")':getComputedStyle(scene).backgroundImage
 immersiveBackdrop.style.backgroundImage=source==='none'?'none':source
}
function revealImmersive(){
 if(!immersiveActive)return
 host.removeAttribute('data-controls-hidden');syncImmersive()
 clearTimeout(immersiveTimer)
 immersiveTimer=setTimeout(()=>{
  if(!immersiveActive)return
  if(root.querySelector('dialog[open]')||(matchMedia('(hover:hover)').matches&&(dock.matches(':hover')||themeBar.matches(':hover')))||root.activeElement?.matches('input')&&matchMedia('(hover:hover)').matches){revealImmersive();return}
  if(on){host.setAttribute('data-controls-hidden','');syncImmersive()}
 },5500)
}
function enterImmersive(){
 if(immersiveActive)return
 immersiveActive=true
 immersivePrior={html:document.documentElement.style.overflow,body:document.body.style.overflow,scrollX:window.scrollX,scrollY:window.scrollY}
 document.documentElement.style.overflow='hidden';document.body.style.overflow='hidden'
 host.setAttribute('data-immersive','');host.removeAttribute('data-controls-hidden')
 refreshImmersiveBackdrop();revealImmersive()
 const request=host.requestFullscreen||host.webkitRequestFullscreen
 if(request){try{const result=request.call(host);if(result?.then)result.then(()=>{immersiveNative=true}).catch(()=>{});else immersiveNative=true}catch(e){}}
}
function leaveImmersive(){
 if(!immersiveActive)return
 immersiveActive=false;clearTimeout(immersiveTimer)
 host.removeAttribute('data-immersive');host.removeAttribute('data-controls-hidden')
 if(immersivePrior){document.documentElement.style.overflow=immersivePrior.html;document.body.style.overflow=immersivePrior.body;window.scrollTo(immersivePrior.scrollX,immersivePrior.scrollY)}
 if(document.fullscreenElement===host||document.webkitFullscreenElement===host){const exit=document.exitFullscreen||document.webkitExitFullscreen;try{exit?.call(document)?.catch?.(()=>{})}catch(e){}}
 immersiveNative=false;immersiveEntry.focus({preventScroll:true})
}
function fullscreenChanged(){
 if(document.fullscreenElement===host||document.webkitFullscreenElement===host){immersiveNative=true;return}
 if(immersiveActive&&immersiveNative)leaveImmersive()
}
document.addEventListener('fullscreenchange',fullscreenChanged)
document.addEventListener('webkitfullscreenchange',fullscreenChanged)
document.addEventListener('keydown',e=>{if(immersiveActive&&e.key==='Escape'&&!root.querySelector('dialog[open]')){e.preventDefault();leaveImmersive()}})
immersiveEntry.onclick=enterImmersive
 $('#immersiveExit').onclick=leaveImmersive
 $('#immersiveControls').onclick=()=>{if(host.hasAttribute('data-controls-hidden'))revealImmersive();else{clearTimeout(immersiveTimer);host.setAttribute('data-controls-hidden','');syncImmersive()}}
for(const [id,target] of [['immersivePlay','power'],['immersiveNext','change'],['immersiveShelf','shelf'],['immersiveLight','light'],['immersiveGuide','guide'],['immersiveBackground','bgListen'],['immersiveRecover','recover']]){
 $('#'+id).onclick=()=>{$('#'+target).click();revealImmersive();syncImmersive()}
}
$('#immersiveOptions input').oninput=e=>{$('section input').value=e.target.value;$('section input').dispatchEvent(new Event('input'));revealImmersive()}
room.addEventListener('click',e=>{if(immersiveActive&&!e.target.closest('button,a'))revealImmersive()})
root.addEventListener('pointermove',e=>{if(immersiveActive&&e.pointerType==='mouse'&&host.hasAttribute('data-controls-hidden'))revealImmersive()})
root.addEventListener('click',e=>{
 if(!immersiveActive)return
 const p=e.target.closest('.point[data-num]')
 if(p&&p.dataset.num!=='6'){leaveImmersive();return}
 if(e.target.closest('#collection a')===more){leaveImmersive();return}
 if(e.target.closest('#immersiveTop'))return
 revealImmersive()
},true)
new MutationObserver(()=>{syncImmersive();if(immersiveActive&&on&&!host.hasAttribute('data-controls-hidden'))revealImmersive()}).observe(main,{attributes:true,attributeFilter:['class']})
new MutationObserver(()=>{syncImmersive();refreshImmersiveBackdrop()}).observe(main,{attributes:true,attributeFilter:['data-theme','data-light']})
new MutationObserver(syncImmersive).observe($('#screen'),{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','class']})
new MutationObserver(immersiveLang).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
root.addEventListener('load',e=>{if(e.target.tagName==='LINK'||e.target.tagName==='IMG')refreshImmersiveBackdrop()},true)
window.addEventListener('resize',refreshImmersiveBackdrop)
immersiveLang()


/* Desktop home: restore the photo as the first visible surface. */
const heroNav=document.querySelector('header .hero-tools .nav-tools')
if(heroNav){
 const compactStyle=document.createElement('style')
 compactStyle.textContent='@media(min-width:641px){:host([data-compact-toolbar]:not([data-immersive])) #roomThemes{display:none!important}}'
 root.append(compactStyle)
 const toolbarStyle=document.createElement('style')
 toolbarStyle.textContent=`
 #desktopRoomTools{display:none}
 @media(min-width:641px){
 header.has-room .hero-tools{z-index:6}
 header.has-room #desktopRoomTools{display:flex;align-items:center;gap:6px}
 #desktopRoomTools details{position:relative;margin:0;padding:0;text-align:left}
 #desktopRoomTools summary,#desktopRoomTools button{box-sizing:border-box;cursor:pointer;min-height:32px;border:1px solid rgba(231,190,131,.65);border-radius:7px;background:rgba(31,22,14,.9);color:#f4d6a8;font:inherit;font-size:.75rem;letter-spacing:0;white-space:nowrap;padding:4px 10px;line-height:22px}
 #desktopRoomTools summary{list-style:none;display:flex;gap:8px;align-items:center}
 #desktopRoomTools summary::-webkit-details-marker{display:none}
 #desktopRoomTools summary::after{content:'▾';font-size:.85em}
 #desktopRoomTools details[open] summary::after{content:'▴'}
 #desktopRoomTools .room-options{position:absolute;right:0;top:calc(100% + 6px);display:grid;gap:4px;min-width:185px;padding:7px;border:1px solid #a6865d;border-radius:9px;background:#21180ff7;box-shadow:0 6px 22px #0009}
 #desktopRoomTools details:not([open]) .room-options{display:none}
 #desktopRoomTools .room-options button{text-align:left;width:100%}
 #desktopRoomTools .room-options button[aria-pressed=true]{background:#80603b;color:#fff5df}
 #desktopRoomTools button:hover,#desktopRoomTools summary:hover{border-color:#ffe0a5;background:#594029}
 #desktopRoomTools :is(button,summary):focus-visible{outline:2px solid #ffe0a5;outline-offset:2px}
 #desktopRoomTools #desktopImmersive{background:#e6c28a;color:#21170e;font-weight:700}
 }
 `
 document.head.append(toolbarStyle)
 const compact=document.createElement('div')
 compact.id='desktopRoomTools'
 compact.innerHTML='<button type="button" id="desktopImmersive"></button><details><summary></summary><div class="room-options" role="group"></div></details>'
 heroNav.prepend(compact)
 const dropdown=compact.querySelector('details'),summary=compact.querySelector('summary'),options=compact.querySelector('.room-options'),full=compact.querySelector('#desktopImmersive')
 for(const source of themeBar.querySelectorAll('button[data-theme]')){
  const button=document.createElement('button')
  button.type='button';button.dataset.roomChoice=source.dataset.theme
  button.onclick=()=>{source.click();dropdown.open=false;summary.focus({preventScroll:true})}
  options.append(button)
 }
 function syncCompact(){
  const en=document.documentElement.lang==='en'
  summary.textContent=en?'Select listening room':'試聴室の選択'
  options.setAttribute('aria-label',summary.textContent)
  full.textContent=en?'⛶ Full screen':'⛶ 全画面'
  full.title=immersiveEntry.title;full.setAttribute('aria-label',immersiveEntry.title)
  for(const button of options.children){
   const source=themeBar.querySelector('[data-theme="'+button.dataset.roomChoice+'"]')
   button.textContent=source.textContent;button.setAttribute('aria-pressed',source.getAttribute('aria-pressed'))
  }
 }
 full.onclick=()=>{dropdown.open=false;enterImmersive()}
 document.addEventListener('click',e=>{if(dropdown.open&&!e.composedPath().includes(dropdown))dropdown.open=false})
 compact.addEventListener('keydown',e=>{if(e.key==='Escape'&&dropdown.open){e.stopPropagation();dropdown.open=false;summary.focus()}})
 new MutationObserver(syncCompact).observe(themeBar,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-pressed','title']})
 new MutationObserver(syncCompact).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 new MutationObserver(()=>{if(!host.hasAttribute('data-immersive')&&matchMedia('(min-width:641px)').matches)full.focus({preventScroll:true})}).observe(host,{attributes:true,attributeFilter:['data-immersive']})
 syncCompact()
 host.setAttribute('data-compact-toolbar','')
}


/* Optional personal/external listening player, independent from the record player. */
const externalCss=document.createElement('style')
externalCss.textContent=`
 @supports(overflow:clip){#room,:host([data-immersive]) #room{overflow:clip!important}}
 #room #externalLaunch{position:absolute;right:3%;bottom:4%;z-index:5;min-height:36px;padding:7px 12px;border:1px solid #d4ae76;border-radius:20px;color:#fff0ce;background:#18120eea;font:600 12px system-ui;box-shadow:0 2px 10px #0007;white-space:nowrap}
 #room.spinning #externalLaunch{right:19%}
 main:not([data-theme=original]) #room #externalLaunch{right:4%;bottom:6%}
 main:not([data-theme=original]) #room.spinning #externalLaunch{right:19%}
 main{position:relative}
 #externalPanel{position:absolute;z-index:12;right:3%;width:min(280px,82%);max-height:min(500px,65vh);max-height:min(500px,65dvh);overflow:auto;overscroll-behavior:contain;background:#1a1511f7;color:#f8e5c4;border:1px solid #a98454;border-radius:12px;box-shadow:0 8px 28px #000b;text-align:left;line-height:1.4;font:14px system-ui}
 #externalPanel:has(#externalForm[hidden]){width:min(340px,94%);max-height:80dvh}
 #externalPanel[hidden],#externalPanel [hidden]{display:none!important}
 #externalPanel header{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 8px;background:#292118;border-bottom:1px solid #745638}
 #externalPanel header strong{font:600 14px system-ui;color:#f6dba6;margin:0 auto 0 0}
 #externalPanel #externalDirect{display:flex;align-items:center;justify-content:center;min-height:36px;border:1px solid #8e7048;border-radius:6px;background:#302319;color:#f8e5c4;text-decoration:none;font:13px system-ui;padding:6px 9px;box-sizing:border-box;margin-bottom:5px}
 #externalPanel button{border:1px solid #8e7048;border-radius:6px;background:#302319;color:#f8e5c4;padding:6px 9px;min-height:36px;font:13px system-ui}
 #externalPanel #externalClose{font:24px/1 system-ui;width:42px;height:42px;flex:none}
 #externalPanel #externalBody{padding:9px;display:grid;gap:8px}
 #externalPanel form{display:grid;gap:6px;margin:0}
 #externalPanel #externalMenu{display:grid;gap:5px}
 #externalPanel details{border:1px solid #8e7048;border-radius:6px;background:#261e16}
 #externalPanel summary{cursor:pointer;min-height:38px;padding:8px;box-sizing:border-box;color:#f8e5c4;font:600 12px/1.6 system-ui;overflow-wrap:anywhere}
 #externalPanel .externalLinks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:0 5px 5px}
 #externalPanel .externalLinks a{display:flex;align-items:center;justify-content:center;min-width:0;min-height:36px;box-sizing:border-box;padding:5px 3px;text-align:center;text-decoration:none;border:1px solid #745638;background:#302319;color:#f8e5c4;border-radius:5px;font:12px/1.3 system-ui;overflow-wrap:anywhere}
 #externalPanel #externalPlayFields{padding:6px;display:grid;gap:6px}
 #externalPanel #externalLocal{width:100%;font-weight:600}
 #externalPanel #externalMenuNote{display:block;padding:0 2px}
 #externalPanel #externalMessage:empty,#externalPanel #externalMedia:empty{display:none}
 #externalPanel label{display:grid;gap:4px;font-size:12px;color:#e9d1ae}
 #externalPanel input,#externalPanel select{width:100%;min-width:0;box-sizing:border-box;border:1px solid #8e7048;border-radius:6px;background:#120e0b;color:#fff1db;padding:8px;font:16px system-ui}
 #externalPanel small{letter-spacing:0;line-height:1.5;font-size:11px;overflow-wrap:anywhere}
 #externalPanel iframe{display:block;width:100%;min-width:200px;border:0;border-radius:7px;background:#171411}
 #externalPanel audio{display:block;width:100%;height:44px}
 #externalPanel #externalMessage{margin:0;color:#fae4bd;overflow-wrap:anywhere;font-size:12px}
 :host([data-immersive][data-controls-hidden]) #room #externalLaunch{opacity:0;pointer-events:none;visibility:hidden}
 @media(max-width:640px){#room #externalLaunch{right:4%;bottom:3%;min-height:36px;font-size:11px;padding:6px 9px}#room.spinning #externalLaunch,main:not([data-theme=original]) #room.spinning #externalLaunch{right:28%}#externalPanel{right:3%;width:min(270px,80%)}}
 @media(max-height:500px) and (orientation:landscape){#externalPanel{max-height:90dvh}}
`
root.append(externalCss)
const externalLaunch=document.createElement('button')
externalLaunch.id='externalLaunch';externalLaunch.type='button';externalLaunch.setAttribute('aria-expanded','false');externalLaunch.setAttribute('aria-controls','externalPanel')
room.append(externalLaunch)
const externalPanel=document.createElement('aside')
externalPanel.id='externalPanel';externalPanel.hidden=true;externalPanel.setAttribute('aria-labelledby','externalTitle')
externalPanel.innerHTML='<header><strong id="externalTitle"></strong><button type="button" id="externalChange" hidden></button><button type="button" id="externalClose" aria-label="停止して閉じる">×</button></header><div id="externalBody"><form id="externalForm"><div id="externalMenu"><details class="externalGroup"><summary id="externalStreaming">主要音楽サービス</summary><div class="externalLinks"><a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer">YouTube ↗</a><a href="https://music.youtube.com/" target="_blank" rel="noopener noreferrer">YouTube Music ↗</a><a href="https://open.spotify.com/" target="_blank" rel="noopener noreferrer">Spotify ↗</a><a href="https://music.apple.com/jp/" target="_blank" rel="noopener noreferrer">Apple Music ↗</a><a href="https://music.amazon.co.jp/" target="_blank" rel="noopener noreferrer">Amazon Music ↗</a><a href="https://music.line.me/top" target="_blank" rel="noopener noreferrer">LINE MUSIC ↗</a><a href="https://awa.fm/" target="_blank" rel="noopener noreferrer">AWA ↗</a><a href="https://music.rakuten.co.jp/" target="_blank" rel="noopener noreferrer">楽天Music ↗</a><a href="https://www.kkbox.com/jp/ja/" target="_blank" rel="noopener noreferrer">KKBOX ↗</a><a href="https://www.docomo.ne.jp/service/hits/" target="_blank" rel="noopener noreferrer">dヒッツ ↗</a><a href="https://au.utapass.auone.jp/" target="_blank" rel="noopener noreferrer">auミュージックパス ↗</a><a href="https://www.qobuz.com/jp-ja/" target="_blank" rel="noopener noreferrer">Qobuz ↗</a></div></details><details class="externalGroup"><summary id="externalCreators">音楽制作・アーティスト</summary><div class="externalLinks"><a href="https://suno.com/" target="_blank" rel="noopener noreferrer">Suno ↗</a><a href="https://soundcloud.com/" target="_blank" rel="noopener noreferrer">SoundCloud ↗</a><a href="https://bandcamp.com/" target="_blank" rel="noopener noreferrer">Bandcamp ↗</a></div></details><details class="externalGroup"><summary id="externalStores">音源購入・ハイレゾ</summary><div class="externalLinks"><a href="https://mora.jp/" target="_blank" rel="noopener noreferrer">mora ↗</a><a href="https://recochoku.jp/" target="_blank" rel="noopener noreferrer">レコチョク ↗</a></div></details></div><small id="externalMenuNote"></small><button type="button" id="externalLocal"></button><label id="externalFileBox" hidden><span id="externalFileLabel"></span><input type="file" id="externalFile" accept="audio/*,.wav,.mp3,.m4a,.aac,.flac,.ogg,.aiff,.aif"></label><small id="externalLocalHint" hidden></small><details id="externalPlayOptions"><summary id="externalPlaySummary"></summary><div id="externalPlayFields"><label><span id="externalSourceLabel"></span><select id="externalSource"><option value="youtube">YouTube</option><option value="spotify">Spotify</option><option value="apple">Apple Music</option></select></label><div id="externalURLBox"><a id="externalDirect" target="_blank" rel="noopener noreferrer"></a><label><span id="externalURLLabel"></span><input type="url" id="externalURL" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://…"></label><button type="submit" id="externalLoad" style="width:100%;margin-top:6px"></button></div><small id="externalHint"></small></div></details></form><div id="externalMedia"></div><p id="externalMessage" role="status" aria-live="polite"></p></div>'
main.append(externalPanel)
const ext=id=>externalPanel.querySelector('#'+id)
const extForm=ext('externalForm'),extURL=ext('externalURL'),extFile=ext('externalFile'),extSource=ext('externalSource'),extMedia=ext('externalMedia'),extMsg=ext('externalMessage')
let extObjectURL=null
const extText=(ja,en)=>document.documentElement.lang==='en'?en:ja
function positionExternal(){
 if(externalPanel.hidden)return
 const mr=main.getBoundingClientRect(),rr=externalLaunch.getBoundingClientRect()
 const target=rr.bottom-mr.top-8-externalPanel.offsetHeight
 const minimum=host.hasAttribute('data-immersive')?8:Math.max(8,-mr.top+8)
 externalPanel.style.top=Math.max(minimum,target)+'px'
}
function updateExternalSource(){
 const services={youtube:['YouTube','https://www.youtube.com/'],spotify:['Spotify','https://open.spotify.com/'],apple:['Apple Music','https://music.apple.com/jp/']}
 {const [name,href]=services[extSource.value];const a=ext('externalDirect');a.href=href;a.textContent=extText(name+' を開く ↗','Open '+name+' ↗');a.title=extText('外部サービスを別画面で開きます','Opens external service in a separate view')}
 ext('externalHint').textContent=extText('試聴室内での再生を試す場合は共有リンクを入力してください。外部サービスの再生はここから停止できません。','For in-room playback, paste a share link. External service playback cannot be stopped from here.')
 positionExternal()
}
function externalLang(){
 externalLaunch.textContent=extText('♪ WEB MUSIC LIBRARY','♪ WEB MUSIC LIBRARY')
 externalLaunch.title=extText('WEB MUSIC LIBRARY','WEB MUSIC LIBRARY')
 ext('externalTitle').textContent=extText('WEB MUSIC LIBRARY','WEB MUSIC LIBRARY')
 ext('externalChange').textContent=extText('変更','Change')
 ext('externalStreaming').textContent=extText('主要音楽サービス','Music streaming')
 ext('externalCreators').textContent=extText('音楽制作・アーティスト','Music creation & artists')
 ext('externalStores').textContent=extText('音源購入・ハイレゾ','Music stores & hi-res')
 ext('externalMenuNote').textContent=extText('各サービスを別画面で開きます。','Opens each service separately.')
 ext('externalLocal').textContent=extText('自分の音源を選択','Choose local audio')
 ext('externalPlaySummary').textContent=extText('共有リンクで試聴','Play share links')
 ext('externalClose').setAttribute('aria-label',extText('停止して閉じる','Stop and close'))
 ext('externalSourceLabel').textContent=extText('再生元','Source')
 ext('externalLocalHint').textContent=extText('端末内のファイルを再生します。ファイルは送信しません。','Play your device files; never uploaded.')
 ext('externalURLLabel').textContent=extText('共有リンク','Share link')
 ext('externalLoad').textContent=extText('試聴室内で開く','Open in room')
 ext('externalFileLabel').textContent=extText('音源ファイルを選択','Choose audio file')
 updateExternalSource()
}
function clearExternalMedia(){
 const a=extMedia.querySelector('audio')
 if(a){a.pause();a.removeAttribute('src');a.load()}
 const frame=extMedia.querySelector('iframe')
 if(frame){frame.removeAttribute('src');frame.remove()}
 extMedia.replaceChildren()
 if(extObjectURL){URL.revokeObjectURL(extObjectURL);extObjectURL=null}
}
function closeExternal(focus=false){
 clearExternalMedia();externalPanel.hidden=true;externalLaunch.setAttribute('aria-expanded','false')
 extForm.hidden=false;ext('externalChange').hidden=true;extFile.value='';extMsg.textContent=''
 ext('externalFileBox').hidden=true;ext('externalLocalHint').hidden=true
 for(const d of externalPanel.querySelectorAll('details'))d.open=false
 if(focus)externalLaunch.focus({preventScroll:true})
}
function openExternal(){
 if(!externalPanel.hidden){closeExternal(true);return}
 externalPanel.hidden=false;externalLaunch.setAttribute('aria-expanded','true');updateExternalSource()
 positionExternal();ext('externalStreaming').focus({preventScroll:true})
}
function displayExternal(){
 if(on)pauseRoom()
 extForm.hidden=true;ext('externalChange').hidden=false;extMsg.textContent=''
 positionExternal()
}
function externalEmbed(raw,kind){
 let url
 try{url=new URL(raw.trim())}catch(e){return null}
 if(url.protocol!=='https:'||url.username||url.password||url.port)return null
 const h=url.hostname.toLowerCase(),p=url.pathname.split('/').filter(Boolean)
 if(kind==='youtube'&&['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(h)){
  const id=h==='youtu.be'?p[0]:p[0]==='watch'?url.searchParams.get('v'):['shorts','live','embed'].includes(p[0])?p[1]:null
  if(id&&/^[A-Za-z0-9_-]{11}$/.test(id))return {src:'https://www.youtube.com/embed/'+id+'?playsinline=1',height:200,title:'YouTube'}
  const list=url.searchParams.get('list')
  if(list&&/^[A-Za-z0-9_-]{10,100}$/.test(list)&&['playlist','watch','embed'].includes(p[0]))return {src:'https://www.youtube.com/embed/videoseries?list='+list+'&playsinline=1',height:200,title:'YouTube'}
 }
 if(kind==='spotify'&&h==='open.spotify.com'){
  const a=p.filter(x=>!/^intl-[a-z-]+$/.test(x)&&x!=='embed')
  if(['track','album','playlist','episode','show','artist'].includes(a[0])&&/^[A-Za-z0-9]{22}$/.test(a[1]||'')&&a.length===2)return {src:'https://open.spotify.com/embed/'+a[0]+'/'+a[1],height:a[0]==='track'||a[0]==='episode'?152:352,title:'Spotify'}
 }
 if(kind==='apple'&&['music.apple.com','embed.music.apple.com'].includes(h)&&/^[a-z]{2}$/i.test(p[0]||'')&&['album','song','playlist','music-video'].includes(p[1])&&p.length>=3&&/^(?:[0-9]+|pl\.[A-Za-z0-9._-]+)$/.test(p[p.length-1])){
  const target=new URL('https://embed.music.apple.com'+url.pathname)
  const i=url.searchParams.get('i')
  if(i&&/^\d+$/.test(i))target.searchParams.set('i',i)
  return {src:target.href,height:i||p[1]==='song'?175:450,title:'Apple Music'}
 }
 return null
}
ext('externalMenu').addEventListener('click',e=>{if(e.target.closest('a'))pauseRoom()})
for(const d of ext('externalMenu').querySelectorAll('details'))d.addEventListener('toggle',()=>{if(d.open){ext('externalFileBox').hidden=true;ext('externalLocalHint').hidden=true;for(const other of ext('externalMenu').querySelectorAll('details'))if(other!==d)other.open=false;ext('externalPlayOptions').open=false}positionExternal()})
ext('externalLocal').onclick=()=>{clearExternalMedia();extMsg.textContent='';ext('externalPlayOptions').open=false;for(const d of ext('externalMenu').querySelectorAll('details'))d.open=false;ext('externalFileBox').hidden=false;ext('externalLocalHint').hidden=false;positionExternal();extFile.click()}
ext('externalPlayOptions').addEventListener('toggle',()=>{if(ext('externalPlayOptions').open){ext('externalFileBox').hidden=true;ext('externalLocalHint').hidden=true;for(const d of ext('externalMenu').querySelectorAll('details'))d.open=false}positionExternal()})
externalLaunch.onclick=openExternal
ext('externalClose').onclick=()=>closeExternal(true)
ext('externalChange').onclick=()=>{clearExternalMedia();extForm.hidden=false;ext('externalChange').hidden=true;extFile.value='';extMsg.textContent='';updateExternalSource();ext('externalPlaySummary').focus({preventScroll:true})}
extSource.onchange=()=>{clearExternalMedia();extURL.value='';extFile.value='';extMsg.textContent='';updateExternalSource()}
extForm.onsubmit=e=>{
 e.preventDefault()
 const info=externalEmbed(extURL.value,extSource.value)
 if(!info){extMsg.textContent=extText('選択したサービスの正しい共有リンクを入力してください。','Enter a valid share link for the selected service.');return}
 clearExternalMedia();displayExternal()
 const f=document.createElement('iframe')
 f.title=info.title;f.height=String(info.height);f.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.src=info.src
 extMedia.append(f);positionExternal()
}
extFile.onchange=()=>{
 const file=extFile.files?.[0];if(!file)return
 clearExternalMedia()
 if(!file.type.startsWith('audio/')&&!/\.(wav|mp3|m4a|aac|flac|ogg|aiff?|opus|wma)$/i.test(file.name)){extMsg.textContent=extText('音源ファイルを選択してください。','Choose an audio file.');return}
 displayExternal();extObjectURL=URL.createObjectURL(file)
 const name=document.createElement('small');name.textContent=file.name
 const a=document.createElement('audio');a.controls=true;a.preload='metadata';a.setAttribute('playsinline','');a.src=extObjectURL
 a.onerror=()=>{extMsg.textContent=extText('この形式はお使いのブラウザで再生できません。別の音源をお試しください。','This format is not supported by your browser. Try another audio file.');positionExternal()}
 extMedia.append(name,a);positionExternal()
}
externalPanel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeExternal(true)}})
window.addEventListener('pagehide',()=>closeExternal())
window.addEventListener('resize',positionExternal)
new ResizeObserver(positionExternal).observe(externalPanel)
new ResizeObserver(positionExternal).observe(room)
new MutationObserver(externalLang).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
new MutationObserver(positionExternal).observe(host,{attributes:true,attributeFilter:['data-immersive']})
externalLang()

function reveal(){if($('#room img').naturalWidth){host.hidden=false;host.closest('header').classList.add('has-room')}}
$('#room img').addEventListener('load',reveal);reveal()
})()
