import {skirt} from '../camera/skirt'
import type {Player} from './player'
import {V,clamp} from '../math'
import type {Boughs} from './boughs'
import {bodyHeight,Contact} from './contact'
import {roundsOf,type Thing} from './girth'
import type {Matter,Mover} from './matter'
import type {Item,Stop} from './atlas'

// The floor of an island that is one land with things on it. The land gives a
// height for every point, everything else is asked for its own triangles. Only
// what is thinner than a shoulder, and what all islands share, stands in a
// grid of round posts.
const key=(x:number,z:number)=>Math.floor(x*.25)*8192+Math.floor(z*.25)
const nothing:Stop[]=[]
export interface Lay{
   /** `y` is from where one asks: whoever is in a room under the hill gets its floor. */
   at(x:number,n:number,y?:number):number
}
export interface Book<P>{items:Item[];places:P[];named:Map<string,P>;get(id:string):P}
export interface Bounds{
   /** Above zero outside of where he may go, and the more the further out. */
   beyond?(x:number,n:number,y:number):number
   /** How steep a slope he walks up: height gained in one step of 12 cm. */
   step?:number
}
export class Terrain<P extends Thing>{
   private readonly grid=new Map<number,Stop[]>()
   private readonly goal=new V()
   private readonly direction=new V()
   /** Things that change place, and so never live in the grid. */
   readonly loose:Stop[]=[]
   readonly contact:Contact
   readonly rock:Matter
   boughs?:Boughs
   /** What he stands on, if it moves. */
   stood?:Mover
   /** Room that only opens for a scene or a fight. */
   ring?:()=>{x:number;n:number;r:number}|undefined
   constructor(readonly book:Book<P>,readonly lay:Lay,readonly matter:Matter,readonly bounds:Bounds={}){
      this.rock=matter
      this.contact=new Contact(matter)
      for(const s of matter.posts)this.add(s)
      for(const p of book.places)if(p.kind!=='chest')for(const b of roundsOf(p))this.add(b)
   }
   lensOnly(b:Boughs){this.boughs=b;for(const s of b.hung)this.add(s)}
   add(o:Stop){
      const r=o.radius+.6
      for(let i=Math.floor((o.x-r)*.25);i<=Math.floor((o.x+r)*.25);i++)
         for(let j=Math.floor((o.z-r)*.25);j<=Math.floor((o.z+r)*.25);j++){
            const k=i*8192+j
            if(!this.grid.has(k))this.grid.set(k,[])
            this.grid.get(k)!.push(o)
         }
   }
   /** A chest knocks against whoever runs into it, and more so once it is open. */
   chest(o:P,open:()=>boolean){for(const b of roundsOf(o))this.add(b.opened?{...b,when:open}:b)}
   land(x:number,z:number,limit?:number){return this.lay.at(x,-z,limit)}
   surface(x:number,z:number,limit=Infinity){
      const y=this.lay.at(x,-z,limit)
      return this.matter.support(x,z,y,Math.min(120,Number.isFinite(limit)?limit:y+60))
   }
   /** Called once a step, before he moves: whatever he stands on takes him along. */
   ride(h:Player){
      for(const m of this.matter.movers)m.place()
      const m=this.stood
      if(!m||!m.on||m.still)return
      const from=this.goal.copy(h.p),turn=m.carry(h.p)
      h.yaw+=turn
      // It never pushes him through a wall.
      const before=from.clone()
      if(this.contact.penetration(h.p)>.05){this.contact.solve(h.p,before);if(this.contact.penetration(h.p)>.05)h.p.copy(before)}
   }
   /** And once after he has moved. */
   settle(h:Player){
      this.stood=h.grounded?this.matter.under(h.p):undefined
      if(this.stood)this.stood.stood++
   }
   /** Note a place to come back to: level, wide enough, and not about to leave. */
   haven(p:V,safe:V,dry=.05){
      if(this.stood||p.y<dry)return false
      for(const [x,z] of [[.55,0],[-.55,0],[0,.55],[0,-.55]] as const)if(Math.abs(this.surface(p.x+x,p.z+z,p.y+.5)-p.y)>.36)return false
      safe.copy(p)
      return true
   }
   resolve(p:V,previous:V){
      const {goal}=this
      goal.copy(p)
      const sign=this.press(p,previous)
      if(!p.equals(previous)||goal.y===previous.y)return sign
      // Wedged in a corner, the whole step was refused. Give up the sideways
      // part only, or he would hang in the air for as long as he pushes.
      p.set(previous.x,goal.y,previous.z)
      const less=this.press(p,previous)
      return p.equals(previous)?goal.y>previous.y?-1:1:less
   }
   private press(p:V,previous:V){
      const {contact,bounds}=this,sign=contact.solve(p,previous)
      if(bounds.beyond&&bounds.beyond(p.x,-p.z,p.y)>Math.max(0,bounds.beyond(previous.x,-previous.z,previous.y))+1e-6){p.copy(previous);return 0}
      const y=this.lay.at(p.x,-p.z,p.y)
      if(y>p.y+.0001){
         if(y-p.y>.195){p.copy(previous);return 0}
         p.y=y
         if(contact.penetration(p)>.003){p.copy(previous);return 0}
         return sign<0?-1:1
      }
      return sign
   }
   move(p:V,dx:number,dz:number){
      const {x,z}=p,{bounds,lay}=this
      let u=x+dx,v=z+dz
      const push=(s:Stop)=>{
         if(s.air||p.y>s.top-.02||p.y+bodyHeight<s.bottom||(s.when&&!s.when()))return
         const cx=u-s.x,cz=v-s.z,r=s.radius+.191,l=cx*cx+cz*cz
         if(l>=r*r)return
         const q=r/Math.sqrt(Math.max(1.e-9,l))-1
         u+=q*cx;v+=q*cz
      }
      for(let pass=0;pass<2;pass++){
         for(const s of this.grid.get(key(u,v))||nothing)push(s)
         for(const s of this.loose)push(s)
      }
      const ring=this.ring?.()
      if(ring){const a=u-ring.x,b=v+ring.n,d=Math.hypot(a,b);if(d>ring.r){u=ring.x+a*ring.r/d;v=-ring.n+b*ring.r/d}}
      const step=bounds.step??.121,out=Math.max(0,bounds.beyond?.(x,-z,p.y)??0),fx=Math.sign(u-x),fz=Math.sign(v-z)
      const pass=(a:number,b:number,up:number,edge=false)=>!(edge&&bounds.beyond&&bounds.beyond(a,-b,p.y)>out+1e-6)&&lay.at(a,-b,p.y)<=p.y+up
      if(pass(u,z,step,true)&&pass(u+fx*.171,z,.287))p.x=u
      if(pass(p.x,v,step,true)&&pass(p.x,v+fz*.171,.287))p.z=v
   }
   // ------------------------------------------------------------ for the lens
   skirt(lens:V,forward:V){
      const {x,y,z}=lens
      for(const o of this.grid.get(key(x,z))||nothing)if(o.smallProp&&y<o.top+.2&&y>o.bottom-.2&&(!o.when||o.when()))skirt(lens,forward,o.x,o.z,o.radius)
   }
   hides(lens:V,him:V){
      const from=this.goal.copy(him),way=this.direction.copy(lens)
      from.y+=.95;way.sub(from)
      const far=way.length()
      if(this.matter.hit(from,way.divideScalar(far),far-.2))return true
      const l=Math.hypot(lens.x-him.x,lens.z-him.z)
      for(let d=.5;d<l-.1;d+=.12){
         const f=d/l,x=him.x+(lens.x-him.x)*f,z=him.z+(lens.z-him.z)*f,y=him.y+.6+(lens.y-him.y-.6)*f
         for(const o of this.grid.get(key(x,z))||nothing)if(o.smallProp&&(o.x-x)**2+(o.z-z)**2<(o.radius*.85)**2&&y+.3<o.top&&y>o.bottom&&(!o.when||o.when()))return true
      }
      return false
   }
   cameraDistance(origin:V,arm:V){
      const max=arm.length(),ray=this.direction.copy(arm).normalize(),{lay}=this
      let length=this.matter.arm(origin,ray,max)
      if(this.boughs)length=this.boughs.arm(origin,ray,length)
      for(let step=.28;step<length+.134;step+=.131){
         const x=origin.x+step*ray.x,y=origin.y+step*ray.y,z=origin.z+step*ray.z
         if(y<lay.at(x,-z,y)+.214)return Math.max(.09,step-.19)
         for(const o of this.grid.get(key(x,z))||nothing){
            // Among leaves he walks through, the boom begins inside of them.
            if(o.smallProp||(o.air&&step<1.2)||(o.top-o.bottom<1.74&&y>o.top-.22)||y>o.top+.13||y<o.bottom-.11||(o.when&&!o.when()))continue
            if((o.x-x)**2+(o.z-z)**2<(o.radius+.179)**2)return Math.max(.09,step-.174)
         }
      }
      return clamp(length,.072,max)
   }
}
