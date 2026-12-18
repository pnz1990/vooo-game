import {it,expect} from 'vitest'
import {accidentals,naturals,reeds,isBlack} from '../src/cast/melodica'
import {Draft} from '../src/art/mesh'
import {loft} from '../src/art/loft'

it('carries Theo’s F3 to C6 melodica',()=>{
 expect(reeds).toHaveLength(32)
 expect(naturals[0]).toEqual(53)
 expect(naturals.at(-1)).toEqual(84)
 expect(naturals).toHaveLength(19)
 expect(accidentals).toHaveLength(13)
 expect(naturals.map((n,i)=>isBlack(n+1)?i:-1).slice(0,-1).filter(i=>i>=0))
  .toEqual([0,1,2,4,5,7,8,9,11,12,14,15,16])
})

it('section surface wraps the first vertex without a normal discontinuity',()=>{
 const b=new Draft()
 loft(b,[[0,.14,.16],[.25,.086,.066],[.3,.13,.10]],0x936a39,{steps:5,segments:18})
 expect(b.count).toEqual(198)
 expect(b.faces).toHaveLength(6*10*18)
 const n=b.geometry().getAttribute('normal')
 for(let i=0;i<b.count;i++){
    const dot=n.getX(i)*b.p[3*i]+n.getZ(i)*b.p[3*i+2]
    expect(dot).toBeGreaterThan(0)
 }
})
