import {useEffect,useId,useRef,useState} from 'react'
import {Check,ChevronDown,Minus,Plus} from 'lucide-react'

export function Menu({label,options,value,change,disabled=false}:{
 label:string,options:string[],value:number,change:(index:number)=>void,disabled?:boolean
}){
 const id=useId(),box=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null)
 const [open,setOpen]=useState(false),[index,focus]=useState(value),[up,flip]=useState(false)
 useEffect(()=>{
  if(!open)return
  function outside(e:Event){if(!box.current?.contains(e.target as Node))setOpen(false)}
  document.addEventListener('pointerdown',outside)
  return ()=>document.removeEventListener('pointerdown',outside)
 },[open])
 useEffect(()=>{
  if(open)document.getElementById(id+'-'+index)?.scrollIntoView({block:'nearest'})
 },[index,open,id])
 function show(){
  const r=trigger.current!.getBoundingClientRect()
  flip(r.bottom+options.length*42+95>innerHeight&&r.top>innerHeight-r.bottom)
  focus(value);setOpen(true)
 }
 function select(i:number){change(i);setOpen(false);trigger.current?.focus({preventScroll:true})}
 return <div ref={box} className={'menu'+(up?' above':'')} onBlur={e=>{
  if(!box.current?.contains(e.relatedTarget))setOpen(false)
 }}>
 <button ref={trigger} disabled={disabled} role="combobox" aria-label={label} aria-haspopup="listbox"
 aria-controls={id} aria-expanded={open} aria-activedescendant={open?id+'-'+index:undefined}
 onClick={()=>open?setOpen(false):show()} onKeyDown={e=>{
  const k=e.key
  if(k==='Tab'){setOpen(false);return}
  if(!['ArrowUp','ArrowDown','Escape','Home','End','Enter',' '].includes(k))return
  e.preventDefault()
  if(k==='Escape')setOpen(false)
  else if(!open)show()
  else if(k==='Enter'||k===' ')select(index)
  else focus(k==='Home'?0:k==='End'?options.length-1:(index+(k==='ArrowDown'?1:-1)+options.length)%options.length)
 }}>{options[value]}<ChevronDown/></button>
 {open&&<div className="choices" role="listbox" aria-label={label} id={id}>
 {options.map((option,i)=><div key={i} id={id+'-'+i} role="option" aria-selected={value===i}
 className={i===index?'aim':''} onPointerDown={e=>e.preventDefault()} onClick={()=>select(i)}>
 {option}{i===value&&<Check/>}</div>)}</div>}
 </div>
}

export function Step({value,change,label,min,max,unit='',step=1}:{
 value:number,change:(n:number)=>void,label:string,min:number,max:number,unit?:string,step?:number
}){
 const [draft,edit]=useState<string|null>(null)
 const cancel=useRef(false)
 const clamp=(n:number)=>Math.min(max,Math.max(min,Math.round(n)))
 return <div className="step number">
 <button aria-label={'Decrease '+label} disabled={value<=min} onClick={()=>change(clamp(value-step))}><Minus/></button>
 <label title={min+' – '+max+' '+unit}><input aria-label={label} type="number" inputMode={min<0?'text':'numeric'}
 min={min} max={max} value={draft??value}
 onFocus={e=>{cancel.current=false;e.target.select()}} onClick={e=>e.currentTarget.select()}
 onChange={e=>edit(e.target.value)} onBlur={()=>{
  if(!cancel.current&&draft?.trim()&&Number.isFinite(+draft))change(clamp(+draft))
  edit(null)
 }} onKeyDown={e=>{
  if(e.key==='Enter'||e.key==='Escape'){cancel.current=e.key==='Escape';e.currentTarget.blur()}
 }}/>{unit}</label>
 <button aria-label={'Increase '+label} disabled={value>=max} onClick={()=>change(clamp(value+step))}><Plus/></button></div>
}

export function Tempo({value,change,label}:{value:number,change:(n:number)=>void,label:string}){
 return <Step label={label} value={value} change={change} min={30} max={300} unit="BPM"/>
}
