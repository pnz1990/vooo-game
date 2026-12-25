
import {neutral} from '../src/gameplay/player'
import {Run,tick,type Orders} from '../cherry/game/run'
import {brackets,crawl,den,flower,limbOf,pods,polar,slide,spot,stump,sx,sn} from '../cherry/stage/hollows'
import {leafRoad} from '../cherry/game/places'
import {deckOf,paths} from '../cherry/stage/isles'
import type {V} from '../src/math'
import type {Course} from '../src/environment/course'

// Plays Cherry Sky with the same orders as a gamepad. It does not know that
// the ground can end. Every leap in the route is one it had to make.
export class Drifter{
   log=''
   constructor(readonly run:Run,readonly beat:(o:Orders)=>void=o=>run.step(o,tick)){}
   get p(){return this.run.hero.p}
   private flat(x:number,n:number){return Math.hypot(x-this.p.x,n+this.p.z)}
   private toward(o:Orders,x:number,n:number,speed=1){
      const d=Math.max(.001,this.flat(x,n))
      o.east=(x-this.p.x)/d*speed;o.north=(n+this.p.z)/d*speed
   }
   private fail(what:string):never{throw Error(`${what} at ${this.p.x.toFixed(2)},${(-this.p.z).toFixed(2)},${this.p.y.toFixed(2)} falls ${this.run.falls} hearts ${this.run.journal.hearts} on ${this.run.where} after ${this.log}`)}
   private watch(){this.run.trail.prize=undefined;if(this.run.spill)this.fail('fell')}
   wait(seconds:number){for(let i=0;i<seconds/tick;i++){this.beat(neutral());this.watch()}return this}
   until(done:()=>boolean,limit=12,order:()=>Orders=neutral){
      for(let i=0;i<limit/tick;i++){if(done())return this;this.beat(order());this.watch()}
      return this.fail('waited in vain')
   }
   go(x:number,n:number,near=.36,limit=16,dash=false){
      this.log=`go ${x.toFixed(1)},${n.toFixed(1)}`
      // Held up by a stall or a post: a step to one side, then to the other.
      let best=Infinity,stale=0,aside=0,side=1
      for(let i=0;i<limit/tick;i++){
         if(this.run.trail.ride||this.flat(x,n)<near&&this.run.hero.grounded)return this
         const o=neutral(),d=this.flat(x,n);this.toward(o,x,n);o.dash=dash
         if(d<best-.02||!this.run.hero.grounded){best=Math.min(best,d);stale=0}else if(++stale===200){aside=50;side=-side;stale=-50}
         if(aside-->0){const e=o.east,q=o.north,t=side*1.35;o.east=e*Math.cos(t)+q*Math.sin(t);o.north=q*Math.cos(t)-e*Math.sin(t)}
         this.beat(o);this.watch()
      }
      return this.fail('stuck')
   }
   road(c:Course,back=false,near=.55,from=0,to=c.length,dash=false){
      const spots:[number,number][]=[]
      for(let s=from;s<to;s+=2.2)spots.push([c.at(s).x,-c.at(s).z])
      const e=c.at(to);spots.push([e.x,-e.z])
      if(back)spots.reverse()
      for(const [x,n] of spots)this.go(x,n,near,16,dash)
      return this
   }
   path(id:keyof typeof paths,back=false,dash=false){return this.road(paths[id],back,.55,0,paths[id].length,dash)}
   deck(id:string,back=false,dash=false){return this.road(deckOf.get(id)!.road,back,.5,0,deckOf.get(id)!.road.length,dash)}
   leap(x:number,n:number,double=true,dash=false){
      this.log=`leap ${x.toFixed(1)},${n.toFixed(1)}`
      const o=neutral();this.toward(o,x,n);o.jump=o.hold=true;o.dash=dash;this.beat(o)
      let second=!double
      for(let i=0;i<3/tick;i++){
         const h=this.run.hero,o=neutral();o.hold=true;o.dash=dash
         const d=this.flat(x,n)
         if(d>.12)this.toward(o,x,n,Math.min(1,d*1.6))
         if(!second&&h.v.y<.4){o.jump=true;second=true}
         this.beat(o);this.watch()
         if(h.grounded){
            if(this.flat(x,n)>1.5)this.fail('landed short')
            return this
         }
      }
      return this.fail('never landed')
   }
   ride(limit=24,order:()=>Orders=neutral){
      this.log+=' then ride'
      this.until(()=>!!this.run.trail.ride,2)
      this.until(()=>!this.run.trail.ride&&this.run.hero.grounded,limit,order)
      return this
   }
   interact(){const o=neutral();o.interact=true;this.beat(o);this.run.trail.prize=undefined;return this}
   // Aims at anything that can be hit, and says when that has worked.
   sling(id:string,at:V,done:()=>boolean,again=false){
      const look=()=>Math.atan2(at.x-this.p.x,-(at.z-this.p.z))
      this.log='sling '+id
      this.until(()=>this.run.trail.aim?.id===id,3,()=>({...neutral(),look:look()}))
      this.beat({...neutral(),look:look(),shoot:true})
      return this.until(done,3,()=>({...neutral(),look:look(),shoot:again&&this.run.trail.aim?.id===id}))
   }
   // Looks towards a point, waits for the mark, and lets one stone fly.
   shoot(id:string){
      const at=this.run.book.get(id).at,look=Math.atan2(at.x-this.p.x,-(at.z-this.p.z))
      this.log='shoot '+id
      this.until(()=>this.run.trail.aim?.id===id,1.2,()=>({...neutral(),look}))
      this.beat({...neutral(),look,shoot:true})
      return this.until(()=>this.run.journal.flags.has(id),2,()=>({...neutral(),look}))
   }
}
// Three ways off the road, each there and back.
export function westNook(c:Drifter){
   c.go(-66.4,-79.6).go(-70.6,-78).go(-72.2,-76.6,.4).leap(-76.6,-76.3).go(-76.7,-76.3,.3).interact().wait(.3)
   if(!c.run.journal.flags.has('nookChest'))throw Error('the nook chest stayed shut')
   c.go(-76.1,-76.1,.3).leap(-71.6,-76.4).go(-70.6,-78).go(-66.4,-79.6)
}
export function cloudLedge(c:Drifter){
   const {run}=c,slab=(id:string)=>run.book.slabs.find(s=>s.id===id)!,road=deckOf.get('cloudWay')!.road
   const near=road.near(slab('puff1').x,slab('puff1').n).station
   c.road(road,false,.5,0,near).leap(slab('puff1').x,slab('puff1').n,true,true).leap(slab('puff2').x,slab('puff2').n).go(60.6,-57.1,.3).wait(.2)
   if(!run.seeds)throw Error('no Star Seed on the ledge')
   const p=road.at(near+1.5)
   c.leap(slab('puff1').x,slab('puff1').n).leap(p.x,-p.z).road(road,false,.5,near+1.5)
}
export function fallGrotto(c:Drifter){
   const {run}=c,{leaf}=run.trail,g=run.book.slabs.find(s=>s.id==='grotto')!
   c.until(()=>run.trail.leafAt>leafRoad.near(g.x,g.n).station-1.2,14).leap(g.x,g.n-.6).go(17.5,-28.6,.35).interact().wait(.3)
   if(!run.journal.flags.has('fallChest'))throw Error('the chest behind the fall stayed shut')
   c.leap(leaf.x,leaf.n)
}
export function blossomIsles(c:Drifter,{detour=true,nook=false,ledge=false,grotto=false}={}){
   const {run}=c,at=(id:string)=>run.book.get(id).at,slab=(id:string)=>run.book.slabs.find(s=>s.id===id)!
   c.go(at('breeze').x,-at('breeze').z,.5).ride()
   if(nook)westNook(c)
   c.path('lamp').deck('lampBridge').path('root')
   if(detour)c.go(-21.4,-78.4).path('ascent').deck('rootBridge').go(4.6,-39.4).wait(.4).go(2.2,-42.8).deck('rootBridge',true).path('ascent',true).go(-18,-81.4).go(-15.4,-83)
   c.go(-13.6,-83.7,.5).deck('meadowSteps').path('meadow').deck('plankBridge').path('slab')
   for(const id of ['floe0','floe1','floe2']){const s=slab(id);c.leap(s.x,s.n)}
   c.leap(46,-80).go(at('sling').x-1,-at('sling').z,.4).interact()
   if(!run.trail.armed)throw Error('no slingshot')
   c.wait(.4).go(60,-81).go(56,-76).go(56.6,-72.4).shoot('cloudBell')
   c.go(55.7,-70.2,.5)
   if(ledge)cloudLedge(c)
   else c.deck('cloudWay')
   c.go(45.6,-52.6)
   c.go(42,-51.4).shoot('pondBell')
   c.go(45.6,-39.6).go(at('mushroom').x,-at('mushroom').z,.3).ride()
   c.go(54.4,-29,.5).shoot('highBell')
   c.go(49.5,-31.6,.4).leap(slab('ledge').x,slab('ledge').n,false).leap(43.6,-36.6,false)
   c.go(42,-38.6).go(34.6,-40.6).go(29.4,-43.2,.4)
   c.until(()=>run.trail.leafAt<.05).leap(run.trail.leaf.x,run.trail.leaf.n,false)
   if(grotto)fallGrotto(c)
   c.until(()=>run.trail.leafAt>c.run.trail.leaf.road!.length-.05,20)
   c.go(9.4,-39.4,.5).go(4.9,-37).go(4.9,-33).go(at('light1').x+1.2,-at('light1').z,.6).wait(.3)
}

// ------------------------------------------------------- the Root Hollows
const at2=(deg:number,r:number)=>polar(deg,r)
export function lightRoad(c:Drifter,{from='balcony'}={}){
   const {run}=c,{depths}=run.trail,[g1,g2]=depths.glass
   if(from==='balcony'){
      c.go(...at2(22,17.6)).road(limbOf.get('spoke1')!.road,false,.4,0,10.6)
      for(const [d,r] of brackets)c.leap(...at2(d,r))
      c.leap(...at2(120.5,6.1)).road(limbOf.get('spoke2')!.road,false,.4,2.4,11)
   }else c.go(...at2(70,13)).go(...at2(88,13.9),.4).ride()
   c.go(...at2(101,16.8),.4)
   c.until(()=>g1.target!=='')
   while(g1.target as string!=='fern')c.sling('lens1',g1.o.at,()=>g1.age<.2).wait(.8)
   c.go(...at2(113,17)).until(()=>depths.bridge,4).road(limbOf.get('fern')!.road,false,.45,0,limbOf.get('fern')!.road.length).go(...at2(155,17.6))
   while(g1.target as string!=='lens2')c.sling('lens1',g1.o.at,()=>g1.age<.2).wait(.8)
   c.go(...at2(174.5,18.2),.4)
   while(g2.target as string!=='sealLight')c.sling('lens2',g2.o.at,()=>g2.age<.2).wait(.8)
   c.until(()=>run.journal.flags.has('sealLight'),4)
}
export function surfDown(c:Drifter){
   const {depths}=c.run.trail
   c.go(...at2(168,17.6),.4)
   const e=slide.at(3)
   c.log='step on the slide'
   for(let i=0;i<3/tick&&!depths.surf;i++){const o=neutral(),d=Math.hypot(e.x-c.p.x,e.z-c.p.z);o.east=(e.x-c.p.x)/d;o.north=-(e.z-c.p.z)/d;c.beat(o)}
   if(!depths.surf)throw Error('the slide did not take him')
   c.until(()=>!depths.surf&&c.run.hero.grounded,12)
}
export function wormRide(c:Drifter,{chest=false}={}){
   const {run}=c,{worm}=run.trail.depths
   c.go(...at2(302,14.2),.6).sling('pod0',pods[0].at,()=>worm.awake).until(()=>worm.fed===1,8)
   const j=worm.joints[3];c.leap(j.x,-j.z)
   for(let i=1;i<pods.length;i++){
      if(!worm.aboard)throw Error('not on its back before fruit '+i+' at '+c.p.toArray().map(x=>x.toFixed(1)))
      c.sling('pod'+i,pods[i].at,()=>worm.ripe>i,true)
      if(chest&&i===2){
         c.until(()=>{const a=worm.joints[3];return Math.hypot(a.x-spot(den.deg,0,0).x*0-spot(den.deg,14.4,0).x,a.z-spot(den.deg,14.4,0).z)<.6},20)
         c.leap(...at2(den.deg,den.r-.4)).go(...at2(den.deg,den.r-.6),.4).interact().wait(.3)
         if(!run.journal.flags.has('denChest'))throw Error('the chest in the den stayed shut')
         const a=worm.joints[2];c.leap(a.x,-a.z)
      }
      c.until(()=>worm.fed>i,24)
   }
   c.until(()=>run.journal.flags.has('sealGlow'),4)
   c.leap(sx,sn)
}
export function wakeFlower(c:Drifter){
   const {run}=c
   c.until(()=>run.journal.flags.has('bloom')&&!run.trail.depths.scene,14)
}
export function rootHollows(c:Drifter,{first='light' as 'light'|'glow',chest=false}={}){
   const {run}=c
   c.go(4.9,-22).go(5.2,-19.4)
   c.until(()=>run.journal.flags.has('sawHollows')&&!run.trail.depths.scene,10)
   if(first==='light'){
      lightRoad(c);surfDown(c);wormRide(c,{chest});wakeFlower(c)
      c.go(-run.book.get('spiral').at.x*-1,-run.book.get('spiral').at.z,.4).ride()
   }else{
      c.go(...at2(-6,18.2)).road(limbOf.get('ramp')!.road,false,.5);wormRide(c,{chest})
      c.leap(...at2(231,5.6)).go(...at2(231,3.6)).go(...at2(300,2.6)).go(...at2(357,3.4)).go(...at2(3,7)).go(...at2(20,8.6)).go(...at2(50,11.8))
      lightRoad(c,{from:'floor'});wakeFlower(c);surfDown(c)
   }
   const l=run.book.get('light2').at
   c.go(l.x+.9,-l.z,.6).wait(.3)
}
export {crawl,flower,stump}
