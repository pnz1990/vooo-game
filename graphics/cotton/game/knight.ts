import {Guardian} from '../../src/gameplay/guardian'
import type {Aim} from '../../src/gameplay/errands'
import type {Cut} from '../../src/gameplay/blade'
import type {Mark} from '../../src/gameplay/parts'
import {V,TAU,clamp,damp,smooth,wrap} from '../../src/math'
import {shore,stage} from '../stage/land'
import type {Run} from './run'

// Sir Floofalot stands on the round thing in the lake and lets nobody pass, and he has forgotten why. He is made of floss
// and armour, he has not slept for a hundred years, and he cannot help it: between two attacks he turns on his toes.
export type Figure='watch'|'before'|'bow'|'dance'|'fog'|'aim'|'charge'|'turn'|'stuck'|'reel'|'settle'|'after'|'friend'
type Own=Exclude<Figure,'before'|'after'|'friend'>
export const phrases=6,high=.62,rim=stage.r-1.15,lance=2.95,swift=13.5
const program:Record<number,readonly Own[]>={
   6:['bow','aim','charge','stuck'],
   5:['dance','aim','charge','stuck'],
   4:['dance','aim','charge','turn','aim','charge','stuck'],
   3:['fog','aim','charge','stuck','dance'],
   2:['dance','fog','aim','charge','turn','aim','charge','stuck'],
   1:['dance','aim','charge','turn','aim','charge','turn','aim','charge','stuck']
}
const centre=new V(stage.x,0,-stage.n),flat=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z),toward=(a:V,b:V)=>Math.atan2(a.x-b.x,a.z-b.z)
export class Knight extends Guardian<Run,Own>{
   readonly p=centre.clone()
   readonly gift=centre.clone()
   yaw=0
   /** How far the round thing has come up out of the lake, 0 to 1. */
   up=0
   /** The way he will charge, and where he will be then. */
   readonly from=centre.clone()
   readonly goal=centre.clone()
   /** Where the fog lies, and in which heap of it he is. */
   readonly heaps:V[]=Array.from({length:4},()=>centre.clone())
   den=0
   /** 1 when nobody can see him. */
   hidden=0
   tink=-9;stride=0;yawn=0
   /** He has remembered what he is. */
   dancing=false
   private place=0
   private spun=0
   private told=new Set<string>()
   private readonly line=new V()
   constructor(r:Run){super(r,'watch',{id:'floofalot',phrases,reward:'A Heart Container! He has been standing on it all the time.',immune:1.2});this.reset()}
   get top(){return -2.7+(high+2.7)*this.up}
   /** Is he by the lake with its song, and is the lake waiting for it? */
   get inTune(){const {r}=this,{p}=r.hero;return !this.song&&!!r.great?.all&&r.journal.flags.has('lullaby')&&shore(p.x,-p.z)<9}
   get battling(){return !['watch','before','after','friend'].includes(this.phase)&&!this.awake}
   get open(){return this.phase==='stuck'}
   /** The far side of the stage from him. */
   get aside(){const a=toward(centre,this.p);return centre.clone().add(new V(Math.sin(a)*3.4,high+.08,Math.cos(a)*3.4))}
   get level(){return this.battling?phrases-this.hp:0}
   private get list(){return program[Math.max(1,this.hp)]}
   reset(){
      this.resetMemory();this.phase=this.awake?'friend':'watch';this.up=this.song?1:0;this.place=0;this.hidden=0;this.spun=0;this.yawn=0
      this.p.copy(centre).setY(this.top);if(this.awake)this.p.x-=2.6;this.yaw=0;this.tink=-9;this.gift.copy(centre).setY(high)
      if(this.r.journal.flags.has('container')&&!this.r.journal.flags.has('home'))this.picked=this.r.t
   }
   rouse(){this.up=0;this.p.copy(centre).setY(this.top)}
   private once(id:string,text:string,time=3.4){if(this.told.has(id))return;this.told.add(id);this.r.speak(text,time)}
   protected begin(){
      this.r.journal.flags.add('met:floofalot');this.r.dirty=true;this.place=-1;this.r.cue('bossWake',this.p);this.next()
      this.once('begin','When he runs, run to the side! His lance gets stuck, and he cannot let go of it.',4.6)
   }
   private next(){
      this.place=(this.place+1)%this.list.length;const what=this.list[this.place],quick=this.hp<3
      this.change(what,{bow:1.5,dance:quick?3.1:3.7,fog:3.6,aim:quick?.82:1.08,charge:9,turn:.55,stuck:quick?3.1:3.7,reel:1.3,settle:2.6,watch:1}[what])
      if(what==='aim')this.r.cue('uiMove',this.p)
      if(what==='fog'){
         const a0=toward(this.r.hero.p,centre)+Math.PI;this.heaps.forEach((q,i)=>{const a=a0+(i-1.5)*.95;q.set(centre.x+Math.sin(a)*(rim-2.0),high,centre.z+Math.cos(a)*(rim-2.0))})
         this.den=Math.floor((this.r.t*7.3)%4);this.from.copy(this.p);this.r.cue('slip',this.p);this.once('fog','He has gone into the fog! In which heap is somebody yawning? Go and look!',3.6)
      }
      if(what==='dance'){this.spun=0;this.once('dance','He is dancing? Jump over the lance when it comes round!',3)}
      if(what==='stuck'){this.r.cue('block',this.p);this.once('stuck','It is stuck! Now! On his helmet, or with whatever you like!',3)}
   }
   /** From here on he goes straight, and no longer looks where Vooo is. */
   private commit(){
      const {hero:h}=this.r;this.from.copy(this.p);this.line.subVectors(h.p,this.p).setY(0);if(this.line.lengthSq()<.01)this.line.set(Math.sin(this.yaw),0,Math.cos(this.yaw));this.line.normalize()
      // As far as the rim goes in that direction.
      const x=this.p.x-centre.x,z=this.p.z-centre.z,b=x*this.line.x+z*this.line.z,c=x*x+z*z-rim*rim,far=-b+Math.sqrt(Math.max(0,b*b-c));this.goal.copy(this.p).addScaledVector(this.line,Math.max(1,far))
   }
   private wound_(){
      const {r}=this,h=r.hero;if(h.immune>0||r.down>0)return
      if(h.guard&&Math.abs(wrap(toward(this.p,h.p)-h.yaw))<1.15){
         r.cue('block',h.p);h.immune=.5;h.push.copy(h.p).sub(this.p).setY(0).normalize().multiplyScalar(5.5);this.once('shield','The shield holds! But he is stronger than we are.',2.6);return
      }
      r.hurt(this.p)
   }
   /** Did somebody get him? From above, with the sword, or from afar. */
   private struck(at:V,stomp:boolean){
      const {r}=this,h=r.hero
      if(!this.open||this.awake)return false
      const v=h.v.clone(),{hops}=h;if(!this.regain(at))return false
      if(!stomp){h.v.copy(v);h.hops=hops}else h.push.copy(h.p).sub(this.p).setY(0).normalize().multiplyScalar(4.5)
      if(this.hp){
         this.change('reel',1.5);this.from.copy(this.p);this.goal.copy(centre).lerp(this.p,.25).setY(high)
         if(this.hp===3){const j=r.journal;j.hearts=Math.min(j.maxHearts,j.hearts+1);r.cue('heart',h.p);r.speak('He said sorry! And he gave us a heart. Then he forgot it again.',4)}
         else r.speak(['','One more! He can hardly keep his eyes open.','Just two more!','','He turned round on his toes. Did you see that?','He heard it! The first note of it.'][this.hp],3)
      }else{this.change('settle',2.6);this.from.copy(this.p);this.goal.copy(centre).setY(high);this.goal.x-=2.6;r.speak('He has let go of the lance. He is … humming?',3.2)}
      return true
   }
   private bounce(at:V){const {r}=this;if(r.t-this.tink<.35)return;this.tink=r.t;r.cue('pebbleTink',at);this.once('tink','The armour is too hard for that. When his lance is stuck, he cannot turn away.',3.6)}
   marks(list:Mark[]){if(this.battling&&this.hidden<.5&&this.phase!=='settle')list.push({id:'floofalot',at:this.p.clone().setY(this.p.y+1.45),hit:at=>{if(!this.struck(at,false))this.bounce(at)}})}
   cuts(list:Cut[]){if(this.battling&&this.hidden<.5&&this.phase!=='settle')list.push({id:'floofalot',at:this.p.clone().setY(this.p.y+.9),far:1.75,tall:1.7,cut:at=>{if(!this.struck(at,false))this.bounce(at)}})}
   private friend(){
      const {r}=this,{journal:j,hero:h}=r
      if(!j.flags.has('memory')){if(h.grounded&&h.p.y>high-.3&&flat(h.p,centre)<stage.r){this.yaw=toward(h.p,this.p);this.face('after',this.yaw)}return}
      if(!j.flags.has('container')){this.yaw+=wrap(toward(h.p,this.p)-this.yaw)*.05;if(this.collect(1.4,1.1))r.speak(j.maxHearts+' hearts! And now … do you hear that?',3)}
   }
   step(dt:number){
      const {r,p}=this,h=r.hero;this.age+=dt
      if(!this.song)return
      const rising=r.trail.scene?.id==='rise';this.up=rising?smooth(2.0,6.0,r.trail.scene!.age):1
      p.y=damp(p.y,this.top,20,dt);if(rising||this.up<1){p.y=this.top;return}
      if(this.phase==='friend'){this.friend();return}
      if(this.phase==='watch'){
         this.yaw+=wrap(toward(h.p,p)-this.yaw)*(1-Math.exp(-2*dt))
         if(h.grounded&&h.p.y>high-.3&&flat(h.p,centre)<stage.r-1.4&&!r.trail.busy&&!r.spill){if(r.journal.flags.has('met:floofalot')){this.r.speak('There he is again. And he has forgotten us again.',2.6);this.begin()}else{this.yaw=toward(h.p,p);this.face('before',this.yaw)}}
         return
      }
      if(this.phase==='before'||this.phase==='after')return
      // Whoever has fallen into the lake is waited for, politely.
      if(r.spill||r.down>0||r.trail.busy){this.age-=dt;return}
      const f=this.f,d=flat(h.p,p),above=h.p.y-p.y,to=toward(h.p,p);this.yawn=damp(this.yawn,this.phase==='fog'||this.phase==='bow'?1:0,4,dt);this.hidden=damp(this.hidden,0,7,dt)
      switch(this.phase){
      case 'bow':this.yaw+=wrap(to-this.yaw)*(1-Math.exp(-5*dt));break
      case 'dance':{
         // On his toes, round and round, and after whoever is there.
         const rate=(this.hp<3?6.2:5.2)*smooth(0,.16,f)*smooth(1,.93,f);this.yaw+=rate*dt;this.spun+=rate*dt;this.stride+=dt*7
         const go=this.line.subVectors(h.p,p).setY(0),l=go.length();if(l>.6)p.addScaledVector(go,Math.min(1,2.5*smooth(.05,.25,f)*dt/l))
         this.keep();if(this.spun>TAU){this.spun-=TAU;r.cue('swing',p)}
         const off=Math.abs(wrap(to-this.yaw));if(above>-.5&&above<.82&&rate>2&&d<lance+.25&&off<Math.max(.22,.42/Math.max(.6,d)))this.wound_()
         break}
      case 'fog':{
         this.hidden=smooth(0,.14,f)*smooth(1,.86,f);p.lerpVectors(this.from,this.heaps[this.den],smooth(.12,.32,f)).setY(high);this.yaw+=wrap(to-this.yaw)*(1-Math.exp(-6*dt))
         // Whoever looks into the right heap of floss has found him, and he is so startled that he lets go of everything.
         if(f>.38&&f<.84&&flat(h.p,this.heaps[this.den])<1.75){while(this.list[this.place]!=='stuck')this.place=(this.place+1)%this.list.length;this.place=(this.place+this.list.length-1)%this.list.length;this.hidden=.4;this.next();r.speak('Found him! Quick, while he is still surprised!',2.6);return}
         break}
      case 'aim':if(f<.66)this.yaw+=wrap(to-this.yaw)*(1-Math.exp(-11*dt));else if(this.from!==p&&this.goal.y!==-1){if(f-dt/this.span<.66)this.commit()}break
      case 'charge':{
         const all=flat(this.from,this.goal),k=Math.min(1,this.age*swift*(this.hp<3?1.12:1)*smooth(-.05,.12,this.age)/all);p.lerpVectors(this.from,this.goal,k).setY(high);this.yaw=Math.atan2(this.line.x,this.line.z);this.stride+=dt*22
         const ax=h.p.x-p.x,az=h.p.z-p.z,on=ax*this.line.x+az*this.line.z,aside=Math.abs(ax*this.line.z-az*this.line.x);if(above>-.5&&above<1.25&&(d<1.0||on>0&&on<2.7&&aside<.55))this.wound_()
         if(k>=1)this.next()
         return}
      case 'turn':this.yaw+=wrap(to-this.yaw)*(1-Math.exp(-8*dt));break
      case 'stuck':
         if(h.v.y<0&&d<1.15&&above>1.15&&above<2.45){this.struck(p,true);return}
         break
      case 'reel':case 'settle':p.lerpVectors(this.from,this.goal,smooth(.1,.9,f)).setY(high+Math.sin(Math.PI*clamp(f*1.3))*.5);this.yaw+=dt*9*(1-f);if(this.phase==='settle'&&f>=1){this.change('friend');return}break
      }
      if(this.phase!=='stuck'&&this.phase!=='settle'&&this.hidden<.3&&d<.98&&above>-.5&&above<1.9){if(above>1.2&&h.v.y<0){h.leap('boing',7.5);h.push.copy(h.p).sub(p).setY(0).normalize().multiplyScalar(5);this.bounce(p)}else if(d>.01)h.push.copy(h.p).sub(p).setY(0).normalize().multiplyScalar(4.2)}
      // Only the lance hurts. Whoever runs into him is put aside, and nobody stands inside of him.
      if(d<.86&&above<1.7&&d>.01){const k=(.86-d)/d;r.floor.move(h.p,(h.p.x-p.x)*k,(h.p.z-p.z)*k)}
      if(this.f>=1){if(this.phase==='stuck')r.cue('slip',p);if(this.phase==='reel')this.place=-1;this.next()}
   }
   private keep(){const x=this.p.x-centre.x,z=this.p.z-centre.z,d=Math.hypot(x,z);if(d>rim-1){const k=(rim-1)/d;this.p.x=centre.x+x*k;this.p.z=centre.z+z*k}}
   objective():Aim{
      const {r}=this,f=r.journal.flags
      if(!this.song)return {at:centre.clone().setY(.4),hint:'Play the Lantern Lullaby by the lake'}
      if(!this.awake)return {at:this.p,hint:this.battling?this.open?'Now! On his helmet!':'Let him run past, until his lance is stuck':'Out on to the round thing in the lake'}
      return {at:f.has('container')?centre:this.gift,hint:f.has('container')?'The lake':'A heart, in the middle of the stage'}
   }
}
