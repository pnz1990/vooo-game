import {V,clamp,damp,smooth,wrap} from '../../src/math'
import type {Foe} from './foes'
import type {Hopper} from './places'
import type {Orders,Run} from './run'

export type Temper='doze'|'spot'|'charge'|'skid'|'dizzy'|'flipped'|'rest'|'back'|'tumble'|'bask'
// How wide it is, how high its back, and where its horn ends.
export const girth=.62,back=.8,horn=1.02,windup=.78,pace=8.6,helpless=4.4
const ahead=new V()

// Rhinoceros Beetle. It cannot stand anybody in its hall, puts its head down
// and runs. Pebbles and boots glance off it. It always runs straight, so
// whatever stands behind Vooo gets the horn instead: amber, for one. After a
// miss it backs away to where it came from, for it needs a run-up. All it
// ever wanted was a place in the sun, and once it has let some in it lies
// down there. The shield gets under it and turns it over, and then its belly
// is a drum.
export class Beetle implements Foe{
   readonly p:V
   readonly heart=.5
   readonly lift=0
   peace=false
   yaw:number
   hit=-1
   mood:Temper='doze'
   clock=0
   phase:number
   // 0 on its feet, 1 on its back.
   over=0
   // Legs per second, how deep its belly gives, and a shake of the head.
   run=0
   give=0
   stars=0
   private way=new V()
   private slide=new V()
   private fallen=0
   constructor(readonly def:Hopper,index:number){
      this.p=def.at.clone()
      this.phase=index*2.7
      this.yaw=this.home
   }
   private get home(){return this.def.turn??0}
   private get sunny(){return !!this.def.breaks&&!!this.def.sun}
   get away(){return this.mood==='tumble'}
   get hard(){return this.mood!=='flipped'}
   calm(){
      this.p.copy(this.peace?this.def.sun!:this.def.at);this.yaw=this.home
      this.hit=-1;this.mood=this.peace?'bask':'doze';this.clock=0
      this.over=this.run=this.give=this.stars=this.fallen=0
   }
   // Never from above, and never by a pebble, unless it lies on its back.
   bop(){}
   pop(r:Run){
      if(this.mood==='flipped'){this.hit=0;r.cue('pebbleHit',this.p);return}
      r.cue('pebbleTink',this.p)
      r.trail.once('horn','It just glances off! Get the shield under that horn.',3.4)
   }
   toss(from:V){this.flip(from)}
   touch(r:Run){r.hurt(this.p,false,7)}
   flip(from:V){
      if(this.mood==='flipped')return
      this.slide.subVectors(this.p,from).setY(0)
      if(this.slide.lengthSq()<.001)this.slide.set(1,0,0)
      this.slide.normalize().multiplyScalar(3.1)
      this.mood='flipped';this.clock=0
   }
   private set(mood:Temper){this.mood=mood;this.clock=0}
   // Is there floor for its feet, and no wall right behind it?
   private hold(r:Run,x:number,z:number){return Math.abs(r.floor.land(x,z,this.p.y+.5)-this.p.y)<.42}
   private wall(r:Run,x:number,z:number,reach:number){
      ahead.set(this.p.x,this.p.y+.55,this.p.z)
      const hit=r.floor.rock?.hit(ahead,this.way.set(x,0,z),reach)
      return hit?.distance
   }
   private go(r:Run,dx:number,dz:number){
      const {p}=this,x=p.x+dx,z=p.z+dz
      p.x=x;p.z=z
      const y=r.floor.land(x,z,p.y+.5)
      if(Math.abs(y-p.y)<.5)p.y=y
   }
   step(r:Run,dt:number){
      const {p,def}=this,h=r.hero
      this.phase+=dt
      const free0=this.sunny&&r.journal.flags.has(def.breaks!)
      if(free0&&!this.peace){this.peace=true;if(this.hit>=0||this.mood==='doze')this.calm()}
      if(this.hit>=0){
         this.hit+=dt
         // Somebody has to break the amber. As long as it holds, another one
         // comes out of the wood.
         if(def.breaks&&!r.journal.flags.has(def.breaks)&&this.hit>4.5){this.calm();r.cue('eyeOpen',p)}
         return
      }
      this.clock+=dt
      const dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz)
      const free=!r.down&&!r.spill&&!r.trail.busy&&!h.immune&&!this.peace
      const near=free&&d<9.4&&Math.abs(h.p.y-p.y)<1.5&&Math.hypot(h.p.x-def.at.x,h.p.z-def.at.z)<def.roam+3
      const face=(x:number,z:number,k:number)=>{this.yaw+=clamp(wrap(Math.atan2(x,z)-this.yaw),-dt*k,dt*k)}
      const sx=Math.sin(this.yaw),sz=Math.cos(this.yaw)
      this.over=damp(this.over,this.mood==='flipped'&&this.clock<helpless-.35||this.mood==='tumble'&&this.fallen>0?1:0,11,dt)
      this.give=damp(this.give,0,9,dt)
      this.stars=damp(this.stars,this.mood==='dizzy'?1:0,6,dt)
      if(this.mood==='tumble'){
         this.fallen-=dt*24
         p.addScaledVector(this.slide,dt);p.y+=this.fallen*dt;this.run=2
         if(this.clock>.95){r.kills++;this.hit=0}
         return
      }
      if(this.mood==='flipped'){
         this.slide.multiplyScalar(Math.exp(-dt*3.4))
         const l=this.slide.length()
         if(l>.05){
            const w=this.wall(r,this.slide.x/l,this.slide.z/l,girth+.1)
            if(w!==undefined)this.slide.setScalar(0);else this.go(r,this.slide.x*dt,this.slide.z*dt)
         }
         if(!this.hold(r,p.x,p.z)){this.fall(r);return}
         this.run=1.6*smooth(0,.6,this.clock)
         if(this.clock>helpless){this.set('rest');r.cue('land',p)}
         return
      }
      if(this.mood==='bask'){
         // Over into the light at a trundle, and there it stays.
         const to=def.sun!,hx=to.x-p.x,hz=to.z-p.z,l=Math.hypot(hx,hz)
         this.run=damp(this.run,l>.3?.6:0,6,dt)
         if(l>.3){face(hx,hz,3.4);this.go(r,sx*1.9*dt,sz*1.9*dt)}
         return
      }
      if(this.mood==='doze'){
         this.run=damp(this.run,0,8,dt)
         const hx=def.at.x-p.x,hz=def.at.z-p.z,l=Math.hypot(hx,hz)
         if(near&&this.clock>.3){this.set('spot');r.cue('grind',p);return}
         // Home again, at a trundle.
         if(l>.35&&this.clock>.8&&this.hold(r,p.x+hx/l*.5,p.z+hz/l*.5)){face(hx,hz,4);this.go(r,sx*1.5*dt,sz*1.5*dt);this.run=.5}
         else if(l<=.35)this.yaw+=clamp(wrap(this.home-this.yaw),-dt*2,dt*2)
         return
      }
      if(this.mood==='spot'){
         // Paws the ground, and follows him with its horn until it goes.
         face(dx,dz,6.4*smooth(windup,windup*.62,this.clock)+.2)
         this.run=.9
         if(!near&&this.clock>.5){this.set('doze');return}
         if(this.clock>=windup){this.set('charge');r.cue('zoomGo',p)}
         return
      }
      if(this.mood==='charge'){
         const v=pace*smooth(0,.16,this.clock)
         this.run=2.6
         if(near)face(dx,dz,.42)
         const pane=r.trail.climb.rammed(p,sx,sz,horn+v*dt)
         if(pane){r.trail.climb.crack(pane,true);this.recoil(sx,sz);r.cue('stomp',p);return}
         const w=this.wall(r,sx,sz,horn+v*dt)
         if(w!==undefined){this.recoil(sx,sz);r.cue('stomp',p);r.cue('thud',p);return}
         this.go(r,sx*v*dt,sz*v*dt)
         if(!this.hold(r,p.x,p.z)){this.slide.set(sx*5,0,sz*5);this.fall(r);return}
         // It brakes once it is past him.
         if(this.clock>.35&&dx*sx+dz*sz< -1.6||this.clock>1.7)this.set('skid')
         return
      }
      if(this.mood==='skid'){
         const v=pace*(1-smooth(0,.55,this.clock))
         this.run=.4
         // It brakes, but too late.
         const pane=v>2.4?r.trail.climb.rammed(p,sx,sz,horn+v*dt):undefined
         if(pane){r.trail.climb.crack(pane,true);this.recoil(sx,sz);r.cue('stomp',p);return}
         if(this.wall(r,sx,sz,girth+.3)===undefined&&this.hold(r,p.x+sx*(girth+.4),p.z+sz*(girth+.4)))this.go(r,sx*v*dt,sz*v*dt)
         if(this.clock>.55)this.set('rest')
         return
      }
      if(this.mood==='dizzy'){
         this.slide.multiplyScalar(Math.exp(-dt*5))
         if(this.hold(r,p.x+this.slide.x*dt,p.z+this.slide.z*dt))this.go(r,this.slide.x*dt,this.slide.z*dt)
         this.run=0
         if(this.clock>1.9)this.set('rest')
         return
      }
      const hx=def.at.x-p.x,hz=def.at.z-p.z,l=Math.hypot(hx,hz)
      if(this.mood==='back'){
         // Shuffles off backwards, and never lets him out of its sight.
         this.run=1.1
         face(dx,dz,3)
         const vx=hx/Math.max(.01,l)*2.7,vz=hz/Math.max(.01,l)*2.7
         if(!near&&this.clock>.4)this.set('doze')
         else if(l<.25||this.clock>3||!this.hold(r,p.x+vx*.25,p.z+vz*.25)||this.wall(r,vx/2.7,vz/2.7,girth+.1)!==undefined)this.set('spot')
         else this.go(r,vx*dt,vz*dt)
         if((this.mood as Temper)==='spot')r.cue('grind',p)
         return
      }
      // rest
      this.run=damp(this.run,0,6,dt)
      if(near)face(dx,dz,3.4)
      if(this.clock>.7){
         this.set(this.peace?'bask':!near?'doze':l>1.2?'back':'spot')
         if(this.sunny&&!this.peace)r.trail.once('lure','It always runs straight! Stand before the amber, and jump aside.',4.2)
      }
   }
   private recoil(sx:number,sz:number){this.slide.set(-sx*3.2,0,-sz*3.2);this.set('dizzy')}
   private fall(r:Run){this.fallen=3.4;this.set('tumble');r.cue('fall',this.p)}
   // Everything that can happen between it and Vooo.
   meet(r:Run,input:Orders){
      const {p}=this,h=r.hero,dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz),rise=h.p.y-p.y
      if(d>girth+1.1||rise< -1.4||rise>back+.5)return
      const front=-dx*Math.sin(h.yaw)-dz*Math.cos(h.yaw),flat=this.mood==='flipped'
      if(!flat&&h.striking&&d<girth+.86&&front>.2*d&&Math.abs(rise)<.8){this.flip(h.p);r.cue('block',p);return}
      const top=flat?.72:back
      if(h.v.y<=0&&!h.grounded&&d<girth+.16&&rise<=top+.06&&h.last.y>=p.y+top-.3){
         if(flat){
            h.leap('boing',input.hold?12.4:11.2);this.give=1
            r.cue('boing',p,[62,67,71,74][Math.min(3,r.combo)]);r.combo++
            r.trail.once('drum','Its belly is a drum! Boing!',2.6)
         }else{
            h.leap('stomp',5.6);r.cue('pebbleTink',p)
            const k=2.6/Math.max(.2,d);h.push.x+=dx*k;h.push.z+=dz*k
            r.trail.once('horn','It just glances off! Get the shield under that horn.',3.4)
         }
         h.immune=Math.max(h.immune,.24)
         return
      }
      if(d>=girth+.21||rise>top-.12)return
      if(this.mood==='charge'&&!r.trail.busy){
         if(h.guard&&front>=.1*d){
            this.flip(h.p);r.cue('block',h.p)
            h.push.set(dx,0,dz).normalize().multiplyScalar(4.6)
         }else if(!h.immune)this.touch(r)
         return
      }
      // Asleep, dizzy or turned over, it is something to walk round.
      const k=(girth+.21-d)/Math.max(.08,d)
      r.floor.move(h.p,dx*k,dz*k)
   }
   // How low its head is.
   get aim(){return this.mood==='back'?.4:this.mood==='spot'?smooth(0,.4,this.clock):this.mood==='charge'?1:this.mood==='skid'?1-smooth(0,.4,this.clock):0}
}
