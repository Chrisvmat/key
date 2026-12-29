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
export function play(notes:number[],duration=0,steady=false,bassString=false){
 const ctx=audio(),t=ctx.currentTime
 master.gain.setTargetAtTime(prefs.volume,t,.01)
 const group=ctx.createGain()
 group.connect(master)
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
  o.connect(g).connect(group);o.start();oscs.push(o)
 })
 const release=()=>{
  if(!sounding.delete(release))return
  const time=ctx.currentTime,tail=prefs.sustain&&!organ?.21:.035
  group.gain.setTargetAtTime(.0001,time,tail)
  oscs.forEach(o=>o.stop(time+tail*7))
 }
 sounding.add(release)
 if(duration)setTimeout(release,duration)
 return release
}
export function volume(v:number){prefs.volume=v;localStorage.kfVolume=v;if(master)master.gain.setTargetAtTime(v,context.currentTime,.01)}
export function silence(){sounding.forEach(stop=>stop())}
