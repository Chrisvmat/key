import {keys,mod} from './theory.ts'

// Normalised autocorrelation. The earliest strong local maximum estimates
// the fundamental period even when a higher harmonic is louder.
function pitch(frame:Float32Array,rate:number){
 const cap=Math.ceil(rate/70), size=frame.length-cap-1
 const scores=new Float64Array(cap+2)
 let best=0
 for(let lag=Math.floor(rate/1000);lag<=cap+1;lag++){
  let dot=0,total=0
  for(let i=0;i<size;i++){
   const a=frame[i],b=frame[i+lag]
   dot+=a*b;total+=a*a+b*b
  }
  scores[lag]=2*dot/(total||1)
  if(lag>1&&scores[lag]<scores[lag-1])best=Math.max(best,scores[lag-1])
 }
 for(let i=Math.ceil(rate/960);i<=cap;i++){
  const a=scores[i-1],b=scores[i],c=scores[i+1]
  if(b<.66||b<best*.91||a>b||b<=c)continue
  const period=i+.5*(a-c)/(a-2*b+c)
  return {midi:69+12*Math.log2(rate/(440*period)),quality:b}
 }
}

export function humming(samples:Float32Array,rate:number){
 // Average to ~8 kHz and remove DC and low-frequency rumble.
 const stride=Math.max(1,Math.floor(rate/8000))
 const hz=rate/stride,signal=new Float32Array(Math.floor(samples.length/stride))
 let mean=0
 const decay=1-Math.exp(-2*Math.PI*65/hz)
 for(let i=0;i<signal.length;i++){
  let v=0
  for(let j=0;j<stride;j++)v+=samples[i*stride+j]/stride
  mean+=decay*(v-mean);signal[i]=v-mean
 }
 const hop=Math.round(hz*.02),width=3*hop
 const windows=[]
 for(let i=0;i+width<=signal.length;i+=hop){
  const frame=signal.subarray(i,i+width)
  let power=0
  for(let j=0;j<width;j++)power+=frame[j]*frame[j]
  windows.push({frame,rms:Math.sqrt(power/width)})
 }
 const levels=windows.map(w=>w.rms).sort((a,b)=>a-b)
 const ref=levels[Math.floor(.85*levels.length)]||0
 const gate=Math.max(.000001,ref*.04)
 const series=windows.map(w=>w.rms>=gate?pitch(w.frame,hz):undefined)
 // Keep sustained pitches and ignore slides and short noisy attacks.
 const stable=series.map((p,i)=>{
  if(!p)return
  const near=series.slice(Math.max(0,i-2),i+3).flatMap(q=>q&&Math.abs(q.midi-p.midi)<.75?[q.midi]:[])
  if(near.length>=4)return near.sort((a,b)=>a-b)[Math.floor(near.length/2)]
 })
 // Cap the contribution of any single sustained pitch to the tuning
 // estimate. Keep the original durations for key ranking below.
 let x=0,y=0,n=0,weightSum=0
 let group:number[]=[]
 function flush(){
  if(group.length>=4){
   const w=Math.min(1,16/group.length)
   for(const m of group){
    x+=w*Math.cos(2*Math.PI*m);y+=w*Math.sin(2*Math.PI*m)
    weightSum+=w
   }
  }
  group=[]
 }
 for(const m of stable){
  if(m===undefined){flush();continue}
  if(group.length&&Math.abs(m-group[0])>.62)flush()
  group.push(m);n++
 }
 flush()
 if(n<15)throw Error('No steady hum detected. Try a quiet spot and hold each pitch a little longer.')
 const consistency=Math.hypot(x,y)/(weightSum||1)
 const offset=consistency>.25?Math.atan2(y,x)/(2*Math.PI):0
 const tuning={cents:Math.round(offset*100),uncertain:consistency<.45||Math.abs(offset)>=.36}
 const runs:{note:number,length:number}[]=[]
 let gap=0
 for(const m of stable){
  if(m===undefined){gap++;continue}
  const note=mod(Math.round(m-offset)),last=runs.at(-1)
  if(last?.note===note&&gap<5)last.length++
  else runs.push({note,length:1})
  gap=0
 }
 const clear=runs.filter(r=>r.length>=4)
 const weight=Array<number>(12).fill(0)
 for(const r of clear)weight[r.note]+=Math.sqrt(Math.min(38,r.length))
 const notes=weight.map((w,i)=>({w,i})).filter(p=>p.w>0).sort((a,b)=>b.w-a.w).map(p=>p.i)
 if(!notes.length)throw Error('Try humming a little more slowly, holding each note steady.')
 if(notes.length<3)return {tuning,notes,ranked:[]}
 // Repeating the dominant is common. Compress repeat counts and
 // reward support for the complete tonic triad, not just its loudest note.
 const evidence=weight.map(w=>Math.sqrt(w))
 const total=evidence.reduce((a,b)=>a+b,0)
 const transitions=clear.filter((r,i)=>i===0||r.note!==clear[i-1].note)
 const ranked=keys.map(k=>{
  const degree=(i:number)=>mod(k.root+i)
  const at=(i:number)=>evidence[degree(i)]/total
  const third=k.min?3:4
  const outside=(k.min?[1,4,6,9,11]:[1,3,6,8,10]).reduce((v,i)=>v+at(i),0)
  const triad=Math.min(1,notes.length*Math.min(at(0),at(third),at(7)))
  // Stepwise resolutions carry more information than a final note alone.
  let resolution=0
  for(let j=1;j<transitions.length;j++){
   if(transitions[j].note!==k.root)continue
   const from=mod(transitions[j-1].note-k.root)
   const strength=from===11?1:from===2 ? .8 : from===7 ? .45 : 0
   resolution+=strength*(j===transitions.length-1?1:.55)
  }
  const ending=transitions.at(-1)?.note===k.root
  const score=1-2.35*outside+.54*at(0)+.32*at(third)+.30*at(7)
    +.29*triad+.13*Math.min(1.5,resolution)
    +(ending ? .09 : 0)+(transitions[0].note===k.root ? .025 : 0)
  return {...k,score}
 }).sort((a,b)=>b.score-a.score)
 return {tuning,notes,ranked:ranked.slice(0,5)}
}
