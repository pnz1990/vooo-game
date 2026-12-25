import type {Boughs} from '../../src/gameplay/boughs'
import {roundsOf} from '../../src/gameplay/girth'
import {braziers} from '../stage/lamps'
import {skirt} from '../../src/camera/skirt'
import {bodyHeight,Contact} from '../../src/gameplay/contact'
import type {Stop} from '../../src/gameplay/atlas'
import {V} from '../../src/math'
import {ground} from '../../src/world/land'
import type {Solids} from '../../src/gameplay/solids'
import {walkable,spans} from '../stage/gardens'
import {beyond,covered,organ,relief,roomAt,skin} from '../stage/mountain'
import {holds,type Directory,type Slab} from './places'

const key=(x:number,z:number)=>Math.floor(x*.25)*8192+Math.floor(z*.25)
const noStops:Stop[]=[]

// What the camera needs to know of the rock: the ground, the slab over a
// vault, and how far inside a wall a point is. The boom feels its way in
// small steps, several times a frame, so every point of a fine lattice is
// worked out once and kept.
class Soundings{
   private readonly nx=660;private readonly nz=900;private readonly size=.2
   private readonly data=new Float32Array(this.nx*this.nz*4).fill(NaN)
   readonly at=new Float32Array(4)
   private cell(i:number,j:number){
      const k=4*(i+j*this.nx),{data}=this
      if(data[k]!==data[k]){
         const x=-66+i*this.size,n=-12+j*this.size,h=roomAt(x,n,1.2),top=skin(x,n),roofed=!!h&&covered(h,x,n,top)
         data[k]=relief(x,n)
         data[k+1]=roofed?h.ceiling(x,n):1e4
         data[k+2]=roofed?top:-1e4
         data[k+3]=roofed?h.depth(x,n):-9
      }
      return k
   }
   // Ground, lowest roof, highest skin, depth into the wall.
   read(x:number,n:number){
      const {at,data}=this,u=(x+66)/this.size,v=(n+12)/this.size,i=Math.floor(u),j=Math.floor(v)
      if(i<0||j<0||i>=this.nx-1||j>=this.nz-1){at[0]=ground(x,-n);at[1]=1e4;at[2]=-1e4;at[3]=-9;return at}
      const a=this.cell(i,j),b=this.cell(i+1,j),c=this.cell(i,j+1),d=this.cell(i+1,j+1),f=u-i,g=v-j
      at[0]=(data[a]*(1-f)+data[b]*f)*(1-g)+(data[c]*(1-f)+data[d]*f)*g
      at[1]=Math.min(data[a+1],data[b+1],data[c+1],data[d+1])
      at[2]=Math.max(data[a+2],data[b+2],data[c+2],data[d+2])
      at[3]=(data[a+3]*(1-f)+data[b+3]*f)*(1-g)+(data[c+3]*(1-f)+data[d+3]*f)*g
      return at
   }
}

// The mountain has two walkable layers: its skin, and the floors of the
// rooms cut into it. Slabs are a third, and may be moving.
export class Floor{
   private grid=new Map<number,Stop[]>()
   private direction=new V()
   private goal=new V()
   private soundings=new Soundings()
   // Pushed stones change place, so they never live in the grid.
   readonly loose:Stop[]=[]
   closed?:(x:number,n:number,y:number)=>number
   ring?:()=>{x:number;n:number;r:number}|undefined
   readonly contact?:Contact
   // The trees are planted last of all. The lens keeps out of their wood.
   boughs?:Boughs
   constructor(readonly book:Directory,readonly rock?:Solids){
      if(rock)this.contact=new Contact(rock)
      for(const s of rock?.posts??[])this.add(s)
      // Keep the boom out of the organ pipes and the paired arches.
      for(let i=0;i<23;i++){
         const a=1.29+i*.142
         this.add({x:organ.x+6.49*Math.sin(a),z:-organ.n+6.49*Math.cos(a),radius:.483,bottom:11.72,top:22.43+.363*(8-Math.abs(i-11))+1.69*Math.cos(i*.973)})
      }
      for(const x of [17.81,19.56])for(const z of [-66.36,-62.84])this.add({x,z,bottom:14.93,top:18.16,radius:.251})
      // The two handlines rise with the deck. They hold a running child
      // but a jump clears the rail. The two ends stay open.
      for(const {road,half} of spans)for(const edge of [-1,1]){
         for(let d=.1;d<road.length;d+=.21){
            const {x,y,z}=road.at(d,edge*half)
            this.add({x,z,radius:.093,bottom:y-.06,top:y+.86,smallProp:true})
         }
      }
      for(const p of book.places)if(p.kind!=='chest')for(const b of roundsOf(p))this.add(b)
      // The basket itself is iron, and nobody stands in its fire.
      for(const o of braziers)this.add({x:o.x,z:-o.n,bottom:o.y+.7*o.s,top:o.y+3.4,radius:.35*o.s,smallProp:true})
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
      return v&&v.top<=limit?v.top:walkable(x,-z,y)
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
         if(s.air||p.y>s.top-.02||p.y+bodyHeight<s.bottom||(s.when&&!s.when()))return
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
   skirt(lens:V,forward:V){
      const {x,y,z}=lens
      for(const o of this.grid.get(key(x,z))||noStops)if(o.smallProp&&y<o.top+.2&&y>o.bottom-.2&&(!o.when||o.when()))skirt(lens,forward,o.x,o.z,o.radius)
   }
   hides(lens:V,him:V){
      const l=Math.hypot(lens.x-him.x,lens.z-him.z)
      // Twigs, wreaths and beams that the boom itself reaches past.
      if(this.rock){const from=this.goal.copy(him),way=this.direction.copy(lens);from.y+=.95;way.sub(from);const far=way.length();if(this.rock.hit(from,way.divideScalar(far),far-.2))return true}
      for(let d=.5;d<l-.1;d+=.12){
         const f=d/l,x=him.x+(lens.x-him.x)*f,z=him.z+(lens.z-him.z)*f,y=him.y+.6+(lens.y-him.y-.6)*f
         for(const o of this.grid.get(key(x,z))||noStops)if(o.smallProp&&(o.x-x)**2+(o.z-z)**2<(o.radius*.85)**2&&y+.3<o.top&&y>o.bottom&&(!o.when||o.when()))return true
      }
      return false
   }
   cameraDistance(origin:V,arm:V){
      const max=arm.length(),ray=this.direction.copy(arm).normalize()
      let length=this.rock?.arm(origin,ray,max)??max
      if(this.boughs)length=this.boughs.arm(origin,ray,length)
      for(let step=.28;step<length+.134;step+=.131){
         const x=origin.x+step*ray.x,y=origin.y+step*ray.y,z=origin.z+step*ray.z
         const [floor,low,top,deep]=this.soundings.read(x,-z)
         if(top>low&&y<top+.162&&y>low-.126)return Math.max(.09,step-.19)
         // Columns line the walls of a room. Keep out from between them.
         if(y<walkable(x,-z,floor)+.214||step>1.1&&deep>-.24&&y<low)return Math.max(.09,step-.19)
         if(x>17.44&&x<20.01&&y>18.11&&y<19.56&&z> -66.36&&z< -62.84)return Math.max(.09,step-.168)
         for(const o of this.grid.get(key(x,z))||noStops){
            if(o.smallProp||(o.top-o.bottom<1.74&&y>o.top-.22))continue
            if(y>o.top+.13||y<o.bottom-.11||(o.when&&!o.when()))continue
            if((o.x-x)**2+(o.z-z)**2<(o.radius+.179)**2)return Math.max(.09,step-.174)
         }
         for(const s of this.book.slabs)if(y<s.y+.19&&y>s.y-.7&&holds(s,x,-z,.11))return Math.max(.09,step-.19)
      }
      return Math.max(.072,length)
   }
}
