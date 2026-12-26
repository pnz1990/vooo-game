import {describe,expect,it} from 'vitest'
import {bells} from '../grape/parts/hollow'
import {crest,standing} from '../grape/stage/hill'
import {V} from '../src/math'
import {maroon} from './castaway'

// She gets up and walks, and he has five knots to untie on her.
const before=['flameWater','flameBreath','flameStone','flameLeaves','shrineOpen','bootsChest',...bells.map(b=>b.id),'hallOpen','seen:shadow','zilly','tablet','vines']
const aloft=(more:string[]=[])=>{const m=maroon([...before,'songGate','seen:rise',...more]);m.run.enemies.length=0;m.bot.wait(.4);return m}
const three=['knotDoor','knotTail','knotTemple']
describe('Grapezilla gets up',()=>{
   it('when the drum has its song again, and he stands on her back',()=>{
      const m=maroon(before),{run,bot}=m;run.enemies.length=0;run.journal.flags.add('songGate');run.jan.rouse()
      expect(run.trail.scene?.id).toBe('drum')
      bot.until(()=>!run.trail.scene&&run.colossus.up,30).wait(1)
      expect(run.hero.p.y).toBeGreaterThan(crest.y-.2);expect(run.hero.grounded).toBe(true);expect(run.jan.battling).toBe(true);expect(run.jan.hp).toBe(5)
      const was=run.colossus.gone;bot.wait(4);expect(run.colossus.gone).toBeGreaterThan(was+12);expect(run.falls).toBe(0)
   },20000)
   it.each([['to the end',99],['until she is half up',3.2],['until one sees her face',8]] as const)('out of her lake, with the valley still round her, and in the end nothing of that is left, whoever looks on %s',(_,until)=>{
      const m=maroon(before),{run,bot}=m,c=run.colossus,{heave,bed,hill}=c.isle;run.enemies.length=0;run.journal.flags.add('songGate');run.jan.rouse()
      const calm=()=>[heave.high.value,bed.high.value,c.mama.root.position.y,hill.head.visible]
      bot.until(()=>run.trail.scene?.id==='rise',20);let top=0
      while(run.trail.scene?.id==='rise'&&run.trail.scene.age<Math.min(until,10.4)){
         const {age}=run.trail.scene
         bot.step({})
         // She takes the hill along: her rim is always where the rock ends. And the valley stays until one is above the trees.
         if(age>.2&&age<10.3){expect(c.mama.root.position.y).toBe(heave.high.value);expect(heave.high.value).toBeGreaterThanOrEqual(top);top=heave.high.value;expect(standing.up).toBe(false)}
      }
      expect(top).toBeGreaterThan(until<4?3:13)
      if(until<99)bot.step({jump:true});else bot.until(()=>!run.trail.scene,20)
      bot.wait(.2);expect(run.trail.scene).toBeUndefined();expect(standing.up).toBe(true);expect(calm()).toEqual([0,0,0,true]);expect(c.rise).toBe(1);expect(run.journal.flags.has('seen:rise')).toBe(true)
      expect(run.hero.p.y).toBeGreaterThan(crest.y-.2)
   },20000)
   it('and one can stand on neck and tail while they move',()=>{
      const {run,bot}=aloft();for(const [x,n] of [[22,0],[27,0],[-22,0],[-30,0]] as const){run.hero.set(new V(x,run.floor.surface(x,-n,60)+.05,-n),0);bot.wait(3);expect(run.hero.grounded,`${x}`).toBe(true);expect(run.falls).toBe(0)}
   },20000)
   it('and what is tied there is no air: neither the balls nor the ropes across the door, until they are undone',()=>{
      const push=(m:ReturnType<typeof aloft>,from:readonly [number,number],n:number)=>{const h=m.run.hero;h.set(new V(from[0],crest.y+.05,-from[1]),0);m.bot.wait(.2);for(let i=0;i<260&&-h.p.z<n;i++)m.bot.step(m.bot.towards(from[0],n));return -h.p.z}
      const tied=aloft(),free=aloft(three),hills=maroon(before);hills.run.enemies.length=0;hills.bot.wait(.4)
      const door=[0,-6.7] as const,ball=[0,-10] as const
      expect(push(tied,door,-3)).toBeLessThan(-5.7);expect(push(tied,ball,-7.6)).toBeLessThan(-8.8)
      for(const m of [free,hills]){expect(push(m,door,-4.6)).toBeGreaterThan(-4.7);expect(push(m,ball,-7.6)).toBeGreaterThan(-7.7)}
      expect(tied.run.colossus.yarn.knots.find(k=>k.id==='knotDoor')!.at().z).toBeCloseTo(8.7)
   },20000)
   it.each([[[]],[three]])('and one walks to her tail and to her neck and back without a jump, with %j undone',done=>{
      const {run,bot}=aloft(done),h=run.hero,caught:string[]=[]
      for(const n of [-1,-.2,.6,1.4,2.4])for(const [x0,x1] of [[-15.2,-9.3],[-9.2,-16.6],[7.2,19.4],[20.4,8.8]] as const){
         // Her great plates stand in the middle, and one goes round those.
         if(x0>0&&n>-1&&n<1)continue
         const way=(x:number)=>Math.abs(x)>12?.6*n:n;h.set(new V(x0,run.floor.surface(x0,-way(x0),13.6)+.05,-way(x0)),0);bot.wait(.2)
         for(let i=0;i<420&&Math.abs(h.p.x-x1)>.5;i++)bot.step({...bot.towards(x1,way(x1)),hold:true})
         if(Math.abs(h.p.x-x1)>.5)caught.push(`${x0} to ${x1} at ${n}: ${bot.here}`)
      }
      expect(caught).toEqual([]);expect(run.falls).toBe(0)
   },60000)
   it('and the wind knows her: under the parasol one sails from her neck out over her nose, and is only turned round beside her',()=>{
      const {run,bot}=aloft([...three,'knotNeck']),h=run.hero,sail=(x:number,n:number,to:readonly [number,number],seconds:number)=>{h.set(new V(x,27,-n),0);h.v.set(0,-1,0);h.grounded=false;bot.step({jump:true,hold:true});for(let i=0;i<seconds*120;i++)bot.step({...bot.towards(...to),hold:true})}
      bot.until(()=>run.colossus.lift>.97,6);bot.said.length=0
      sail(18,0,[60,0],4);expect(h.p.x).toBeGreaterThan(39);expect(bot.said.join()).not.toContain('turning us round')
      sail(20,-8,[20,-60],5);expect(-h.p.z).toBeGreaterThan(-27);expect(bot.said.join()).toContain('turning us round')
   },20000)
   it('and whoever falls off is caught by the crowns and comes back to her',()=>{
      const {run,bot}=aloft();run.hero.set(new V(0,crest.y-3,26),0);run.hero.safe.set(0,crest.y+.05,7.4);bot.until(()=>run.down<=0&&run.hero.grounded&&run.hero.p.y>crest.y-1,9);expect(run.hero.p.y).toBeGreaterThan(crest.y-1)
   },20000)
})
describe('The five knots',()=>{
   it('one before the door: he only has to walk away with it',()=>{
      const {run,bot}=aloft();bot.go(0,-7.6,{near:.3});bot.act('knotDoor');expect(run.colossus.yarn.held).toBe(0)
      bot.go(6.6,-7.5,{near:.4,patience:9});expect(run.journal.flags.has('knotDoor')).toBe(true);expect(run.jan.hp).toBe(4)
   },20000)
   it('and lets go when he is hurt, and it winds itself up again',()=>{
      const {run,bot}=aloft();bot.go(0,-7.6,{near:.3});bot.act('knotDoor');bot.go(4.2,-8.1,{near:.4}).wait(.6);expect(run.colossus.yarn.out[0]).toBeGreaterThan(.3)
      run.hurt(run.hero.p.clone().add(new V(1,0,0)));bot.wait(.4);expect(run.colossus.yarn.held).toBe(-1);bot.wait(4);expect(run.colossus.yarn.out[0]).toBe(0)
   },20000)
   it('one round the temple: he goes round it, the way it is not wound',()=>{
      const {run,bot}=aloft(),h=run.hero;bot.go(0,-7.6,{near:.4})
      const id='knotTemple'
      bot.go(-5.6,-7.9,{near:.4}).go(-7.6,-6.1,{near:.4}).go(-7.3,-4.4,{near:.4});bot.act(id);expect(run.colossus.yarn.held).toBe(2)
      // Whoever sees a bough coming jumps over it, and he also jumps where a slab stands in his way.
      let was=new V(),slow=0
      const each=()=>{
         const near=run.colossus.boughs.some(b=>Math.abs(h.p.z-b.lane)<3&&b.x-h.p.x>0&&b.x-h.p.x<2.9);slow=h.p.distanceTo(was)<.004?slow+1:0;was=h.p.clone()
         return h.grounded&&(near||slow>9)?{jump:true,hold:true}:{hold:true}}
      for(const [x,n] of [[-7.6,-6.1],[-5.2,-7.9],[0,-7.9],[5.6,-7.3],[6.5,-4.6],[6.7,-1],[7.0,6.0],[0,7.6],[-6.4,7.0],[-9.3,3.6],[-9.1,-2.4],[-7.9,-4.4],[-7.5,-6.0],[-5.2,-7.7],[0,-7.9],[5.6,-7.3],[6.5,-4.6],[6.7,-1]] as const){if(run.journal.flags.has(id))break;bot.go(x,n,{near:.7,patience:9,each})}
      expect(run.journal.flags.has(id),String(run.colossus.yarn.out[2])).toBe(true)
   },20000)
   it('one at the tip of her tail: back over all three pieces of it',()=>{
      const {run,bot}=aloft(),h=run.hero,col=run.colossus
      h.set(new V(-15,run.floor.surface(-15,0,60)+.1,0),0);bot.wait(.4)
      const middle=(i:number,x:number)=>col.mama.tail[i].localToWorld(new V(x,2.4,0))
      const over=(list:readonly (readonly [number,number])[],o={})=>{for(const [i,x] of list)for(let k=0;k<500;k++){const p=middle(i,x),d=Math.hypot(p.x-h.p.x,p.z-h.p.z);if(d<.6)break;bot.step({east:(p.x-h.p.x)/d,north:-(p.z-h.p.z)/d,...o});if(k===499)bot.fail('no way over the tail')}}
      over([[0,-2],[0,-7],[1,-1],[1,-6],[2,-1],[2,-5.2]]);bot.until(()=>run.near?.id==='knotTail',2);bot.step({interact:true}).wait(.1);expect(col.yarn.held).toBe(1)
      over([[2,-3],[1,-6],[1,-1],[0,-7],[0,-2]])
      expect(run.journal.flags.has('knotTail'),String(col.yarn.out[1])).toBe(true);expect(run.falls).toBe(0)
   },20000)
   it('one in her neck, as soon as she lifts her head: hold up the shield when she shakes herself',()=>{
      const {run,bot}=aloft(three),h=run.hero,col=run.colossus;bot.until(()=>col.lift>.97,6)
      h.set(new V(20,run.floor.surface(20,0,60)+.1,0),0);bot.wait(.4)
      const up=(list:readonly number[],mind=()=>({}))=>{for(const x of list)for(let k=0;k<700;k++){const p=col.mama.neck.localToWorld(new V(x,8,0)),d=Math.hypot(p.x-h.p.x,p.z-h.p.z);if(d<.6)break;bot.step({east:(p.x-h.p.x)/d,north:-(p.z-h.p.z)/d,...mind()});if(k===699)bot.fail('no way up the neck')}}
      up([4,8,11,13]);bot.until(()=>run.near?.id==='knotNeck',2);bot.step({interact:true}).wait(.1);expect(col.yarn.held).toBe(3)
      up([8,4,0]);bot.go(6.6,0,{near:.5});expect(run.journal.flags.has('knotNeck'),String(col.yarn.out[3])).toBe(true)
   },20000)
   it('and the last between her eyes: over her nose with it, and she wakes and catches him',()=>{
      const {run,bot}=aloft([...three,'knotNeck']),h=run.hero,col=run.colossus;bot.until(()=>col.lift>.97,6)
      const neck=col.mama.neck.localToWorld(new V(12.6,8,0)),on=(o:V)=>{const d=Math.hypot(o.x-h.p.x,o.z-h.p.z);return {east:(o.x-h.p.x)/d,north:-(o.z-h.p.z)/d}}
      h.set(new V(neck.x,run.floor.surface(neck.x,neck.z,60)+.05,neck.z),0);bot.wait(.3)
      // From the neck up between the leaves of her crest, then on to the brow.
      const brow=()=>run.book.get('knotBrow').at;let since=0
      bot.until(()=>run.near?.id==='knotBrow',14,()=>{since++;const o=on(brow());return h.grounded&&since>30?(since=0,{...o,jump:true,hold:true}):since===22?{...o,jump:true,hold:true}:{...o,hold:true}})
      bot.step({interact:true}).wait(.1);expect(col.yarn.held).toBe(4)
      let last=0;bot.until(()=>run.trail.scene?.id==='wake',9,()=>{last++;const jump=h.p.x>col.nose().x-1.4&&(h.grounded||h.v.y<.4&&last>20);if(jump)last=0;return {...on(col.nose(14)),jump,hold:true}})
      expect(run.falls).toBe(0);expect(run.jan.hp).toBe(0)
      bot.until(()=>run.journal.flags.has('mama'),30);bot.until(()=>!run.trail.scene,14).wait(.5)
      expect(run.colossus.up).toBe(false);expect(h.p.y).toBeGreaterThan(3);const q=run.colossus.home.gift
      bot.until(()=>run.journal.flags.has('container'),6,()=>on(q));bot.until(()=>run.showEnd,9);expect(run.journal.flags.has('home')).toBe(true);expect(run.errands.known().find(e=>e.id==='mama')?.done(run)).toBe(true)
   },30000)
})
