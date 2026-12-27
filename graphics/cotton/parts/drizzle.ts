import * as T from 'three'
import {oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {flavours,flossOf,heap} from '../../src/environment/floss'
import type {Part} from '../../src/gameplay/parts'
import {V,TAU,clamp,damp,smooth,wrap} from '../../src/math'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {corner} from '../stage/land'

// A small grey cloud, behind the hill where nobody goes. Floss melts wherever it cries, so everybody has sent it away.
// It is afraid of whoever moves, and curious about whoever does not.
const high=1.35,leash=7,near=2.1,drops=16
export class Drizzle implements Part<Place>{
   readonly p=new V(corner.x,corner.y+high,-corner.n)
   private readonly root=new T.Group()
   private readonly body=new T.Group()
   private readonly rain:T.InstancedMesh
   private readonly pose=new T.Object3D()
   private readonly glad={value:0}
   private readonly place:Place
   private quiet=0
   private scare=0
   private frights=0
   private yaw=Math.PI/2
   private fast=0
   private met=false
   private readonly go=new V()
   constructor(readonly r:Run,isle:Isle){
      const {site}=isle,{u}=site,d=new Draft(),face=new Draft(),ink=0x3a3550
      this.place=site.book.get('drizzle')
      heap(d,[{x:0,y:0,z:0,r:.46},{x:-.42,y:-.06,z:-.02,r:.32},{x:.43,y:-.04,z:-.04,r:.33},{x:-.18,y:.27,z:-.05,r:.32},{x:.22,y:.30,z:-.04,r:.28},{x:.04,y:-.04,z:-.30,r:.34}],flavours.grey,{seed:12,from:2,rough:.42})
      const fluff=flossOf(u,'base=mix(C,base,.55);base=mix(base,mix(base,dye(vec3(1.,.90,.96)),.72),glad);thin=1.;add+=base*(.16+.10*glad)*(1.-.4*A.y);',{glad:this.glad});fluff.fragmentShader='uniform float glad;\n'+fluff.fragmentShader
      for(const e of [-1,1]){
         oval(face,new V(e*.155,.045,.425),.060,.076,.026,ink,{segments:24,steps:14})
         oval(face,new V(e*.140,.072,.450),.020,.024,.009,0xffffff,{segments:14,steps:8})
         // The brows of somebody who is sorry.
         sweep(face,[ring(new V(e*.075,.205,.445),.014),ring(new V(e*.150,.180,.440),.018),ring(new V(e*.235,.105,.405),.011)],new T.Color(0x6b6f86),{sides:8,divisions:8})
         oval(face,new V(e*.265,-.055,.405),.050,.030,.014,0xe89ab4,{segments:18,steps:8})
      }
      sweep(face,Array.from({length:7},(_,i)=>{const f=i/6*2-1;return ring(new V(f*.055,-.075+.020*(1-f*f),.462),.0105)}),new T.Color(ink),{sides:7,divisions:12})
      this.body.add(d.mesh(fluff,'Fluff'),face.mesh(celPaint(u),'Face of the cloud'))
      const g=new T.SphereGeometry(.026,10,8);g.scale(1,1.7,1)
      this.rain=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0xaecbf2,transparent:true,opacity:.8}),drops);this.rain.name='Its tears';this.rain.frustumCulled=false;this.rain.userData.noShade=this.rain.userData.noClip=true
      this.root.name='Drizzle';this.root.add(this.body);site.show(this.root,true);site.show(this.rain,true)
      this.reset()
   }
   get friend(){return this.r.journal.carries('rain')}
   /** It has come, and it stays as long as nobody makes a sudden move. */
   get here(){return this.quiet>0&&this.p.distanceTo(this.r.hero.p)<near+1.2}
   reset(){this.p.set(corner.x,corner.y+high,-corner.n);this.quiet=this.scare=this.fast=0;this.follow()}
   private follow(){const {at}=this.place;at.set(this.p.x,this.r.floor?.surface(this.p.x,this.p.z,this.p.y+.4)??corner.y,this.p.z)}
   step(dt:number){
      const {r,p,go}=this,h=r.hero,dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz),pace=Math.hypot(h.v.x,h.v.z)
      this.scare=Math.max(0,this.scare-dt)
      if(d>26&&!this.friend){this.quiet=0;if(Math.hypot(p.x-corner.x,p.z+corner.n)>.2){go.set(corner.x-p.x,0,-corner.n-p.z).multiplyScalar(.6);p.addScaledVector(go,dt)}this.follow();return}
      if(!this.met&&d<13){this.met=true;r.journal.flags.add('saw:drizzle');r.dirty=true;if(!this.friend)r.speak('Psst! There is a little cloud. And it is crying.',3.8)}
      const still=pace<.25&&h.grounded&&!h.guard&&r.shotsFired===this.shots;this.shots=r.shotsFired
      go.set(0,0,0)
      if(this.friend){
         // It is not afraid any more. It hangs about where it lives, and comes to say hello.
         if(d<11&&d>2.0)go.set(dx/d,0,dz/d).multiplyScalar(Math.min(1.7,(d-1.9)*1.4))
         else if(d>=11)go.set(corner.x-p.x,0,-corner.n-p.z).clampLength(0,1.2)
         this.quiet=1
      }else if(r.chat||r.teaching||r.trail.busy)this.quiet=Math.max(this.quiet,.5)
      else if(still&&d<15){
         this.quiet+=dt
         if(this.quiet>1.1&&this.scare<=0&&d>near-.25)go.set(dx/d,0,dz/d).multiplyScalar(Math.min(1.5,.35+.5*(this.quiet-1.1))*smooth(near-.35,near+.5,d))
      }else if(d<8.4&&(pace>1.3||!h.grounded||!still&&d>near+.8)){
         if(this.quiet>1.6||this.scare<=0&&d<5.5){
            r.cue('slip',p);this.frights++;this.scare=1.6
            if(this.frights===2)r.speak('It is afraid of us. What if we simply stand still for once?',4.4)
            else if(this.frights%4===0)r.speak('Hands off everything. Not one step. Let it come to us.',4)
         }
         this.quiet=0
         const l=Math.max(.3,d);go.set(-dx/l,0,-dz/l).multiplyScalar(4.4*smooth(8.6,5,d))
      }else if(this.quiet>0&&!still)this.quiet=Math.max(.01,this.quiet-dt)
      // Never further from its corner than it knows its way.
      const x=p.x+go.x*dt-corner.x,z=p.z+go.z*dt+corner.n,far=Math.hypot(x*1.5,z)
      if(far>leash&&!this.friend){const k=leash/far;go.set((corner.x+x*k-p.x)/dt,0,(-corner.n+z*k-p.z)/dt).clampLength(0,4.4)
         // Cornered it slips by, over his head.
         if(this.scare>0&&d<3)go.set(-dz/Math.max(.3,d),0,dx/Math.max(.3,d)).multiplyScalar(4.2)}
      p.x+=go.x*dt;p.z+=go.z*dt
      const floor=r.floor.surface(p.x,p.z,p.y+.6);p.y=damp(p.y,Math.max(floor,corner.y)+high+(this.scare>0?.9:0)+.06*Math.sin(r.t*1.7),this.scare>0?5:2.4,dt)
      this.yaw+=wrap((this.scare>0?Math.atan2(go.x,go.z):Math.atan2(dx,dz))-this.yaw)*(1-Math.exp(-6*dt));this.fast=damp(this.fast,go.length(),6,dt)
      this.follow()
   }
   private shots=0
   draw(t:number,dt:number){
      const {root,body,p,rain,pose}=this
      this.glad.value=damp(this.glad.value,this.friend?1:0,1.2,dt)
      const f=clamp(this.fast/4.4),beat=Math.sin(t*2.6),sob=this.friend?0:Math.max(0,Math.sin(t*1.3))**6
      root.position.copy(p);root.rotation.y=this.yaw
      body.scale.set(1+.03*beat+.10*sob,1-.03*beat-.12*sob-.10*f,1+.03*beat+.16*f);body.rotation.set(.20*f,0,.05*Math.sin(t*1.1))
      if(!(rain.visible=!this.friend||this.r.weather.raining))return
      for(let i=0;i<drops;i++){
         const s=(t*1.35+i*.6180)%1,a=i*2.39996+Math.floor(t*1.35+i*.6180)*1.7,o=.42*Math.sqrt((i*.37)%1)
         pose.position.set(p.x+Math.cos(a)*o,p.y-.22-s*s*(high-.2),p.z+Math.sin(a)*o);pose.scale.setScalar(smooth(0,.12,s)*smooth(1,.93,s)+.001);pose.updateMatrix();rain.setMatrixAt(i,pose.matrix)
      }
      rain.instanceMatrix.needsUpdate=true;void TAU
   }
}
