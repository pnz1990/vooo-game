import {beforeAll,describe,expect,it,vi} from 'vitest'
import {tick} from '../banana/game/run'
import {alley,at,cellarY,cradle,far,floorY,gantryY,isle,northBank,plates,rafts,sluice,tide} from '../banana/stage/plan'
import {film} from './film'
import {begin,type Hand} from './foreman'

// The Underworks. A bot does what somebody would do who has read the signs.
const alone=(h:Hand)=>{for(const e of h.run.enemies)e.hit=9;return h}
const till=(h:Hand,ok:()=>boolean,most=14)=>{for(let t=0;t<most&&!ok();t+=tick)h.step();expect(ok()).toBe(true)}
const down=['press','steam','wheelS','wheelM','wheelL','lift','light1']
export function below(...flags:string[]){
   const h=begin(...down,...flags);h.run.journal.completed=2;h.run.journal.checkpoint='light2';h.run.resume();h.wait(.5)
   return h
}
const slash=(h:Hand,flag:string)=>{h.step({shoot:true});h.wait(.3);expect(h.run.journal.flags.has(flag)).toBe(true)}
const place=(h:Hand,x:number,n:number,y:number,yaw=0)=>{h.run.hero.set(at(x,n,y),yaw);h.wait(.2);expect(h.run.hero.p.y).toBeCloseTo(y,1)}
const armed=['rootsOpen','sword','doorCut','gateCut']
beforeAll(()=>{vi.stubGlobal('matchMedia',()=>({matches:false}))})
// The camera of the game looks on, and has to see him all the way.
const watched=(h:Hand)=>{const {seen,where}=film(h);return (most=0)=>expect([seen.hidden<6,seen.close<9,seen.jumps<=most,seen.ducks<7,seen.frames>900],where.join(' | ')).toEqual([true,true,true,true,true])}
describe('the underworks',()=>{
   it('gives the thorn to whoever lights all three bulbs, and cuts the way out with it',()=>{
      const h=alone(below()),{roots}=h.run.trail.deep
      const clear=watched(h)
      expect(h.go(50,-15.2)&&h.go(60,-15.2)&&h.go(69,-17)&&h.go(69,-19.6)&&h.go(67.4,-21.4)).toBe(true)
      expect(h.run.trail.deep.prompt(h.run.book.get('sword'))).toBe('')
      const fire=(i:number)=>{
         const p=roots.bulb(i),{hero}=h.run,look=Math.atan2(p.x-hero.p.x,hero.p.z-p.z)
         h.wait(.12,{look});h.step({look,shoot:true});h.wait(.75,{look})
      }
      till(h,()=>roots.petals>.9);fire(2);fire(0);fire(1);if(!h.run.journal.flags.has('rootsOpen'))fire(1)
      expect(h.run.journal.flags.has('rootsOpen')).toBe(true);h.rest()
      expect(h.go(69.4,-19)).toBe(true);h.act('sword');h.wait(1)
      expect(h.said).toContain('prize:sword')
      // The briars have closed behind him. The chest first.
      expect(h.go(65.4,-15.2)).toBe(true);slash(h,'cageCut')
      expect(h.go(65.4,-13.9)).toBe(true);h.act('cageChest');h.wait(.4);expect(h.run.gifts.has('whirl')).toBe(true)
      expect(h.go(62.6,-15.2)).toBe(true);expect(h.go(58,-15.2,{patience:2})).toBe(false)
      slash(h,'doorCut');expect(h.go(58,-15.2)&&h.go(50,-13)&&h.go(50,-9.6)).toBe(true)
      slash(h,'gateCut');h.rest();expect(h.go(50,-5)).toBe(true)
      clear()
   })
   it('empties the lake, looses the rafts and fills it again',()=>{
      const h=alone(below(...armed)),lake=h.run.trail.deep.tide
      const clear=watched(h)
      expect(h.go(50,-13)&&h.go(50,-5)&&h.go(27.4,-6.1)&&h.go(25.9,-5.6)).toBe(true)
      h.act('winch');h.rest();till(h,()=>lake.low)
      expect(h.go(40,-6)&&h.go(57,-4.6)&&h.go(71,-4.6)&&h.go(72.2,5.2)).toBe(true)
      expect(h.run.hero.p.y).toBeCloseTo(tide.causeway,1)
      expect(h.go(48.2,5.2)).toBe(true);slash(h,'raftA')
      expect(h.go(72.2,5.2)&&h.go(72.2,17.5)&&h.go(61,18.2)).toBe(true);slash(h,'raftB')
      // Along the wall, past where it spits, to a chest that is mostly under it.
      expect(h.go(61.5,22.9)).toBe(true)
      for(const o of h.run.trail.deep.swings.spouts){
         expect(h.go(o.x+1.5,22.9)).toBe(true);till(h,()=>o.on===0);expect(h.go(o.x-1.5,22.9,{dash:true})).toBe(true)
      }
      expect(h.go(36.8,22.6)).toBe(true);slash(h,'raftC')
      h.leap(33.8,21.5);expect(h.go(30.6,21.7)).toBe(true);expect(h.go(25.2,21.7)).toBe(true);h.act('tideChest');h.wait(.4)
      // And all the way back.
      h.leap(33.8,21.5);expect(h.go(37.4,22.9)).toBe(true)
      for(const o of [...h.run.trail.deep.swings.spouts].reverse()){
         expect(h.go(o.x-1.5,22.9)).toBe(true);till(h,()=>o.on===0);expect(h.go(o.x+1.5,22.9,{dash:true})).toBe(true)
      }
      expect(h.go(61.5,22.9)&&h.go(61.5,17.5)&&h.go(72.2,17.5)&&h.go(72.2,-4.4)&&h.go(69.8,-4.6)&&h.go(57,-4.6)).toBe(true)
      expect(h.go(40.6,-6.2)&&h.go(26.6,-6)&&h.go(24.5,-1.6)).toBe(true)
      h.step({shoot:true});h.wait(.3);expect(lake.up).toBe(false);h.rest();till(h,()=>lake.high)
      for(const b of lake.rafts)expect(b.y1).toBeGreaterThan(0)
      expect(h.run.falls).toBe(0)
      clear()
   })
   it('crosses on the rafts and shoots up with the basket',()=>{
      const h=alone(below(...armed,'raftA','raftB','raftC')),{hero}=h.run
      const clear=watched(h)
      expect(h.go(50,-13)&&h.go(50,-5)&&h.go(45,-2.2)).toBe(true)
      expect(h.leap(rafts[0].x,rafts[0].n)).toBe(true);expect(hero.p.y).toBeGreaterThan(.1)
      expect(h.go(45,7)&&h.leap(45,14.2)).toBe(true);expect(hero.p.y).toBeCloseTo(isle.y,1)
      // The third one is the way to a chest.
      expect(h.go(41.5,19)&&h.leap(rafts[2].x,rafts[2].n)).toBe(true);expect(h.go(32.6,21.5)&&h.leap(25.4,21.5)).toBe(true)
      expect(h.go(24.2,22.4)).toBe(true);h.act('ledgeChest');h.wait(.4)
      expect(h.go(26,21.5)&&h.leap(33,21.5)&&h.go(35,20.6)&&h.leap(42,18.4)).toBe(true)
      expect(h.go(50,18.6)&&h.leap(rafts[1].x,rafts[1].n)&&h.go(59.4,20)&&h.leap(66.6,24)).toBe(true);expect(hero.p.y).toBeCloseTo(northBank.y,1)
      expect(h.go(72,25.8)&&h.go(75,25.8)).toBe(true);slash(h,'basket')
      till(h,()=>hero.p.y>gantryY-.03,4);h.wait(1.6)
      expect(h.go(70,25.8)).toBe(true);expect(hero.p.y).toBeCloseTo(gantryY,1)
      expect(h.run.falls).toBe(0)
      clear()
   })
   it('cuts the three roots up there, and takes the wheel out of the knot',()=>{
      const h=alone(below(...armed,'raftA','raftB','raftC','basket')),{hero,trail:{deep}}=h.run
      const clear=watched(h)
      place(h,70,25.8,gantryY)
      // Past the vats in the west.
      for(const [i,x] of alley.vats.entries()){
         const o=deep.swings.vats[i];expect(h.go(x+1.9,24.5)).toBe(true)
         till(h,()=>Math.abs(o.n-24.5)>1.1&&Math.sign(o.v)===Math.sign(o.n-24.5));expect(h.go(x-1.9,24.5,{dash:true})).toBe(true)
      }
      const three=(id:string)=>{for(let k=0;k<3;k++){h.step({shoot:true});h.wait(.5)}expect(h.run.journal.flags.has(id)).toBe(true);h.rest()}
      expect(h.go(38.2,24.9)).toBe(true);three('rootW');expect(h.run.journal.hearts).toBe(3)
      place(h,80,24.5,gantryY);expect(h.go(92,24.5,{dash:true})&&h.go(102.8,23.4,{dash:true})).toBe(true);three('rootE')
      // Two plates in the south.
      place(h,68.2,23.4,gantryY);slash(h,'swingA');h.wait(3.4)
      const [a,b]=deep.swings.plates
      const over=(p:{x:number;n:number;y1:number},from:()=>number,ok:()=>boolean)=>{till(h,ok);void from;h.step({...h.towards(p.x,p.n),jump:true,hold:true,dash:true});let two=false;for(let t=0;t<5&&!(hero.grounded&&t>.1);t+=tick){const o={...h.towards(p.x,p.n),hold:true,dash:true};if(!two&&hero.v.y<.5){two=true;h.step({...o,jump:true})}else h.step(Math.hypot(p.x-hero.p.x,p.n+hero.p.z)<.3?{hold:true}:o)}}
      expect(h.go(67.6,22)).toBe(true)
      over(a,()=>0,()=>a.lean>.2&&a.vn!>0);expect(deep.swings.on(a)).toBe(true)
      slash(h,'swingB');h.wait(3.2);expect(deep.swings.on(a)).toBe(true)
      over(b,()=>0,()=>a.lean<-.5&&a.vn!<0);expect(deep.swings.on(b)).toBe(true)
      const south={x:62,n:-1.6,y1:gantryY};over(south,()=>0,()=>b.lean<-.2);expect(hero.p.y).toBeCloseTo(gantryY,1)
      expect(h.go(60.2,-3.2)).toBe(true);three('rootS')
      expect(deep.roots.left).toBe(0);till(h,()=>deep.roots.bloom>.97)
      // Down to it, and home the short way.
      expect(h.go(64.4,-1)).toBe(true);h.leap(78,4.6,{glide:true,patience:9});expect(hero.p.y).toBeCloseTo(far.y,1)
      expect(h.go(82.6,5)).toBe(true);h.act('wheelF');h.wait(1);expect(h.said).toContain('prize:wheelF')
      expect(h.go(84,3.4)&&h.go(94.4,3.6)&&h.go(96.4,3.9)).toBe(true);h.wait(.4);expect(h.run.journal.completed).toBe(3)
      expect(h.go(99,-6)&&h.go(99,-16)&&h.go(86.4,-16)).toBe(true);slash(h,'tunnel');h.rest()
      expect(h.go(75,-16)&&h.leap(71,-16.9,{two:false})&&h.go(69,-16.9)&&h.go(62.6,-15.2)&&h.go(50,-15.2)&&h.go(50,-22)).toBe(true)
      expect(h.run.falls).toBe(0)
      clear(2)
   })
   it('opens a tin with the thorn, and with nothing else',()=>{
      const h=below(...armed),[tin]=h.run.tins
      h.run.trail.deep.tide.wind();h.wait(8)
      for(const e of h.run.enemies)if(e!==tin)e.hit=9
      place(h,tin.p.x+1.2,5.2,tide.causeway,-Math.PI/2);h.run.hero.immune=30
      tin.pop(h.run);expect(tin.hit).toBe(-1);tin.bop(h.run);expect([tin.hit,tin.mood]).toEqual([-1,'dizzy'])
      h.go(tin.p.x+1,5.2,{patience:1});h.step({shoot:true});h.wait(.3);expect([tin.bare,tin.hit]).toEqual([true,-1])
      h.wait(.3);tin.p.set(h.run.hero.p.x-.9,h.run.hero.p.y,h.run.hero.p.z);h.step({shoot:true});h.wait(.3);expect(tin.hit).toBeGreaterThanOrEqual(0)
   })
   it('lets nobody drown: the syrup gives him back where he stood',()=>{
      const h=alone(below(...armed));place(h,50,-3,cellarY);h.wait(.6)
      h.leap(50,6,{dash:false});h.wait(2.4);expect(h.run.falls).toBe(1);expect(h.run.hero.p.y).toBeCloseTo(cellarY,1);expect(h.run.journal.hearts).toBe(2)
   })
})
void cradle;void floorY;void plates;void sluice
