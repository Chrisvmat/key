import "./humming.test.mjs"
import assert from 'node:assert/strict'
import {scale,keys,transpose,mod} from './theory.ts'
import {analyze} from './analyze.ts'
assert.equal(transpose('G D/F# Em7 Cadd9 | Am/C',3,true),'B♭ F/A Gm7 E♭add9 | Cm/E♭')
assert.equal(transpose('F#m7 B7 Eb/G',-2,false),'Em7 A7 C♯/F')
assert.equal(scale(2,false).map(t=>t.chord).join(' '),'D Em F♯m G A Bm C♯dim')
assert.equal(scale(8,true).map(t=>t.name).join(' '),'G♯ A♯ B C♯ D♯ E F♯')
for(const k of keys){
 const s=scale(k.root,k.min)
 assert.deepEqual(s.map(t=>t.n-k.root),k.min?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11])
 for(const t of s)assert.deepEqual(t.triad.map(n=>n-t.n),t.chord.endsWith('dim')?[0,3,6]:t.chord.endsWith('m')?[0,3,7]:[0,4,7])
}
assert.throws(()=>analyze(new Float32Array(48000),48000,false))
for(const rate of [44100,48000]){
 for(const k of keys){
  const triad=scale(k.root,k.min)[0].triad
  const samples=Float32Array.from({length:rate},(_,i)=>triad.reduce((a,n)=>a+.2*Math.sin(2*Math.PI*440*2**((n-9)/12)*i/rate),0))
  const result=analyze(samples,rate,false)
  assert.equal(result.ranked[0].title,k.title)
 }
}
console.log('24 scales, 168 triads, transposition, silence and 48 synthetic tonic chord checks passed.')
import {exercise} from './challenge.mjs'
assert.deepEqual(exercise(),{hit:48,weak:48,total:48})
console.log('Fourth/fifth stress tests at two levels passed.')

import {padNotes} from './padSound.ts'
for(const [i,key] of keys.entries()){
 const pitches=padNotes(i)
 assert.equal(pitches[0],36+key.root)
 assert.deepEqual(new Set(pitches.map(mod)),new Set(scale(key.root,key.min)[0].triad.map(mod)))
}
console.log('24 pad voicings passed.')
