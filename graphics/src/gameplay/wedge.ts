import {V} from '../math'

interface Walker{p:V;last:V;safe:V;yaw:number;pace:number;grounded:boolean;set(at:V,yaw?:number):void}
interface Pushed{east:number;north:number;jump:boolean}
// Rocks and roots can close on him like a chimney. If he tries for a second
// and cannot move at all, he is put back on the last ground he walked over.
export class Wedge{
   private held=0
   private loose=new V()
   private walked=false
   constructor(private readonly hero:Walker,private readonly depth:(p:V)=>number,private readonly cue:(at:V)=>void){}
   reset(){this.held=0;this.walked=false}
   step(input:Pushed,dt:number,busy:boolean){
      const h=this.hero,still=h.p.distanceToSquared(h.last)<=1e-7
      if(!busy&&!still&&h.grounded&&h.pace>1.4&&this.depth(h.p)<.001){this.loose.copy(h.p);this.walked=true}
      if(busy||!still||this.depth(h.p)<.0015){this.held=0;return false}
      if(input.jump||Math.hypot(input.east,input.north)>.3)this.held+=dt
      if(this.held<1)return false
      this.held=0
      h.set((this.walked?this.loose:h.safe).clone(),h.yaw)
      this.walked=false
      this.cue(h.p)
      return true
   }
}
