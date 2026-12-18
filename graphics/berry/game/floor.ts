import { V, clamp } from '../../src/math'
import { ground,pathAt } from '../../src/world/land'
import type { Obstacle } from '../../src/world/basin'
import type { Solids } from '../../src/world/solids'
import { heightAt,holds,type Directory } from './places'

const key=(x:number,z:number)=>Math.floor(x*.25)*8192+Math.floor(z*.25)
export interface Stop extends Obstacle {when?:()=>boolean}
const noStops:Stop[]=[]

// The drawing, movement and feet use the same terrain function. A shelf
// contributes only if the feet were above it. This permits walking under it.
export class Floor {
  private grid=new Map<number,Stop[]>()
  private direction=new V()
  constructor(readonly book:Directory,readonly rock?:Solids,scenery:Obstacle[]=[]){
    for(const s of scenery)this.add(s)
    for(const p of book.places)if(p.kind==='sign'||p.kind==='lantern'){
       const {x,y,z}=p.at
       this.add({x,z,radius:p.kind==='sign'?.15:.225,bottom:y-.12,top:y+1.34})
    }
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
  surface(x:number,z:number,limit=Infinity){
     let y=ground(x,z)
     if(this.rock&&z> -6&&x<.7)y=this.rock.top(x,z,Math.min(14,limit))
     for(const s of this.book.shelves){
        if(s.y>limit+.06||s.y<y-.06||!holds(s,x,-z))continue
        const h=heightAt(s,x,-z)
        if(h<limit&&h>y)y=h
     }
     return y
  }
  // Project the hero's cylinder out of trunks, railings, rocks and props.
  move(p:V,dx:number,dz:number){
     const x=p.x,z=p.z
     let u=x+dx,v=z+dz
     for(let pass=0;pass<2;pass++){
        const near=this.grid.get(key(u,v))||noStops
        for(const s of near){
           if(p.y>s.top-.02||p.y+1.27<s.bottom||(s.when&&!s.when()))continue
           const cx=u-s.x,cz=v-s.z,r=s.radius+.191
           const l=cx*cx+cz*cz
           if(l>=r*r)continue
           const q=r/Math.sqrt(Math.max(1.e-9,l))-1
           u+=q*cx;v+=q*cz
        }
     }
     const n=-v
     if(n<43){
       const road=pathAt(n)
       // Thick hedges and the cliffs at the back of the bluff.
       v=Math.min(1.88,v)
       u=clamp(u,-4.5,road.x+8.6)
       v=Math.max(-42.42,v)
     }
     // Test components independently so an oblique approach slides along a wall.
     const step=.121
     const fx=Math.sign(u-x),fz=Math.sign(v-z)
     if(ground(u,z)<=p.y+step&&ground(u+fx*.171,z)<p.y+.287)p.x=u
     if(ground(p.x,v)<=p.y+step&&ground(p.x,v+fz*.171)<p.y+.287)p.z=v
  }
  cameraDistance(origin:V,arm:V){
     const max=arm.length()
     const ray=this.direction.copy(arm).normalize()
     let length=max
     const hit=this.rock?.hit(origin,ray,max+.16)
     if(hit)length=Math.min(length,hit.distance-.16)
     for(let step=.28;step<length+.134;step+=.131){
        const x=origin.x+step*ray.x,y=origin.y+step*ray.y,z=origin.z+step*ray.z
        if(y<ground(x,z)+.214)return Math.max(.45,step-.19)
        for(const o of this.grid.get(key(x,z))||noStops){
           // A low rail can briefly touch the bottom of the picture. Avoid
           // pushing the lens through the hero every time a post goes by.
           if(o.top-o.bottom<1.74&&y>o.top-.22)continue
           if(y>o.top+.13||y<o.bottom-.11||(o.when&&!o.when()))continue
           if((o.x-x)**2+(o.z-z)**2<(o.radius+.179)**2)return Math.max(.48,step-.174)
        }
        for(const s of this.book.shelves){
           if(y<s.y+.19&&y>s.y-1.29&&holds(s,x,-z,.11))return Math.max(.48,step-.19)
        }
     }
     return Math.max(.48,length)
  }
}
