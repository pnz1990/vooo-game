import {V,clamp,damp,mix,smooth,wrap} from '../../src/math'
import {sample} from '../../berry/stage/course'
import {bearing,buds,crawl,den,depth,fernEye,foot,hollow,ledge,ledgeOf,ledges,lenses,level,limbOf,limbs,pods,roofed,shore,slide,spot,strip,stump,sx,sn,within,type Lens} from '../stage/hollows'
import {vestibule} from '../stage/isles'
import type {Place} from './places'
import type {Aim,Orders,Run} from './run'
import type {Mark} from './trail'

// What happens in the Root Hollows: light that is sent from dewdrop to
// dewdrop, a glow-worm that follows ripe fruit, a root to surf on, and the
// great flower that wakes when both of its buds are open.

// ------------------------------------------------------------------ dew
export const swing=.52
const yawOf=(v:V)=>Math.atan2(v.x,v.z),pitchOf=(v:V)=>Math.atan2(v.y,Math.hypot(v.x,v.z)),d0=new V()
export class Glass{
   aim=0
   was=0
   age=9
   // How much light it holds.
   glow=0
   yaw:number
   pitch:number
   length:number
   readonly to=new V()
   constructor(readonly o:Lens){
      d0.subVectors(o.aims[0].to,o.at)
      this.yaw=yawOf(d0);this.pitch=pitchOf(d0);this.length=d0.length();this.to.copy(o.aims[0].to)
   }
   get target(){return this.age>=swing?this.o.aims[this.aim].id:''}
   knock(){
      if(this.age<swing)return false
      this.was=this.aim;this.aim=(this.aim+1)%this.o.aims.length;this.age=0
      return true
   }
   step(dt:number,lit:boolean){
      const {at,aims}=this.o
      this.age+=dt
      this.glow=damp(this.glow,lit?1:0,lit?9:5,dt)
      const f=smooth(0,1,this.age/swing),a=d0.subVectors(aims[this.was].to,at),y0=yawOf(a),p0=pitchOf(a),l0=a.length(),b=d0.subVectors(aims[this.aim].to,at)
      this.yaw=y0+wrap(yawOf(b)-y0)*f;this.pitch=mix(p0,pitchOf(b),f);this.length=mix(l0,b.length(),f)
      const c=Math.cos(this.pitch)*this.length
      this.to.set(at.x+Math.sin(this.yaw)*c,at.y+Math.sin(this.pitch)*this.length,at.z+Math.cos(this.yaw)*c)
   }
}

// ----------------------------------------------------------------- worm
export const segments=8,gap=.64,girth=.62,tall=1
const berth=5.4
export class Worm{
   // How far along its road the head is. The tail is five metres behind.
   s=berth
   v=0
   awake=false
   // Fruit that hangs ready, and fruit that it has had.
   ripe=0
   fed=0
   gulp=9
   // Seconds since it opened its eyes.
   risen=0
   // The middle of its back over every segment, head first.
   readonly joints=Array.from({length:segments},()=>new V())
   seat=0
   carrying=0
   private was=-1
   private left=9
   constructor(readonly r:Run){this.arch()}
   arch(){
      const t=this.r.t,swimming=smooth(0,1,(this.s-shore)/1.5)*smooth(0,1,(foot-this.s)/1.5)
      for(let i=0;i<segments;i++){
         const q=Math.max(.1,this.s-i*gap),p=crawl.at(q,.1*Math.sin(q*1.7)*Number(this.v!==0||this.fed>0),this.joints[i]),stretch=this.awake?.07*Math.sin(q*3.1):0
         p.y+=tall+stretch*Math.min(1,Math.abs(this.v))+.05*swimming*Math.sin(t*1.7-i*.7)+(this.awake?0:.03*Math.sin(t*1.1))-(i===segments-1?.22:0)
      }
   }
   // Height of its back at a point, and which joint is nearest.
   back(x:number,n:number,limit=Infinity){
      let best=girth,y=-Infinity
      for(let i=0;i<segments-1;i++){
         const a=this.joints[i],b=this.joints[i+1],dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz
         const f=l>1e-6?clamp(((x-a.x)*dx+(-n-a.z)*dz)/l):0,d=Math.hypot(x-a.x-dx*f,-n-a.z-dz*f)
         // The nearest joint alone decides, or a climbing worm would be a
         // flight of steps.
         if(d<best){best=d;y=mix(a.y,b.y,f);this.seat=i+f}
      }
      y-=.5*(1-Math.sqrt(1-(best/(girth*1.25))**2))
      return y<=limit?y:-Infinity
   }
   distance(p:V){let best=99;for(const j of this.joints)best=Math.min(best,j.distanceTo(p));return best}
   get aboard(){
      const h=this.r.hero
      return h.grounded&&Math.abs(this.back(h.p.x,-h.p.z,h.p.y+.3)-h.p.y)<.2
   }
   step(dt:number,done:boolean){
      const {r}=this,h=r.hero,on=!r.trail.busy&&this.aboard,L=crawl.length
      this.gulp+=dt
      if(this.awake)this.risen+=dt
      this.carrying=on?this.carrying+dt:0
      this.left=on||h.grounded&&this.distance(h.p)<7.8?0:this.left+dt
      let goal=this.s
      if(done)goal=L
      else if(this.awake&&this.risen>1&&this.gulp>.85){
         const next=this.ripe?pods[this.ripe-1].s:berth,landed=this.s>foot-4
         // It leaves the shore with a passenger and never without. Whoever
         // climbs about on the stump counts as one.
         if(next<=shore+.2||on||landed&&this.left===0)goal=next
         // Alone for a while, it swims back to fetch him.
         else if(this.left>1.4||h.grounded&&this.s>shore&&this.s<foot-4&&depth(h.p.x,-h.p.z)<-.6&&this.distance(h.p)>3.4&&!roost(h.p))goal=pods[0].s
      }
      const way=goal-this.s,fast=done?4:way<0?4.2:this.s>foot-.5?1.9:2.35
      this.v=damp(this.v,clamp(way*2.6,-fast,fast),3.4,dt)
      if(Math.abs(way)<.012&&Math.abs(this.v)<.05)this.v=0
      const ds=clamp(this.v*dt,-1,1),seat=this.back(h.p.x,-h.p.z,h.p.y+.3)>-1?this.seat:0,q=this.s-seat*gap
      crawl.near(h.p.x,-h.p.z,at0)
      // It arches its back a little, so nobody slides off while he sits still.
      const side=on?this.offset(h.p,seat)*Math.exp(-dt*.7):0
      this.s=clamp(this.s+ds,0,L);this.arch()
      if(on){
         // Along with the segment underfoot, and round every bend with it.
         const a=this.along(seat,p0),turn=wrap(this.heading(q+ds)-this.heading(q))
         a.x+=side*Math.cos(this.heading(q+ds));a.z-=side*Math.sin(this.heading(q+ds))
         r.floor.move(h.p,a.x-h.p.x,a.z-h.p.z)
         const y=this.back(h.p.x,-h.p.z,h.p.y+.5);if(y>-1)h.p.y=y
         h.yaw+=turn
      }
      // Dinner.
      if(this.fed<this.ripe&&this.s>pods[this.fed].s-.12){
         this.fed++;this.gulp=0
         r.cue('boing',this.joints[0],[60,62,64,67,69,72,76][this.fed-1])
         if(this.fed>1&&this.fed<pods.length)r.trail.once('pod'+(this.fed%2),this.fed%2?'It glows! There is more fruit ahead.':'Yum! Shoot the next one.',2.6)
      }
      const splash=Math.floor(this.s/2.2)
      if(splash!==this.was&&Math.abs(this.v)>.6&&this.s>shore&&this.s<foot)r.cue('swim',this.joints[2])
      this.was=splash
   }
   // The point over a seat, and how far to the right of it he stands.
   private along(seat:number,out:V){
      const i=Math.min(segments-2,Math.floor(seat))
      return out.lerpVectors(this.joints[i],this.joints[i+1],seat-i)
   }
   private heading(q:number){const a=crawl.at(q-.25,0,p1),x=a.x,z=a.z,b=crawl.at(q+.25,0,p1);return Math.atan2(b.x-x,b.z-z)}
   private offset(p:V,seat:number){
      const a=this.along(seat,p0),w=this.heading(this.s-seat*gap)
      return (p.x-a.x)*Math.cos(w)-(p.z-a.z)*Math.sin(w)
   }
   // Nobody walks through it.
   shove(){
      const {r}=this,h=r.hero
      if(this.carrying>0||this.aboard)return
      let near=9,at=this.joints[0]
      for(const j of this.joints){const d=Math.hypot(h.p.x-j.x,h.p.z-j.z);if(d<near&&h.p.y<j.y-.34&&h.p.y>j.y-tall-1.2){near=d;at=j}}
      const room=girth+.2
      if(near>=room)return
      const k=(room-near)/Math.max(.05,near)
      r.floor.move(h.p,(h.p.x-at.x)*k,(h.p.z-at.z)*k)
   }
}
const p0=new V(),p1=new V(),at0=sample()
// On the stump, or in the hide-out behind the fall.
const roost=(p:V)=>Math.hypot(p.x-sx,p.z+sn)<4.4||Math.abs(p.y-den.y)<1&&p.distanceTo(spot(den.deg,den.r,den.y))<den.w+.4

// ---------------------------------------------------------------- slide
export interface Surf{s:number;v:number;x:number;vx:number;hop:number;vy:number;age:number;hops:number;yaw:number;lean:number;fly?:{way:V;vy:number;age:number}}
const near0=sample()

// ---------------------------------------------------------------- scenes
export interface Key{t:number;eye:V;look:V;fov:number;cut?:boolean}
export interface Scene{id:string;age:number;span:number;keys:Key[];glide:boolean}
const key=(t:number,eye:V,look:V,fov:number,cut=false):Key=>({t,eye,look,fov,cut})
const heart=new V(0,29.4,0)
export const scenes:Record<string,Omit<Scene,'age'>>={
   // Seen once, on the way in: down over the edge, to where it sleeps.
   sawHollows:{id:'sawHollows',span:6.6,glide:true,keys:[key(0,spot(14,17.6,39.7),new V(-2,33,-1),58),key(1.9,spot(-4,13.6,36.6),new V(-1.4,30.6,0),56),key(3.5,spot(-13,9.6,30.9),heart,50),key(4.7,spot(-17,8.7,30.3),heart,47),key(6.6,spot(10,17,39.4),new V(0,32,-2),56)]},
   // The light finds the fern, and it unrolls all the way across.
   fern:{id:'fern',span:4.6,glide:true,keys:[key(0,spot(99,13.4,38.4),fernEye,50),key(1.3,spot(103,12.2,38.6),limbOf.get('fern')!.road.at(2.4),50),key(3.4,spot(113,9.4,38.9),limbOf.get('fern')!.road.at(8.6),54),key(4.6,spot(113,9.4,38.9),limbOf.get('fern')!.road.at(9),54)]},
   bloom:{id:'bloom',span:8.4,glide:false,keys:[key(0,spot(-12,10,29.5),new V(0,28.9,0),45,true),key(3.4,spot(-4,8.6,30.3),new V(0,29.1,0),50),key(3.41,spot(-6,11.4,31.2),new V(0,30.6,0),58,true),key(8.4,spot(15,14.6,38.9),new V(-1.2,31,.6),66)]}
}
export function pose(o:Scene,eye:V,look:V){
   let i=0
   while(i<o.keys.length-2&&o.keys[i+1].t<=o.age)i++
   const a=o.keys[i],b=o.keys[i+1],k=clamp((o.age-a.t)/(b.t-a.t)),hold=b.cut?0:1
   // One long move, without a stop at every key.
   const pre=o.keys[i-1]&&!a.cut?o.keys[i-1]:a,post=o.keys[i+2]&&!o.keys[i+2].cut?o.keys[i+2]:b,f=i===0||a.cut?k*k*(2-k):i===o.keys.length-2?k+k*k-k*k*k:k
   const weave=(p:V,q:V,r:V,s:V,out:V)=>out.set(...(['x','y','z'] as const).map(c=>.5*(2*q[c]+(r[c]-p[c])*f+(2*p[c]-5*q[c]+4*r[c]-s[c])*f*f+(3*q[c]-p[c]-3*r[c]+s[c])*f*f*f)) as [number,number,number])
   if(!hold){eye.copy(a.eye);look.copy(a.look);return a.fov}
   weave(pre.eye,a.eye,b.eye,post.eye,eye);weave(pre.look,a.look,b.look,post.look,look)
   return mix(a.fov,b.fov,smooth(0,1,k))
}

// Up through the chord of the Blossom Waltz while the light rolls out.
const rising=[67,71,74,79,83,86,91]
export class Depths{
   readonly glass:[Glass,Glass]=[new Glass(lenses[0]),new Glass(lenses[1])]
   readonly worm:Worm
   // 0 rolled up, 1 all the way across.
   fern=0
   private grace=0
   // How warm the first bud has become, and what else the light has touched.
   charge=0
   caps=0
   surf?:Surf
   private off=-9
   scene?:Scene
   private pending=''
   private wait=0
   // 0 asleep, 1 awake. The whole hall follows it.
   wake=0
   // Buds and flower, from shut to open.
   readonly open={sealLight:0,sealGlow:0,bloom:0}
   private struck=false
   private rung=-1
   private shed:{at:V;rest:number;from:number}[]
   private dropped=-9
   constructor(readonly r:Run){
      this.shed=r.book.items.filter(o=>/^cap(\d|Heart)$/.test(o.id)).map((o,i)=>({at:o.at,rest:ledgeOf.get('far')!.y+.46,from:2.9+.25*i}))
      this.worm=new Worm(r)
      this.restore()
   }
   // Everything as the deeds of the save left it.
   restore(){
      if(this.has('sealGlow'))this.finish()
      this.fern=Number(this.has('sealLight'))
      for(const id of ['sealLight','sealGlow','bloom'] as const)this.open[id]=Number(this.has(id))
      this.wake=Number(this.has('bloom'))
      this.due()
      this.spill()
   }
   // Whoever left while the flower was about to wake has not missed it.
   private due(){if(this.has('sealLight')&&this.has('sealGlow')&&!this.has('bloom')){this.pending='bloom';this.wait=2.4}}
   private has(id:string){return this.r.journal.flags.has(id)}
   // Out of the caps, down on the ledge, and one little bounce.
   private spill(){
      const t=this.has('caps')?this.r.t-this.dropped:-1
      for(const [i,o] of this.shed.entries()){
         const q=t-i*.12,fall=Math.sqrt(2*o.from/17),b=q-fall
         o.at.y=t<0?-99:o.rest+(q<0?o.from:b<0?o.from-8.5*q*q:Math.max(0,2.9*b-8.5*b*b))
      }
   }
   private finish(){const w=this.worm;w.awake=true;w.risen=9;w.ripe=w.fed=pods.length;w.s=crawl.length;w.arch()}
   // Down here at all?
   get here(){const {x,y,z}=this.r.hero.p;return this.r.limit>1&&y<43&&hollow(x,-z,y)}
   get bridge(){return this.fern>.975}
   reset(){this.surf=undefined;this.scene=undefined;this.worm.v=0;this.due()}
   play(id:keyof typeof scenes){
      const h=this.r.hero
      this.scene={...scenes[id],age:0};h.guard=false;this.rung=-1
      this.r.near=undefined
   }
   skip(){
      const s=this.scene
      if(!s||s.age<.5)return
      s.age=Math.max(s.age,s.span-(s.glide?.9:.02))
   }
   // ------------------------------------------------------------- targets
   marks(list:Mark[]){
      const w=this.worm,h=this.r.hero.p
      if(this.r.limit<2||h.y>45)return
      for(const g of this.glass)if(g.age>=swing&&!(this.has('sealLight')))list.push({id:g.o.id,at:g.o.at,glass:g,far:g===this.glass[0]&&this.where()==='far'?28:undefined})
      if(w.ripe<pods.length&&w.ripe<=w.fed&&!this.has('sealGlow'))list.push({id:'pod'+w.ripe,at:pods[w.ripe].at,pod:w.ripe})
   }
   turn(g:Glass){
      if(!g.knock())return
      const r=this.r
      r.cue('bubbleOn',g.o.at,[67,71,74][g.aim])
      if(g!==this.glass[0]||this.has('sealLight'))return
      // The first time one watches it unroll.
      if(g.aim===1){if(this.has('sawFern')||this.where()!=='dew')r.trail.guide=limbOf.get('fern')!.road.at(5);else{this.pending='fern';this.wait=swing*.7}}
      else if(this.where()==='dew'){if(g.aim)r.trail.once('dewAcross','Now it lights the other dewdrop! But first we have to get over there.',4.4);else r.trail.once('dewRoot','Nothing but an old root there. Knock again!',3)}
   }
   // Where the next knock would send the light of this drop, for as long as
   // that is of any interest to him.
   next(g:Glass){
      const first=g===this.glass[0],p=this.r.hero.p
      if(this.has('sealLight')||g.age<swing||!first&&g.glow<.8)return
      if(this.r.trail.aim?.id!==g.o.id&&g.o.at.distanceTo(p)>(first?7.5:9)&&!(first&&this.where()==='far'&&g.target!=='lens2'))return
      return g.o.aims[(g.aim+1)%g.o.aims.length].to
   }
   ripen(i:number){
      const w=this.worm,r=this.r
      if(i!==w.ripe)return
      w.ripe++
      r.cue('pebbleHit',pods[i].at)
      if(!w.awake){w.awake=true;w.risen=0;r.cue('eyeOpen',w.joints[0]);r.speak('Oh, hello! It wants that fruit. Hop on its back!',4.6);r.trail.guide=w.joints[0].clone()}
   }
   seal(id:'sealLight'|'sealGlow'){
      const r=this.r
      if(this.has(id))return
      r.trail.unlock({id})
      r.cue('itemGet',buds[id])
      const both=this.has('sealLight')&&this.has('sealGlow')
      if(both){this.pending='bloom';this.wait=1.7;r.speak('Both buds are open. Look, the great flower!',3.4)}
      else r.speak(id==='sealLight'?'One bud is open! The other wants a glow. Down the old root, to the water!':'One bud is open! The other drinks light. Look for dew, up in the east.',5.4)
   }
   // --------------------------------------------------------------- hands
   prompt(o:Place){
      if(o.kind==='lens'&&!this.has('sealLight'))return 'Turn the dewdrop'
      return ''
   }
   interact(o:Place){if(o.kind==='lens')this.turn(this.glass[o.id==='lens1'?0:1])}
   // --------------------------------------------------------------- water
   wet(p:V){return this.r.limit>1&&p.y<level-.34&&p.y>level-4&&depth(p.x,-p.z)>.1&&hollow(p.x,-p.z,p.y)}
   // --------------------------------------------------------------- slide
   private mount(){
      const h=this.r.hero
      if(this.surf||this.r.t-this.off<.7||h.p.y<29||h.p.y>36)return
      const q=slide.near(h.p.x,-h.p.z,near0)
      if(q.distance>.96||q.station<1.75||q.station>slide.length-1.6||h.p.y>q.y+.46||h.p.y<q.y-.34||h.v.y>.6)return
      this.surf={s:q.station,v:Math.max(4.4,h.pace),x:clamp(q.offset,-.7,.7),vx:0,hop:Math.max(0,h.p.y-q.y-.1),vy:0,age:0,hops:0,yaw:h.yaw,lean:0}
      h.guard=false
      this.r.cue('grind',h.p)
      this.r.trail.once('surf','Wheee! Lean, and hop for the gems!',3)
   }
   private glide(dt:number,orders:Orders){
      const r=this.r,h=r.hero,o=this.surf!
      o.age+=dt
      h.last.copy(h.p)
      if(o.fly){
         const f=o.fly;f.age+=dt;f.vy-=19*dt
         r.floor.move(h.p,f.way.x*dt,f.way.z*dt);h.p.y+=f.vy*dt
         const y=r.floor.land(h.p.x,h.p.z,h.p.y+.4)
         if(h.p.y<=y||f.age>3){
            h.p.y=Math.max(y,h.p.y);h.v.copy(f.way).multiplyScalar(.5).setY(0);h.grounded=true;h.hops=0;h.touchdown=0;h.shock=.8;h.pace=4
            this.surf=undefined;this.off=r.t
            r.cue('land',h.p);r.cue('stomp',h.p)
            return
         }
      }else{
         const L=slide.length,a=slide.at(o.s-.3,0,p0),y0=a.y,ax=a.x,az=a.z,b=slide.at(o.s+.3,0,p1),slope=(y0-b.y)/.6
         const wx=b.x-ax,wz=b.z-az,l=Math.hypot(wx,wz)||1,yaw=Math.atan2(wx,wz),bend=wrap(yaw-o.yaw)/dt
         o.v=damp(o.v,clamp(5.4+slope*21,5,10.6),1.5,dt)
         const lean=clamp((-orders.east*wz-orders.north*wx)/l,-1,1)
         // The bend throws him outwards, up the side of the groove.
         o.vx+=(lean*13+clamp(bend*o.v*.32,-5,5)-o.x*15-o.vx*4.2)*dt
         o.x=clamp(o.x+o.vx*dt,-.8,.8)
         o.lean=damp(o.lean,clamp(lean*.5+bend*.16,-.8,.8),8,dt)
         if(orders.jump&&o.hop<.02){o.vy=6.1;o.hops++;r.cue('jump',h.p)}
         orders.jump=false
         if(o.vy||o.hop>0){o.vy-=17*dt;o.hop+=o.vy*dt;if(o.hop<=0){o.hop=o.vy=0;r.cue('grind',h.p)}}
         o.s+=o.v*dt
         o.yaw=yaw
         slide.at(Math.min(L,o.s),o.x,h.p);h.p.y+=.13+.36*o.x*o.x+o.hop
         h.yaw+=wrap(yaw+lean*-.25-h.yaw)*(1-Math.exp(-dt*12))
         if(o.s>=L){
            // Off the end of the old root, like a ski jump.
            o.fly={way:new V(wx/l*o.v*.92,0,wz/l*o.v*.92),vy:4.4,age:0}
            r.cue('zoomGo',h.p);r.cue('jump',h.p)
         }
      }
      h.v.subVectors(h.p,h.last).multiplyScalar(1/dt)
      h.grounded=false;h.immune=Math.max(h.immune,.2);h.air+=dt;h.liftAge+=dt;h.stride=0;h.pace*=.92
   }
   // One tick of everything. True if it has moved Vooo itself.
   step(dt:number,orders:Orders){
      const r=this.r,h=r.hero
      if(r.limit<2)return false
      if(this.scene){
         const s=this.scene
         if(orders.jump||orders.interact||orders.shoot)this.skip()
         orders.east=orders.north=0;orders.dash=orders.jump=orders.hold=orders.guard=orders.interact=orders.shoot=false;orders.bonk=false
         s.age+=dt
         if(s.id==='bloom')this.unfold(s.age)
         if(s.age>=s.span)this.close(s)
      }else if(this.pending&&(this.wait-=dt)<=0&&!r.spill&&!r.down){const id=this.pending;this.pending='';this.play(id)}
      const down=h.p.y<44&&h.p.z<36&&Math.hypot(h.p.x,h.p.z)<42
      if(!down)return false
      // Light goes from the well to the first drop and on from there.
      const [g1,g2]=this.glass
      g1.step(dt,true)
      const second=g1.target==='lens2'
      g2.step(dt,second)
      const lit=g1.target==='fern'||this.has('sealLight')
      const on=!!h.grounded&&strip(limbOf.get('fern')!,h.p.x,-h.p.z)>h.p.y-.3
      this.grace=lit?7:Math.max(on?1:0,this.grace-dt)
      const was=this.fern
      this.fern=clamp(this.fern+(this.grace>0?dt/(this.scene?.id==='fern'?2.3:1.25):-dt/2.8))
      if(!was&&this.fern)r.cue('briar',limbOf.get('fern')!.road.at(1))
      if(lit&&this.bridge&&was<=.975){r.cue('land',limbOf.get('fern')!.road.at(11));r.trail.once('fern','The fern drinks the light and unrolls. There is our bridge!',3.8)}
      if(this.where()==='far'&&h.grounded&&!this.has('sealLight')&&r.sayFor<.3){
         if(second&&g2.glow>.8){if(g2.target!=='sealLight')r.trail.once('dewFull','It is full of light! Knock on it until it shines on the bud.',4.6)}
         else if(!second&&g2.o.at.distanceTo(h.p)<7.5&&!r.trail.seen.has('dewDark')){r.trail.once('dewDark','This one is dark. The light has to follow us: shoot the first dewdrop, back there!',5.4);r.trail.guide=g1.o.at.clone()}
      }
      this.caps=damp(this.caps,g2.glow>.8&&g2.target==='caps'?1:0,2.4,dt)
      if(this.caps>.7&&!this.has('caps')){this.r.journal.flags.add('caps');this.r.dirty=true;this.dropped=r.t;r.cue('bubblePop',lenses[1].aims[0].to);r.trail.once('caps','Oh! They only open for light. Shy things.',3.4)}
      this.spill()
      this.charge=g2.glow>.8&&g2.target==='sealLight'?Math.min(1,this.charge+dt/1.1):Math.max(0,this.charge-dt)
      if(this.charge>=1)this.seal('sealLight')
      const w=this.worm
      w.step(dt,this.has('sealGlow'))
      if(w.fed>=pods.length&&w.gulp>.9)this.seal('sealGlow')
      for(const id of ['sealLight','sealGlow'] as const)this.open[id]=damp(this.open[id],this.has(id)?1:id==='sealLight'?.22*this.charge:0,this.has(id)?2.1:5,dt)
      if(this.has('bloom')&&!this.scene){this.wake=this.open.bloom=1}
      // A shield turns a drop just as well as a pebble does.
      if(!h.striking)this.struck=false
      else if(!this.struck)for(const g of this.glass){
         const x=g.o.at.x-h.p.x,z=g.o.at.z-h.p.z,d=Math.hypot(x,z)
         if(d<1.75&&Math.abs(h.p.y+1-g.o.at.y)<1.7&&x*Math.sin(h.yaw)+z*Math.cos(h.yaw)>.3*d&&!this.has('sealLight')){this.struck=true;r.cue('block',g.o.at);this.turn(g)}
      }
      if(!this.has('sawHollows')&&!this.scene&&h.grounded&&-h.p.z>vestibule.to+.2&&Math.abs(h.p.y-37.12)<.4){
         r.journal.flags.add('sawHollows');r.dirty=true
         this.play('sawHollows')
         r.speak('The Root Hollows! And there it sleeps, at the foot of the tree.',5.6)
      }
      if(!this.scene)this.mount()
      if(this.surf){this.glide(dt,orders);return true}
      return false
   }
   // After Vooo has moved.
   after(){if(!this.surf&&!this.r.trail.busy&&this.r.limit>1)this.worm.shove()}
   private unfold(age:number){
      this.open.bloom=smooth(.9,3.5,age)
      // The first light stays with the flower. Then it rolls out over the hall.
      this.wake=.23*smooth(1,3.3,age)+.77*smooth(3.4,7.6,age)
      if(!this.has('bloom')&&age>.9){this.r.trail.unlock({id:'bloom'});this.r.cue('bossWake',heart)}
      const note=Math.floor((age-3.45)/.31)
      if(note>this.rung&&note<rising.length){this.rung=note;this.r.cue('silverNote',spot(-20+note*74,4.9+.25*note,29.4+1.75*note),rising[note])}
   }
   private close(s:Scene){
      const r=this.r
      this.scene=undefined
      if(s.id==='fern'){r.journal.flags.add('sawFern');r.dirty=true}
      if(s.id==='bloom'){
         if(!this.has('bloom'))r.trail.unlock({id:'bloom'})
         this.wake=this.open.bloom=1
         r.speak('It is awake! The lantern in front of it will burn now.',5)
         r.trail.guide=r.book.get('light2').at
      }
   }
   // -------------------------------------------------------------- where to
   where(){
      const {x,y,z}=this.r.hero.p,n=-z
      if(this.surf)return 'slide'
      if(this.worm.aboard)return 'worm'
      for(const o of ledges)if(Math.abs(y-o.y)<1.6&&within(o,x,n)>-.6)return o.id
      for(const o of limbs)if(Math.abs(strip(o,x,n)-y)<1.2)return o.id
      if(y>35)return 'shelves'
      if(Math.hypot(x-sx,n-sn)<stump.w+.4&&y>32)return 'stump'
      const d=bearing(x,n)
      return d>284||d<8?'beach':'floor'
   }
   objective():Aim{
      const {r,worm:w,glass:[g1,g2]}=this,p=r.hero.p,at=this.where(),place=(id:string,hint:string)=>({at:r.book.get(id).at,hint})
      const road=(id:string,hint:string,back=false)=>{const c=limbOf.get(id)!.road,s=c.near(p.x,-p.z).station;return {at:c.at(clamp(s+(back?-4:4),0,c.length)),hint}}
      if(this.has('bloom')){
         if(at==='stump')return place('spiral','Ride the petals round the hall')
         if(at==='far')return {at:slide.at(3),hint:'Down the old root'}
         return place('light2','Light the lantern by the flower')
      }
      const light=this.has('sealLight'),glow=this.has('sealGlow')
      const high=['spoke1','shelves','spoke2','dew','fern','far'].includes(at)
      if(!light&&(glow||high||at==='balcony')){
         if(at==='balcony'||at==='ramp')return road('spoke1','Over the roots, to the dewdrop')
         if(at==='spoke1')return road('spoke1','Over the roots, to the dewdrop')
         if(at==='shelves')return {at:limbOf.get('spoke2')!.road.at(1),hint:'Hop along the fungus shelves'}
         if(at==='spoke2')return road('spoke2','To the dewdrop')
         if(at==='far'||at==='fern'){
            if(at==='fern')return road('fern','Across the fern')
            if(g1.target!=='lens2')return {at:g1.o.at,hint:'Send the light over here: shoot the first dewdrop'}
            return g2.target==='sealLight'?{at:buds.sealLight,hint:'Light for the bud'}:{at:g2.o.at,hint:'Turn this dewdrop to the bud'}
         }
         if(at==='dew')return g1.target==='fern'&&this.bridge?road('fern','Across the fern, quick!'):{at:g1.o.at,hint:'Turn the dewdrop until the light finds the fern'}
         return place('spore','Bounce up to the dewdrop')
      }
      if(glow)return place('light2','To the great flower')
      if(high){return at==='far'?{at:slide.at(3),hint:'Surf down the old root'}:road(at==='dew'?'fern':at==='shelves'?'spoke2':at,'Surf down the old root')}
      if(at==='balcony')return road('ramp','Down to the water')
      if(at==='ramp')return road('ramp','Down to the water')
      if(w.ripe<=w.fed&&w.ripe<pods.length)return {at:pods[w.ripe].at,hint:w.awake?'Shoot the next fruit':'Shoot the glowing fruit'}
      return {at:w.joints[2],hint:at==='worm'?'Hold on!':'Hop on the glow-worm’s back'}
   }
   // For the page and the music: is Vooo under the roof?
   get under(){const {x,y,z}=this.r.hero.p;return roofed(x,-z,y)}
}
export {ledge,ledgeOf}
