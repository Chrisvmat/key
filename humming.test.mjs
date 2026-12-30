import assert from 'node:assert/strict'
import {analyze} from './analyze.ts'
import {keys,scale,mod} from './theory.ts'

// Separate sustained test tones with pitch wobble, upper harmonics and hiss.
export function fixture(notes,rate,level,fade=false){
 let seed=182
 const data=new Float32Array(Math.round(rate*(notes.length*.6+.7)))
 for(let i=0;i<data.length;i++){
  const t=i/rate-.35,n=notes[Math.floor(t/.6)]
  seed=(seed*16807)%2147483647
  data[i]=level*.2*(seed/2147483647-.5)
  if(n===undefined||t%.6>.53)continue
  const phase=2*Math.PI*(440*2**((n-21+.22)/12)*t)+.28*Math.sin(2*Math.PI*5*t)
  data[i]+=level*(fade && t > .6 ? .12 : 1)*(.7*Math.sin(phase)+Math.sin(2*phase)+.31*Math.sin(3*phase))
 }
 return data
}
export function benchmark(detect,level=.00012,fade=false){
 let hit=0,rejected=0
 for(const k of keys){
  const notes=scale(k.root,k.min)[0].triad.concat(k.root)
  for(const rate of [44100,48000]){
   try{
    const r=detect(fixture(notes,rate,level,fade),rate,true)
    if(r.ranked[0]?.title===k.title)hit++
   }catch{rejected++}
  }
 }
 return {hit,rejected}
}
assert.throws(()=>analyze(new Float32Array(48000),48000,true))
assert.throws(()=>analyze(fixture([],44100,.1),44100,true))
for(const ns of [[0],[2,6]]){
 const r=analyze(fixture(ns,48000,.0002),48000,true)
 assert.deepEqual(r.notes.sort(),ns.map(mod).sort())
 assert.equal(r.ranked.length,0)
}
const result=benchmark(analyze)
console.log('Quiet humming trials (48):',result)
assert.equal(result.hit,48)
assert.equal(benchmark(analyze,.00012,true).hit,48)
console.log('Variable volume checks passed.')
for(const sign of [-1,1])for(const rate of [44100,48000]){
 const data=Float32Array.from({length:rate*4},(_,i)=>{
 const t=i/rate,n=[0,4,7,0][Math.min(3,Math.floor(t/.5))]
 return .01*Math.sin(2*Math.PI*220*2**((n+3+sign*(t>=1.5?.59:.32))/12)*t)
 })
 const r=analyze(data,rate,true)
 assert.equal(r.ranked[0].title,"C Major");assert.equal(r.tuning.uncertain,true)
}

// Zero-based scale degrees. Test a prominent fifth, a return to the
// tonic, and controls where the first and last pitch really is the tonic.
const patterns=[[4,0,2,4,4],[4,0,2,3,1,4,4],[4,2,1,0,4,4,4],
                [4,4,2,3,1,0],[0,2,4,6,0],[0,1,2,4,0]]
for(const k of keys){
 const degrees=scale(k.root,k.min)
 for(const pattern of patterns){
  const sample=fixture(pattern.map(i=>degrees[i].n),16000,.001)
  const best=analyze(sample,16000,true).ranked[0]
  assert.equal(best?.title,k.title, k.title+' degrees '+pattern.join(','))
 }
}
console.log('144 humming key-ranking checks passed.')
