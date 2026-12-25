import {V,clamp,damp,smooth,wrap} from '../math'

// The lens always comes round behind Vooo. For that the stick has to mean two
// things. Pushed more or less ahead it is read off the picture, and he runs in
// a curve that the picture follows. Pushed to the side or back it is a turn:
// he goes where it pointed when it was pushed and keeps to that, while the
// picture swings round behind him. From then on he runs straight ahead in it,
// and a thumb that comes back to the top finds him doing just that.
interface Walker {p:V;v:V;yaw:number;pace:number;grounded:boolean;guard:boolean}
interface Foe {p:V;hit:number}
export interface Scene {
   readonly hero:Walker
   readonly enemies:readonly Foe[]
   readonly t:number
}
export interface Push {
   forward:number
   side:number
   // May it turn by itself, or has somebody else got hold of the lens?
   free:boolean
   // Vooo's player is looking round, and the way he runs stays as it is.
   looking?:boolean
   // How readily it turns while he is in the air.
   air?:number
   // How far the lens could stand off, looking that way.
   room(heading:number):number
}
const TAU=Math.PI*2,sideways=1.08,enough=2.5
export class Behind {
   // From the picture to the frame the stick is read in.
   offset=0
   private angle=0
   private mark=0
   private push=0
   private held=0
   private idle=0
   private own=0
   private rate=0
   private way=0
   private lean=0
   private found=0
   private next=0
   private turning=false
   private chosen=false
   reset(heading:number){
      this.offset=this.angle=this.mark=this.push=this.held=this.idle=this.rate=this.way=this.lean=this.found=this.next=0
      this.turning=this.chosen=false;this.own=heading
   }
   // Is this a turn somebody meant? Then no road and no view may argue.
   get deliberate(){return this.turning}
   // Somebody looks round himself. The way he runs goes round with it, and
   // the view stays as it is until he walks on.
   hand(yaw:number){this.own+=yaw;this.rate=0;this.chosen=true}
   // The picture goes home behind him. While he is on his way he keeps to it.
   swing(step:number,pushed:boolean){
      this.own+=step;this.rate=0;this.chosen=false
      if(pushed)this.offset=wrap(this.offset-step)
   }
   // Where the lens has got to in the end, road and all.
   leave(heading:number){this.own=heading}
   turn(dt:number,run:Scene,heading:number,{forward,side,free,looking=false,air=.4,room}:Push){
      const h=run.hero,push=Math.hypot(forward,side),before=this.push
      this.push=push
      if(push<.2){
         this.offset=this.held=0;this.turning=false
         this.idle+=dt
      }else{
         const a=Math.atan2(side,forward)
         if(before<.2){this.offset=this.held=0;this.mark=a;this.turning=Math.abs(a)>sideways}
         else{
            const d=wrap(a-this.angle)
            if(Math.abs(d)>1e-4)this.unwind(a,d)
            if(Math.abs(wrap(a-this.mark))>.61){this.mark=a;this.held=Math.min(this.held,.05);this.way=0}
            this.turning=Math.abs(a)>(this.turning?sideways-.16:sideways)
         }
         this.angle=a;this.idle=0;this.held+=dt;this.chosen=this.chosen&&!free
      }
      // Whatever else has turned the picture since has not turned him.
      if(this.turning&&free)this.offset-=wrap(heading-this.own)
      else if(!looking)this.offset-=clamp(this.offset,-1.6*dt,1.6*dt)
      let want=0
      const wary=this.wary(run,heading)
      if(free&&!h.guard){
         const ease=h.grounded?1:air
         if(push>=.2){
            const d=wrap(this.offset+this.angle)
            if(this.turning){
               const back=Math.abs(this.angle)>2.2,to=this.round(this.spacious(dt,run.t,heading+d,room)-heading,heading,room)
               // The further round it has to go, the faster.
               const most=2.9+1.3*smooth(1.2,2.6,Math.abs(to))
               want=clamp(to*3.6,-most,most)*smooth(back?.12:.06,back?.45:.36,this.held)*ease*(.5+.5*wary)
            }else want=clamp((d-clamp(d,-.14,.14))*2.6,-1.25,1.25)*smooth(0,.3,this.held)*ease*wary*Math.min(1,push*1.2)
         }else if(!this.chosen&&h.grounded&&h.pace<1.5){
            const to=wrap(this.spacious(dt,run.t,Math.PI-h.yaw,room)-heading)
            if(Math.abs(to)>.05)want=clamp(to*2.2,-1.7,1.7)*smooth(.3,.75,this.idle)*wary
         }
      }
      if(!free)this.rate=0
      this.rate=damp(this.rate,want,Math.abs(want)>Math.abs(this.rate)?16:22,dt)
      const step=this.rate*dt
      if(this.turning&&free)this.offset-=step
      this.own=wrap(heading+step)
      return heading+step
   }
   // A thumb on its way back to the top takes back what the picture has
   // already turned. Only one that goes further out turns him any more.
   private unwind(a:number,d:number){
      let o=wrap(this.offset)
      if(Math.abs(o)>2.6&&o*a>0)o-=Math.sign(o)*TAU
      if(o*d>0)o-=Math.sign(o)*Math.min(Math.abs(o),Math.abs(d))
      // Never beyond straight ahead. Straight back is both left and right.
      const e=Math.abs(a)>2.6&&o*a>0?a-Math.sign(a)*TAU:a
      this.offset=e>0?clamp(o,-e,0):clamp(o,0,-e)
   }
   // Straight back there are two ways round. It takes the one with more room
   // and sticks to it.
   private round(d:number,heading:number,room:Push['room']){
      const to=wrap(d)
      if(Math.abs(to)<2.4){this.way=0;return to}
      if(!this.way)this.way=Math.abs(to)<2.9?Math.sign(to):room(heading+1.4)>=room(heading-1.4)?1:-1
      return to*this.way<0?to+this.way*TAU:to
   }
   // With a wall at his back it looks past him at an angle instead, from the
   // nearest side that lets it stand off.
   private spacious(dt:number,t:number,to:number,room:Push['room']){
      if(t>=this.next||t<this.next-.2){
         this.next=t+.09
         const straight=room(to)
         if(straight>=enough-(this.found?0:.3))this.found=0
         else{
            const first=Math.sign(this.found)||(this.rate<0?1:-1)
            let best=straight+.35,pick=0
            for(let k=1;k<=5&&best<enough;k++)for(const s of [first,-first]){
               const reach=Math.min(enough,room(to+s*k*.3))
               if(reach-k*.1>best+(s===first?0:.25)){best=reach-k*.1;pick=s*k*.3}
            }
            this.found=pick
         }
      }
      this.lean=damp(this.lean,this.found,6,dt)
      return to+this.lean
   }
   // Less while he has his eyes on somebody. A turn away from him still
   // counts for something.
   private wary(run:Scene,heading:number){
      const {p}=run.hero,x=Math.sin(heading),z=-Math.cos(heading)
      let calm=1
      for(const foe of run.enemies){
         const dx=foe.p.x-p.x,dz=foe.p.z-p.z,d=Math.hypot(dx,dz)
         if(foe.hit>.19||d>5.6||Math.abs(foe.p.y-p.y)>2.6||dx*x+dz*z<d*.3)continue
         calm=Math.min(calm,.15+.85*smooth(3.2,5.6,d))
      }
      return calm
   }
}
