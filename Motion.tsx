import type {PointerEvent} from 'react'
import {Play,Square,type LucideIcon} from 'lucide-react'

export function SwapIcon({active,off:Off=Play,on:On=Square}:{
 active:boolean,off?:LucideIcon,on?:LucideIcon
}){
 return <span aria-hidden="true" className="swapIcon" data-on={active}><Off/><On/></span>
}

// Move the artwork only. The hit target stays fixed under the pointer.
export const magnetic={
 onPointerMove(e:PointerEvent<HTMLElement>){
  if(e.pointerType!=='mouse'||!matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches)return
  const el=e.currentTarget,r=el.getBoundingClientRect()
  el.style.setProperty('--mx',((e.clientX-r.left)/r.width-.5)*7+'px')
  el.style.setProperty('--my',((e.clientY-r.top)/r.height-.5)*6+'px')
 },
 onPointerLeave(e:PointerEvent<HTMLElement>){
  e.currentTarget.style.removeProperty('--mx')
  e.currentTarget.style.removeProperty('--my')
 }
}
