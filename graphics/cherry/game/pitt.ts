import {V,TAU,clamp,damp,mix,smooth,wrap} from '../../src/math'
import {about,ball,entry,seat} from '../stage/court'
import {threshold} from '../stage/terraces'
import type {Aim,Run} from './run'
import type {Mark} from './trail'

// Two cherries on one stem, and only one of them has the crown. They fight
// the way they dance: every figure takes a bar of the waltz, and everything
// that hits the ground hits it on ONE.
export type Figure='bow'|'whirl'|'throw'|'rest'|'crouch'|'leap'|'stuck'|'stagger'
type Phase='alone'|'arrive'|'before'|'fight'|'loose'|'recall'|'settle'|'after'|'friend'|'dance'|'finale'
const centre=new V(ball.x,ball.y,-ball.n)
const flat=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)
const toward=(a:V,b:V)=>Math.atan2(a.x-b.x,a.z-b.z)
export const half=.53,arm=2,crownTop=1.36,headTop=1.10
export const dangerRadius=1.9,blast=1.5,aside=1.85
// How long a bar lasts. The last phrase is played faster.
export const barOf=(hp:number)=>hp>1?180/170:180/190
const program:Figure[][]=[[],
   ['whirl','whirl','throw','rest','whirl','crouch','leap','crouch','leap','stuck','stuck'],
   ['whirl','whirl','throw','rest','whirl','whirl','whirl','crouch','leap','stuck','stuck'],
   ['whirl','whirl','throw','rest','whirl','whirl','crouch','leap','stuck'],
   ['bow','whirl','whirl','whirl','bow','whirl','whirl','crouch','leap','stuck']]
export const phrases=4
export interface Cherry{p:V;from:V;to:V;yaw:number;lift:number;squash:number;stride:number}
export interface Turn{pivot:number;a0:number;sweep:number;dir:number;at:V;end:V}
export interface Bomblet{state:'none'|'fly'|'lie'|'back'|'burst';p:V;from:V;to:V;age:number}
// A heart that comes down on a parasol of its own, for whoever needs one.
export interface Drop{alive:boolean;p:V;age:number}

export class Pitt{
   readonly heads:[Cherry,Cherry]
   readonly bombs:Bomblet[]=[0,1,2].map(()=>({state:'none',p:new V(),from:new V(),to:new V(),age:0}))
   readonly drop:Drop={alive:false,p:new V(),age:0}
   readonly target=centre.clone()
   readonly gift=about(entry+.42,3.9,ball.y)
   // The crown: on his head, in the air, or on the floor.
   readonly crown={p:new V(),from:new V(),to:new V(),on:true,age:9,span:1,spin:0}
   readonly p=centre.clone()
   yaw=0
   phase:Phase='alone'
   figure:Figure='bow'
   next?:{figure:Figure;turn?:Turn}
   turn?:Turn
   age=0
   span=1
   hp=phrases
   // Bars since the music began, and where the band is.
   beat=0
   private place=0
   private held=0
   private step_=0
   private heard?:number
   private free=true
   private way=1
   readonly quake=centre.clone()
   private readonly lead=new V()
   impact=-9;wave=-9;phraseAt=-9;bloom=-9;picked=-9;boing=-9;tinked=-9
   // After the crown: what he does, for how long, and how often the wind
   // still means to play with him.
   chase:'gasp'|'run'|'bend'|'crown'='gasp'
   private whisks=0
   lines=0;saying=0;sentence=0
   story?:'before'|'after'
   private out=new V()
   private spot=new V()
   constructor(readonly r:Run){
      const one=():Cherry=>({p:centre.clone(),from:new V(),to:new V(),yaw:0,lift:0,squash:0,stride:0})
      this.heads=[one(),one()]
      this.reset()
   }
   private has(id:string){return this.r.journal.flags.has(id)}
   get song(){return this.has('songGate')}
   get awake(){return this.has('king')}
   get met(){return this.has('metPitt')}
   get inTune(){
      const {journal,hero:{p}}=this.r
      return journal.completed>=5&&Math.abs(p.y-153.5)<2&&Math.hypot(p.x-threshold.x,p.z+threshold.n)<4.4&&-p.z<threshold.n+.4
   }
   get inside(){return !['alone','friend','dance'].includes(this.phase)}
   get battling(){return (this.phase==='fight'||this.phase==='loose'||this.phase==='recall')&&!this.awake}
   get f(){return this.phase==='fight'?this.beat-this.step_:clamp(this.age/this.span)}
   get bar(){return barOf(this.hp||1)}
   get fury(){return phrases-this.hp}
   // A pebble finds the crown when he stands still. Later he holds on to it,
   // until something makes him dizzy.
   get dizzy(){return this.phase==='fight'&&(this.figure==='stuck'||this.figure==='stagger')}
   get loose(){return this.dizzy||this.hp>2&&!this.away}
   private get away(){return this.phase!=='fight'||this.figure==='leap'||this.figure==='whirl'&&this.turn!.pivot===0&&this.f<.72}
   // Nor does he let anybody shoot at him before he has shown a few steps.
   get steady(){return this.phase==='fight'&&this.crown.on&&!this.away&&(this.place>2||this.dizzy)}
   // The band has a clock of its own. While he fights he only drifts towards
   // it; in between he simply comes in when it does.
   hear(phase?:number){this.heard=phase}
   private tempo(dt:number){
      let rate=1
      if(this.heard!==undefined){
         const e=this.heard-this.beat,off=e-Math.round(e)
         if(this.free){this.beat+=off;this.step_=Math.floor(this.beat)}
         else rate+=clamp(off*1.4,-.06,.06)
         this.heard=undefined
      }
      this.beat+=dt/this.bar*rate
   }
   // ------------------------------------------------------------- to places
   private rest(k:number,out:V){
      // In front of the pole, looking at whoever comes up the carpet.
      const a=entry,x=Math.cos(a),z=-Math.sin(a),s=(k*2-1)*half
      return out.set(centre.x+x*2.5+z*s,ball.y,centre.z+z*2.5-x*s)
   }
   reset(){
      this.story=undefined
      this.hp=this.awake?0:phrases
      this.age=0;this.span=1;this.beat=this.place=this.held=this.step_=0;this.heard=undefined;this.free=true;this.way=1
      this.impact=this.wave=this.phraseAt=this.bloom=this.picked=this.boing=this.tinked=-9
      this.phase=this.awake?'friend':'alone';this.figure='bow';this.next=this.turn=undefined
      this.bombs.forEach(b=>{b.state='none'});this.drop.alive=false
      this.crown.on=!this.awake;this.crown.age=9;this.crown.p.copy(seat)
      this.yaw=Math.PI/2+entry
      this.heads.forEach((c,k)=>{this.rest(k,c.p);c.from.copy(c.p);c.to.copy(c.p);c.yaw=this.yaw;c.lift=c.squash=c.stride=0})
      this.middle()
   }
   private middle(){
      const [a,b]=this.heads
      this.p.addVectors(a.p,b.p).multiplyScalar(.5).setY(ball.y)
      if(this.crown.on)this.crown.p.copy(b.p).setY(b.p.y+b.lift+crownTop-.4*b.squash)
   }
   change(phase:Phase,seconds=1){this.phase=phase;this.age=0;this.span=seconds}
   // Somewhere on the floor, and not up against the pole.
   private bound(p:V,far:number,pole=1.35){
      let x=p.x-centre.x,z=p.z-centre.z,d=Math.hypot(x,z)
      if(d<.01){x=Math.cos(entry);z=-Math.sin(entry);d=1}
      const l=clamp(d,pole,far)
      p.set(centre.x+x/d*l,ball.y,centre.z+z/d*l)
      return p
   }
   // -------------------------------------------------------------- the talk
   talk(key:'before'|'after'){
      const {r}=this,h=r.hero
      this.change(key)
      this.lines=this.saying=this.sentence=0
      this.story=key
      this.yaw=toward(h.p,this.p)
      this.settle(1,true)
      r.chapter=r.sayFor=0
      h.pace=h.spin=h.stride=0;h.guard=false
      h.yaw=this.yaw+Math.PI
      h.v.setScalar(0);h.push.setScalar(0)
      r.trail.guide=this.p
   }
   // Also used by Skip. A skipped line is never a skipped encounter.
   proceed(){
      const {r}=this
      this.story=undefined
      if(this.phase==='before')this.begin()
      else if(this.phase==='after'){
         r.journal.flags.add('memory');r.dirty=true
         this.change('friend')
         r.speak('A Heart Container! It was under the crown the whole time.',4)
         r.trail.guide=this.gift
      }
   }
   begin(){
      const {r}=this
      this.change('fight');this.figure='bow';this.place=this.held=0;this.beat=this.step_=0;this.free=true;this.next=this.turn=undefined
      for(const c of this.heads)c.from.copy(c.p)
      this.gather('bow')
      r.cue('bossWake',this.p)
      r.speak(this.has('metPitt')&&r.journal.flags.has('foughtPitt')?'Again! One, two, three...':'One, two, three! When the one with the crown stands still: [shoot]!',4.4)
      r.journal.flags.add('foughtPitt')
   }
   // Side by side, looking at Vooo. Whoever is nearer to a side takes it.
   private sides(mid:V,yaw:number,wide=half){
      const [a,b]=this.heads,x=Math.cos(yaw)*wide,z=-Math.sin(yaw)*wide
      const s=(b.p.x-a.p.x)*x+(b.p.z-a.p.z)*z<0?-1:1
      a.to.set(mid.x-x*s,ball.y,mid.z-z*s);b.to.set(mid.x+x*s,ball.y,mid.z+z*s)
   }
   private settle(k=1,quick=false){
      this.sides(this.p,this.yaw)
      for(const c of this.heads){if(quick){c.p.copy(c.to);c.yaw=this.yaw}else c.p.lerp(c.to,k);c.lift=0}
   }
   private gather(figure:Figure){
      const {hero}=this.r,mid=this.bound(this.spot.copy(this.p),6.6)
      if(figure==='leap')mid.copy(this.target)
      this.yaw=toward(hero.p,mid)
      this.sides(mid,this.yaw)
   }
   // -------------------------------------------------------- the next figure
   private get list(){return program[this.hp]}
   private upcoming():Figure{return this.held>0?this.figure:this.list[this.place%this.list.length]}
   // Where will the two of them stand when this bar is over? From there he
   // picks the turn that takes him closest to Vooo.
   private plan(){
      const figure=this.upcoming();this.next={figure}
      if(figure!=='whirl')return
      const {hero}=this.r,[a,b]=this.heads
      const pivot=this.figure==='whirl'?1-this.turn!.pivot:flat(a.to,hero.p)<flat(b.to,hero.p)?0:1
      const at=this.heads[pivot].to,from=this.heads[1-pivot].to,a0=toward(from,at),bp=toward(centre,at),dp=flat(centre,at)
      let best=Infinity,sweep=0,dir=this.way
      for(const d of [this.way,-this.way])for(const s of [1.1,1.5,1.9,2.3,2.7,Math.PI,3.5]){
         const on=(q:number)=>this.spot.set(at.x+Math.sin(a0+d*q)*arm,ball.y,at.z+Math.cos(a0+d*q)*arm)
         if(flat(on(s*.5),centre)>7.7||flat(on(s*.75),centre)>7.7||flat(on(s),centre)>7.2)continue
         if(dp<arm+.8){
            const room=Math.asin(Math.min(1,.8/Math.max(.8,dp))),rel=(((bp-a0)*d)%TAU+TAU)%TAU
            if(rel<s+room||rel>TAU-room*.6)continue
         }
         const cost=flat(on(s),hero.p)+(d===this.way?0:.8)+.15*Math.abs(s-2.7)
         if(cost<best){best=cost;sweep=s;dir=d}
      }
      this.way=dir
      const end=new V(at.x+Math.sin(a0+dir*sweep)*(sweep?arm:flat(from,at)),ball.y,at.z+Math.cos(a0+dir*sweep)*(sweep?arm:flat(from,at)))
      this.next.turn={pivot,a0,sweep,dir,at:at.clone(),end}
   }
   private enter(){
      const {r}=this,h=r.hero
      if(!this.next)this.plan()
      const {figure,turn}=this.next!
      if(this.held>0)this.held--;else this.place++
      const was=this.figure
      this.next=undefined;this.figure=figure;this.turn=turn;this.free=false
      if(was==='leap'){for(const c of this.heads){c.p.copy(c.to);c.lift=0}this.middle();this.quake.copy(this.p);this.land()}
      for(const c of this.heads){c.from.copy(c.p);c.to.copy(c.p)}
      if(turn){this.heads[1-turn.pivot].to.copy(turn.end);r.cue('swing',this.p)}
      else if(figure==='leap'){this.gather('leap');r.cue('zoomGo',this.p)}
      else if(figure!=='stuck'&&figure!=='stagger')this.gather(figure)
      if(figure==='crouch'){
         this.bound(this.target.copy(h.p),6.8,1.5)
         r.cue('bossAttack',this.p);r.cue('zoomRev',this.p)
      }
      if(figure==='throw')this.thrown=false
      if(figure==='rest'&&this.hp<3&&this.crown.on)r.trail.once('tight','He holds on to it with both hands now. Wait until something makes him dizzy!',4.6)
   }
   private thrown=false
   private hurl(){
      const {r}=this,h=r.hero,a=toward(h.p,this.p),x=Math.cos(a),z=-Math.sin(a),many=this.hp===1?3:2
      this.thrown=true
      for(let i=0;i<many;i++){
         const b=this.bombs[i],s=i===2?0:i?1:-1,from=this.heads[i%2]
         b.from.copy(from.p).setY(from.p.y+1.5);b.p.copy(b.from);b.state='fly';b.age=0
         // One on his left and one on his right, and later one before him.
         b.to.set(h.p.x+x*s*aside-(i===2?Math.sin(a)*aside:0),ball.y,h.p.z+z*s*aside-(i===2?Math.cos(a)*aside:0))
         const d=flat(b.to,centre)
         if(d>7.9)b.to.sub(centre).multiplyScalar(7.9/d).add(centre)
         if(d<.8)b.to.x+=1
         b.to.y=ball.y
      }
      r.cue('throw',this.p)
      r.trail.once('bombs','One left, one right. Stand still between them, or bonk one back at him!',4.4)
   }
   private lob(dt:number){
      const {r}=this,h=r.hero,k=dt/this.bar
      for(const b of this.bombs){
         if(b.state==='none')continue
         b.age+=k
         if(b.state==='fly'){
            const f=clamp(b.age/.66)
            b.p.lerpVectors(b.from,b.to,f).y+=2.6*4*f*(1-f)
            if(f>=1){b.state='lie';b.age=0;r.cue('barrelSpawn',b.p)}
         }else if(b.state==='lie'){
            const x=b.p.x-h.p.x,z=b.p.z-h.p.z,d=Math.hypot(x,z)
            if(h.striking&&d<1.35&&Math.abs(h.p.y-b.p.y)<.9&&x*Math.sin(h.yaw)+z*Math.cos(h.yaw)>.2*d){
               b.state='back';b.age=0;b.from.copy(b.p);r.cue('block',b.p);h.immune=Math.max(h.immune,.4)
               continue
            }
            if(b.age>=1)this.burst(b)
         }else if(b.state==='back'){
            // Return to sender. It takes the crown along.
            const x=this.p.x-b.p.x,z=this.p.z-b.p.z,d=Math.hypot(x,z),s=Math.min(d,12*dt),l=Math.max(.001,d)
            b.p.x+=x/l*s;b.p.z+=z/l*s;b.p.y=damp(b.p.y,ball.y+.9,6,dt)
            if(d<.85){
               this.burst(b,true)
               if(this.phase==='fight'&&this.crown.on)this.knock(b.from)
            }else if(b.age>2.4)this.burst(b,true)
         }else if(b.age>1.2)b.state='none'
      }
   }
   private burst(b:Bomblet,quiet=false){
      const {r}=this,h=r.hero
      b.state='burst';b.age=0
      r.cue('explode',b.p)
      if(quiet||flat(h.p,b.p)>blast||h.p.y>b.p.y+1.5)return
      if(h.guard){r.cue('block',h.p);h.immune=Math.max(h.immune,.5)}else r.hurt(b.p)
   }
   private land(){
      const {r}=this,h=r.hero
      this.impact=this.wave=r.t
      r.cue('bossLand',this.p);r.cue('shockwave',this.p)
      const hit=flat(h.p,this.p)<dangerRadius&&h.p.y<ball.y+.8
      if(hit&&h.guard){r.cue('block',h.p);h.immune=.5}
      else if(hit)r.hurt(this.p)
      if(this.figure==='stuck')r.trail.once('dizzy','He is dizzy! Knock that crown off: [shoot]!',3.4)
   }
   // The shock runs out over the floor, and takes along whoever stands on it.
   private ripple(){
      const {r}=this,h=r.hero,age=r.t-this.wave
      if(age<.05||age>1.15||!h.grounded||h.immune>0||Math.abs(h.p.y-ball.y)>.3)return
      if(Math.abs(flat(h.p,this.quake)-(.9+5.2*age))>.27)return
      if(h.guard){r.cue('block',h.p);h.immune=.5}
      else r.hurt(this.quake)
   }
   // -------------------------------------------------------------- the crown
   // Is it in sight from here? The other one may stand in the way, and so may
   // the pole.
   seen(eye:V){
      const to=this.crown.p,x=to.x-eye.x,z=to.z-eye.z,l=x*x+z*z
      if(l<1.2)return false
      const other=this.heads[0].p
      for(const [q,r,top] of [[other,.5,other.y+1.25],[centre,.22,99]] as const){
         const f=clamp(((q.x-eye.x)*x+(q.z-eye.z)*z)/l),d=Math.hypot(q.x-eye.x-x*f,q.z-eye.z-z*f)
         if(d<r&&f<.97&&mix(eye.y,to.y,f)<top)return false
      }
      return true
   }
   marks(list:Mark[]){
      if(!this.steady)return
      this.spot.copy(this.r.hero.p).y+=1.18
      const open=this.loose
      if(this.seen(this.spot))list.push({id:'crown',at:this.crown.p,live:true,wide:true,hit:at=>this.pebble(at,open)})
   }
   private pebble(at:V,open:boolean){
      const {r}=this
      if(this.phase!=='fight'||!this.crown.on)return
      if(!open||this.figure==='leap'){
         this.tinked=r.t
         r.cue('pebbleTink',at)
         r.trail.once('grip','He holds it tight! He only lets go when he is dizzy: after his big leap, or a good bonk.',5)
         return
      }
      r.cue('pebbleHit',at)
      this.knock(r.hero.p)
   }
   // Off it goes, away from Vooo, and the king after it.
   private knock(from:V){
      const {r}=this,c=this.crown
      this.change('loose');this.chase='gasp';this.span=.55
      this.next=this.turn=undefined;this.held=0;this.free=true
      this.whisks=2;this.lead.copy(this.p)
      c.on=false
      this.fling(from,3.5)
      r.cue('bellRing',c.p);r.cue('bossAttack',this.p)
      r.trail.once('chase','There goes the crown! Now jump on them, before he has it back!',4)
   }
   private fling(from:V,far:number){
      const {r}=this,c=this.crown,a0=toward(c.p,from)
      let best=Infinity
      for(let i=0;i<12;i++){
         const a=a0+(i%2?1:-1)*Math.ceil(i/2)*.52,q=this.out.set(this.p.x+Math.sin(a)*far,ball.y,this.p.z+Math.cos(a)*far),d=flat(q,centre)
         // How near the pole is to the way there.
         const x=q.x-this.p.x,z=q.z-this.p.z,f=clamp(((centre.x-this.p.x)*x+(centre.z-this.p.z)*z)/(far*far)),near=Math.hypot(centre.x-this.p.x-x*f,centre.z-this.p.z-z*f)
         const cost=Math.max(0,d-6.2)*4+Math.max(0,1.5-near)*3+Math.abs(wrap(a-a0))*.35+Math.max(0,2-flat(q,r.hero.p))*.8
         if(cost<best){best=cost;c.to.copy(q)}
      }
      const d=flat(c.to,centre)
      if(d>6.6)c.to.sub(centre).multiplyScalar(6.6/d).add(centre)
      c.to.y=ball.y+.12
      c.from.copy(c.p);c.age=0;c.span=.62
   }
   private fly(dt:number){
      const c=this.crown
      if(c.on)return
      c.age+=dt
      const f=clamp(c.age/c.span)
      c.p.lerpVectors(c.from,c.to,f).y+=1.7*4*f*(1-f)
      c.spin+=dt*(f<1?13:Math.max(0,4-(c.age-c.span)*6))
   }
   private hunt(dt:number){
      const {r}=this,c=this.crown,[a,b]=this.heads
      const run=(speed:number)=>{
         const mid=this.lead,x=c.to.x-mid.x,z=c.to.z-mid.z,d=Math.hypot(x,z),s=Math.min(d,speed*dt),fx=mid.x,fz=mid.z
         mid.x+=x/Math.max(.01,d)*s;mid.z+=z/Math.max(.01,d)*s
         // Round the pole, not through it.
         const q=flat(mid,centre)
         if(q<1.2){const tx=-(mid.z-centre.z)/q,tz=(mid.x-centre.x)/q,k=tx*x+tz*z<0?-1:1;mid.x+=tx*k*speed*dt;mid.z+=tz*k*speed*dt;this.bound(mid,8,1.2)}
         this.yaw+=clamp(wrap(Math.atan2(mid.x-fx,mid.z-fz)-this.yaw),-11*dt,11*dt)
         this.sides(mid,this.yaw,.46)
         for(const o of [a,b]){const l=flat(o.p,o.to);o.p.lerp(o.to,1-Math.exp(-dt*16));o.stride+=l*(1-Math.exp(-dt*16))*3.4;o.lift=.10*Math.abs(Math.sin(o.stride*1.6+Number(o===b)))}
         return d
      }
      if(this.chase==='gasp'){for(const o of [a,b]){o.lift=.35*Math.sin(Math.PI*clamp(this.age/.3));o.squash=0}if(this.age>=this.span){this.chase='run';this.age=0}}
      else if(this.chase==='run'){if(run(3.3)<.72&&c.age>c.span){this.chase='bend';this.age=0;this.span=.55}else if(this.age>5){this.chase='bend';this.age=0;this.span=.3}}
      else if(this.chase==='bend'){
         for(const o of [a,b]){o.lift=0;o.squash=.30*smooth(0,.3,this.age/this.span)}
         if(this.age<this.span)return
         for(const o of [a,b])o.squash=0
         if(this.whisks>0){
            this.whisks--;this.chase='gasp';this.age=0;this.span=.28
            this.fling(r.hero.p,2.7);r.cue('swing',c.p)
            r.trail.once('whisk','The wind is on our side!',2.2)
         }else{this.chase='crown';this.age=0;this.span=.5;c.on=true;r.cue('bellRing',c.p)}
      }else if(this.age>=this.span)this.resume()
   }
   private resume(){
      this.change('fight');this.figure='rest';this.place=0;this.next=this.turn=undefined;this.free=true
      // Never so late in a bar that the next one comes as a surprise.
      this.step_=Math.floor(this.beat);this.held=this.beat-this.step_>.6?1:0;for(const c of this.heads){c.from.copy(c.p);c.squash=0}
      this.gather('rest')
   }
   // --------------------------------------------------------------- the bops
   private bops(){
      const {r}=this,h=r.hero
      if(h.grounded||h.v.y>0)return false
      for(const c of this.heads){
         const top=c.p.y+c.lift+headTop-.5*c.squash
         if(h.last.y<top-.22||h.p.y>top+.05||flat(h.p,c.p)>.80)continue
         if(this.phase==='loose'){this.remember(c);return true}
         if(this.phase==='recall')continue
         // As long as he is the king, one only bounces off.
         h.leap('boing',8.6);h.immune=Math.max(h.immune,.35)
         this.out.subVectors(h.p,c.p).setY(0);if(this.out.lengthSq()<.01)this.out.subVectors(h.p,centre).setY(0)
         h.push.copy(this.out.normalize()).multiplyScalar(4)
         this.boing=r.t;c.squash=.35
         r.cue('boing',c.p)
         r.trail.once('bounce','Boing! As long as he wears the crown, we only bounce off.',3.6)
         return true
      }
      return false
   }
   private remember(c:Cherry){
      const {r}=this,h=r.hero
      this.hp--
      this.phraseAt=r.t
      r.cue('bossHit',c.p,undefined,phrases-1-this.hp)
      h.leap('stomp',9.16);h.immune=1.25
      // Thrown towards the middle, and never against the pole.
      const out=this.out.subVectors(centre,this.p).setY(0),d=out.length()
      if(d<2.6)out.subVectors(h.p,centre).setY(0)
      if(out.lengthSq()<.01)out.set(1,0,0)
      h.push.copy(out.normalize()).multiplyScalar(4.4)
      this.bombs.forEach(b=>{if(b.state!=='burst')b.state='none'});this.free=true
      this.crown.from.copy(this.crown.p);this.crown.age=0;this.crown.span=1.05
      this.crown.to.copy(this.heads[1].p).setY(ball.y+crownTop)
      if(this.hp){
         this.change('recall',1.5)
         r.speak(['','Only the very last note is missing!','Two phrases. He is humming along!','He remembers how it begins!'][this.hp],2.6)
         if(this.hp<3&&r.journal.hearts<r.journal.maxHearts&&!this.drop.alive){
            this.drop.alive=true;this.drop.age=0
            this.bound(this.drop.p.copy(h.p).lerp(centre,.6),5,2.4).y=ball.y+8.4
         }
      }else{
         r.journal.flags.add('king');r.dirty=true
         this.bloom=r.t
         this.change('settle',3)
         r.cue('bossDefeat',this.p)
         r.speak('Listen! They are both humming it. The whole tune!',3)
         // One last time the wind takes the crown, and puts it where it belongs.
         this.crown.to.copy(seat);this.crown.span=2.2
      }
   }
   private float(dt:number){
      const {r,drop:o}=this,h=r.hero,j=r.journal
      if(!o.alive)return
      o.age+=dt
      if(o.p.y>ball.y+.45)o.p.y=Math.max(ball.y+.45,o.p.y-1.5*dt)
      if(o.age>26||j.hearts>=j.maxHearts&&o.age>9){o.alive=false;return}
      if(flat(h.p,o.p)>.95||h.p.y>o.p.y+.6||h.p.y+1.6<o.p.y)return
      o.alive=false
      j.hearts=Math.min(j.maxHearts,j.hearts+1);r.dirty=true
      r.cue('heart',o.p)
   }
   private separate(){
      const {r}=this,h=r.hero
      for(const c of this.heads){
         if(h.p.y>c.p.y+c.lift+headTop-.24||h.p.y+1.4<c.p.y+c.lift)continue
         const d=this.out.subVectors(h.p,c.p).setY(0),l=d.length()
         if(l>=.68)continue
         if(l<.001)d.set(1,0,0)
         d.normalize().multiplyScalar(Math.min(.09,.68-l))
         r.floor.move(h.p,d.x,d.z)
      }
   }
   // ---------------------------------------------------------- bar after bar
   private figures(dt:number){
      const {r}=this,h=r.hero,[a,b]=this.heads
      if(Math.floor(this.beat)>this.step_){this.step_=Math.floor(this.beat);this.enter()}
      const {f,figure,turn}=this
      if(f>.45&&!this.next)this.plan()
      if(figure==='throw'&&f>.34&&!this.thrown)this.hurl()
      const face=(c:Cherry,to:number,k=9)=>{c.yaw+=clamp(wrap(to-c.yaw),-k*dt,k*dt)}
      if(turn){
         const fix=this.heads[turn.pivot],go=this.heads[1-turn.pivot],e=smooth(.04,.66,f),was=this.out.copy(go.p)
         const l=mix(flat(go.from,turn.at),turn.sweep?arm:flat(go.from,turn.at),smooth(0,.36,f)),q=turn.a0+turn.dir*turn.sweep*e
         go.p.set(turn.at.x+Math.sin(q)*l,ball.y,turn.at.z+Math.cos(q)*l)
         go.lift=.30*Math.sin(Math.PI*clamp((f-.04)/.62));go.stride+=flat(was,go.p)*2.2
         fix.p.copy(turn.at);fix.lift=0
         fix.squash=.10*Math.sin(Math.PI*clamp(f/.5))
         go.squash=.16*smooth(.62,.68,f)*smooth(.88,.72,f)
         // They look at each other as they go round, and then at him.
         const done=f>.70,to=toward(go.p,fix.p)
         face(fix,done?toward(h.p,fix.p):to,done?8:16);face(go,done?toward(h.p,go.p):to+turn.dir*1.2,done?8:16)
         this.yaw=toward(h.p,this.p)
         this.sweepAt(go,f)
      }else{
         const k=figure==='leap'?f:smooth(0,.42,f),leap=figure==='leap'
         for(const c of [a,b]){
            const l=flat(c.from,c.to)
            c.p.lerpVectors(c.from,c.to,k).setY(ball.y)
            c.lift=leap?3.3*4*f*(1-f):l>.1?.24*Math.sin(Math.PI*clamp(f/.42)):0
            if(l>.1&&f<.42)c.stride+=dt*9
            c.squash=figure==='crouch'?.34*smooth(.1,.8,f):figure==='bow'?.16*Math.sin(Math.PI*clamp((f-.3)/.5)):figure==='stuck'?.42*Math.exp(-f*5)+.05:figure==='throw'?.12*Math.sin(Math.PI*clamp(f/.34)):leap?-.10*Math.sin(Math.PI*f):damp(c.squash,0,9,dt)
         }
         if(figure!=='stuck'&&figure!=='stagger'){if(!leap)this.yaw+=clamp(wrap(toward(h.p,this.p)-this.yaw),-dt*3,dt*3);face(a,this.yaw);face(b,this.yaw)}
      }
   }
   // Whoever swings round has weight. The shield stops him, and a bonk at the
   // right moment throws both of them out of step.
   private sweepAt(go:Cherry,f:number){
      const {r}=this,h=r.hero
      if(!this.turn!.sweep||f<.06||f>.70||flat(h.p,go.p)>(h.guard?.92:.68)||h.p.y>go.p.y+go.lift+headTop-.3)return
      const front=(go.p.x-h.p.x)*Math.sin(h.yaw)+(go.p.z-h.p.z)*Math.cos(h.yaw)
      if(h.guard&&front>0){
         if(h.striking){
            r.cue('block',h.p);r.cue('bossLand',go.p)
            this.stagger();h.immune=Math.max(h.immune,.6)
            return
         }
         if(h.immune>0)return
         h.push.subVectors(h.p,go.p).setY(0).normalize().multiplyScalar(5);h.immune=.5
         r.cue('block',h.p)
      }else r.hurt(go.p)
   }
   private stagger(){
      const {r}=this
      this.figure='stagger';this.turn=this.next=undefined;this.held=1
      for(const c of this.heads){c.from.copy(c.p);c.to.copy(c.p);c.lift=0}
      r.trail.once('parry','What a bonk! They are out of step. The crown, quick: [shoot]!',3.6)
   }
   // One tick, for as long as there is a king.
   step(dt:number){
      const {r}=this,h=r.hero
      this.age+=dt
      const {phase}=this
      if(phase==='before'||phase==='after')return
      this.fly(dt)
      if(this.battling)this.tempo(dt)
      if(this.battling||phase==='settle'){this.lob(dt);this.float(dt)}
      if(phase==='fight'){
         this.figures(dt);this.ripple()
         if(!this.bops())this.separate()
      }else if(phase==='loose'){
         this.hunt(dt)
         const face=this.yaw
         for(const c of this.heads)c.yaw+=clamp(wrap(face-c.yaw),-12*dt,12*dt)
         if(!this.bops())this.separate()
      }else if(phase==='recall'){
         const f=this.f
         for(const [k,c] of this.heads.entries()){c.squash=.55*Math.exp(-this.age*5)*Math.cos(this.age*13);c.lift=f>.55?.34*Math.abs(Math.sin((f-.55)/.45*TAU*.75+k*.4)):0}
         if(!this.crown.on&&this.crown.age>=this.crown.span){this.crown.on=true;r.cue('bellRing',this.crown.p)}
         if(f>=1&&!this.crown.on)this.crown.on=true
         if(f>=1&&h.p.y<ball.y+1.5)this.resume()
      }else if(phase==='settle'){
         for(const [k,c] of this.heads.entries()){
            c.squash=.5*Math.exp(-this.age*4)*Math.cos(this.age*12)
            const goal=this.rest(k,this.out),l=flat(goal,c.p),s=this.age<.9?0:Math.min(l,dt*3)
            if(l>.02&&s>0){
               const a=toward(goal,c.p);c.p.x+=Math.sin(a)*s;c.p.z+=Math.cos(a)*s;c.stride+=s*3.1;c.lift=.10*Math.abs(Math.sin(c.stride*1.6+k));c.yaw+=clamp(wrap(a-c.yaw),-9*dt,9*dt)
               // Not through the pole either.
               if(flat(c.p,centre)<.9){c.p.x+=Math.cos(a)*s;c.p.z-=Math.sin(a)*s;this.bound(c.p,8,.9)}
            }else{c.lift=0;c.yaw+=clamp(wrap(toward(h.p,c.p)-c.yaw),-5*dt,5*dt)}
         }
         this.separate()
      }
      this.middle()
   }
   // ------------------------------------------------------------ what to do
   hint():Aim{
      if(this.phase==='loose')return {at:this.p,hint:'Jump on the king, quick!'}
      if(this.figure==='crouch'||this.figure==='leap')return {at:this.p,hint:'Out of the circle, or hold the shield up!'}
      if(this.bombs.some(b=>b.state==='fly'||b.state==='lie'))return {at:this.p,hint:'Stand between the bombs, or bonk one back'}
      if(this.hp>2)return {at:this.p,hint:'Shoot the crown when he stands still'}
      return {at:this.p,hint:this.dizzy?'He is dizzy! Shoot the crown':'Make him dizzy, then shoot the crown'}
   }
}
export {centre}
