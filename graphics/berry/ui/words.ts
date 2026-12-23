import type {Device} from './controller'

// Pip never says "press a button". He names the one that is under the thumb.
const names:Record<Device,Record<string,string>>={
   keys:{shield:'Q',shoot:'Press R or click',jump:'Space',music:'Press F'},
   pad:{shield:'LB',shoot:'Press RT',jump:'A',music:'Press Y'},
   touch:{shield:'the shield button',shoot:'Tap the fork',jump:'the jump button',music:'Tap the notes'}
}
export function spoken(text:string,device:Device){
   const by=names[device]
   return text.replace(/\[(\w+)\]/g,(whole,k)=>by[k]??whole).replace('Play a few notes.',by.music+' to play.')
      .replace('hold the shield up','hold '+by.shield).replace('Raise the shield','Hold '+by.shield)
}
