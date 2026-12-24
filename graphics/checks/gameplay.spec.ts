import {expect,test} from 'vitest'
import {V,at} from '../src/math'
import {Player} from '../src/gameplay/player'
import {Patrol,encounter,fruit,meetFoe,meetRoller,tin} from '../src/gameplay/enemies'
import {Switchboard} from '../src/gameplay/switches'
import {KeyOrder,Sequence} from '../src/gameplay/puzzles'
import {Lift,carry} from '../src/gameplay/platforms'
import {Guardian,finishAt} from '../src/gameplay/guardian'
import {tick} from '../shell/motion'

function sandbox(){
   const floor={surface:()=>0,move:(p:V,x:number,z:number)=>{p.x+=x;p.z+=z}}
   const events:string[]=[]
   const hero=new Player(floor,e=>events.push(e))
   const journal={flags:new Set<string>(),hearts:2,checkpoint:'gate',get maxHearts(){return this.flags.has('container')?5:4}}
   return {
      t:12,hero,journal,floor,events,combo:0,kills:0,dirty:false,trail:{busy:false,guide:undefined as V|undefined},
      sayFor:1,chapter:2,showEnd:false,checkpointTime:-1,
      cue:(key:string,_p?:V,_tone?:number,n?:number)=>{events.push(key+(n??''))},
      speak:(text:string)=>{events.push(text)},hurt:()=>{events.push('hurt')}
   }
}
test('a shield needs a line of sight and cannot send a patrol through stone',()=>{
   const r=sandbox(),{hero:h}=r
   const e=new Patrol({from:at(0,1,0),to:at(2,1,0),pace:1})
   h.guard=true;h.bashAge=.15
   const rock={hit:(_origin:V):{distance:number}|undefined=>({distance:.3})}
   Object.assign(r.floor,{rock})
   meetRoller(r,e,false)
   expect([e.hit,r.kills]).toEqual([-1,0])
   rock.hit=origin=>origin.z<-.5?{distance:.9}:undefined
   meetRoller(r,e,false)
   expect(e.batted).toBe(true)
   expect(e.knock.z).toBeCloseTo(-.572)
   meetRoller(r,e,false)
   expect(r.kills).toBe(1)
   expect(r.events).toEqual(['block','stomp'])
})
test('a stationary lookout can be guarded head on but not from behind',()=>{
   const r=sandbox(),{hero:h}=r
   h.guard=true
   const e=new Patrol({from:at(0,.4,0),to:at(1,.4,0),pace:1},0,true)
   e.patrol(2,r.floor)
   meetRoller(r,e,false)
   expect(h.push.z).toBeGreaterThan(3)
   expect(h.immune).toBeGreaterThan(0)
   h.immune=0
   h.yaw=0
   meetRoller(r,e,false)
   expect(r.events).toEqual(['block','hurt'])
})
test('a hard foe bounces Vooo but a combo counts only its last hit',()=>{
   const r=sandbox(),{hero:h}=r
   const e={
      p:new V(),yaw:0,lift:1,hit:-1,heart:.5,peace:false,away:false,
      step(){},calm(){},pop(){},toss(){},touch(){},bop(){if(++hits===2)this.hit=0}
   }
   let hits=0
   for(let i=0;i<2;i++){
      h.last.y=2.25;h.p.y=2;h.grounded=false;h.v.y=-3
      expect(encounter(h,e.p,fruit,e.lift)).toBeUndefined()
      meetFoe(r,e,true,tin)
      expect([r.kills,r.combo]).toEqual([i,i])
      expect(h.v.y).toBeGreaterThan(9)
   }
})
test('gates remember their prerequisites and switch times stay local',()=>{
   const r=sandbox(),a=new Switchboard(r),key={id:'lamp'},door={id:'door',needs:['lamp']}
   expect(a.trigger(door)).toBe(false)
   expect(a.toggle(key)).toBe(true)
   expect(a.trigger(door)).toBe(true)
   r.t++
   expect(a.trigger(door)).toBe(false)
   expect(a.opened.get('door')).toBe(12)
   const b=new Switchboard(r)
   b.restore(door)
   expect(b.opened.get('door')).toBeLessThan(0)
   b.toggle(key)
   expect(b.remaining(['lamp','door'])).toBe(1)
   b.once('go','Through the door')
   b.once('go','Do not repeat')
   expect(r.events).toEqual(['Through the door'])
})
test('ordered notes, including doubles, allow either patient or strict puzzles',()=>{
   for(const miss of ['restart','keep'] as const){
      const s=new Sequence([1,1,2],miss)
      expect([1,1,1,3].map(value=>s.play(value))).toEqual(['advance','advance','ignored','wrong'])
      expect(s.progress).toBe(miss==='restart'?0:2)
      s.restore(2)
      expect(s.play(2)).toBe('solved')
      expect(s.play(1)).toBe('ignored')
      expect(()=>s.restore(4)).toThrow()
   }
})
test('a saved lock with a gap needs only the missing key',()=>{
   const flags=new Set(['A','C']),keys=['A','B','C','D'].map(id=>({id}))
   const l=new KeyOrder(keys,flags)
   expect([3,0,1,2,3].map(i=>l.play(keys[i],s=>flags.add(s.id)))).toEqual(['wrong','ignored','advance','ignored','solved'])
})
test('a lift waits, carries one stop, and never descends onto a head',()=>{
   const r=sandbox(),p=r.hero.p
   let on=false
   const l=new Lift(r,{x0:-1,x1:1,n0:-1,n1:1,stops:[0,4,8],awake:()=>on})
   const run=(steps:number)=>{for(let i=0;i<steps;i++)l.step(tick)}
   run(360)
   expect(l.y1).toBe(0)
   on=true;run(60)
   expect(l.y1).toBe(0)
   run(600)
   expect([p.y,l.y1,r.events]).toEqual([4,4,['zoomRev']])
   p.set(2,0,0)
   run(70)
   expect(l.vy).toBeLessThan(0)
   p.x=0;run(360)
   expect(l.y0).toBeGreaterThan(1.5)
   expect(l.vy).toBe(0)
   p.x=2;run(600)
   expect(l.y1).toBe(0)
   expect(()=>new Lift(r,{...l.plan,stops:[1,1]})).toThrow()
})
test('horizontal carries respect barriers and the platform surface',()=>{
   const h=sandbox().hero
   carry({move(p,x,z){p.x+=Math.min(.5,x);p.z+=z}},h.p,{dx:1,dn:2,dy:.2,y:1})
   expect(h.p).toEqual(at(.5,2,1))
})
class Bell extends Guardian<ReturnType<typeof sandbox>,'rest'|'fight'>{
   p=at(2,2,0)
   gift=at(2,1,0)
   constructor(r:ReturnType<typeof sandbox>,phrases:number){super(r,'rest',{id:'bell',phrases,reward:'We remember!'})}
   begin(){this.change('fight',3)}
   say(key:'before'|'after'){this.face(key,.15)}
   ring(){return this.regain(this.p)}
   reset(){this.resetMemory()}
}
test.each([1,3,5])('skipping dialogue still requires %i phrases and a separate pickup',phrases=>{
   const r=sandbox(),g=new Bell(r,phrases),h=r.hero
   h.v.y=8
   g.say('before')
   expect([h.v.length(),r.trail.guide,g.story]).toEqual([0,g.p,'before'])
   g.proceed()
   expect([g.phase,g.story,g.hp]).toEqual(['fight',undefined,phrases])
   for(let i=0;i<phrases;i++){
      expect(g.ring()).toBe(true)
      expect(r.events).toContain('bossHit'+i)
   }
   expect(g.ring()).toBe(false)
   expect(g.awake).toBe(true)
   expect(r.events.filter(s=>s==='bossDefeat')).toHaveLength(1)
   h.p.copy(g.gift)
   expect(g.collect()).toBe(false)
   g.say('after');g.proceed()
   h.p.y+=2
   expect(g.collect()).toBe(false)
   h.p.copy(g.gift)
   expect(g.collect()).toBe(true)
   expect(g.collect()).toBe(false)
   expect([r.journal.hearts,g.phase,r.trail.guide]).toEqual([5,'friend',g.gift])
   g.reset()
   expect(g.hp).toBe(0)
   finishAt(r,'bellTower',g.p)
   expect([r.journal.checkpoint,r.showEnd,r.events.slice(-2)]).toEqual(['bellTower',true,['checkpoint','levelComplete']])
})
