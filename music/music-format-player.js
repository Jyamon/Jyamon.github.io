/* One audio element per track; choose any registered format. */
(function(){
'use strict';
const tr=(ja,en)=>document.documentElement.lang==='en'?en:ja;
document.querySelectorAll('.cval-format-player').forEach(root=>{
 const audio=root.querySelector('audio'), buttons=[...root.querySelectorAll('button[data-audio-format]')],status=root.querySelector('.cval-format-status');
 if(!audio||!buttons.length)return;
 const title=audio.getAttribute('aria-label').replace(/ MP3$/,'');
 let version=0;
 const message=(s)=>{status.textContent=s;status.hidden=!s;};
 buttons.forEach(btn=>btn.addEventListener('click',()=>{
  if(btn.getAttribute('aria-pressed')==='true')return;
  const token=++version;
  const wasPlaying=!audio.paused&&!audio.ended;
  const position=Number.isFinite(audio.currentTime)?audio.currentTime:0;
  audio.pause();
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  audio.setAttribute('aria-label',title+' '+btn.textContent);
  message('');
  audio.src=btn.dataset.audioSrc;
  // Keep the playback position when switching formats. Resume only if previously playing.
  if(position>0||wasPlaying){
   audio.addEventListener('loadedmetadata',()=>{
    if(token!==version)return;
    if(Number.isFinite(audio.duration))audio.currentTime=Math.min(position,Math.max(0,audio.duration-.05));
   },{once:true});
  }
  audio.load();
  if(wasPlaying)audio.play().catch(()=>{if(token===version)message(tr('再生ボタンを押してください。','Press Play to resume.'));});
 }));
 audio.addEventListener('error',()=>message(tr('この形式を再生できません。別の形式を選ぶか、ダウンロードしてください。','This format could not be played. Choose another format or download the file.')));
 audio.addEventListener('playing',()=>message(''));
});
})();
