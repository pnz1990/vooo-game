import {describe,expect,it} from 'vitest'
import {Pace} from '../shell/pace'
import {FrameBudget} from '../src/render/quality'

// A screen that beats `hz` times a second, for some seconds, with the little unrest every clock has.
function watch(hz:number,seconds=10,load=0){
   const pace=new Pace(),budget=new FrameBudget(),painted:number[]=[];let busy=0,last=0,lower=0,felt=0
   for(let k=1;k<hz*seconds;k++){
      const t=k*1000/hz+.12*Math.sin(k*2.3)
      // Whoever still paints the last picture is not asked for the next.
      if(t<busy||!pace.ready(t))continue
      const dt=(t-last)/1000;last=t;busy=t+load;painted.push(t)
      if(painted.length>3){felt=Math.max(felt,pace.felt(dt));if(budget.sample(pace.felt(dt)))lower=Math.max(lower,1.6-budget.scale)}
   }
   return {rate:(painted.length-1)/((painted.at(-1)!-painted[0])/1000),gaps:painted.slice(1).map((t,i)=>t-painted[i]),lower,felt}
}
describe('sixty pictures a second',()=>{
   it('paints sixty on a fast screen and not one more',()=>{
      for(const hz of [75,90,100,120,144,165,240]){
         const {rate,gaps}=watch(hz)
         expect(rate,hz+' Hz').toBeGreaterThan(59);expect(rate,hz+' Hz').toBeLessThan(60.4)
         // As even as the beat allows: never two beats off.
         expect(Math.max(...gaps)-Math.min(...gaps),hz+' Hz').toBeLessThan(1000/hz+1)
      }
      expect(Math.max(...watch(120).gaps)).toBeLessThan(17.2)
   })
   it('leaves nothing out on a screen of about sixty, or a slower one',()=>{
      for(const hz of [50,59.94,60,60.3,61,64])expect(Math.max(...watch(hz,30).gaps),hz+' Hz').toBeLessThan(1000/hz+1)
   })
   it('does not take the beat of the screen for a slow machine',()=>{
      for(const hz of [50,60,75,90,100,120,144,165,240])expect(watch(hz,30).lower,hz+' Hz').toBe(0)
   })
   it('notices a machine that really is too slow',()=>{
      for(const hz of [60,120,144])expect(watch(hz,20,30).lower,hz+' Hz').toBeGreaterThan(.3)
   })
   it('goes on at once after a pause or on another screen',()=>{
      const pace=new Pace();for(let k=0;k<200;k++)pace.ready(k*1000/64)
      let t=199*1000/64;const from=t;let n=0
      for(let k=0;k<120;k++){t+=1000/120;if(pace.ready(t))n++}
      expect(n/((t-from)/1000)).toBeGreaterThan(57)
      expect(pace.ready(t+5000)).toBe(true);expect(pace.ready(t+5008)).toBe(false);expect(pace.ready(t+5017)).toBe(true)
   })
})
