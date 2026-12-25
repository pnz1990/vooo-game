import * as T from 'three'
import {Draft} from '../art/mesh'
import {loft} from '../art/loft'
import {ring as knot,sweep} from '../art/sweep'
import {piping} from '../cast/form'
import {plate} from '../environment/plate'
import {channel,stoneRing} from '../environment/ringstones'
import {V,TAU,clamp,damp,mix,smooth,wrap} from '../math'
import {lit} from '../render/glow'
import type {Sfx} from '../../../src/audio/audio'
import type {Placed} from './directory'
import type {Mover} from './matter'
import type {Part} from './parts'
import type {Player} from './player'
import type {Site} from './site'

// Rings of stone in the floor, one inside the other, with a groove cut across
// them. Every capstan turns some of the rings by one step. Fire comes in from
// outside and runs along the groove as far as it is whole. Who gets it to the
// middle is done.
export interface Ring{inner:number;outer:number;stones:number
   /** Where the groove enters at the outer edge and leaves at the inner one, in steps. */
   in:number;out:number
   /** How far it is turned at the beginning, in steps. */
   start:number}
export interface DialPlan{
   /** The middle, on top of the rings. */
   at:V
   /** From the outside in. */
   rings:readonly Ring[]
   steps:number
   /** Which rings each capstan turns. Capstans are places of that name. */
   turns:Record<string,readonly number[]>
   /** The groove from the fire to the edge of the outermost ring, and from the innermost to the middle. */
   feed:readonly V[];end:readonly V[]
}
interface Host{t:number;readonly hero:Player;readonly book:{get(id:string):{at:V;angle?:number}};cue(kind:Sfx,at:V):void}
const pace=6.4,span=1.05
export class Dials<P extends Placed=Placed,F=never> implements Part<P>{
   readonly turned:number[]
   private readonly movers:Mover[]=[]
   private readonly wheels=new Map<string,T.Group>()
   private readonly lines:{curve:T.CatmullRomCurve3;from:number;long:number;reach:{value:number};root?:T.Object3D}[]=[]
   private readonly total:number
   /** Rings light up when he stands at a capstan that turns them. */
   private readonly glow:{value:number}[]=[]
   private move?:{rings:readonly number[];dir:number;age:number;id:string}
   /** How far the fire has come, in metres. */
   run=0
   constructor(readonly r:Host,readonly site:Site<P,F>,readonly o:DialPlan,stone:T.Material,wood:T.Material,private readonly on:{solved():boolean;done():void;angle?:number}){
      const {u}=site,{at,rings,steps,turns}=o,bed=(reach:{value:number})=>lit(u,reach,`
         float in_=smoothstep(.9,1.,A.y)*step(patchUV.y,heat),edge_=smoothstep(.9,0.,heat-patchUV.y);
         vec4 g_=texture(randomField,vec2(patchUV.x*.5,patchUV.y*.45-t*1.5)),q_=texture(randomField,vec2(patchUV.x*.3+.4,patchUV.y*1.1-t*2.6));
         float f_=sat(g_.g*.8+q_.r*.6-.22+.6*edge_);
         base*=mix(.8+.4*texture(randomField,P.xz*1.3).g,1.,in_);
         add=in_*mix(vec3(.95,.20,.03),vec3(1.6,1.02,.36),f_)*(.55+.9*f_);rim=.2;`)
      let from=0
      const line=(points:readonly V[],root?:T.Object3D)=>{
         const b=new Draft(),reach={value:0},{curve,long}=channel(b,points),m=b.mesh(bed(reach),'Fire channel');m.userData.noClip=true
         if(root)root.add(m);else site.show(m,true)
         this.lines.push({curve,from,long,reach,root});from+=long
      }
      this.turned=rings.map(x=>x.start)
      line(o.feed)
      rings.forEach((q,i)=>{
         const root=new T.Group(),b=new Draft(),a=(s:number)=>s/steps*TAU,sweep_=wrap(a(q.out-q.in))
         root.name='Turning ring';root.position.copy(at)
         stoneRing(b,{inner:q.inner,outer:q.outer,stones:q.stones,seed:i*7+3});{const m=b.mesh(stone,'Ring '+i);m.userData.noClip=true;root.add(m,plate(q.inner+.02,q.outer-.02,{deep:.5}))}
         const glow={value:0},inlay=new Draft(),g=wrap(a(q.in)),h=wrap(a(q.out))
         for(const [w,gap] of [[q.outer-.20,g],[q.inner+.20,h]])piping(inlay,Array.from({length:73},(_,k)=>{const e=gap+.32/w+(TAU-.64/w)*k/72;return new V(Math.cos(e)*w,.018,-Math.sin(e)*w)}),.034,0xe0a45a,6,1)
         const shine=inlay.mesh(lit(u,glow,'base*=.62+.5*texture(randomField,P.xz*.9).g;add=C*vec3(1.2,.95,.6)*heat;rim=.2;'),'Inlay');shine.userData.noClip=true;root.add(shine);this.glow.push(glow)
         line(Array.from({length:9},(_,k)=>{const f=k/8,w=mix(q.outer-.04,q.inner+.04,f),g=a(q.in)+sweep_*smooth(.16,.84,f);return new V(Math.cos(g)*w,.012,-Math.sin(g)*w)}),root)
         this.movers.push(site.mover(root,m=>!m.userData.noClip))
      })
      line(o.end);this.total=from
      for(const [id,which] of Object.entries(turns))this.capstan(id,which,stone,wood)
      this.reset()
   }
   private capstan(id:string,which:readonly number[],stone:T.Material,wood:T.Material){
      const {site,o,r}=this,{at,angle=0}=r.book.get(id),drum=new Draft(),bars=new Draft(),wheel=new T.Group(),ink=new T.Color(0x9a7050)
      loft(drum,[[-.3,.50,.50],[.0,.50,.50],[.10,.44,.44],[.62,.40,.40],[.72,.46,.46],[.80,.46,.46],[.82,.38,.38],[.82,0,0]],0x8d8496,{origin:at.clone(),segments:34,steps:3,pigment:(c,a,y)=>c.multiplyScalar(.86+.14*Math.sin(a*8)*Number(y>.12&&y<.6))})
      site.show(drum.mesh(stone,'Drum'))
      loft(bars,[[.80,.16,.16],[.86,.20,.20],[1.10,.17,.17],[1.16,.10,.10],[1.17,0,0]],0x8a6c58,{segments:20,steps:2})
      for(let k=0;k<4;k++){const a=k*TAU/4,c=Math.cos(a),s=Math.sin(a);sweep(bars,[knot(new V(c*.1,1.0,s*.1),.060),knot(new V(c*.62,1.03,s*.62),.048),knot(new V(c*.70,1.03,s*.70),.062),knot(new V(c*.80,1.03,s*.80),.055)],ink,{sides:8,divisions:9,length:1})}
      wheel.position.copy(at);wheel.add(bars.mesh(wood,'Bars'));site.show(wheel,true);this.wheels.set(id,wheel)
      // Where he stands it shows all the rings, and those it turns shine.
      const q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),angle+Math.PI)
      o.rings.forEach((_,i)=>{
         const b=new Draft(),w=[.255,.17,.085][i]??.085,on=which.includes(i);piping(b,Array.from({length:29},(_,k)=>{const a=k/28*TAU;return new V(Math.cos(a)*w,.36+Math.sin(a)*w,.425+.02*Math.cos(a)).applyQuaternion(q).add(at)}),on?.024:.016,on?0xffc46a:0x4a4056,6,1)
         site.show(b.mesh(lit(site.u,{value:on?1:0},'add=C*heat*.95;rim=.17;spice=0.;'),'Which rings'))
      })
   }
   get turning(){return !!this.move}
   /** The grooves meet from outside as far as this ring; -1 if not even the first does. */
   private get whole(){
      const {rings,steps}=this.o,same=(a:number,b:number)=>((a-b)%steps+steps)%steps===0
      let want=0,n=0
      for(const [i,q] of rings.entries()){
         if(this.move?.rings.includes(i)||!same(q.in+this.turned[i],want))break
         want=q.out+this.turned[i];n++
      }
      return n
   }
   get solved(){return this.whole===this.o.rings.length}
   reset(){
      this.move=undefined
      if(this.on.solved()){
         // Turned the way it was left: every groove meets the next.
         let want=0;this.o.rings.forEach((q,i)=>{this.turned[i]=want-q.in;want=q.out+this.turned[i]});this.run=this.total
      }else{this.o.rings.forEach((q,i)=>{this.turned[i]=q.start});this.run=this.limit}
      this.place();this.paint()
   }
   private get limit(){const n=this.whole,{rings}=this.o;return n===rings.length?this.total:this.lines[n].from+this.lines[n].long}
   // Whoever pushes the bar on the left forward turns it to the right.
   private side({at,angle:a=0}:{at:V;angle?:number}){const {p}=this.r.hero;return (p.x-at.x)*Math.cos(a)-(p.z-at.z)*Math.sin(a)>0?-1:1}
   prompt(o:P){return this.wheels.has(o.id)?this.on.solved()||this.move?'':this.side(o)<0?'Turn right':'Turn left':undefined}
   use(o:P){
      if(!this.wheels.has(o.id))return
      if(this.on.solved()||this.move)return true
      this.move={rings:this.o.turns[o.id],dir:this.side(o),age:0,id:o.id}
      this.r.cue('grind',this.o.at);this.r.cue('thud',o.at)
      return true
   }
   private place(){
      const {steps}=this.o,m=this.move
      this.movers.forEach((q,i)=>{q.root.rotation.y=(this.turned[i]+(m?.rings.includes(i)?m.dir*smooth(.12,1,m.age/span):0))/steps*TAU+(this.on.angle??0)})
   }
   before(dt:number){
      const m=this.move
      if(!m)return
      m.age+=dt
      const w=this.wheels.get(m.id)!;w.rotation.y+=m.dir*dt/span*TAU/4
      if(m.age>=span){for(const i of m.rings)this.turned[i]+=m.dir;this.move=undefined;w.rotation.y=Math.round(w.rotation.y/(TAU/4))*TAU/4;this.r.cue('thud',this.o.at)}
      this.place()
   }
   step(dt:number){
      const {p}=this.r.hero,near=this.on.solved()?undefined:Object.keys(this.o.turns).find(id=>{const {at}=this.r.book.get(id);return Math.abs(p.y-at.y)<1.2&&Math.hypot(p.x-at.x,p.z-at.z)<1.55})
      this.glow.forEach((g,i)=>{const on=this.on.solved()||near&&this.o.turns[near].includes(i)||this.move?.rings.includes(i);g.value=damp(g.value,on?this.on.solved()?.22:1:0,on?9:5,dt)})
      const goal=this.limit
      // Cut off, it dies quickly; let in, it runs.
      if(this.run>goal)this.run=Math.max(goal,this.run-dt*22)
      else if(this.run<goal){
         const was=this.lines.findIndex(l=>this.run<l.from+l.long)
         this.run=Math.min(goal,this.run+dt*pace)
         if(this.lines.findIndex(l=>this.run<l.from+l.long)!==was)this.r.cue('ignite',this.o.at)
         if(this.run>=this.total&&!this.on.solved())this.on.done()
      }
      this.paint()
   }
   private paint(){for(const l of this.lines)l.reach.value=clamp((this.run-l.from)/l.long)*(l.long+.01)-(this.run<=l.from?1:0)}
   private readonly spot=new V();
   /** Little flames along the fire, for whoever draws them. */
   *flames(){
      for(const l of this.lines){
         const n=Math.max(1,Math.round(l.long/.62))
         for(let i=0;i<n;i++){
            const f=(i+.5)/n;if(l.from+f*l.long>this.run)break
            l.curve.getPointAt(f,this.spot);if(l.root)l.root.localToWorld(this.spot)
            yield {at:this.spot,size:.74+.26*Math.sin(i*2.4+l.from)}
         }
      }
   }
}
