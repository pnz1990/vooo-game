import {describe,expect,it,vi} from 'vitest'
import {PerspectiveCamera} from 'three'
import {neutral} from '../src/gameplay/player'
import {Chase} from '../cherry/actors/chase'
import type {Orders} from '../cherry/game/run'
import {V,rng,wrap} from '../src/math'
import {seat} from '../cherry/stage/heartwood'
import {fresh} from './orchard'

// Somebody with a stick in his hand and nothing but the picture to go by.
const dt=1/60,open=['sling','cloudBell','pondBell','highBell','orchardGate','sawGate','sawHollows','rootDoor','sawTrunk','trunkLight']
function player(at:V,facing:number,checkpoint='light1'){
   const run=fresh(checkpoint,2,open,3),h=run.hero,lens=new Chase(new PerspectiveCamera(49,16/9,.045,1850),run)
   h.set(new V(at.x,run.floor.surface(at.x,at.z,at.y+.6),at.z),Math.PI-facing);h.safe?.copy?.(h.p)
   lens.reset()
   const track:{p:V;off:number;view:number;far:number}[]=[]
   const push=(forward:number,side:number,time:number,more:Partial<Orders>={})=>{
      for(let i=0;i<time/dt;i++){
         lens.steer(dt,forward,side)
         const a=lens.frame,o=neutral() as Orders;o.east=Math.sin(a)*forward+Math.cos(a)*side;o.north=Math.cos(a)*forward-Math.sin(a)*side;Object.assign(o,more)
         run.step(o,dt/2);run.step({...o,jump:false},dt/2);run.journal.hearts=3
         lens.render(dt)
         track.push({p:h.p.clone(),off:wrap(Math.PI-h.yaw-lens.heading),view:lens.heading,far:lens.distance})
      }
      return track[track.length-1]
   }
   return {run,h,lens,push,track}
}
const line=(a:V,b:V)=>Math.atan2(b.x-a.x,a.z-b.z)
const meadow=new V(6.7,36,101.7)
describe('The view behind him',()=>{
   for(const [name,forward,side,turn] of [['right',0,1,Math.PI/2],['left',0,-1,-Math.PI/2],['back',-1,0,Math.PI],['back, by the left',-1,-.02,-Math.PI],['back and right',-.7,.7,Math.PI*.75]] as const)
   it(`comes round when he turns ${name}, and he runs straight on`,()=>{
      const {push,track,h}=player(new V(meadow.x-Math.sin(turn)*4,meadow.y,meadow.z+Math.cos(turn)*4),0),from=h.p.clone()
      const end=push(forward,side,1.3)
      expect(Math.abs(end.off)).toBeLessThan(.3)
      // He never strays from where the stick pointed when it was pushed.
      expect(Math.abs(wrap(line(from,h.p)-turn))).toBeLessThan(.12)
      const half=track[track.length-24].p
      expect(Math.abs(wrap(line(half,h.p)-turn))).toBeLessThan(.12)
   })
   it('lets a thumb come back to the top without a swerve',()=>{
      const {push,h}=player(meadow,Math.PI),from=()=>h.p.clone()
      push(0,1,1.4)
      const way=Math.PI-h.yaw
      for(let a=90;a>=0;a-=6)push(Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180),.03)
      const at=from();push(1,0,.3)
      expect(Math.abs(wrap(line(at,h.p)-way))).toBeLessThan(.35)
   })
   it('turns in a curve while the stick is only half way over',()=>{
      const {push,lens}=player(meadow,0),was=lens.heading
      push(.8,.6,.9)
      expect(wrap(lens.heading-was)).toBeGreaterThan(.5)
      expect(wrap(lens.heading-was)).toBeLessThan(1.4)
   })
   it('settles behind him when he stops, and not when somebody looks round',()=>{
      const {push,lens}=player(meadow,0)
      push(0,1,.35);const early=push(0,0,.02)
      expect(Math.abs(early.off)).toBeGreaterThan(.4)
      expect(Math.abs(push(0,0,2.4).off)).toBeLessThan(.12)
      lens.rotate(1.2,0);const kept=lens.heading
      push(0,0,3)
      expect(lens.heading).toBe(kept)
   })
   it('leaves it all to him in the manual mode',()=>{
      const {push,lens}=player(meadow,0)
      lens.mode='manual';const was=lens.heading
      push(0,1,1);push(-1,0,1)
      expect(lens.heading).toBe(was);expect(lens.frame).toBe(was)
   })
   it('goes along the ledges in the trunk with him',()=>{
      const a=70*Math.PI/180,{push,track,h}=player(seat(70,6,54.75),Math.PI/2-a,'trunkLight')
      push(1,0,.45)
      expect(Math.max(...track.map(o=>Math.abs(o.off)))).toBeLessThan(.6)
      expect(h.p.y).toBeGreaterThan(54)
      // And back again.
      const end=push(-1,0,1.25)
      expect(Math.abs(end.off)).toBeLessThan(.6)
   })
   it('keeps up with somebody who runs about anywhere, and hardly ever gets in too close',()=>{
      vi.stubGlobal('matchMedia',()=>({matches:false}))
      try{
         const r=rng(11),run=fresh('light1',4,open,5),h=run.hero,spots=run.book.places.filter(o=>['gem','lantern','sign','chest'].includes(o.kind)),chest=new V()
         let frames=0,close=0,astray=0
         for(let walk=0;walk<90;walk++){
            const s=spots[Math.floor(r(0,spots.length-.001))].at,y=run.floor.surface(s.x+.8,s.z+.8,s.y+1)
            if(!(y>s.y-2.5))continue
            run.trail.reset();run.spill=undefined;run.down=0
            h.set(new V(s.x+.8,y,s.z+.8),r(0,6.28))
            if(run.floor.contact!.penetration(h.p)>.02)continue
            const lens=new Chase(new PerspectiveCamera(49,16/9,.045,1850),run)
            let a=0,left=0,since=0
            for(let i=0;i<4/dt&&!run.spill;i++){
               if((left-=dt)<0){left=r(.35,1.9);a=[0,0,Math.PI/2,-Math.PI/2,Math.PI,Math.PI/4,-Math.PI/4][Math.floor(r(0,6.99))];since=0}
               since+=dt
               const f=Math.cos(a),q=Math.sin(a);lens.steer(dt,f,q)
               const w=lens.frame,o=neutral() as Orders;o.east=Math.sin(w)*f+Math.cos(w)*q;o.north=Math.cos(w)*f-Math.sin(w)*q
               run.step(o,dt/2);run.step({...o},dt/2);run.journal.hearts=3;lens.render(dt)
               if(run.trail.busy||i<20)continue
               frames++
               if(lens.lens.position.distanceTo(chest.copy(h.p).setY(h.p.y+.95))<1.15)close++
               if(since>1.35&&h.pace>2&&Math.abs(wrap(Math.PI-h.yaw-lens.heading))>.85)astray++
            }
         }
         expect(frames).toBeGreaterThan(8000)
         expect(close/frames).toBeLessThan(.025)
         expect(astray/frames).toBeLessThan(.01)
      }finally{vi.unstubAllGlobals()}
   },900_000)
})
