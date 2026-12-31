import {Menu} from './Controls'
import React,{useState,useRef,useEffect} from 'react'
import {Mic,Upload,Square,Monitor} from 'lucide-react'
import {audio,play} from './audio'
import {roots,scale,keys,mod} from './theory'
import type {analyze} from './analyze'

let loaded:Promise<void>|undefined
function prepare(ctx:AudioContext){
 return loaded??=ctx.audioWorklet.addModule(new URL('./pcm-capture.js',document.baseURI).href)
   .catch(e=>{loaded=undefined;throw e})
}

export default function Detect({choose,beforeCapture}:{beforeCapture:()=>void,choose:(i:number)=>void}){
 const [mode,S]=useState('Humming'),[status,T]=useState(''),[rec,R]=useState(false),[busy,B]=useState(false),[result,D]=useState<ReturnType<typeof analyze>>()
 const [shift,setShift]=useState(0)
 const [level,M]=useState(0)
 const modes=['Humming','Instruments','System audio']
 const solo=mode==='Humming',shared=mode==='System audio'
 const supported=typeof navigator.mediaDevices?.getDisplayMedia==='function'
 const preview=useRef<null|(()=>void)>(null)
 const files=useRef<HTMLInputElement>(null),stop=useRef(()=>{}),alive=useRef(true)
 useEffect(()=>{alive.current=true;return ()=>{alive.current=false;stop.current()}},[])
 function fail(message:string){R(false);T(message);B(false)}
 function process(samples:Float32Array,rate:number){
  if(!alive.current)return
  T('Analysing on this device…')
  try{
   const w=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'})
   stop.current=()=>w.terminate()
   w.onerror=()=>{w.terminate();fail('Could not run analysis. Reopen the app and try again.')}
   w.onmessage=({data})=>{
    w.terminate()
    if(data.error)return fail(data.error)
    setShift(0);D(data);T('');B(false)
   }
   w.postMessage({samples,rate,solo},[samples.buffer])
  }catch{fail('Could not start the detector. Reload the app and try again.')}
 }
 async function check(file:Blob){
  D(undefined);B(true);T('Reading audio…')
  try{
   if(file.size>32*1024*1024)return fail('Choose a clip smaller than 32 MB.')
   const decoded=await audio().decodeAudioData(await file.arrayBuffer())
   if(!alive.current)return
   const rate=decoded.sampleRate,samples=decoded.getChannelData(0).slice(0,rate*60)
   if(decoded.numberOfChannels>1){
    const other=decoded.getChannelData(1)
    let l=0,r=0,cross=0
    for(let i=0;i<samples.length;i+=4){l+=samples[i]**2;r+=other[i]**2;cross+=samples[i]*other[i]}
    if(r>4*l)samples.set(other.subarray(0,samples.length))
    else if(l<=4*r&&cross>-.6*Math.sqrt(l*r))for(let i=0;i<samples.length;i++)samples[i]=(samples[i]+other[i])/2
   }
   process(samples,rate)
  }catch{fail('Unable to read this recording. Try a short WAV or MP3 file.')}
 }
 async function listen(){
  beforeCapture()
  D(undefined);M(0);B(true);T(shared?'Choose a tab and enable Share audio.':'Waiting for microphone access…')
  let stream:MediaStream|undefined
  const close=()=>stream?.getTracks().forEach(t=>t.stop())
  stop.current=close
  try{
   const ctx=audio()
   stream=shared?await navigator.mediaDevices.getDisplayMedia({
    video:true,audio:{suppressLocalAudioPlayback:true},systemAudio:'include',selfBrowserSurface:'exclude'
   } as DisplayMediaStreamOptions):await navigator.mediaDevices.getUserMedia({audio:{
    autoGainControl:{ideal:solo},echoCancellation:false,noiseSuppression:false
   }})
   if(!alive.current)return close()
   const track=stream.getAudioTracks()[0]
   if(!track){
    close();return fail('No shared audio. Select a playing tab and enable Share tab audio, or choose an audio file.')
   }
   // Screen sharing requires video permission. Never read, display or store video.
   stream.getVideoTracks().forEach(t=>t.enabled=false)
   await prepare(ctx)
   if(!alive.current)return close()
   if(track.readyState==='ended'){close();return fail('Audio sharing ended before recording started.')}
   const source=ctx.createMediaStreamSource(new MediaStream([track]))
   const node=new AudioWorkletNode(ctx,'keyfinder-capture',{channelCount:1,channelCountMode:'explicit',outputChannelCount:[1]})
   const meter=ctx.createAnalyser(),buf=new Float32Array(meter.fftSize)
   let done=false
   const start=performance.now()
   const cleanup=()=>{clearInterval(timer);source.disconnect();node.disconnect();node.port.close();close()}
   const timer=window.setInterval(()=>{
    meter.getFloatTimeDomainData(buf)
    const rms=Math.sqrt(buf.reduce((sum,x)=>sum+x*x,0)/buf.length)
    M(Math.min(100,Math.max(0,(20*Math.log10(rms+1e-9)+84)*1.25)))
    const left=20-Math.floor((performance.now()-start)/1000)
    if(left<=0)stop.current()
    else T('Listening · '+left+'s')
   },100)
   stop.current=()=>{
    if(!alive.current){cleanup();return}
    if(!done){done=true;node.port.postMessage('finish');close()}
   }
   node.onprocessorerror=()=>{cleanup();fail('Could not capture audio. Try a local file.')}
   node.port.onmessage=({data})=>{done=true;cleanup();R(false);process(data.samples,ctx.sampleRate)}
   for(const t of stream.getTracks())t.addEventListener('ended',stop.current,{once:true})
   source.connect(meter);source.connect(node);node.connect(ctx.destination)
   T('Listening · 20s');R(true)
  }catch(e){
   close()
   if(!alive.current)return
   if(e instanceof DOMException&&e.name==='NotAllowedError'){
    return fail(shared?'Sharing cancelled or blocked. Choose a tab with audio to try again.':'Allow microphone access in site settings or choose a file.')
   }
   fail(shared?'Audio sharing unavailable here. Try desktop Chrome or choose a file.':'Microphone capture unavailable. Reopen online to update or choose a file.')
  }
 }
 const tuning=result&&'tuning' in result?result.tuning:null
 const transpose=(root:number,min:boolean,delta=shift)=>keys[mod(root+delta)+(min?12:0)]
 const top=result?.ranked[0]
 function compare(delta:number){
  if(!result)return
  preview.current?.();setShift(delta)
  preview.current=play(top?scale(transpose(top.root,top.min,delta).root,top.min)[0].triad:[mod(result.notes[0]+delta)],1100)
 }
 const noKeys=result&&!result.ranked.length
 return <section><h2>Detect a key</h2>
 <p>{solo?'Hum one phrase at a comfortable volume. Try 5–10 seconds with several notes and finish on the note that feels like home.':
 shared?supported?'Choose a playing tab and turn on Share tab audio. You can also share system sound if your browser offers it. Only audio is analysed.':
 'This browser cannot share system audio. Use a local audio file here or share a tab from desktop Chrome.':
 'Play a section with several chord changes near the microphone, or choose a recording.'}</p>
 <div className="line"><Menu label="Analysis mode" disabled={busy} options={modes} value={modes.indexOf(mode)} change={i=>{S(modes[i]);D(undefined);T('')}}/>
 {(!shared||supported)&&<button className="accent" disabled={busy&&!rec} onClick={()=>rec?stop.current():listen()}>{rec?<><Square/>Finish</>:shared?<><Monitor/>Share audio</>:<><Mic/>Listen</>}</button>}
 <button disabled={busy} onClick={()=>files.current?.click()}><Upload/>Audio file</button>
 <input hidden type="file" ref={files} accept="audio/*" onChange={e=>{const f=e.target.files?.[0];if(f)check(f);e.target.value=''}}/></div>
 {rec&&<div className="meter"><div><i style={{width:level+'%'}}/></div>{level<15?(shared?'Check playback':'Very quiet'):level>98?'Loud':shared?'Shared audio':'Mic level'}</div>}
 <p role="status">{status||(!result?'On this device · 20s live · files up to 32 MB, first 60s':'')}</p>
 {result&&<><h3>{noKeys?'Notes detected':solo||result.ranked[0].score-result.ranked[1].score<.13?'Possible keys':'Likely keys'}</h3>
 {solo&&tuning&&<div className="humCompare">
 <p>{tuning.uncertain?'Pitch is near a boundary or varies. Compare by ear.':'Estimated tuning · '+(tuning.cents>0?'+':'')+tuning.cents+' cents relative to A440.'}</p>
 <div className="line" role="group" aria-label="Compare neighbouring pitches">
 {[-1,0,1].map(d=><button key={d} aria-pressed={shift===d} onClick={()=>compare(d)}>
 {d===0?'Original':d<0?'−1':'+1'} · {top?transpose(top.root,top.min,d).title:roots[mod(result.notes[0]+d)]}
 </button>)}</div>
 </div>}
 <p>{shift?'Adjusted notes':'Notes heard'} · {result.notes.map(i=>roots[mod(i+shift)]).join('  ')}. {noKeys?'Hum a longer phrase with at least three different notes to estimate a key.':'Compare each tonic chord, then open a key on the piano.'}</p>
 <div className="matches">{result.ranked.map(k=>transpose(k.root,k.min)).map((k,i)=><div className="row" key={i}><strong>{i+1}. {k.title}</strong><button onClick={()=>{preview.current?.();preview.current=play(scale(k.root,k.min)[0].triad,1150)}}>Hear</button><button className={i?'':'accent'} onClick={()=>choose(k.root+12*+k.min)}>Open</button></div>)}</div></>}
 </section>
}
