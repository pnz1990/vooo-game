import {describe,expect,it} from 'vitest'
import {rest,shelf,source} from '../grape/stage/falls'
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
describe('The temple door',()=>{
   it('opens for four flames and not for three',()=>{
      const {run,bot}=maroon(['flameBreath','flameStone','flameLeaves']),{door}=run.gate
      expect(door.f).toBe(0);bot.wait(6);expect(door.f).toBe(0)
      run.journal.flags.add('flameWater');bot.wait(6);expect(door.f).toBe(1)
   },20000)
})
