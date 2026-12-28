import {damp} from '../math'

// The Summit Song: the wind lies down, wherever one is, and gets up again after a while.
export const lull=40
// The Rain Song. Wherever it is played a cloud comes, and it rains for a while. What the rain does is up to those who
// stand in it.
export const showers=48
export class Weather{
   /** Seconds it will go on, how hard it rains now, and since when. */
   left=0;fall=0;age=0
   get raining(){return this.left>0}
   rain(seconds=showers){if(!this.raining)this.age=0;this.left=Math.max(this.left,seconds)}
   stop(){this.left=0}
   /** Seconds of stillness left, and how still it is. */
   still=0;calm=0
   hush(seconds=lull){this.still=Math.max(this.still,seconds)}
   reset(){this.left=this.fall=this.still=this.calm=0}
   step(dt:number){this.age+=dt;this.left=Math.max(0,this.left-dt);this.fall=damp(this.fall,this.raining?1:0,this.raining?1.3:.7,dt);if(this.fall<.002)this.fall=0
      this.still=Math.max(0,this.still-dt);this.calm=damp(this.calm,this.still>0?1:0,this.still>0?1.6:.8,dt);if(this.calm<.002)this.calm=0}
}
