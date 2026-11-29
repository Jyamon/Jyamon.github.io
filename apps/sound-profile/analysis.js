'use strict';
const BANDS=[[20,40],[40,60],[60,80],[80,120],[120,200],[200,500],[500,1000],[1000,2000],[2000,5000],[5000,10000],[10000,20000]];
const CORR=[[20,80],[80,200],[200,500],[500,2000],[2000,20000]];
function analyze(L,R,sr,progress){
 const N=16384,H=N/2,stereo=!!R,channels=stereo?2:1,nyq=sr/2,upper=Math.min(nyq,20000);
 if(!L.length||sr<8000)throw Error('Audio is empty or sample rate is too low.');
 const rev=new Uint32Array(N),win=new Float64Array(N),cos=new Float64Array(H),sin=new Float64Array(H);
 for(let i=0,j=0;i<N;i++){rev[i]=j;let k=N>>1;while(k&&(j&k)){j^=k;k>>=1;}j^=k;win[i]=.5-.5*Math.cos(2*Math.PI*i/N);}
 for(let i=0;i<H;i++){cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=-Math.sin(2*Math.PI*i/N);}
 const ar=new Float64Array(N),ai=new Float64Array(N),br=new Float64Array(N),bi=new Float64Array(N);
 function fft(src,start,re,im){for(let i=0;i<N;i++){re[rev[i]]=(src[start+i]||0)*win[i];im[rev[i]]=0;}for(let len=2;len<=N;len*=2){let half=len/2,step=N/len;for(let p=0;p<N;p+=len)for(let j=0;j<half;j++){let a=p+j,b=a+half,k=j*step,vr=re[b]*cos[k]-im[b]*sin[k],vi=re[b]*sin[k]+im[b]*cos[k];re[b]=re[a]-vr;im[b]=im[a]-vi;re[a]+=vr;im[a]+=vi;}}}
 const spec=new Float64Array(H+1),bp=new Float64Array(BANDS.length),cl=new Float64Array(CORR.length),cr=new Float64Array(CORR.length),cx=new Float64Array(CORR.length);
 const first=Math.ceil(20*N/sr),last=Math.min(H,Math.floor(upper*N/sr)),bandIndex=new Int8Array(H+1).fill(-1),corIndex=new Int8Array(H+1).fill(-1);
 for(let k=first;k<=last;k++){let f=k*sr/N;bandIndex[k]=BANDS.findIndex(([a,b],i)=>f>=a&&(f<b||i===BANDS.length-1&&f<=b));corIndex[k]=CORR.findIndex(([a,b],i)=>f>=a&&(f<b||i===CORR.length-1&&f<=b));}
 let frames=0;const totalFrames=Math.ceil(L.length/H);for(let start=-H;start<L.length;start+=H){fft(L,start,ar,ai);if(stereo)fft(R,start,br,bi);for(let k=first;k<=last;k++){let l=ar[k]*ar[k]+ai[k]*ai[k],r=stereo?br[k]*br[k]+bi[k]*bi[k]:0,weight=k===H?1:2,p=(l+r)*weight/channels;spec[k]+=p;let j=bandIndex[k];if(j>=0)bp[j]+=p;j=corIndex[k];if(stereo&&j>=0){cl[j]+=l*weight;cr[j]+=r*weight;cx[j]+=(ar[k]*br[k]+ai[k]*bi[k])*weight;}}frames++;if(frames%32===0)progress(Math.min(.95,frames/(totalFrames+1)*.95));}
 let sum=0,peak=0,levels=[],timeline=[],block=0,count=0,blockPeak=0,clips=0;
 for(let i=0;i<L.length;i++){let l=L[i],r=stereo?R[i]:0,q=(l*l+r*r)/channels,p=Math.max(Math.abs(l),Math.abs(r));sum+=q;peak=Math.max(peak,p);block+=q;blockPeak=Math.max(blockPeak,p);count++;if(p>=.999)clips++;if(count===sr||i===L.length-1){if(count>=sr*.25){let db=10*Math.log10(Math.max(1e-16,block/count));timeline.push([i/sr,db]);if(db>-70)levels.push(db);}block=0;count=0;blockPeak=0;}}
 const total=bp.reduce((a,b)=>a+b,0),bands=Array.from(bp,x=>total>0?x/total*100:null);
 let pk=first;for(let k=first;k<=last;k++)if(spec[k]>spec[pk])pk=k;
 levels.sort((a,b)=>a-b);const percentile=p=>levels.length?levels[Math.floor((levels.length-1)*p)]:null;
 const rms=10*Math.log10(Math.max(1e-16,sum/L.length)),peakDb=20*Math.log10(Math.max(1e-8,peak)),p10=percentile(.1),p90=percentile(.9);
 const smooth=[];for(let j=0;j<120;j++){let a=20*Math.pow(1000,j/120),b=20*Math.pow(1000,(j+1)/120),lo=Math.max(first,Math.ceil(a*N/sr)),hi=Math.min(last,Math.ceil(b*N/sr)-1),q=0;for(let k=lo;k<=hi;k++)q+=spec[k];smooth.push([Math.sqrt(a*b),hi>=lo&&total>0?10*Math.log10(Math.max(1e-15,q/total)):null]);}
 return {duration:L.length/sr,sr,channels,upper,fft:N,bands,below80:total?bands.slice(0,3).reduce((a,b)=>a+b,0):null,below200:total?bands.slice(0,5).reduce((a,b)=>a+b,0):null,peakHz:total?pk*sr/N:null,rms,peakDb,crest:peakDb-rms,p10,p90,range:p10===null?null:p90-p10,clips,corr:stereo?Array.from(cx,(x,i)=>cl[i]>1e-10&&cr[i]>1e-10?Math.max(-1,Math.min(1,x/Math.sqrt(cl[i]*cr[i]))):null):CORR.map(()=>null),spectrum:smooth,timeline};
}
self.onmessage=e=>{try{const {L,R,sr}=e.data;const result=analyze(L,R,sr,p=>self.postMessage({progress:p}));self.postMessage({result});}catch(e){self.postMessage({error:e.message||String(e)});}};
