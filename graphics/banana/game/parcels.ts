import {V,clamp,smooth} from '../../src/math'
import type {Cut} from '../../src/gameplay/blade'
import {packed,parcels,type Parcel} from '../stage/tower'
import type {Mover} from './floor'
import type {Run} from './run'

// Presents that hang on ropes in the shaft, and have been hanging there since
// before Vooo was born. One stroke through the ribbon and all four sides fall
// down. Then a box is a floor.
export const unfold=.72,arm=packed*2
export interface Gift{o:Parcel;x:number;n:number;y:number;age:number;core:Mover;arms:Mover[]}
export class Parcels{
   readonly list:Gift[]
   t=0
   constructor(readonly r:Run,private readonly opened:(id:string)=>void){
      const box=():Mover=>({look:'none',x0:0,x1:0,n0:0,n1:0,y0:0,y1:0,vx:0,vn:0,vy:0,thin:true})
      this.list=parcels.map(o=>({o,x:o.x,n:o.n,y:o.y,age:-1,core:box(),arms:[box(),box(),box(),box()]}))
      for(const g of this.list)r.floor.movers.push(g.core,...g.arms)
      this.reset()
   }
   has(id:string){return this.r.journal.flags.has(id)}
   reset(){for(const g of this.list){g.age=this.has(g.o.id)?20:-1;this.put(g,0)}}
   on(g:Gift){
      const h=this.r.hero,n=-h.p.z
      return h.grounded&&[g.core,...g.arms].some(b=>!b.gone&&h.p.x>b.x0-.02&&h.p.x<b.x1+.02&&n>b.n0-.02&&n<b.n1+.02&&Math.abs(h.p.y-b.y1)<.16)
   }
   private put(g:Gift,dt:number){
      const {o}=g,open=g.age>=0,on=dt>0&&open&&this.on(g),calm=open?clamp((g.age-.4)/1.6):.25
      const [dx,dn,w]=o.swing??[0,0,1],a=this.t*w+o.x,[up,pace]=o.bob??[0,1],b=this.t*pace
      const x=o.x+dx*Math.sin(a)*calm,n=o.n+dn*Math.sin(a)*calm,y=o.y+up*Math.sin(b)*(open?1:.2)+(o.hang??0)*(1-smooth(0,.55,g.age))
      const vx=dx*w*Math.cos(a)*calm,vn=dn*w*Math.cos(a)*calm,vy=up*pace*Math.cos(b)*(open?1:.2)
      g.x=x;g.n=n;g.y=y
      const s=packed,flat=g.age>unfold*.8
      const set=(m:Mover,cx:number,cn:number,gone:boolean,top:number)=>{m.x0=x+cx-s;m.x1=x+cx+s;m.n0=n+cn-s;m.n1=n+cn+s;m.y0=y-.18;m.y1=y+top;m.vx=vx;m.vn=vn;m.vy=vy;m.gone=gone}
      set(g.core,0,0,false,open&&g.age>.12?0:2*s)
      g.arms.forEach((m,i)=>set(m,[arm,0,-arm,0][i],[0,arm,0,-arm][i],!flat,0))
      if(on&&g.age>.2)this.r.hero.p.y=y
   }
   step(dt:number){
      this.t+=dt
      for(const g of this.list){if(g.age>=0)g.age+=dt;this.put(g,dt)}
   }
   cuts(list:Cut[]){
      const {r}=this,{x,y,z}=r.hero.p
      for(const g of this.list){
         if(g.age>=0||Math.abs(y-g.y)>2.6||Math.hypot(x-g.x,-z-g.n)>7)continue
         // The nearest place on the box.
         list.push({id:g.o.id,at:new V(clamp(x,g.x-packed,g.x+packed),clamp(y+1,g.y+.4,g.y+2.2),-clamp(-z,g.n-packed,g.n+packed)),far:3.95,tall:3.2,cut:()=>this.open(g)})
      }
   }
   open(g:Gift){
      const {r}=this
      g.age=0;r.journal.flags.add(g.o.id);r.dirty=true
      r.cue('briar',r.hero.p);r.cue('chestOpen',new V(g.x,g.y,-g.n))
      this.opened(g.o.id)
   }
}
