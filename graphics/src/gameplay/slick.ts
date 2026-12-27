import type {Sfx} from '../../../src/audio/audio'
import type {V} from '../math'

/** A place where feet find no hold: oil, ice, syrup, glazed sugar. He keeps the way he was going until he is off it,
 * unless he wears the Grip Soles. */
export interface Slick{x:number;n:number;y:number;r:number;long?:number;turn?:number;depth?:number}
interface Slider{
   readonly hero:{p:V;grounded:boolean;slick:number;pace:number}
   readonly gifts:{has(gift:string):boolean}
   readonly trail:{once(id:string,text:string,time?:number):void}
   cue(kind:Sfx,at:V):void
}
/** How deep inside he is: 0 at the rim, 1 in the middle. */
export function upon(o:Slick,x:number,n:number){
   const {turn=0,r,long=1}=o,dx=x-o.x,dn=n-o.n,c=Math.cos(turn),s=Math.sin(turn)
   return 1-Math.hypot((dx*c+dn*s)/(r*long),(dn*c-dx*s)/r)
}
export class Slicks{
   // How long he has been sliding, for whoever draws his arms.
   age=9
   private on=false
   constructor(private readonly r:Slider,readonly list:readonly Slick[],private readonly words:{first:string;held:string}){}
   /** Before he takes his step. */
   step(dt:number){
      const {r}=this,h=r.hero;let deep=0
      this.age+=dt
      if(h.grounded)for(const o of this.list)if(Math.abs(h.p.y-o.y)<(o.depth??.35))deep=Math.max(deep,upon(o,h.p.x,-h.p.z))
      const grip=r.gifts.has('soles'),was=this.on
      this.on=deep>.04
      h.slick=this.on&&!grip?Math.min(1,.55+deep*3):h.grounded?0:h.slick
      if(!this.on)return
      if(grip){if(!was)r.trail.once('gripped',this.words.held,3.6);return}
      if(h.pace>.8)this.age=0
      if(!was&&h.pace>1.6){r.cue('slip',h.p);r.trail.once('slick',this.words.first,4.6)}
   }
}
