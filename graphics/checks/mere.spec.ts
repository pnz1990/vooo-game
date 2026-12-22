import {describe,expect,it} from 'vitest'
import {openWater} from '../cherry/render/mere'
import {cap,inset,isleOf,pond,streams} from '../cherry/stage/isles'
import {ground,level} from '../cherry/stage/hollows'
import {poolSurface} from '../cherry/render/pool'

// Edges that belong to one triangle only are the rim of a sheet.
function rim(index:ArrayLike<number>,at:ArrayLike<number>){
   const seen=new Map<string,[number,number]>()
   const spot=(i:number)=>[0,1,2].map(k=>at[3*i+k].toFixed(3)).join()
   for(let i=0;i<index.length;i+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){
      const p=index[i+a],q=index[i+b],P=spot(p),Q=spot(q);if(P===Q)continue
      const k=P<Q?P+'_'+Q:Q+'_'+P
      if(seen.has(k))seen.delete(k);else seen.set(k,[p,q])
   }
   return new Set([...seen.values()].flat())
}
describe('still water',()=>{
   it('ends in the ground on every side, and only falls over the brink',()=>{
      const bad:string[]=[]
      openWater().forEach((g,k)=>{
         const p=g.getAttribute('position'),f=g.getAttribute('flow'),o=streams[k]
         for(const i of rim(g.index!.array,p.array)){
            const x=p.getX(i),y=p.getY(i),n=-p.getZ(i),s=isleOf.get(o.isle)!
            // The last rows lie across the brook, and the first one is hidden
            // under the roots it springs from, or in the pond.
            if(f.getW(i)>.6||f.getZ(i)>0&&g.getAttribute('uv').getY(i)<-o.bed.length+.3||inset(s,x,n)<.8)continue
            // Where the brook leaves the pond one lies in the other.
            const brook=f.getZ(i)>0
            if(o.id==='pond'&&(brook?Math.hypot((x-pond.x)/pond.w,(n-pond.n)/pond.d)<1.15:o.bed.near(x,n).distance<o.half*1.25))continue
            const over=y-cap(s,x,n)
            if(over>.03)bad.push(`${o.id} ${x.toFixed(1)},${n.toFixed(1)} stands ${over.toFixed(2)} above the ground`)
         }
      })
      expect(bad).toEqual([])
   })
   it('covers its bed',()=>{
      let wet=0,all=0
      for(let i=0;i<400;i++){
         const a=i*2.399,r=Math.sqrt(i/400)*.86,x=pond.x+Math.cos(a)*r*pond.w,n=pond.n+Math.sin(a)*r*pond.d
         all++;if(cap(isleOf.get('pond')!,x,n)<pond.y-.03)wet++
      }
      expect(wet/all).toBeGreaterThan(.97)
      for(const o of streams)for(let d=1;d<o.bed.length-1;d+=.5){
         const p=o.bed.at(d),s=isleOf.get(o.isle)!
         expect(cap(s,p.x,-p.z),`${o.id} at ${d}`).toBeLessThan(p.y+.03)
      }
   })
   it('fills the pool of the hollows up to the bank',()=>{
      const g=poolSurface(),p=g.getAttribute('position'),bad:string[]=[]
      for(const i of rim(g.index!.array,p.array)){
         const x=p.getX(i),n=-p.getZ(i),r=Math.hypot(x,n)
         if(r<4.4||r>14)continue
         if(ground(x,n)<level-.02)bad.push(`${x.toFixed(1)},${n.toFixed(1)}: ${(level-ground(x,n)).toFixed(2)}`)
      }
      expect(bad).toEqual([])
   })
})
