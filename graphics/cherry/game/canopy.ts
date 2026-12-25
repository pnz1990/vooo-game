import {brake,pull,still} from '../../src/gameplay/glide'
import {V,clamp,damp,mix,smooth} from '../../src/math'
import {aloft} from '../stage/heartwood'
import {airy,thicket} from '../stage/crown'
import {barrow,bees as homes,beyond,eye,gateAt,gust,inCanopy,inKnot,knot,knotSpot,nest,onStair,pillars,stair,stairLength,standOf,steady,stepAt,timekeeper,wheels,windReach,windRoad,type Pillar,east,northEast,south,southEast} from '../stage/canopy'
import {barrowSpot,rollsBy,stoneOut} from '../stage/knotwork'
import {isles} from '../stage/isles'
import {midst} from '../stage/terraces'
import type {Key,Scene} from './depths'
import type {Place} from './places'
import type {Aim,Orders,Run} from './run'
import type {Mark} from './trail'

// What happens in the Canopy. The dancers left a parasol behind, and with it
// the wind is a way: up in its pillars, along its road, and down wherever one
// likes. A fall is not a mishap any more as long as there is ground below.

// ---------------------------------------------------------------- the bees
export class Bee{
   // How much of its way it has come, how far it is pressed down, and how fast.
   come=0
   dip=0
   speed=0
   readonly p=new V()
   readonly home:V
   constructor(readonly i:number){const [x,n,y]=homes[i];this.home=new V(x,y,-n);this.place(0)}
   get back(){return this.p.y+.5}
   private place(t:number){
      const f=smooth(0,1,this.come),far=1-f,i=this.i
      this.p.copy(this.home).add(new V(.24*Math.sin(t*.9+i*2)+far*(26-4*i),.16*Math.sin(t*1.5+i*2.4)-this.dip+far*(7+3*i)+2.4*Math.sin(f*Math.PI),.24*Math.cos(t*.8+i)+far*(15-9*i)))
   }
   step(t:number,dt:number,called:number){
      if(called>this.i*.32)this.come=Math.min(1,this.come+dt/2.1)
      this.speed+=(-this.dip*62-this.speed*6.4)*dt;this.dip+=this.speed*dt
      this.place(t)
   }
}
const key=(t:number,eye:V,look:V,fov:number,cut=false):Key=>({t,eye,look,fov,cut})
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
export const scenes:Record<string,Omit<Scene,'age'>>={
   // The stone in front of the barrow rolls away, far down on the orchard floor.
   barrow:{id:'barrow',span:4.1,glide:false,keys:[key(0,at(barrow.x-9,barrow.n-6.4,barrow.y+3.4),at(barrow.x,barrow.n,barrow.y+1.1),44,true),key(4.1,at(barrow.x-7.4,barrow.n-6.4,barrow.y+2.7),at(barrow.x,barrow.n,barrow.y+1),40)]},
   // The three wheels turn, and the wind finds its road again.
   windRoad:{id:'windRoad',span:3.9,glide:true,keys:[key(0,at(29.4,-25.6,111.8),at(38,-35,111),56),key(3.9,at(31.6,-28.6,111.9),at(52,-43.5,107.4),66)]}
}
// For how long an eye that was hit by a pebble stays awake.
export const vigil=9.5
const spot=new V(),way=new V(),grad=new V()

export class Canopy{
   readonly bees=homes.map((_,i)=>new Bee(i))
   scene?:Scene
   // The parasol: how far it is open, whether it is up, and since when.
   open=0
   up=false
   age=0
   // Whatever wind has it: a pillar, or the road and how far along it.
   pillar?:Pillar
   blown=0
   along=0
   // Which way he leans under it, for whoever draws him.
   readonly lean=new V()
   // When a wheel was hit, how long the eye will watch, how far its door and
   // the stone of the barrow are out of the way.
   readonly spun=wheels.map(()=>-99)
   awake=0
   ajar=0
   rolled=0
   beaten=-9
   // Rustling through blossom: how hard, and where.
   rustle=0
   readonly brushed=new V()
   // How often he has bounced on blossom since he last stood on something, and
   // whether it has given way.
   private bounces=0
   private through=false
   private pressed=false
   private carried=false
   private flower=0
   private ticked=0
   private hush=0
   // For how long he has leaned into blossom and got nowhere, and how long it
   // takes until he can steer again after it has shaken him off.
   private leaning=0
   private shaken=0
   constructor(readonly r:Run){
      const {floor}=r
      // The door in the knot, and the stone before the barrow.
      for(let i=-7;i<=7;i++){const p=inKnot(gateAt,i*.17,knot.floor);floor.add({x:p.x,z:p.z,radius:.2,bottom:knot.floor-.8,top:knot.floor+3.2,when:()=>this.ajar<.42})}
      const [fx,fn]=barrow.face,a=Math.atan2(fx-barrow.x,fn-barrow.n)
      for(let i=-5;i<=5;i++){const s=i*.2,x=barrow.x+Math.sin(a)*1.95+Math.cos(a)*s,n=barrow.n+Math.cos(a)*1.95-Math.sin(a)*s;floor.add({x,z:-n,radius:.24,bottom:barrow.y-.5,top:barrow.y+2.4,when:()=>this.rolled<.6})}
      // The stone itself, before the porch and later beside it.
      for(const aside of [0,rollsBy])for(let i=-3;i<=3;i++){const p=barrowSpot(stoneOut,aside+i*.29,0);floor.add({x:p.x,z:p.z,radius:.24,bottom:barrow.y-.6,top:barrow.y+2.2-Math.abs(i)*.16,when:()=>this.rolled<.5===(aside===0)})}
      // Rails up the stair, on either hand.
      for(const side of [-1,1])for(let f=.045;f<.955;f+=.0066){const p=stepAt(f,side*(stair.half-.05));floor.add({x:p.x,z:p.z,radius:.16,bottom:p.y-1.2,top:p.y+4.2,smallProp:true})}
      const gate=floor.shut
      floor.shut=(x,n,y)=>gate(x,n,y)||y>95&&this.live&&this.ajar<.42&&beyond(x,n,y)
      this.restore()
   }
   private has(id:string){return this.r.journal.flags.has(id)}
   get live(){return this.r.limit>3}
   get armed(){return this.live&&this.has('parasol')}
   restore(){
      if(wheels.every(o=>this.has(o.id)))this.r.journal.flags.add('windRoad')
      this.ajar=Number(this.has('watcher'));this.rolled=Number(this.has('barrow'))
      for(const b of this.bees)b.come=Number(this.has('dinnerBell'))
   }
   reset(){this.scene=undefined;this.up=this.pressed=this.carried=this.through=false;this.bounces=0;this.open=this.age=this.awake=this.blown=this.flower=this.leaning=this.shaken=0;this.pillar=undefined;this.r.hero.sail=undefined;if(!this.has('watcher'))this.ajar=0}
   blows(o:Pillar){return this.armed&&(o.needs==='light4'?this.r.limit>4&&this.r.journal.completed>3:this.has(o.needs))}
   // The strongest wind that blows where he is.
   private windAt(test:(o:Pillar)=>boolean){let best:Pillar|undefined;for(const o of pillars)if((!best||o.top>best.top)&&this.blows(o)&&test(o))best=o;return best}
   get here(){const {x,y,z}=this.r.hero.p;return this.live&&this.r.journal.completed>2&&!this.r.trail?.terraces?.ride&&inCanopy(x,-z,y)&&!(y<96.6&&y>95.4&&Math.abs(x-aloft.x)<aloft.w&&Math.abs(-z-aloft.n)<aloft.d&&!this.has('light3'))}
   // The cloud leaves him alone as long as he could still open the parasol
   // and get somewhere: until he is below the lowest of the isles.
   get forgiving(){
      const {x,y,z}=this.r.hero.p
      return this.armed&&(y>28||y-this.r.floor.surface(x,z,y+.2)<9)
   }
   // Where a pillar is best seen from here.
   calls(i:number){const o=pillars[i];return at(o.x,o.n,clamp(this.r.hero.p.y+2,o.foot,o.top))}
   play(id:keyof typeof scenes){this.scene={...scenes[id],age:0};this.r.hero.guard=false;this.r.near=undefined}
   skip(){const s=this.scene;if(s&&s.age>.5)s.age=Math.max(s.age,s.span-.02)}
   // ------------------------------------------------------------- targets
   marks(list:Mark[]){
      if(!this.live||this.r.hero.p.y<86)return
      if(!this.has('windRoad')&&this.armed)wheels.forEach((o,i)=>{if(!this.has(o.id))list.push({id:o.id,at:o.at,high:true,hit:()=>this.spin(i)})})
      if(!this.has('watcher')&&this.awake<=0)list.push({id:'eye',at:eye.at,hit:()=>this.wake()})
      if(!this.has('barrow')&&this.r.hero.p.distanceTo(timekeeper.at)<8)list.push({id:'timekeeper',at:spot.copy(timekeeper.at).setY(timekeeper.at.y+.7).clone(),hit:()=>this.beat()})
   }
   spin(i:number){
      const {r}=this,o=wheels[i]
      if(this.has(o.id))return
      r.trail.unlock(o);this.spun[i]=r.t
      const n=wheels.filter(q=>this.has(q.id)).length
      r.cue('silverNote',o.at,[74,71,67][n-1]);r.cue('zoomRev',o.at)
      if(n<3){r.speak(n===1?'It spins! Hear that? The first note of a waltz.':'Two! One more, and the wind knows the way again.',4);return}
      r.trail.unlock({id:'windRoad'});r.cue('zoomGo',o.at)
      this.play('windRoad')
      r.speak('The wind road! It goes out and all the way round the crown. Leap onto it!',5.4)
   }
   beat(){
      const {r}=this
      this.beaten=r.t;r.cue('thud',timekeeper.at)
      if(this.has('barrow'))return
      r.trail.unlock({id:'barrow'});r.cue('grind',at(barrow.x,barrow.n,barrow.y))
      this.play('barrow')
      r.speak('One, two, three! Something answered, down on the orchard floor.',5)
   }
   wake(){
      const {r}=this
      this.awake=vigil;this.ticked=Math.ceil(vigil)
      r.cue('eyeOpen',eye.at)
      r.speak(this.has('sawEye')?'It is awake! Go, go, go!':'It is awake, and its door is open! Quick, before it falls asleep again!',4)
      r.journal.flags.add('sawEye')
      r.trail.guide=inKnot(gateAt-.6,0,knot.floor+.6);r.trail.aside=.34
   }
   // --------------------------------------------------------------- hands
   prompt(o:Place){return o.kind==='drum'&&this.r.t-this.beaten>.7?'Beat the drum':''}
   interact(o:Place){if(o.kind==='drum')this.beat()}
   // ---------------------------------------------------------- the parasol
   // Before his feet get to move: what the air does with him.
   before(dt:number,orders:Orders){
      const {r}=this,h=r.hero,{p,v}=h
      if(!this.armed||r.trail.climb.borne>0){h.sail=undefined;this.up=this.carried=false;this.open=damp(this.open,0,19,dt);return}
      if(orders.jump){this.pressed=!h.grounded&&h.grace<=0;this.carried=false}
      if(h.grounded){
         this.up=this.carried=false;this.pillar=undefined
         // Into a wind flower, and it takes him along.
         const o=this.windAt(q=>Math.abs(p.y-q.foot)<.9&&Math.hypot(p.x-q.x,-p.z-q.n)<1.15)
         this.flower=o?this.flower+dt:0
         if(o&&this.flower>.16&&!h.guard){h.leap('spring',7.4);this.up=this.carried=true;this.age=0;this.flower=0}
      }
      const want=!h.grounded&&!h.stun&&(this.carried||this.pressed&&orders.hold)
      if(want&&!this.up&&v.y<.5){this.up=true;this.age=0;r.cue('swing',p)}
      if(!want)this.up=false
      this.open=damp(this.open,Number(this.up),this.up?still.open:still.shut,dt)
      this.pillar=undefined;this.blown=damp(this.blown,0,3,dt)
      if(!this.up){h.sail=undefined;this.lean.multiplyScalar(Math.exp(-6*dt));return}
      this.age+=dt
      // The pull of the earth, given back. What is left is the air's.
      v.y+=pull(v)*dt
      const idle=Math.hypot(orders.east,orders.north)<.1
      let goal=orders.dash?still.dive:still.fall,rate=brake(v,goal),speed=orders.dash?still.rush:still.pace,x=0,z=0
      const o=this.windAt(q=>p.y>q.foot-.6&&p.y<q.top+1.4&&Math.hypot(p.x-q.x,-p.z-q.n)<q.r)
      if(o){
         const dx=o.x-p.x,dz=-o.n-p.z,hold=smooth(o.r,o.r*.66,Math.hypot(dx,dz)),left=o.top-p.y
         goal=mix(goal,clamp(left*2.1,-1.3,mix(8.4,15,smooth(9,22,left))),hold);rate=4.6
         this.pillar=o;this.carried=true
         // He stays in the middle unless he wants out.
         if(idle){x=dx*1.7;z=dz*1.7}
      }else if(this.has('windRoad')&&p.y>90&&p.x>28){
         const g=gust(p,way),k=smooth(windReach,windReach*.55,g.d)*smooth(.995,.955,g.f)
         if(k>0){
            const pace=11.8*mix(1,.42,smooth(.88,.99,g.f))
            this.blown=Math.max(this.blown,k);this.along=g.f;this.carried=true
            spot.subVectors(g.at,p).addScaledVector(way,-spot.dot(way))
            x=way.x*pace*k+spot.x*(idle?1.5:.5);z=way.z*pace*k+spot.z*(idle?1.5:.5)
            goal=mix(goal,way.y*pace+(g.at.y-p.y)*1.9,k);rate=6;speed=mix(speed,4.4,k)
         }
      }
      v.y=damp(v.y,goal,rate,dt)
      // Nobody has ever sailed off the edge of the sky. Far out the wind turns.
      const out=offing(p.x,-p.z),far=smooth(96,110,out)*7.6+smooth(108,122,out)*4
      if(far>0){const a=homeward(p.x,-p.z);x+=a[0]*far;z-=a[1]*far;r.trail.once('offing','The wind is turning us round. There is only sky out there.',4)}
      if(this.shaken>0){this.shaken-=dt;speed*=.1}
      h.sail={speed,rate:this.blown>.2?3.4:still.steer,x,z}
      this.lean.x=damp(this.lean.x,clamp(v.x/8,-1,1),4,dt);this.lean.z=damp(this.lean.z,clamp(v.z/8,-1,1),4,dt)
      if(this.age>.1)r.trail.once('float',this.pillar?'Up, up, up! Steer out of it whenever you like.':'We are flying! Let go of [jump], and we drop.',3.6)
   }
   // And after: blossom is soft, but nobody gets through a whole bough of it.
   after(dt:number){
      const h=this.r.hero,{p,v}=h
      this.rustle=Math.max(0,this.rustle-dt*2.6);this.hush=Math.max(0,this.hush-dt)
      if(!this.live||p.y<78)return
      if(h.grounded){this.bounces=this.leaning=0;this.through=false}
      const mid=p.y+.8,d=thicket(p.x,-p.z,mid)
      // Straight down, and nowhere else: a bough is no shortcut.
      if(this.through){if(d>.5)this.through=false;v.x*=Math.exp(-dt*9);v.z*=Math.exp(-dt*9);this.shaken=.2;this.rustle=1;this.brushed.copy(p).y+=.8}
      else if(d<.5&&!this.inside(p)){
         const e=.12
         grad.set(thicket(p.x+e,-p.z,mid)-thicket(p.x-e,-p.z,mid),thicket(p.x,-p.z,mid+e)-thicket(p.x,-p.z,mid-e),thicket(p.x,-p.z-e,mid)-thicket(p.x,-p.z+e,mid))
         if(grad.lengthSq()>1e-9){
            grad.normalize()
            const push=Math.min(.09,.5-d)
            // From above it is a cushion. It throws him off to the side, and if
            // it cannot get rid of him it lets him through.
            if(grad.y>.45&&v.y<.1&&!h.grounded&&d<.34){
               const l=Math.max(.2,Math.hypot(grad.x,grad.z))
               v.set(v.x*.6+grad.x/l*2.6,4.2,v.z*.6+grad.z/l*2.6);h.hops=2
               this.brushed.copy(p);this.rustle=1;this.r.cue('boing',p);this.hush=.35
               if(++this.bounces>3){this.through=true;this.bounces=0}
               return
            }
            // However much it leans, in the air it is a wall. Nobody rides up
            // on it.
            if(grad.y>0&&!h.grounded){const l=Math.hypot(grad.x,grad.z);if(l<.02)return;grad.set(grad.x/l,0,grad.z/l)}
            const into=v.dot(grad)
            p.addScaledVector(grad,h.grounded?0:push)
            if(h.grounded){p.x+=grad.x*push;p.z+=grad.z*push}
            if(into<0)v.addScaledVector(grad,-into*(h.grounded?0:1.15))
            this.brushed.copy(p).addScaledVector(grad,-.5).y+=.8
            if(into<-1.2){this.rustle=1;if(!this.hush){this.hush=.35;this.r.cue('swing',p)}}
            // Nobody hangs on a twig for ever: it lets him bob on it for a
            // moment, and then the whole bough shakes him off.
            this.leaning=!h.grounded&&v.lengthSq()<1.4?this.leaning+dt:0
            if(this.leaning>.4){
               const l=Math.hypot(grad.x,grad.z)
               this.leaning=0;this.shaken=.55;this.rustle=1;this.r.cue('swing',p)
               if(l>.12)v.set(grad.x/l*3.6,Math.min(0,grad.y)*2,grad.z/l*3.6);else v.y=-3
            }
         }
      }
      if(v.y>0||h.grounded)return
      for(const b of this.bees){
         if(b.come<.96||Math.hypot(p.x-b.p.x,p.z-b.p.z)>1.02||p.y>b.back+.14||p.y<b.back-.5)continue
         b.speed=Math.max(3.4,-v.y*.5);p.y=b.back
         this.up=this.carried=this.pressed=false
         h.leap('boing',12.8);this.r.cue('boing',b.p)
         this.r.trail.once('bee','Boing! They do not mind at all. On to the next one!',3.4)
         return
      }
   }
   private inside(p:V){return beyond(p.x,-p.z,p.y)}
   // One tick of everything else.
   step(dt:number,orders:Orders){
      const {r}=this,h=r.hero,{p}=h
      if(!this.live)return
      const s=this.scene
      if(s){
         if(orders.jump||orders.interact||orders.shoot)this.skip()
         orders.east=orders.north=0;orders.dash=orders.jump=orders.hold=orders.guard=orders.interact=orders.shoot=false;orders.bonk=false
         s.age+=dt
         if(s.age>=s.span){this.scene=undefined;if(s.id==='windRoad')r.trail.guide=windRoad.getPointAt(.12)}
      }
      const rung=r.t-(r.trail.opened.get('dinnerBell')??99)
      for(const b of this.bees)b.step(r.t,dt,this.has('dinnerBell')?rung:-1)
      this.rolled=clamp(this.rolled+(this.has('barrow')&&(!s||s.age>.7)?dt/1.9:0))
      if(this.awake>0&&!s){
         this.awake=Math.max(0,this.awake-dt)
         if(Math.ceil(this.awake)<this.ticked){this.ticked=Math.ceil(this.awake);r.cue(this.awake?'tick':'eyeShut',eye.at)}
         if(!this.awake&&!this.has('watcher'))r.speak('Asleep again. Back up to the lookout, and once more!',3.4)
      }
      const wide=this.has('watcher')||this.awake>1.1?1:smooth(0,1.1,this.awake)
      this.ajar=wide>this.ajar?Math.min(wide,this.ajar+dt/.42):wide
      if(!this.has('watcher')&&this.ajar>.3){
         const {along,side}=knotSpot(p.x,-p.z)
         if(along>gateAt+.75&&Math.hypot(along,side)<knot.room&&Math.abs(p.y-knot.floor)<1.6){r.trail.unlock({id:'watcher'});this.awake=0;r.cue('gate',eye.at);r.speak('We are in! It smiled at us. I think it only wanted company.',4.4)}
      }
      if(h.striking&&!this.has('barrow')&&p.distanceTo(timekeeper.at)<1.5)this.beat()
      if(this.has('parasol')||p.y<96)return
      if(Math.hypot(p.x-standOf.get('perch')!.x,-p.z-standOf.get('perch')!.n)<9)r.trail.once('perch','Look! From here one sees all the way back to where we began.',4.4)
   }
   // -------------------------------------------------------------- where to
   where(){
      const {x,y,z}=this.r.hero.p,n=-z
      if(y>nest.y-1.6&&Math.hypot(x-nest.x,n-nest.n)<7)return 'nest'
      const s=onStair(x,n,y),k=knotSpot(x,n)
      if(y>96&&y<103&&Math.hypot(k.along,k.side)<knot.room-.1&&beyond(x,n,y))return 'knot'
      if(beyond(x,n,y))return s.f>.02?'stair':'knot'
      if(Math.abs(y-knot.floor)<3&&k.along<0&&k.along>-7&&Math.abs(k.side)<2.4)return 'door'
      for(const [id,o] of standOf)if(Math.hypot(x-o.x,n-o.n)<o.r+.4&&Math.abs(y-o.y)<1.8)return id
      for(const [id,b] of [['south',south],['southEast',southEast],['east',east],['northEast',northEast]] as const){const o=b.near(x,n);if(o.d<2.6&&y>b.top(o)-1&&y<b.top(o)+5)return id}
      if(Math.abs(x-aloft.x)<aloft.w+1&&n>aloft.n-aloft.d-8&&n<aloft.n+aloft.d&&y>94&&y<100)return 'deck'
      return y<70?'floor':'air'
   }
   objective():Aim{
      const {r}=this,{p}=r.hero,here=this.where(),n=-p.z,has=(id:string)=>this.has(id)
      const place=(id:string,hint:string)=>({at:r.book.get(id).at,hint}),stand=(id:string,hint:string)=>{const o=standOf.get(id)!;return {at:at(o.x,o.n,o.y+.5),hint}}
      const wind=(i:number,hint:string)=>{const o=pillars[i];return {at:at(o.x,o.n,clamp(p.y,o.foot+1,o.top-1)),hint}}
      const down=p.y<80
      if(here==='nest'||here==='stair')return here==='stair'?{at:stepAt(Math.min(1,onStair(p.x,n,p.y).f+3.4/stairLength),0,1),hint:'Up the dancers’ stair'}:place('light4','Light the lantern on top of the world')
      if(here==='knot')return {at:stepAt(.05,0,1),hint:'Up the dancers’ stair'}
      if(!has('parasol'))return place('parasol','Out along the southern bough')
      if(!has('eastLight')){
         if(down)return wind(0,'Into the wind flower')
         if(!has('windRoad')){
            if(here==='southEast'||here==='window'||p.y>103&&p.x>13){const o=wheels.find(q=>!has(q.id))!;return {at:o.at,hint:'Set the paper wheels spinning'}}
            return p.y>104&&this.pillar?{at:southEast.on(southEast.near(19.6,-19).s),hint:'Over to the next bough'}:wind(0,'Hold jump, and float into the wind')
         }
         return here==='air'&&this.blown>.1?stand('dock','Ride the wind road'):here==='southEast'||here==='window'||p.y>105?{at:windRoad.getPointAt(.02),hint:'Leap onto the wind road'}:wind(0,'Into the wind')
      }
      if(down)return wind(1,'Into the wind flower')
      if(here==='lookout'||has('watcher')||this.awake>0)return this.awake>0||has('watcher')?{at:inKnot(gateAt,0,knot.floor+1),hint:has('watcher')?'Through the Watcher’s Door':'Quick, through the door!'}:{at:eye.at,hint:'Shoot the eye, and be quick'}
      if(here==='northEast'||here==='hollyhock'||here==='door'||this.pillar?.id==='lookoutWell')return this.pillar&&p.y>112||p.y>110?stand('lookout','Over to the lookout'):wind(2,'Up with the wind, to the lookout')
      if(!has('dinnerBell'))return place('dinnerBell','Ring the dinner bell')
      const next=this.bees.find(b=>n<b.home.z*-1-.4)
      return next&&p.y<100?{at:next.home,hint:'Hop from bee to bee'}:{at:northEast.on(northEast.near(19,12.8).s),hint:'Hop from bee to bee'}
   }
}
// How far out over the sea of clouds somebody is, measured from the line
// between the lookout and the great tree or from the midst of the terraces,
// and which way is back. The nearest of the isles that are only there to be
// looked at has a wind of its own: nobody would get away from it again.
const faraway=isles.find(o=>o.id==='faraway1')!
const lonely=(x:number,n:number)=>126-1.2*Math.max(0,Math.hypot(x-faraway.x,n-faraway.n)-faraway.w)
const offing=(x:number,n:number)=>Math.max(Math.min(Math.hypot(x,n-clamp(n,-170,-25)),Math.hypot(x-midst.x,n-midst.n)+36),lonely(x,n))
const homeward=(x:number,n:number):[number,number]=>{
   const l=Math.max(.01,Math.hypot(x-faraway.x,n-faraway.n))
   if(lonely(x,n)>96&&l<Math.hypot(faraway.x,faraway.n+25))return [(x-faraway.x)/l,(n-faraway.n)/l]
   const over=Math.hypot(x-midst.x,n-midst.n)+36<Math.hypot(x,n-clamp(n,-170,-25)),cx=over?midst.x:0,cn=over?midst.n:clamp(n,-170,-25),d=Math.max(.01,Math.hypot(x-cx,n-cn))
   return [(cx-x)/d,(cn-n)/d]
}
export {airy,offing,steady}
