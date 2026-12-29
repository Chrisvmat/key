import {keys,mod} from './theory.ts'
// Krumhansl-Kessler major and minor profiles
const profiles=[[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17]]
function unit(v:number[]){
 const mean=v.reduce((a,b)=>a+b)/12, centered=v.map(x=>x-mean)
 return centered.map(x=>x/(Math.hypot(...centered)||1))
}
export function analyze(samples:Float32Array,rate:number,solo:boolean){
 // Hann window, radix-2 FFT and interpolated spectral peaks
 const N=2**Math.round(Math.log2(rate*.19)), real=new Float64Array(N),imag=new Float64Array(N)
 const win=real.map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/N))
 const chroma=Array(12).fill(0) as number[]
 const frames:{top:number,chosen:{hz:number,b:number,note:number}[]}[]=[]
 for(let start=0;start+N<=samples.length;start+=N/2){
  imag.fill(0)
  for(let i=0,j=0;i<N;i++){
   real[j]=samples[start+i]*win[i]
   let bit=N>>1
   while(j&bit){j^=bit;bit>>=1}
   j^=bit
  }
  for(let len=2;len<=N;len*=2){
   const c=Math.cos(2*Math.PI/len),s=-Math.sin(2*Math.PI/len)
   for(let i=0;i<N;i+=len){
    let x=1,y=0
    for(let j=i;j<i+len/2;j++){
     const k=j+len/2,u=x*real[k]-y*imag[k],v=x*imag[k]+y*real[k]
     real[k]=real[j]-u;imag[k]=imag[j]-v;real[j]+=u;imag[j]+=v
     const t=x*c-y*s;y=x*s+y*c;x=t
    }
   }
  }
  const end=Math.floor(1700*N/rate)
  for(let i=0;i<=end+1;i++)real[i]=Math.hypot(real[i],imag[i])
  const peaks:{hz:number,b:number,note:number}[]=[]
  for(let i=Math.ceil(60*N/rate);i<=end;i++){
   const a=real[i-1],b=real[i],c=real[i+1]
   if(b<=a||b<=c||b<N*.000002)continue
   const hz=(i+.5*(a-c)/(a-2*b+c))*rate/N
   const note=69+12*Math.log2(hz/440)
   peaks.push({hz,b,note})
  }
  peaks.sort((a,b)=>b.b-a.b)
  if(!peaks.length)continue
  const top=peaks[0].b
  // Reject diffuse noise before normalising quiet tonal frames.
  const energy=peaks.reduce((v,p)=>v+p.b*p.b,0)
  if(top*top<energy*.055)continue
  let chosen=peaks.filter(p=>p.b>top*.115).slice(0,14)
  if(solo){
   const fundamental=chosen.filter(p=>p.hz<1000&&Math.abs(peaks[0].hz/p.hz-Math.round(peaks[0].hz/p.hz))<.04).sort((a,b)=>a.hz-b.hz)[0]
   if(!fundamental)continue
   chosen=[fundamental]
  }
  frames.push({top,chosen})
 }
 const levels=frames.map(f=>f.top).sort((a,b)=>a-b)
 const reference=levels[Math.floor(levels.length*.9)]||1
 const usable=frames.filter(f=>f.top>reference*.055)
 if(usable.length<6)throw Error('Signal too quiet or noisy. Move closer and record a clear phrase.')
 // Estimate tuning as a circular mean of deviations from equal temperament.
 let re=0,im=0
 for(const {chosen,top} of usable)for(const p of chosen){
  re+=Math.cos(p.note*2*Math.PI)*p.b/top;im+=Math.sin(p.note*2*Math.PI)*p.b/top
 }
 const offset=Math.atan2(im,re)/(2*Math.PI)
 const bass=Array(12).fill(0),ends=Array(12).fill(0)
 const chords=Array(24).fill(0),arrivals=Array(24).fill(0)
 let prev=-1,candidate=-1,count=0
 for(const [j,{chosen,top}] of usable.entries()){
  const frame=Array(12).fill(0)
  let low=Infinity,root=-1
  for(const p of chosen){
   const note=p.note-offset,n=mod(Math.round(note))
   // A third harmonic often masquerades as a prominent fifth.
   const overtone=!solo&&chosen.some(q=>{
    const ratio=p.hz/q.hz
    return q.b>p.b*1.2&&ratio>1.9&&ratio<7.1&&Math.abs(ratio-Math.round(ratio))<.035
   })
   const value=(p.b/top)**.64*(1-Math.abs(note-Math.round(note)))*(overtone?.17:1)
   frame[n]=Math.max(frame[n],value)
   if(value>.37&&p.hz<low){root=n;low=p.hz}
  }
  const sum=frame.reduce((a,b)=>a+b,0)||1
  const end=j>=usable.length-Math.min(7,Math.ceil(usable.length*.15))
  for(let i=0;i<12;i++){
   chroma[i]+=frame[i]/sum
   if(end)ends[i]+=frame[i]/sum
  }
  if(root>=0&&low<240)bass[root]++
  if(solo)continue
  let best=-1,strength=0
  for(let i=0;i<24;i++){
   const r=i%12,third=frame[mod(r+(i>=12?3:4))],fifth=frame[mod(r+7)]
   if(Math.min(frame[r],third,fifth)<.14)continue
   const v=(frame[r]+third+fifth)/sum+(root===r?.11:0)
   if(v>strength){best=i;strength=v}
  }
  if(best<0||strength<.68)continue
  count=best===candidate?count+1:1;candidate=best
  if(count===2&&best!==prev){
   chords[best]++
   if(prev>=0){
    const step=mod(prev-best)
    if(step===7||step===5)arrivals[best]+=step===7?1:.55
   }
   prev=best
  }
 }
 const max=Math.max(...chroma)
 const notes=chroma.map((v,i)=>({v,i})).filter(o=>o.v>max*.115).sort((a,b)=>b.v-a.v).map(o=>o.i)
 const balanced=chroma.map(v=>Math.sqrt(v/max))
 const x=unit(balanced)
 const ranked=keys.map((k,index)=>{
  const rel=(i:number)=>mod(k.root+i)
  const corr=unit(profiles[+k.min]).reduce((sum,w,i)=>sum+w*x[rel(i)],0)
  const outside=(k.min?[1,4,6,9,11]:[1,3,6,8,10]).reduce((v,i)=>v+balanced[rel(i)],0)
  const support=(chords[index]+arrivals[index]*1.25)/(1+chords.reduce((a,b)=>a+b,0))
  const final=ends[k.root]/Math.max(1,...ends)
  const score=.72*corr-.24*outside+.12*bass[k.root]/Math.max(1,...bass)
    +.46*support+(prev===index?.18:0)+(solo?.18:.08)*final
  return {...k,score,corr}
 }).sort((a,b)=>b.score-a.score)
 if(notes.length<3||ranked[0].corr<.28||ranked[0].score<.18)throw Error('No clear key yet. Try a longer section with a few chord changes.')
 return {notes,ranked:ranked.slice(0,5)}
}
