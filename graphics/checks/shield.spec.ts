import {expect,it} from 'vitest'
import {Group} from 'three'
import {V} from '../src/math'
import {Vooo} from '../src/cast/vooo'
import {Gait} from '../berry/actors/gait'
import {socket,wearShield} from '../berry/actors/arms'
import {Directory,onRoad} from '../berry/game/places'
import {Run,tick} from '../berry/game/run'
import {Floor} from '../berry/game/floor'
import {neutral} from '../berry/game/player'

function duel(offset:number,equipped=true,kind:'bite'|'pod'='bite'){
   const book=new Directory(),p=onRoad(14.96)
   const at=p.clone()
   at.z-=offset
   book.foes.length=0
   book.foes.push({id:'bramble',kind,area:0,from:at,to:at,pace:0})
   const run=new Run(new Floor(book))
   run.hero.set(p,Math.PI)
   if(equipped)run.journal.flags.add('shield')
   return run
}

it.each(['pod','bite'] as const)('a tap knocks a %s clear once, without a jump or loss of health',kind=>{
   const r=duel(1.043,true,kind)
   r.step({...neutral(),bonk:true})
   expect(r.kills).toBe(0)
   for(let i=0;i<35;i++)r.step(neutral())
   const foe=r.enemies[0]
   expect(foe.knock.z).toBeLessThan(-1.3)
   expect(r.kills).toBe(1)
   expect(r.journal.hearts).toBe(3)
   expect(r.jumps).toBe(0)
   expect(r.sounds.filter(e=>e.kind==='block')).toHaveLength(1)
})
it('does not auto-repeat, attack backwards, hit across a gap or work before acquisition',()=>{
   for(const r of [duel(-.764),duel(1.49),duel(.794,false)]){
      for(let i=0;i<124;i++)r.step({...neutral(),guard:true})
      expect(r.kills).toBe(0)
      expect(r.sounds.filter(s=>s.kind==='swing')).toHaveLength(r.journal.flags.has('shield')?1:0)
   }
})
it('holds after the tap and reflects an incoming pea',()=>{
   const r=duel(3,true,'pod')
   for(let i=0;i<92;i++)r.step({...neutral(),guard:true})
   expect(r.hero.striking).toBe(false)
   expect(r.hero.guard).toBe(true)
   const pea=r.trail.peas[0]
   pea.pos.copy(r.hero.p)
   pea.pos.z-=.814;pea.pos.y+=.524;pea.velocity.z=5.3;pea.alive=true
   r.step({...neutral(),guard:true})
   expect(pea.reflected).toBe(true)
   expect(pea.velocity.z).toBeLessThan(0)
})
it('anchors the shaft to the curled fingers and the buckler to the wrist through a complete arm stroke',()=>{
   const r=duel(4),h=r.hero
   const hero=new Vooo({wind:{value:.2}}),gait=new Gait(hero,r),shield=new Group()
   r.trail.ember=10
   gait.reset(h)
   let max=0
   for(let i=0;i<151;i++){
      r.step({...neutral(),guard:i<83})
      gait.pose(h,i*tick,tick)
      wearShield(shield,hero.rig,h)
      const grip=socket(hero.rig,0,new V())
      expect(grip.x).toBeLessThan(-.273)
      expect(grip.y).toBeGreaterThan(.76)
      expect(shield.position.distanceTo(socket(hero.rig,1,new V(),.044))).toBeCloseTo(.076,4)
      max=Math.max(shield.position.z,max)
   }
   expect(max).toBeGreaterThan(.42)
   expect(shield.position.x).toBeGreaterThan(.295)
})
