import {expect,it} from 'vitest'
import {Box3,type Group,type Mesh} from 'three'
import {V} from '../src/math'
import {Wayside,showProp} from '../src/environment/wayside'
import {roundsOf} from '../src/gameplay/girth'

// What is drawn and what one runs into are two lists. Here they are held
// against each other, corner by corner, for everything all islands share.
const kit=new Wayside({day:{value:1},wind:{value:.5}} as never,1,1)
const corners=(g:Group,low:number,high:number,skip:RegExp)=>{
   const out:V[]=[];g.updateMatrixWorld(true)
   g.traverse(o=>{const m=o as Mesh;if(!m.isMesh||!m.visible||skip.test(m.name))return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const v=new V().fromBufferAttribute(p as never,i).applyMatrix4(m.matrixWorld);if(v.y>low&&v.y<high)out.push(v)}})
   return out
}
const view=(open:boolean)=>({t:0,dt:0,eye:new V(9,3,9),h:{p:new V(5,0,5),launch:'land',liftAge:9},journal:{completed:0,checkpoint:''},trail:{revealAge:0},awake:false,calm:true,open})
it.each([['sign',.25,false],['lantern',0,false],['chest',0,false],['chest',0,true],['spring',.3,false],['mushroom',.3,false],['stall',.2,false],['tablet',.2,false]] as const)('is as thick as it is drawn: %s (above %s m, open: %s)',(kind,low,open)=>{
   const prop=kit.make(kind)!,o={id:'x',kind,at:new V(0,0,0),area:0,angle:0}
   showProp(o,prop,open,9,view(open) as never)
   const rounds=roundsOf(o).filter(r=>open||!r.opened),bouncy=kind==='spring'||kind==='mushroom',all=corners(prop,low,bouncy?.68:1.4,/Treasure light|sprig|glow/i)
   expect(all.length).toBeGreaterThan(50)
   let out=0,worst=0,where=new V()
   for(const v of all){
      let gap=9;for(const r of rounds)if(v.y>r.bottom-.14&&v.y<r.top+.14)gap=Math.min(gap,Math.hypot(v.x-r.x,v.z-r.z)-r.radius)
      // The brim gives a little, and he has to get onto it.
      if(gap>(bouncy?.21:.14)){out++;if(gap>worst){worst=gap;where=v}}
   }
   expect(out/all.length,`${out} of ${all.length}, worst ${worst.toFixed(2)} at ${where.toArray().map(n=>n.toFixed(2))} ${new Box3().setFromObject(prop).max.toArray().map(n=>n.toFixed(2))}`).toBeLessThan(.02)
})
