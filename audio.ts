let context:AudioContext,master:GainNode
export function audio(){
 if(!context){
  context=new AudioContext({latencyHint:'interactive'})
  master=context.createGain()
  const limiter=context.createDynamicsCompressor()
  limiter.threshold.value=-9;limiter.knee.value=8;limiter.ratio.value=14
  limiter.attack.value=.003;limiter.release.value=.15
  const ceiling=context.createGain()
  ceiling.gain.value=.85
  master.connect(limiter).connect(ceiling).connect(context.destination)
 }
 if(context.state==='suspended')void context.resume()
 return context
}
export const prefs={volume:.7,voice:'Piano',sustain:true,oct:4}
export const sounding=new Set<()=>void>()
// Use the same synthesis for interactive notes and pre-rendered sequences.
function synth(ctx:BaseAudioContext,group:GainNode,t:number,notes:number[],steady=false,bassString=false){
 const oscs:OscillatorNode[]=[]
 const organ=steady||prefs.voice==='Organ'
 const partials=steady?[1,.15]:prefs.voice==='Bass'?[1,.55,.35,.22,.12]:organ?[1,.45,.1,.22,.06]:prefs.voice==='Electric'?[1,.11,.22,.04]:[1,.42,.21,.1,.07,.04,.023]
 for(const note of notes) partials.forEach((amp,i)=>{
  const hz=440*2**((note-9+(bassString?0:12*(prefs.oct-4)-(prefs.voice==='Bass'?24:0)))/12)*(i+1)*(organ?1:1+.00012*i*i)
  if(hz>=ctx.sampleRate/2)return
  const o=ctx.createOscillator(),g=ctx.createGain(),level=amp*(steady?.15:.31)/Math.sqrt(notes.length)
  o.frequency.value=hz
  g.gain.setValueAtTime(0,t).linearRampToValueAtTime(level,t+.008)
  if(!organ)g.gain.exponentialRampToValueAtTime(level*.0001,t+9/(1+.64*i))
  o.connect(g).connect(group);o.start(t);oscs.push(o)
 })
 return oscs
}

export function play(notes:number[],duration=0,steady=false,bassString=false){
 const ctx=audio(),t=ctx.currentTime
 master.gain.setTargetAtTime(prefs.volume,t,.01)
 const group=ctx.createGain()
 group.connect(master)
 const oscs=synth(ctx,group,t,notes,steady,bassString)
 const tail=prefs.sustain&&!steady&&prefs.voice!=='Organ' ? .21 : .035
 function fade(time:number){
  group.gain.cancelScheduledValues(time)
  group.gain.setTargetAtTime(.0001,time,tail)
  oscs.forEach(o=>o.stop(time+tail*7))
 }
 const release=()=>{
  if(!sounding.delete(release))return
  fade(ctx.currentTime)
 }
 sounding.add(release)
 // Timed notes release on the audio clock even when browser timers stall.
 if(duration)fade(t+duration/1000)
 oscs[0].onended=()=>{sounding.delete(release);group.disconnect()}
 return release
}

// Shared transport for timed playback. UI updates never trigger notes.
export function sequence(parts:number[][],beats:number,bpm:number,loop:boolean,isScale:boolean,
 highlight:(notes:number[])=>void,finish:()=>void,started:()=>void){
 const ctx=audio()
 master.gain.setTargetAtTime(prefs.volume,ctx.currentTime,.01)
 let source:AudioBufferSourceNode|undefined,origin=0,frame=0,version=0
 let index=-1,cycle=0,sustain=prefs.sustain
 function position(){
  if(!source)return 0
  const elapsed=(ctx.currentTime-origin)/cycle
  return source.loop ? elapsed%1 : Math.min(1,elapsed)
 }
 function draw(){
  const i=Math.floor(position()*parts.length)
  if(i!==index){highlight(parts[i]??[]);index=i}
  frame=requestAnimationFrame(draw)
 }
 function disconnect(){
  cancelAnimationFrame(frame)
  if(source){
   source.onended=null;source.stop();source.disconnect();source=undefined
  }
 }
 function stop(){version++;disconnect()}
 async function render(){
  const ticket=++version,rate=ctx.sampleRate
  const length=Math.round(rate*parts.length*beats*60/bpm)
  const extra=isScale&&sustain ? Math.min(length,Math.round(rate*1.05)) : 0
  const offline=new OfflineAudioContext(1,length+extra,rate)
  const step=length/rate/parts.length
  parts.forEach((notes,i)=>{
   const bus=offline.createGain(),time=i*step,end=time+step
   bus.connect(offline.destination)
   const voices=synth(offline,bus,time,notes)
   if(extra){
    const release=extra/rate
    bus.gain.setTargetAtTime(0,end,release/6)
    voices.forEach(o=>o.stop(end+release))
    return
   }
   const tail=Math.min(.12*step,sustain ? .18 : .04)
   bus.gain.setValueAtTime(1,end-tail)
   bus.gain.exponentialRampToValueAtTime(.0001,end)
   voices.forEach(o=>o.stop(end))
  })
  const buffer=await offline.startRendering()
  if(ticket!==version)return
  // Mix the opening into the release and loop back just past the opening.
  // The first pass starts clean and each subsequent pass stays on the beat.
  if(loop&&extra){
   const samples=buffer.getChannelData(0)
   for(let i=0;i<extra;i++)samples[length+i]+=samples[i]
  }
  const initial=!source,phase=position()
  if(phase===1&&!loop){if(!extra){stop();finish()}return}
  disconnect()
  const next=ctx.createBufferSource()
  source=next;next.buffer=buffer;next.loop=loop;next.connect(master)
  next.onended=()=>{if(source===next){stop();finish()}}
  cycle=length/rate
  next.loopStart=extra/rate
  next.loopEnd=buffer.duration
  const offset=(phase%1)*cycle
  origin=ctx.currentTime-offset
  next.start(ctx.currentTime,offset)
  if(initial)started()
  draw()
 }
 function refresh(){
  const task=render(),ticket=version
  task.catch(error=>{
   if(ticket===version){console.error(error);stop();finish()}
  })
 }
 refresh()
 return {
  stop,
  tempo(value:number){if(value!==bpm){bpm=value;refresh()}},
  repeat(value:boolean){
   if(loop===value)return
   loop=value
   if(isScale)refresh()
   else if(source)source.loop=value
  },
  pedal(value:boolean){if(isScale&&sustain!==value){sustain=value;refresh()}}
 }
}
export function volume(v:number){prefs.volume=v;localStorage.kfVolume=v;if(master)master.gain.setTargetAtTime(v,context.currentTime,.01)}
export function silence(){sounding.forEach(stop=>stop())}

// Render a bar once. The audio clock keeps the beat even if the page
// stops receiving animation frames or its JS timers are throttled.
export function startBar(bpm:number,beats:number,phase=0){
 const ctx=audio(),rate=ctx.sampleRate
 const buf=ctx.createBuffer(1,Math.round(rate*60*beats/bpm),rate)
 const data=buf.getChannelData(0)
 for(let beat=0;beat<beats;beat++){
  const high=beat===0&&beats>1
  const hz=high?1760:880
  const index=Math.round(beat*data.length/beats)
  for(let i=0;i<rate*.07;i++){
   const t=i/rate,a=2*Math.PI*hz*t
   const attack=Math.min(1,t/.00065)
   const body=Math.sin(a)*Math.exp(-t*(high?95:130))
   const snap=.36*Math.sin(2.38*a)*Math.exp(-t*400)
   data[index+i]=(high ? .33 : .21)*attack*(body+snap)
  }
 }
 const node=ctx.createBufferSource()
 node.buffer=buf
 node.loop=true
 node.connect(master)
 const time=ctx.currentTime
 master.gain.setTargetAtTime(prefs.volume,time,.01)
 node.start(time,phase*buf.duration/beats)
 return {
  position:()=>phase+(ctx.currentTime-time)*beats/buf.duration,
  stop:()=>{node.stop();node.disconnect()}
 }
}

// Continuous voices use the audio clock so tab throttling doesn't interrupt a pad.
export function padChannel(level:number){
 const ctx=audio(),out=ctx.createGain()
 master.gain.setTargetAtTime(prefs.volume,ctx.currentTime,.01)
 out.gain.value=level
 out.connect(master)
 return out
}
