import type {Device} from './controller'
import {faceOf,nameOf,type Make} from '../../shell/pad'

// Pip never says "press a button". He names the one that is under the thumb.
const names:Record<'keys'|'touch',Record<string,string>>={
   keys:{shield:'Q',shoot:'Press R or click',jump:'Space',music:'Press F'},
   touch:{shield:'the shield button',shoot:'Tap the fork',jump:'the jump button',music:'Tap the notes'}
}
// The trigger is where one looks for a slingshot, unless the four letters have
// a better place for it.
export const toolOf=(make:Make)=>make==='nintendo'?nameOf(make,'tool'):faceOf(make,'zr')
const thumbs=(make:Make):Record<string,string>=>({shield:nameOf(make,'guard'),shoot:'Press '+toolOf(make),jump:nameOf(make,'jump'),music:'Press '+nameOf(make,'music')})
export function spoken(text:string,device:Device,make:Make='xbox'){
   const by=device==='pad'?thumbs(make):names[device]
   return text.replace(/\[(\w+)\]/g,(whole,k)=>by[k]??whole).replace('Play a few notes.',by.music+' to play.')
      .replace('hold the shield up','hold '+by.shield).replace('Raise the shield','Hold '+by.shield)
}
