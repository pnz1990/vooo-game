import {writeFileSync} from 'node:fs'
import {expect,it} from 'vitest'
import {pillars,trees} from '../cotton/stage/flora'
import {clear,ground,inlet,outlet,shore} from '../cotton/stage/land'
it('leaves the ways free',()=>{
   const bad=[...pillars.map(o=>[...o,'pillar'] as const),...trees.map(([x,n,,s])=>[x,n,.3*s,'tree'] as const)].map(([x,n,r,what])=>({what,x,n,room:+(clear(x,n)-r*1.5).toFixed(2),y:+ground(x,n).toFixed(2),wet:+Math.min(shore(x,n),inlet.near(x,n).distance-2.6,outlet.near(x,n).distance-2.4).toFixed(2)})).filter(o=>o.room<.3||o.y<.3||o.wet<.2)
   if(process.env.OUT)writeFileSync(process.env.OUT,JSON.stringify(bad,null,1))
   expect(bad).toEqual([])
})
