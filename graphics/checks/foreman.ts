import {expect} from 'vitest'
import {neutral,type Orders} from '../src/gameplay/player'
import {Directory} from '../banana/game/places'
import {Floor} from '../banana/game/floor'
import {Journal} from '../banana/game/journal'
import {Run,tick} from '../banana/game/run'

// A bot with a stick, two buttons and a slingshot plays the high docks as
// somebody would who has read the signs.
export class Hand{
   readonly run:Run
   readonly said:string[]=[]
   seconds=0
   // Whoever wants to look over his shoulder.
   watch?:()=>void
   /** With `run` he plays one that is there already, before a picture for instance. */
   constructor(journal=new Journal(),run?:Run){
      this.run=run??new Run(new Floor(new Directory()),journal)
   }
   step(o:Partial<Orders>={},n=1){
      for(let k=0;k<n;k++){
         this.run.step({...neutral(),...o,...(k?{jump:false,interact:false,shoot:false,bonk:false}:{})})
         this.seconds+=tick
         if(this.run.trail.prize){this.said.push('prize:'+this.run.trail.prize.id);this.run.trail.prize=undefined}
         const m=this.run.message;if(m&&this.said.at(-1)!==m)this.said.push(m)
         this.run.sounds.length=0
         this.watch?.()
      }
   }
   wait(s:number,o:Partial<Orders>={}){this.step(o,Math.round(s/tick))}
   towards(x:number,n:number){const p=this.run.hero.p,dx=x-p.x,dn=n+p.z,l=Math.hypot(dx,dn)||1;return {east:dx/l,north:dn/l}}
   // Walk there. True if he arrived.
   go(x:number,n:number,o:{dash?:boolean;near?:number;patience?:number;each?:()=>Partial<Orders>|void}={}){
      const {dash=false,near=.3,patience=14}=o
      for(let t=0;t<patience;t+=tick){
         const p=this.run.hero.p
         if(Math.hypot(p.x-x,-p.z-n)<near)return true
         this.step({...this.towards(x,n),dash,hold:true,...o.each?.()})
      }
      return false
   }
   leap(x:number,n:number,{two=true,dash=true,glide=false,near=.45,patience=9}={}){
      const {hero:h}=this.run,go=()=>Math.hypot(h.p.x-x,-h.p.z-n)>near?this.towards(x,n):{east:0,north:0}
      this.step({...go(),dash,jump:true,hold:true})
      let done=!two
      for(let t=0;t<patience;t+=tick){
         if(!done&&h.v.y<.4){this.step({...go(),dash,jump:true,hold:true});done=true;continue}
         if(glide&&done&&h.v.y<-.2&&!this.run.glide.up)this.step({...go(),jump:true,hold:true})
         else this.step({...go(),dash:dash&&!glide,hold:true})
         if(h.grounded&&t>.12)break
      }
      return h.grounded
   }
   act(id:string){
      const o=this.run.book.get(id)
      for(let k=0;k<40&&this.run.near?.id!==id;k++)this.step()
      expect(this.run.near?.id).toBe(id)
      this.step({interact:true})
      return o
   }
   shoot(id:string){
      const {hero:h}=this.run,p=this.run.book.get(id).at,look=Math.atan2(p.x-h.p.x,h.p.z-p.z)
      this.wait(.2,{look});this.step({look,shoot:true});this.wait(1.6,{look})
   }
   rest(){for(let k=0;k<4000&&this.run.trail.scene;k++)this.step();expect(this.run.trail.scene).toBeUndefined()}
   get where(){const {x,y,z}=this.run.hero.p;return [x,-z,y].map(v=>Math.round(v*100)/100)}
}
export const crane=(h:Hand,i:number,j:number)=>{
   const c=h.run.trail.docks.crane
   for(let k=0;k<3000;k++){const e=i-(c.x-13)/3,n=j-(c.n-56)/3;if(Math.abs(e)<.02&&Math.abs(n)<.02&&Math.abs(c.vx)+Math.abs(c.vn)<.2)break;h.step({east:Math.abs(e)>.5?Math.sign(e):0,north:Math.abs(n)>.5?Math.sign(n):0})}
   h.step({interact:true});for(let k=0;k<4000&&c.phase!=='idle';k++)h.step()
}
export function west(h:Hand){
   expect(h.go(18.5,27.6)).toBe(true);expect(h.go(18.6,36)).toBe(true);expect(h.go(19,47.4)).toBe(true);expect(h.go(14,48.6)).toBe(true)
   h.act('console');expect(h.run.trail.docks.crane.manned).toBe(true)
   // Two high by the house, and one beside them.
   crane(h,0,1);crane(h,1,4);crane(h,3,0);crane(h,1,4);crane(h,3,0);crane(h,2,4)
   h.step({jump:true});expect(h.run.trail.docks.crane.manned).toBe(false)
   expect(h.run.trail.docks.crane.stairs).toBe(true)
   expect(h.go(19,64.2)).toBe(true)
   expect(h.leap(19,67.4)).toBe(true);expect(h.where[2]).toBeCloseTo(23.2,1)
   expect(h.leap(16.4,68)).toBe(true);expect(h.where[2]).toBeCloseTo(25.4,1)
   expect(h.leap(16.6,73)).toBe(true);expect(h.where[2]).toBeCloseTo(27.2,1)
   expect(h.go(19,75.2)).toBe(true);h.act('westSwitch');h.rest()
   expect(h.run.journal.flags.has('westSwitch')).toBe(true)
}
export function east(h:Hand){
   const {run}=h
   expect(h.go(42.6,36.9,{dash:true})).toBe(true)
   h.shoot('paddle');expect(run.trail.docks.belts.turned).toBe(true)
   expect(h.go(64,37)).toBe(true);expect(h.go(68,38.6)).toBe(true);expect(run.journal.checkpoint).toBe('beltLight')
   expect(h.go(65.6,39.4)).toBe(true);h.shoot('paddle');expect(run.trail.docks.belts.turned).toBe(false)
   expect(h.go(66,61)).toBe(true)
   // Up the lane. Small ones are hopped over, the big one takes two.
   expect(h.go(68.6,61.2)).toBe(true)
   const {barrels}=run.trail.docks
   for(let t=0;t<90&&run.hero.p.x<93.5;t+=tick){
      const p=run.hero.p,next=barrels.list.filter(b=>b.on&&b.hit<0&&b.x>p.x-.4).sort((a,b)=>a.x-b.x)[0],d=next?next.x-p.x:99,o:Partial<Orders>={hold:true,...h.towards(p.x+3,p.x<71?63:63)}
      // Whoever waits for a gap does not wait on the lane.
      if(p.x<70.4&&-p.z<62.4&&d<16&&next&&next.x<86){h.step(-p.z>61.2?h.towards(68.6,60.8):{});continue}
      if(run.hero.grounded&&next&&d<(next.r>.6?3.4:2.3)&&d>0)o.jump=true
      if(!run.hero.grounded&&next&&next.r>.6&&run.hero.hops<2&&run.hero.v.y<2&&d<2.6)o.jump=true
      h.step(o)
   }
   expect(run.hero.p.x).toBeGreaterThan(93)
   expect(h.go(94.6,65)).toBe(true);h.act('eastSwitch');h.rest()
   expect(run.journal.flags.has('eastSwitch')).toBe(true)
}

// Somebody who has lit the first lantern of the factory, with whatever he has
// done since.
export function begin(...flags:string[]){
   const j=new Journal()
   j.completed=1;j.checkpoint='light1'
   for(const f of ['westSwitch','eastSwitch','feed',...flags])j.flags.add(f)
   const h=new Hand(j)
   h.wait(.5)
   return h
}
