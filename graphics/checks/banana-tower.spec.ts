import {describe,expect,it} from 'vitest'
import {tick} from '../banana/game/run'
import {cellarY,landingY} from '../banana/stage/plan'
import {upY} from '../banana/stage/tower'
import {sizes,slotOf,slots,ways,type Size} from '../banana/stage/wheels'
import {clockwork,fourWheels,hang,sorter} from './sorter'

describe('the sorting tower',()=>{
   it('comes up from the cellar, hangs all four wheels, and rides up and over the bridge',()=>{
      // As he left the lake: the lift still goes down, and the fourth wheel is new.
      fourWheels(sorter([50,-19,cellarY],'board:bac-'))
   },900_000)
   it('tells whoever is stuck at the board where the next wheel goes, until it runs',()=>{
      const h=sorter([40.6,-27.2,landingY],'board:bac-'),{board}=h.run.trail.mill;h.wait(1);h.act('board')
      const told=(o:string)=>{for(let t=0;t<90&&!h.said.at(-1)!.includes(o);t+=tick)h.step();expect(h.said.at(-1)).toContain(o)}
      told('With four in one chain');told('peg above the middle wheel');hang(h,'F','d');told('small wheel has to leave');hang(h,'S','e');expect(board.pull).toBe(-1)
   },900_000)
   it('has one way to turn the lift up, and Pip knows it',()=>{
      const h=sorter([43,-23,landingY]),{board}=h.run.trail.mill,pegs=slots.filter(s=>!s.rack),found:string[]=[]
      const go=(at:[Size,string][])=>{
         if(at.length<sizes.length){const s=sizes[at.length];go([...at,[s,'wxyz'[at.length]]]);for(const p of pegs)if(!at.some(([,id])=>id===p.id))go([...at,[s,p.id]]);return}
         board.at.clear();for(const [s,id] of at)board.at.set(s,id)
         if(at.every(([s,id])=>board.fits(s,slotOf.get(id)!))&&board.pull<0)found.push(at.map(o=>o[1]).join(''))
      }
      go([]);expect(found).toEqual([sizes.map(s=>ways.four.find(o=>o[0]===s)![1]).join('')])
   })
   it('opens all three valves and rides up to the clock',()=>{
      clockwork(sorter([50,-40,upY],'liftUp'))
   },900_000)
})
