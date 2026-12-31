import {useEffect,useRef,useState} from 'react'
import {SwapIcon} from './Motion'
import {Timer} from 'lucide-react'
import {audio,startBar} from './audio'
import {Menu,Tempo} from './Controls'

export function Metronome({bpm,change,sync,running,start,onPlay}:{
 bpm:number,change:(b:number)=>void,sync:number,running:boolean,start:(v:boolean)=>void,onPlay:boolean
}){
 const [beats,meter]=useState(4),[pulse,flash]=useState(-1)
 const saved=useRef({phase:0,beats,sync})
 useEffect(()=>{
  if(!running){saved.current={phase:0,beats,sync};flash(-1);return}
  const prev=saved.current
  const bar=startBar(bpm,beats,prev.beats===beats&&prev.sync===sync?prev.phase:0)
  let last=-1,frame=0
  function draw(){
   const beat=Math.floor(bar.position())
   if(beat!==last){last=beat;flash(beat)}
   frame=requestAnimationFrame(draw)
  }
  draw()
  return ()=>{
   saved.current={phase:bar.position()%beats,beats,sync}
   bar.stop()
   cancelAnimationFrame(frame)
  }
 },[running,beats,sync,bpm])
 if(!onPlay&&!running)return null
 return <section className="metro">
 <div className="row"><h2><Timer/>Metronome</h2>
 <div className="beats" aria-hidden="true">{Array.from({length:beats},(_,i)=>
 <i key={i===pulse%beats?'pulse'+pulse:i} className={i===pulse%beats?'pulse':''}/>)}</div></div>
 <div className="row metroRow"><Tempo label="Metronome tempo" value={bpm} change={change}/>
 <input aria-label="Tempo slider" type="range" min="30" max="300" value={bpm} onChange={e=>change(+e.target.value)}/>
 <Menu label="Beats per bar" options={['No accent','2 beats','3 beats','4 beats','5 beats','6 beats','7 beats','8 beats']} value={beats-1} change={i=>meter(i+1)}/>
 <button className="accent" aria-label={running?'Stop metronome':'Start metronome'} onClick={()=>{audio();start(!running)}}>
 <SwapIcon active={running}/>{running?'Stop':'Start'}</button></div>
 </section>
}
