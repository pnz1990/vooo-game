import {Ambience as Shared} from '../../src/gameplay/ambience'
import {smooth} from '../../src/math'
import type {Run} from './run'

// The great fall: the hiss at its lip, the lower roar where it meets the
// lake. And the breeze on the high ridge. Elsewhere nothing is heard at all.
export class Ambience extends Shared{
   constructor(){super([{hz:427,shape:'lowpass',q:.61},{hz:2941,shape:'bandpass',q:.61},{hz:261,shape:'bandpass',q:.61}],{seed:51812,seconds:3.47,keep:0,fresh:1,crackle:false,step:.083,glide:.197,wide:.84})}
   update(ctx:AudioContext|null,run:Run,yaw:number){
      const {x,y,z}=run.hero.p
      const distance=Math.hypot(x-46,y-12,z+112)
      const hear=smooth(39,9,distance)
      const breeze=smooth(13,24,y)*smooth(98,121,-z)
      if(!hear&&!breeze){this.quiet();return}
      this.breathe(ctx,run.t,speak=>{
         const side=(a:number,b:number)=>((a-x)*Math.cos(yaw)+(b-z)*Math.sin(yaw))/Math.max(6,distance)
         const pulse=.88+.083*Math.sin(run.t*3.4)+.04*Math.sin(run.t*5.49)
         const passing=Math.sin(run.t*1.19)+.35*Math.sin(run.t*3.71)
         speak(0,.188*pulse*hear,side(42,-107),327+152*hear)
         speak(1,.054*pulse*hear,side(50,-116),2473+915*smooth(3,20,y))
         speak(2,.062*breeze*(1+.24*passing),passing*.37,303+81*passing)
      })
   }
}
