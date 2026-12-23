import {describe,expect,it} from 'vitest'
import {tick} from '../banana/game/run'
import {at,cellarY,floorY,highDeck,landingY,lowDeck,perch,press,vents} from '../banana/stage/plan'
import {slotOf,type Size} from '../banana/stage/wheels'
import {begin,type Hand} from './foreman'

// Nobody from the patrol is at work today.
const alone=(h:Hand)=>{for(const e of h.run.enemies)e.hit=9;return h}
const spot=(h:Hand)=>[h.run.hero.p.x,-h.run.hero.p.z,h.run.hero.p.y].map(v=>+v.toFixed(1))
// Down from the landing, as anybody would.
export function down(h:Hand){
   expect(h.go(32,-27.4)&&h.go(40,-27)&&h.go(40.6,-22.6)).toBe(true)
   h.leap(41,-8,{glide:true,patience:12})
   expect(h.run.hero.p.y).toBeCloseTo(floorY,1)
}
export function stamps(h:Hand){
   const {press:line}=h.run.trail.mill,p=h.run.hero.p
   expect(h.go(63.3,press.mid)).toBe(true)
   press.stamps.forEach((x,i)=>{
      // Against the belt, until it goes up.
      let t=0
      for(;t<12;t+=tick){
         const k=((line.age/(60/108)-[0,2,1,3,2][i])%4+4)%4
         if(k>.95&&k<1.35&&line.age>2)break
         h.step(h.towards(x-press.half-.75,press.mid))
      }
      expect(t).toBeLessThan(12)
      expect(h.go(x+press.half+.7,press.mid,{dash:true,patience:3})).toBe(true)
   })
   expect(p.x).toBeGreaterThan(92)
}
describe('the great hall',()=>{
   it('gives the small wheel to whoever runs with the stamps',()=>{
      const h=begin();down(h)
      expect(h.go(58.6,15.4,{dash:true})).toBe(true)
      h.act('pressLever');h.wait(2.4)
      const hearts=h.run.journal.hearts
      stamps(h)
      expect(h.go(96,press.mid)).toBe(true);h.act('wheelS');h.wait(2)
      expect(h.said).toContain('prize:wheelS')
      expect(h.run.journal.hearts).toBe(hearts)
      // The cage opens from inside.
      expect(h.go(97.3,17.4)&&h.go(97.3,13)).toBe(true)
   })
   it('flattens whoever does not',()=>{
      const h=begin('press');h.run.hero.set(at(64,press.mid,press.y),0);h.wait(.1)
      h.run.hero.immune=0
      for(let t=0;t<4&&h.run.journal.hearts===3;t+=tick)h.step(h.towards(66,press.mid))
      expect(h.run.journal.hearts).toBe(2);expect(h.run.trail.flat).toBeLessThan(1)
   })
   it('lifts whole floors, and shows what lies below them',()=>{
      const h=alone(begin()),{scales}=h.run.trail.mill,hit=(id:string)=>{h.shoot(id);for(let t=0;t<9&&!scales.still;t+=tick)h.step()}
      h.run.hero.set(at(88,3,floorY),0);h.wait(.3)
      expect(h.go(94,3)).toBe(true)
      hit('floorsA');expect(scales.at).toEqual([2,0,1])
      // What was under the first floor.
      expect(h.go(88.0,1.6)&&h.go(87,-3.2)&&h.go(86.1,-7)).toBe(true)
      expect(h.run.seeds).toBe(1)
      h.leap(86.1,-1);expect(h.run.hero.p.y).toBeCloseTo(floorY,1)
      expect(h.go(96,3)).toBe(true)
      hit('floorsB');hit('floorsA');expect(scales.at).toEqual([1,2,0])
      expect(h.go(102,2)&&h.go(102,-3)).toBe(true)
      hit('floorsB');expect(scales.at).toEqual([1,0,2])
      expect(h.run.hero.p.y).toBeCloseTo(23,1)
      expect(h.go(109.6,-5)&&h.go(109.7,3.2)).toBe(true)
      h.act('steamSwitch');h.wait(6)
      expect(h.run.journal.flags.has('steam')).toBe(true)
      expect(h.go(109,9.4)).toBe(true);h.act('hallLine');h.wait(4)
      expect(h.run.hero.p.y).toBeCloseTo(floorY,1);expect(h.run.hero.p.x).toBeLessThan(80)
   })
   const blow=(h:Hand,i:0|1)=>{const o=vents[i];expect(h.go(o.x,o.n,{near:.25})).toBe(true);h.step({jump:true,hold:true});h.wait(.25,{hold:true});h.step({jump:true,hold:true});h.wait(4.4,{hold:true})}
   const sail=(h:Hand,x:number,n:number)=>{for(let t=0;t<8&&!h.run.hero.grounded;t+=tick)h.step({...(Math.hypot(h.run.hero.p.x-x,-h.run.hero.p.z-n)>.3?h.towards(x,n):{}),hold:true})}
   it('shares its steam between two vents',()=>{
      const h=alone(begin('steam','wheelS')),{steam}=h.run.trail.mill
      h.run.hero.set(at(82,13,floorY),0);h.wait(.3)
      blow(h,0);sail(h,78.6,3);expect(spot(h)[2]).toBeCloseTo(lowDeck.y,1)
      expect(h.go(79.2,3)).toBe(true);h.act('valveB');h.wait(1.5);expect(steam.open).toEqual([true,true])
      blow(h,1);sail(h,73,-6);expect(spot(h)[2]).toBeCloseTo(highDeck.y,1)
      expect(h.go(71.8,-6.8)).toBe(true);h.act('wheelM');h.wait(2)
      // Back to the first deck, and shut the one below.
      h.leap(77.6,-1,{glide:true});expect(spot(h)[2]).toBeCloseTo(lowDeck.y,1)
      expect(h.go(78.4,4.8)).toBe(true);h.shoot('valveA');h.wait(1.5);expect(steam.open).toEqual([false,true])
      blow(h,1);sail(h,78.4,-8.6);expect(spot(h)[2]).toBeCloseTo(perch.y,1)
   })
   it('lets the big wheel roll home',()=>{
      const h=alone(begin('steam','wheelS','wheelM')),{hoop}=h.run.trail.mill
      h.run.hero.set(at(78.4,-8.2,perch.y),0);h.wait(.3)
      const hearts=h.run.journal.hearts
      for(let t=0;t<60&&!hoop.done;t+=tick){
         // Behind it, along the way it points, and not under a crate.
         const w=hoop.way,x=hoop.p.x-w.x*1.4,n=-hoop.p.z+w.z*1.4,p=h.run.hero.p,side=Math.hypot(p.x-x,-p.z-n)
         const danger=[59.4,53].some((c,i)=>{const d=hoop.p.x-c;if(d<1.9||d>3.2)return false;const a=(s:number)=>Math.abs(Math.sin(.6*Math.sin((h.run.t+s)*Math.PI*2/(8*60/108)+[0,1.9][i]))*7.3);return [.2,.4,.6,.8,1].some(s=>a(s)<1.7)})
         if(danger){h.step();continue}
         h.step(side>.9?h.towards(x,n):h.towards(hoop.p.x,-hoop.p.z))
      }
      expect(hoop.done).toBe(true);expect(h.run.journal.hearts).toBeGreaterThan(hearts-2)
      h.wait(6)
      expect(h.go(50.4,-11.4)).toBe(true);h.go(47.6,-14.2,{patience:3});h.wait(3)
      expect(spot(h)[2]).toBeCloseTo(landingY,1)
   })
   it('turns the lift when teeth meet teeth, and only then',()=>{
      const h=begin('wheelS','wheelM','wheelL'),{board,lift}=h.run.trail.mill
      expect(h.go(40.6,-27.4)).toBe(true);h.act('board');expect(board.manned).toBe(true)
      const pick=(id:string)=>{for(let k=0;k<30&&board.cursor.id!==id;k++){const s=slotOf.get(id)!,dx=s.x-board.cursor.x,dy=s.y-board.cursor.y,l=Math.hypot(dx,dy);h.step({east:dx/l,north:-dy/l});h.wait(.06)}expect(board.cursor.id).toBe(id);h.step({interact:true})}
      const hang=(s:Size,id:string)=>{pick(board.at.get(s)!);expect(board.hand).toBe(s);pick(id)}
      // The big one does not fit beside the first.
      hang('L','a');expect(board.hand).toBe('L');pick('w')
      hang('S','a');expect(board.pull).toBe(0);expect(board.chain.length).toBe(1)
      hang('S','y');hang('M','a');expect(board.chain.length).toBe(2);hang('S','b');hang('L','c')
      expect(h.run.journal.flags.has('lift')).toBe(true);expect(board.manned).toBe(false)
      h.wait(9)
      expect(h.go(50,-25)).toBe(true);h.wait(9);expect(lift.up).toBeLessThan(.01)
      expect(h.go(48.6,-14.6)).toBe(true);h.wait(.5)
      expect([h.run.journal.completed,spot(h)[2]]).toEqual([2,cellarY])
      // And up again.
      expect(h.go(50,-19)&&h.go(50,-25)).toBe(true);h.wait(9);expect(lift.up).toBeGreaterThan(.99)
   })
   it('has a cap that takes the first knock, and lanterns polish it',()=>{
      const h=begin('balconyChest'),{run}=h,knock=()=>{run.hero.immune=0;run.hurt(at(0,0,0))}
      knock();expect([run.journal.hearts,run.gifts.capped]).toEqual([3,false])
      knock();expect(run.journal.hearts).toBe(2)
      run.gifts.refill(run.book.get('light1'));expect(run.gifts.capped).toBe(true)
   })
})
