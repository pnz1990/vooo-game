import {describe,expect,it} from 'vitest'
import {BoxGeometry,Group,Mesh} from 'three'
import {V} from '../src/math'
import {Solids} from '../src/gameplay/solids'
import {Echo} from '../src/motion/echo'
import type {Pip} from '../src/cast/pip'
import type {Party} from '../src/gameplay/party'

// He flies beside Vooo's shoulder, and what is seen of him is a round body of
// .13 m a little above the point that flies. Nothing solid may cut into it.
const slab=(at:V,size:V,turn=0,tilt=0)=>{const m=new Mesh(new BoxGeometry(size.x,size.y,size.z));m.position.copy(at);m.rotation.set(tilt,turn,0);return m}
const world=(...parts:Mesh[])=>{const g=new Group();g.add(...parts);return new Solids(g)}
function flight(rock:Solids,walk:(t:number)=>V,seconds=8){
   const node=new Group(),heart=new Group(),pip={node,heart,animate(){heart.position.y=.24}} as unknown as Pip
   heart.position.y=.24
   const hero={p:walk(0),last:walk(0),yaw:0,pace:0},echo=new Echo(pip),body=new V(),away=new V(),was=new V(),step=new V(),before=new V()
   const run={hero,floor:{rock,surface:()=>0},trail:{},book:{items:[]},journal:{inventory:new Set(),clock:0},t:9} as unknown as Party
   echo.reset(run);let near=9,jerk=0
   for(let i=0;i<seconds*60;i++){
      hero.last.copy(hero.p);hero.p.copy(walk(i/60));was.copy(node.position)
      echo.follow(run,0,i/60,1/60)
      body.copy(node.position).y+=heart.position.y*node.scale.x
      step.subVectors(node.position,was)
      if(i>40){near=Math.min(near,rock.gap(body,.6,away));jerk=Math.max(jerk,step.distanceTo(before))}
      before.copy(step)
   }
   return {near,jerk}
}
describe('Pip',()=>{
   it('keeps clear of a low ceiling',()=>{
      const r=flight(world(slab(new V(0,1.85,0),new V(9,.3,9))),()=>new V())
      expect(r.near).toBeGreaterThan(.2);expect(r.jerk).toBeLessThan(.03)
   })
   it('keeps clear of a wall that slants beside him, and of the corner behind it',()=>{
      const r=flight(world(slab(new V(1.1,1.2,0),new V(.3,3,9),.5),slab(new V(.6,1.2,-1.2),new V(9,3,.3))),()=>new V())
      expect(r.near).toBeGreaterThan(.2);expect(r.jerk).toBeLessThan(.03)
   })
   it('walks past a row of pillars without touching one or hopping',()=>{
      const row=Array.from({length:9},(_,i)=>slab(new V(1.05,1.3,-i*1.7),new V(.5,3,.5),i*.4))
      const r=flight(world(...row),t=>new V(0,0,-1.6*t))
      expect(r.near).toBeGreaterThan(.13);expect(r.jerk).toBeLessThan(.09)
   })
   it('says how near the nearest thing is, and which way leads off it',()=>{
      const rock=world(slab(new V(0,3,0),new V(4,1,4))),away=new V()
      expect(rock.gap(new V(0,2.3,0),.5,away)).toBeCloseTo(.2,5);expect(away.y).toBeCloseTo(-1,5)
      expect(rock.gap(new V(0,1.5,0),.5,away)).toBe(.5)
   })
})
