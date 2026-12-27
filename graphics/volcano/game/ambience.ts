import {Ambience as Shared} from '../../src/gameplay/ambience'
import {smooth} from '../../src/math'
import {indoors} from '../stage/mountain'
import type {Run} from './run'

// Three filtered loops of one second of noise: the mountain's rumble, the
// crackle of the nearest lava, and steam. The heat plan sets the balance.
export class Ambience extends Shared{
   constructor(){super([{hz:92,shape:'lowpass'},{hz:1130,shape:'bandpass'},{hz:3300,shape:'highpass'}])}
   update(ctx:AudioContext|null,run:Run,yaw:number,heat:(x:number,z:number)=>number){
      this.breathe(ctx,run.t,speak=>{
         const {x,y,z}=run.hero.p,cave=indoors(x,-z,y)?1:0,near=heat(x,z)
         const side=heat(x+Math.cos(yaw)*3,z+Math.sin(yaw)*3)-heat(x-Math.cos(yaw)*3,z-Math.sin(yaw)*3)
         // Before the drum starts again the rumble has no beat to it.
         const beat=run.journal.flags.has('home')?.6+.6*Math.max(0,Math.sin(run.t*Math.PI*2))**6:.8+.2*Math.sin(run.t*.7)*Math.sin(run.t*1.93)
         let steam=0
         for(const o of run.book.places)if(o.kind==='vent'&&run.trail.ready(o)){
            const d=o.at.distanceTo(run.hero.p)
            if(d<11)steam=Math.max(steam,smooth(11,1.5,d))
         }
         speak(0,(.12+.13*cave+.1*near)*beat,0,78+46*near)
         speak(1,.05*near+.012,side*.8,980+420*Math.sin(run.t*2.3))
         speak(2,.022*steam+(run.trail.ride?.03:0))
      })
   }
}
