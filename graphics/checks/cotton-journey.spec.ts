import {expect,it} from 'vitest'
import {lower,ways} from './cavern'
import {journey} from './cotton-play'
it('goes from the keyhole to the end, with everybody in it who is in the way',()=>{
   const m={...lower(),ways:ways()},{run,bot}=m,{journal:j}=run,done:string[]=[]
   const ow=run.hurt.bind(run);let ouch=0;run.hurt=(a,b)=>{const h=j.hearts;ow(a,b);if(j.hearts<h)ouch++;j.hearts=Math.max(j.hearts,2)}
   try{journey(m,name=>done.push(`${bot.seconds.toFixed(0).padStart(5)} s  ${name}`))}finally{console.log('## '+done.join('\n## '),'\n## hearts lost',ouch)}
   for(const id of ['star1','star2','star3'])expect(j.inventory.has(id),id).toBe(true)
   for(const id of ['container','home','songGate','moon','bubble'])expect(j.flags.has(id)||j.carries(id),id).toBe(true)
   expect(run.showEnd).toBe(true);expect(run.errands.known().filter(e=>!e.done(run)).map(e=>e.id)).toEqual([])
},240000)
