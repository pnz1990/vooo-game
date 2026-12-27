import {Group} from 'three'
import {V,noise,smooth,at} from '../math'
import {Course,sample} from '../environment/course'
import {bridge,bridgeHeight,type Span} from '../environment/span'
import type {Trunk} from '../environment/trees'
import type {WaterProfile} from '../environment/water'
import type {Cascade} from '../environment/waterfall'
import type {LightingProfile} from '../render/lighting'
import {Solids} from '../gameplay/solids'
import {Contact,bodyRadius,bodyHeight} from '../gameplay/contact'
import type {Support} from '../gameplay/player'
import type {Deck} from '../gameplay/platforms'
import type {FollowSettings} from '../camera/follow'

export type Knot=[east:number,north:number,height:number]
export type Place=[east:number,north:number]
export type Bank=[east:number,north:number,eastRadius:number,northRadius:number,height:number,relief?:number]
export type Tree=[east:number,north:number,size:number,blossom?:number]
export type Crag=[east:number,north:number,centre:number,width:number,height:number,depth:number]
export interface Plan{
   id:string
   title:string
   seed:number
   hour:number
   spawn:Place
   heading:number
   path:Knot[]
   pathWidth:number
   banks:Bank[]
   bridges:{knots:Knot[];half:number;trestles:boolean}[]
   trees:Tree[]
   rocks:Crag[]
   sea?:WaterProfile
   waterfall?:Cascade
   light?:LightingProfile
   camera?:Omit<FollowSettings,'routes'>
   /** Optional tint of the five flower varieties in the meadow. */
   flowers?:readonly [number,number,number,number,number]
}

export interface Landing extends Deck {y0:number;y1:number}
const contains=(d:Deck,x:number,n:number)=>x>=d.x0&&x<=d.x1&&n>=d.n0&&n<=d.n1

/** Raised banks have a quiet walkable centre and a rougher perimeter. The
 * exact same heights feed soil, footsteps, grass roots and camera clearance.
 * Both a map and its simulation can be built without a renderer. */
export class Coast implements Support{
   readonly rock=new Solids(new Group())
   readonly contact=new Contact(this.rock)
   readonly posts:Trunk[]=[]
   readonly decks:Landing[]=[]
   readonly path:Course
   readonly spans:Span[]
   private readonly tangent=sample()
   private readonly ray=new V()

   constructor(readonly plan:Plan){
      if(plan.path.length<2||!(plan.pathWidth>0)||!plan.banks.length)throw new Error('Provide a path and at least one bank')
      for(const [,,w,d] of plan.banks)if(!(w>0&&d>0))throw new Error('A bank needs positive radii')
      this.path=new Course(plan.path)
      this.spans=plan.bridges.map(b=>bridge(b.knots,b.half,b.trestles))
      for(const {road,half} of this.spans){
         const count=Math.ceil(road.length/2.45)
         for(let i=0;i<=count;i++)for(const side of [-1,1]){
            const p=road.at(i*road.length/count,side*half)
            this.posts.push({x:p.x,z:p.z,bottom:p.y-.3,top:p.y+1.04,radius:.108})
         }
      }
      if(this.height(...plan.spawn)<.25)throw new Error('Place the entrance on dry land')
   }
   height=(x:number,n:number)=>{
      const seed=this.plan.seed%4093
      let y=-3.4
      const ripple=noise(.24*x,.23*n+seed)-.5
      const rim=.12*(noise(x*.33+seed,n*.29)-.5)+.145*(noise(.14*x,.11*n)-.5)
      for(const [cx,cn,w,d,top,relief=.35] of this.plan.banks){
         const u=(x-cx)/w,v=(n-cn)/d,q=u*u+v*v
         if(q>2.32)continue
         const r=Math.sqrt(q)+rim
         const wind=relief*smooth(.16,.82,r)*(noise(.39*x+seed,n*.11)+.53*ripple-.48)
         y=Math.max(y,top+wind-(top+3.4)*smooth(.72,1.26,r))
      }
      return y
   }
   trail(x:number,n:number){return this.path.near(x,n,this.tangent).distance-this.plan.pathWidth}
   place([x,n]:Place){return at(x,n,this.height(x,n))}
   land(x:number,z:number,limit=Infinity){
      const n=-z,span=bridgeHeight(this.spans,x,n)
      let y=this.height(x,n)
      if(span<=limit)y=Math.max(y,span)
      for(const d of this.decks)if(d.y1<=limit&&contains(d,x,n))y=Math.max(y,d.y1)
      return y
   }
   surface(x:number,z:number,limit=Infinity){return this.rock.support(x,z,this.land(x,z,limit),limit===Infinity?100:limit)}
   ceiling(x:number,z:number,y:number){
      let low=Infinity
      for(const d of this.decks)if(d.y0>y+.15&&contains(d,x,-z))low=Math.min(low,d.y0)
      return low
   }
   move(p:V,dx:number,dz:number){
      if(this.height(p.x+dx,-p.z-dz)<=p.y+.125){p.x+=dx;p.z+=dz}
      else if(this.height(p.x+dx,-p.z)<=p.y+.125)p.x+=dx
      else if(this.height(p.x,-p.z-dz)<=p.y+.125)p.z+=dz
      // Slide around trunks and pillars. Keep an upright capsule well below
      // the branches, even if the crown is moving in the wind.
      for(const post of this.posts){
         const r=post.radius+bodyRadius
         if(Math.abs(p.x-post.x)>r||Math.abs(p.z-post.z)>r||p.y>post.top||p.y+bodyHeight<post.bottom)continue
         const a=p.x-post.x,b=p.z-post.z,d=Math.hypot(a,b)
         if(d>=r)continue
         if(d<.00001)p.x+=r
         else{p.x=post.x+a*r/d;p.z=post.z+b*r/d}
      }
      for(const {road,half} of this.spans){
         const s=road.near(p.x,-p.z,this.tangent),k=half-.22
         if(s.station<.08||s.station>road.length-.08||p.y<s.y-.17||p.y>s.y+.8||s.distance<=k||s.distance>half+.17)continue
         const f=k/s.distance
         p.x=s.x+(p.x-s.x)*f;p.z=-s.n+(p.z+s.n)*f
      }
   }
   resolve(p:V,last:V){return this.contact.solve(p,last)}
   cameraDistance(origin:V,arm:V){
      const ray=this.ray.copy(arm).normalize(),length=this.rock.arm(origin,ray,arm.length())
      for(let d=.24;d<length+.12;d+=.15){
         const x=origin.x+d*ray.x,y=origin.y+d*ray.y,z=origin.z+d*ray.z
         if(y<Math.max(0,this.height(x,-z))+.196)return Math.max(.4,d-.21)
         for(const deck of this.decks)if(y>deck.y0-.13&&y<deck.y1+.19&&contains(deck,x,-z))return Math.max(.4,d-.21)
         for(const o of this.posts){
            if(o.top-o.bottom<1.45||Math.abs(x-o.x)>o.radius+.17||y>o.top+.09||y<o.bottom-.13)continue
            if((x-o.x)**2+(z-o.z)**2<(o.radius+.17)**2)return Math.max(.44,d-.18)
         }
      }
      return length
   }
}
