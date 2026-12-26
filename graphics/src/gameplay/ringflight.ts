import * as T from 'three'
import type {Sfx} from '../../../src/audio/audio'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {celPaint} from '../cast/paint'
import {V,TAU,clamp,damp,mix,smooth} from '../math'
import type {Fields} from '../render/field'
import type {Placed} from './directory'
import type {Glide} from './glide'
import type {Part} from './parts'
import type {Orders,Player} from './player'

// Somebody flies ahead, and he flies after them under the parasol, through one
// ring after the other. The air behind the one in front carries: as long as he
// stays near the line it lifts him to where the next ring hangs, and he only has
// to steer. Whoever lands too early, or in the water, is fetched back.
export interface Flight{
   /** From where one jumps, through all the rings, to where one lands. */
   line:readonly V[]
   rings:number
   /** So many are enough. */
   enough?:number
   radius?:number
   /** Back here, looking along `yaw`. */
   from:V;yaw:number
   won(all:boolean,first:boolean):void
   lost(passed:number):void
}
interface Host{t:number;dirty:boolean;readonly hero:Player&{safe:V};readonly journal:{flags:Set<string>};spill?:unknown;down:number
   cue(kind:Sfx,at:V,tone?:number,phrase?:number):void;speak(text:string,time?:number,id?:string):void
   readonly trail:{readonly glide:Glide;scene?:unknown;ember:number;ride?:object}}
/** How thick a tendril is. */
const strand=.034
const scale=[60,62,64,65,67,69,71,72,74,76,77,79,81,83,84]
type State='idle'|'ready'|'fly'|'back'
export class RingFlight<P extends Placed=Placed> implements Part<P>{
   readonly root=new T.Group()
   readonly curve:T.CatmullRomCurve3
   readonly length:number
   state:State='idle'
   /** How far along the line he is, in metres, and how many rings he has had. */
   along=0
   passed=0
   private next=0
   private astray=0
   private wait=0
   private readonly stations:number[]
   private readonly at:V[]
   private readonly rings:T.Group[]=[]
   private readonly took:number[]
   private readonly shown:number[]
   private readonly hoops:T.Mesh[]=[]
   private readonly heat:{value:number}[]=[]
   private readonly aura:{value:number}[]=[]
   private readonly thin:{value:number}[]=[]
   /** 0 to 1: he has flown past this one, and it goes out. */
   private readonly lost:number[]=[]
   private readonly close:T.BufferGeometry
   private readonly afar:T.BufferGeometry
   private readonly table:V[]
   constructor(u:Fields,readonly r:Host,readonly o:Flight){
      this.curve=new T.CatmullRomCurve3(o.line.map(p=>p.clone()),false,'centripetal');this.curve.arcLengthDivisions=600;this.length=this.curve.getLength()
      this.table=this.curve.getSpacedPoints(Math.ceil(this.length*2))
      const {rings:n,radius=2.05}=o,first=9.5,last=this.length-7
      this.stations=Array.from({length:n},(_,i)=>mix(first,last,i/(n-1)));this.at=this.stations.map(s=>this.point(s));this.took=this.at.map(()=>-9);this.shown=this.at.map(()=>0)
      // A hoop of twisted tendrils, with light in it.
      const g=new Draft(),twine=(sides:number,divisions:number)=>{
         const b=new Draft()
         for(const k of [0,1,2])sweep(b,Array.from({length:217},(_,i)=>{const a=i/216*TAU,q=a*9+k*TAU/3;return ring(new V(Math.cos(a)*(radius+.055*Math.cos(q)),Math.sin(a)*(radius+.055*Math.cos(q)),.055*Math.sin(q)),strand)}),new T.Color([0xffd98a,0xf2b45a,0xffe9b8][k]),{sides,divisions})
         return b.geometry()
      }
      sweep(g,Array.from({length:97},(_,i)=>{const a=i/96*TAU;return ring(new V(Math.cos(a)*radius,Math.sin(a)*radius,0),.17)}),new T.Color(0xffb84a),{sides:26,divisions:120})
      // The lens flies through as well: the two next to him are round from an arm's length.
      const round=g.geometry();this.close=twine(14,300);this.afar=twine(7,150)
      this.at.forEach((p,i)=>{
         const heat={value:0},aura={value:0},thin={value:0};this.heat.push(heat);this.aura.push(aura);this.thin.push(thin);this.lost.push(0)
         const vines=celPaint(u,'base*=.8+.3*sin(patchUV.y*40.);add=C*(heat*.62+.07);rim=.4;',{heat,thin},'P-=normalize(N)*thin;'),glow=celPaint(u,'float f_=pow(sat(dot(n,normalize(cameraPosition-P))*1.12-.12),2.2)*smoothstep(1.2,3.4,distance(cameraPosition,P));add=C*aura*f_*.175;base=vec3(0.);diffuseOnly=1.;',{aura})
         vines.vertexShader='uniform float thin;\n'+vines.vertexShader;vines.fragmentShader='uniform float heat;\n'+vines.fragmentShader;glow.fragmentShader='uniform float aura;\n'+glow.fragmentShader
         glow.transparent=true;glow.depthWrite=false;glow.blending=T.AdditiveBlending
         const w=new T.Group(),halo=new T.Mesh(round,glow),hoop=new T.Mesh(this.afar,vines);this.hoops.push(hoop);halo.name='Light in the ring';hoop.name='Ring';halo.renderOrder=18;w.add(hoop,halo);w.position.copy(p)
         w.quaternion.setFromUnitVectors(new V(0,0,1),this.way(this.stations[i]));w.traverse(m=>{m.userData.loose=m.userData.noClip=m.userData.aloft=m.userData.noShade=true});w.visible=false;this.rings.push(w);this.root.add(w)
      })
      this.root.name='Rings in the air'
   }
   point(s:number,to=new V()){const f=clamp(s/this.length)*(this.table.length-1),i=Math.min(this.table.length-2,Math.floor(f));return to.lerpVectors(this.table[i],this.table[i+1],f-i)}
   way(s:number){return this.point(s+.6).sub(this.point(s-.6)).normalize()}
   get flying(){return this.state==='fly'}
   get on(){return this.state==='ready'||this.state==='fly'}
   get aim(){return this.at[Math.min(this.at.length-1,this.next)]}
   ready(){
      this.state='ready';this.along=0;this.next=this.passed=0;this.astray=0;this.took.fill(-9);this.lost.fill(0)
      this.at.forEach((_,i)=>{this.shown[i]=-i*.09})
   }
   reset(){if(this.r.trail.ride===this)this.r.trail.ride=undefined;this.state='idle';this.took.fill(-9);this.shown.fill(0)}
   /** How fast the air rises where he is: towards the line, and only near it. */
   readonly lift=(p:V)=>{
      if(!this.on||this.state==='ready'&&p.distanceTo(this.o.line[0])>6.5)return 0
      const s=this.along,q=this.point(s+3.2),away=Math.hypot(p.x-q.x,p.z-q.z);if(away>9.5)return 0
      return clamp((q.y+.15-p.y)*2.1+2.0*(this.way(s+3).y),0,5.2)
   }
   private near(p:V){
      let best=this.along,d=Infinity
      for(let s=this.along-1;s<=this.along+7;s+=.5){const q=this.point(s),e=(q.x-p.x)**2+(q.z-p.z)**2+.3*(q.y-p.y)**2;if(e<d){d=e;best=s}}
      return {s:clamp(best,0,this.length),d:Math.sqrt(d)}
   }
   private end(wet=false){
      const {o,r}=this,enough=o.enough??o.rings,id='flown:'+o.rings
      if(this.passed>=enough){const first=!r.journal.flags.has(id);r.journal.flags.add(id);r.dirty=true;this.state='idle';this.at.forEach((_,i)=>{if(this.took[i]<0)this.shown[i]=0});o.won(this.passed===o.rings,first)}
      else{this.state='back';this.wait=wet?1.3:1.9;o.lost(this.passed)}
   }
   step(dt:number,_input?:Orders){
      const {r,at,stations,o}=this,h=r.hero
      if(this.state==='back'){
         // Whoever flies ahead comes back for him, and up they go.
         this.wait-=dt
         if(this.wait<1.3){r.trail.ride=this;h.v.set(0,0,0);h.last.copy(h.p);h.p.y+=dt*4.6*smooth(1.3,.8,this.wait);h.grounded=false}
         if(this.wait<=0){r.trail.ride=undefined;h.set(o.from.clone(),o.yaw);h.safe.copy(o.from);r.trail.glide.reset();this.ready()}
         return
      }
      if(!this.on)return
      if(this.state==='ready'){if(!h.grounded&&r.trail.glide.up&&h.p.distanceTo(o.line[0])<6.5){this.state='fly';this.along=0;r.cue('zoomRev',h.p)}return}
      const {s,d}=this.near(h.p);this.along=Math.max(this.along,s);this.astray=d>7.5?this.astray+dt:0
      while(this.next<at.length&&this.along>stations[this.next]+2.4)this.next++
      for(let i=Math.max(0,this.next-1);i<Math.min(at.length,this.next+2);i++){
         if(this.took[i]>=0)continue
         const w=this.way(stations[i]),q=h.p.clone().add(new V(0,.7,0)).sub(at[i]),f=q.dot(w);q.addScaledVector(w,-f)
         if(Math.abs(f)<.75&&q.length()<(o.radius??2.05)+.55){this.took[i]=r.t;this.passed++;r.cue('coin',at[i],scale[Math.min(scale.length-1,this.passed-1)],this.passed-1);h.v.y=Math.max(h.v.y,1.2)}
      }
      const done=this.took[at.length-1]>=0,sunk=h.p.y<.55&&!h.grounded
      if(done||h.grounded||sunk||this.astray>1.6||r.down>0||r.spill){
         if(sunk)r.cue('splash',h.p)
         this.end(sunk)
      }
   }
   draw(t:number,dt:number){
      const {rings,hoops,took,shown,lost,heat,aura,thin,next}=this,{r}=this
      rings.forEach((g,i)=>{
         if(this.on)shown[i]=Math.min(1,shown[i]+dt*2.4);else if(took[i]<0)shown[i]=Math.max(0,shown[i]-dt*2)
         const age=took[i]>=0?r.t-took[i]:-1,gone=age>.7,k=smooth(0,1,shown[i])
         const live=this.on&&i===next,missed=this.on&&i<next&&age<0;lost[i]=missed?Math.min(1,lost[i]+dt*1.5):0
         if(!(g.visible=k>0&&!gone&&lost[i]<1))return
         hoops[i].geometry=Math.abs(i-next)<2?this.close:this.afar
         g.scale.setScalar(age>=0?1+.55*smooth(0,.7,age):k*(1+(live?.035*Math.sin(t*6):0)))
         // One he has flown through opens wide, and its tendrils grow thinner until nothing is left of them. They glow
         // to the last: the lens comes after him, and would see dull wire right before it.
         thin[i].value=strand*g.scale.x*(age>=0?smooth(.10,.62,age):smooth(.3,1,lost[i]))
         heat[i].value=age>=0?mix(.8,2.4,smooth(.5,.05,age)):damp(heat[i].value,missed?.3:live?1.15:.42,8,dt)
         aura[i].value=heat[i].value*(age>=0?smooth(.66,.25,age):smooth(.7,0,lost[i]))
      })
   }
}
