import {V} from '../math'

// The Echo Song. A call goes out from where he stands, as fast as one can follow it with one's eyes, and whatever is
// hidden answers when it has come by. A part asks `since(at)`: so many seconds ago it was there.
export const quick=26,carriesFar=78,answers=14
export class Echo{
   readonly at=new V()
   /** Since he called. */
   age=99
   call(at:V){this.at.copy(at);this.at.y+=1;this.age=0}
   reset(){this.age=99}
   step(dt:number){this.age+=dt}
   /** How far it has got. */
   get reach(){return Math.min(carriesFar,this.age*quick)}
   get out(){return this.age*quick<carriesFar+6}
   /** Seconds since it came by there, or nothing if it has not, or never will. */
   since(p:V){const far=this.at.distanceTo(p),s=this.age-far/quick;return far>carriesFar||s<0||s>answers?undefined:s}
   /** How plainly one sees now what has answered there: quickly there, and slowly gone. */
   shows(p:V){const s=this.since(p);return s===undefined?0:Math.min(1,s*5)*Math.min(1,(answers-s)*.5)}
}
