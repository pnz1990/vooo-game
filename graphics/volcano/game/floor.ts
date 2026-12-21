import {bodyHeight,Contact} from '../../berry/game/contact'
import type {Stop} from '../../berry/game/floor'
import {V} from '../../src/math'
import {ground} from '../../src/world/land'
import type {Solids} from '../../src/world/solids'
import {beyond,covered,roomAt,skin} from '../stage/mountain'
import {holds,type Directory,type Slab} from './places'

const key=(x:number,z:number)=>Math.floor(x*.25)*8192+Math.floor(z*.25)
const noStops:Stop[]=[]

// The mountain has two walkable layers: its skin, and the floors of the
// rooms cut into it. Slabs are a third, and may be moving.
export class Floor{
   private grid=new Map<number,Stop[]>()
   private direction=new V()
   private goal=new V()
   // Pushed stones change place, so they never live in the grid.
   readonly loose:Stop[]=[]
   closed?:(x:number,n:number,y:number)=>number
   ring?:()=>{x:number;n:number;r:number}|undefined
   readonly contact?:Contact
   constructor(readonly book:Directory,readonly rock?:Solids){
      if(rock)this.contact=new Contact(rock)
      for(const p of book.places)if(p.kind==='sign'||p.kind==='lantern'){
         const {x,y,z}=p.at
         this.add({x,z,smallProp:true,radius:p.kind==='sign'?.15:.225,bottom:y-.12,top:y+1.34})
      }
   }
   add(o:Stop){
      const r=o.radius+.6
      for(let i=Math.floor((o.x-r)*.25);i<=Math.floor((o.x+r)*.25);i++)
         for(let j=Math.floor((o.z-r)*.25);j<=Math.floor((o.z+r)*.25);j++){
            const k=i*8192+j
            if(!this.grid.has(k))this.grid.set(k,[])
            this.grid.get(k)!.push(o)
         }
   }
   // Height of the vault over a point below the skin.
   private vault(x:number,z:number){
      const h=roomAt(x,-z,.7)
      if(!h)return
      const top=skin(x,-z)
      return covered(h,x,-z,top)?{low:h.ceiling(x,-z),top}:undefined
   }
   ceiling(x:number,z:number,y:number){
      const v=this.vault(x,z)
      return v&&y<v.top-.41?v.low:Infinity
   }
   land(x:number,z:number,limit=Infinity){
      const y=ground(x,z),v=this.vault(x,z)
      return v&&v.top<=limit?v.top:y
   }
   under(x:number,z:number,limit:number,reach=.06):Slab|undefined{
      let best:Slab|undefined
      for(const s of this.book.slabs)if(s.y<=limit+reach&&(!best||s.y>best.y)&&holds(s,x,-z))best=s
      return best
   }
   surface(x:number,z:number,limit=Infinity){
      let y=this.land(x,z,limit)
      if(this.rock)y=this.rock.support(x,z,y,Math.min(70,limit))
      for(const s of this.book.slabs)if(s.y>y&&s.y<limit&&holds(s,x,-z))y=s.y
      return y
   }
   resolve(p:V,previous:V){
      if(!this.contact)return 0
      const {goal}=this
      goal.copy(p)
      const sign=this.settle(p,previous)
      if(!p.equals(previous)||goal.y===previous.y)return sign
      // Wedged in a corner, the whole step was refused. Give up the sideways
      // part only, or he would hang in the air for as long as he pushes.
      p.set(previous.x,goal.y,previous.z)
      const less=this.settle(p,previous)
      // Still refused: rock above ends a jump, rock below carries him.
      return p.equals(previous)?goal.y>previous.y?-1:1:less
   }
   private settle(p:V,previous:V){
      const contact=this.contact!,sign=contact.solve(p,previous)
      // Rock may squeeze him along a wall, but never past the rope.
      if(this.closed&&this.closed(p.x,-p.z,p.y)>Math.max(0,this.closed(previous.x,-previous.z,previous.y))+1e-6){p.copy(previous);return 0}
      const y=this.land(p.x,p.z,p.y+.142)
      if(y>p.y+.0001){
         if(y-p.y>.195){p.copy(previous);return 0}
         p.y=y
         if(contact.penetration(p)>.003){p.copy(previous);return 0}
         // Under a low ledge the jump ends at the ledge, not on the ground.
         return sign<0?-1:1
      }
      return sign
   }
   move(p:V,dx:number,dz:number){
      const x=p.x,z=p.z
      let u=x+dx,v=z+dz
      const push=(s:Stop)=>{
         if(p.y>s.top-.02||p.y+bodyHeight<s.bottom||(s.when&&!s.when()))return
         const cx=u-s.x,cz=v-s.z,r=s.radius+.191,l=cx*cx+cz*cz
         if(l>=r*r)return
         const q=r/Math.sqrt(Math.max(1.e-9,l))-1
         u+=q*cx;v+=q*cz
      }
      for(let pass=0;pass<2;pass++){
         for(const s of this.grid.get(key(u,v))||noStops)push(s)
         for(const s of this.loose)push(s)
      }
      const ring=this.ring?.()
      if(ring){
         const a=u-ring.x,b=v+ring.n,d=Math.hypot(a,b)
         if(d>ring.r){u=ring.x+a*ring.r/d;v=-ring.n+b*ring.r/d}
      }
      const step=.121,out=Math.max(0,beyond(x,-z)),shut=Math.max(0,this.closed?.(x,-z,p.y)??0)
      const fx=Math.sign(u-x),fz=Math.sign(v-z)
      const pass=(a:number,b:number,up:number,edge=false)=>{
         if(edge&&(beyond(a,-b)>out+1e-6||(this.closed?.(a,-b,p.y)??0)>shut+1e-6))return false
         const roof=this.vault(a,b)
         if(roof&&p.y<roof.top-.41&&p.y+1.186>roof.low)return false
         // A falling body slides down the side of a column.
         return this.land(a,b,p.y+.48)<=p.y+up
      }
      if(pass(u,z,step,true)&&pass(u+fx*.171,z,.287))p.x=u
      if(pass(p.x,v,step,true)&&pass(p.x,v+fz*.171,.287))p.z=v
   }
   cameraDistance(origin:V,arm:V){
      const max=arm.length(),ray=this.direction.copy(arm).normalize()
      const length=this.rock?.arm(origin,ray,max)??max
      for(let step=.28;step<length+.134;step+=.131){
         const x=origin.x+step*ray.x,y=origin.y+step*ray.y,z=origin.z+step*ray.z
         const cap=this.vault(x,z)
         if(cap&&y<cap.top+.162&&y>cap.low-.126)return Math.max(.45,step-.19)
         if(y<ground(x,z)+.214)return Math.max(.45,step-.19)
         for(const o of this.grid.get(key(x,z))||noStops){
            if(o.smallProp||(o.top-o.bottom<1.74&&y>o.top-.22))continue
            if(y>o.top+.13||y<o.bottom-.11||(o.when&&!o.when()))continue
            if((o.x-x)**2+(o.z-z)**2<(o.radius+.179)**2)return Math.max(.48,step-.174)
         }
         for(const s of this.book.slabs)if(y<s.y+.19&&y>s.y-.7&&holds(s,x,-z,.11))return Math.max(.48,step-.19)
      }
      return Math.max(.072,length)
   }
}
