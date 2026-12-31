import {padChannel} from './audio.ts'

export function padNotes(key:number){
 const root=36+key%12
 return [root,root+7,root+12,root+(key>=12?15:16),root+19,root+24]
}

// A wide pair of gently detuned voices per pitch. Independent slow swells
// change the balance of the upper harmonics without restarting the sound.
type Release=(seconds:number)=>void
function voice(out:GainNode,key:number,airy:boolean,fade:number,voices:Set<Release>){
 const ctx=out.context,t=ctx.currentTime,bus=ctx.createGain()
 const sources:OscillatorNode[]=[]
 const weights=airy?[.44,.36,.82,.38,.5,.47]:[.84,.5,.77,.34,.32,.16]
 const partials=airy?[0,1,.48,.24,.16,.09,.06,.025]:[0,1,.29,.12,.05,.02]
 const wave=ctx.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials))
 const filter=ctx.createBiquadFilter()
 filter.frequency.value=airy?4000:1250
 filter.Q.value=-3
 filter.connect(bus).connect(out)
 function oscillator(hz:number){
  const node=ctx.createOscillator()
  node.frequency.value=hz
  sources.push(node)
  return node
 }
 padNotes(key).forEach((note,i)=>{
  const swell=ctx.createGain(),amp=weights[i]*.105
  swell.gain.value=amp
  const motion=oscillator(.043+i*.014),depth=ctx.createGain()
  depth.gain.value=amp*(i<2?.12:.38)
  motion.connect(depth).connect(swell.gain)
  for(const side of [-1,1]){
   const tone=oscillator(440*2**((note-69)/12)),pan=ctx.createStereoPanner()
   tone.setPeriodicWave(wave)
   tone.detune.value=side*(1.3+i*.66)
   pan.pan.value=side*(.22+i*.12)
   tone.connect(pan).connect(swell)
  }
  swell.connect(filter)
 })
 bus.gain.setValueAtTime(0,t).linearRampToValueAtTime(1,t+fade)
 sources.forEach(s=>s.start(t))
 sources[0].onended=()=>{filter.disconnect();bus.disconnect();voices.delete(release)}
 let end=Infinity,from=0,at=t
 function release(seconds:number){
  const now=ctx.currentTime
  if(now+seconds>=end)return
  // Preserve the current level even during rapid changes or an early stop.
  const level=end===Infinity?Math.min(1,(now-t)/fade):from*(end-now)/(end-at)
  at=now;from=Math.max(0,level);end=now+seconds
  bus.gain.cancelScheduledValues(now)
  bus.gain.setValueAtTime(from,now).linearRampToValueAtTime(0,end)
  sources.forEach(s=>s.stop(end))
 }
 voices.add(release)
 return release
}

export function createPads(level:number){
 const out=padChannel(level)
 const voices=new Set<Release>()
 let active:Release|undefined
 return {
  play(key:number,airy:boolean,seconds:number){
   const fade=Math.max(.035,seconds)
   for(const release of voices)release(release===active?fade:.06)
   active=voice(out,key,airy,fade,voices)
  },
  volume(value:number){out.gain.setTargetAtTime(value,out.context.currentTime,.015)},
  stop(seconds:number){
   for(const release of voices)release(Math.max(.035,seconds))
   active=undefined
  },
  dispose(){for(const release of voices)release(.035);out.disconnect()}
 }
}
