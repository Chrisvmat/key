import {scale,keys,mod} from './theory.ts'
import {analyze} from './analyze.ts'
import assert from 'node:assert/strict'
const rate=22050
export function exercise(detector=analyze){
 let hit=0,total=0,weak=0
 for(const k of keys) for(const other of [3,4]){
 const s=scale(k.root,k.min)
 const clip=new Float32Array(rate*5)
 let seed=27
 for(let i=0;i<clip.length;i++)clip[i]=.008*((seed=seed*16807%2147483647)/2147483647-.5)
 let offset=0
 for(const [degree,time] of [[other,1.9],[other===3?4:3,.6],[4,.55],[0,1.05]]){
 const t=s[degree]
 for(const n of [t.n-12,...t.triad]){
 const w=2*Math.PI*440*2**((n-9+.14)/12)/rate
 for(let i=0;i<time*rate;i++)clip[offset+i]+=.085*(Math.sin(w*i)+.4*Math.sin(2*w*i)+.25*Math.sin(3*w*i))
 }
 offset+=Math.ceil(time*rate)
 }
 total++
 if(detector(clip,rate,false).ranked[0].title===k.title)hit++
 try{if(detector(clip.map(v=>v*.001),rate,false).ranked[0].title===k.title)weak++}catch{}
 }
 return {hit,weak,total}
}
