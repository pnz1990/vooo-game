import {V,wrap} from '../src/math'
import {neutral,type Orders} from '../src/gameplay/player'
import {Run,tick} from '../volcano/game/run'
import {onHall} from '../volcano/stage/mountain'

// Plays the volcano through the same orders as a gamepad. It has no idea
// where the lava is. A jump in the route is a jump it had to make.
export class Climber{
   log=''
   explore=false
   constructor(readonly run:Run,readonly beat:(orders:Orders)=>void=o=>run.step(o,tick)){}
   private flat(x:number,n:number){const p=this.run.hero.p;return Math.hypot(x-p.x,n+p.z)}
   private toward(o:Orders,x:number,n:number,speed=1){
      const p=this.run.hero.p,d=Math.max(.001,this.flat(x,n))
      o.east=(x-p.x)/d*speed;o.north=(n+p.z)/d*speed
   }
   wait(seconds:number){for(let i=0;i<seconds/tick;i++)this.beat(neutral())}
   until(done:()=>boolean,limit=12){
      for(let i=0;i<limit/tick;i++){if(done())return this;this.beat(neutral())}
      return this.fail("waited in vain")
   }
   private fail(what:string):never{
      const p=this.run.hero.p
      throw Error(`${what} at ${p.x.toFixed(2)},${(-p.z).toFixed(2)},${p.y.toFixed(2)} falls ${this.run.falls} after ${this.log}`)
   }
   go(x:number,n:number,near=.36,limit=14){
      this.log=`go ${x.toFixed(1)},${n.toFixed(1)}`
      const falls=this.run.falls
      for(let i=0;i<limit/tick;i++){
         if(this.run.trail.ride||this.flat(x,n)<near&&this.run.hero.grounded)return this
         const o=neutral();this.toward(o,x,n);this.beat(o)
         if(this.run.falls>falls||this.run.spill)this.fail('fell')
         if(this.run.trail.prize)this.run.trail.prize=undefined
      }
      return this.fail('stuck')
   }
   leap(x:number,n:number,double=true){
      this.log=`leap ${x.toFixed(1)},${n.toFixed(1)}`
      const o=neutral();this.toward(o,x,n);o.jump=o.hold=true;this.beat(o)
      let second=!double
      for(let i=0;i<3/tick;i++){
         const h=this.run.hero,o=neutral();o.hold=true
         const d=this.flat(x,n)
         if(d>.12)this.toward(o,x,n,Math.min(1,d*1.6))
         if(!second&&h.v.y<.4){o.jump=true;second=true}
         this.beat(o)
         if(this.run.spill)this.fail('fell')
         if(h.grounded){
            if(this.flat(x,n)>1.5)this.fail('landed short')
            return this
         }
      }
      return this.fail('never landed')
   }
   arc(from:number,to:number,r=11.7){
      const step=Math.sign(to-from)*6
      for(let a=from;Math.abs(to-a)>6;a+=step)this.go(...onHall(a,r),.7)
      return this.go(...onHall(to,r))
   }
   ride(){
      this.log+=' then ride'
      this.until(()=>!!this.run.trail.ride,2)
      this.until(()=>!this.run.trail.ride&&this.run.hero.grounded,8)
      return this
   }
   interact(){const o=neutral();o.interact=true;this.beat(o);if(this.run.trail.prize)this.run.trail.prize=undefined;this.run.teaching=false;return this}
   face(to:V){return Math.abs(wrap(Math.atan2(to.x-this.run.hero.p.x,to.z-this.run.hero.p.z)-this.run.hero.yaw))}
}

export function gardens(c:Climber){
   const {run}=c
   c.go(-39.86,-103.61).go(-37.6,-102.63).go(-36.32,-99.84).go(-35.13,-95.66)
   c.go(-35.1,-89.84).go(-34.43,-86.96).go(-32.9,-83.81)
   c.go(-29.1,-80.05).go(-24.9,-76.82).go(-20,-74.1).go(-18.97,-70.95).interact()
   c.go(-22.13,-67.07).go(-24.1,-65.4,.86).ride()
   c.go(-36.91,-53.61).go(-38.5,-52.1).go(-40.9,-51.9).go(-44.53,-51.41)
   c.go(-48.63,-50.15).go(-52.72,-49.58).go(-55.81,-48.88,.25)
   c.leap(-58.86,-48.21).leap(-62.92,-47.51).go(-67.24,-45.47).interact()
   if(c.explore){
      c.go(-69.47,-45.83,.28).leap(-71.1,-44.46).leap(-73.72,-41.02)
      c.go(-74.54,-40.62).interact().go(-73.67,-41.23).leap(-71.1,-44.46)
      c.go(-69.33,-46.19)
   }
   c.go(-67.84,-49.59,.4).interact().ride()
   c.go(-36.5,-51.08).interact()
   if(!run.journal.flags.has('lowDrum'))throw Error('missed a ferry bell')
   c.go(-35.74,-52.02).go(-33.45,-49.57,.39).interact().ride()
   c.go(-11.6,-26.6).go(-8.4,-24.6).go(-7.46,-21.3).go(-9.1,-18.3)
   c.go(-7.14,-14.71).go(-3.1,-12.51).go(-.6,-9).go(0,-6.9)
}
export function slopes(c:Climber){
   if(c.run.hero.p.z>85)gardens(c)
   const {run}=c,at=(id:string)=>run.book.get(id).at
   c.go(1,0).go(4,8).go(3.3,14.8,.2).leap(2.6,17.35).leap(1.6,20.6)
   c.go(.4,22.3,.2).leap(-.35,24.8).leap(-1.3,27).leap(-.6,30)
   c.go(-5,35.2).go(-13,37.1).go(-17,38).go(-18.6,40)
   const s=run.trail.stones[0].def.to
   for(let i=0;i<9/tick&&!run.journal.flags.has('west');i++){
      const o=neutral(),p=run.hero.p,d=Math.hypot(s.x-p.x,s.z-p.z)
      o.east=(s.x-p.x)/d;o.north=(p.z-s.z)/d;c.beat(o)
   }
   c.go(-17,38).go(-12,36.9).go(-3,34.8).go(8,36).go(17,38.2,.9).ride()
   c.go(20.5,43.4,.3).leap(18.6,45.2).leap(14.9,46.6)
   c.go(at('east').x,-at('east').z,.5)
   c.go(13,45,3).go(8,37.5,.8,20).go(3,40).go(3.4,48)
}
export function pipeKeys(c:Climber){
   const {run}=c
   const at=(id:string)=>run.book.slabs.find(s=>s.id===id)!
   c.go(19.13,64.61).go(21.64,66.29,.21)
   for(let i=1;i<=3;i++){
      const key=at('key'+i)
      c.leap(key.x,key.n)
      c.until(()=>key.y>=key.home.y+key.note!.rise-.02,2)
   }
   c.leap(26.72,68.33).leap(22.48,66.45)
   c.go(19.05,64.66).go(16.38,64.49)
}
export function halls(c:Climber){
   const {run}=c,at=(id:string)=>run.book.get(id).at
   c.go(3,49.6).arc(14,46.2).leap(...onHall(59.5)).leap(...onHall(75))
   c.arc(78,98.4)
   const hook=run.book.slabs.find(s=>s.id==='hook1')!
   const near=(x:number,n:number)=>Math.hypot(hook.x-x,hook.n-n)
   c.until(()=>near(...onHall(99))<2.4)
   c.leap(hook.x,hook.n)
   c.until(()=>near(...onHall(136))<2.5).leap(...onHall(138))
   c.go(...onHall(147,13.4),.6).go(...onHall(164,13.4),.6).go(at('valve1').x,-at('valve1').z,.6)
   c.go(...onHall(153),.9).ride()
   c.arc(198,210).leap(...onHall(228.5)).arc(230,239).leap(...onHall(257.5))
   pipeKeys(c)
   c.go(...onHall(272),.9).ride()
   c.arc(294,323)
   if(c.explore)c.go(...onHall(332,13),.37).go(...onHall(324,11.5))
   c.go(...onHall(323,9.5),.3).leap(...onHall(323,6.75)).leap(...onHall(323,3.4))
   c.go(at('bellows').x,-at('bellows').z,.6).go(3,62,.9).ride()
   c.go(at('light2').x,-at('light2').z,1.4)
}
export function shoulder(c:Climber){
   const {run}=c,slab=(id:string)=>run.book.slabs.find(s=>s.id===id)!
   const a=slab('raft1'),b=slab('raft2'),k=slab('cinder1')
   c.go(38.9,73.4).go(40.4,76.6).go(40.9,77.5,.3)
   c.until(()=>a.n<81.2).leap(a.x,a.n)
   // The slab in the middle will not hold. Leave when the second raft is due.
   c.until(()=>a.n>84.87&&b.n<94.02).leap(k.x,k.n).leap(b.x,b.n)
   c.until(()=>b.n>96.2).leap(42.6,101)
   c.go(41.8,106.2,.9).ride().go(46.9,109.8).leap(43.1,111.8)
   c.go(39,111.5,1.2).go(35,114.4).go(30,121.6).go(29.6,123.2)
}
export function mine(c:Climber){
   const {run}=c,at=(id:string)=>run.book.get(id).at
   const to=(id:string,near=.6)=>c.go(at(id).x,-at(id).z,near)
   c.go(25.6,127.2).go(16,137).go(9.5,141.4)
   to('steam4',.9).ride().go(-7.6,130.3);to('seal1')
   c.go(-6,131.7).go(-1.6,135.2).go(1,138.2,1.2).go(4.8,139.4).go(6.6,144).go(8,146.4).go(14.6,150).go(18.4,152.4);to('seal2')
   c.go(18.4,152.4).go(14.6,150).go(8,146.4).go(4.6,145).go(-1.4,146.2).go(-6.4,148.2).go(-8.3,148.6,.2)
   c.leap(-11.4,148.6).leap(-15,149.2);to('seal3')
   c.go(-14.6,149,.2).until(()=>run.book.slabs.every(s=>s.id!=='drift1'||s.touched<0)).leap(-11.4,148.6,true).leap(-7.8,148.5).go(-1.4,146.2).go(1,143).go(-1.6,140.9).go(-12.4,139.2).go(-20,135.5).go(-26.4,132.6)
}
export function crater(c:Climber){
   const {run}=c,at=(id:string)=>run.book.get(id).at,hook=run.book.slabs.find(s=>s.id==='hook2')!
   c.go(-29.6,128)
   c.until(()=>run.near?.id==='tablet',2).interact();run.remember()
   c.go(-31.6,121).go(-32.1,114.4,.25)
   c.until(()=>hook.n>111.6).leap(hook.x,hook.n)
   c.until(()=>hook.n<109.2).leap(-31.2,106.2)
   c.go(-30.2,104).go(-28.2,100.8).go(-24,98.4).go(-19.8,98.8)
   c.go(-15.8,96).go(-10.8,87.6).go(0,83.6).go(11,87.6);c.go(at('songGate').x+31.3,-at('songGate').z+1.4)
   c.go(11,87.6).go(0,83.6).go(-10.8,87.6).go(-16.4,99.6)
   run.step(neutral());run.remember()
   c.go(-7,100)
}
// Fights the way a careful player would: keep to the middle, leave the
// circle, jump on whoever is out of breath. `shield` turns a seed instead.
export function finale(c:Climber,shield=false){
   const {run}=c,{jan,hero:h}=run,drum=run.book.get('drum').at
   if(!jan.song){c.go(-16.4,99.6);c.beat(neutral());run.remember()}
   c.go(-7,100)
   const run_to=(o:Orders,x:number,z:number,speed=1)=>{
      const dx=x-h.p.x,dz=z-h.p.z,d=Math.hypot(dx,dz)
      if(d>.08){o.east=dx/d*speed;o.north=-dz/d*speed}
      return d
   }
   let cool=0
   for(let i=0;i<150/tick&&!run.journal.flags.has('memory');i++){
      if(jan.story)jan.proceed()
      const o=neutral(),p=jan.p,phase=jan.phase
      cool-=tick
      if(phase==='warn'||phase==='leap'){
         // Straight away from the circle, but never into the running berries.
         const a=Math.atan2(h.p.x-jan.target.x,h.p.z-jan.target.z)||0
         let x=jan.target.x+Math.sin(a)*2.7,z=jan.target.z+Math.cos(a)*2.7
         if(Math.hypot(x,z+100)>4.2){x=-jan.target.x*.2;z=-100-(jan.target.z+100)*.2}
         run_to(o,x,z)
      }else if(phase==='bow'){
         const d=run_to(o,p.x,p.z,h.grounded?1:Math.min(1,Math.hypot(p.x-h.p.x,p.z-h.p.z)*1.5))
         if(h.grounded&&d<2.1&&d>1.1&&cool<0){o.jump=true;cool=.5}
         o.hold=!h.grounded||o.jump
         if(h.grounded&&d<=1.1){o.east*=-1;o.north*=-1}
      }else if(phase==='pace'||phase==='recall'){
         run_to(o,0,-100,.6)
         const seed=jan.seeds.find(s=>s.alive&&!s.back)
         if(seed){
            const d=Math.hypot(seed.p.x-h.p.x,seed.p.z-h.p.z)
            if(shield){o.guard=true;run_to(o,seed.p.x,seed.p.z,.2)}
            else if(d<1.7&&h.grounded&&cool<0){o.jump=o.hold=true;cool=.5}
         }
      }
      c.beat(o)
   }
   c.go(jan.gift.x,-jan.gift.z,.8)
   c.wait(.5)
   c.until(()=>{const o=neutral();run_to(o,drum.x,drum.z);c.beat(o);return run.showEnd},10)
}

