import {damp} from '../math'

// The Rain Song. Wherever it is played a cloud comes, and it rains for a while. What the rain does is up to those who
// stand in it.
export const showers=48
export class Weather{
   /** Seconds it will go on, how hard it rains now, and since when. */
   left=0;fall=0;age=0
   get raining(){return this.left>0}
   rain(seconds=showers){if(!this.raining)this.age=0;this.left=Math.max(this.left,seconds)}
   stop(){this.left=0}
   reset(){this.left=this.fall=0}
   step(dt:number){this.age+=dt;this.left=Math.max(0,this.left-dt);this.fall=damp(this.fall,this.raining?1:0,this.raining?1.3:.7,dt);if(this.fall<.002)this.fall=0}
}
