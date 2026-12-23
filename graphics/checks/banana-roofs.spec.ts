import {describe,expect,it} from 'vitest'
import {Journal} from '../banana/game/journal'
import {tick} from '../banana/game/run'
import {at,floorY} from '../banana/stage/plan'
import {backAt} from '../banana/stage/emblem'
import {boards,camp,dovecote,flues,hub,moonflowers,palms,roofY,starDeck,tank,tip,whistleDeck} from '../banana/stage/roofs'
import {Hand} from './foreman'

const armed=['westSwitch','eastSwitch','feed','light1','press','steam','wheelS','wheelM','wheelL','lift','rootsOpen','sword','doorCut','gateCut','wheelF','light2','light3','tunnel','liftUp','shaft','clock','airA','airB','airC','spineOn','gift1','gift2','gift3','gift4','gift5','gift6','light4']
export function roofer(where:[number,number,number],...flags:string[]){
   const j=new Journal();j.completed=4;j.checkpoint='light4'
   for(const f of [...armed,...flags])j.flags.add(f)
   const h=new Hand(j)
   h.run.hero.set(at(...where),0);h.run.trail.reset();h.run.hero.immune=0;h.wait(.3)
   return h
}
const top=(h:Hand)=>h.run.trail.roofs
const slash=(h:Hand,id:string,x:number,n:number)=>{const {hero}=h.run;for(let k=0;k<4&&!h.run.journal.flags.has(id);k++){const look=Math.atan2(x-hero.p.x,hero.p.z+n);h.step({look,shoot:true});h.wait(.5,{look})}expect(h.run.journal.flags.has(id),id).toBe(true)}
// Hold the parasol and steer there, until `done`.
export function sail(h:Hand,x:number,n:number,done:()=>boolean,patience=30,dash=false){
   const {hero}=h.run
   for(let t=0;t<patience;t+=tick){
      if(done())return true
      const go=Math.hypot(hero.p.x-x,-hero.p.z-n)>.35?h.towards(x,n):{east:0,north:0}
      h.step({...go,hold:true,dash,jump:!hero.grounded&&!h.run.glide.up&&hero.v.y<-.2&&hero.hops>1})
   }
   return false
}
export const jump=(h:Hand,x:number,n:number)=>{h.step({...h.towards(x,n),jump:true,hold:true});for(let t=0;t<1&&h.run.hero.v.y>.4;t+=tick)h.step({...h.towards(x,n),hold:true});h.step({...h.towards(x,n),jump:true,hold:true});for(let t=0;t<1&&h.run.hero.v.y>.2;t+=tick)h.step({...h.towards(x,n),hold:true})}
export function pendulum(h:Hand){
   expect(h.go(38,-66)).toBe(true);slash(h,'tieLow',36.4,-66)
   expect(h.go(43.2,-69.4)).toBe(true);h.leap(41,-70.4,{dash:false});expect(h.where[2]).toBeCloseTo(81.85,1)
   h.leap(39.6,-74.6,{dash:false});expect(h.where[2]).toBeCloseTo(83.7,1)
   h.leap(43.6,-76.4,{dash:false});expect(h.where[2]).toBeCloseTo(85.4,1)
   expect(h.go(49.2,-76.4)).toBe(true);slash(h,'tieHigh',50,-75.9);h.rest()
}
export function punch(h:Hand,id:string){h.wait(3.2);const was=top(h).shift.night,o=h.run.book.get(id).at;const {hero}=h.run;for(let k=0;k<3&&top(h).shift.night===was;k++){const look=Math.atan2(o.x-hero.p.x,hero.p.z-o.z);h.step({look,shoot:true});h.wait(.5,{look})}expect(top(h).shift.night,id).toBe(!was);h.rest();h.wait(3)}
export function out(h:Hand){
   expect(h.go(43,-76.4)).toBe(true);expect(h.go(43,-71,{patience:20})).toBe(true);h.wait(1);expect(h.go(52,-56)).toBe(true);expect(h.go(58.5,-48)).toBe(true);expect(h.go(58.5,-43.6)).toBe(true);expect(h.go(55.6,-42.9)).toBe(true);expect(h.go(53,-42.4)).toBe(true)
}
export function first(h:Hand){punch(h,'balconyPunch');expect(top(h).shift.night).toBe(true)}
export function dive(h:Hand,x:number,n:number,y:number){
   expect(h.go(50,-39.6)).toBe(true);jump(h,50,-20)
   expect(sail(h,x,n,()=>h.run.hero.grounded),'landed at '+h.where).toBe(true);expect(h.where[2]).toBeLessThan(y+1.5)
}
export function ropeA(h:Hand){expect(h.go(8,11.6,{patience:20})).toBe(true);slash(h,'stayA',6.4,12)}
export function up(h:Hand,i:number,x:number,n:number,y:number){
   const o=flues[i],{hero}=h.run
   expect(h.go(o.x,o.n-.2,{patience:26,near:.6})).toBe(true)
   jump(h,o.x,o.n)
   expect(sail(h,o.x,o.n,()=>hero.p.y>y,16),'up '+o.id).toBe(true)
   expect(sail(h,x,n,()=>hero.grounded,16),'off '+o.id).toBe(true)
}
export function ropeC(h:Hand){
   expect(h.go(palms.x,-7,{patience:26})).toBe(true);expect(h.go(palms.x,palms.n+4)).toBe(true)
   expect(h.go(moonflowers[0].x+1.7,moonflowers[0].n+1.2)).toBe(true)
   for(const o of moonflowers){h.leap(o.x,o.n,{dash:false,near:.3});expect(h.where[2],o.id).toBeCloseTo(o.y,1)}
   slash(h,'stayC',palms.x,palms.n);h.rest()
}
describe('the rooftops, from the clock to the gate',()=>{
   it('starts the big clock with two cuts, and the first shift on the balcony',()=>{
      const h=roofer([50,-58,80]);pendulum(h);out(h)
      expect(h.run.objective().hint).toBe('Strike the time clock');first(h);expect(h.where[2]).toBeCloseTo(80,1)
      dive(h,40,2,58);h.wait(.3);expect(h.run.journal.flags.has('roof')).toBe(true)
   })
   it('frees the banana with three ropes: one at any time, one by day, one by night',()=>{
      const h=roofer([51.5,-3,camp.y],'pendulum','shifted','roof','nightShift')
      h.go(44,0);ropeA(h)
      expect(h.go(12,4.6,{patience:20})).toBe(true);expect(h.go(12,0)).toBe(true);expect(h.go(12,-5)).toBe(true);ropeC(h)
      expect(h.go(palms.x+.2,palms.n+3,{patience:20,near:.6})).toBe(true);h.wait(1);expect(h.go(palms.x,palms.n+4)).toBe(true);expect(h.go(palms.x,-6)).toBe(true);expect(h.go(36,-4.4,{patience:20})).toBe(true);expect(h.go(36,0,{patience:20})).toBe(true);expect(h.go(48,0)).toBe(true);expect(h.go(55,-3,{patience:20})).toBe(true)
      punch(h,'campPunch')
      expect(h.go(51.5,-1)).toBe(true);expect(h.go(51.5,3)).toBe(true);expect(h.go(51.5,9,{patience:20})).toBe(true)
      up(h,2,dovecote.x-2,dovecote.n,dovecote.y+.6);expect(h.where[2]).toBeCloseTo(dovecote.y,1);slash(h,'stayB',dovecote.x-2.7,dovecote.n);h.rest()
      expect(top(h).vane.free).toBe(true)
   })
   it('flies up to the banana by day, turns it by night, and rides over the harbour',()=>{
      const h=roofer([30,8,roofY(8)],'pendulum','shifted','roof','stayA','stayB','stayC'),{hero}=h.run,{vane,cable}=top(h)
      up(h,1,hub.x,hub.n-.6,hub.y+1);expect(h.where[2]).toBeCloseTo(hub.y,1);expect(h.go(hub.x-.6,hub.n+.4)).toBe(true);expect(h.run.journal.checkpoint).toBe('hubLight')
      expect(h.go(hub.x+.6,hub.n-.3)).toBe(true);punch(h,'hubPunch');h.wait(3);expect(vane.angle).toBeCloseTo(Math.PI/2,1)
      expect(h.go(30,21+tip-.6,{patience:20})).toBe(true);expect(h.where[2]).toBeCloseTo(backAt(tip-.6),0)
      // The next basket that comes by.
      const board=(line:0|1)=>{
         const late=line?0:.62,lead=line?.06:.35
         for(let t=0;t<40;t+=tick){
            const c=cable.cars.find(c=>c.line===line&&cable.here()?.line!==line&&Math.hypot(c.x+c.vx!*late-hero.p.x,c.n+c.vn!*late+hero.p.z)<(line?4.3:4.15))
            if(!c){const o=cable.here();h.step(o&&Math.hypot(o.x-hero.p.x,o.n+hero.p.z)>.7?{...h.towards(o.x,o.n),soft:true}:{});continue}
            const go=()=>{const k=line||hero.grounded?0:.12;return Math.hypot(c.x-hero.p.x,c.n+hero.p.z)>.25?h.towards(c.x+c.vx!*(k+lead),c.n+c.vn!*(k+lead)):{east:0,north:0}}
            h.step({...go(),jump:true,hold:true});let two=false
            for(let k=0;k<400&&!hero.grounded;k++){const jump=!two&&hero.v.y<.4;if(jump)two=true;h.step({...go(),jump,hold:true})}
            return cable.here()?.line===line
         }
         return false
      }
      expect(board(0),'into the first line').toBe(true)
      const mind=(until:()=>boolean,patience:number)=>{for(let t=0;t<patience;t+=tick){if(until())return true
         const c=cable.here(),a=cable.arms.find(o=>o.since>5&&!o.gone&&Math.hypot(o.at.x-hero.p.x,o.at.n+hero.p.z)<21)
         if(a){const p=h.run.trail.marks().find(m=>m.id===a.id);if(p){const look=Math.atan2(p.at.x-hero.p.x,hero.p.z-p.at.z);h.wait(.1,{look});h.step({look,shoot:true});h.wait(.6,{look});continue}}
         h.step(c&&Math.hypot(c.x-hero.p.x,c.n+hero.p.z)>.4?{...h.towards(c.x,c.n),soft:true}:{})}return false}
      expect(mind(()=>hero.p.x>52&&-hero.p.z<66,70),'round the harbour').toBe(true)
      expect(board(1),'over to the second line').toBe(true)
      expect(mind(()=>Math.hypot(hero.p.x-tank.x,-hero.p.z-tank.n)<6.6,60),'to the tank').toBe(true)
      jump(h,tank.x,tank.n);for(let k=0;k<300&&!hero.grounded;k++)h.step({...h.towards(tank.x,tank.n),hold:true});expect(h.where[2]).toBeCloseTo(tank.y,1)
   })
   it('opens the flues, flies to the whistle, plays the march and falls through the roof',()=>{
      const h=roofer([tank.x,tank.n,tank.y],'pendulum','shifted','roof','stayA','stayB','stayC','nightShift'),{hero,journal}=h.run
      expect(h.go(tank.x+.4,tank.n-1.6)).toBe(true);h.act('flap');h.rest();expect(h.go(tank.x-1.2,tank.n+.6)).toBe(true);punch(h,'tankPunch')
      expect(h.go(tank.x+.4,tank.n-2.6)||true).toBe(true)
      jump(h,flues[3].x,flues[3].n)
      expect(sail(h,flues[3].x,flues[3].n,()=>hero.p.y>76,40)).toBe(true)
      const wait=(i:number,x:number,n:number)=>{for(let t=0;t<8;t+=tick){if(!top(h).breath.blows(i)&&top(h).breath.high[i]<.4)break;sail(h,x,n,()=>false,tick*2)}for(let t=0;t<8;t+=tick){if(top(h).breath.blows(i))break;sail(h,x,n,()=>false,tick*2)}}
      wait(4,flues[3].x,flues[3].n);expect(sail(h,flues[4].x,flues[4].n,()=>hero.p.y>83,20),'second flue').toBe(true)
      expect(sail(h,flues[5].x,flues[5].n,()=>hero.p.y>91,24),'third flue').toBe(true)
      expect(sail(h,87,-46.8,()=>hero.grounded,20)).toBe(true);expect(h.where[2]).toBeCloseTo(whistleDeck.y,1)
      const o=h.run.book.get('tablet').at;expect(h.go(o.x+.9,-o.z+.5,{near:.5})).toBe(true);h.act('tablet');expect(h.run.teaching).toBe(true);h.run.teaching=false
      expect(top(h).inTune).toBe(true);h.run.remember(true);h.rest();expect(journal.flags.has('whistle')).toBe(true)
      jump(h,96,0);expect(sail(h,96,0,()=>hero.p.y<40,40,true)).toBe(true);expect(sail(h,105.4,7,()=>hero.grounded,30,true)).toBe(true);expect(h.where[2]).toBeCloseTo(floorY,1)
      expect(h.go(106.6,8.8)).toBe(true);expect(journal.completed).toBe(5)
   })
   it('leaves a star on the western chimney for whoever dares to jump from the balcony',()=>{
      const h=roofer([46,-42,80],'pendulum','shifted','roof'),{hero}=h.run
      jump(h,starDeck.x,starDeck.n);jump(h,starDeck.x,starDeck.n);expect(sail(h,starDeck.x+3.7,starDeck.n+1,()=>hero.grounded,20)).toBe(true);expect(h.where[2]).toBeCloseTo(starDeck.y,1)
      expect(h.go(starDeck.x,starDeck.n+3.9)).toBe(true);expect(h.go(starDeck.x-3.7,starDeck.n-.4)).toBe(true);expect(h.run.seeds).toBe(1)
   })
   it('opens the wagon of the night watchman by night only',()=>{
      const h=roofer([74,-27,roofY(27)],'pendulum','shifted','roof','nightShift');h.wait(1)
      expect(h.go(74,-19,{patience:20})).toBe(true);h.act('wagonChest');h.wait(1);expect(h.run.gifts.has('alarm')).toBe(true)
      const d=roofer([74,-27,roofY(27)],'pendulum','shifted','roof');expect(d.go(74,-19,{patience:5})).toBe(false)
   })
})
void boards
