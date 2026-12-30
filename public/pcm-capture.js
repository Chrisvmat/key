// Only audio samples leave this node. Output stays silent to avoid mic feedback.
class Capture extends AudioWorkletProcessor {
 constructor(){
  super()
  this.buf=new Float32Array(20*sampleRate)
  this.pos=0
  this.port.onmessage=()=>this.finish()
 }
 finish(){
  if(!this.buf)return
  const samples=this.buf.slice(0,this.pos)
  this.buf=null
  this.port.postMessage({samples},[samples.buffer])
 }
 process(inputs){
  if(!this.buf)return false
  const channel=inputs[0]?.[0]
  if(channel){
   const n=Math.min(channel.length,this.buf.length-this.pos)
   this.buf.set(channel.subarray(0,n),this.pos)
   this.pos+=n
   if(this.pos===this.buf.length)this.finish()
  }
  return !!this.buf
 }
}
registerProcessor('keyfinder-capture',Capture)
