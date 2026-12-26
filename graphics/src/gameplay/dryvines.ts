import * as T from 'three'
import {Draft} from '../art/mesh'
import {blade} from '../art/petals'
import {ring,sweep} from '../art/sweep'
import {V,TAU,clamp,mix,rng,smooth} from '../math'
import {lit} from '../render/glow'
import type {Placed} from './directory'
import type {Fires,Tinder} from './fire'
import type {Mover} from './matter'
import type {Part} from './parts'
import type {Site} from './site'

// Vines that have dried up: nobody gets through, and they burn like straw.
export interface Tangle{
   id:string
   /** On the ground, in the middle. */
   at:V
   wide:number;high:number
   /** A curtain that is so deep, across the way one looks; without it, a knot all round. */
   deep?:number;yaw?:number
   strands?:number
   /** Only a bundle that holds something: one passes it. */
   soft?:boolean
   burnt?():void
}
const long=1.7
export class DryVines<P extends Placed=Placed,F=never> implements Part<P>{
   private readonly heat={value:0}
   private readonly mover?:Mover
   private readonly root=new T.Group()
   private readonly spots:V[]=[]
   constructor(readonly fires:Fires<P>,site:Site<P,F>,readonly o:Tangle){
      const {at,wide,high,deep,yaw=0,strands=Math.round(26+wide*16)}=o,b=new Draft(),r=rng(Math.round(at.x*13+at.z*5+17)),inks=[0xb08d5a,0x9a7647,0xc4a56c,0x84633f].map(c=>new T.Color(c)),c=Math.cos(yaw),s=Math.sin(yaw)
      const put=(x:number,y:number,z:number)=>new V(x*c+z*s,y,-x*s+z*c)
      for(let i=0;i<strands;i++){
         const ink=inks[i%4],thick=r(.018,.045),line:V[]=[]
         if(deep){
            // From the top down, and a few across.
            const x0=r(-wide,wide),x1=x0+r(-.7,.7),z=r(-deep,deep),n=5,flat=i%4===0,y0=r(.2,high*.9)
            for(let j=0;j<=n;j++){const f=j/n;line.push(flat?put(mix(-wide,wide,f),y0+r(-.24,.24)*.45+.2*Math.sin(f*5+i),z*Math.cos(f*4+i)):put(mix(x0,x1,f)+r(-.14,.14)*.62,mix(high*r(.94,1.06),-.06,f),z+r(-.10,.10)*.7))}
         }else{
            const a=r(0,TAU),turn=r(1.6,4.2)*(r()<.5?-1:1),y0=r(0,high*.55),y1=r(high*.35,high),n=9
            for(let j=0;j<=n;j++){const f=j/n,e=a+turn*f,w=wide*(.88+.16*Math.sin(f*7+i))*(1-.22*f);line.push(put(Math.cos(e)*w,mix(y0,y1,f)+.10*Math.sin(f*9+i),Math.sin(e)*w))}
         }
         const last=line.length-1;sweep(b,line.map((p,j)=>ring(p,thick*(j===0||j===last?.12:1.08-.3*Math.abs(j/last-.5)))),ink,{sides:7,divisions:line.length*4,length:2,ribs:(q,v)=>1+.05*Math.sin(2*q+v*23+i)+.04*Math.sin(3*q-v*41)})
         // Thorns that are leaves which have curled up.
         for(const p of line)if(r()<.7){
            const l=r(.10,.20),e=r(0,TAU),d=new V(Math.cos(e),r(-.8,.1),Math.sin(e)).normalize()
            blade(b,p.clone(),p.clone().addScaledVector(d,l),new V(0,l*.30,0),new V(-d.z,.3,d.x).normalize().multiplyScalar(l*.26),ink.clone().multiplyScalar(.78),ink.clone().multiplyScalar(1.12),{rows:6,cols:2,taper:.7,crease:-.55,curl:.5,weight:r()})
         }
      }
      for(let i=0;i<12;i++)this.spots.push(deep?put(r(-wide,wide),r(.1,high*.8),0):put(Math.cos(i)*wide*.9,r(.1,high*.7),Math.sin(i)*wide*.9))
      const m=b.mesh(lit(site.u,this.heat,`
         float e_=texture(randomField,vec2(P.x+P.z*.7,P.y)*.31).g*.75+texture(randomField,vec2(P.x-P.z,P.y)*1.3).r*.25,k_=heat*1.5-.32;
         if(heat>.001&&e_<k_)discard;
         base*=.72+.5*texture(randomField,vec2(patchUV.x*2.,patchUV.y*.4)).g;
         base=mix(base,vec3(.045,.03,.03),smoothstep(k_+.26,k_+.10,e_)*step(.001,heat));
         add=vec3(1.7,.62,.12)*smoothstep(k_+.09,k_+.01,e_)*step(.001,heat);rim=.22;`),'Dry vines')
      m.material.side=T.DoubleSide;m.userData.noClip=true
      this.root.name='Dry vines';this.root.position.copy(at);this.root.add(m)
      if(o.soft)site.show(this.root,true)
      else{
         const wall=new T.Mesh(deep?new T.BoxGeometry(wide*2,high,Math.max(.3,deep*2)):new T.CylinderGeometry(wide*.92,wide,high,14),new T.MeshBasicMaterial({visible:false}))
         wall.position.y=high/2;if(deep)wall.rotation.y=yaw;wall.castShadow=false;this.root.add(wall);this.mover=site.mover(this.root,q=>q===wall)
      }
      const tinder:Tinder={id:o.id,at:at.clone(),wide:deep?wide*.6:wide,high,burnt:()=>o.burnt?.()}
      fires.add({tinder:[tinder]});fires.running.push(()=>this.flames());this.reset()
   }
   private get age(){const {fires,o}=this;return fires.r.journal.flags.has(o.id)?fires.r.t-(fires.since.get(o.id)??-99):-1}
   get gone(){return this.age>long*.55}
   reset(){this.show()}
   private show(){
      const a=this.age;this.heat.value=a<0?0:clamp(a/long);this.root.visible=a<long
      if(this.mover)this.mover.on=a<long*.5
   }
   before(){this.show()}
   private readonly spot=new V()
   private *flames(){
      const a=this.age;if(a<0||a>long*1.15)return
      const k=smooth(0,.25,a)*smooth(long*1.15,long*.6,a)
      for(const p of this.spots)yield {at:this.spot.copy(p).add(this.o.at),size:(.7+.3*Math.sin(p.x*7+p.y*9))*k*1.25}
   }
}
