import {KeySlider} from './KeySlider'
import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Keyboard,Piano,AudioLines,ArrowRightLeft,Waves,Sun,Moon,SlidersHorizontal,Square,Volume2,Repeat2,ArrowUp,ArrowDown,Disc3,CloudCheck,Download,X,Music2} from 'lucide-react'
import {roots,minorRoots,mod,keys,scale} from './theory'
import {prefs,play,volume,silence,sequence} from './audio'
import Detect from './Detect'
import {Tools,Transpose} from './Extras'
import {Menu,Step,Tempo} from './Controls'
import {Metronome} from './Metronome'
import './style.css'
import {Pads,PadStatus,usePads} from './Pads'
import {SwapIcon,magnetic} from './Motion'
import './glass.css'

const tabs=['Play','Detect','Transpose','Pads'],icons=[Piano,AudioLines,ArrowRightLeft,Waves]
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
const letters='AWSEDFTGYHUJK'
const voices=['Piano','Electric','Organ','Bass']
const patterns=[[0,4,5,3],[0,3,4,0],[5,3,0,4],[0,5,3,4]]
function App(){
 const [id,K]=useState(Number(localStorage.keyId)||0),[tab,T]=useState(0),[light,L]=useState(localStorage.theme==='light'),[settings,H]=useState(false)
 const [ready,Q]=useState(false),[update,U]=useState<ServiceWorker>(),[help,J]=useState(false)
 const [oct,O]=useState(4),[voice,V]=useState(localStorage.voice||'Piano'),[sustain,S]=useState(true),[vol,W]=useState(Number(localStorage.kfVolume??.8))
 const [held,A]=useState<number[]>([]),[seq,E]=useState(''),[down,D]=useState(false),[loop,R]=useState(false),[bpm,B]=useState(90),[pat,P]=useState(0)
 const [vivid,setVivid]=useState(localStorage.ambient==='vivid')
 useEffect(()=>{
  document.documentElement.dataset.ambient=vivid?'vivid':'subtle'
  localStorage.ambient=vivid?'vivid':'subtle'
 },[vivid])
 const [hints,setHints]=useState(false)
 const [running,start]=useState(false)
 const [sync,align]=useState(0)
 const transport=useRef<ReturnType<typeof sequence>|null>(null)
 useEffect(()=>transport.current?.tempo(bpm),[bpm])
 useEffect(()=>transport.current?.repeat(loop),[loop])
 useEffect(()=>transport.current?.pedal(sustain),[sustain])
 const strikeOff=useRef<null|(()=>void)>(null)
 const fingers=useRef(new Map<string,{notes:number[],off:()=>void}>()),timer=useRef(0)
 const {root,min}=keys[id],s=scale(root,min),relative=keys[min?mod(root+3):12+mod(root-3)]
 const pads=[...s,{...s[0],n:root+12,triad:s[0].triad.map(n=>n+12),roman:min?'i ↑':'I ↑'}]
 const names=min?minorRoots:roots
 Object.assign(prefs,{oct,voice,sustain,volume:vol})
 const [drone,G]=useState(false), droneOff=useRef<null|(()=>void)>(null)
 function releaseKeys(){
  if(!fingers.current.size)return
  fingers.current.forEach(f=>f.off());fingers.current.clear();A([])
 }
 function stopSequence(){
  transport.current?.stop();transport.current=null
  E('');A([])
 }
 function stopDrone(){droneOff.current?.();droneOff.current=null;G(false)}
 function stop(keep=false){
  window.clearTimeout(timer.current);strikeOff.current?.();strikeOff.current=null
  releaseKeys();stopSequence()
  if(!keep){stopDrone();silence()}
 }
 const worship=usePads(i=>{stop();K(i);localStorage.keyId=i})
 function go(t:number){releaseKeys();T(t);window.scrollTo(0,0)}
 function choose(i:number){stop();K(i);localStorage.keyId=i;go(0)}
 useEffect(()=>{
  const reset=()=>releaseKeys()
  const visibility=()=>{if(document.hidden)reset()}
  window.addEventListener('blur',reset)
  document.addEventListener('visibilitychange',visibility)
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
  return ()=>{
   window.removeEventListener('blur',reset)
   document.removeEventListener('visibilitychange',visibility)
   transport.current?.stop();silence()
  }
 },[])
 useEffect(()=>{document.documentElement.className=light?'light':'';localStorage.theme=light?'light':'dark';document.querySelector('meta[name=theme-color]')?.setAttribute('content',light?'#f6f5fa':'#0e0e12')},[light])
 function press(token:string,notes:number[]){
  if(fingers.current.has(token))return
  if(!fingers.current.size)stop(true)
  fingers.current.set(token,{notes,off:play(notes)})
  A([...fingers.current.values()].flatMap(v=>v.notes))
 }
 function release(token:string){
  const f=fingers.current
  if(!f.has(token))return
  f.get(token)?.off();f.delete(token)
  A([...f.values()].flatMap(v=>v.notes))
 }
 useEffect(()=>{
  function down(e:KeyboardEvent){
   if(tab!==0||settings||e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
   if(document.querySelector('[aria-expanded="true"]')||
     (e.target instanceof HTMLElement&&(e.target.isContentEditable||e.target.closest('input,textarea,select,[role="dialog"]'))))return
   const note=/^Key[A-Z]$/.test(e.code)?letters.indexOf(e.code.slice(3)):-1
   const chord=/^(Digit|Numpad)[1-8]$/.test(e.code)?Number(e.code.slice(-1))-1:-1
   if(note<0&&chord<0)return
   e.preventDefault()
   press(e.code,chord>=0?pads[chord].triad:[note])
  }
  function up(e:KeyboardEvent){release(e.code)}
  window.addEventListener('keydown',down);window.addEventListener('keyup',up)
  return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)}
 })
 function run(label:string,parts:number[][],beats:number){
  stop(true);if(seq===label)return
  E(label)
  transport.current=sequence(parts,beats,bpm,loop,label==='scale',A,()=>{
   transport.current=null;E('');A([])
  },()=>align(x=>x+1))
 }
 function strike(notes:number[]){
  stop(true);A(notes);strikeOff.current=play(notes,750);timer.current=window.setTimeout(()=>A([]),750)
 }
 function key(n:number,black:boolean){
  const degree=s.find(t=>mod(t.n)===mod(n))
  const active=fingers.current.size?[...fingers.current.values()].some(f=>f.notes.some(v=>f.notes.length===1?v===n:mod(v)===mod(n))):held.some(v=>v===n||mod(v)===mod(n))
  const name=degree?.name||names[mod(n)]
  return <button key={n} className={'key '+(black?'black ':'')+(degree===s[0]?'tonic ':'')+(active?'on':'')}
   style={black?{left:(whites.indexOf(n-1)+1)*12.5+'%'}:undefined} aria-keyshortcuts={letters[n]} aria-label={name+(oct+Math.floor(n/12))}
   onPointerDown={e=>{
    e.currentTarget.setPointerCapture(e.pointerId)
    press('touch'+e.pointerId,[n])
   }} onContextMenu={e=>e.preventDefault()} onLostPointerCapture={e=>release('touch'+e.pointerId)} onClick={e=>{if(!e.detail)strike([n])}}>
   <kbd aria-hidden="true">{letters[n]}</kbd>{degree&&<i/>}{name}</button>
 }
 const scaleSteps=[...s.map(t=>[t.n]),[root+12]]
 return <><header><div className="wrap">
 <a className="brand magnet" {...magnetic} href="https://chrisvmat.github.io/" aria-label="KeyFinder · Open Chris’s portfolio"><AudioLines/>KeyFinder</a>
 <nav>{tabs.map((t,i)=>{const Icon=icons[i];return <button key={t} aria-current={i===tab?'page':undefined} onClick={()=>go(i)}><Icon/>{t}</button>})}</nav>
 <div className="actions"><button className="magnet" {...magnetic} aria-label="Switch theme" onClick={()=>L(!light)}><SwapIcon active={light} off={Sun} on={Moon}/></button><button className="magnet" {...magnetic} aria-label="Settings" onClick={()=>H(true)}><SlidersHorizontal/></button></div>
 </div></header>
 <main className={hints?"wrap hints":"wrap"}>
 {tab!==3&&<><div className={"hero "+(held.length?"playing":"")}>{wave}<div className="heroText">
 <div className="label">Current key</div><div className="now" aria-live="polite" key={id}>{names[root]} <strong>{min?"Minor":"Major"}</strong></div>
 <KeySlider root={root} min={min} change={i=>{stop();K(i);localStorage.keyId=i}}/>
 <button className="relative" onClick={()=>choose(keys.indexOf(relative))}>Relative {min?'major':'minor'} <b>{relative.title}</b><ArrowRightLeft/></button></div>
 </div><PadStatus p={worship}/></>}
 {tab!==0&&(seq||drone)&&<section className="line nowPlaying">
 <Music2/> Playing in {keys[id].title}
 {drone&&<button onClick={stopDrone}><Square/>Stop drone</button>}
 {seq&&<button onClick={stopSequence}><Square/>Stop {seq}</button>}
 </section>}
 {tab===0?<><section className="instrument">
 <div className="row"><h2><Piano/>Keyboard</h2><div className="line">
 <button className="hintSwitch" aria-label="Keyboard shortcuts" aria-pressed={hints}
  title={hints?'Hide keyboard shortcuts':'Show keyboard shortcuts'} onClick={()=>setHints(!hints)}><Keyboard/></button>
 <Menu label="Instrument" options={voices} value={voices.indexOf(voice)} change={i=>{stop();V(voices[i]);localStorage.voice=voices[i]}}/>
 <div className="line vol"><Volume2/><input aria-label="Volume" type="range" min="0" max="1" step=".01" value={vol} onChange={e=>{volume(+e.target.value);W(+e.target.value)}}/></div></div></div>
 <div className="keyboard">{whites.map(n=>key(n,false))}{blacks.map(n=>key(n,true))}</div>
 <div className="row controls"><div className="line"><small>Octave</small><Step label="octave" value={oct} min={2} max={6} change={n=>{stop();O(n)}}/>
 <button className="toggle" aria-pressed={sustain} onClick={()=>S(!sustain)}><span/>Sustain</button></div>
 <div className="line"><button aria-label="Reverse scale" onClick={()=>{stop();D(!down)}}><SwapIcon active={down} off={ArrowUp} on={ArrowDown}/></button><button className="accent" onClick={()=>run('scale',down?scaleSteps.reverse():scaleSteps,.5)}><SwapIcon active={seq==='scale'}/><span className="softChange" key={seq==='scale'?1:0}>{seq==='scale'?'Stop':'Play scale'}</span></button></div></div>
 </section>
 <section><div className="row"><h2><Music2/>Chords</h2><button aria-pressed={drone} onClick={()=>{if(drone)droneOff.current?.();else droneOff.current=play([root-12],0,true);G(!drone)}}><Disc3/>{drone?'Stop drone':'Drone'}</button></div>
 <div className="chords">{pads.map((t,i)=><button key={t.n} aria-keyshortcuts={String(i+1)} className={(fingers.current.size?[...fingers.current.values()].some(v=>v.notes.length===3&&v.notes[0]===t.n):held.length===3&&held[0]===t.n)?'hit':''} onClick={()=>strike(t.triad)}><kbd aria-hidden="true">{i+1}</kbd><small>{t.roman}</small>{t.chord}{i===7?' ↑':''}</button>)}</div>
 <div className="row progression"><div className="line"><Menu label="Progression" value={pat} change={i=>{stop();P(i)}} options={[...patterns,[0,1,2,3,4,5,6]].map((a,i)=>i===4?'All chords':a.map(n=>s[n].roman).join(' – '))}/><Tempo label="Progression tempo" value={bpm} change={B}/></div>
 <div className="line"><button aria-label="Loop playback" aria-pressed={loop} onClick={()=>R(!loop)}><Repeat2/></button><button onClick={()=>run('chords',(patterns[pat]||[0,1,2,3,4,5,6]).map(i=>s[i].triad),2)}><SwapIcon active={seq==='chords'}/><span className="softChange" key={seq==='chords'?1:0}>{seq==='chords'?'Stop':'Play chords'}</span></button></div></div>
 </section>
 </>:tab===1?<Detect choose={choose} beforeCapture={()=>{worship.stop(0);stop();start(false)}}/>:tab===2?<><Transpose id={id} choose={choose}/><Tools bpm={bpm} B={B} id={id} choose={choose}/></>:<Pads p={worship}/>}
 <Metronome bpm={bpm} change={B} sync={sync} running={running} start={start} onPlay={tab===0}/>
 <footer>{ready?<><CloudCheck/> Offline ready</>:'Offline storage unverified'}{update&&<button onClick={()=>{navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});update.postMessage('upgrade')}}>Restart to update</button>}</footer>
 </main>
 {settings&&<div className="overlay" onClick={()=>H(false)}><section role="dialog" aria-label="Settings" aria-modal="true" onKeyDown={e=>{if(e.key==="Escape")H(false)}} onClick={e=>e.stopPropagation()}><div className="row"><h2>Settings</h2><button autoFocus aria-label="Close" onClick={()=>H(false)}><X/></button></div>
 <p>{ready?'Offline ready · All app files are saved on this device.':'Offline files not verified. Connect and reopen to check.'}</p>
 <div className="line"><button onClick={()=>L(!light)}>{light?'Dark':'Light'} mode</button><button onClick={()=>install?install.prompt():J(true)}><Download/>Install app</button></div>
 <div className="row"><b>Ambient light</b><button className="toggle" aria-label="Vivid lighting" aria-pressed={vivid} onClick={()=>setVivid(!vivid)}><span/>Vivid</button></div>
 {help&&<p>In Android Chrome, open ⋮ and choose Install or Add to Home screen. If already installed, launch KeyFinder from your apps.</p>}
 <div className="line"><Volume2/>Volume<input aria-label="Master volume" type="range" min="0" max="1" step=".01" value={vol} onChange={e=>{volume(+e.target.value);W(+e.target.value)}}/><output>{Math.round(vol*100)}%</output></div><p>Swipe the notes or tap an arrow to move one semitone. Violet dots mark scale notes. The highlighted key is the tonic. Minor uses the natural minor scale.</p></section></div>}
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)
