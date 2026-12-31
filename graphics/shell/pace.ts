// Sixty pictures a second and no more, however fast the screen is: a pad cannot tell the difference, and the fans can.
// Screens beat at 60, 75, 120, 144 or 165 a second. A picture is due every sixtieth of one, and is painted at the beat
// that comes next, so that over a second it is sixty on all of them. One that beats about sixty times itself, or less,
// is never made to wait: nobody shall see one picture left out every few seconds because it runs a hair too fast.
const each=1000/60,early=2
export class Pace{
   private last=-Infinity
   private due=-Infinity
   /** Is it time for the next one? Asked at every beat, with the time it is given in milliseconds. */
   ready(now:number){
      if(now-this.last<15&&now<this.due-early)return false
      const behind=now-this.due
      this.last=now
      this.due=Math.min(now+each+early,Math.abs(behind)<each?this.due+each:now+each)
      return true
   }
}
