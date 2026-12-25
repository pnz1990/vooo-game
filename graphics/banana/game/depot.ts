import {V,TAU,clamp,damp,mix,smooth,wrap} from '../../src/math'
import {key,type Key,type Scene} from '../../src/camera/scenes'
import type {Cut} from '../../src/gameplay/blade'
import {at,indoors} from '../stage/plan'
import {gate,leaves} from '../stage/gate'
import {depot,gates,inDepot,inner,loge,onFloor,outer,place,vents,west} from '../stage/depot'
import {Banno,centre,deck,deckWide} from './banno'
import type {Mover,Turntable} from './floor'
import type {Place} from './places'
import type {Aim,Run} from './run'
import type {Trail} from './trail'

// The sixth section: the Shipping Hall. The gate swings open once the whistle
// has blown, and in the middle of a round hall stands the one machine that
// never heard it. Afterwards there is still something to be delivered.
const ground=depot.y,mid=at(depot.x,depot.n,ground)
const round=(g:number,r:number,y:number)=>{const o=place(g,r);return at(o.x,o.n,y)}
const up=(y:number)=>mid.clone().setY(y)
const flat=(a:V,b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z)
export const scenes:Record<string,Omit<Scene,'age'>>={
   // The biggest doors of the factory, and what is behind them.
   gate:{id:'gate',span:8.4,glide:true,cut:true,keys:[key(0,at(99.4,6.6,14.6),at(113,gate.n,15.8),52,true),key(3.3,at(102.6,5.2,14.3),at(113,gate.n,15.9),50),key(3.31,at(115.4,gate.n+.4,14.1),at(depot.x,depot.n,17.4),58,true),key(8.4,at(119.4,gate.n+.1,15.2),at(depot.x,depot.n,18.6),62)]},
   // One sees how big it is, then how big he is, and then his face.
   arrive:{id:'arrive',span:11,glide:false,keys:[key(0,round(west+.72,17.6,ground+13.2),up(ground+7.5),64,true),key(3.6,round(west+.18,18.2,ground+9.6),up(ground+4.4),60),
      key(3.61,round(west+.62,9.6,ground+1.0),up(ground+2.6),54,true),key(6.4,round(west+.34,8.6,ground+2.4),up(ground+3.4),50),
      key(6.41,round(west+.12,7.6,ground+1.2),up(ground+3),46,true),key(11,round(west-.05,6.1,ground+1.6),up(ground+3.3),42)]},
   // Down he goes, into all the flour there is.
   flour:{id:'flour',span:6.6,glide:false,keys:[key(0,round(west+.5,13.4,ground+8.8),up(ground+10.4),58,true),key(1.5,round(west+.62,13.2,ground+5.2),up(ground+8),56),key(2.6,round(west+.7,13.4,ground+2.6),up(ground+2.2),54),key(6.6,round(west+.25,10.6,ground+2.4),up(ground+2.1),44)]},
   // The last shift is over.
   finale:{id:'finale',span:19,glide:false,keys:[key(0,round(west+.55,9.4,ground+2.2),up(ground+2.2),50,true),key(4.6,round(west+.95,10.8,ground+3.3),up(ground+2.4),50),
      key(4.61,round(west-.5,17.6,ground+10.2),up(ground+3.6),62,true),key(9.2,round(west+.45,17.4,ground+12),up(ground+4.2),60),
      key(9.21,at(181,37,38),at(depot.x,depot.n,29),52,true),key(13.4,at(203,60,53),at(114,3,34),50),key(19,at(236,92,74),at(92,0,37),46)]}
}
// Round parcels, as tall as Vooo's chin. They fall from the loading hatch under
// the dome, they lie about, and whoever hides behind one is not seen.
export const wide=.86,tall=1.28,above=25
export type State='none'|'mark'|'fall'|'lie'|'slide'|'gone'|'burst'
export interface Box{
   id:number;state:State;p:V;age:number;turn:number;kind:number;vy:number
   // Which door it wants to go through, for the last four.
   order?:number
   disc:Turntable
}
const falls=.62,warns=1.15
export interface Order{id:string;door:number;name:string;text:string}
// Four parcels that should have gone out eighty years ago.
export const orders:Order[]=[
   {id:'toJan',door:0,name:'Jan',text:'For Jan: “Bread, still warm. Good with jam!”'},
   {id:'toTriplets',door:1,name:'the Triplets',text:'For the Triplets: “Three rolls. No fighting!”'},
   {id:'toPitt',door:3,name:'King Pitt',text:'For King Pitt: “One crown of bread, for two heads.”'},
   {id:'toBramble',door:4,name:'Bramble',text:'For Grandmother Bramble: “We are open again.”'}]
export const reel=9.25

export class Depot{
   readonly king:Banno
   readonly boxes:Box[]
   // The big belt in the floor, and his deck when he hangs in the air.
   readonly belt:Turntable
   private readonly deck:Turntable
   private readonly doors:Mover
   private readonly leaf:Mover[]
   // How far the gate is open, how dark it is, and how much air is let out.
   open=0
   dusk=0
   gust=0
   riding=0
   // How far the belt has gone round.
   turned=0
   // Which way out is open: for the last four, and at the end for everybody.
   readonly portals=gates.map(()=>0)
   // Whether a parcel has already had a heart in it, since the last cable.
   gave=false
   readonly drop={p:new V(),alive:false,age:0}
   // When the flour went up, and when a parcel hit the floor somewhere.
   readonly thump={p:new V(),t:-9}
   private left=0
   constructor(readonly r:Run,readonly trail:Trail){
      this.king=new Banno(r,this)
      const disc=(r1:number,thick:number):Turntable=>({x:0,n:0,r0:0,r1,y:0,thick,spin:0,vx:0,vn:0,vy:0,gone:true,thin:true})
      this.boxes=Array.from({length:12},(_,i)=>({id:i,state:'none' as State,p:new V(),age:0,turn:i*1.7,kind:i%4,vy:0,disc:disc(wide-.06,tall)}))
      this.belt={id:'belt',x:depot.x,n:depot.n,r0:inner,r1:outer,y:ground,thick:1,spin:0,firm:true}
      this.deck={...disc(deckWide,.5),x:depot.x,n:depot.n}
      r.floor.rings.push(this.belt,this.deck,...this.boxes.map(b=>b.disc))
      const door=(x0:number,x1:number)=>({look:'none' as const,x0,x1,n0:gate.n-gate.half-.1,n1:gate.n+gate.half+.1,y0:ground,y1:gate.top+.2,vx:0,vn:0,vy:0,gone:false})
      this.doors=door(...leaves)
      // Wide open, each leaf stands in the room like a screen.
      this.leaf=[-1,1].flatMap(s=>{
         const n=gate.n+s*(gate.half-.02),x=(leaves[0]+leaves[1])/2,slab=(a:number,b:number,p:number,q:number,y0:number,y1:number)=>({...door(x+a,x+b),n0:Math.min(n-s*p,n-s*q),n1:Math.max(n-s*p,n-s*q),y0,y1,gone:true})
         // The board, and the half of the bow on it.
         return [slab(.25,gate.half,-.16,.16,ground,gate.top+.2),slab(2.3,gate.half+.1,.16,.92,ground+2.6,ground+4.2)]
      })
      r.floor.movers.push(this.doors,...this.leaf)
      this.settle()
   }
   has(id:string){return this.r.journal.flags.has(id)}
   get live(){return this.r.limit>5}
   // The gate knows the last lantern on this side.
   get unlocked(){return this.live&&this.r.journal.completed>4}
   get mended(){return this.has('mended')}
   get done(){return this.has('home')}
   // From the moment the last cable is cut the doors are opened for good.
   get delivering(){return this.has('container')&&!this.done}
   get inside(){const {p}=this.r.hero;return this.live&&inDepot(p.x,-p.z,p.y)}
   get here(){const {p}=this.r.hero;return this.live&&onFloor(p.x,-p.z)&&p.y>ground-1&&p.y<ground+30}
   get gallery(){const {p}=this.r.hero;return this.here&&p.y>loge.y-.5&&Math.hypot(p.x-depot.x,p.z+depot.n)>loge.r-.6}
   reset(){this.boxes.forEach(b=>{b.state='none'});this.drop.alive=false;this.gave=false;this.riding=0;this.left=0;this.king.reset();this.settle()}
   private settle(){
      this.open=Number(this.unlocked&&this.has('gateOpen'));this.dusk=0;this.gust=Number(this.mended)
      this.portals.fill(this.done?1:0)
      if(this.delivering)this.lay()
      this.sync(0)
   }
   // ---------------------------------------------------------- what he orders
   // By night there has to be something to hide behind.
   night(on:boolean){
      const {r}=this
      if(!on){r.cue('ignite',up(ground+12));return}
      r.cue('fizzle',up(ground+12));r.cue('gate',up(ground+12))
      const lie=this.boxes.filter(b=>b.state==='lie').length
      for(let i=lie;i<6;i++){const g=place(i*TAU/6+.35,i%2?6.4:12.8);this.send(g.x,-g.n,i*.12)}
   }
   // One lands where he is, the others round about.
   rain(k:number){
      const h=this.r.hero,{king}=this
      if(!k){this.send(h.p.x+h.v.x*.35,h.p.z+h.v.z*.35);return}
      for(let i=0;i<9;i++){
         const g=k*2.4+i*.7+this.r.t,q=2.5+(i%3)*.8,x=h.p.x+Math.sin(g)*q,z=h.p.z+Math.cos(g)*q
         if(Math.hypot(x-mid.x,z-mid.z)>16.6||Math.hypot(x-king.p.x,z-king.p.z)<3)continue
         this.send(x,z);return
      }
   }
   private send(x:number,z:number,wait=0){
      const d=Math.hypot(x-mid.x,z-mid.z)||1,k=Math.min(1,16.8/d)
      const b=this.boxes.find(o=>o.state==='none')??this.boxes.filter(o=>o.state==='lie').sort((a,c)=>c.age-a.age)[0]
      if(!b)return
      let ox=mid.x+(x-mid.x)*k,oz=mid.z+(z-mid.z)*k
      // Two of them never want the same spot.
      for(let i=0;i<14;i++){
         const o=this.boxes.find(o=>o!==b&&(o.state==='mark'||o.state==='fall'||o.state==='lie')&&Math.hypot(o.p.x-ox,o.p.z-oz)<wide*2.3)
         if(!o)break
         const g=i*2.4+this.r.t;ox=x+Math.sin(g)*(1.1+.42*i);oz=z+Math.cos(g)*(1.1+.42*i)
         const e=Math.hypot(ox-mid.x,oz-mid.z);if(e>16.8){ox=mid.x+(ox-mid.x)*16.8/e;oz=mid.z+(oz-mid.z)*16.8/e}
      }
      b.state='mark';b.age=-wait;b.order=undefined;b.vy=0;b.kind=(b.kind+1)%4
      b.p.set(ox,ground+above,oz)
      this.r.cue('throw',b.p)
   }
   // He drives through them as if they were not there.
   smash(p:V,r:number){for(const b of this.boxes)if(b.state==='lie'&&flat(b.p,p)<r+wide*.7)this.burst(b)}
   private burst(b:Box){
      const {r}=this,j=r.journal
      b.state='burst';b.age=0;r.cue('crumble',b.p)
      if(this.gave||!this.king.battling||j.hearts>=j.maxHearts)return
      this.gave=true;this.drop.alive=true;this.drop.age=0;this.drop.p.copy(b.p).setY(ground+.7)
   }
   hides(from:V,to:V){
      const dx=to.x-from.x,dz=to.z-from.z,l=dx*dx+dz*dz
      return this.boxes.some(b=>{
         if(b.state!=='lie'||to.y>b.p.y+.5)return false
         const f=((b.p.x-from.x)*dx+(b.p.z-from.z)*dz)/l
         return f>0&&f<1.02&&Math.hypot(from.x+dx*f-b.p.x,from.z+dz*f-b.p.z)<wide*.92
      })
   }
   // The last cable is cut. Up on the gallery somebody has had an idea.
   fall(){
      for(const b of this.boxes)if(b.state!=='none')b.state='gone'
      this.left=0
   }
   // ------------------------------------------------------------- the parcels
   private step_(b:Box,dt:number){
      const {r}=this,h=r.hero
      if(b.state==='none')return
      b.age+=dt
      if(b.state==='mark'){if(b.age>=warns){b.state='fall';b.age=0}}
      else if(b.state==='fall'){
         b.p.y=ground+above*(1-Math.pow(clamp(b.age/falls),1.7))
         if(b.age<falls)return
         b.p.y=ground;b.state='lie';b.age=0
         this.thump.p.copy(b.p);this.thump.t=r.t;r.cue('thud',b.p)
         if(flat(b.p,h.p)<wide+.24&&h.p.y<ground+1.5){
            if(h.guard){r.cue('block',h.p);h.immune=Math.max(h.immune,.3)}else r.hurt(b.p)
            this.burst(b)
         }else if(flat(b.p,this.king.p)<2.2&&!this.king.aloft)this.burst(b)
      }else if(b.state==='slide'){
         // Straight out, and through the door, if there is one.
         const x=b.p.x-mid.x,z=b.p.z-mid.z,d=Math.hypot(x,z),g=Math.atan2(x,-z),s=(b.vy*dt)/d
         b.p.x+=x*s;b.p.z+=z*s;b.turn+=dt*b.vy*.8
         const o=orders[b.order??0],off=wrap(gates[o.door].g-g),fits=Math.abs(off)<.13
         if(b.vy>0&&d<depot.r-1&&fits){const k=g+off*Math.min(1,dt*9);b.p.x=mid.x+Math.sin(k)*(d+b.vy*dt);b.p.z=mid.z-Math.cos(k)*(d+b.vy*dt)}
         if(b.vy>0&&!fits&&d>depot.r-1.1){b.vy=-6;r.cue('pebbleTink',b.p);r.trail.once('wrongDoor','Wrong door! Wait until its picture shines over the right one.',4.4)}
         else if(b.vy<0&&d<=reel){b.state='lie';b.age=0}
         else if(d>depot.r+2.6)this.sent(b,o)
      }else if(b.state==='burst'){if(b.age>1.1)b.state='none'}
      else if(b.state==='gone'){if(b.age>.4)b.state='none'}
      // On the belt it goes round.
      if(b.state==='lie'&&this.belt.spin)this.carry(b.p,dt)
   }
   carry(p:V,dt:number){
      const x=p.x-mid.x,z=p.z-mid.z,d=Math.hypot(x,z)
      if(d<inner||d>outer)return 0
      const a=this.belt.spin*dt,s=Math.sin(a),c=Math.cos(a)
      // Clockwise, seen from above, like the bearings.
      p.x=mid.x+x*c-z*s;p.z=mid.z+x*s+z*c
      return a
   }
   private lay(){
      orders.forEach((o,i)=>{
         const b=this.boxes[i]
         if(this.has(o.id)){b.state='none';return}
         const q=place(i*TAU/4+.5,reel);b.state='lie';b.age=9;b.order=i;b.kind=i;b.p.set(q.x,ground,-q.n)
      })
   }
   // Whether the door it wants is right in front of it now.
   aligned(b:Box){return b.state==='lie'&&b.order!==undefined&&Math.abs(wrap(gates[orders[b.order].door].g-Math.atan2(b.p.x-mid.x,mid.z-b.p.z)))<.12}
   private push(b:Box){
      const {r}=this
      if(b.state!=='lie')return
      b.state='slide';b.age=0;b.vy=9.5;r.cue('swing',b.p);r.cue('thud',b.p)
   }
   private sent(b:Box,o:Order){
      const {r}=this
      b.state='none';r.journal.flags.add(o.id);r.dirty=true;this.left++
      r.cue('itemGet',b.p);r.cue('silverNote',b.p,[62,65,69,74][orders.filter(q=>this.has(q.id)).length-1])
      r.speak(o.text,3.6)
      if(orders.every(q=>this.has(q.id))){r.trail.guide=undefined;this.trail.show(this.film('finale'),()=>this.finish())}
   }
   cuts():Cut[]{
      const {king,r}=this,list:Cut[]=[]
      if(!this.here)return list
      if(king.battling&&king.open)list.push({id:'cable',at:king.plug(),far:king.high?4.4:2.7,tall:3.4,cut:from=>king.cut(from)})
      if(this.delivering)for(const b of this.boxes)if(b.state==='lie'&&b.order!==undefined)list.push({id:orders[b.order].id,at:b.p.clone().setY(b.p.y+.8),far:2.4,tall:2,cut:()=>this.push(b)})
      const j=r.journal
      // Whoever is short of a heart may look inside.
      if(king.battling&&!king.dizzy&&!king.dark&&!this.gave&&j.hearts<j.maxHearts)for(const b of this.boxes)if(b.state==='lie')list.push({id:'box'+b.id,at:b.p.clone().setY(b.p.y+.8),far:2.1,tall:2,cut:()=>this.burst(b)})
      return list
   }
   // ----------------------------------------------------------------- scenes
   film(id:keyof typeof scenes){const o=scenes[id];return {...o,keys:o.keys.map((k:Key)=>({...k,eye:k.eye.clone(),look:k.look.clone()}))}}
   private finish(){
      const {r}=this,j=r.journal
      j.flags.add('home');j.checkpoint='depotLight';j.completed=Math.max(j.completed,6);j.hearts=j.maxHearts
      r.cue('checkpoint',r.hero.p);r.cue('levelComplete',r.hero.p)
      const q=place(west+.2,7.4)
      r.hero.set(at(q.x,q.n,ground),Math.atan2(mid.x-q.x,mid.z+q.n))
      r.chapter=r.sayFor=0;r.checkpointTime=r.t
      r.dirty=r.showEnd=true
   }
   private watch(){
      const {r,king}=this,s=this.trail.scene
      if(!s)return
      const past=(t:number)=>s.age>=t&&this.seen<t
      if(s.id==='gate'){if(past(.5)){r.cue('gate',at(113,gate.n,14));r.cue('grind',at(113,gate.n,14))}if(past(4.2))r.speak('There is somebody in there. And he is working. At THIS hour!',4)}
      else if(s.id==='arrive'){
         if(past(1.2))r.speak('What a hall! And everything in it turns round him.',2.6)
         if(past(3.9)){r.cue('grind',king.p);r.speak('Five cables... Are they holding him, or is he holding them?',3.2)}
         if(past(7)){r.cue('eyeOpen',king.p);r.cue('zoomRev',king.p)}
         king.yaw=mix(Math.PI/2,west,smooth(5.6,7.5,s.age))
      }else if(s.id==='finale'){
         if(past(.4))r.speak('“That was the last order. The shift is over.”',4)
         if(past(4.8)){r.cue('levelComplete',king.p);r.speak('They are all going home. Eighty years late, and with bread under their arms!',5.4)}
         if(past(9.4))r.cue('zoomGo',king.p)
      }
      this.seen=s.age
   }
   private seen=0
   play(id:keyof typeof scenes,then?:()=>void){this.seen=-1;this.trail.show(this.film(id),then);this.r.near=undefined}
   // ------------------------------------------------------------------- hands
   pass(o:Place,distance:number,dy:number){
      const {r}=this
      if(o.id==='light5'&&distance<6&&Math.abs(dy)<2&&this.unlocked&&!this.has('gateOpen')&&!this.trail.busy&&r.t-r.checkpointTime>1.5){
         r.journal.flags.add('gateOpen');r.dirty=true;this.play('gate')
      }
   }
   // The air that is let out of the grates.
   lift(dt:number,steering:boolean){
      const {r}=this,{p,v,grounded}=r.hero
      let on=0
      if(this.here&&this.gust>.3)for(const o of vents){
         const x=o.x-p.x,n=o.n+p.z
         if(p.y>o.top+1||Math.hypot(x,n)>o.r)continue
         on=1
         if(!r.glide.up){if(!grounded)r.trail.once('puff','Such a wind! Hold [jump] in the air, and the parasol will catch it.',4.2);continue}
         v.y=damp(v.y,clamp((o.top-p.y)*1.9,-1.85,10*this.gust),6.5,dt)
         if(!steering){v.x+=x*2.6*dt;v.z-=n*2.6*dt;v.x*=1-.9*dt;v.z*=1-.9*dt}
      }
      this.riding=damp(this.riding,on*Number(r.glide.up),6,dt)
   }
   private sync(dt:number){
      const {king,r}=this,h=r.hero
      this.doors.gone=this.open>.12;for(const l of this.leaf)l.gone=this.open<.97
      // Under his feet, as long as he hangs.
      const d=this.deck,hung=king.aloft||king.phase==='fall',was=d.y
      d.gone=!hung;d.x=king.p.x;d.n=-king.p.z;d.y=king.p.y+deck
      d.vy=dt?(d.y-was)/dt:0
      if(hung&&h.grounded&&Math.abs(h.p.y-was)<.2&&flat(h.p,king.p)<deckWide+.05&&dt){
         h.p.y=d.y
         const x=h.p.x-king.p.x,z=h.p.z-king.p.z,l=Math.hypot(x,z)||1
         // Round him, not through him.
         if(l<1.02){h.p.x+=x/l*Math.min(.05,1.02-l);h.p.z+=z/l*Math.min(.05,1.02-l)}
      }
      for(const b of this.boxes){const o=b.disc;o.gone=b.state!=='lie';o.x=b.p.x;o.n=-b.p.z;o.y=b.p.y+tall;o.spin=0;const e=b.p.x-mid.x,f=b.p.z-mid.z,l=Math.hypot(e,f),s=!o.gone&&l>inner&&l<outer?this.belt.spin:0;o.vx=-f*s;o.vn=-e*s}
   }
   // ---------------------------------------------------------------- one tick
   step(dt:number){
      if(!this.live)return
      const {r,king}=this,battle=king.battling
      this.watch()
      const scene=this.trail.scene?.id
      const ajar=this.has('gateOpen')&&!battle&&(scene!=='gate'||this.trail.scene!.age>.6)
      this.open=clamp(this.open+(ajar?dt/2.9:-dt/1.1))
      this.dusk=damp(this.dusk,Number(king.dark),king.dark?3.4:1.6,dt)
      this.gust=damp(this.gust,Number(king.high||this.mended),1.7,dt)
      const spin=battle&&king.hp===3?.21:this.delivering?.20:0
      this.belt.spin=Math.abs(spin-this.belt.spin)<.002?spin:damp(this.belt.spin,spin,1.4,dt);this.turned+=this.belt.spin*dt
      gates.forEach((_,i)=>{const wants=this.done||scene==='finale'?1:Number(this.boxes.some(b=>b.order!==undefined&&orders[b.order].door===i&&(b.state==='slide'||this.aligned(b))));this.portals[i]=damp(this.portals[i],wants,6,dt)})
      for(const b of this.boxes)this.step_(b,dt)
      const {drop}=this,h=r.hero,j=r.journal
      if(drop.alive){
         drop.age+=dt
         if(drop.age>30)drop.alive=false
         else if(drop.age>.35&&flat(h.p,drop.p)<1.05&&Math.abs(h.p.y-drop.p.y+.6)<1.4){drop.alive=false;j.hearts=Math.min(j.maxHearts,j.hearts+1);r.dirty=true;r.cue('heart',drop.p)}
      }
      this.sync(dt)
   }
   // And after he has moved.
   after(dt:number){
      const {r,king}=this,h=r.hero
      if(!this.live||r.down>0||r.spill)return
      const scene=this.trail.scene?.id
      if(scene){if(scene==='flour')king.step(dt);return}
      const on=this.here&&h.p.y<ground+2&&h.grounded,far=Math.hypot(h.p.x-mid.x,h.p.z-mid.z)
      if(king.phase==='alone'){
         if(!on||far>15.8)return
         if(!this.has('metBanno')){r.journal.flags.add('metBanno');r.dirty=true;king.phase='arrive';king.yaw=Math.PI/2;this.play('arrive');return}
         king.phase='arrive'
      }
      if(king.phase==='arrive'){if(this.has('foughtBanno'))king.begin();else king.talk('before');return}
      if(king.phase==='friend'){
         king.step(dt)
         if(!this.has('memory')){if(on&&far<14)king.talk('after');return}
         if(!this.has('container')){
            king.age+=dt
            if(Math.abs(h.p.y-king.gift.y)>1||flat(h.p,king.gift)>1.25)return
            const j=r.journal
            j.flags.add('container');j.hearts=j.maxHearts;king.picked=r.t
            r.cue('heartContainer',h.p);r.dirty=true;r.trail.guide=undefined
            r.speak(j.maxHearts+' hearts! And four parcels are still on the belt. One blow, and out they go!',5.4)
            this.lay()
         }
         return
      }
      if(king.battling&&this.belt.spin)king.yaw-=this.carry(king.p,dt)
      king.step(dt)
      if(king.phase==='settle'&&king.f>=1&&h.grounded)king.talk('after')
   }
   // The very end of the fight is something to look at.
   crash(){
      const {king,r}=this
      this.play('flour',()=>{
         king.p.copy(centre);king.change('settle',.9)
         const q=place(west+.25,6.6);r.hero.set(at(q.x,q.n,ground),Math.atan2(mid.x-q.x,mid.z+q.n));r.hero.immune=2
      })
   }
   prompt(){return ''}
   // --------------------------------------------------------------- where to
   objective():Aim{
      const {r,king}=this,{p}=r.hero,n=-p.z
      if(p.y<ground-2.5&&indoors(p.x,n,p.y)&&!inDepot(p.x,n,p.y))return r.trail.deep.objective()
      if(!this.has('gateOpen')||!inDepot(p.x,n,p.y)&&p.x<113)return {at:at(gate.n>0?115:115,gate.n,ground+1),hint:this.done?'Explore the Banana Factory':this.mended?'Back to the Shipping Hall':'Through the big gate'}
      if(king.phase==='alone')return {at:mid.clone().setY(ground+2.4),hint:'Who is still working there?'}
      if(!this.mended)return king.hint()
      if(!this.has('memory'))return {at:king.p.clone().setY(king.p.y+2),hint:'Talk to Bannamageddon'}
      if(!this.has('container'))return {at:king.gift,hint:'Pick up the Heart Container'}
      if(!this.done){
         const list=this.boxes.filter(b=>b.order!==undefined&&b.state==='lie').sort((a,b)=>Number(this.aligned(b))-Number(this.aligned(a))||flat(a.p,p)-flat(b.p,p)),b=list[0]
         return b?{at:b.p.clone().setY(b.p.y+1.4),hint:'Knock the parcels through their doors…'}:{at:mid,hint:'Knock the parcels through their doors…'}
      }
      return {at:mid,hint:'Explore the Banana Factory'}
   }
}
