import {expect,test} from 'vitest'
import {Directory} from '../banana/game/places'
import {bodies,crates} from '../banana/stage/plan'
import '../banana/stage/roofs'

// Things stand beside each other, never in each other: a chest that sticks out
// of a crate looks broken, however well both are made.
const turned=(x:number,n:number,w:number,d:number,a:number)=>({x,n,ax:[[Math.cos(a),Math.sin(a)],[-Math.sin(a),Math.cos(a)]] as const,h:[w/2,d/2] as const})
type Print=ReturnType<typeof turned>
// How deep two rectangles on the plan are in one another.
const bite=(a:Print,b:Print)=>{
   let least=Infinity
   for(const [ux,un] of [...a.ax,...b.ax]){
      const half=(p:Print)=>p.ax.reduce((s,[x,n],i)=>s+p.h[i]*Math.abs(x*ux+n*un),0),away=Math.abs((a.x-b.x)*ux+(a.n-b.n)*un)
      least=Math.min(least,half(a)+half(b)-away)
   }
   return least
}
const {places,items}=new Directory()
const chests=places.filter(o=>o.kind==='chest').map(o=>({id:o.id,y:o.at.y,tall:.75,print:turned(o.at.x,-o.at.z,1.02,.72,o.angle??0)}))
const boxes=crates.map(c=>({id:`crate ${c.x},${c.n}`,y:c.y,tall:c.s,print:turned(c.x,c.n,c.s,c.s,c.turn)}))
const clash=(a:{y:number;tall:number},b:{y:number;tall:number})=>a.y<b.y+b.tall-.04&&b.y<a.y+a.tall-.04
test('no chest stands in a crate, and no crate in another',()=>{
   const l:string[]=[]
   for(const a of chests)for(const b of boxes)if(clash(a,b)&&bite(a.print,b.print)>.02)l.push(`${a.id} in ${b.id}: ${bite(a.print,b.print).toFixed(2)}`)
   boxes.forEach((a,i)=>{for(const b of boxes.slice(i+1))if(clash(a,b)&&bite(a.print,b.print)>.06)l.push(`${a.id} in ${b.id}: ${bite(a.print,b.print).toFixed(2)}`)})
   expect(l).toEqual([])
})
test('nothing one uses or picks up is inside a crate',()=>{
   const l:string[]=[]
   for(const o of [...places.filter(o=>o.kind!=='chest').map(o=>({id:o.id,at:o.at,r:o.solid?.[0]??.15})),...items.map(o=>({id:o.id,at:o.at,r:.12}))])for(const b of boxes){
      if(o.at.y>b.y+b.tall-.05||o.at.y<b.y-.4)continue
      const [[cx,cn],[sx,sn]]=b.print.ax,dx=o.at.x-b.print.x,dn=-o.at.z-b.print.n,h=b.tall/2+o.r*.7
      if(Math.abs(dx*cx+dn*cn)<h&&Math.abs(dx*sx+dn*sn)<h)l.push(`${o.id} in ${b.id}`)
   }
   expect(l).toEqual([])
   expect(bodies.length).toBeGreaterThan(0)
})
