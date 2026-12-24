import {V,TAU} from '../math'
import type {Draft} from './mesh'
import {oval} from './loft'
import {petal} from '../cast/form'

// The same enamel flower and palette follow Vooo from his first treasure
// to the acorn shield, the stone tablet and the gates.
export const bronze=0xae7134, honey=0xffc45d, wheat=0xffe4a1, indigo=0x173e52, teal=0x29a594, bark=0x6d3527
export const tiny={segments:10,steps:4}
export function sigil(b:Draft,p:V,r:number,c=honey,turn=0){
   for(let i=0;i<5;i++){
      const a=i*TAU/5+turn
      petal(b,p,p.clone().add(new V(Math.sin(a)*r,Math.cos(a)*r,0)),
        new V(Math.cos(a)*r*.246,-Math.sin(a)*r*.246,0),c)
   }
   oval(b,p,r*.216,r*.216,r*.183,wheat,tiny)
}
