import React,{useState,useRef} from 'react'
import {keys,roots,scale,transpose,mod} from './theory'
import {play} from './audio'
import {Copy,Minus,Plus} from 'lucide-react'
export function Step({value,change,label}:{value:string|number,change:(d:number)=>void,label:string}){
 return <div className="step"><button aria-label={'Decrease '+label} onClick={()=>change(-1)}><Minus/></button><strong>{value}</strong><button aria-label={'Increase '+label} onClick={()=>change(1)}><Plus/></button></div>
}
export function Transpose({id,choose}:{id:number,choose:(i:number)=>void}){
 const [input,I]=useState(localStorage.sheet||''),[shift,A]=useState(0),[flat,F]=useState(true),[msg,M]=useState('Copy')
 const target=mod(id+shift)+(id>=12?12:0),out=transpose(input,shift,flat)
 return <section><h2>Transpose chords</h2><p>Enter chords separated by spaces. Slash chords and common extensions are supported.</p>
 <textarea aria-label="Original chords" placeholder="G  D/F#  Em7  Cadd9" value={input} onChange={e=>{I(e.target.value);localStorage.sheet=e.target.value}}/>
 <div className="line"><Step label="semitones" value={(shift>0?'+':'')+shift} change={n=>A(Math.max(-12,Math.min(12,shift+n)))}/> semitones
 <button onClick={()=>F(!flat)}>{flat?'♭ Flats':'♯ Sharps'}</button><button onClick={()=>A(0)}>Reset</button></div>
 <textarea aria-label="Transposed chords" placeholder="Transposed chords" readOnly value={out}/>
 <div className="line"><button disabled={!out} onClick={async()=>{try{await navigator.clipboard.writeText(out);M('Copied')}catch{M('Select text to copy')}setTimeout(()=>M('Copy'),1800)}}><Copy/>{msg}</button>
 <button className="accent" onClick={()=>choose(target)}>Play in {keys[target].title}</button></div></section>
}
export function Tools({id,choose}:{id:number,choose:(i:number)=>void}){
 const [picked,P]=useState<number[]>([]),[bpm,B]=useState(0),taps=useRef<number[]>([])
 const {root,min}=keys[id],degrees=scale(root,min)
 const matches=keys.filter(k=>picked.every(n=>scale(k.root,k.min).some(t=>mod(t.n)===n)))
 return <><section><h2>Find by notes</h2><p>Tap the notes you hear to narrow down major and natural minor keys.</p><div className="line">{roots.map((v,n)=><button key={n} aria-pressed={picked.includes(n)} onClick={()=>{play([n],400);P(picked.includes(n)?picked.filter(x=>x!==n):[...picked,n])}}>{v}</button>)}<button onClick={()=>P([])}>Clear</button></div>
 {!!picked.length&&<><p>{matches.length} matching keys</p><div className="line">{matches.map(k=><button key={k.title} onClick={()=>choose(keys.indexOf(k))}>{k.title}</button>)}</div></>}</section>
 <section><h2>Bass fretboard</h2><p>{keys[id].title} · Standard E A D G tuning · Open to fret 12</p>
 <div className="scroll"><div className="frets">{Array.from({length:13},(_,i)=><small key={i}>{i||'Open'}</small>)}{[7,2,-3,-8].flatMap(a=>Array.from({length:13},(_,i)=>{
 const n=a+i,t=degrees.find(d=>mod(d.n)===mod(n))
 return <button key={a+'-'+i} aria-label={roots[mod(n)]+' fret '+i} className={t===degrees[0]?'accent':t?'hit':''} onClick={()=>play([n-24],800,false,true)}>{t?.name||(i?'·':roots[mod(n)])}</button>
 }))}</div></div></section>
 <section className="line"><h2>Tap tempo</h2><button className="accent" onClick={()=>{
 const now=performance.now();let t=taps.current;if(now-t[t.length-1]>2500)t=[]
 taps.current=t=[...t.slice(-7),now];B(t.length<2?0:Math.round(60000*(t.length-1)/(now-t[0])))
 }}>Tap beat</button><strong>{bpm||'—'} BPM</strong><button onClick={()=>{taps.current=[];B(0)}}>Reset</button></section></>
}
