import {V,TAU,clamp,damp,mix,wrap} from '../../src/math'
import {apex,depot,inner,loge,outer,place,sockets,vents,west} from '../stage/depot'
import type {Depot} from './depot'
import type {Aim,Run} from './run'

// Bannamageddon packed everything that was ever made in here. When the clock
// stopped, nobody told him that the shift was over, and he has gone on ever
// since: five cables hold him at his work. He is not angry, he is on duty.
// Each cable that is cut takes away an order and gives back a memory.
//
// Every one of them comes loose in a different way. He drives into a wall; he
// gets his own fist back; he does both while the floor turns and parcels fall;
// he looks for Vooo in the dark; and at last he hangs under the dome himself.
export type Act='wait'|'home'|'turn'|'charge'|'dazed'|'cut'|'fists'|'pack'|'search'|'notice'|'rise'|'hang'
export type Phase='alone'|'arrive'|'before'|'fight'|'fall'|'settle'|'after'|'friend'
export const cables=5
// How wide he is, how far his nose sticks out, and how far his back.
export const body=1.55,nose=2.25,back=1.75
// He bumps into the wall when his middle is this far from the middle.
export const brink=depot.r-nose-.55
// How high he hangs in the end, and how high his deck is above his tracks.
export const hangs=8.6,deck=1.92,deckWide=2.15
const ground=depot.y,centre=new V(depot.x,ground,-depot.n)
const flat=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)
const toward=(a:V,b:V)=>Math.atan2(a.x-b.x,a.z-b.z)
export interface Fist{
   side:1|-1
   state:'on'|'out'|'back'|'home'|'orbit'
   p:V;v:V;age:number;spin:number
}
const plans:Record<number,Act[]>={5:['charge'],4:['fists','fists','charge'],3:['pack','charge','charge'],2:['search'],1:['hang']}
// What one can see of his headlights: how far, and half of how wide.
export const beam={far:12.5,half:.40}

export class Banno{
   readonly p=centre.clone()
   yaw=west
   phase:Phase='alone'
   act:Act='wait'
   age=0
   span=1
   hp:number=cables
   speed=0
   // How far his tracks have run, left and right, for whoever draws them.
   readonly run=[0,0]
   // The line he is going to drive along.
   readonly lane={from:new V(),yaw:0,long:0}
   readonly fists:Fist[]=[1,-1].map(side=>({side:side as 1|-1,state:'on',p:new V(),v:new V(),age:9,spin:0}))
   // When each cable was cut, and when he last ran into something.
   readonly cutAt=Array.from({length:cables},()=>-99)
   impact=-9;noticed=-9;landed=-9;picked=-9
   // How sure he is that there is somebody, and where he is looking.
   doubt=0
   gaze=0
   // Why he is dizzy.
   why:'wall'|'fist'='wall'
   lines=0;saying=0;sentence=0
   story?:'before'|'after'
   readonly inTune=false
   readonly song=true
   private step_=0
   private thrown=0
   private round=0
   // Whether the lights still have to be put out.
   private dusk_=true
   private out=new V()
   private to=new V()
   readonly gift=new V()
   constructor(readonly r:Run,readonly hall:Depot){this.reset()}
   private has(id:string){return this.r.journal.flags.has(id)}
   get mended(){return this.has('mended')}
   get battling(){return this.phase==='fight'}
   get inside(){return this.phase!=='alone'&&this.phase!=='friend'}
   get f(){return clamp(this.age/this.span)}
   // Which cable he is on now, 0 to 4.
   get line(){return Math.min(cables-1,cables-this.hp)}
   get dizzy(){return this.phase==='fight'&&this.act==='dazed'}
   get dark(){return this.phase==='fight'&&this.hp===2&&(this.act!=='cut'||this.age>1.1)}
   get aloft(){return this.p.y>ground+.3}
   get high(){return this.phase==='fight'&&(this.act==='hang'||this.act==='rise')}
   get dir(){return this.out.set(Math.sin(this.yaw),0,Math.cos(this.yaw))}
   // Where the cables go in: at the back, low enough for a sword.
   plug(out=new V()){return out.set(this.p.x-Math.sin(this.yaw)*back,this.p.y+1.45,this.p.z-Math.cos(this.yaw)*back)}
   shoulder(side:number,out=new V()){const s=Math.sin(this.yaw),c=Math.cos(this.yaw);return out.set(this.p.x+c*side*1.5+s*.35,this.p.y+2.35,this.p.z-s*side*1.5+c*.35)}
   // Where the cable comes from.
   socket(i:number,out=new V()){const o=sockets[i];return o?out.set(o.x,o.y,-o.n):out.set(depot.x,apex.y,-depot.n)}
   reset(){
      this.story=undefined
      this.phase=this.mended?'friend':'alone'
      // A cable that has been cut stays cut, however often one has to come back.
      if(this.mended)this.hp=0
      this.act='wait';this.age=0;this.span=1;this.speed=0;this.step_=this.thrown=0;this.doubt=0;this.gaze=0
      this.impact=this.noticed=this.landed=this.picked=-9
      this.p.copy(centre)
      this.yaw=Math.atan2(-1,0)
      for(const f of this.fists){f.state='on';f.age=9}
      this.hang()
      const g=place(west+.42,4.6);this.gift.set(g.x,ground,-g.n)
   }
   private hang(){for(const f of this.fists)if(f.state==='on')this.shoulder(f.side,f.p)}
   change(phase:Phase,seconds=1){this.phase=phase;this.age=0;this.span=seconds}
   // For whoever wants to see one of them on its own.
   go_(act:Act,seconds=9){this.change('fight');this.go(act,seconds)}
   private go(act:Act,seconds:number){this.act=act;this.age=0;this.span=seconds}
   // -------------------------------------------------------------- the talk
   talk(key:'before'|'after'){
      const {r}=this,h=r.hero
      this.change(key)
      this.lines=this.saying=this.sentence=0
      this.story=key
      this.yaw=toward(h.p,this.p)
      r.chapter=r.sayFor=0
      h.pace=h.spin=h.stride=0;h.guard=false
      h.yaw=this.yaw+Math.PI
      h.v.setScalar(0);h.push.setScalar(0)
   }
   proceed(){
      const {r}=this
      this.story=undefined
      if(this.phase==='before')this.begin()
      else if(this.phase==='after'){
         r.journal.flags.add('memory');r.dirty=true
         this.change('friend')
         r.speak('A Heart Container! He has kept it warm all the time.',4)
         r.trail.guide=this.gift
      }
   }
   begin(){
      const {r}=this,again=this.has('foughtBanno')
      this.change('fight');this.step_=0
      r.cue('bossWake',this.p)
      r.speak(again?this.hp<cables?'He has only '+['no','one cable','two cables','three cables','four cables'][this.hp]+' left. On we go!':'Again! Let him drive into the wall.':'Five cables hold him! Let him run into the wall, and then cut the one that glows.',5.2)
      r.journal.flags.add('foughtBanno')
      this.start()
   }
   // The first thing he does with this cable.
   private start(){
      this.step_=0;this.thrown=0
      if(this.hp===1)this.go('rise',3)
      else if(this.hp===2){if(this.dusk_)this.hall.night(true);this.dusk_=true;this.go('search',99);this.round=Math.atan2(this.p.x-centre.x,centre.z-this.p.z);this.doubt=0}
      else this.go('home',2)
   }
   private next(){
      const plan=plans[this.hp],act=plan[this.step_++%plan.length],{r}=this
      if(act==='charge'){this.go('turn',this.hp>4?1.55:this.hp>3?1.3:1.1);r.cue('zoomRev',this.p)}
      else if(act==='fists'){this.go('fists',4);this.thrown=0;r.cue('bossAttack',this.p)}
      else if(act==='pack'){this.go('pack',2.5);r.cue('bossAttack',this.p);r.trail.once('pack','He wants to pack us! Away from the shadows, or hold the shield up.',4.4)}
      else this.start()
   }
   // ------------------------------------------------------------- the cables
   get open(){
      if(this.phase!=='fight')return false
      const {act}=this
      return act==='dazed'||act==='charge'||act==='search'||act==='hang'
   }
   cut(from:V){
      const {r}=this
      if(!this.open)return
      const i=this.line
      this.cutAt[i]=r.t;this.hp--
      r.cue('slip',from);r.cue('swing',from);r.cue('bossHit',this.p,undefined,i)
      r.hero.immune=Math.max(r.hero.immune,1.5)
      this.recall()
      this.hall.gave=false
      if(!this.hp){this.defeat();return}
      this.go('cut',this.hp===1?2.2:2.8);this.speed=0
      r.speak([,'It is morning! And there is only the thick one left, up there.','“My belt… it goes round and round. Like in the song.”','“This fist was for kneading dough.”','“Order one… is… cancelled?” One cable less!'][this.hp] as string,4)
      if(this.hp===1)this.hall.night(false)
      if(this.hp===2)this.dusk_=false
   }
   private recall(){for(const f of this.fists)if(f.state!=='on')f.state='home'}
   private defeat(){
      const {r}=this
      r.journal.flags.add('mended');r.dirty=true
      this.change('fall',4.6)
      r.cue('bossDefeat',this.p)
      this.hall.fall();this.hall.crash()
   }
   daze(why:'wall'|'fist',seconds:number){
      const {r}=this
      this.why=why;this.speed=0;this.go('dazed',seconds)
      r.trail.once('glows','He is dizzy! Get close to the cable that glows on his back. [shoot]!',4)
   }
   // ------------------------------------------------------- what he does then
   private face(yaw:number,most:number,dt:number){const d=wrap(yaw-this.yaw),s=clamp(d*5,-most,most)*dt;this.yaw+=Math.abs(s)>Math.abs(d)?d:s;this.run[0]+=s*1.2;this.run[1]-=s*1.2;return Math.abs(d)}
   private drive(v:number,dt:number){
      const {p}=this
      p.x+=Math.sin(this.yaw)*v*dt;p.z+=Math.cos(this.yaw)*v*dt;this.run[0]+=v*dt;this.run[1]+=v*dt
      const d=flat(p,centre)
      if(d>brink){p.x=centre.x+(p.x-centre.x)/d*brink;p.z=centre.z+(p.z-centre.z)/d*brink;return true}
      return false
   }
   private aim(){
      // From here straight on, until his nose is at the wall.
      const {lane,p}=this,x=p.x-centre.x,z=p.z-centre.z,s=Math.sin(this.yaw),c=Math.cos(this.yaw),b=x*s+z*c
      lane.from.copy(p);lane.yaw=this.yaw;lane.long=-b+Math.sqrt(Math.max(0,b*b-(x*x+z*z)+brink*brink))
      return lane.long
   }
   private touches(pad:number){const {p}=this.r.hero;return flat(p,this.p)<body+pad&&p.y<this.p.y+3.4&&p.y>this.p.y-1.2}
   private bump(){
      const {r}=this,h=r.hero
      if(!this.touches(.25)||h.immune>0)return
      // He is much too heavy to be stopped. A shield saves the heart, but not
      // the trousers.
      if(h.guard){
         r.cue('block',h.p);h.immune=1;h.stun=Math.max(h.stun,.34)
         h.push.copy(h.p).sub(this.p).setY(0).normalize().multiplyScalar(9.5)
      }else r.hurt(this.p,false,9)
   }
   private acts(dt:number){
      const {r}=this,h=r.hero,{act}=this,at=toward(h.p,this.p)
      if(act==='wait'){this.face(at,1.8,dt);if(this.age>=this.span)this.next()}
      else if(act==='home'){
         // Backwards, away from the wall, and then a look round.
         const d=flat(this.p,centre),want=toward(centre,this.p),off=wrap(want-this.yaw)
         if(d>7.6&&this.age<3.4){
            if(Math.abs(off)>Math.PI*.62){this.face(want+Math.PI,1.2,dt);this.drive(-4.6*clamp(this.age*2),dt)}
            else if(this.face(want,2.4,dt)<.5)this.drive(4.6*clamp(this.age*2),dt)
         }else this.go('wait',this.hp>3?.75:.45)
      }else if(act==='turn'){
         if(this.f<.68){this.face(at,this.hp>4?2.4:3.1,dt);this.aim()}
         else if(this.age-dt<.68*this.span){
            r.cue('zoomGo',this.p)
            if(this.aim()<6.5&&this.p.distanceTo(centre)>4){this.go('home',1);return}
            r.trail.once('lane','Here he comes! Out of his way, to the side!',3)
         }
         if(this.age>=this.span){this.go('charge',9);this.speed=3}
      }else if(act==='charge'){
         this.speed=Math.min(this.hp>4?12:14,this.speed+22*dt)
         this.hall.smash(this.p,body+.55)
         this.bump()
         if(this.drive(this.speed,dt)){
            this.impact=r.t
            r.cue('bossLand',this.p);r.cue('explode',this.p)
            this.daze('wall',this.hp>4?4.2:this.hp===2?3:3.5)
         }
      }else if(act==='dazed'){
         if(this.age>=this.span){if(this.hp===2)this.start();else this.go('home',2);r.cue('zoomRev',this.p)}
      }else if(act==='cut'){
         if(this.age>=this.span)this.start()
         if(this.hp===2&&this.age>=1.1&&this.age-dt<1.1){this.hall.night(true);r.trail.once('dark','He has switched to the night shift! Do not let his lights find us. Round behind him!',5.6)}
      }else if(act==='fists'){
         if(this.fists.every(f=>f.state==='on')||this.thrown<2)this.face(at,2.6,dt)
         const when=[1.0,2.15][this.thrown]
         if(this.thrown<2&&this.age>=when)this.hurl(this.thrown++)
         if(this.thrown>1&&this.age>2.6&&this.fists.every(f=>f.state==='on'))this.go('wait',.5)
      }else if(act==='pack'){
         this.face(at,1.4,dt)
         for(const [k,t] of [.45,.85,1.25,1.65].entries())if(this.age>=t&&this.age-dt<t)this.hall.rain(k)
         if(this.age>=this.span)this.next()
      }else if(act==='search')this.search(dt)
      else if(act==='notice'){
         this.face(at,4.4,dt);this.gaze=damp(this.gaze,0,8,dt)
         if(this.age>=this.span){this.aim();this.go('charge',9);this.speed=4;r.cue('zoomGo',this.p)}
      }else if(act==='rise'){
         const k=clamp(this.age/this.span),to=this.to.copy(centre)
         if(this.age-dt<=0){r.cue('zoomRev',this.p);r.cue('grind',this.p)}
         this.p.x=damp(this.p.x,to.x,2.4,dt);this.p.z=damp(this.p.z,to.z,2.4,dt)
         this.p.y=ground+hangs*k*k*(3-2*k)
         this.yaw+=.5*dt
         if(this.age>=this.span){
            this.go('hang',9);this.p.set(centre.x,ground+hangs,centre.z)
            for(const f of this.fists){f.state='orbit';f.age=0;r.cue('throw',f.p)}
            r.trail.once('hang','The last cable is on his back, up there! Warm air comes out of the grates. Hold [jump]!',6)
         }
      }else if(act==='hang'){
         this.p.y=ground+hangs+.22*Math.sin(this.age*1.1);this.yaw+=.24*dt
         this.p.x=centre.x+.35*Math.sin(this.age*.7);this.p.z=centre.z+.35*Math.cos(this.age*.9)
         if(h.grounded&&h.p.y<ground+1&&Math.floor(this.age/3.6)!==Math.floor((this.age-dt)/3.6))this.hall.rain(0)
      }
   }
   // ---------------------------------------------------------- the fists
   private hurl(k:number){
      const f=this.fists[k],{r}=this,h=r.hero
      f.state='out';f.age=0;this.shoulder(f.side,f.p)
      f.v.copy(h.p).setY(h.p.y+.8).sub(f.p).normalize().multiplyScalar(9.6)
      r.cue('throw',f.p);r.cue('ignite',f.p)
      r.trail.once('fist','A flying fist! Hold up the shield, and he gets it back.',4)
   }
   private fly(dt:number){
      const {r}=this,h=r.hero
      for(const f of this.fists){
         f.age+=dt
         if(f.state==='on'){this.shoulder(f.side,f.p);f.spin=damp(f.spin,0,8,dt);continue}
         if(f.state==='orbit'){
            // Round and round, one low and one high.
            const up=f.side>0,g=this.age*(up?.92:-.74)+(up?0:2),q=up?6.6:9.4,k=clamp(f.age/1.4)
            this.to.set(centre.x+Math.sin(g)*q,ground+(up?11.6+1.3*Math.sin(this.age*.8):7.4+1.6*Math.sin(this.age*.6)),centre.z+Math.cos(g)*q)
            f.p.lerp(this.to,1-Math.exp(-dt*mix(2,14,k)));f.v.set(Math.cos(g),0,-Math.sin(g)).multiplyScalar(up?6:-7);f.spin+=dt*7
         }else if(f.state==='out'){
            // It bends towards him a little, but not for long.
            const goal=this.to.copy(h.p).setY(h.p.y+.8).sub(f.p),l=goal.length()
            if(f.age<1.3&&l>1.2){goal.multiplyScalar(9.6/l);f.v.lerp(goal,1-Math.exp(-dt*1.9)).setLength(9.6)}
            f.p.addScaledVector(f.v,dt);f.p.y=Math.max(ground+.55,f.p.y);f.spin+=dt*9
            if(f.age>2.5||flat(f.p,centre)>depot.r-.8){f.state='home';r.cue('pebbleTink',f.p)}
         }else{
            // Home again, or straight back to the sender.
            const sent=f.state==='back',goal=sent?this.to.copy(this.p).setY(this.p.y+2.2):this.shoulder(f.side,this.to),d=goal.sub(f.p),l=d.length(),s=(sent?17:11)*dt
            f.spin+=dt*(sent?16:5)
            if(l<=s+(sent?1.1:.05)){
               f.state='home'
               if(sent){
                  r.cue('bossLand',f.p);r.cue('pebbleHit',f.p)
                  if(this.act==='fists'||this.act==='wait'||this.act==='home'||this.act==='turn')this.daze('fist',3.6)
               }else{f.state='on';f.age=0;r.cue('uiSelect',f.p)}
            }else f.p.addScaledVector(d,s/l)
         }
         if(f.state!=='out'&&f.state!=='orbit'||h.immune>0&&!h.guard)continue
         const x=f.p.x-h.p.x,z=f.p.z-h.p.z,d=Math.hypot(x,z)
         if(d>(h.guard?1.15:.86)||f.p.y>h.p.y+2.1||f.p.y<h.p.y-.7)continue
         if(h.guard&&x*Math.sin(h.yaw)+z*Math.cos(h.yaw)>.1*d){
            r.cue('block',f.p);h.immune=Math.max(h.immune,.35)
            h.push.set(-x/(d||1),0,-z/(d||1)).multiplyScalar(3)
            if(f.state==='out'){f.state='back';f.age=0;r.trail.once('return','Return to sender!',2)}
         }else if(h.immune<=0){
            r.hurt(f.p)
            if(f.state==='out')f.state='home'
         }
      }
   }
   // --------------------------------------------------------- in the dark
   // He drives his round with two lamps. Whoever is in their light for longer
   // than a blink has been seen, unless there is a parcel in between.
   sees(p:V){
      const x=p.x-this.p.x,z=p.z-this.p.z,d=Math.hypot(x,z)
      if(d>beam.far||d<.1||p.y>this.p.y+3.4||Math.abs(wrap(Math.atan2(x,z)-this.yaw-this.gaze))>beam.half+.5/Math.max(1.5,d))return false
      return !this.hall.hides(this.p,p)
   }
   private search(dt:number){
      const {r}=this,h=r.hero
      this.round-=.30*dt
      const g=this.round,ahead=place(g-.30,8.8),yaw=Math.atan2(ahead.x-this.p.x,-ahead.n-this.p.z)
      this.face(yaw,1.5,dt);this.drive(2.5*clamp(1.2-Math.abs(wrap(yaw-this.yaw))),dt)
      // He may have been driven off his round. Then the round comes to him.
      const own=Math.atan2(this.p.x-centre.x,centre.z-this.p.z);this.round+=wrap(own-this.round)*Math.min(1,dt*1.6)
      this.gaze=.78*Math.sin(this.age*1.15)
      const seen=h.immune<=0&&this.sees(h.p)
      this.doubt=clamp(this.doubt+(seen?dt*(flat(h.p,this.p)<6?3.4:2):-dt*.8))
      if(this.touches(.15)&&h.immune<=0){r.hurt(this.p,false,7);this.doubt=1}
      if(this.doubt>=1){this.go('notice',.95);this.noticed=r.t;this.doubt=0;r.cue('eyeOpen',this.p);r.cue('zoomRev',this.p)}
      if(this.age>24)r.trail.once('sneak','The cable is on his back. Wait until he looks the other way!',4.6)
   }
   // Nobody walks through him.
   private separate(){
      const {r}=this,h=r.hero
      if(this.aloft||h.p.y>this.p.y+3.2)return
      const d=this.to.subVectors(h.p,this.p).setY(0),l=d.length()
      if(l>=body+.05)return
      if(l<.001)d.set(1,0,0)
      d.normalize().multiplyScalar(Math.min(.12,body+.05-l));r.floor.move(h.p,d.x,d.z)
   }
   step(dt:number){
      this.age+=dt
      const {phase,r}=this
      if(phase==='before'||phase==='after'){this.fly(dt);return}
      if(phase==='fight'){this.acts(dt);this.fly(dt);this.separate()}
      else if(phase==='fall'){
         // Down with him, and Vooo on his back.
         const was=this.p.y,k=Math.max(0,this.age-.75)
         this.p.y=Math.max(ground,ground+hangs-6.2*k*k);this.yaw+=.3*dt*Number(this.p.y>ground)
         if(was>ground&&this.p.y<=ground){this.landed=r.t;r.cue('bossLand',this.p);r.cue('shockwave',this.p);r.cue('crumble',this.p)}
         this.fly(dt)
      }else if(phase==='settle'||phase==='friend'){
         this.fly(dt)
         if(phase==='settle'||flat(r.hero.p,this.p)<14)this.face(toward(r.hero.p,this.p),.9,dt)
         this.separate()
      }else if(phase==='arrive')this.fly(dt)
   }
   // ------------------------------------------------------------ what to do
   hint():Aim{
      const {act}=this,at=this.plug(this.to).clone()
      if(this.phase!=='fight')return {at:this.p.clone().setY(this.p.y+2),hint:'Listen to Bannamageddon'}
      if(act==='dazed')return {at,hint:'Cut the glowing cable on his back!'}
      if(this.hp===1)return {at:this.r.hero.p.y>ground+hangs+1?new V(this.p.x,this.p.y+deck+.8,this.p.z):new V(...((o)=>[o.x,o.y+1,-o.n] as const)(vents.slice().sort((a,b)=>Math.hypot(a.x-this.r.hero.p.x,a.n+this.r.hero.p.z)-Math.hypot(b.x-this.r.hero.p.x,b.n+this.r.hero.p.z))[0])),hint:act==='hang'?'Up with the warm air, and onto his back':'Wait until he hangs still'}
      if(this.dark)return {at,hint:'Sneak up behind him, out of his light'}
      if(this.fists.some(f=>f.state==='out'))return {at,hint:'Hold up the shield, and send the fist back'}
      if(act==='pack')return {at,hint:'Away from the shadows of the parcels'}
      return {at,hint:this.hp===4?'Send his fist back, or let him hit the wall':'Let him run into the wall'}
   }
}
void inner;void outer;void loge;void TAU
export {centre}
