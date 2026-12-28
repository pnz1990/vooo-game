import {PerspectiveCamera} from 'three'
import {V,clamp,damp,mix,smooth,wrap} from '../math'
import {Behind,type Scene as Cast} from './behind'
import {close,type Near} from './near'
import type {CameraRoutes} from './routes'
import {pose,type Scene} from './scenes'

export type CameraMode='auto'|'manual'
export interface CameraScene extends Cast{
   hero:Cast['hero']&{stun?:number;swim?:number;shove?:{heft:number}}
   floor:{
      land?(x:number,z:number,limit:number):number
      cameraDistance(origin:V,arm:V):number
      /** Move the lens off whatever thin thing it is about to touch. */
      skirt?(lens:V,forward:V):void
      // Does something that never stops the lens stand between it and him?
      hides?(lens:V,him:V):boolean
      rock?:{hit(from:V,dir:V,max:number):{distance:number}|null|undefined}
   }
   spill?:{at:V;age:number}
   /** Is something wide open over his head? */
   glide?:{up:boolean}
}
/** A place where there is one thing to look at: a board one works from up here, a
 * stage, a view. Whoever stands there gets it into the picture without a hand
 * on the look control; and as soon as there is one, it lets go. `share` says from
 * 0 to 1 how much he is there. Without a `turn` it only looks from higher up: for
 * rows of plants and hedges, over which one has to see. With `round` it is
 * something he goes round: the lens stays outside, looking along his way and a
 * little inwards, where no corner ever gets between it and him, and a push
 * forward still leads along the way. */
export interface Stand{share(p:V):number;turn?:number;round?:{at:V;inwards:number};pitch:number;wide?:number;when?():boolean}
/** A round place, as a `share`. */
export const spot=(at:V,radius:number)=>(p:V)=>Math.abs(p.y-at.y)<1.6?1-smooth(radius*.72,radius,Math.hypot(p.x-at.x,p.z-at.z)):0
export interface FollowSettings{
   stands?:readonly Stand[]
   routes?:CameraRoutes
   radius?:number
   minPitch?:number
   minFocusPitch?:number
   recoveryPitch?:number
   dropPitch?:number
   fallLead?:number
   /** A narrow, winding trail may guide a forward push without turning a side push. */
   steering?:'follow'|'trail'
   pullPivot?:boolean
   /** The picture behind the title. The first travelling shot sets out from it. */
   prelude?:{at:V;eye:V;pitch:number;yaw:number;fov(aspect:number):number}
}
export const aerialView={minPitch:-.72,minFocusPitch:-.32,recoveryPitch:.2,dropPitch:.2,fallLead:.15} as const
const high=[.138,.279,.47,.657],low=[.138,.279,.47],both=[.138,-.138,.279,-.279,.47]
const shoulders=[.233,-.233,.479,-.479],retract=[.5,1]
// With a wall at his back there is a way round it nearly always: over his
// head, or past one shoulder. Tried from the mildest on.
const round=[0,.3,-.3,.62,-.62,.98,-.98,1.4,-1.4,1.9,-1.9],over=[0,.22,.46,.72,1,1.3]
const snug=2.35,nearest=1.65,steepest=1.43
// So much of the picture taken up by one thing right before the lens is too much, and so little is nothing. No step past it leads nearer to him than this.
const brimful=.5,airy=.27,closest=1.5
// Under an open parasol there is nothing to see of him from up there. Unless
// somebody looks down by hand, the boom makes room for itself below the rim,
// and the shorter it gets, the lower: it is not to come through the paper.
const brim=(far:number)=>mix(.05,.34,smooth(1.3,2.7,far))
type Clearance='outside'|'hall'|'glide'|'stairs'|'rope'|'free'
export const autoLead=(pace:number,weight:number,jump:number,portrait:number)=>(.61*pace*weight+.213*jump)*(1-.32*portrait)

// One camera per chapter. Island directors contribute local framing in
// compose(), and can use the default chase unmodified on ordinary terrain.
// Call reset after the local scene is ready, never from the base constructor.
export class FollowCamera<R extends CameraScene>{
   mode:CameraMode='auto'
   readonly behind=new Behind()
   /** Knows of everything that is drawn. Without it the lens keeps out of what the floor tells it of, and of nothing else. */
   near?:Near
   heading=0
   pitch=.249
   radius:number
   distance:number
   protected aim=new V()
   protected anchor=new V()
   protected arm=new V()
   private readonly glance=new V()
   protected body=new V()
   protected between=new V()
   protected target=new V()
   protected bearing=0
   protected slope=.22
   protected rest=0
   protected focus=false
   protected leading=false
   protected pan=1
   protected zoom=0
   protected sweep=0
   protected sidestep=0
   protected bias=0
   protected jump=0
   protected landing=0
   protected defense=0
   private clearance=0
   // How far it has stepped back for one of the stands, and how much it stands there.
   private back=0;private stood=0
   private lastNear=0
   // The way out of a tight corner: how far round, how far up, and how far
   // before him it looks while it is there.
   private corner={on:false,yaw:0,up:0,reach:0,next:0,free:0}
   private veer=0
   // Until when it is not to step aside before a hill: there something would hide him.
   private blind=0
   // As steep as it may look down on him just now.
   private top=steepest
   private readonly peek={left:0,next:0}
   private readonly feelers=[0,0];private felt=0;private wary=0
   // On which side of him it stands while he pushes something.
   private flank=0
   private readonly held={at:new V(),on:false,since:0,fade:0,seen:0,fell:-9,next:0}
   private fallen?:object
   private fallTurn=0
   private around=new V()
   private lean=0
   private shift=0
   // When it last went past something in one step, and whether it is further off since than the boom is long.
   private past=-9
   private tried=-9
   private beyond=false
   private kept=false
   private readonly shoulder=new V()
   private readonly towards=new V()
   private readonly spot=new V()
   private readonly stretched=new V()
   // On its way back behind him, because somebody asked for it.
   private home?:{to:number;left:number}
   private readonly core=new V()
   private readonly fore=new V()
   private drawn=0
   private pivot=new V()
   private probeYaw=0
   protected readonly turned=new PerspectiveCamera()
   // The scene that is shown, and whether there is a clear way to it and back.
   private readonly passage={of:undefined as Scene|undefined,out:true,back:undefined as boolean|undefined,ahead:new V(),beside:new V()}

   constructor(readonly lens:PerspectiveCamera,readonly run:R,protected readonly settings:FollowSettings={}){
      this.radius=this.distance=settings.radius??4.51
   }
   protected resetView(_opening:boolean){}
   protected recoverView(){}
   reset(opening=false){
      const h=this.run.hero
      this.beyond=this.kept=false;this.past=this.tried=-9
      this.heading=wrap(Math.PI-h.yaw)
      this.aim.copy(h.p).y+=.941
      this.pitch=.261
      this.rest=this.run.t
      this.focus=this.leading=false
      this.pan=opening&&!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches)?0:1
      this.bias=this.jump=this.landing=this.sidestep=this.defense=0
      this.lastNear=this.clearance=this.back=this.sweep=this.drawn=this.lean=this.shift=this.veer=this.askew=0
      this.corner.on=this.held.on=false;this.corner.next=0;this.held.seen=this.wary=this.blind=this.feelers[0]=this.feelers[1]=0
      this.home=undefined
      this.distance=this.radius
      this.resetView(opening)
      this.bearing=this.heading;this.slope=this.pitch
      this.behind.reset(this.heading)
      this.render(1/60)
   }
   recover(){
      this.aim.copy(this.run.hero.p).y+=.94
      this.distance=this.radius
      this.lastNear=-1
      this.clearance=this.sidestep=this.jump=this.landing=this.bias=this.defense=this.drawn=this.lean=this.shift=this.veer=this.askew=0
      this.corner.on=this.held.on=false;this.corner.next=0;this.held.seen=this.wary=this.blind=this.feelers[0]=this.feelers[1]=0
      this.home=undefined
      this.bearing=this.heading;this.behind.reset(this.heading)
      this.pitch=Math.max(this.pitch,this.settings.recoveryPitch??-Infinity)
      this.slope=this.pitch
      this.recoverView()
   }
   get angle(){return this.heading}
   get frame(){return this.heading+this.behind.offset+this.shift-this.askew}
   get opening(){return 1-this.pan}
   rotate(yaw:number,up:number){
      if(Math.abs(yaw)+Math.abs(up)<1e-7)return
      // Whoever pushes the right stick in tilts it a little as well.
      if(this.home&&this.home.left>.4)return
      this.home=undefined
      this.rest=this.run.t+1.278
      this.heading+=yaw;this.behind.hand(yaw)
      this.pitch=clamp(this.pitch+up,this.settings.minPitch??-.561,1.217)
      this.focus=false
   }
   /** Back behind Vooo, wherever it stands and whichever way he looks. */
   centre(){
      this.home={to:Math.PI-this.run.hero.yaw,left:.7}
      this.focus=this.leading=false
   }
   private homeward(dt:number,pushed:boolean){
      const {home}=this
      if(!home)return
      const d=wrap(home.to-this.heading),k=1-Math.exp(-dt*11),step=d*k
      this.heading+=step
      if(this.settings.steering!=='trail')this.behind.swing(step,pushed)
      this.pitch+=(.261-this.pitch)*k
      // It may follow him again at once, and need not wait as after a look round.
      this.rest=this.run.t
      if((home.left-=dt)<0||Math.abs(d)<.004)this.home=undefined
   }
   dolly(amount:number){this.radius=clamp(this.radius+amount,2.7,7.1)}
   point(target:V,aside=0){
      this.home=undefined
      const {p}=this.run.hero
      this.heading+=wrap(Math.atan2(target.x-p.x,p.z-target.z)+aside-this.heading)
      this.pitch=clamp(.214+Math.atan2(p.y-target.y,Math.max(4.19,p.distanceTo(target))),this.settings.minFocusPitch??.061,.684)
      this.focus=true
      this.rest=this.run.t+.86
   }
   private room=(heading:number)=>{
      const reach=Math.min(3.2,this.radius)
      this.body.copy(this.run.hero.p).y+=.95
      return this.run.floor.cameraDistance(this.body,this.arm.set(-Math.sin(heading)*.96*reach,.27*reach,Math.cos(heading)*.96*reach))
   }
   protected get directed(){return false}
   protected get airControl(){return .4}
   protected get walkingPitch():number|undefined{return .25}
   steer(dt:number,forward:number,side:number){
      this.forth=forward
      this.homeward(dt,Math.hypot(forward,side)>=.2)
      const {run,behind}=this,h=run.hero,auto=this.mode==='auto',looking=auto&&run.t<this.rest
      const free=auto&&!looking&&!run.spill&&!this.directed
      // Far round a corner the stick has to follow the picture, but not under
      // a thumb that is already pushing it.
      const off=this.sidestep-clamp(this.sidestep,-.48,.48),pushed=Math.hypot(forward,side)>.2
      this.shift=pushed?this.shift+clamp(off-this.shift,-.9*dt,.9*dt):off
      const trail=this.settings.steering==='trail',straight=forward>=.55&&Math.abs(side)<=.24
      const walks=trail?straight&&h.pace>=1&&!h.guard:h.pace>1&&Math.hypot(forward,side)>.55
      if(free&&walks)this.focus=false
      if(!trail)this.heading=behind.turn(dt,run,this.heading,{forward,side,looking,free:free&&!this.focus,air:this.airControl,room:this.room})
      if(free&&walks&&!h.guard){
         const pitch=this.walkingPitch
         // A place with a view of its own keeps it, also from whoever walks there.
         if(pitch!==undefined)this.pitch=damp(this.pitch,pitch,1.97*(1-this.stood)*smooth(this.rest,this.rest+.59,run.t),dt)
         if(straight)this.road(dt);else this.leading=false
      }else this.leading=false
      behind.leave(this.heading)
   }
   protected road(dt:number){
      const {p,pace}=this.run.hero,target=this.settings.routes?.ahead(p,this.heading,this.target)
      if(!target||target.distanceToSquared(p)<.3){this.leading=false;return}
      const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
      this.leading=Math.abs(d)<(this.leading?1.38:.75)
      const corner=1.48+.238*clamp(pace-3,0,4)
      if(this.leading)this.heading+=clamp(d*4.2,-corner,corner)*dt
   }
   // Anticipate a landing without pitching down through a cave ceiling or
   // tracking a surface far below a glider.
   protected terrain(dt:number,following:number,slope:number,lookAhead=true,gliding=false){
      const {hero:h,floor}=this.run,p=h.p
      const airborne=following>0&&!h.grounded&&!h.swim&&!h.stun&&!gliding
      this.jump=damp(this.jump,airborne?following:0,airborne?6.28:4.54,dt)
      let pitchAhead=0
      if(following>0&&h.pace>1.3&&lookAhead&&!gliding&&floor.land){
         const lead=clamp((2.13+clamp(h.pace/5.4)*1.147)/h.pace,.267,.63)
         const y=floor.land(p.x+h.v.x*lead,p.z+h.v.z*lead,p.y+3.86)
         pitchAhead=following*clamp((p.y-y)*.101,-.13,this.settings.dropPitch??.31)
         if(airborne)pitchAhead=Math.max(pitchAhead,.065+(this.settings.fallLead??.128)*smooth(3.1,-3.1,h.v.y))
      }
      this.landing=damp(this.landing,pitchAhead,5.781,dt)
      return slope<=0&&this.landing<0?Math.min(this.landing,slope):Math.max(this.landing,slope)
   }
   // Keep the enemy and shield readable without moving the stick frame.
   protected combat(dt:number,following:number,surface:number,minimum:number){
      const {p}=this.run.hero
      let nearby=0
      if(following>0){
         const a=Math.sin(this.bearing),b=Math.cos(this.bearing)
         for(const foe of this.run.enemies){
            if(foe.hit>.19||Math.abs(foe.p.y-p.y)>1.33)continue
            const x=foe.p.x-p.x,z=foe.p.z-p.z
            if(x*x+z*z>10.89)continue
            const front=a*x-b*z
            if(front<-.1)continue
            nearby=Math.max(nearby,smooth(3.22,1.31,front)*smooth(1.48,.27,Math.abs(b*x+a*z)))
         }
      }
      this.defense=damp(this.defense,nearby*following,nearby>this.defense?10.81:4.36,dt)
      return mix(this.pitch+surface,Math.max(this.pitch+surface,minimum),this.defense)
   }
   private drawPivot(k:number){
      this.pivot.lerpVectors(this.aim,this.core,this.drawn=k)
      if(this.lean>.001)this.pivot.lerp(this.fore,this.lean)
   }
   private probe(yaw:number,pitch:number,radius:number,free:boolean){
      this.probeYaw=yaw
      this.arm.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(radius)
      return free?radius:this.run.floor.cameraDistance(this.pivot,this.arm)
   }
   // Would one see him from there, that far along the boom just tried? The pivot may look past an edge that hides him.
   // `beside` asks for his shoulder on that side.
   private seen(part:number,beside=0){
      const {rock}=this.run.floor;if(!rock)return true
      const way=this.glance.copy(this.pivot).addScaledVector(this.arm,part).sub(this.core),from=this.shoulder.copy(this.core)
      if(beside){const k=beside/(Math.hypot(way.x,way.z)||1),x=way.x;from.x+=way.z*k;from.z-=x*k;way.x-=way.z*k;way.z+=x*k}
      const far=way.length()
      return far<.6||!rock.hit(from,way.divideScalar(far),far-.2)
   }
   // How much of him an edge covers there, from 0 to 1.
   private covered(part:number){return (this.seen(part)?0:.7)+(this.seen(part,.3)?0:.15)+(this.seen(part,-.3)?0:.15)}
   // How much of the picture would there be taken up by something right before the lens, that far along the boom just tried?
   private choked(reach:number,rad:number){
      const {near,spot,towards,pivot,arm}=this;if(!near)return 0
      near.gather(spot.copy(pivot).addScaledVector(arm,Math.min(reach,rad)/rad),close)
      return near.fills(spot,towards.copy(arm).multiplyScalar(-1/rad))
   }
   // Keep the pivot on the near side of a wall. Raise the boom over low
   // obstacles, lean around tall ones, shorten immediately and ease back out.
   protected place(dt:number,yaw:number,rad:number,following:number,space:Clearance='outside'){
      const {run,aim}=this,auto=this.mode==='auto',free=space==='free'
      const {core,corner}=this
      if(run.glide?.up){
         const most=brim(this.distance)
         this.top=damp(this.top,most,most<this.top?13:1.6,dt)
         if(auto&&following>0&&this.distance<2.7)this.slope=mix(this.slope,Math.min(this.slope,this.top),following)
      }else this.top=damp(this.top,steepest,3,dt)
      this.top=Math.max(this.slope,this.top)
      core.copy(run.hero.p).y+=.904
      const leadVector=this.between.subVectors(aim,core),span=leadVector.length()
      // The pivot goes before him, but not into a wall, a gate or a post: from in
      // there the boom would find no way out.
      if(span>.06&&!free&&space!=='rope'){
         const room=run.floor.cameraDistance(core,this.arm.copy(leadVector).multiplyScalar(1+.36/span))
         if(room<span+.34)aim.copy(core).addScaledVector(leadVector,Math.max(0,room-.34)/span)
      }
      // A step before him, as far as there is nothing in the way there.
      if(!free){
         const s=Math.sin(yaw),c=Math.cos(yaw),step=corner.on||this.lean>.001?Math.max(0,Math.min(.62,run.floor.cameraDistance(core,this.arm.set(s*.86,0,-c*.86))-.22)):0
         this.fore.set(core.x+s*step,core.y,core.z-c*step)
      }
      this.lean=damp(this.lean,Number(corner.on),corner.on?11:3.4,dt);if(!corner.on&&this.lean<.002)this.lean=0
      // While he falls it looks at him, not at where he was going: the edge he
      // came off gets between the two sooner than before what lies ahead.
      const falls=!free&&!run.hero.grounded&&!run.hero.swim&&run.hero.v.y<-1.6
      this.drawPivot(damp(this.drawn,corner.on||falls?1:0,corner.on?11:falls?9:4,dt))
      let raw=this.probe(yaw,this.slope,rad,free)
      if(raw<.6&&!free&&this.settings.pullPivot!==false)for(const k of retract){
         const was=this.drawn
         if(k<=was)continue
         this.drawPivot(k)
         const reach=this.probe(yaw,this.slope,rad,false)
         if(reach>raw+.3)raw=reach;else this.drawPivot(was)
         if(raw>2)break
      }
      let liftBy=0,orbit=0,best=raw
      const hall=space==='hall',glide=space==='glide',enough=hall?Math.min(2.75,rad-.061):rad-.061
      if(raw<enough-.013&&this.slope<.948&&(auto||raw<1.14)){
         let score=raw
         for(const more of hall?low:glide||space==='stairs'?both:high){
            if(this.slope+more>Math.min(1.24,this.top)||(!auto&&more>.28))break
            const reach=this.probe(yaw,this.slope+more,rad,false)
            const worth=hall?Math.min(reach,enough)-1.5*more:glide?Math.min(reach,enough)-.9*Math.abs(more):reach
            if(worth>score+.091&&this.seen(Math.min(reach,rad)/rad)&&this.choked(reach,rad)<brimful){score=worth;best=reach;liftBy=more}
            if(reach>enough)break
         }
      }
      if(following>.1&&best<2.18&&rad>2.89){
         const sign=this.sidestep<-.01?-1:this.sidestep>.01?1:this.bias<0?1:-1
         for(const angle of shoulders){
            const side=angle*sign,available=this.probe(yaw+side,this.slope+liftBy,rad,false)
            if(available>best+.24+(side*this.sidestep<0?.36:0)&&this.seen(Math.min(available,rad)/rad)&&this.choked(available,rad)<brimful){best=available;orbit=side}
            if(best>rad-.085)break
         }
      }
      if(!free)this.escape(dt,yaw,rad,best,raw);else corner.on=false
      if(corner.on){
         orbit=corner.yaw;liftBy=corner.up
         this.sidestep=damp(this.sidestep,orbit,9.4,dt);this.clearance=damp(this.clearance,liftBy,9.4,dt)
         // Swing out of the wall at once, and glide the rest of the way.
         const enough=Math.min(nearest,corner.reach-.1),s0=this.sidestep,c0=this.clearance,l0=this.lean
         for(let k=1;k<=5&&this.probe(yaw+this.sidestep,Math.min(this.top,this.slope+this.clearance),rad,false)<enough;k++){
            const f=k/5
            this.sidestep=mix(s0,orbit,f);this.clearance=mix(c0,liftBy,f);this.lean=mix(l0,1,f);this.drawPivot(1)
         }
      }else{
         let drift=orbit||hall||free||run.t<this.blind?0:this.feel(yaw,rad,following)
         // Whoever pushes something is best seen a little from the side: his arms,
         // and what lies before the thing.
         if(!run.hero.shove||!auto||free)this.flank=0
         else if(!this.flank)this.flank=this.probe(yaw+.44,this.slope,rad,false)>=this.probe(yaw-.44,this.slope,rad,false)-.2?1:-1
         if(this.flank&&!orbit)drift=this.flank*(.06+.38*run.hero.shove!.heft)
         this.sidestep=damp(this.sidestep,orbit||drift,orbit?12.16:drift?3.1:4.06,dt)
         this.clearance=damp(this.clearance,liftBy,liftBy>this.clearance?16.3:6.7,dt)
         if(raw<1.14&&Math.abs(liftBy)>.01)this.clearance=liftBy
      }
      let cap=raw
      const swung=Math.abs(this.clearance)>=.0001||Math.abs(this.sidestep)>=.0001
      if(swung||raw<rad-.074)cap=this.probe(yaw+this.sidestep,Math.min(this.top,this.slope+this.clearance),rad,free)
      if(!free&&!orbit&&!corner.on&&Math.abs(this.sidestep)>.03&&!this.seen(Math.min(cap,rad)/rad))this.blind=run.t+1
      // On the way back from over or beside something the boom may come through
      // it. Then it goes to the other side of it in one step.
      if(swung&&!free&&!corner.on&&cap<best*.62){
         const s0=this.sidestep,c0=this.clearance
         for(let k=1;k<=6;k++){
            this.sidestep=mix(s0,orbit,k/6);this.clearance=mix(c0,liftBy,k/6)
            const reach=this.probe(yaw+this.sidestep,Math.min(this.top,this.slope+this.clearance),rad,false)
            if(reach>best*.68||k===6){cap=reach;break}
         }
      }
      const pitch=Math.min(this.top,this.slope+this.clearance)
      if(cap<rad-.041)this.lastNear=run.t
      const available=cap<rad-.041?cap:run.t-this.lastNear<.129?Math.min(this.distance,cap):rad,was=this.distance
      this.distance=Math.min(available,damp(was,available,6.57,dt))
      if(this.near&&!free&&space!=='rope'&&!run.spill)this.through(this.near,dt,was,available,rad);else this.beyond=this.kept=false
      this.lens.position.copy(this.pivot).addScaledVector(this.arm,this.distance/rad)
      if(!free&&run.floor.skirt)this.pass(dt)
      if(!free&&space!=='rope')this.peep(dt,yaw,pitch,rad)
      if(!free&&space!=='rope'&&space!=='glide')this.linger(cap);else this.held.on=false
      return pitch
   }
   // A beam, a bell, a flag or a cog lets the boom pass, or it would never come to rest. The lens does not go through
   // it, though: for as long as that takes there would be nothing else to see. It stays on this side of it, or it is
   // on the other side in one step. Whatever is drawn counts, whether anybody has told the lens of it or not.
   private through(near:Near,dt:number,was:number,available:number,rad:number){
      const {pivot,arm,towards:ahead,spot,run:{t,floor,hero:{v}}}=this
      const at=(d:number,soon=0)=>spot.copy(pivot).addScaledVector(arm,d/rad).addScaledVector(v,soon),clean=(d:number,soon=0)=>near.fills(at(d,soon),ahead,true)<airy
      ahead.copy(arm).multiplyScalar(-1/rad)
      let d=this.distance,most=available
      // Behind the end of the boom there may be room for another step.
      const longer=()=>{if(available>rad-.041)most=Math.max(available,Math.min(rad+1.2,floor.cameraDistance(pivot,this.stretched.copy(arm).multiplyScalar(1+1.2/rad))))}
      if(this.beyond){longer();d=Math.min(most,damp(was,available,5,dt));if(d<available+.02){this.beyond=false;d=Math.min(d,available)}}
      near.gather(at(d),close+.4)
      // On this side of something it does not creep up to it again. It waits until he has led it away from there.
      if(this.kept&&!this.beyond){
         if(d>=available-.02&&clean(d))this.kept=false
         else if(d>was&&!clean(Math.min(available,d+.35)))d=was
      }else if(this.beyond&&!clean(d))d=Math.min(most,was)
      const full=near.fills(at(d),ahead)>=brimful
      if(full?t-this.past<.5||t-this.tried<.12:d!==was||t-this.past<1.2||was>2.3||was>available-.6){this.distance=d;return}
      if(!this.beyond)longer()
      near.gather(at((closest+most)/2,.15),(most-closest)/2+close+.15*v.length())
      // Along a row of posts one would only step from one into the next: nor may there be anything a moment later.
      const good=(q:number)=>clean(q)&&clean(q,.15)&&clean(q,.3)
      const go=(q:number)=>{this.distance=q;this.past=t;this.beyond=q>available;this.kept=q<available;return true}
      const closer=()=>{for(let q=Math.min(d,was)-.3;q>=closest;q-=.25)if(good(q))return go(q);return false}
      const further=(from:number,to:number)=>{for(let q=from;q<=to;q+=.25)if(good(q)&&!near.parts(at(q),this.core))return go(q);return false}
      // It has been close behind him for a while now. If there is a free view of him from further off, that is better.
      if(!full){if(!further(was+.6,available)){this.distance=d;this.past=t}return}
      // Whoever comes towards the lens leaves the thing behind him, and so does the lens. Else it is on its way to it.
      if(v.x*ahead.x+v.z*ahead.z<-1?further(Math.max(d,was)+.3,most)||closer():closer()||further(Math.max(d,was)+.3,most))return
      // No better place. If it only stayed in this one because of the thing, the usual one will do.
      if(this.kept&&near.fills(at(available),ahead)<brimful){go(available);return}
      this.distance=d;this.tried=t
   }
   // Two feelers, a little to the left and to the right of the boom, one after
   // the other. Where one of them touches a hill the lens drifts to the other
   // side, before the hill comes between it and him.
   private feel(yaw:number,rad:number,following:number){
      const {feelers,arm,probeYaw}=this,{x,y,z}=arm,i=this.felt=1-this.felt
      feelers[i]=following>.1?clamp(1.06-this.probe(yaw+(i?.42:-.42),this.slope,rad,false)/rad):0
      arm.set(x,y,z);this.probeYaw=probeYaw
      const push=feelers[0]-feelers[1]
      this.wary=mix(this.wary,Math.abs(push)<.06?0:clamp(push*.62,-.4,.4),.3)
      return Math.abs(this.wary)<.004?0:this.wary
   }
   // He runs off an edge or hops down a ledge, and for a moment the ground he
   // has left is between him and the lens. To leap after him would be to look
   // at the underside of it. The lens stays where it is, up there in the open,
   // and looks where he went. A moment later he has walked out from under the
   // edge, or the boom has risen over it, or it is worth a cut.
   private linger(cap:number){
      const {held,run,lens}=this,{hero:h,t}=run,falls=!h.grounded&&!h.swim&&h.v.y<.5
      if(falls)held.fell=t
      if(!held.on){
         if(held.seen&&t-held.seen<.05&&t-held.fell<.12&&!run.spill&&this.mode==='auto'&&held.at.distanceTo(this.pivot)-cap>.9&&t>held.next){held.on=true;held.since=t;held.fade=0}
         else{held.at.copy(lens.position);held.seen=t}
      }
      if(!held.on||held.fade)return
      const v=this.between.subVectors(held.at,this.pivot),far=v.length()
      // By then the boom has risen, as a rule, and sees him over the edge.
      if(run.spill)held.fade=-1
      else if(cap>=Math.min(this.radius,far)*.8||run.floor.cameraDistance(this.pivot,v)>=far-.05)held.fade=t
      else if(t-held.since>.34||far>9)held.fade=-1
      if(held.fade<0){held.on=false;held.next=t+.4}
   }
   private dwell(){
      const {held,lens,turned,run:{t}}=this
      if(!held.on)return
      const f=held.fade?smooth(0,.26,t-held.fade):0
      if(f>=1){held.on=false;held.next=t+.1;return}
      turned.position.copy(held.at).lerp(lens.position,f)
      // Not through the stone he has just jumped from.
      if(held.fade&&!this.clear(turned.position,lens.position)){held.on=false;held.next=t+.4;return}
      turned.lookAt(this.pivot)
      // Nor with something right before it, now that it looks down there.
      if(this.near){this.near.gather(turned.position,close);if(this.near.fills(turned.position,turned.getWorldDirection(this.towards))>=brimful){held.on=false;held.next=t+.4;return}}
      // It turns after him no faster than one can follow.
      lens.quaternion.slerp(turned.quaternion,(1-f)*smooth(0,.16,t-held.since));lens.position.copy(turned.position)
      held.seen=t
   }
   // Whoever stands still behind a switch, a crate or a lantern does not stay
   // there unseen: the view goes round it, slowly, and no further than needed.
   // It turns as if by hand, so forward stays forward.
   private peep(dt:number,yaw:number,pitch:number,rad:number){
      const {run,peek,between:v}=this,{hero,floor,t}=run
      if(!floor.hides||hero.pace>.4||this.focus||this.corner.on||t<this.rest+.4){peek.left=0;peek.next=t+.5;return}
      if(peek.left){
         const l=Math.abs(peek.left),s=Math.sign(peek.left)*Math.min(l,dt*Math.min(1.15,.16+2.6*l))
         this.heading+=s;peek.left-=s
         return
      }
      if(t<peek.next&&peek.next<t+1)return
      peek.next=t+.3
      if(!floor.hides(this.lens.position,hero.p))return
      for(const by of [.2,.36,.54,.76,1,1.3])for(const s of [1,-1]){
         const reach=this.probe(yaw+s*by,pitch,rad,false)
         if(reach<rad*.7||floor.hides(v.copy(this.pivot).addScaledVector(this.arm,reach/rad),hero.p))continue
         peek.left=s*(by+.07)
         return
      }
   }
   // Past a post, a rail or a lamp: a small step to the side and back again, as
   // somebody with a camera on his shoulder would do it.
   private pass(dt:number){
      const {lens:{position:p},run:{floor},arm,between:v}=this,l=Math.hypot(arm.x,arm.z)||1,sx=arm.z/l,sz=-arm.x/l,x=p.x,z=p.z
      const off=(f:number)=>{
         p.copy(this.pivot).lerp(this.around,f);floor.skirt!(p,v)
         return ((p.x-mix(this.pivot.x,x,f))*sx+(p.z-mix(this.pivot.z,z,f))*sz)/f
      }
      this.around.copy(p);v.copy(arm).negate()
      let want=clamp(off(1),-.5,.5),haste=want?11:5
      // Whoever stands still behind a lantern is not to stay hidden by it. While
      // he walks, it is past before one could step aside.
      if(!want&&this.run.hero.pace<.5){
         for(const f of [.88,.76,.64,.52,.42]){const o=clamp(off(f),-1.15,1.15);if(Math.abs(o)>Math.abs(want))want=o}
         haste=2.6
      }
      this.veer=damp(this.veer,want,haste,dt)
      p.set(x,this.around.y,z)
      if(Math.abs(this.veer)<.004)return
      v.set(x+sx*this.veer,p.y,z+sz*this.veer).sub(this.pivot)
      // Beside the post there may be a wall: then a little closer to him.
      const long=v.length(),room=floor.cameraDistance(this.pivot,v)
      if(room<long)v.multiplyScalar(room/long)
      p.copy(this.pivot).add(v)
   }
   // A picture full of rock, or of the back of his head, is no picture. When
   // the usual ways of making room do not make enough of it, look for the
   // nearest side from which one sees him from a few steps off, and stay there
   // until there is room behind him again.
   private escape(dt:number,yaw:number,rad:number,best:number,straight:number){
      const {corner,run}=this,want=Math.min(rad-.08,snug),{t}=run
      if(!corner.on){
         if(best>=want*.74)return
         corner.yaw=corner.up=0
      }else if(straight>=want){
         corner.free+=dt
         if(corner.free>.34){corner.on=false;return}
      }else corner.free=0
      const was=corner.on,{lean}=this
      this.lean=1;this.drawPivot(1)
      const had=corner.reach
      if(was)corner.reach=this.probe(yaw+corner.yaw,Math.min(this.top,this.slope+corner.up),rad,false)
      // It looks round for a better place now and then, and at once when
      // something has just come into this one.
      if(!was||t>=corner.next||t<corner.next-.3||corner.reach<want*.6||(corner.reach<want*.9&&had>corner.reach+.3)){
         corner.next=t+.14
         let score=-Infinity,a=0,b=0,far=0
         for(const o of round)for(const m of over){
            const up=Math.min(this.top-this.slope,m)
            if(up<m-.2)continue
            const price=.62*Math.abs(o)+.5*Math.abs(up)
            // Nothing can come of it any more.
            if(want*1.5-price<=score)continue
            const reach=this.probe(yaw+o,this.slope+up,rad,false)
            const worth=1.5*Math.min(reach,want)-price+(was?.5*Math.max(0,1-2*Math.abs(o-corner.yaw)-2*Math.abs(up-corner.up)):0)
            // The boom begins a step before him: from its end an edge may hide him all the same.
            const clear=worth>score?worth-1.6*this.choked(reach,rad)-1.7*this.covered(Math.min(reach,rad)/rad):worth
            if(clear>score){score=clear;a=o;b=up;far=reach}
         }
         // Not worth it if it is no better there.
         if(!was&&far<best+.3){this.lean=lean;this.drawPivot(this.drawn);return}
         // Looking round again does not start the time over in which there has been room behind him.
         if(!was)corner.free=0
         corner.on=true;corner.yaw=a;corner.up=b;corner.reach=far
      }
      this.lean=lean;this.drawPivot(this.drawn)
   }
   protected aboveDrop(drop:{at:V;age:number},portrait:number,depth=1.02,water=false){
      const roll=smooth(0,.741,drop.age),look=this.body.copy(drop.at)
      look.y+=water?.393-.184*roll:.5
      const reach=water?3.79+.528*roll+.799*portrait:4.6+.9*smooth(0,.8,drop.age)+.8*portrait
      // Where he went down may lie below the ground, or in a cleft. Look from
      // as low as there is room to look from.
      const {arm}=this,low=look.y,view=(turn:number)=>{
         const yaw=this.probeYaw+turn;let clearance=0
         look.y=low
         for(const rise of [0,.45,.6,.9,1.3]){
            look.y+=rise
            for(let tilt=depth;tilt<=1.54;tilt+=.092){
               arm.set(-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(reach)
               clearance=this.run.floor.cameraDistance(look,arm)
               if(clearance>=reach-.112)return clearance
            }
            if(clearance>2)break
         }
         return clearance
      }
      // With rock behind him there is another side to look from. It is chosen
      // once, as he falls, and kept.
      if(drop!==this.fallen){
         this.fallen=drop;this.fallTurn=0
         let most=view(0)
         if(most<reach*.8)for(const turn of [.6,-.6,1.2,-1.2,1.9,-1.9,2.6,-2.6,Math.PI]){
            const room=view(turn)-.22*Math.abs(turn)
            if(room>most+.2){most=room;this.fallTurn=turn}
         }
      }
      const clearance=view(this.fallTurn)
      this.lens.position.copy(look).addScaledVector(arm,Math.min(1,clearance/reach))
      this.lens.lookAt(look)
      return (water?48:50)+12*portrait
   }
   // It glides over to what is shown, and back again. With a wall or a hill in
   // between, or too far to go in a moment, it is simply there.
   private clear(from:V,to:V){
      const way=this.passage.beside.subVectors(to,from),l=way.length()
      return l<1||l<32&&this.run.floor.cameraDistance(from,way)>l-.6
   }
   protected cutaway(scene:Scene,aspect:number,field:number){
      const {lens,turned,passage}=this,tall=smooth(1.15,.495,aspect)
      if(scene.glide&&passage.of!==scene){passage.of=scene;passage.back=undefined;pose({...scene,age:Math.min(1.5,scene.span)},passage.ahead,this.between,tall);passage.out=this.clear(lens.position,passage.ahead)}
      const view=pose(scene,this.body,this.between,tall)
      if(scene.glide&&scene.span-scene.age<1.2)passage.back??=!scene.cut&&this.clear(this.body,lens.position)
      const j=scene.shake?.(scene.age)??0,q=scene.age;if(j){this.body.x+=j*(Math.sin(q*31)+.6*Math.sin(q*47+1));this.body.y+=j*(Math.sin(q*37+2)+.7*Math.sin(q*53));this.between.y+=j*.7*Math.sin(q*41+.5)}
      const w=scene.glide?(passage.out?smooth(0,1.5,scene.age):1)*(passage.back?smooth(0,1.2,scene.span-scene.age):1):1
      lens.position.lerp(this.body,w);turned.position.copy(lens.position);turned.lookAt(this.between)
      lens.quaternion.slerp(turned.quaternion,w)
      return mix(field,2*Math.atan(Math.tan(view*Math.PI/360)*Math.max(1,1.5/aspect)**.62)*180/Math.PI,w)
   }
   /** What is shown just now, for a level that leaves the rest to the lens. */
   protected get showing():Scene|undefined{return undefined}
   // How far forward the stick is, and by how much the picture is turned away from the way it leads.
   private forth=0
   private askew=0
   private attend(dt:number,following:number){
      let o:Stand|undefined,w=0
      const {p,v}=this.run.hero
      if(following>0)for(const s of this.settings.stands??[]){const k=s.when?.()===false?0:s.share(p);if(k>w){o=s;w=k}}
      this.back=damp(this.back,o?.wide??0,2.2,dt)
      this.stood=clamp(w)
      let turn=o?.turn,aside=0
      if(o?.round){
         const {at,inwards}=o.round,x=p.x-at.x,z=p.z-at.z,s=Math.sign(v.x*z-v.z*x),way=Math.atan2(z*s,x*s)
         // Only with him, never against him: whoever runs at the lens runs at the lens.
         if(this.forth>.3&&Math.abs(v.x*z-v.z*x)>1.4*Math.hypot(x,z)&&Math.abs(wrap(way-this.heading))<1.75){aside=-s*inwards*.6;turn=way-s*inwards}
         else aside=this.askew
      }
      this.askew=damp(this.askew,aside*clamp(w),turn===undefined?1.2:3.2,dt)
      if(!o)return
      w*=following
      if(turn!==undefined)this.heading+=clamp(wrap(turn-this.heading)*2.6,-1.9,1.9)*dt*w
      this.pitch=damp(this.pitch,o.pitch,2.4*w,dt)
   }
   // A level without authored shots already gets a playable follow view.
   protected compose(dt:number){
      const {lens,run}=this,h=run.hero
      const following=this.mode==='auto'&&!this.focus?smooth(this.rest,this.rest+.38,run.t):0
      this.attend(dt,following)
      this.bearing+=wrap(this.heading-this.bearing)*(1-Math.exp(-dt*(this.focus?9.3:21.6)))
      const slope=this.terrain(dt,following,0)
      this.slope=damp(this.slope,this.combat(dt,following,slope,.62),this.rest>run.t?16:6.1,dt)
      this.zoom=damp(this.zoom,following*smooth(3.54,6.41,h.pace),4,dt)
      const aspect=clamp(lens.aspect,.41,2.6),portrait=smooth(1.15,.495,aspect)
      const yaw=this.bearing+.364*this.defense,lead=.157+autoLead(clamp(h.pace/5.4),following,this.jump,portrait)+.343*this.defense
      this.anchor.copy(h.p);this.anchor.x+=Math.sin(yaw)*lead;this.anchor.z-=Math.cos(yaw)*lead
      this.anchor.y+=.89+clamp(h.v.y*.036,-.35,.36)
      if(this.aim.distanceToSquared(h.p)>8.7)this.aim.copy(this.anchor)
      else this.aim.lerp(this.anchor,1-Math.exp(-dt*16.1))
      const pitch=this.place(dt,yaw,this.radius+this.zoom*.38+.639*this.jump+this.back,following)
      lens.rotation.set(-pitch,-yaw-this.sidestep,0,'YXZ')
      if(run.spill)return this.aboveDrop(run.spill,portrait)
      const field=clamp(49+this.jump*1.86+3.6*this.zoom+14*(1-smooth(.86,2.46,this.distance))+16*smooth(1.33,.49,aspect),45,81)
      const view=this.pan<1?this.setOut(dt,yaw,pitch,field):field,scene=this.showing
      return scene?this.cutaway(scene,lens.aspect,view):view
   }
   /** From the title behind his back, round his shoulder and never through him. */
   protected setOut(dt:number,yaw:number,pitch:number,field:number){
      const {prelude:o}=this.settings,{lens,arm,aim}=this
      if(!o){this.pan=1;return field}
      this.pan=Math.min(1,this.pan+dt*(.46+.184*this.run.hero.pace))
      const a=smooth(0,1,this.pan),dx=o.eye.x-o.at.x,dz=o.eye.z-o.at.z
      const entry=Math.atan2(-dx,dz),arc=entry+wrap(yaw+this.sidestep-entry)*a,reach=mix(Math.hypot(dx,dz),this.distance*Math.cos(pitch),a)
      arm.set(-Math.sin(arc)*reach,mix(o.eye.y-o.at.y-.941,Math.sin(pitch)*this.distance,a),Math.cos(arc)*reach)
      const r=arm.length(),limit=this.run.floor.cameraDistance(aim,arm)
      lens.position.copy(aim).addScaledVector(arm,mix(1,Math.min(1,limit/r),smooth(0,.54,a)))
      lens.rotation.set(mix(-o.pitch,-pitch,a),-arc+(entry-o.yaw)*(1-a),0,'YXZ')
      return mix(o.fov(lens.aspect),field,a)
   }
   render(dt:number){
      const field=this.compose(dt)
      this.dwell()
      if(Math.abs(this.lens.fov-field)>.001){this.lens.fov=field;this.lens.updateProjectionMatrix()}
      this.lens.updateMatrixWorld()
   }
}
