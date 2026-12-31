import {useLayoutEffect,useEffect,useId,useRef,useState} from 'react'
import {Check,ChevronDown,Minus,Plus} from 'lucide-react'

export function Menu({label,options,value,change,disabled=false}:{
 label:string,options:string[],value:number,change:(index:number)=>void,disabled?:boolean
}){
 const id=useId(),box=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null)
 const [open,setOpen]=useState(false),[index,focus]=useState(value)
 useEffect(()=>{
  if(!open)return
  function outside(e:Event){if(!box.current?.contains(e.target as Node))setOpen(false)}
  document.addEventListener('pointerdown',outside)
  return ()=>document.removeEventListener('pointerdown',outside)
 },[open])
 useEffect(()=>{
  if(open)document.getElementById(id+'-'+index)?.scrollIntoView({block:'nearest'})
 },[index,open,id])
 const anchor=useRef(.5)
 useLayoutEffect(()=>{
  if(!open)return
  const panel=document.getElementById(id)!
  function place(){
   const rect=trigger.current!.getBoundingClientRect()
   const nav=document.querySelector('nav')
   const bottom=nav&&getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight
   const below=bottom-rect.bottom-16,above=rect.top-16
   const up=below<panel.scrollHeight+2&&above>below
   const left=Math.max(10,Math.min(rect.left,innerWidth-panel.offsetWidth-10))
   panel.style.left=left-rect.left+'px'
   panel.style.right='auto'
   panel.style.maxHeight=Math.max(42,Math.min(370,up?above:below))+'px'
   panel.style.transformOrigin=(rect.left-left+rect.width*anchor.current)+'px '+(up?'bottom':'top')
   box.current!.classList.toggle('above',up)
  }
  place()
  window.addEventListener('resize',place)
  window.addEventListener('scroll',place,{passive:true})
  return ()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place)}
 },[open,id])
 function show(x?:number){
  const r=trigger.current!.getBoundingClientRect()
  anchor.current=x===undefined?.5:Math.min(1,Math.max(0,(x-r.left)/r.width))
  focus(value);setOpen(true)
 }
 function select(i:number){change(i);setOpen(false);trigger.current?.focus({preventScroll:true})}
 return <div ref={box} className="menu" onBlur={e=>{
  if(!box.current?.contains(e.relatedTarget))setOpen(false)
 }}>
 <button ref={trigger} disabled={disabled} role="combobox" aria-label={label} aria-haspopup="listbox"
 aria-controls={id} aria-expanded={open} aria-activedescendant={open?id+'-'+index:undefined}
 onClick={e=>open?setOpen(false):show(e.detail?e.clientX:undefined)} onKeyDown={e=>{
  const k=e.key
  if(k==='Tab'){setOpen(false);return}
  if(!['ArrowUp','ArrowDown','Escape','Home','End','Enter',' '].includes(k))return
  e.preventDefault()
  if(k==='Escape')setOpen(false)
  else if(!open)show()
  else if(k==='Enter'||k===' ')select(index)
  else focus(k==='Home'?0:k==='End'?options.length-1:(index+(k==='ArrowDown'?1:-1)+options.length)%options.length)
 }}><span className="softChange" key={value}>{options[value]}</span><ChevronDown/></button>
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
