import {neutral,type Orders,type Player} from '../src/gameplay/player'
import {tick} from '../shell/motion'
import type {V} from '../src/math'
import type {Ways} from './reach'

// Plays any island with a stick and a few buttons. It knows nothing of the
// island: whoever writes a walk tells it where to go, and it says where it got
// stuck.
export interface Played{
   hero:Player;t:number;message:string;falls:number
   near?:{id:string}
   sounds:unknown[]
   journal:{flags:Set<string>;inventory:Set<string>;hearts:number}
   book:{get(id:string):{at:V}}
   trail:{prize?:{id:string};aim?:{id:string};scene?:unknown}
   chat?:{lines:unknown[];then?():void}
   teaching?:boolean;trading?:boolean;spill?:unknown
   step(o:Orders):void
}
/** Islands 1 to 4 have walkers of their own. Every step they make counts for the bot as well, and is watched.
 * They put a prize away at once, so nobody who watches gets to see it: the lens would go to it and stay there. */
export function follow(run:{step(o:Orders,dt?:number):void;trail:{prize?:unknown}},bot:{seconds:number;watch?():void}){
   const step=run.step.bind(run),{trail}=run
   run.step=(o,dt)=>{step(o,dt);bot.seconds+=tick;const {prize}=trail;trail.prize=undefined;bot.watch?.();trail.prize=prize}
}
const line_=(b:{p:V},ways:Ways,to:V,near:number)=>{const l=ways.path(b.p,to,near);return l[Math.min(2,l.length-1)]}
export class Bot<R extends Played>{
   seconds=0
   readonly said:string[]=[]
   watch?:()=>void
   constructor(readonly run:R){}
   get p(){return this.run.hero.p}
   get here(){return `${this.p.x.toFixed(2)}, ${(-this.p.z).toFixed(2)}, ${this.p.y.toFixed(2)}`}
   fail(what:string):never{throw Error(`${what} at ${this.here} after ${this.seconds.toFixed(0)} s: "${this.run.message}"`)}
   step(o:Partial<Orders>={},n=1){
      const {run}=this
      for(let k=0;k<n;k++){
         run.step({...neutral(),...o,...(k?{jump:false,interact:false,shoot:false,bonk:false}:{})})
         this.seconds+=tick
         if(run.trail.prize){this.said.push('prize:'+run.trail.prize.id);run.trail.prize=undefined}
         // Whoever talks is listened to, to the end.
         if(run.chat){const c=run.chat;run.chat=undefined;this.said.push('chat:'+c.lines.length);c.then?.()}
         const m=run.message;if(m&&this.said.at(-1)!==m)this.said.push(m)
         run.sounds.length=0
         this.watch?.()
      }
      return this
   }
   wait(s:number,o:Partial<Orders>={}){return this.step(o,Math.max(1,Math.round(s/tick)))}
   until(done:()=>boolean,limit=12,order:()=>Partial<Orders>=()=>({})){
      for(let t=0;t<limit;t+=tick){if(done())return this;this.step(order())}
      return this.fail('waited in vain for '+done.toString().slice(4,90))
   }
   towards(x:number,n:number){const {p}=this,dx=x-p.x,dn=n+p.z,l=Math.hypot(dx,dn)||1;return {east:dx/l,north:dn/l}}
   flat(x:number,n:number){return Math.hypot(this.p.x-x,this.p.z+n)}
   go(x:number,n:number,{dash=false,near=.35,patience=20,each}:{dash?:boolean;near?:number;patience?:number;each?:()=>Partial<Orders>|void}={}){
      let best=Infinity,stale=0,aside=0,side=1,shown=0
      for(let t=0;t<patience;t+=tick){
         const d=this.flat(x,n)
         if(d<near)return this
         // While he is being shown something nobody walks, and nobody loses patience.
         if((this.run.trail as {scene?:unknown}).scene&&(shown+=tick)<30){t-=tick;this.step(each?.()||{});continue}
         // Held up by a post: a step to one side, then to the other.
         if(d<best-.02||!this.run.hero.grounded){best=Math.min(best,d);stale=0}else if(++stale===200){aside=60;side=-side;stale=-60}
         const o=this.towards(x,n)
         if(aside-->0){const {east:e,north:q}=o,a=side*1.35;o.east=e*Math.cos(a)+q*Math.sin(a);o.north=q*Math.cos(a)-e*Math.sin(a)}
         this.step({...o,dash,...each?.()})
      }
      return this.fail(`cannot get to ${x.toFixed(1)}, ${n.toFixed(1)}`)
   }
   along(points:readonly (readonly [number,number])[],o:Parameters<Bot<R>['go']>[2]={}){for(const [x,n] of points)this.go(x,n,{near:.6,...o});return this}
   /** Finds the way by itself. */
   walk(ways:Ways,to:V,{near=1.1,dash=true}={}){
      for(let tries=0;;tries++){
         try{
            const line=ways.path(this.p,to,near)
            line.forEach((p,i)=>{if(!tries&&i%2&&i<line.length-1)return;this.go(p.x,-p.z,{near:i<line.length-1?tries?.3:.75:.5,dash:dash&&!tries,patience:3})})
            return this
         }catch(e){
            if(tries>3||String(e).includes('no way'))throw e
// Caught on the corner of something: a step back, and then he does what everybody does, and jumps.
            const a=tries*1.7+.6,on=line_(this,ways,to,near);this.wait(.2).step({east:Math.sin(a),north:Math.cos(a)},14)
            this.step({...this.towards(on.x,-on.z),jump:true}).step(this.towards(on.x,-on.z),26)
         }
      }
   }
   leap(x:number,n:number,{two=true,dash=true,near=.4,wide=1.3,high}:{two?:boolean;dash?:boolean;near?:number;wide?:number;high?:number}={}){
      const {hero:h}=this.run,go=()=>{const d=this.flat(x,n);if(d<near*.5)return {east:0,north:0};const o=this.towards(x,n),k=Math.min(1,d*1.5);return {east:o.east*k,north:o.north*k}}
      this.step({...go(),dash,jump:true,hold:true})
      let done=!two
      for(let t=0;t<5;t+=tick){
         if(!done&&h.v.y<.4){this.step({...go(),dash,jump:true,hold:true});done=true;continue}
         this.step({...go(),dash,hold:true})
         if(h.grounded&&t>.12)break
      }
      if(!h.grounded||this.flat(x,n)>wide||high!==undefined&&Math.abs(h.p.y-high)>.7)this.fail(`landed beside ${x.toFixed(1)}, ${n.toFixed(1)}`)
      return this
   }
   act(id:string){
      this.until(()=>this.run.near?.id===id,1)
      return this.step({interact:true}).wait(.1)
   }
   /** Turns to it, waits for the mark, lets one stone fly. */
   shoot(id:string,at:V=this.run.book.get(id).at){
      const look=Math.atan2(at.x-this.p.x,-(at.z-this.p.z))
      this.until(()=>this.run.trail.aim?.id===id,2,()=>({look}))
      return this.step({look,shoot:true}).step({look},9)
   }
}
