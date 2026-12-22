import {V,clamp,damp,smooth,wrap} from '../../src/math'
import type {Orders} from '../../berry/game/player'
import {holds,leafRim,leafRoad,lidTop,spray,stepReach,type Place,type Slab} from './places'
import {vestibule} from '../stage/isles'
import {along,eased,frame,reach,spanOf,toss} from './winds'
import {Canopy} from './canopy'
import {Court} from './court'
import {Terraces} from './terraces'
import {Climb} from './climb'
import {Depths,type Glass} from './depths'
import type {Foe} from './foes'
import type {Run} from './run'

// What the slingshot can find: bells, dewdrops, ripe fruit, and anything
// alive.
export interface Mark{id:string;at:V;bell?:Place;foe?:Foe;glass?:Glass;pod?:number
   // Anything else that answers to a pebble, and whether one looks up at it.
   hit?:(at:V)=>void;high?:boolean
   // It moves, and `at` moves with it. And one finds it whichever way one looks.
   live?:boolean;wide?:boolean
   // Large enough to be hit with one's nose against it.
   close?:boolean
   // It can be hit from this far away.
   far?:number}
export interface Shot{p:V;from:V;to:V;mark?:Mark;age:number;span:number;spent:number}
export interface Ride{vent:Place;from:V;age:number;span:number;f:number;x:number;y:number;vx:number;vy:number;hops:number}
export const range=20,nock=.13,rate=.42
const f0=frame(),spot=new V(),line=new V(),eye=new V()

export class Trail{
   prize?:Place
   revealAge=0
   readonly ember=0
   ride?:Ride
   guide?:V
   // How far beside it the lens should turn, where something is in the way.
   aside=0
   readonly opened=new Map<string,number>()
   // The slingshot: what it would hit now, how far it is raised and drawn.
   aim?:Mark
   // The next best foe or bell, for whoever throws two at once. Never a dewdrop:
   // that one turns, and nobody wants it turned by accident.
   spare?:Mark
   aimAge=0
   readonly shots:Shot[]=[]
   raise=0
   draw=0
   private loosed=-9
   private pending=-1
   private look=0
   // The leaf remembers how far along its road it is and which way it goes.
   readonly leaf:Slab
   leafAt=0
   leafWay=1
   leafSpeed=0
   private aboard=0
   // It has arrived. Nobody is taken back who has not stepped off first.
   private berthed=false
   private hot=-8
   private left=true
   readonly seen=new Set<string>()
   readonly depths:Depths
   readonly climb:Climb
   readonly canopy:Canopy
   readonly terraces:Terraces
   readonly court:Court
   constructor(readonly r:Run){
      const {book,floor,journal}=r
      this.leaf=book.slabs.find(s=>s.kind==='raft')!
      this.leaf.rim=(dx,dn)=>{const a=Math.atan2(dx,-dn)-this.heading;return leafRim(a)}
      this.steerLeaf()
      for(const o of book.places){
         // Whoever has lit the lantern beyond a gate must be able to go back.
         if(o.kind==='gate'&&o.needs&&journal.completed>o.area)journal.flags.add(o.id)
         if(this.unlocked(o))this.opened.set(o.id,-8)
         const {x,y,z}=o.at
         if(o.kind==='chest'){
            // Three posts in a row make a box that is longer than wide.
            const a=o.angle??0
            for(const d of [-.24,0,.24])floor.add({x:x+Math.cos(a)*d,z:z-Math.sin(a)*d,bottom:y-.18,top:y+lidTop-.02,radius:.29,smallProp:true})
         }
         if(o.kind==='gate'||o.kind==='curtain'||o.kind==='songGate'){
            const a=o.angle??0
            for(let i=-13;i<=13;i++)floor.add({x:x+Math.cos(a)*i*.21,z:z-Math.sin(a)*i*.21,bottom:y-.6,top:y+5,radius:.16,
               when:()=>o.kind==='curtain'?r.limit===o.area+1:!this.unlocked(o)})
         }
         if(o.kind==='gate')floor.shut=(x,n,y)=>!this.unlocked(o)&&Math.abs(x-o.at.x)<5.6&&n>-o.at.z+.25&&n<vestibule.to+2&&y>o.at.y-2.6&&y<o.at.y+6.2
         if(o.hung?.crook){const p=o.hung.from;floor.add({x:p.x,z:p.z,bottom:p.y-.4,top:p.y+4,radius:.2})}
      }
      this.depths=new Depths(r)
      this.climb=new Climb(r)
      this.canopy=new Canopy(r)
      this.terraces=new Terraces(r)
      this.court=new Court(r)
      this.gather()
   }
   // Carried, or watching. Nobody may touch him, and his feet are not his own.
   get busy(){return !!this.ride||!!this.depths.surf||!!this.terraces.ride||!!this.scene}
   // Something is being shown. The lens is not his at the moment.
   get scene(){return this.depths.scene??this.climb?.scene??this.canopy?.scene??this.terraces?.scene??this.court?.scene}
   // No chest up here holds nothing but gems. See `gifts`.
   gold(_o:{id:string}){return 0}
   unlocked(o:{id:string}){return this.r.journal.flags.has(o.id)}
   ready(o:Place){return (o.needs??[]).every(id=>this.r.journal.flags.has(id))}
   unlock(o:{id:string}){
      this.opened.set(o.id,this.r.t)
      this.r.journal.flags.add(o.id);this.r.dirty=true
      this.gather()
   }
   // Clouds that have not been called hold nobody.
   private gather(){for(const s of this.r.book.slabs)if(s.needs)s.gone=!this.r.journal.flags.has(s.needs)}
   // Whoever only falls finds the king as he left him.
   reset(fallen=false){
      this.ride=undefined;this.prize=undefined;this.revealAge=0
      this.left=true;this.aim=this.spare=undefined;this.shots.length=0
      this.raise=this.draw=this.aimAge=0;this.pending=-1;this.aboard=0;this.berthed=false
      this.r.gifts.reset();this.depths.reset();this.climb.reset();this.canopy.reset();this.terraces.reset();if(!fallen)this.court.reset()
   }
   once(key:string,message:string,time=4.1){
      if(this.seen.has(key))return
      this.seen.add(key)
      this.r.speak(message,time,key)
   }

   // Afloat on the leaf, and on the way.
   get sailing(){return this.aboard>.2&&Math.abs(this.leafSpeed)>.2}
   // Which way its tip points.
   heading=0
   private steerLeaf(){
      const L=leafRoad.length,a=leafRoad.at(clamp(this.leafAt-.6,0,L),0,spot),x=a.x,z=a.z,b=leafRoad.at(clamp(this.leafAt+.6,0,L),0,spot)
      this.heading=Math.atan2(b.x-x,b.z-z)
   }
   // ---------------------------------------------------------------- leaf
   private sail(dt:number){
      const r=this.r,h=r.hero,s=this.leaf,L=leafRoad.length
      const on=h.grounded&&!this.ride&&Math.abs(h.p.y-s.y)<.14&&holds(s,h.p.x,-h.p.z,.06)
      this.aboard=on?this.aboard+dt:0
      if(!on)this.berthed=false
      let want=0
      if(on&&this.aboard>.55&&!this.berthed){
         if(this.leafAt<=.01)this.leafWay=1
         if(this.leafAt>=L-.01)this.leafWay=-1
         // It slows down where the spray falls. Leaves like a drink.
         want=this.leafWay*(this.leafAt>spray.from&&this.leafAt<spray.to?1.05:2.9)
         r.journal.flags.add('leaf')
      }else if(!on&&h.grounded&&!this.ride){
         // Empty, it comes to whichever berth Vooo is waiting at.
         const a=leafRoad.at(0,0,spot).distanceTo(h.p),b=leafRoad.at(L,0,line).distanceTo(h.p)
         const goal=a<10&&a<b?0:b<10&&r.journal.flags.has('leaf')?L:undefined
         if(goal!==undefined&&Math.abs(goal-this.leafAt)>.02)want=clamp((goal-this.leafAt)*2.4,-6.4,6.4)
      }
      this.leafSpeed=damp(this.leafSpeed,want,want?3.2:7,dt)
      const {x,n,y}=s,was=this.leafAt
      this.leafAt=clamp(this.leafAt+this.leafSpeed*dt,0,L)
      if(this.leafAt===was)this.leafSpeed=0
      if(on&&this.leafAt!==was&&(this.leafAt===0||this.leafAt===L)){this.berthed=true;this.leafSpeed=0;r.cue('land',h.p)}
      leafRoad.at(this.leafAt,0,spot)
      s.x=spot.x;s.n=-spot.z;s.y=spot.y+.03*Math.sin(r.t*1.7)
      s.dx=s.x-x;s.dn=s.n-n;s.dy=s.y-y
      if(this.leafAt!==was)this.steerLeaf()
      if(!on)return
      r.floor.move(h.p,s.dx,-s.dn)
      h.p.y=Math.max(s.y,h.p.y+s.dy)
      if(this.leafAt>spray.from&&was<=spray.from||this.leafAt<spray.to&&was>=spray.to)r.cue('splash',h.p)
   }

   // ----------------------------------------------------------- slingshot
   get armed(){return this.r.journal.flags.has('sling')}
   marks(){
      const list:Mark[]=[]
      for(const o of this.r.book.places)if(o.kind==='bell'&&!this.unlocked(o)&&o.area<this.r.limit)list.push({id:o.id,at:o.at,bell:o})
      for(const e of this.r.enemies)if(e.hit<0&&!e.peace)list.push({id:e.def.id,at:spot.copy(e.p).setY(e.p.y+e.heart).clone(),foe:e})
      this.depths.marks(list);this.climb.marks(list);this.canopy.marks(list);this.terraces.marks(list);this.court.marks(list)
      return list
   }
   // Nearest to where the player looks wins, and only what is in sight.
   private seek(){
      const {hero:h,floor}=this.r
      let best:Mark|undefined,score=Infinity,next:Mark|undefined,second=Infinity
      eye.copy(h.p).y+=1.18
      for(const m of this.marks()){
         line.subVectors(m.at,eye)
         const d=line.length()
         if(d>(m.far??range)||d<(m.close?.25:1.1))continue
         const turn=Math.abs(wrap(Math.atan2(line.x,-line.z)-this.look))
         if(!m.wide&&turn>(m.id===this.aim?.id?1.16:1.02))continue
         const value=turn*(1.1+4/d)+d*.035-(m.id===this.aim?.id?.22:0)-(m.foe?0:.12)+(m.foe?.hard?.7:0),also=!!(m.foe||m.bell)
         if(value>=(also?second:score))continue
         const hit=floor.rock?.hit(eye,line.multiplyScalar(1/d),d-.5)
         if(hit)continue
         if(value<score){
            if(best&&(best.foe||best.bell)){next=best;second=score}
            best=m;score=value
         }else{next=m;second=value}
      }
      this.spare=this.r.gifts.has('twins')?next:undefined
      if(best?.id!==this.aim?.id)this.aimAge=0
      this.aim=best
   }
   private loose(){
      const r=this.r,h=r.hero,from=h.p.clone()
      from.y+=1.06
      from.x+=Math.sin(h.yaw)*.42;from.z+=Math.cos(h.yaw)*.42
      const m=this.aim
      const to=m?m.at.clone():from.clone().add(new V(Math.sin(this.look)*17,-1.2,-Math.cos(this.look)*17))
      if(!m&&r.floor.rock){
         line.subVectors(to,from);const d=line.length(),hit=r.floor.rock.hit(from,line.multiplyScalar(1/d),d)
         if(hit)to.copy(hit.point)
      }
      this.shots.push({p:from.clone(),from,to,mark:m,age:0,span:Math.max(.08,from.distanceTo(to)/31),spent:-1})
      r.cue('sling',from)
      r.shotsFired++
      if(!r.gifts.has('twins'))return
      // The second one goes for something else, or flies along beside it.
      const s=this.spare,aside=s?s.at.clone():to.clone().add(new V(Math.cos(this.look)*.42,.16,Math.sin(this.look)*.42))
      this.shots.push({p:from.clone(),from:from.clone(),to:aside,mark:s,age:-.07,span:Math.max(.08,from.distanceTo(aside)/31),spent:-1})
   }
   private strike(s:Shot){
      const r=this.r
      s.spent=0
      if(!s.mark){r.cue('pebbleTink',s.p);return}
      const {bell,foe,glass,pod}=s.mark
      s.mark.hit?.(s.p)
      if(bell&&!this.unlocked(bell))this.ring(bell)
      if(foe&&foe.hit<0){foe.pop(r);if(foe.hit>=0){r.kills++;r.cue('pebbleHit',s.p)}}
      if(glass)this.depths.turn(glass)
      if(pod!==undefined)this.depths.ripen(pod)
   }
   private shoot(dt:number,orders:Orders&{shoot?:boolean;look?:number}){
      const r=this.r,h=r.hero
      this.look=orders.look??Math.PI-h.yaw
      this.aimAge+=dt
      if(this.armed&&!this.busy&&!h.guard)this.seek();else this.aim=undefined
      const since=r.t-this.loosed
      if(orders.shoot&&this.armed&&!this.busy&&!h.guard&&!h.stun&&since>rate&&this.pending<0){this.pending=0;this.loosed=r.t}
      orders.shoot=false
      if(this.pending>=0){
         // Turn to the target while the band goes back, then let go.
         const m=this.aim
         const goal=m?Math.atan2(m.at.x-h.p.x,m.at.z-h.p.z):Math.PI-this.look
         h.yaw+=wrap(goal-h.yaw)*(1-Math.exp(-dt*34))
         this.pending+=dt
         if(this.pending>=nock){this.pending=-1;this.loose()}
      }
      this.raise=damp(this.raise,since<.62?1:0,since<.62?30:9,dt)
      this.draw=damp(this.draw,this.pending>=0?1:0,this.pending>=0?24:46,dt)
      for(const s of this.shots){
         s.age+=dt
         if(s.spent>=0){s.spent+=dt;continue}
         if(s.mark?.foe&&s.mark.foe.hit<0)s.to.copy(s.mark.foe.p).y+=s.mark.foe.heart
         if(s.mark?.live)s.to.copy(s.mark.at)
         const f=clamp(s.age/s.span)
         s.p.lerpVectors(s.from,s.to,f).y+=.055*s.from.distanceTo(s.to)*f*(1-f)
         if(f>=1)this.strike(s)
      }
      while(this.shots.length&&this.shots[0].spent>.3)this.shots.shift()
   }
   ring(o:Place){
      if(this.unlocked(o))return
      const r=this.r
      this.unlock(o)
      r.cue('bellRing',o.at,undefined,o.phrase)
      this.guide=o.at
      const gate=r.book.places.find(g=>(g.kind==='gate'||g.kind==='lid')&&g.needs?.includes(o.id))
      if(gate?.needs){
         const left=gate.needs.filter(id=>!r.journal.flags.has(id)).length
         if(gate.kind==='lid'){
            // The climb has a scene of its own for it.
            r.speak(left?o.text:'Both bells! The Crown Door is turning!',4.6)
            if(!left)this.climb.reset()
            return
         }
         if(!left&&!this.unlocked(gate)){
            this.unlock(gate);r.cue('gate',gate.at)
            r.speak('Both bells! The Orchard Gate is opening. The leaf will take us there.',5.4)
            this.guide=leafRoad.at(0)
            return
         }
         if(left){r.speak('One! A light went up on the Orchard Gate. I hear another bell, high up.',5);return}
      }
      if(o.id==='cloudBell')this.guide=new V(52,38.9,61.6)
      r.speak(o.text,4.4)
   }

   // --------------------------------------------------------------- rides
   pass(o:Place,distance:number,dy:number){
      const r=this.r,h=r.hero
      if(o.kind==='gate'&&!this.unlocked(o)&&distance<7&&Math.abs(dy)<2.4){
         if(!r.journal.flags.has('sawGate')){r.journal.flags.add('sawGate');r.dirty=true}
         this.once(o.id,this.armed?o.text:'Two silver bells hold this gate shut. Both hang out of reach. What could hit them?',5.4)
      }
      if(o.kind==='stall'&&distance<7&&r.sayFor<.5&&!r.journal.flags.has('moss'))this.once('moss','That is Moss, who trades! Our gems are worth something there.',4.6)
      if(o.kind==='curtain'&&r.limit===o.area+1&&distance<4.4)this.once(o.id,o.text,5)
      this.court.pass(o,distance,dy)
      if(o.kind==='bell'&&!this.unlocked(o)&&!this.armed&&distance<9)this.once(o.id+'far','A silver bell! Much too far to reach by hand...',3.6)
      if(o.kind!=='breeze'&&o.kind!=='mushroom')return
      if(o.text&&distance<4&&Math.abs(dy)<1.4&&!o.asks&&!this.busy&&this.ready(o))this.once(o.id,o.text,5)
      if(o.asks||!this.ready(o)||distance>stepReach||dy>.9||dy<-.4||h.v.y>.07||this.busy||!this.left||r.t-this.hot<.9)return
      this.lift(o)
   }
   canRide(o:Place){return (o.kind==='breeze'||o.kind==='mushroom')&&this.ready(o)}
   lift(o:Place){
      const h=this.r.hero
      this.ride={vent:o,from:h.p.clone(),age:0,span:spanOf(o),f:0,x:0,y:0,vx:0,vy:0,hops:0}
      this.hot=this.r.t;this.left=false
      this.guide=o.kind==='breeze'?undefined:o.target
      h.guard=false
      if(o.kind==='mushroom'){this.r.cue('boing',o.at);h.leap('boing',12)}
      else{this.r.cue('spring',o.at);h.leap('spring',9)}
   }
   private float(dt:number,orders:Orders){
      const lift=this.ride!,h=this.r.hero,o=lift.vent
      lift.age+=dt
      const f=clamp(lift.age/lift.span)
      h.last.copy(h.p)
      if(o.kind==='mushroom')toss(h.p,lift.from,o,f)
      else{
         lift.f=eased(f)
         const {at,way,side,up}=along(o,lift.f,f0)
         // Lean with the stick. Space gives a flutter upwards.
         const lean=clamp(orders.east*side.x-orders.north*side.z,-1,1)
         lift.vx+=(lean*17-lift.x*(Math.abs(lean)>.1?1.2:4.6)-lift.vx*4.4)*dt
         if(orders.jump&&lift.age>.5){lift.vy=5.4;lift.hops++;this.r.cue('doubleJump',h.p)}
         orders.jump=false
         lift.vy+=(-9.2*lift.y-lift.vy*2.5)*dt
         lift.x=clamp(lift.x+lift.vx*dt,-reach.side,reach.side);lift.y=clamp(lift.y+lift.vy*dt,-reach.up,reach.up)
         if(Math.abs(lift.x)>=reach.side)lift.vx*=.5
         // Taken up from the ground, and set down where the line ends.
         const hold=smooth(0,.05,f)*smooth(1,.93,f)
         spot.copy(at).addScaledVector(side,lift.x*hold).addScaledVector(up,lift.y*hold)
         h.p.lerpVectors(lift.from,spot,smooth(0,.035,f))
         const face=Math.atan2(way.x,way.z)
         h.yaw+=wrap(face+clamp(-lift.vx*.07,-.4,.4)-h.yaw)*(1-Math.exp(-dt*6))
      }
      h.v.subVectors(h.p,h.last).multiplyScalar(1/dt)
      h.grounded=false
      h.immune=.68;h.air+=dt;h.liftAge+=dt;h.stride=0;h.pace*=.907
      if(o.kind==='mushroom'){const to=o.target!;h.yaw+=wrap(Math.atan2(to.x-lift.from.x,to.z-lift.from.z)-h.yaw)*(1-Math.exp(-dt*9))}
      if(f<1)return
      const to=o.target??along(o,1,f0).at
      h.p.copy(to);h.v.set(0,-2,0)
      h.safe.copy(to)
      this.hot=this.r.t
      this.ride=undefined
   }
   stepOrders(dt:number,orders:Orders){
      this.court.step(dt,orders)
      const below=this.depths.step(dt,orders),within=this.climb.step(dt,orders)||below
      this.canopy.step(dt,orders)
      const carried=this.terraces.step(dt,orders)||within
      this.shoot(dt,orders)
      this.sail(dt)
      if(carried)return
      if(this.ride)this.float(dt,orders)
      else{
         this.canopy.before(dt,orders)
         this.r.hero.step(dt,orders,true)
         this.depths.after();this.canopy.after(dt)
         if(!this.left){
            const p=this.r.hero.p
            this.left=!this.r.book.places.some(o=>(o.kind==='breeze'||o.kind==='mushroom')&&!o.asks&&Math.hypot(o.at.x-p.x,o.at.z-p.z)<stepReach+.3)
         }
      }
   }

   // --------------------------------------------------------------- hands
   interact(o:Place){
      const r=this.r
      if(o.kind==='sign')r.speak(o.text,4.8,o.id)
      if(o.kind==='stall'){r.trading=true;return}
      if(o.kind==='breeze'&&o.asks&&this.canRide(o)&&r.hero.grounded&&!this.ride)this.lift(o)
      this.depths.interact(o);this.climb.interact(o);this.canopy.interact(o);this.terraces.interact(o);this.court.interact(o)
      if(o.kind!=='chest'||this.unlocked(o))return
      this.unlock(o)
      this.prize=o;this.revealAge=0
      r.cue('chestOpen',o.at)
      r.gifts.open(o)
      if(o.id==='sling'){
         r.speak('A slingshot! [shoot]: it aims by itself. Those silver bells want ringing!',8)
         this.guide=r.book.get('cloudBell').at
      }
      if(o.id==='parasol'){
         r.speak('The dancers’ parasol! Hold [jump] in the air, and it carries us.',8)
         this.guide=this.canopy.calls(0)
      }
   }
   prompt(o?:Place){
      if(!o||this.busy)return ''
      if(o.kind==='breeze'&&o.asks&&this.canRide(o)&&this.r.hero.grounded)return o.text
      if(o.kind==='sign'&&this.r.sayFor===0)return 'Read'
      if(o.kind==='chest'&&!this.unlocked(o))return 'Open chest'
      if(o.kind==='stall')return 'Trade with Moss'
      return this.depths.prompt(o)||this.climb.prompt(o)||this.canopy.prompt(o)||this.terraces.prompt(o)||this.court.prompt(o)
   }
}
