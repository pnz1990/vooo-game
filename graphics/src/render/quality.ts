import {islandLook,renderScale} from './style'

// Budget for 60 presentations per second, even on a faster display. A
// single shader compile, tab wake or resize is not evidence of a slow GPU.
const budget=1/60
// Of what is painted anew in every picture the eye can miss more than half, since many pictures make the one it sees.
// It goes down and up by twentieths of the canvas.
const floor=.5,step=.05
// What this device kept up with the last time, so that it need not be found out again on every island, stutter by stutter.
const store='vooo.sharp.v1'
/** A phone or a tablet, played with the fingers. It always gets the light picture, so there is nothing to choose there. */
export const handheld=globalThis.matchMedia?.('(hover: none) and (pointer: coarse)').matches??false
export const light=3
/** How much of the canvas is painted anew every time. A phone may do with less than the light picture, never with more. */
export const paintedAt=(quality:number,auto:number,phone=handheld)=>phone?Math.min(renderScale(light,auto),auto):renderScale(quality,auto)
/** The largest picture there is on this kind of device. */
const most=(phone=handheld)=>paintedAt(1,islandLook.scale,phone)
/** Does this picture look for its own size? */
export const seeks=(quality:number,phone=handheld)=>phone||quality===0
/** How large the first picture is painted. Whoever plays with a finger holds a screen with very small dots and a small card. */
export function wonted(finger=handheld){
   let last=0
   try{last=+(localStorage.getItem(store)??0)}catch{ /* a private window finds out by itself */ }
   return last>=floor&&last<=most(finger)?last:most(finger)
}
export const settledOn=(scale:number)=>{try{localStorage.setItem(store,String(Math.round(scale*100)/100))}catch{ /* found out again next time */ }}

/** The card has given up: from now on it is asked for less. */
export const gentler=(least:boolean)=>settledOn(least?floor:Math.max(floor,wonted()-.2))

export class FrameBudget{
   private settle=2
   private length=0
   private sum=0
   private late=0
   private veryLate=0
   private clean=0
   private retry=4
   private trial=0
   private work=0
   constructor(public scale:number=most(),private readonly most_=most()){}
   private clear(){
      this.length=this.sum=this.late=this.veryLate=0
   }
   resume(){
      this.clear()
      this.settle=2
   }
   private resize(next:number){
      this.scale=Math.min(this.most_,Math.max(floor,next))
      this.clean=0
      this.resume()
      return true
   }
   // How long the script took over the picture that is on its way. A frame
   // that is late because of it would be just as late with fewer pixels.
   busy(milliseconds:number){this.work=milliseconds*.001}
   sample(seconds:number){
      if(!Number.isFinite(seconds)||seconds<=0)return false
      if(this.settle>0){this.settle--;return false}
      const dt=Math.min(.12,seconds),{work}=this
      this.work=0
      if(dt>budget+.0016&&work>budget*.72&&work>dt*.6)return false
      this.length++
      this.sum+=dt
      if(dt>budget+.0016)this.late++
      if(dt>budget*1.8)this.veryLate++
      this.trial=Math.max(0,this.trial-dt)
      // A 4K display on integrated graphics can take seconds just to
      // produce a few frames. Count late frames, including very long ones.
      const urgent=this.veryLate>=4&&this.length<=7
      const slow=this.length>=12&&this.late>this.length*.42
      const average=this.sum/this.length
      const loaded=this.length>=36&&this.late>=3&&average>budget*1.035
      if(urgent||slow||loaded){
         this.clean=0
         if(this.trial>0){
            // A trial step just failed. Give the same view time to
            // change before requesting that size again.
            this.retry=Math.min(90,this.retry*3)
            this.trial=0
         }
         this.clear()
         if(this.scale<=floor)return false
         const factor=Math.sqrt(budget/Math.max(average,budget))
         const desired=this.scale*Math.max(.61,Math.min(.944,.977*factor))
         return this.resize(Math.floor(desired/step+.001)*step)
      }
      if(this.length<36)return false
      // Do not chase tiny variations in the 16.67 ms VSync interval.
      if(this.late<=1&&average<budget+.00037){
         this.clean+=this.sum
      }else this.clean=0
      this.clear()
      if(this.scale>=this.most_||this.clean<this.retry)return false
      this.trial=2.35
      return this.resize(Math.floor(this.scale/step+1.001)*step)
   }
}
