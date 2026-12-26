import type {Boughs} from '../../src/gameplay/boughs'
import {skirt} from '../../src/camera/skirt'
import {bodyHeight,Contact} from '../../src/gameplay/contact'
import {roundsOf} from '../../src/gameplay/girth'
import { V, clamp, smooth, mix } from '../../src/math'
import {janRing,songGate} from '../stage/royal'
import {limbs,limbWidth} from '../stage/canopy'
import {roof,vaultCeiling} from '../stage/hill'
import { ground,pathAt } from '../../src/world/land'
import type {Stop} from '../../src/gameplay/atlas'
import type {Obstacle} from '../../src/world/basin'
import type { Solids } from '../../src/world/solids'
import { heightAt,holds,type Directory } from './places'

const key=(x:number,z:number)=>Math.floor(x*.25)*8192+Math.floor(z*.25)
const noStops:Stop[]=[]

// The drawing, movement and feet use the same terrain function. A shelf
// contributes only if the feet were above it. This permits walking under it.
export class Floor {
  private grid=new Map<number,Stop[]>()
  private direction=new V()
  private goal=new V()
  progress?:()=>number
  thornsClosed?:()=>boolean
  gardenClosed?:()=>boolean
  songClosed?:()=>boolean
  inRing?:()=>boolean
  readonly contact?:Contact
  constructor(readonly book:Directory,readonly rock?:Solids,scenery:Obstacle[]=[],readonly boughs?:Boughs){
    if(rock)this.contact=new Contact(rock)
    for(const s of scenery)if(!rock||!s.meshed)this.add(s)
    for(const p of book.places)if(p.kind!=='chest')for(const b of roundsOf(p))this.add(b)
    for(const s of boughs?.hung??[])this.add(s)
  }
  add(o:Stop){
     const r=o.radius+.6
     for(let i=Math.floor((o.x-r)*.25);i<=Math.floor((o.x+r)*.25);i++){
        for(let j=Math.floor((o.z-r)*.25);j<=Math.floor((o.z+r)*.25);j++){
           const k=i*8192+j
           if(!this.grid.has(k))this.grid.set(k,[])
           this.grid.get(k)!.push(o)
        }
     }
  }
  ceiling(x:number,z:number,y:number){
     const roofTop=roof(x,-z)
     if(y>=roofTop-.411)return Infinity
     return vaultCeiling(x,-z)
  }
  land(x:number,z:number,limit=Infinity){
     const s=roof(x,-z)
     return Math.max(ground(x,z),s<=limit?s:-Infinity)
  }
  surface(x:number,z:number,limit=Infinity){
     let y=this.land(x,z,limit)
     if(this.rock)y=this.rock.support(x,z,y,Math.min(70,limit))
     else if(x>81&&x<98&&z< -88&&z> -104){
        // Headless simulation without the render meshes.
        for(const [i,path] of limbs.entries()){
           const b=path.near(x,-z)
           if(b.y>y&&b.y<limit&&b.distance<limbWidth(b.station,i))y=b.y
        }
     }
     for(const s of this.book.shelves){
        if(s.y>limit+.06||s.y<y-.06||!holds(s,x,-z))continue
        const h=heightAt(s,x,-z)
        if(h<limit&&h>y)y=h
     }
     return y
  }
  resolve(p:V,previous:V){
     if(!this.contact)return 0
     const sign=this.contact.solve(p,previous)
     const ground=this.land(p.x,p.z,p.y+.142)
     if(ground>p.y+.0001){
        if(ground-p.y>.195){p.copy(previous);return 0}
        p.y=ground
        if(this.contact.penetration(p)>.003){
           p.copy(previous)
           return 0
        }
        return 1
     }
     return sign
  }
  // Project the hero's cylinder out of trunks, railings, rocks and props.
  move(p:V,dx:number,dz:number){
     const x=p.x,z=p.z
     let u=x+dx,v=z+dz
     for(let pass=0;pass<2;pass++){
        const near=this.grid.get(key(u,v))||noStops
        for(const s of near){
           if(s.air||p.y>s.top-.02||p.y+bodyHeight<s.bottom||(s.when&&!s.when()))continue
           const cx=u-s.x,cz=v-s.z,r=s.radius+.191
           const l=cx*cx+cz*cz
           if(l>=r*r)continue
           const q=r/Math.sqrt(Math.max(1.e-9,l))-1
           u+=q*cx;v+=q*cz
        }
     }
     // Follow the banks continuously. Hard changes in the allowed width
     // at a section line can otherwise snap a runner through a boulder.
     const progress=this.progress?.()??3
     const grove=progress>=3?smooth(73.467,82.914,u):0
     const north=progress===0?42.94:progress===1?70.29:this.thornsClosed?.()?85.485:
        progress>=5?159.748:progress>=4?131.72:84.698+29.47*grove
     v=clamp(v,Math.min(z,-north),1.88)
     if(u>39.7&&progress>=2)v=Math.min(v,Math.max(z,-49))
     if(progress===5&&u< -3.21&&z< -119.73){
        v=Math.min(v,Math.max(z,this.gardenClosed?.()?-136.46:-129.483))
     }
     const garden=progress>=6&&u<18&&z< -68
     if(garden){
        if(this.songClosed?.())v=Math.min(v,Math.max(z,-songGate.n))
        if(this.inRing?.()){
           const dx=u-janRing.x,dz=v+janRing.n
           const d=Math.hypot(dx,dz)
           if(d>janRing.r){
              u=janRing.x+dx*janRing.r/d
              v=-janRing.n+dz*janRing.r/d
           }
        }
     }
     const n=-v
     const coast=mix(-4.5,11,smooth(24,46,n))+30.17*smooth(87.1,108.762,n)
     const bank=garden?-24.375:progress>=5?mix(coast,-18.361,smooth(113.314,122.68,n)):coast
     const edge=progress>=2&&n>=49?90.41+(progress>=3?16.72*smooth(77.1,90.43,n):0):pathAt(n).x+8.6+3.27*smooth(38,47,n)
     // At the start this border goes slantwise, and takes him along: or he would hop over a stone and be behind them all.
     u=clamp(u,Math.min(x,bank),n<16?Math.max(edge,x-1.3*Math.abs(v-z)):Math.max(x,edge))
     // Test components independently so an oblique approach slides along a wall.
     const step=.121
     const fx=Math.sign(u-x),fz=Math.sign(v-z)
     const pass=(a:number,b:number,up:number)=>{
        const top=roof(a,-b)
        if(p.y<top-.41&&p.y+1.186>vaultCeiling(a,-b))return false
        return this.land(a,b,p.y+.48)<=p.y+up
     }
     if(pass(u,z,step)&&pass(u+fx*.171,z,.287))p.x=u
     if(pass(p.x,v,step)&&pass(p.x,v+fz*.171,.287))p.z=v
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
     const max=arm.length()
     const ray=this.direction.copy(arm).normalize()
     let length=this.rock?.arm(origin,ray,max)??max
     if(this.boughs)length=this.boughs.arm(origin,ray,length)
     for(let step=.28;step<length+.134;step+=.131){
        const x=origin.x+step*ray.x,y=origin.y+step*ray.y,z=origin.z+step*ray.z
        const cap=roof(x,-z)
        if(y<cap+.162&&y>vaultCeiling(x,-z)-.126)return Math.max(.09,step-.19)
        if(y<ground(x,z)+.214)return Math.max(.09,step-.19)
        for(const o of this.grid.get(key(x,z))||noStops){
           // A low rail can briefly touch the bottom of the picture. Avoid
           // pushing the lens through the hero every time a post goes by.
           if(o.smallProp)continue
           if(o.top-o.bottom<1.74&&y>o.top-.22)continue
           if(y>o.top+.13||y<o.bottom-.11||(o.when&&!o.when()))continue
           if((o.x-x)**2+(o.z-z)**2<(o.radius+.179)**2)return Math.max(.09,step-.174)
        }
        for(const s of this.book.shelves){
           if(y<s.y+.19&&y>s.y-1.29&&holds(s,x,-z,.11))return Math.max(.09,step-.19)
        }
     }
     return Math.max(.072,length)
  }
}
