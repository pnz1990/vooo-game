import {V,clamp,smooth} from '../../src/math'
import {flaps,stamps,tower,type Flap,type Label,type Stamp} from '../stage/tower'
import {bodyHeight,bodyRadius as girth} from '../../src/gameplay/contact'
import type {Mover} from './floor'
import type {Run} from './run'

// Stamps and flaps. A stamp puts a label on whoever stands below it, and a
// flap opens for one label and for no other. That is all the tower knows, and
// every riddle in it is made of these two.
export const beat=60/108,travel=2.6
export interface Head{o:Stamp;
   // Between 0, down, and 1, up. How long ago it struck, and how long he has
   // been standing below it.
   high:number;struck:number;wait:number;
   // The block, the turned handle on it and the rod that lifts it. It is as
   // solid as it looks, except to whom it is about to put a label on.
   block:Mover;parts:Mover[]}
// Half of the block's sides, as it is drawn.
export const padOf=(o:Stamp)=>({wide:o.along*.86,deep:Math.min(o.aside*.9,o.aside-.12)})
function headOf(o:Stamp):Head{
   const {wide,deep}=padOf(o),k=Math.min(wide,deep)*.42
   const body=(w:number,d:number,y0:number,y1:number):Mover=>({look:'none',x0:o.x-w,x1:o.x+w,n0:o.n-d,n1:o.n+d,y0:o.y+travel+y0,y1:o.y+travel+y1,thin:true,gone:true})
   const block=body(wide+.05,deep+.05,0,.52)
   return {o,high:1,struck:9,wait:0,block,parts:[block,body(k,k,.52,2.36),body(.08,.08,2.36,4.6)]}
}
export interface Door extends Mover{o:Flap;open:number;shake:number}
export class Stamps{
   readonly heads:Head[]=stamps.map(headOf)
   readonly doors:Door[]
   t=0
   private spoke=0
   constructor(readonly r:Run,private readonly put:(mark:Label,at:V)=>void,private readonly label:()=>Label){
      this.doors=flaps.map(o=>{
         const w=o.way[0]?.09:o.half,d=o.way[1]?.09:o.half
         return {look:'none',x0:o.x-w,x1:o.x+w,n0:o.n-d,n1:o.n+d,y0:o.y,y1:o.y+o.high,thin:true,o,open:0,shake:9}
      })
      r.floor.movers.push(...this.doors,...this.heads.flatMap(e=>e.parts))
   }
   private solid(e:Head){
      const {o,parts,block:b}=e,{p}=this.r.hero,down=o.y+travel*e.high-b.y0
      for(const m of parts){m.y0+=down;m.y1+=down}
      const beside=Math.abs(p.x-o.x)>b.x1-o.x+girth||Math.abs(-p.z-o.n)>b.n1-o.n+girth
      const under=!beside&&p.y<b.y0+.2,into=!beside&&p.y<b.y1-.05&&p.y+bodyHeight>b.y0
      const gone=under&&e.high<.94||into&&(b.gone??false)
      for(const m of parts)m.gone=gone
   }
   reset(){for(const h of this.heads){h.wait=0;h.struck=9;if(h.o.beat===undefined)h.high=1}for(const d of this.doors){d.open=0;d.gone=false}}
   live(o:Stamp){return !o.needs||this.r.journal.flags.has(o.needs)}
   // It lifts slowly, trembles, and falls, once in every bar of the march.
   private swing(o:Stamp,t:number){
      const f=t/beat-o.beat!,k=((f%4)+4)%4
      return k<.45?0:k<1.7?smooth(.45,1.7,k):k<3.5?1-.02*smooth(2.9,3.5,k)*(1+Math.sin(k*52)):1-((k-3.5)/.5)**2
   }
   private below(o:Stamp,more=.12){const {p}=this.r.hero;return Math.abs(p.x-o.x)<o.along+more&&Math.abs(-p.z-o.n)<o.aside+more&&p.y>o.y-.4&&p.y<o.y+1.3}
   step(dt:number){
      const {r}=this,h=r.hero,was=this.t
      this.t+=dt;this.spoke=Math.max(0,this.spoke-dt)
      // Nobody hears or sees any of it from the hall.
      if(-h.p.z>tower.n1+8)return
      const still=r.journal.flags.has('spineOn')
      for(const e of this.heads){
         const {o}=e
         e.struck+=dt
         if(o.beat!==undefined){
            // The street stands still as soon as the trays run.
            if(still&&o.id.startsWith('street')){e.high=Math.min(1,e.high+dt);continue}
            e.high=this.swing(o,this.t)
            const a=Math.floor((was/beat-o.beat)/4),b=Math.floor((this.t/beat-o.beat)/4)
            if(b<=a)continue
            e.struck=0
            const far=Math.hypot(h.p.x-o.x,-h.p.z-o.n)
            if(far<17&&Math.abs(h.p.y-o.y)<6)r.cue('thud',new V(o.x,o.y,-o.n))
            if(this.below(o)&&!r.trail.busy&&!h.immune)this.put(o.mark,new V(o.x,o.y,-o.n))
            continue
         }
         const on=this.live(o)&&this.below(o,-.2)&&h.grounded&&!r.trail.busy&&(e.wait>0||this.label()!==o.mark)
         e.wait=on||e.wait>.42&&e.wait<1.3?e.wait+dt:0
         e.high=e.wait<.36?1:e.wait<.5?1-((e.wait-.36)/.14)**2:smooth(.66,1.25,e.wait)
         if(e.wait>=.5&&e.wait-dt<.5){e.struck=0;r.cue('thud',new V(o.x,o.y,-o.n));if(this.below(o))this.put(o.mark,new V(o.x,o.y,-o.n))}
      }
      for(const e of this.heads)this.solid(e)
      for(const d of this.doors)this.swingOpen(d,dt,still)
   }
   private swingOpen(d:Door,dt:number,still:boolean){
      const {r}=this,{p}=r.hero,{o}=d,x=p.x-o.x,n=-p.z-o.n,deep=x*o.way[0]+n*o.way[1],side=Math.abs(x*o.way[1]-n*o.way[0]),level=p.y>o.y-.7&&p.y<o.y+3
      d.shake+=dt
      const near=level&&side<o.half+.5&&deep>-2.3&&deep<2.2,fits=this.label()===o.mark
      const want=o.open&&still||near&&(fits||deep>.05||d.open>.5&&Math.abs(deep)<.6)?1:0
      const before=d.open
      d.open=clamp(d.open+(want?dt/.22:-dt/.4))
      if(before===0&&d.open>0)r.cue('guard',new V(o.x,o.y+1,-o.n))
      d.gone=d.open>.45
      // While it swings, the lens may come along; once shut, it is a wall.
      d.thin=d.open>0
      // Somebody pushes, and it only shakes its head.
      if(near&&!want&&deep>-.62&&deep<0&&!r.trail.busy&&r.hero.grounded){
         const h=r.hero
         if(!h.guard&&h.v.x*o.way[0]-h.v.z*o.way[1]>1)h.shove={x:o.way[0],z:-o.way[1],gap:Math.max(.2,-deep-.06),high:.88,heft:.7}
         if(d.shake>1.1){d.shake=0;r.cue('block',p)}
         if(!this.spoke&&r.sayFor<=0){this.spoke=7;r.speak(o.mark?'It stays shut. This one only knows '+(['','bananas','stars','leaves'] as const)[o.mark]+'.':'It stays shut. This one is for letters without any label.',3.4)}
      }
   }
}
