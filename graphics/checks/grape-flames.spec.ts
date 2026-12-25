import {describe,expect,it} from 'vitest'
import {breath} from '../grape/game/breath'
import {halt,leafA,leafB,niche,rest,shelf,source,spark} from '../grape/stage/hearths'
import {V} from '../src/math'
import {falls} from '../grape/stage/land'
import type {Orders} from '../src/gameplay/player'
import {maroon} from './castaway'

// The four flames, each by itself, the way somebody would do it who has
// understood it, and the ways that are not meant to work.
const line=(from:number,to:number,side=0)=>{const out:[number,number][]=[];for(let s=from;s<=to;s+=1.1){const p=falls.at(s,side);out.push([p.x,-p.z])}return out}
describe('The Flame of Water',()=>{
   const begin=()=>{
      const m=maroon(),{run,bot}=m;run.enemies.length=0
      run.hero.set(falls.at(2.5).setY(1.7),0);bot.wait(.2)
      const [one,two]=run.trail.parts.filter(p=>'phase' in p) as unknown as {phase:number}[]
      const fire=()=>{bot.go(source.x,-source.z,{near:1.25});expect(run.trail.ember).toBeGreaterThan(10);bot.along(line(5.5,6.6))}
      const under=()=>{bot.until(()=>one.phase>.92||one.phase<.2,6).along(line(6.6,10.8)).until(()=>two.phase>.92||two.phase<.2,6).along(line(10.8,15.4))}
      return {...m,fire,under}
   }
   it('goes up beside the falls and shines through them',()=>{
      const {run,bot,fire,under}=begin()
      fire();under();bot.go(rest.x,-rest.z,{near:1.25})
      expect(run.journal.flags.has('fallsRest')).toBe(true)
      const guard=():Partial<Orders>=>({guard:true})
      bot.along(line(16.5,24.6),{each:guard});expect(run.trail.ember,'the shield keeps it dry').toBeGreaterThan(0)
      bot.shoot('gutter',run.trail.parts.find(p=>'paddle' in p)!['paddle' as never]).wait(.9)
      bot.along(line(25.2,28.4)).go(-83,3.4).go(shelf.x,1.0,{near:.5}).go(shelf.x,-shelf.z,{near:1.8})
      expect(run.journal.flags.has('flameWater')).toBe(true)
      expect(run.trail.scene?.id).toBe('gate0');expect(run.gate.lit).toBe(1);expect(run.fires.burns(run.gate.bowls[0])).toBe(false)
      bot.until(()=>!run.trail.scene,14)
      expect(run.fires.burns(run.gate.bowls[0])).toBe(true);expect(run.gate.open).toBe(false)
      expect(run.errands.list[0].tally!(run)).toEqual([1,4]);expect(run.falls).toBe(0);expect(run.journal.hearts).toBe(3)
   })
   it('goes out under a leaf that tips over, under the pipe without a shield, and in the curtain',()=>{
      const {run,bot,fire,under}=begin(),at=(s:number)=>{const p=falls.at(s);p.y=run.floor.surface(p.x,p.z);run.hero.set(p,0)}
      fire();bot.go(falls.at(8.9).x,-falls.at(8.9).z,{near:.4}).until(()=>run.trail.ember<=0,6);expect(bot.said.join()).toContain('Wet')
      at(5.2);fire();under();bot.along(line(16.5,20));expect(run.trail.ember).toBe(0)
      bot.go(rest.x,-rest.z,{near:1.25});expect(run.trail.ember).toBe(0)
      at(25.6);run.trail.ember=18;bot.go(-83,3,{near:.4});expect(run.trail.ember).toBe(0)
      expect(run.journal.flags.has('flameWater')).toBe(false)
   })
})
describe('The Flame of Breath',()=>{
   const begin=()=>{
      const m=maroon(),{run,bot}=m;run.enemies.length=0;run.hero.set(new V(19.4,1.7,-57.6),0);bot.wait(.2)
      const phase=(from:number,to:number)=>()=>{const f=breath(run.t).phase;return from<to?f>from&&f<to:f>from||f<to}
      return {...m,phase}
   }
   it('is carried between two breaths, and goes up on two leaves',()=>{
      const {run,bot,phase}=begin()
      bot.until(phase(3.6,4.2),12).go(spark.x,-spark.z,{near:1.25});expect(run.trail.ember).toBeGreaterThan(10)
      bot.go(10,58.6).go(halt.x,-halt.z,{near:1.25});expect(run.journal.flags.has('breathRest')).toBe(true)
      bot.until(phase(8.75,9.3),12).leap(leafA.x,-leafA.z,{two:false,dash:false,high:1.4})
      bot.until(phase(3.3,3.9),6,()=>({guard:breath(run.t).phase<3.6||breath(run.t).phase>9.2}));expect(run.trail.ember,'the shield keeps the wind off').toBeGreaterThan(0)
      bot.leap(leafB.x,-leafB.z,{two:false,dash:false,wide:1.6}).go(leafB.x,-leafB.z).until(phase(8.7,9.2),6)
      bot.leap(7.6,67.4,{dash:true}).go(niche.x-1,-niche.z+1.2,{near:1.4}).go(niche.x,-niche.z,{near:1.7})
      expect(run.journal.flags.has('flameBreath')).toBe(true);expect(run.falls).toBe(0);bot.until(()=>!run.trail.scene,14);expect(run.gate.lit).toBe(1)
   })
   it('is blown out in front of the caves, but not behind a stone',()=>{
      const {run,bot,phase}=begin(),stand=(x:number,n:number)=>{bot.until(phase(4,5),12);run.hero.set(new V(x,1.7,-n),0);run.trail.ember=18;bot.until(phase(3.2,3.8),12,()=>({guard:true}))}
      stand(8.4,57.4);expect(run.trail.ember,'the shield does not help here').toBe(0)
      stand(10.9,57.0);expect(run.trail.ember,'the stone does').toBeGreaterThan(0)
   })
   it('takes the parasol up the wall while the air stands still everywhere else',()=>{
      const {run,bot,phase}=begin();run.hero.set(new V(9.6,1.8,-61),0);bot.until(phase(.5,.9),12)
      bot.step({jump:true,hold:true}).step({hold:true},22).step({jump:true,hold:true}).step({hold:true},20).step({jump:true,hold:true})
      let top=0;for(let i=0;i<150;i++){bot.step({hold:true});top=Math.max(top,run.hero.p.y)}
      expect(top).toBeGreaterThan(9)
   })
})
describe('The temple door',()=>{
   it('opens for four flames and not for three',()=>{
      const {run,bot}=maroon(['flameBreath','flameStone','flameLeaves']),{door}=run.gate
      expect(door.f).toBe(0);bot.wait(6);expect(door.f).toBe(0)
      run.journal.flags.add('flameWater');bot.wait(6);expect(door.f).toBe(1)
   },20000)
})
