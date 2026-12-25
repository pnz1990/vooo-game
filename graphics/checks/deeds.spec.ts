import {expect,it} from 'vitest'
import {V} from '../src/math'
import {deedFor} from '../src/gameplay/deeds'
import {neutral,Player} from '../src/gameplay/player'
import {Vooo} from '../src/cast/vooo'
import {Gait} from '../src/motion/gait'

const flat=(edge=Infinity)=>({surface:(_x:number,z:number)=>z<edge?0:-9,move(p:V,dx:number,dz:number){p.x+=dx;p.z+=dz}})
const lever=(kind='switch')=>deedFor({kind,id:'any',at:new V(0,0,2)})!
const start=(edge?:number)=>{const h=new Player(flat(edge),()=>{});h.set(new V(0,0,0),2);return h}

it('goes up to what he uses, faces it, and stays there',()=>{
   const h=start();h.deed=lever()
   for(let i=0;i<90;i++)h.step(1/60,neutral(),false)
   expect(h.deed).toBeUndefined()
   expect(h.p.z).toBeGreaterThan(.6);expect(h.p.z).toBeLessThan(1.05)
   expect(Math.abs(h.yaw%(Math.PI*2))).toBeLessThan(.12)
})
it('never steps over an edge for it',()=>{
   const h=start(.5);h.deed=lever()
   for(let i=0;i<90;i++)h.step(1/60,neutral(),false)
   expect(h.grounded).toBe(true);expect(h.p.z).toBeLessThan(.5)
})
it('lets go as soon as somebody pushes the stick or jumps',()=>{
   const h=start();h.deed=lever()
   for(let i=0;i<12;i++)h.step(1/60,{...neutral(),east:1},false)
   expect(h.deed).toBeUndefined();expect(h.p.x).toBeGreaterThan(.3)
   h.deed=lever();h.step(1/60,{...neutral(),jump:true},false)
   expect(h.deed).toBeUndefined()
})
it.each(['switch','valve','winch','bell','drum','punch'])('has hands for a %s, and puts them down again',kind=>{
   const h=start(),hero=new Vooo({wind:{value:.5}} as never),gait=new Gait(hero),hands=()=>hero.rig.limbs.map(l=>l.shoulder.quaternion.clone())
   h.p.z=1.1
   for(let i=0;i<30;i++){h.step(1/60,neutral(),false);gait.pose(h,i/60,1/60)}
   const calm=hands();h.deed=lever(kind)
   let most=0
   for(let i=0;i<160;i++){
      h.step(1/60,neutral(),false);gait.pose(h,.5+i/60,1/60)
      hands().forEach((q,k)=>{expect(q.toArray().every(Number.isFinite)).toBe(true);most=Math.max(most,q.angleTo(calm[k]))})
   }
   expect(most).toBeGreaterThan(.5)
   hands().forEach((q,k)=>expect(q.angleTo(calm[k])).toBeLessThan(.2))
})
