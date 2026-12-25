import {expect,it} from 'vitest'
import {holdStill} from '../shell/fingers'

// A page without a browser: what was touched, and how many fingers are down.
const page=(on:string)=>Object.assign(new EventTarget(),{closest:(s:string)=>s.split(',').includes(on)?{}:null})
const send=(p:EventTarget,type:string,touches=1)=>{
   const e=Object.assign(new Event(type,{cancelable:true}),{touches:{length:touches}})
   p.dispatchEvent(e);return e.defaultPrevented
}
it('takes no two thumbs for a pinch',()=>{
   const land=page('#game'),jump=page('[data-touch]'),words=page('.page')
   for(const p of [land,jump,words])holdStill(p as unknown as Document)
   for(const p of [land,jump,words]){
      for(const kind of ['gesturestart','gesturechange','gestureend','dblclick'])expect(send(p,kind),kind).toBe(true)
      expect(send(p,'touchmove',2)).toBe(true)
   }
   // Quick jumps are no double tap, but whatever waits for a click still gets
   // it, and one finger may push the words up.
   expect(send(land,'touchstart')).toBe(true)
   expect(send(jump,'touchstart',2)).toBe(true)
   expect(send(words,'touchstart')).toBe(false)
   expect(send(words,'touchmove')).toBe(false)
})
