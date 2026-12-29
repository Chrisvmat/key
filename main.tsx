import {KeySlider} from './KeySlider'
import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Piano,AudioLines,ArrowRightLeft,Wrench,Sun,Moon,SlidersHorizontal,ChevronDown,Play,Square,Volume2,Repeat2,ArrowUp,ArrowDown,Disc3,CloudCheck,Download,X,Music2} from 'lucide-react'
import {roots,minorRoots,mod,keys,scale} from './theory'
import {prefs,play,volume,silence} from './audio'
import Detect from './Detect'
import {Tools,Transpose,Step} from './Extras'
import './style.css'

const tabs=['Play','Detect','Transpose','Tools'],icons=[Piano,AudioLines,ArrowRightLeft,Wrench]
let install:any
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e})
window.addEventListener('appinstalled',()=>install=null)
const wave=<svg className="wave" viewBox="0 0 800 220" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="ink"><stop stopColor="#9461ff" stopOpacity="0"/><stop offset=".33" stopColor="#9674ff"/><stop offset=".68" stopColor="#d6baff"/><stop offset="1" stopColor="#8161ff"/></linearGradient></defs>
 {Array.from({length:55},(_,i)=>{
 const a=i/54
 return <path key={i} d={`M0 125 C160 125 164 ${85+a*155} 310 ${100+a*36} S470 ${-95+a*360} 590 ${106+a*39} S735 ${225-a*290} 840 ${45+a*70}`} stroke="url(#ink)" opacity={.28+.38*Math.pow(Math.cos(a*6),6)} fill="none" strokeWidth=".95"/>
 })}</svg>
const whites=[0,2,4,5,7,9,11,12],blacks=[1,3,6,8,10]
const patterns=[[0,4,5,3],[0,3,4,0],[5,3,0,4],[0,5,3,4]]
function App(){
 const [id,K]=useState(Number(localStorage.keyId)||0),[tab,T]=useState(0),[light,L]=useState(localStorage.theme==='light'),[settings,H]=useState(false)
 const [ready,Q]=useState(false),[update,U]=useState<ServiceWorker>(),[help,J]=useState(false)
 const [oct,O]=useState(4),[voice,V]=useState(localStorage.voice||'Piano'),[sustain,S]=useState(true),[vol,W]=useState(Number(localStorage.kfVolume??.8))
 const [held,A]=useState<number[]>([]),[seq,E]=useState(''),[down,D]=useState(false),[loop,R]=useState(false),[bpm,B]=useState(90),[pat,P]=useState(0)
 const fingers=useRef(new Map<number,{note:number,off:()=>void}>()),timer=useRef(0),repeat=useRef(loop)
 const {root,min}=keys[id],s=scale(root,min),relative=keys[min?mod(root+3):12+mod(root-3)]
 const names=min?minorRoots:roots
 Object.assign(prefs,{oct,voice,sustain,volume:vol});repeat.current=loop
 const [drone,G]=useState(false), droneOff=useRef<null|(()=>void)>(null)
 function stop(keep=false){window.clearTimeout(timer.current);silence();fingers.current.clear();A([]);E('')
 if(keep&&drone)droneOff.current=play([root-12],0,true)
 else{G(false);droneOff.current=null}}
 function go(t:number){stop();T(t);window.scrollTo(0,0)}
 function choose(i:number){K(i);localStorage.keyId=i;go(0)}
 useEffect(()=>{
  window.addEventListener('blur',()=>stop())
  if('serviceWorker' in navigator&&import.meta.env.PROD){
   navigator.serviceWorker.register('./sw.js').then(reg=>{
    const offer=()=>{if(reg.waiting&&navigator.serviceWorker.controller)U(reg.waiting)}
    offer();reg.onupdatefound=()=>reg.installing?.addEventListener('statechange',offer)
    navigator.serviceWorker.ready.then(r=>{
     const channel=new MessageChannel()
     channel.port1.onmessage=e=>Q(e.data)
     r.active?.postMessage('check',[channel.port2])
     if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{})
    })
   }).catch(()=>Q(false))
  }
 },[])
 useEffect(()=>{document.documentElement.className=light?'light':'';localStorage.theme=light?'light':'dark';document.querySelector('meta[name=theme-color]')?.setAttribute('content',light?'#f6f5fa':'#0e0e12')},[light])
 function run(label:string,parts:number[][],ms:number){
  stop(true);if(seq===label)return
  E(label);let i=0
  function tick(){
   if(i===parts.length){if(repeat.current)i=0;else{E('');A([]);return}}
   const part=parts[i++];A(part);play(part,ms*.88)
   timer.current=window.setTimeout(tick,ms)
  }
  tick()
 }
 function strike(notes:number[]){
  stop(true);A(notes);play(notes,750);timer.current=window.setTimeout(()=>A([]),750)
 }
 function key(n:number,black:boolean){
  const degree=s.find(t=>mod(t.n)===mod(n))
  const active=held.some(v=>v===n||(seq!==''||!fingers.current.size)&&mod(v)===mod(n))
  const name=degree?.name||names[mod(n)]
  function release(e:React.PointerEvent){
   const f=fingers.current;f.get(e.pointerId)?.off();f.delete(e.pointerId);A([...f.values()].map(x=>x.note))
  }
  return <button key={n} className={'key '+(black?'black ':'')+(degree===s[0]?'tonic ':'')+(active?'on':'')}
   style={black?{left:(whites.indexOf(n-1)+1)*12.5+'%'}:undefined} aria-label={name+(oct+Math.floor(n/12))}
   onPointerDown={e=>{
    if(seq||!fingers.current.size)stop(true)
    e.currentTarget.setPointerCapture(e.pointerId)
    fingers.current.set(e.pointerId,{note:n,off:play([n])});A([...fingers.current.values()].map(x=>x.note))
   }} onContextMenu={e=>e.preventDefault()} onLostPointerCapture={release} onClick={e=>{if(!e.detail)strike([n])}}>
   {degree&&<i/>}{name}</button>
 }
 const scaleSteps=[...s.map(t=>[t.n]),[root+12]]
 return <><header><div className="wrap">
 <div className="brand"><AudioLines/>KeyFinder</div>
 <nav>{tabs.map((t,i)=>{const Icon=icons[i];return <button key={t} aria-current={i===tab?'page':undefined} onClick={()=>go(i)}><Icon/>{t}</button>})}</nav>
 <div className="actions"><button aria-label="Switch theme" onClick={()=>L(!light)}>{light?<Moon/>:<Sun/>}</button><button aria-label="Settings" onClick={()=>H(true)}><SlidersHorizontal/></button></div>
 </div></header>
 <main className="wrap">
 <div className={"hero "+(held.length?"playing":"")}>{wave}<div className="heroText">
 <div className="label">Current key</div><div className="now" aria-live="polite" key={id}>{names[root]} <strong>{min?"Minor":"Major"}</strong></div>
 <KeySlider root={root} min={min} change={i=>{stop();K(i);localStorage.keyId=i}}/>
 <button className="relative" onClick={()=>choose(keys.indexOf(relative))}>Relative {min?'major':'minor'} <b>{relative.title}</b><ArrowRightLeft/></button></div>
 </div>
 {tab===0?<><section className="instrument">
 <div className="row"><h2><Piano/>Keyboard</h2><div className="line">
 <select aria-label="Instrument" value={voice} onChange={e=>{stop();V(e.target.value);localStorage.voice=e.target.value}}>{['Piano','Electric','Organ','Bass'].map(v=><option key={v}>{v}</option>)}</select>
 <div className="line vol"><Volume2/><input aria-label="Volume" type="range" min="0" max="1" step=".01" value={vol} onChange={e=>{volume(+e.target.value);W(+e.target.value)}}/></div></div></div>
 <div className="keyboard">{whites.map(n=>key(n,false))}{blacks.map(n=>key(n,true))}</div>
 <div className="row controls"><div className="line"><small>Octave</small><Step label="octave" value={oct} change={d=>{stop();O(Math.min(6,Math.max(2,oct+d)))}}/>
 <button className="toggle" aria-pressed={sustain} onClick={()=>S(!sustain)}><span/>Sustain</button></div>
 <div className="line"><button aria-label="Reverse scale" onClick={()=>{stop();D(!down)}}>{down?<ArrowDown/>:<ArrowUp/>}</button><button className="accent" onClick={()=>run('scale',down?scaleSteps.reverse():scaleSteps,30000/bpm)}>{seq==='scale'?<><Square/>Stop</>:<><Play fill="currentColor"/>Play scale</>}</button></div></div>
 </section>
 <section><div className="row"><h2><Music2/>Chords</h2><button aria-pressed={drone} onClick={()=>{if(drone)droneOff.current?.();else droneOff.current=play([root-12],0,true);G(!drone)}}><Disc3/>{drone?'Stop drone':'Drone'}</button></div>
 <div className="chords">{s.map(t=><button key={t.n} className={held[0]===t.n?'hit':''} onClick={()=>strike(t.triad)}><small>{t.roman}</small>{t.chord}</button>)}</div>
 <div className="row progression"><div className="line"><select aria-label="Progression" value={pat} onChange={e=>{stop();P(+e.target.value)}}>{[...patterns,[0,1,2,3,4,5,6]].map((a,i)=><option key={i} value={i}>{i===4?'All chords':a.map(n=>s[n].roman).join(' – ')}</option>)}</select><Step label="tempo" value={bpm+' BPM'} change={n=>{stop();B(Math.max(40,Math.min(220,bpm+n*5)))}}/></div>
 <div className="line"><button aria-label="Loop playback" aria-pressed={loop} onClick={()=>R(!loop)}><Repeat2/></button><button onClick={()=>run('chords',(patterns[pat]||[0,1,2,3,4,5,6]).map(i=>s[i].triad),120000/bpm)}>{seq==='chords'?<><Square/>Stop</>:<><Play/>Play chords</>}</button></div></div>
 </section></>:tab===1?<Detect choose={choose}/>:tab===2?<Transpose id={id} choose={choose}/>:<Tools id={id} choose={choose}/>}
 <footer>{ready?<><CloudCheck/> Offline ready</>:'Offline storage unverified'}{update&&<button onClick={()=>{navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});update.postMessage('upgrade')}}>Restart to update</button>}</footer>
 </main>
 {settings&&<div className="overlay" onClick={()=>H(false)}><section role="dialog" aria-label="Settings" aria-modal="true" onKeyDown={e=>{if(e.key==="Escape")H(false)}} onClick={e=>e.stopPropagation()}><div className="row"><h2>Settings</h2><button autoFocus aria-label="Close" onClick={()=>H(false)}><X/></button></div>
 <p>{ready?'Offline ready · All app files are saved on this device.':'Offline files not verified. Connect and reopen to check.'}</p>
 <div className="line"><button onClick={()=>L(!light)}>{light?'Dark':'Light'} mode</button><button onClick={()=>install?install.prompt():J(true)}><Download/>Install app</button></div>
 {help&&<p>In Android Chrome, open ⋮ and choose Install or Add to Home screen. If already installed, launch KeyFinder from your apps.</p>}
 <div className="line"><Volume2/>Volume<input aria-label="Master volume" type="range" min="0" max="1" step=".01" value={vol} onChange={e=>{volume(+e.target.value);W(+e.target.value)}}/><output>{Math.round(vol*100)}%</output></div><p>Swipe the notes or tap an arrow to move one semitone. Violet dots mark scale notes. The highlighted key is the tonic. Minor uses the natural minor scale.</p></section></div>}
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)
