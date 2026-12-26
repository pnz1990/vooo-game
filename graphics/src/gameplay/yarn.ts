import * as T from 'three'
import type {Sfx} from '../../../src/audio/audio'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {celPaint} from '../cast/paint'
import {V,TAU,clamp,damp,mix,rng,smooth,wrap} from '../math'
import type {Fields} from '../render/field'
import type {Stop} from './atlas'
import type {Placed} from './directory'
import type {Part} from './parts'
import type {Player} from './player'

// Knots that somebody's dream has tied. He takes the loose end and walks away
// with it, and the ball runs empty behind him. Where it is wound round a post,
// he has to go round that post, the way it was not wound. Whoever is hit or
// falls lets go, and it winds itself up again.
export interface Tangle{
   id:string
   /** The middle of the knot. It may ride on something. */
   at():V
   /** Where the loose end hangs, if that is somewhere else. */
   end?:V
   /** Metres of thread, or for a post how many times round it. */
   long:number
   size?:number
   /** Wound round this, as thick as `radius`. `way` is 1 if he has to go round against the clock. */
   post?:{at:V;radius:number;way:1|-1;
      /** How it lies round something that is not round: a point of the loop at the angle `a`. */
      loop?(a:number):V;
      /** The same for whoever bumps into it, if what it is wound round stops him at its corners anyway. */
      stop?(a:number):V;
      /** So far away from the post he may be and still go round it. */
      far?:number}
   when?():boolean
}
interface Host{
   readonly hero:Player&{stun?:number};t:number;dirty:boolean;down:number;spill?:unknown
   readonly journal:{flags:Set<string>};readonly book:{get(id:string):{at:V}}
   readonly floor?:{loose:Stop[];add?(o:Stop):void}
   cue(kind:Sfx,at:V,tone?:number,phrase?:number):void;speak(text:string,time?:number):void
}
const sides=6,links=36
/** A loop that lies any way at all. Turned about two axes that are not its own, or all of them would cross at the same two points. */
const anyway=(r:ReturnType<typeof rng>)=>{const a=r(0,TAU),b=Math.acos(r(0,TAU)/TAU*2-1);return new T.Quaternion().setFromEuler(new T.Euler(0,a,b,'YZX'))}
/** One turn of its three threads is as long as the rope is round, however thick it is. Shorter, and it looks like a hose. */
const lay=(thick:number)=>.08/thick
export class Yarn<P extends Placed=Placed> implements Part<P>{
   readonly root=new T.Group()
   /** Which one he has in his hand, and how much of each has run out, from 0 to 1. */
   held=-1
   readonly out:number[]
   private readonly balls:T.Group[]=[]
   private readonly line:T.Mesh
   private readonly points=Array.from({length:links+1},()=>new V())
   private readonly bows:(T.Object3D|undefined)[]=[]
   private readonly burst:number[]
   /** A ball of rope is no air: he goes round it. It shrinks as it runs out. */
   private readonly bodies:Stop[]
   private last=0
   private was=0
   private creak=0
   constructor(u:Fields,readonly r:Host,readonly knots:readonly Tangle[],readonly o:{untied(k:Tangle,i:number):void;taken?(k:Tangle):void;/** Are they there at all? */there?():boolean}){
      this.out=knots.map(k=>this.has(k)?1:0);this.burst=knots.map(()=>-9)
      const there=(k:Tangle)=>()=>(o.there?.()??true)&&!this.has(k)
      this.bodies=knots.map(k=>({x:0,z:0,radius:0,bottom:0,top:0,when:()=>!k.post&&there(k)()}));r.floor?.loose.push(...this.bodies);this.embody()
      // What is wound round a house shuts its door as well. And the lens stays outside, or one sees nothing but rope.
      for(const k of knots)if(k.post&&r.floor?.add){
         const {at,radius,loop,stop=loop}=k.post,m=Math.ceil(TAU*radius/.3),y=k.at().y,s=(k.size??.5)*.95
         for(let j=0;j<m;j++){const a=TAU*j/m,e=stop?.(a)??new V(Math.cos(a)*radius,0,Math.sin(a)*radius);r.floor.add({x:at.x+e.x,z:at.z+e.z,radius:.16,bottom:y-s-.5,top:y+s+.3,when:there(k)})}
      }
      // Three threads laid round one another. From afar they run into one, before they are thinner than a dot of the picture.
      const wool=celPaint(u,`float f_=fract(patchUV.x*3.+patchUV.y*6.),fine_=min(fwidth(patchUV.x),fwidth(fract(patchUV.x+.5)))*3.+fwidth(patchUV.y)*6.,ply_=mix(sin(f_*3.1416),.70,smoothstep(.10,.55,fine_)),hair_=texture(randomField,vec2(patchUV.x*.9-patchUV.y*.35,patchUV.y*1.3+patchUV.x*.5)*2.3).r,tuft_=texture(randomField,vec2(patchUV.y*7.1,f_*.8)).g;
         base*=mix(.60,1.10,pow(ply_,.6))*(.84+.34*hair_)*(.90+.22*tuft_);ao*=mix(.74,1.,ply_);wrap=.5;rim=.55;add=C*mix(.10,.13,day)*mix(.5,1.,ply_);`)
      this.root.name='Dream yarn'
      knots.forEach((k,i)=>{
         const g=new T.Group(),b=new Draft(),r=rng(i*31+7),s=k.size??.5
         // Loops upon loops, each round another axis; or a coil, if there is a post in it.
         if(k.post){const n=Math.ceil(k.long)*2+2,w=k.post.radius+.07;for(let q=0;q<n;q++){const y=(q/(n-1)-.5)*s*1.9,on=k.post.loop,m=on?72:24;sweep(b,Array.from({length:m+1},(_,j)=>{const a=TAU*j/m,e=on?on(a):new V(Math.cos(a)*w,0,Math.sin(a)*w);return ring(new V(e.x*(1+r(-.004,.006)),e.y+y+(on?.05:.10)*Math.sin(a*(on?3:1)+q*2.1),e.z*(1+r(-.004,.006))),on?.085:.062)}),tint(r),{sides:9,divisions:m*2,length:lay(on?.085:.062)})}
            if(!k.post.loop)for(let q=0;q<4;q++){const a=q*1.6+.3;sweep(b,Array.from({length:17},(_,j)=>{const e=TAU*j/16;return ring(new V(Math.cos(a+Math.cos(e)*.42)*(w+.12),Math.sin(e)*s*.72,Math.sin(a+Math.cos(e)*.42)*(w+.12)),.058)}),tint(r),{sides:7,divisions:34,length:lay(.058)})}}
         else for(let q=0;q<15;q++){
            const axis=anyway(r),w=s*r(.62,.98),wob=r(.02,.10)
            sweep(b,Array.from({length:21},(_,j)=>{const a=TAU*j/20;return ring(new V(Math.cos(a)*w,Math.sin(a*3+q)*wob*s,Math.sin(a)*w).applyQuaternion(axis),s*r(.085,.115))}),tint(r),{sides:9,divisions:56,length:lay(s*.10)})
         }
         let bow:T.Object3D|undefined
         if(k.end){const e=new Draft();for(let q=0;q<7;q++){const axis=anyway(r),w=.30*r(.7,1);sweep(e,Array.from({length:17},(_,j)=>{const a=TAU*j/16;return ring(new V(Math.cos(a)*w,.03*Math.sin(a*3),Math.sin(a)*w).applyQuaternion(axis),.058)}),tint(r),{sides:7,divisions:34,length:lay(.058)})}
            sweep(e,[ring(new V(0,-.2,0),.055),ring(new V(.10,-.45,.10),.05),ring(new V(.02,-.75,.06),.045),ring(new V(.12,-.95,.12),.02)],tint(r),{sides:6,divisions:10,length:lay(.05)})
            bow=e.mesh(wool,'Loose end');bow.position.copy(k.end);bow.userData.noClip=bow.userData.aloft=true;this.root.add(bow)}
         this.bows.push(bow)
         const m=b.mesh(wool,'Knot');m.userData.noClip=true;g.add(m);g.userData.aloft=m.userData.aloft=true;this.root.add(g);this.balls.push(g)
      })
      const geo=new T.BufferGeometry(),n=(links+1)*(sides+1),index:number[]=[]
      for(const [name,size] of [['position',3],['normal',3],['uv',2],['color',3],['mask',3]] as const)geo.setAttribute(name,new T.BufferAttribute(new Float32Array(n*size).fill(name==='color'?.42:name==='mask'?.9:0),size).setUsage(T.DynamicDrawUsage))
      for(let j=0;j<links;j++)for(let i=0;i<sides;i++){const a=j*(sides+1)+i;index.push(a,a+1,a+sides+1,a+1,a+sides+2,a+sides+1)}
      geo.setIndex(index);this.line=new T.Mesh(geo,wool);this.line.name='Loose end';this.line.frustumCulled=false;this.line.userData.noClip=this.line.userData.aloft=true;this.root.add(this.line)
   }
   private embody(){this.knots.forEach((k,i)=>{if(k.post||this.has(k))return;const o=this.bodies[i],{x,y,z}=k.at(),r=(k.size??.5)*mix(.84,.3,this.out[i]);o.x=x;o.z=z;o.radius=r;o.bottom=y-r;o.top=y+r})}
   private has(k:Tangle){return this.r.journal.flags.has(k.id)}
   private free(k:Tangle){return !this.has(k)&&(k.when?.()??true)}
   get left(){return this.knots.filter(k=>!this.has(k)).length}
   reset(){this.held=-1;this.knots.forEach((k,i)=>{this.out[i]=this.has(k)?1:0})}
   /** What it says when he stands before one of them. */
   prompt(o:P){const i=this.knots.findIndex(k=>k.id===o.id);if(i<0)return undefined;return !this.free(this.knots[i])?'':this.held===i?'Let go':this.held<0?'Take the thread':''}
   use(o:P){
      const i=this.knots.findIndex(k=>k.id===o.id);if(i<0)return false
      if(!this.free(this.knots[i]))return true
      if(this.held===i)this.drop()
      else if(this.held<0){this.held=i;this.last=this.bearing(i);this.r.cue('slip',this.knots[i].at());this.o.taken?.(this.knots[i])}
      return true
   }
   drop(){if(this.held<0)return;this.held=-1;this.r.cue('slip',this.r.hero.p)}
   private bearing(i:number){const {post}=this.knots[i],{p}=this.r.hero;return post?Math.atan2(-(p.z-post.at.z),p.x-post.at.x):0}
   step(dt:number){
      const {r,knots,out}=this,h=r.hero
      knots.forEach((k,i)=>{const o=r.book.get(k.id);o.at.copy(k.end??k.at());if(i!==this.held&&!this.has(k))out[i]=Math.max(0,out[i]-dt*.45)})
      this.embody()
      const i=this.held;if(i<0)return
      const k=knots[i],at=k.at()
      if((h.stun??0)>0||r.down>0||r.spill||!this.free(k)){this.drop();return}
      let f=out[i]
      if(k.post){
         const b=this.bearing(i),turn=wrap(b-this.last)*k.post.way;this.last=b
         if(Math.hypot(h.p.x-k.post.at.x,h.p.z-k.post.at.z)<k.post.radius+(k.post.far??5.5))f=clamp(f+turn/(TAU*k.long))
         else f=clamp(f)
      }else f=Math.max(f,clamp((at.distanceTo(h.p)-1.1)/k.long))
      if(f>out[i]){this.creak+=f-out[i];if(this.creak>.085){this.creak=0;r.cue('coin',at,52+Math.round(f*12))}}
      out[i]=f
      if(f>=1){
         r.journal.flags.add(k.id);r.dirty=true;this.held=-1;this.burst[i]=r.t
         this.o.untied(k,i)
      }
   }
   /** Where his hand is that holds the thread, from the picture of him. */
   hand?:V
   draw(t:number,_dt=0,eye?:V){
      const {r,knots,balls,out,burst,line}=this,dt=clamp(t-this.was,0,.1);this.was=t
      balls.forEach((g,i)=>{
         const bow=this.bows[i];if(bow){bow.visible=!this.has(knots[i])&&this.held!==i;bow.scale.setScalar(1+.05*Math.sin(t*3))}
         const k=knots[i],after=r.t-burst[i],loose=burst[i]>0&&after<.9,on=!this.has(k)||loose
         g.visible=on;if(!on)return
         g.position.copy(k.at());const f=out[i],spin=this.held===i?1:0
         const size=loose?(1+after*1.4)*smooth(.9,.1,after)*.45:k.post?1:mix(1,.34,f)*(1+.03*Math.sin(t*2.1+i))*(eye?mix(.12,1,smooth(.7,2.9,eye.distanceTo(g.position))):1)
         g.scale.set(size,k.post?mix(1,.34,f)*size:size,size)
         g.rotation.y=damp(g.rotation.y,g.rotation.y+(spin?1:.1)*(k.post?0:.8),3,dt);if(!k.post)g.rotation.x=.12*Math.sin(t*.9+i)+f*5
      })
      const i=this.held
      line.visible=i>=0
      if(i<0)return
      const k=knots[i],h=r.hero,from=k.at().clone(),to=this.hand?this.hand.clone():new V(h.p.x+Math.sin(h.yaw)*.22,h.p.y+.78,h.p.z+Math.cos(h.yaw)*.22),{points}=this
      if(k.post){const b=-this.bearing(i)+k.post.way*.55,e=k.post.loop?.(b)??new V(Math.cos(b)*(k.post.radius+.09),0,Math.sin(b)*(k.post.radius+.09));from.add(e)}
      const d=from.distanceTo(to),sag=k.post?.05+.05*d*.3:mix(.34,.03,out[i])*Math.min(3,d)*.4+.03
      points.forEach((p,j)=>{const f=j/links;p.lerpVectors(from,to,f);p.y-=4*sag*f*(1-f)*(1+.12*Math.sin(t*9+f*7));p.x+=.012*Math.sin(t*13+f*21)})
      const {position,normal,uv}=line.geometry.attributes as Record<string,T.BufferAttribute>
      for(let j=0;j<=links;j++){
         // It never lies across the whole picture: where it passes the lens it is as thin as a hair.
         const w=.026*(eye?mix(.05,1,smooth(.45,3.2,eye.distanceTo(points[j]))):1)
         along.subVectors(points[Math.min(links,j+1)],points[Math.max(0,j-1)]).normalize();side.crossVectors(along,up_).normalize();rise.crossVectors(side,along)
         for(let q=0;q<=sides;q++){const a=TAU*q/sides,c=Math.cos(a),s=Math.sin(a),at=j*(sides+1)+q;normal.setXYZ(at,rise.x*c+side.x*s,rise.y*c+side.y*s,rise.z*c+side.z*s);position.setXYZ(at,points[j].x+normal.getX(at)*w,points[j].y+normal.getY(at)*w,points[j].z+normal.getZ(at)*w);uv.setXY(at,q/sides,j*d/links*2)}
      }
      position.needsUpdate=normal.needsUpdate=uv.needsUpdate=true
   }
}
const along=new V(),side=new V(),rise=new V(),up_=new V(0,1,0)
const tint=(r:ReturnType<typeof rng>)=>new T.Color(0xa79db8).lerp(new T.Color(r()<.5?0x6f6788:0xd6cfe0),r(.1,.7))
