import {skirt} from '../camera/skirt'
import {V} from '../math'
import type {Stop} from './atlas'
import {bodyHeight} from './contact'

// Whatever is thinner than a shoulder stands in a grid of round posts: he
// slides along it, and the lens knows what it stands before. Every floor that
// is made of land and things is built upon this (Terrain, and the floors of
// the first three islands).
const key=(x:number,z:number)=>Math.floor(x*.25)*8192+Math.floor(z*.25)
const nothing:readonly Stop[]=[]
/** A body of its own that a ray can meet. */
export interface Hard{hit(from:V,way:V,far:number):unknown}
export class Posts{
   private readonly grid=new Map<number,Stop[]>()
   protected readonly goal=new V()
   protected readonly direction=new V()
   /** Things that change place, and so never live in the grid. */
   readonly loose:Stop[]=[]
   add(o:Stop){
      const r=o.radius+.6
      for(let i=Math.floor((o.x-r)*.25);i<=Math.floor((o.x+r)*.25);i++)
         for(let j=Math.floor((o.z-r)*.25);j<=Math.floor((o.z+r)*.25);j++){
            const k=i*8192+j,l=this.grid.get(k)
            if(l)l.push(o);else this.grid.set(k,[o])
         }
   }
   protected around(x:number,z:number){return this.grid.get(key(x,z))??nothing}
   /** Where he gets to who stands at `p` and wants to be at `at` (x and y of it): out of whatever stands there. With
    * `slide` whoever comes down on top of a tall post slides off, and does not jump aside. */
   protected aside(p:V,at:{x:number;y:number},slide=false){
      const push=(s:Stop)=>{
         if(s.air||p.y>s.top-.02||p.y+bodyHeight<s.bottom||(s.when&&!s.when()))return
         const cx=at.x-s.x,cz=at.y-s.z,r=s.radius+.191,l=cx*cx+cz*cz
         if(l>=r*r)return
         const d=Math.sqrt(Math.max(1.e-9,l)),q=(slide&&s.top-s.bottom>1&&p.y>s.top-.45?Math.min(r,d+.03):r)/d-1
         at.x+=q*cx;at.y+=q*cz
      }
      for(let pass=0;pass<2;pass++){
         for(const s of this.around(at.x,at.y))push(s)
         for(const s of this.loose)push(s)
      }
      return at
   }
   /** A step that `settle` has tried and may have refused. Wedged in a corner he gives up the sideways part only, or he
    * would hang in the air for as long as he pushes. */
   protected unwedged(p:V,previous:V,settle:(p:V,previous:V)=>number){
      const {goal}=this
      goal.copy(p)
      const sign=settle(p,previous)
      if(!p.equals(previous)||goal.y===previous.y)return sign
      p.set(previous.x,goal.y,previous.z)
      const less=settle(p,previous)
      // Still refused: rock above ends a jump, rock below carries him.
      return p.equals(previous)?goal.y>previous.y?-1:1:less
   }
   /** The lens keeps out of the low posts it passes. */
   skirt(lens:V,forward:V){
      const {x,y,z}=lens
      for(const o of this.around(x,z))if(o.smallProp&&y<o.top+.2&&y>o.bottom-.2&&(!o.when||o.when()))skirt(lens,forward,o.x,o.z,o.radius)
   }
   /** Does something stand between the lens and him: rock, or one of those the boom itself reaches past? */
   protected screened(lens:V,him:V,rock?:Hard){
      if(rock){
         const from=this.goal.copy(him),way=this.direction.copy(lens)
         from.y+=.95;way.sub(from)
         const far=way.length()
         if(rock.hit(from,way.divideScalar(far),far-.2))return true
      }
      const l=Math.hypot(lens.x-him.x,lens.z-him.z)
      for(let d=.5;d<l-.1;d+=.12){
         const f=d/l,x=him.x+(lens.x-him.x)*f,z=him.z+(lens.z-him.z)*f,y=him.y+.6+(lens.y-him.y-.6)*f
         for(const o of this.around(x,z))if(o.smallProp&&(o.x-x)**2+(o.z-z)**2<(o.radius*.85)**2&&y+.3<o.top&&y>o.bottom&&(!o.when||o.when()))return true
      }
      return false
   }
}
