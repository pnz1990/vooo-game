import {beforeAll,expect,it,vi} from 'vitest'
import {Journal} from '../banana/game/journal'
import {journey} from './banana-play'
import {Hand} from './foreman'
import {watchScenes} from './scenes'

// The whole factory in one go, from the first step on the gallery to the last
// parcel. Nobody hands him a switch, a wheel or a place to start from, so
// whatever one section leaves behind has to do for the next one.
beforeAll(()=>{vi.stubGlobal('matchMedia',()=>({matches:false}))})
it('is played from the first step to the last parcel',()=>{
   const h=new Hand(),{journal}=h.run,log:string[]=[],scenes=watchScenes(h.run)
   const lit:Record<string,number>={'light 1':1,'light 4':4}
   const done=(name:string)=>{
      if(lit[name])expect(journal.completed,name).toBe(lit[name])
      // Whoever stops here and comes back tomorrow finds the factory as he left it.
      const later=new Hand(new Journal(JSON.parse(JSON.stringify(journal.snapshot()))));later.run.resume();later.wait(1.5);if(later.run.trail.scene)later.rest()
      expect(later.run.hero.grounded,'back after '+name).toBe(true);expect(later.run.journal.completed).toBe(journal.completed)
      const [a,b]=[h,later].map(o=>o.run.objective().hint)
      log.push([name.padEnd(14),Math.round(h.seconds)+' s',h.where.join(' '),'| back at',later.where.join(' '),later.run.hero.grounded,'|',a,a===b?'':'BUT LATER: '+b].join(' '))
   }
   journey(h,done)
   // LOG=1 prints the journey: when, where, where a return would start, and what Pip says.
   if(process.env.LOG)process.stderr.write('\n'+log.join('\n')+'\n')
   expect(h.run.showEnd).toBe(true);expect(journal.completed).toBe(6)
   expect(scenes.seen.size).toBeGreaterThan(20);expect(scenes.shut).toEqual([])
},900_000)
