import React,{useRef,useState} from 'react'
import {ChevronLeft,ChevronRight} from 'lucide-react'
import {mod,roots,minorRoots} from './theory'
export function KeySlider({root,min,change}:{root:number,min:boolean,change:(id:number)=>void}){
 const names=min?minorRoots:roots
 const start=useRef(0),skip=useRef(false),[dx,drag]=useState(0)
 const move=(d:number)=>change(mod(root+d)+12*+min)
 return <div className="sliders">
 <div className="picker">
 <button aria-label="Decrease key" onClick={()=>move(-1)}><ChevronLeft/></button>
 <div className="reel" role="slider" aria-label="Root note" aria-valuemin={0} aria-valuemax={11} aria-valuenow={root} aria-valuetext={names[root]} tabIndex={0}
 onKeyDown={e=>{
 const dir=['ArrowRight','ArrowUp'].includes(e.key)?1:['ArrowLeft','ArrowDown'].includes(e.key)?-1:0
 if(dir||e.key==='Home'||e.key==='End'){e.preventDefault();move(dir||(e.key==='Home'?-root:11-root))}
 }}
 onPointerDown={e=>{start.current=e.clientX;skip.current=false;e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))drag(e.clientX-start.current)}}
 onPointerCancel={()=>drag(0)}
 onPointerUp={e=>{
 const delta=e.clientX-start.current,box=e.currentTarget.getBoundingClientRect()
 const steps=Math.abs(delta)>12? -Math.sign(delta)*Math.max(1,Math.round(Math.abs(delta)*5/box.width)):Math.floor((e.clientX-box.left)*5/box.width)-2
 drag(0);if(steps)move(steps)
 }}>
 {names.map((name,i)=>{
 const offset=mod(i-root+6)-6
 return <span key={i} className={offset===0?'center':''} style={{transform:'translateX('+offset*100+'%) translateX('+Math.max(-45,Math.min(45,dx))+'px)',opacity:Math.abs(offset)>3?0:offset===0?1:Math.abs(offset)===1?.85:.6,transitionDuration:dx||Math.abs(offset)>4?'0s':undefined}}>{name}</span>
 })}
 </div><button aria-label="Increase key" onClick={()=>move(1)}><ChevronRight/></button></div>
 <div className={'mode '+(min?'minor':'')} role="group" aria-label="Scale type"
 onPointerDown={e=>{skip.current=false;start.current=e.clientX}}
 onPointerUp={e=>{const delta=e.clientX-start.current;if(Math.abs(delta)>14){skip.current=true;change(root+(delta>0?12:0))}}}>
 {['Major','Minor'].map((name,i)=><button key={name} aria-pressed={+min===i} onClick={e=>{if(!skip.current||!e.detail)change(root+i*12)}}>{name}</button>)}</div>
 </div>
}
