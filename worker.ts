import {analyze} from './analyze'
self.onmessage=({data})=>{
 try{self.postMessage(analyze(data.samples,data.rate,data.solo))}
 catch(e){self.postMessage({error:(e as Error).message})}
}
