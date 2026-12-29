import React,{useState,useRef,useEffect} from 'react'
import {Mic,Upload,Square} from 'lucide-react'
import {audio,play,silence} from './audio'
import {roots,scale} from './theory'
import type {analyze} from './analyze'

export default function Detect({choose}:{choose:(i:number)=>void}){
 const [solo,S]=useState(false),[status,T]=useState(''),[rec,R]=useState(false),[busy,B]=useState(false),[result,D]=useState<ReturnType<typeof analyze>>()
 const [level,M]=useState(0)
 const files=useRef<HTMLInputElement>(null),stop=useRef(()=>{}),alive=useRef(true)
 useEffect(()=>()=>{alive.current=false;stop.current()},[])
 function fail(message:string){R(false);T(message);B(false)}
 async function check(file:Blob){
  try{
   if(!alive.current)return
   D(undefined);B(true);T('Analysing on this device…')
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
   const w=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'})
   stop.current=()=>w.terminate()
   w.onerror=()=>{w.terminate();fail('Could not run analysis. Reopen the app and try again.')}
   w.onmessage=({data})=>{
    w.terminate()
    if(data.error)return fail(data.error)
    D(data);T('');B(false)
   }
   w.postMessage({samples,rate,solo},[samples.buffer])
  }catch{fail('Unable to read this recording. Try a short WAV or MP3 file.')}
 }
 async function listen(){
  silence();D(undefined);B(true);T('Waiting for microphone access…')
  let stream:MediaStream|undefined
  try{
   audio()
   stream=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,echoCancellation:false,noiseSuppression:false}})
   const close=()=>stream?.getTracks().forEach(t=>t.stop())
   if(!alive.current)return close()
   const recorder=new MediaRecorder(stream),parts:Blob[]=[]
   recorder.ondataavailable=e=>parts.push(e.data)
   const ctx=audio(),source=ctx.createMediaStreamSource(stream),meter=ctx.createAnalyser()
   source.connect(meter)
   const buf=new Float32Array(meter.fftSize)
   recorder.start()
   const meterTimer=window.setInterval(()=>{
    meter.getFloatTimeDomainData(buf)
    const rms=Math.sqrt(buf.reduce((sum,x)=>sum+x*x,0)/buf.length)
    M(Math.min(100,Math.max(0,(20*Math.log10(rms+1e-9)+66)*1.7)))
   },100)
   const cleanup=()=>{clearInterval(meterTimer);source.disconnect();close()}
   R(true);let seconds=20;T('Listening · 20s')
   const tick=window.setInterval(()=>{T('Listening · '+--seconds+'s');if(!seconds)stop.current()},1000)
   stop.current=()=>{if(recorder.state==='recording')recorder.stop();cleanup();clearInterval(tick)}
   recorder.onstop=()=>{clearInterval(tick);cleanup();R(false);void check(new Blob(parts,{type:recorder.mimeType}))}
  }catch{stream?.getTracks().forEach(t=>t.stop());fail('Microphone unavailable. Allow access in site settings or choose a file.')}
 }
 return <section><h2>Detect a key</h2><p>Play a clear section with several chords or hum a melody for up to 20 seconds. Audio stays on this device.</p>
 <div className="line"><select aria-label="Analysis mode" disabled={busy} value={+solo} onChange={e=>{S(!!+e.target.value);D(undefined)}}><option value="0">Song / instruments</option><option value="1">Humming / solo voice</option></select>
 <button className="accent" disabled={busy&&!rec} onClick={()=>rec?stop.current():listen()}>{rec?<><Square/>Finish</>:<><Mic/>Listen</>}</button>
 <button disabled={busy} onClick={()=>files.current?.click()}><Upload/>Audio file</button>
 <input hidden type="file" ref={files} accept="audio/*" onChange={e=>{const f=e.target.files?.[0];if(f)check(f);e.target.value=''}}/></div>
 {rec&&<div className="meter"><div><i style={{width:level+'%'}}/></div>{level<18?'Very quiet · move closer':level>94?'Loud · move back':'Mic level'}</div>}
 <p role="status">{status||(!result?'Local audio files up to 32 MB · first 60 seconds analysed.':'')}</p>
 {result&&<><h3>{result.ranked[0].score-result.ranked[1].score<.13?'Close matches':'Likely keys'}</h3>
 <p>Prominent pitches · {result.notes.map(i=>roots[i]).join('  ')}. Compare each tonic chord, then open a key on the piano.</p>
 <div className="matches">{result.ranked.map((k,i)=><div className="row" key={i}><strong>{i+1}. {k.title}</strong><button onClick={()=>{silence();play(scale(k.root,k.min)[0].triad,1150)}}>Hear</button><button className={i?'':'accent'} onClick={()=>choose(k.root+12*+k.min)}>Open</button></div>)}</div></>}
 </section>
}
