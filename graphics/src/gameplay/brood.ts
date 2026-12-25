import {V,clamp,damp,mix,smooth,wrap} from '../math'
import type {Part} from './parts'
import type {Placed} from './directory'
import type {Player} from './player'
import type {Sfx} from '../../../src/audio/audio'

// Little ones that are lost, or hiding. Whoever is found hops for joy, falls in
// behind Vooo and walks where he has walked. Near their home they run ahead
// and stand there in a row.
export interface Child{
   id:string;name:string
   /** Where they hide, and where they look from there. */
   at:V;yaw:number
   says?:string
   tone:number
}
interface Host{
   readonly hero:Player;t:number;dirty:boolean;sayFor:number
   readonly journal:{flags:Set<string>}
   readonly floor:{surface(x:number,z:number,limit?:number):number}
   cue(kind:Sfx,at:V,tone?:number,phrase?:number):void
   speak(text:string,time?:number,id?:string):void
}
export interface Nest{
   children:readonly Child[]
   /** Where the row stands, one place each, and where they look. */
   home:readonly V[];yaw:number
   /** What Pip says at the n-th. */
   counts(n:number,who:Child):string
   gap?:number
   /** Said once, when the first giggle is heard. */
   hint?:string
}
export type Whereabouts='hidden'|'joy'|'row'|'home'
export class Kid{
   readonly p:V;yaw:number;state:Whereabouts='hidden';age=0;step=0;stride=0;hop=0;peep=0
   constructor(readonly def:Child){this.p=def.at.clone();this.yaw=def.yaw}
}
const spot=new V()
const turnTowards=(a:number,b:number,f:number)=>a+wrap(b-a)*(1-Math.exp(-f))
export class Brood<P extends Placed=Placed> implements Part<P>{
   readonly kids:Kid[]
   private readonly crumbs:V[]=[]
   private giggle=0
   constructor(readonly r:Host,readonly nest:Nest){this.kids=nest.children.map(c=>new Kid(c));this.restore()}
   flag(c:Child){return 'found:'+c.id}
   get found(){return this.kids.filter(k=>k.state!=='hidden').length}
   get home(){return this.kids.filter(k=>k.state==='home').length}
   get complete(){return this.home===this.kids.length}
   private restore(){
      this.kids.forEach((k,i)=>{if(!this.r.journal.flags.has(this.flag(k.def)))return;k.state='home';k.p.copy(this.nest.home[i]);k.yaw=this.nest.yaw})
   }
   reset(){this.crumbs.length=0;for(const k of this.kids)if(k.state==='row'||k.state==='joy'){k.state='row';k.p.copy(this.r.hero.p)}}
   /** The nearest one still hiding. */
   get next(){const h=this.r.hero.p;return this.kids.filter(k=>k.state==='hidden').sort((a,b)=>a.p.distanceToSquared(h)-b.p.distanceToSquared(h))[0]}
   step(dt:number){
      const {r,nest,crumbs}=this,h=r.hero,last=crumbs[0],gap=nest.gap??.50
      if(h.grounded&&(!last||last.distanceToSquared(h.p)>.018)){if(last&&last.distanceTo(h.p)>4)crumbs.length=0;crumbs.unshift(h.p.clone());if(crumbs.length>90)crumbs.pop()}
      this.giggle-=dt
      const near=Math.hypot(h.p.x-nest.home[0].x,h.p.z-nest.home[0].z)<7.5&&Math.abs(h.p.y-nest.home[0].y)<3
      let place=0
      this.kids.forEach((k,i)=>{
         k.age+=dt
         const d=k.p.distanceTo(h.p)
         if(k.state==='hidden'){
            k.peep=.5+.5*Math.sin(r.t*1.3+i*2)
            if(d<11&&this.giggle<0){this.giggle=3.4;r.cue('silverNote',k.p,k.def.tone);if(nest.hint&&!r.journal.flags.has('giggle')&&r.sayFor<=0){r.journal.flags.add('giggle');r.speak(nest.hint,4.6)}}
            if(Math.hypot(k.p.x-h.p.x,k.p.z-h.p.z)>1.35||Math.abs(k.p.y-h.p.y)>1.1)return
            k.state='joy';k.age=0
            r.journal.flags.add(this.flag(k.def));r.dirty=true
            r.cue('itemGet',k.p);r.cue('coin',k.p,k.def.tone)
            r.speak(nest.counts(this.found,k.def),4.4)
         }else if(k.state==='joy'){
            k.hop=Math.abs(Math.sin(k.age*6.2))*.42;k.yaw=turnTowards(k.yaw,Math.atan2(h.p.x-k.p.x,h.p.z-k.p.z),dt*9)
            if(k.age>1.5){k.state='row';k.hop=0}
         }else{
            const own=nest.home[i]
            if(k.state==='row'&&near)k.state='home'
            if(k.state==='home')spot.copy(own)
            else{
               place++
               // Where he was a little while ago.
               let left=place*gap+.25;spot.copy(h.p)
               for(let j=1;j<crumbs.length;j++){const s=crumbs[j-1].distanceTo(crumbs[j]);spot.copy(crumbs[j]);left-=s;if(left<=0)break}
               if(crumbs.length<2)spot.copy(k.p)
               // Not one behind the other but left and right of his tracks: the lens is back there too.
               const bx=spot.x-h.p.x,bz=spot.z-h.p.z,l=Math.hypot(bx,bz)
               if(l>.3){const e=(place%2?1:-1)*(.42+.12*place);spot.x+=-bz/l*e;spot.z+=bx/l*e}
            }
            const dx=spot.x-k.p.x,dz=spot.z-k.p.z,far=Math.hypot(dx,dz)
            if(k.state==='row'&&(far>9||Math.abs(spot.y-k.p.y)>5)){k.p.copy(spot);r.cue('bubblePop',k.p);return}
            const speed=k.state==='home'?4.2:clamp(far*4.6,0,8.4),go=Math.min(far,speed*dt)
            if(far>.03){k.p.x+=dx/far*go;k.p.z+=dz/far*go}
            const y=k.state==='home'&&far<.4?own.y:r.floor.surface(k.p.x,k.p.z,Math.max(k.p.y,spot.y)+.7),up=mix(k.p.y,Math.max(y,spot.y-.4),Math.min(1,dt*12))
            k.p.y=up
            const pace=go/Math.max(dt,.001)
            k.stride=damp(k.stride,smooth(.2,2.2,pace),9,dt);k.step+=go*9.5
            k.hop=k.stride*.10*Math.abs(Math.sin(k.step*.5))
            const face=k.state==='home'&&far<.25?nest.yaw:Math.atan2(dx,dz)
            if(far>.06||k.state==='home')k.yaw=turnTowards(k.yaw,face,dt*8)
         }
      })
   }
}
