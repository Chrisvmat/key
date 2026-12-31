import {useState,useRef,useEffect} from 'react'
import {Waves,Volume2,ArrowUpRight,Square,Wind,Sunset} from 'lucide-react'
import {Step} from './Controls'
import {createPads} from './padSound'
import {audio} from './audio'
import './pads.css'
import {magnetic} from './Motion'

const notes='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
const title=(n:number)=>notes[n%12]+(n<12?' Major':' Minor')
const album='https://open.spotify.com/album/6lP5Jxsv9WuUouTCbHHCys?si=a6JwTc9XSwq5TbOnWnX_Bg'

export function usePads(sync:(i:number)=>void){
 const engine=useRef<ReturnType<typeof createPads>|null>(null)
 const [key,setKey]=useState<number|null>(null)
 const [airy,setAiry]=useState(localStorage.padTone==='Airy')
 const [level,setLevel]=useState(Number(localStorage.padLevel??65))
 const [fade,setFade]=useState(Number(localStorage.padFade??3))
 useEffect(()=>()=>engine.current?.dispose(),[])
 function stop(seconds=fade){engine.current?.stop(seconds);setKey(null)}
 function play(i:number,tone=airy){
  audio()
  engine.current??=createPads(level/100)
  engine.current.play(i,tone,fade)
  setKey(i)
 }
 function select(i:number){
  if(i===key){stop();return}
  sync(i);play(i)
 }
 function sound(value:boolean){
  if(airy===value)return
  setAiry(value);localStorage.padTone=value?'Airy':'Warm'
  if(key!==null)play(key,value)
 }
 function volume(v:number){setLevel(v);localStorage.padLevel=v;engine.current?.volume(v/100)}
 function duration(v:number){setFade(v);localStorage.padFade=v}
 return {key,airy,level,fade,stop,select,sound,volume,duration}
}

type Player=ReturnType<typeof usePads>
export function PadStatus({p}:{p:Player}){
 if(p.key===null)return null
 return <section className="row nowPlaying"><div className="line"><Waves/>{title(p.key)} · {p.airy?'Airy':'Warm'}</div>
 <button onClick={()=>p.stop()}><Square/>Stop pad</button></section>
}

const ribbons=<svg className="ribbons" viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">
 {Array.from({length:30},(_,i)=><path key={i} d={`M-10 110 C145 ${180-i*5} 178 ${-30+i*6} 310 ${78+i*2} S480 ${164-i*7} 615 ${66+i*3}`} fill="none" stroke="currentColor" opacity={.15+i*.012}/>)}
</svg>

export function Pads({p}:{p:Player}){
 const playing=p.key!==null
 return <>
 <section className={'padStage'+(playing?' flowing':'')+(p.airy?' airy':'')}>
 {ribbons}
 <div className="label">{playing?'Now playing':'Worship pads'}</div>
 <h2 aria-live="polite"><span key={p.key??-1} className="softChange">{p.key===null?'Choose a key':title(p.key)}</span></h2>
 <div className="line"><div className="tones">
 <button aria-pressed={!p.airy} onClick={()=>p.sound(false)}><Sunset/>Warm</button>
 <button aria-pressed={p.airy} onClick={()=>p.sound(true)}><Wind/>Airy</button></div>
 {playing&&<button className="padStop" onClick={()=>p.stop()}><Square/>Stop pad</button>}</div>
 </section>
 <section className="padPanel">
 <div className="row padMix">
 <label className="line"><Volume2/>Volume<input type="range" aria-label="Pad volume" value={p.level} onChange={e=>p.volume(+e.target.value)}/><output>{p.level}%</output></label>
 <div className="line">Fade<Step min={0} max={15} value={p.fade} label="Pad fade seconds" unit="s" change={p.duration}/></div>
 </div>
 {['Major','Minor'].map((mode,m)=><div className="padBank" key={mode}>
 <h2>{mode}</h2>
 <div className="padKeys">{notes.map((name,i)=>{
  const n=i+m*12
  return <button key={n} aria-label={title(n)} aria-pressed={p.key===n} onClick={()=>p.select(n)}>{name}{m?'m':''}</button>
 })}</div></div>)}
 </section>
 <div className="row padEnd"><small>Tap a key to play and sync the piano. Tap again to stop.</small>
 <a className="magnet" {...magnetic} href={album} target="_blank" rel="noopener noreferrer">Listen on Spotify <ArrowUpRight/></a></div>
 </>
}
