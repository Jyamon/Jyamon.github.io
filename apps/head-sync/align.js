/* Head Sync: normalized cross correlation, signed lag means target is later. */
(function(root){
'use strict';
const fftTables=new Map();
function fft(r,i,inverse=false){
 const n=r.length;let table=fftTables.get(n);
 if(!table){const re=new Float64Array(n/2),im=new Float64Array(n/2),rev=new Uint32Array(n);for(let j=0;j<n/2;j++){const a=-2*Math.PI*j/n;re[j]=Math.cos(a);im[j]=Math.sin(a);}for(let j=1;j<n;j++)rev[j]=(rev[j>>1]>>1)|((j&1)*(n>>1));table={re,im,rev};fftTables.set(n,table);}
 const {re,im,rev}=table;
 for(let a=1;a<n;a++){const b=rev[a];if(a<b){let t=r[a];r[a]=r[b];r[b]=t;t=i[a];i[a]=i[b];i[b]=t;}}
 for(let len=2;len<=n;len*=2){const half=len/2,stride=n/len;
  for(let a=0;a<n;a+=len)for(let j=0;j<half;j++){const p=a+j,q=p+half,k=j*stride,cr=re[k],ci=inverse?-im[k]:im[k],tr=r[q]*cr-i[q]*ci,ti=r[q]*ci+i[q]*cr;r[q]=r[p]-tr;i[q]=i[p]-ti;r[p]+=tr;i[p]+=ti;}
 }if(inverse)for(let p=0;p<n;p++){r[p]/=n;i[p]/=n;}
}
function decimate(x,step,limit){const n=Math.floor(Math.min(x.length,limit)/step),out=new Float64Array(n);for(let i=0;i<n;i++){let sum=0;for(let k=0;k<step;k++)sum+=x[i*step+k];out[i]=sum/step;}return out;}
function sums(x){const s=new Float64Array(x.length+1),q=new Float64Array(x.length+1);for(let j=0;j<x.length;j++){s[j+1]=s[j]+x[j];q[j+1]=q[j]+x[j]*x[j];}return [s,q];}
function norm(dot,sx,sy,xx,yy,n){const a=xx-sx*sx/n,b=yy-sy*sy/n;return a>1e-12&&b>1e-12?(dot-sx*sy/n)/Math.sqrt(a*b):0;}
function prepare(x,sr){const step=Math.max(1,Math.round(sr/1500)),ref=decimate(x,step,Math.round(sr*30)),maxLag=Math.floor(sr*10/step),maxTarget=Math.ceil(sr*40/step);let n=1;while(n<ref.length+maxTarget)n*=2;
 const re=new Float64Array(n),im=new Float64Array(n);re.set(ref);fft(re,im);return {x,sr,step,ref,maxLag,maxTarget,n,re,im,prefix:sums(ref)};
}
function align(pre,y){
 const {x,sr,step,ref,maxLag,maxTarget,n,re,im,prefix}=pre,target=decimate(y,step,maxTarget*step),br=new Float64Array(n),bi=new Float64Array(n);br.set(target);fft(br,bi);
 for(let j=0;j<n;j++){const r=re[j]*br[j]+im[j]*bi[j],i=re[j]*bi[j]-im[j]*br[j];br[j]=r;bi[j]=i;}fft(br,bi,true);
 const [xs,xq]=prefix,[ys,yq]=sums(target),minOverlap=Math.max(1,Math.min(Math.round(3*sr/step),Math.floor(Math.min(ref.length,target.length)*.65))),scores=[];let best={lag:0,score:-Infinity};
 for(let d=-maxLag;d<=maxLag;d++){const a=Math.max(0,-d),z=Math.min(ref.length,target.length-d),count=z-a;if(count<minOverlap)continue;
  const score=norm(br[d>=0?d:n+d],xs[z]-xs[a],ys[z+d]-ys[a+d],xq[z]-xq[a],yq[z+d]-yq[a+d],count);scores.push({lag:d,score});if(score>best.score)best={lag:d,score};}
 if(!Number.isFinite(best.score)||best.score<.50)return {samples:0,score:Math.max(0,best.score||0),ok:false};
 const rival=scores.reduce((v,p)=>Math.abs(p.lag-best.lag)>Math.round(.12*sr/step)?Math.max(v,p.score):v,-1);
 if(rival>best.score-.035)return {samples:0,score:best.score,ok:false};
 const center=best.lag*step,radius=2*step+2,lo=Math.max(-Math.round(sr*10),center-radius),hi=Math.min(Math.round(sr*10),center+radius);
 const a=Math.max(0,-lo),z=Math.min(x.length,y.length-hi,Math.round(sr*30)),span=z-a;if(span<Math.min(sr*.5,x.length*.3))return {samples:0,score:best.score,ok:false};
 const width=Math.min(1536,Math.floor(span/6)),starts=Array.from({length:6},(_,j)=>a+Math.floor((span-width)*j/5));
 let fine={lag:center,score:-Infinity};
 for(let d=lo;d<=hi;d++){let xy=0,sx=0,sy=0,xx=0,yy=0,count=0;for(const p of starts){for(let k=p;k<p+width;k++){const u=x[k],v=y[k+d];xy+=u*v;sx+=u;sy+=v;xx+=u*u;yy+=v*v;count++;}}const score=norm(xy,sx,sy,xx,yy,count);if(score>fine.score)fine={lag:d,score};}
 const ok=Number.isFinite(fine.score)&&fine.score>=.50;return {samples:ok?fine.lag:0,score:Math.max(0,fine.score||0),ok};
}
function commonRange(lengths,shifts){const start=Math.max(0,...shifts.map(d=>-d)),end=Math.min(...lengths.map((n,i)=>n-shifts[i]));return {start,end,length:Math.max(0,end-start)};}
root.HeadSyncMath={prepare,align,commonRange};
})(typeof self!=='undefined'?self:globalThis);
