import {Sequence} from '../../src/gameplay/puzzles'
import {V,clamp,damp,smooth,wrap} from '../../src/math'
import {alight,aloftHere,beat,bells,byCrane,chime,crane,craneY,eyes,flight,flightLength,belfry,grand,landing,mount,onGrand,pairs,roost,saddle,span,spring,steps,stone,stoneAt,terraceAt,tier,way as onward} from '../stage/terraces'
import {nest,pillars} from '../stage/canopy'
import type {Key,Scene} from './depths'
import {wind,type Gust} from './flurries'
import type {Place} from './places'
import type {Aim,Orders,Run} from './run'
import type {Mark} from './trail'

// What happens on the King's Terraces. Everything up here dances, and most of
// it has forgotten with whom.

const key=(t:number,eye:V,look:V,fov:number,cut=false):Key=>({t,eye,look,fov,cut})
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
// For how long an eye stays open. Cranes sleep with one at a time.
export const wink=5.2
export const scenes:Record<string,Omit<Scene,'age'>>={
   // Both of her eyes are open, and she gets up.
   crane:{id:'crane',span:5.2,glide:false,keys:[key(0,byCrane(10.6,3.2,1.5),byCrane(5.9,.1,1.7),36,true),key(1.1,byCrane(12.2,3.9,1.5),byCrane(4.8,.1,3.4),44),key(2.6,byCrane(16.4,5.6,1.5),byCrane(1.4,0,4.7),58),key(5.2,byCrane(17.4,7.8,2.8),byCrane(1.2,.5,3.7),56)]},
   // The stones that drift about the king's rock come together.
   grand:{id:'grand',span:4.6,glide:false,keys:[key(0,at(84.6,8.4,137.4),at(100,12,141.4),58,true),key(4.6,at(80,1.8,141),at(109,18,148),56)]}
}
// How fast she flies: slower uphill, faster down, gently off and gently in.
// One entry for every hundredth of a second.
const pace=(()=>{
   const out=Array.from({length:75},()=>0),p=new V();let f=0,t=0
   while(f<1&&out.length<4000){
      flight.getPointAt(f,p)
      const v=Math.sqrt(clamp((f>.6?440:400)+4.8*(134-p.y),400,f<.5?680:580))*(.1+.9*smooth(0,1.9,t))*(1-.82*smooth(.955,1,f))
      f=Math.min(1,f+v*.01/flightLength);t+=.01;out.push(f)
   }
   return out
})()
export const aloftFor=(pace.length-1)*.01
export const progress=(age:number)=>{const i=clamp(age/aloftFor)*(pace.length-1),k=Math.min(pace.length-2,Math.floor(i));return pace[k]+(pace[k+1]-pace[k])*(i-k)}
// How far out one can lean on her back.
export const sway={side:2.3,up:1.4}
// How long she takes to come home after she has let him off.
export const homing=7.4

const was=new V(),now=new V(),spot=new V(),way=new V(),side=new V(),over=new V()
// Where her back is, which way she lies in the air, and how hard she works.
export interface Ride{age:number;f:number;x:number;y:number;vx:number;vy:number;at:V;yaw:number;pitch:number;roll:number;beat:number;power:number}

export class Terraces{
   scene?:Scene
   readonly gusts:Gust[]=[]
   // The dancing stones, where they are now, and how deep each has dipped.
   readonly spots=pairs.flatMap((_,i)=>[0,1].map(k=>stoneAt(i,k,0,new V())))
   readonly dips=pairs.flatMap(()=>[0,0])
   private speeds=pairs.flatMap(()=>[0,0])
   on=-1
   // The crane: for how long either eye stays open, the ride, and since when
   // she has been on her own again.
   readonly lids=[0,0]
   ride?:Ride
   alone=99
   private ticked=[0,0]
   // The bells: how many have been rung as they should, when each was struck,
   // when one was wrong, and how much of the stair is there.
   private readonly chimes=new Sequence(bells.map((_,i)=>i))
   get row(){return this.chimes.progress}
   readonly struck=bells.map(()=>-99)
   sour=-99
   called=0
   private rang=-1
   constructor(readonly r:Run){
      const {floor}=r
      // Her body and her neck. Nobody walks through a lady.
      for(const [a,q,top] of [[-3.5,.8,2.2],[-2,1.55,2.7],[-.4,1.8,2.9],[1.2,1.65,2.9],[2.7,1.05,2.8]] as const){
         const p=byCrane(a,0);floor.add({x:p.x,z:p.z,radius:q,bottom:craneY-.6,top:craneY+top,when:()=>this.home})
      }
      const p=byCrane(5.9,0);floor.add({x:p.x,z:p.z,radius:.62,smallProp:true,bottom:craneY+.4,top:craneY+2.5,when:()=>!this.awake})
      this.restore()
   }
   private has(id:string){return this.r.journal.flags.has(id)}
   get live(){return this.r.limit>4}
   get here(){const {x,y,z}=this.r.hero.p;return this.live&&this.r.journal.completed>3&&(!!this.ride||aloftHere(x,-z,y))}
   get awake(){return this.has('crane')}
   get home(){return !this.ride&&this.alone>homing}
   restore(){this.chimes.restore(this.has('grandStair')?bells.length:0);this.called=this.row/bells.length}
   reset(){
      this.scene=undefined;this.ride=undefined;this.gusts.length=0;this.on=-1;this.alone=99
      this.lids[0]=this.lids[1]=0;this.sour=-99
      this.restore()
   }
   play(id:keyof typeof scenes){this.scene={...scenes[id],age:0};this.r.hero.guard=false;this.r.near=undefined}
   skip(){const s=this.scene;if(s&&s.age>.5)s.age=Math.max(s.age,s.span-.02)}
   // ------------------------------------------------------------ underfoot
   back(x:number,n:number,limit:number){
      if(x<58||limit<100)return -Infinity
      let y=onGrand(x,n,limit,this.called)
      for(const [i,p] of this.spots.entries()){const top=p.y-this.dips[i];if(top>y&&top<=limit&&(x-p.x)**2+(n+p.z)**2<(stone.r+.05)**2)y=top}
      return y
   }
   private dance(dt:number){
      const {r}=this,h=r.hero,t=r.t
      this.on=-1
      for(let i=0;i<this.spots.length;i++){
         const p=this.spots[i]
         was.copy(p);stoneAt(i>>1,i&1,t,p);now.copy(p)
         const top=was.y-this.dips[i],on=h.grounded&&Math.abs(h.p.y-top)<.12&&(h.p.x-was.x)**2+(h.p.z-was.z)**2<(stone.r+.07)**2
         // It gives a little under his feet, and comes up again.
         if(on&&h.touchdown<=dt*1.5)this.speeds[i]+=.85
         this.speeds[i]+=(((on?.05:0)-this.dips[i])*70-this.speeds[i]*9)*dt;this.dips[i]+=this.speeds[i]*dt
         if(!on)continue
         this.on=i
         h.p.x+=now.x-was.x;h.p.z+=now.z-was.z;h.p.y=now.y-this.dips[i]
      }
   }
   // ------------------------------------------------------------- targets
   marks(list:Mark[]){
      if(!this.live||this.r.journal.completed<4||this.ride)return
      const {p}=this.r.hero
      if(!this.awake)eyes.forEach((o,i)=>{
         // Only from her side. From the front one sees a beak.
         spot.subVectors(p,o.at).setY(0)
         if(this.lids[i]<=0&&spot.lengthSq()<230&&spot.normalize().dot(o.out)>.16)list.push({id:'eye'+i,at:o.at,high:true,hit:()=>this.rouse(i)})
      })
      if(p.y>belfry.y-3&&p.y<belfry.y+16)bells.forEach((o,i)=>{if(this.row<3||i===2)list.push({id:o.id,at:o.at,high:true,hit:()=>this.toll(i)})})
   }
   rouse(i:number){
      const {r}=this
      if(this.awake||this.lids[i]>0)return
      this.lids[i]=wink;this.ticked[i]=Math.ceil(wink)
      r.cue('eyeOpen',eyes[i].at)
      if(this.lids[1-i]>0){
         r.trail.unlock({id:'crane'});this.play('crane')
         r.cue('bossWake',eyes[i].at)
         r.speak('Both at once! She is awake! Look at those wings...',5)
         return
      }
      r.speak(this.has('sawTwin')?'One! Quick, round to the other side!':'One eye open! But the other one sleeps on. Quick, round to the other side!',3.6)
      r.journal.flags.add('sawTwin')
      r.trail.guide=byCrane(8.4,(1-2*i)*3.4,1.4)
   }
   toll(i:number){
      const {r}=this,o=bells[i],t=r.t
      this.struck[i]=t
      r.cue('silverNote',o.at,o.tone);r.cue('bellRing',o.at)
      const lost=this.row>0,answer=this.chimes.play(i)
      if(answer==='ignored')return
      if(answer==='wrong'){
         this.sour=t;r.cue('fizzle',o.at)
         r.speak(lost?'No, no! The stones fall back. Listen to the chime: high, middle, low.':'The stones only shiver. The chime plays it over and over: high, middle, low.',4.6)
         return
      }
      r.cue('grind',grand.at(grand.length*(this.row-.5)/3))
      if(this.row<3){r.speak(this.row===1?'The stones heard it! What comes next?':'Two! And now the lowest of all. Where does it hang?',4);return}
      r.trail.unlock({id:'grandStair'});this.play('grand')
      r.speak('The grand stair! It has been waiting for that dance.',5)
      r.trail.guide=grand.at(6)
   }
   // --------------------------------------------------------------- hands
   prompt(o:Place){return o.kind==='perch'&&this.awake&&this.home&&!this.ride&&!this.scene?'Climb onto her back':''}
   interact(o:Place){if(this.prompt(o))this.board()}
   board(){
      const {r}=this,h=r.hero
      this.ride={age:0,f:0,x:0,y:0,vx:0,vy:0,at:saddle.clone(),yaw:Math.atan2(crane.face[0],-crane.face[1]),pitch:0,roll:0,beat:-1.2,power:0};this.gusts.length=0
      h.guard=false;r.near=undefined;r.trail.guide=undefined
      h.leap('spring',4);r.cue('swing',saddle)
      r.speak(this.has('flown')?'Hold on tight!':'Hold on tight! And look down, that is her own nest.',5)
   }
   private fly(dt:number,orders:Orders){
      const {r}=this,o=this.ride!,h=r.hero
      o.age+=dt
      if(orders.interact&&o.age>1.2&&this.has('flown'))o.age=Math.max(o.age,aloftFor-.9)
      o.f=progress(o.age)
      h.last.copy(h.p)
      flight.getPointAt(o.f,spot);flight.getTangentAt(o.f,way)
      // She works uphill and out of a stand, and glides down everything else.
      const off=smooth(.45,.9,o.age),brake=smooth(.93,.98,o.f),work=Math.max(brake,smooth(3.4,2.2,o.age)*off,clamp(.14+way.y*2.3))
      o.power=damp(o.power,work,2.4,dt);o.beat+=dt*Math.PI*2*(.42+.50*o.power)*off
      side.set(-way.z,0,way.x).normalize();over.crossVectors(side,way)
      const lean=clamp(orders.east*side.x-orders.north*side.z,-1,1),hold=smooth(.02,.1,o.f)*smooth(1,.9,o.f)
      o.vx+=(lean*15-o.x*(Math.abs(lean)>.1?1.2:4.2)-o.vx*4.2)*dt
      if(orders.jump&&o.age>1){o.vy=5;r.cue('swing',h.p)}
      orders.jump=false
      o.vy+=(-9*o.y-o.vy*2.6)*dt
      o.x=clamp(o.x+o.vx*dt,-sway.side,sway.side);o.y=clamp(o.y+o.vy*dt,-sway.up,sway.up)
      spot.addScaledVector(side,o.x*hold).addScaledVector(over,o.y*hold)
      // The whole of her heaves with every stroke.
      spot.y-=.20*o.power*Math.sin(o.beat-.5)*off
      o.at.copy(spot)
      const goal=wrap(Math.atan2(way.x,way.z)-o.yaw),yaw=goal*(1-Math.exp(-dt*4.4))
      o.yaw+=yaw
      o.pitch=damp(o.pitch,-Math.asin(clamp(way.y,-1,1))*.82-.24*brake,3,dt)
      o.roll=damp(o.roll,clamp(-.85*yaw/dt+.085*o.vx,-.62,.62),2.6,dt)
      h.p.lerpVectors(h.p,spot,smooth(0,.7,o.age))
      h.yaw+=wrap(o.yaw-h.yaw)*(1-Math.exp(-dt*9))
      h.v.subVectors(h.p,h.last).multiplyScalar(1/dt)
      h.grounded=false;h.immune=.5;h.air+=dt;h.liftAge+=dt;h.stride=0;h.pace=0
      if(!this.has('flown')){
         if(o.f>.30)r.trail.once('dive','Whoooa! Here we go!',3)
         if(o.f>.54)r.trail.once('tour','Look, our lanterns! We climbed all of that, from the roots to the crown.',5)
      }
      if(o.age<aloftFor)return
      this.ride=undefined;this.alone=0
      r.journal.flags.add('flown');r.dirty=true
      h.v.set(0,1.6,0);h.safe.copy(alight)
      r.trail.guide=undefined
      r.speak('Thank you! She bows, and flies home to the others.',4)
   }
   // One tick. True while he is carried.
   step(dt:number,orders:Orders){
      const {r}=this,h=r.hero
      if(!this.live)return false
      this.alone=Math.min(99,this.alone+dt)
      const s=this.scene
      if(s){
         if(orders.jump||orders.interact||orders.shoot)this.skip()
         orders.east=orders.north=0;orders.dash=orders.jump=orders.hold=orders.guard=orders.interact=orders.shoot=false;orders.bonk=false
         s.age+=dt
         if(s.age>=s.span){this.scene=undefined;if(s.id==='crane')r.trail.guide=mount}
      }
      this.called+=clamp(this.row/3-this.called,-dt*.5,dt/(s?.id==='grand'?7.5:4.6))
      if(!this.here){if(this.gusts.length)this.gusts.length=0;return false}
      if(this.ride){this.fly(dt,orders);return true}
      this.dance(dt)
      for(const i of [0,1]){
         if(this.lids[i]<=0||this.awake)continue
         this.lids[i]=Math.max(0,this.lids[i]-dt)
         if(Math.ceil(this.lids[i])<this.ticked[i]){this.ticked[i]=Math.ceil(this.lids[i]);r.cue(this.lids[i]?'tick':'eyeShut',eyes[i].at)}
         if(!this.lids[i])r.speak('Shut again. Both eyes have to be open at the same time!',3.2)
      }
      this.blow(dt);this.ring()
      const {p}=h
      if(Math.hypot(p.x-steps.x,-p.z-steps.n)<9&&h.grounded)r.trail.once('steps','Those stones are dancing! One, two, three, and round. Step on when they come by.',5)
      if(!this.awake&&Math.hypot(p.x-crane.x,-p.z-crane.n)<15&&h.grounded)r.trail.once('crane','A crane as big as a house, and fast asleep. No: one of her eyes was open just now!',5)
      if(p.y>belfry.y-1&&Math.hypot(p.x-belfry.x,-p.z-belfry.n)<9&&h.grounded&&this.row<3)r.trail.once('belfry','Hear the chime? Three notes, falling. The bells want to be rung just like that.',5)
      // The mushroom only matters once he has nothing left to shoot from here.
      if(this.row===2&&Math.hypot(p.x-spring.x,-p.z-spring.n)<4.4&&h.grounded)r.trail.once('spring','A bouncy one! It could throw you right over that wall.',4)
      return false
   }
   // The chime plays its three notes, over and over, for whoever listens.
   private get hearsChime(){
      const {x,y,z}=this.r.hero.p
      return !this.scene&&Math.hypot(x-chime.x,-z-chime.n)<=30&&Math.abs(y-chime.y)<=18
   }
   get caption(){
      if(this.row===3||this.rang<0||!this.hearsChime)return ''
      return '♪ '+['High','Middle','Low'][this.rang]+' · '+this.row+'/3'
   }
   private ring(){
      const {r}=this,t=r.t%chime.every,k=[0,2,3].filter(b=>t>=b*beat).length-1
      if(t>=6*beat){this.rang=-1;return}
      if(k===this.rang)return
      this.rang=k
      if(!this.hearsChime)return
      r.cue('silverNote',spot.set(chime.x,chime.y+2.4,-chime.n),bells[k].tone)
   }
   private blow(dt:number){
      const {r}=this,h=r.hero
      for(const g of this.gusts){
         g.age+=dt
         if(g.spent>=0){g.spent+=dt;continue}
         g.p.addScaledVector(g.way,wind.speed*(g.back?1.3:1)*dt)
         const y=r.floor.land(g.p.x,g.p.z,g.p.y+.9)
         if(y>g.p.y-3)g.p.y=damp(g.p.y,y,9,dt)
         if(g.age>wind.span){g.spent=0;continue}
         if(g.back){
            if(g.from.hit<0&&Math.hypot(g.p.x-g.from.p.x,g.p.z-g.from.p.z)<1){spot.copy(g.from.p).sub(g.way);g.from.toss(spot,6.4);r.cue('boing',g.from.p);g.spent=0}
            continue
         }
         spot.subVectors(h.p,g.p)
         const along=spot.x*g.way.x+spot.z*g.way.z,off=Math.abs(spot.x*g.way.z-spot.z*g.way.x)
         if(Math.abs(along)>wind.deep||off>wind.wide||spot.y>1.5||spot.y<-1||h.immune>1.2)continue
         const front=-(g.way.x*Math.sin(h.yaw)+g.way.z*Math.cos(h.yaw))
         if(h.striking&&front>.2){
            g.back=true;g.age=0;g.way.negate();r.cue('block',h.p)
            r.trail.once('returned','Right back at it! Now it is dizzy.',3)
         }else if(h.guard&&front>.2){r.cue('block',h.p);g.spent=0;r.trail.once('stood','The shield stands firm!',2.6)}
         else{
            h.push.x=damp(h.push.x,g.way.x*wind.push,16,dt);h.push.z=damp(h.push.z,g.way.z*wind.push,16,dt)
            r.trail.once('blown','Whoa! Hold up the shield, and it can’t take us along.',4)
         }
      }
      while(this.gusts.length&&this.gusts[0].spent>.4)this.gusts.shift()
   }
   // -------------------------------------------------------------- where to
   where(){
      const {x,y,z}=this.r.hero.p,n=-z
      if(this.ride)return 'flight'
      if(this.on>=0)return 'stones'
      if(Math.abs(y-tier.y)<1.5&&Math.hypot(x-tier.x,n-tier.n)<tier.r+.5)return 'tier'
      if(Math.abs(y-landing.y)<1.5&&Math.hypot(x-landing.x,n-landing.n)<landing.r+.3)return 'stair'
      const s=terraceAt(x,n,y)
      if(s&&y<s.y+6)return s.id
      return Number.isFinite(onGrand(x,n,y+.4,1))?'stair':'air'
   }
   objective():Aim{
      const {r}=this,{p}=r.hero,here=this.where(),n=-p.z
      const place=(id:string,hint:string)=>({at:r.book.get(id).at,hint})
      if(here==='flight')return {at:alight,hint:this.has('flown')?'Hold on, or [interact] to be there':'Lean, and look around'}
      if(here==='forecourt'||here==='stair'&&this.row===3)return here==='stair'?{at:grand.at(Math.min(grand.length,grand.near(p.x,n).station+4)),hint:'Up the grand stair'}:this.r.journal.completed>4?r.trail.court.objective():place('light5','Light the last lantern')
      if(p.y>belfry.y-1.4&&p.y<belfry.y+20&&(here==='belfry'||here==='tier'||here==='stair'||Math.hypot(p.x-belfry.x,n-belfry.n)<16)){
         if(this.row===3)return {at:grand.at(Math.max(1,Math.min(grand.length,grand.near(p.x,n).station+3))),hint:'Up the grand stair'}
         if(this.row===2&&here!=='tier')return {at:at(spring.x,spring.n,spring.y),hint:'The lowest bell hangs behind the wall'}
         return {at:bells[this.row].at,hint:['Ring the bells like the chime','High, and then the middle one','Ring the lowest bell'][this.row]}
      }
      if(here==='cradle')return place('sling2','Bounce back up to the stair')
      if(here==='roost'){
         if(!this.awake)return this.lids[0]>0||this.lids[1]>0?{at:eyes[this.lids[0]>0?1:0].at,hint:'Quick, the other eye!'}:{at:eyes[n>crane.n-4?1:0].at,hint:'Wake both of her eyes at once'}
         return this.home?{at:mount,hint:'Climb onto the crane’s back'}:{at:mount,hint:'She is on her way home'}
      }
      if(here==='steps'||here==='stones'||here==='air'&&p.y>steps.y-1&&Math.hypot(p.x-roost.x,n-roost.n)<46){
         const next=pairs.find(o=>(p.x-o.at.x)*onward[0]+(n+o.at.z)*onward[1]<-1)
         return {at:next?next.at:at(steps.x+onward[0]*(span.to+3),steps.n+onward[1]*(span.to+3),roost.y+1),hint:'Dance across on the stones'}
      }
      if(p.y>steps.y-1)return {at:at(steps.x,steps.n,steps.y+1),hint:p.y>nest.y-3&&Math.hypot(p.x-nest.x,n-nest.n)<nest.r+1?'Leap off, and glide to the King’s Terraces':'Glide over to the first terrace'}
      // Far down. In the west the tree is nearer, and everywhere else the
      // great wind flower on the isle below the terraces.
      const well=pillars.find(o=>o.id==='skyWell')!
      if(p.y>nest.y-40&&Math.hypot(p.x,n)<56||p.x<20){const o=r.trail.canopy.objective();return o.at===r.book.get('light4').at?{at:at(nest.x,nest.n,nest.y+1),hint:'Up to the nest'}:o}
      return {at:at(well.x,well.n,clamp(p.y,well.foot+1,well.top-1)),hint:'Up with the great wind flower'}
   }
}
