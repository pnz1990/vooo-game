import {describe,expect,it} from 'vitest'
import {neutral,type Orders} from '../src/gameplay/player'
import {Directory as Gardens} from '../berry/game/places'
import {Floor as Hills} from '../berry/game/floor'
import {Journal as Page} from '../src/gameplay/journal'
import {Run as Berry} from '../berry/game/run'
import {things} from '../shell/bag'
import {tick} from '../cherry/game/run'
import {V} from '../src/math'
import {fresh as climb} from './peak'

// The slingshot and the parasol are found in the Cherry Sky and go with him.
const both=['gift:sling','gift:parasol'],song='container'
const meadow=(...flags:string[])=>new Berry(new Hills(new Gardens()),new Page({version:1,completed:7,checkpoint:'light1',flags:['awake','shield','melodica',...flags],inventory:[],hearts:3,clock:9}))
const peak=(...flags:string[])=>climb('light1',5,['awake','shield','ember',...flags])
type Any=Berry&{kills:number}
const isles=[['Berry Island',(...f:string[])=>meadow(...f) as unknown as Any],['Strawblaze Volcano',(...f:string[])=>peak(...f) as unknown as Any]] as const
const go=(run:Any,seconds:number,o:Partial<Orders>={})=>{for(let i=0;i<seconds/tick;i++)run.step({...neutral(),...o},tick)}
// One creature on flat ground near the first lantern, and him in front of it.
function meet(run:Any,off=6){
   const h=run.hero,at=h.p.clone()
   const foe=(run.enemies[0]??{p:new V(),hit:-1,heart:.42,knock:new V(),def:{id:'dummy',from:at,to:at,pace:0},bonk(){this.hit=0},patrol(){},step(){}}) as Any['enemies'][number]
   run.enemies.length=0;run.enemies.push(foe)
   for(let a=0;a<6.3;a+=.2){
      const p=new V(at.x+Math.sin(a)*off,at.y,at.z+Math.cos(a)*off);p.y=run.floor.surface(p.x,p.z,at.y+1)
      if(Math.abs(p.y-at.y)>.5||run.floor.rock?.hit(at.clone().setY(at.y+1.18),p.clone().sub(at).normalize(),off))continue
      foe.p.copy(p);foe.def.from.copy(p);foe.def.to.copy(p)
      return {foe,look:Math.PI-a}
   }
   throw Error('no open ground')
}
describe.each(isles)('tools that travel, on %s',(_,make)=>{
   it('the slingshot finds what is alive and hits it',()=>{
      const run=make('gift:sling'),{foe,look}=meet(run)
      go(run,.05,{look});expect(run.sling.aim?.foe).toBe(foe)
      go(run,.02,{look,shoot:true});go(run,.7,{look})
      expect(foe.hit).toBeGreaterThanOrEqual(0);expect(run.kills).toBe(1)
   })
   it('and nobody has one before it was found',()=>{
      const run=make(),{foe,look}=meet(run)
      go(run,.02,{look,shoot:true});go(run,.7,{look})
      expect(run.sling.armed).toBe(false);expect(run.sling.aim).toBeUndefined();expect(foe.hit).toBe(-1)
   })
   const drop=(...flags:string[])=>{
      const run=make(...flags),h=run.hero;run.enemies.length=0
      const from=h.p.y+6;h.p.y=from;h.grounded=false;h.grace=0
      go(run,tick,{jump:true,hold:true});h.v.y=0
      go(run,.8,{hold:true})
      return {run,fell:from-h.p.y,h}
   }
   it('the parasol lets him down slowly where the song is back',()=>{
      const {run,fell,h}=drop(...both,song)
      expect(run.glide.up).toBe(true);expect(fell).toBeLessThan(1.7);expect(h.v.y).toBeGreaterThan(-2.2)
      go(run,.1);expect(run.glide.up).toBe(false);expect(h.sail).toBeUndefined()
   })
   it('and not before, which Pip explains',()=>{
      const {run,fell}=drop(...both)
      expect(run.glide.up).toBe(false);expect(fell).toBeGreaterThan(4);expect(run.message).toMatch(/too still/)
      expect(drop(song).run.glide.up).toBe(false)
   })
   it('far from every road the wind takes him back',()=>{
      const run=make(...both,song),h=run.hero;run.enemies.length=0
      const start=h.p.clone();let far=0
      for(const [east,north] of [[1,0],[-1,0],[0,1],[0,-1]]){
         h.set(start.clone().setY(start.y+70),0);h.grounded=false;h.grace=0;h.hops=2
         run.step({...neutral(),jump:true,hold:true},tick)
         for(let i=0;i<14/tick&&!h.grounded&&!run.spill&&!run.trail.ride;i++){
            run.step({...neutral(),east,north,hold:true,dash:true},tick)
            far=Math.max(far,(run.glide as unknown as {on:{home(p:V):{far:number}}}).on.home(h.p).far)
         }
         run.spill=undefined;run.down=0
      }
      expect(far).toBeGreaterThan(8);expect(far).toBeLessThan(24)
   })
})
it('a bell of the volcano answers from right in front of it, never from afar',()=>{
   const run=climb('light1',5,['awake','ember','gift:sling']),bell=run.book.get('sunBell'),h=run.hero
   run.journal.flags.delete('sunBell')
   const stand=(d:number)=>{
      const a=bell.angle??0,x=bell.at.x+Math.sin(a)*d,z=bell.at.z+Math.cos(a)*d
      h.set(new V(x,run.floor.surface(x,z,bell.at.y+1),z),a+Math.PI);run.sling.reset()
      const look=Math.PI-h.yaw;go(run as unknown as Any,.05,{look})
      return look
   }
   stand(9);expect(run.sling.aim).toBeUndefined()
   const look=stand(3.4);expect(run.sling.aim?.id).toBe('sunBell')
   go(run as unknown as Any,.02,{look,shoot:true});go(run as unknown as Any,.6,{look})
   expect(run.journal.flags.has('sunBell')).toBe(true)
})
it('lists what he carries the same way everywhere',()=>{
   const here=things(new Set(['sling','parasol'])).map(o=>o.name),away=things(new Set(both)).map(o=>o.name)
   expect(here).toEqual(['Slingshot','Dancers’ Parasol']);expect(away).toEqual(here)
})
