export const mod=(n:number)=>((n%12)+12)%12
export const roots="C D♭ D E♭ E F F♯ G A♭ A B♭ B".split(' ')
export const minorRoots="C C♯ D E♭ E F F♯ G G♯ A B♭ B".split(' ')
const natural=[0,2,4,5,7,9,11], letters='CDEFGAB'
export function scale(root:number,min:boolean){
 const intervals=min?[0,2,3,5,7,8,10]:natural
 const start=letters.indexOf((min?minorRoots:roots)[root][0])
 return intervals.map((i,k)=>{
  const n=root+i,l=(start+k)%7,delta=mod(n-natural[l])
  const name=letters[l]+(delta===11?'♭':delta===1?'♯':'')
  const triad=[0,2,4].map(d=>root+intervals[(k+d)%7]+12*Math.floor((k+d)/7))
  const suffix=triad[2]-n===6?'dim':triad[1]-n===3?'m':''
  return {n,name,triad,chord:name+suffix,roman:(min?'i ii° III iv v VI VII':'I ii iii IV V vi vii°').split(' ')[k]}
 })
}
export const keys=Array.from({length:24},(_,i)=>({root:i%12,min:i>=12,title:(i>=12?minorRoots:roots)[i%12]+(i>=12?' Minor':' Major')}))
export function transpose(input:string, shift:number, flat:boolean){
 const names=(flat?'C D♭ D E♭ E F G♭ G A♭ A B♭ B':'C C♯ D D♯ E F F♯ G G♯ A A♯ B').split(' ')
 return input.replace(/(^|[\s|,([:])([A-G][#b♯♭]?)((?:(?:maj|min|sus|aug|dim|add|m|M|no|alt|[+°øΔ#b♭♯0-9-])*)(?:\([#b♯♭0-9,]+\))?)(?:\/([A-G][#b♯♭]?))?(?=$|[\s|,\]):])/g,(_,pre,a,s,b)=>{
 const move=(v:string)=>names[mod(natural[letters.indexOf(v[0])]+(v.length>1?('♯#'.includes(v[1])?1:-1):0)+shift)]
 return pre+move(a)+s+(b?'/'+move(b):'')
 })
}
