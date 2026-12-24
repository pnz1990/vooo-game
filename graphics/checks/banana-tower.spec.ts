import {describe,expect,it} from 'vitest'
import {Journal} from '../banana/game/journal'
import {tick} from '../banana/game/run'
import {at,cellarY,landingY} from '../banana/stage/plan'
import {sizes,slotOf,slots,ways,type Size} from '../banana/stage/wheels'
import {crown,eastLoft,ledgeA,parcels,shelf,street,tower,upY,westLoft} from '../banana/stage/tower'
import {beat} from '../banana/game/stamps'
import {Hand} from './foreman'

const armed=['westSwitch','eastSwitch','feed','light1','press','steam','wheelS','wheelM','wheelL','lift','rootsOpen','sword','doorCut','gateCut','wheelF','light2','light3','tunnel']
export function sorter(where:[number,number,number],...flags:string[]){
   const j=new Journal();j.completed=3;j.checkpoint='light3'
   for(const f of [...armed,...flags])j.flags.add(f)
   const h=new Hand(j)
   h.run.hero.set(at(...where),0);h.run.trail.reset();h.run.hero.immune=0;h.wait(.3)
   return h
}
const tw=(h:Hand)=>h.run.trail.tower
// Off its peg and onto another one, as somebody does it who sees the board.
const hang=(h:Hand,s:Size,id:string)=>{
   const {board}=h.run.trail.mill
   for(const to of [board.at.get(s)!,id]){
      for(let k=0;k<30&&board.cursor.id!==to;k++){const o=slotOf.get(to)!,dx=o.x-board.cursor.x,dy=o.y-board.cursor.y,l=Math.hypot(dx,dy);h.step({east:dx/l,north:-dy/l});h.wait(.06)}
      expect(board.cursor.id).toBe(to);h.step({interact:true});h.wait(.1)
   }
   expect(board.at.get(s)).toBe(id)
}
// Into the mouth of a tube, and out of the other end.
export function post(h:Hand,x:number,n:number){
   for(let t=0;t<5&&!tw(h).tubes.ride;t+=tick)h.step({...h.towards(x,n),hold:true})
   expect(tw(h).tubes.ride,'taken in').toBeDefined()
   for(let t=0;t<9&&(tw(h).tubes.ride||!h.run.hero.grounded);t+=tick)h.step()
   expect(h.run.hero.grounded).toBe(true)
}
export function reception(h:Hand){
   expect(h.go(50,-49)).toBe(true);h.rest()
   expect(h.go(44.6,-49.8)).toBe(true);expect(h.go(43.2,-49.8,{near:.2})).toBe(true);h.wait(1.6)
   expect(tw(h).label).toBe(1)
   expect(h.go(56,-50.6)).toBe(true);post(h,60.4,-49.6)
   expect(h.where[2]).toBeCloseTo(westLoft.y,1)
}
const cut=(h:Hand,id:string)=>{const p=parcels.find(o=>o.id===id)!,{hero}=h.run;for(let k=0;k<3&&!h.run.journal.flags.has(id);k++){const look=Math.atan2(p.x-hero.p.x,hero.p.z+p.n);h.step({look,shoot:true});h.wait(.5,{look})}expect(h.run.journal.flags.has(id),id).toBe(true);h.wait(1)}
export function presents(h:Hand){
   const {hero}=h.run,list=tw(h).parcels.list
   expect(h.go(37.4,-65)).toBe(true);expect(h.go(39.9,-68,{near:.25})).toBe(true)
   cut(h,'gift1')
   h.leap(44.6,-69);expect(h.where[2]).toBeCloseTo(46,1)
   expect(h.go(48,-69.8,{near:.25})).toBe(true);cut(h,'gift2')
   // Whoever sits in it gets the thorn as well.
   for(let k=0;k<4&&h.run.patrol.some(e=>e.out&&e.hit<0&&e.p.distanceTo(hero.p)<9);k++){h.step({shoot:true,look:Math.PI/2});h.wait(.9,{guard:true,look:Math.PI/2})}
   h.leap(52.6,-71.6);expect(h.where[2]).toBeCloseTo(46.6,1)
   expect(h.go(56,-71.2,{near:.2})).toBe(true);cut(h,'gift3')
   for(let t=0;t<9&&!(list[2].x<59.8&&list[2].core.vx!<0);t+=tick)h.step()
   h.leap(list[2].x,-70.4);expect(h.where[2]).toBeCloseTo(47.2,1)
   for(let t=0;t<9;t+=tick){const x=list[2].x+1;if(Math.abs(hero.p.x-x)<.3&&-hero.p.z> -67.6)break;h.step({...h.towards(x,-67.2)})}
   h.leap(62.4,-64.6);expect(h.where[2]).toBeCloseTo(ledgeA.y,1)
   expect(h.go(64.2,-62.4)).toBe(true);h.act('airA');h.rest()
}
// How long before this stamp comes down again.
const until=(h:Hand,o:{beat?:number})=>{const k=((tw(h).stamps.t/beat-o.beat!)%4+4)%4;return (4-k)*beat}
// He walks onto the ring and with it, round the stamps that do not fit.
export function round(h:Hand,mark:number){
   const {hero}=h.run,t_=tw(h),goal={1:[45.2,-62],2:[50,-57.2],3:[50,-66.8]}[mark as 1|2|3] as [number,number],end={1:[38,-62],2:[50,-50],3:[50,-73.4]}[mark as 1|2|3] as [number,number]
   for(let t=0;t<40;t+=tick){
      const x=hero.p.x-50,n=62-hero.p.z,d=Math.hypot(x,n),a=Math.atan2(x,n)
      if(Math.hypot(hero.p.x-end[0],-hero.p.z-end[1])<.5)return
      if(d>9.2&&Math.hypot(hero.p.x-end[0],-hero.p.z-end[1])<4){h.step({...h.towards(...end),hold:true});continue}
      // The next stamp on the way, and whether it will be down when he gets there.
      const ahead=t_.stamps.heads.filter(e=>e.o.id.startsWith('ring')).map(e=>({e,g:((Math.atan2(e.o.x-50,e.o.n+62)-a)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)})).sort((p,q)=>p.g-q.g)[0]
      const wait=ahead.g<.75&&ahead.g>.22&&until(h,ahead.e.o)<1.1
      const want=Math.atan2(end[0]-50,end[1]+62),left=((want-a)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)
      if(left<.16||left>6.1){h.step({...h.towards(...end),hold:true});continue}
      const b=a+(wait?-.30:.5),R=6.9+(d<6.2||d>7.6?0:0)
      h.step({...h.towards(50+Math.sin(b)*R,-62+Math.cos(b)*R),hold:true})
   }
   void goal
   expect('round').toBe('lost at '+h.where.join())
}
// Gate by gate, with the label it wants, against the belt.
export function stamping(h:Hand){
   const {hero}=h.run,t_=tw(h),to=(x:number,n:number,ok:()=>boolean,patience=14)=>{for(let t=0;t<patience;t+=tick){if(ok())return true;h.step({...h.towards(x,n),hold:true})}return false}
   const under=(id:string)=>{const o=t_.stamps.heads.find(e=>e.o.id===id)!.o;expect(to(o.x,o.n,()=>t_.label===o.mark&&t_.stamps.heads.find(e=>e.o.id===id)!.struck<.4),id).toBe(true)}
   const past=(id:string,n:number,x:number)=>{const o=t_.stamps.heads.find(e=>e.o.id===id)!.o
      for(let t=0;t<9&&!(until(h,o)>1.95);t+=tick)h.step({...h.towards(o.x-o.along-.75,n),hold:true})
      expect(to(x,n,()=>hero.p.x>o.x+o.along+.3),'past '+id).toBe(true)}
   under('street1');expect(to(47,street.mid,()=>hero.p.x>46.3),'gate 0').toBe(true)
   under('street2');past('street3',street.mid,52.6);expect(to(54,street.mid,()=>hero.p.x>53.6),'gate 1').toBe(true)
   under('street4')
   // The last two fall one right after the other. One run takes both.
   {const o=t_.stamps.heads.find(e=>e.o.id==='street5')!.o
      for(let t=0;t<9&&!(until(h,o)>1.4&&until(h,o)<1.6&&hero.p.x>55);t+=tick)h.step({...h.towards(55.3,street.mid),hold:true})
      for(let t=0;t<3&&hero.p.x<60;t+=tick)h.step({...h.towards(62,street.mid),dash:true,hold:true})}
   expect(t_.label).toBe(3);expect(to(62,street.mid,()=>hero.p.x>61),'gate 2').toBe(true)
}
// Onto a tray that comes by, and off at the top.
export function ride(h:Hand,from:[number,number],off:[number,number],y:number){
   const {hero}=h.run,{list}=tw(h).trays
   expect(h.go(...from,{near:.2})).toBe(true)
   for(let t=0;t<9;t+=tick){
      if(list.some(b=>(b.x0+b.x1)/2>51&&b.vy!>0&&b.y1<hero.p.y+.12&&b.y1>hero.p.y-.5))break
      h.step()
   }
   for(let t=0;t<2&&!(hero.p.x<53.1&&hero.p.x>51.7&&hero.grounded);t+=tick)h.step({...h.towards(52.4,-62),hold:true})
   for(let t=0;t<40&&hero.p.y<y+.05;t+=tick)h.step({...(Math.hypot(hero.p.x-52.4,62-hero.p.z)>.4?h.towards(52.4,-62):{})})
   for(let t=0;t<2&&!(hero.grounded&&Math.abs(hero.p.y-y)<.05);t+=tick)h.step({...h.towards(...off),hold:true})
   expect(h.where[2]).toBeCloseTo(y,1)
}
export function up(h:Hand){
   const {hero}=h.run,list=tw(h).parcels.list
   ride(h,[54.3,-62],[52.4,-58.4],crown.y)
   expect(h.go(48,-58.5)).toBe(true);expect(h.go(47.66,-58.5,{near:.15})).toBe(true);cut(h,'gift4')
   h.leap(43.6,-58.5);expect(h.where[2]).toBeCloseTo(71.2,1)
   expect(h.go(42,-62,{near:.2})).toBe(true);cut(h,'gift5')
   h.leap(41.6,-66);expect(h.where[2]).toBeGreaterThan(71.7)
   expect(h.go(45.2,-68,{near:.25})).toBe(true);cut(h,'gift6')
   for(let t=0;t<9&&!(list[5].x<50.2&&list[5].core.vx!<0&&list[4].core.vy!>0);t+=tick)h.step()
   h.leap(list[5].x-1.4,-70.4);expect(h.where[2]).toBeCloseTo(74.1,1)
   for(let t=0;t<9;t+=tick){const x=list[5].x+3.4;if(Math.abs(hero.p.x-x)<.25&&list[5].core.vx!>0)break;h.step({...h.towards(x,list[5].n)})}
   h.leap(59,-72);expect(h.where[2]).toBeCloseTo(shelf.y,1)
   expect(h.go(63.6,-70)).toBe(true);expect(h.go(63.6,-58.4)).toBe(true);h.rest()
   expect(h.where[2]).toBeCloseTo(tower.floor,1)
   expect(h.go(52,-59.6)).toBe(true);h.wait(.3);expect(h.run.journal.completed).toBe(4)
}
describe('the sorting tower',()=>{
   it('comes up from the cellar, hangs all four wheels, and rides up and over the bridge',()=>{
      // As he left the lake: the lift still goes down, and the fourth wheel is new.
      const h=sorter([50,-19,cellarY],'board:bac-'),{lift,board}=h.run.trail.mill,{journal}=h.run
      expect(h.go(50,-25)).toBe(true);for(let t=0;t<12&&!(lift.y1>landingY-.01);t+=tick)h.step()
      expect(h.where[2]).toBeCloseTo(landingY,1)
      expect(h.go(44,-25)&&h.go(40.6,-27.2)).toBe(true);expect(h.run.objective().hint).toBe('Hang the fourth wheel on the board')
      h.act('board');expect(board.manned).toBe(true);expect(slotOf.get(board.at.get('F')!)!.id).toBe('w')
      // With nothing but the stick and one button.
      hang(h,'F','d');expect(journal.flags.has('liftUp')).toBe(false);expect(h.said.at(-1)).toContain('the lift still goes down')
      expect(h.run.objective().hint).toBe('Get all four wheels into one chain')
      hang(h,'S','e');expect(journal.flags.has('liftUp')).toBe(true);expect(board.manned).toBe(false);h.rest()
      expect(h.run.objective().hint).toBe('Up with the freight lift')
      expect(h.go(44,-25)&&h.go(50,-25)).toBe(true);for(let t=0;t<12&&!(lift.y1>upY-.01);t+=tick)h.step()
      expect(h.where[2]).toBeCloseTo(upY,1)
      expect(h.go(50,-34)).toBe(true);expect(h.go(50,-49)).toBe(true);h.rest()
      expect(journal.flags.has('shaft')).toBe(true)
   },60000)
   it('tells whoever is stuck at the board where the next wheel goes, until it runs',()=>{
      const h=sorter([40.6,-27.2,landingY],'board:bac-'),{board}=h.run.trail.mill;h.wait(1);h.act('board')
      const told=(o:string)=>{for(let t=0;t<90&&!h.said.at(-1)!.includes(o);t+=tick)h.step();expect(h.said.at(-1)).toContain(o)}
      told('With four in one chain');told('peg above the middle wheel');hang(h,'F','d');told('small wheel has to leave');hang(h,'S','e');expect(board.pull).toBe(-1)
   },60000)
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
      const h=sorter([50,-40,upY],'liftUp'),t_=tw(h)
      reception(h);presents(h)
      // Under the star, down again, and into the same tube.
      expect(h.go(63.2,-58.4,{near:.2})).toBe(true);h.wait(1.6);expect(t_.label).toBe(2)
      expect(h.go(64.4,-57)).toBe(true);expect(h.go(64.2,-51.6)).toBe(true);h.wait(.5)
      expect(h.go(57,-51.4)).toBe(true);post(h,60.4,-49.6)
      expect(h.where[2]).toBeCloseTo(eastLoft.y,1)
      for(let t=0;t<20&&t_.label!==3;t+=tick)h.step()
      expect(t_.label).toBe(3)
      // Onto the ring, and round to the flap with the leaf.
      expect(h.go(60,-62)).toBe(true);round(h,3)
      expect(h.go(51.4,-73.6)).toBe(true);h.act('airB');h.rest()
      expect(h.go(50,-74.6)).toBe(true);post(h,50,-76.2)
      stamping(h)
      expect(h.go(64.2,-70.4)).toBe(true);h.act('airC');h.rest()
      expect(h.go(62.4,-64.4)).toBe(true);expect(h.go(60.6,-62)).toBe(true)
      up(h)
   },60000)
})
