import type {Part} from '../../src/gameplay/parts'
import {damp} from '../../src/math'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {ground} from '../stage/land'
import {bed} from '../stage/village'

// What there is to do in the village itself: the bed, and the light in the windows, which goes out when all is well.
const top=ground(bed.x,bed.n)+bed.high
export class Nod implements Part<Place>{
   private jumps=0
   constructor(readonly r:Run,readonly isle:Isle){this.reset()}
   reset(){this.isle.town.lit.value=this.r.journal.flags.has('home')?0:1;this.jumps=0}
   get onBed(){const {p}=this.r.hero,x=p.x-bed.x,z=p.z+bed.n,c=Math.cos(bed.yaw),s=Math.sin(bed.yaw);return Math.abs(x*c-z*s)<bed.wide&&Math.abs(x*s+z*c)<bed.long&&p.y>top-.2&&p.y<top+.7}
   step(){
      const {r}=this,h=r.hero
      if(!h.grounded||h.touchdown>.05||!this.onBed)return
      this.jumps=Math.min(3,this.jumps+1);h.leap('boing',[7.6,9.2,10.6][this.jumps-1]);r.cue('boing',h.p)
      if(this.jumps===3&&!r.journal.flags.has('bed')){r.journal.flags.add('bed');r.speak('They have all tried it. Nobody slept. But it is a very good bed!',3.8)}
   }
   draw(_t:number,dt:number){
      const {r,isle}=this,scene=r.trail.scene,out=r.journal.flags.has('home')||scene?.id==='finale'&&scene.age>13.4
      isle.town.lit.value=damp(isle.town.lit.value,out?0:1,1.3,dt)
   }
}
