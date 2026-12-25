import * as T from 'three'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {stand,type Instance} from '../environment/instances'
import {V,TAU,clamp,mix,rng,smooth} from '../math'
import type {Sfx} from '../../../src/audio/audio'
import type {Placed} from './directory'
import type {Mover} from './matter'
import type {Part} from './parts'
import type {Site} from './site'

// A bridge of boards on two ropes that lies rolled up at one end, until
// something lets it go. Then it rolls across, board by board.
export interface Roll{
   /** Where it lies rolled up, and where it is going. */
   from:V;to:V
   sag?:number;wide?:number
   when():boolean
   seconds?:number
}
const every=.44,thick=.125,core=.20
export class RolledBridge<P extends Placed=Placed,F=never> implements Part<P>{
   f:number
   readonly long:number
   private readonly n:number
   private readonly boards:T.InstancedMesh
   private readonly rails:T.InstancedMesh
   private readonly mover:Mover
   private readonly flat=new V()
   private last=-9
   constructor(readonly r:{t:number;cue(kind:Sfx,at:V):void},site:Site<P,F>,readonly o:Roll,wood:T.Material,rope:T.Material){
      const {wide=1.05,from,to}=o,d=rng(29)
      this.flat.subVectors(to,from).setY(0).normalize()
      let long=0;const p=this.at(0),q=new V();for(let i=1;i<=60;i++){this.at(i/60,q);long+=p.distanceTo(q);p.copy(q)}
      this.long=long;this.n=Math.round(long/every)
      // A board with a bit of both ropes under it, along z. Feet are at zero.
      const plank=new Draft(),rail=new Draft(),cord=new T.Color(0xb79a68),white=new T.Color(0xa98766)
      const us=[-1,-.98,-.8,-.4,0,.4,.8,.98,1],vs=[-1,-.86,-.3,.3,.86,1]
      for(const top of [1,0]){const first=plank.count
         for(const v of vs)for(const u of us){const e=Math.max(Math.abs(u)>.97?1:0,Math.abs(v)>.85?1:0);plank.point(new V(u*(wide+.09),top?-.018*e-.012*Math.cos(u*2.6+v):-.078+.012*e,v*every*.455),white,v*.5+.5,u*wide*1.1,top?1-.22*e:.6,0,.3)}
         plank.join(first,us.length-1,vs.length-1,!top)}
      const m=us.length,a0=0,b0=us.length*vs.length;for(let i=0;i<m-1;i++){plank.quad(a0+i,a0+i+1,b0+i+1,b0+i);const k=(vs.length-1)*m;plank.quad(a0+k+i,a0+k+i+1,b0+k+i+1,b0+k+i,true)}
      for(let j=0;j<vs.length-1;j++)for(const [i,flip] of [[0,true],[m-1,false]] as const)plank.quad(a0+j*m+i,a0+(j+1)*m+i,b0+(j+1)*m+i,b0+j*m+i,flip)
      for(const e of [-1,1])sweep(plank,[ring(new V(e*wide*.86,-.10,-every*.52),.034),ring(new V(e*wide*.86,-.10,every*.52),.034)],cord,{sides:6,divisions:2})
      for(const e of [-1,1]){
         sweep(rail,[ring(new V(e*(wide+.02),.95,-every*.53),.030),ring(new V(e*(wide+.02),.95,every*.53),.030)],cord,{sides:6,divisions:2})
         sweep(rail,[ring(new V(e*(wide+.02),-.06,0),.016),ring(new V(e*(wide+.05),.45,.05),.016),ring(new V(e*(wide+.02),.95,0),.016)],cord,{sides:5,divisions:4})
      }
      const list=():Instance[]=>Array.from({length:this.n},()=>({mat:new T.Matrix4(),ink:new T.Color().setScalar(d(.82,1.14))}))
      const group=new T.Group();group.name='Rolled bridge'
      this.boards=stand(group,'Boards',plank.geometry(),wood,list(),120,true);this.rails=stand(group,'Rails',rail.geometry(),rope,list(),90,false)
      for(const m of [this.boards,this.rails]){m.userData.loose=true;m.frustumCulled=false}
      site.show(group,true)
      const walk=new Draft(),none=new T.Color(1,1,1),steps=24
      for(let i=0;i<=steps;i++){this.at(i/steps,p);const s=new V(-this.flat.z,0,this.flat.x);for(const [x,y] of [[-wide-.10,0],[wide+.10,0]])walk.point(p.clone().addScaledVector(s,x).setY(p.y+y),none)}
      walk.join(0,1,steps)
      const sheet=walk.mesh(new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}),'Way');sheet.castShadow=false
      const root=new T.Group();root.add(sheet);this.mover=site.mover(root)
      this.f=o.when()?1:0;this.lay()
   }
   /** Along it, from one end to the other. */
   at(k:number,out=new V()){const {from,to,sag=.7}=this.o;return out.lerpVectors(from,to,k).setY(mix(from.y,to.y,k)-sag*4*k*(1-k))}
   get open(){return this.f>=1}
   reset(){this.f=this.o.when()?1:0;this.lay()}
   before(dt:number){
      if(!this.o.when()||this.f>=1)return
      const {r}=this;this.f=Math.min(1,this.f+dt/(this.o.seconds??2.6))
      if(r.t-this.last>.16&&this.f<1){this.last=r.t;r.cue('tick',this.at(this.f))}
      if(this.f>=1)r.cue('thud',this.o.to)
      this.lay()
   }
   private lay(){
      const {long,n,f,flat}=this,k=f*f*(3-2*f),front=k*long,rest=long-front,outer=Math.sqrt(core*core+rest*thick/Math.PI)
      const p=new V(),q=new V(),tan=new V(),up=new V(),m=new T.Matrix4(),lift=new T.Matrix4(),side=new V(-flat.z,0,flat.x),x=new V(),t2=new V(),n2=new V()
      this.mover.on=f>=1
      for(let i=0;i<n;i++){
         const s=(i+.5)*every*long/(n*every),e=Math.min(s,front)/long
         this.at(e,p);this.at(Math.min(1,e+.004),q);this.at(Math.max(0,e-.004),x);tan.subVectors(q,x).normalize();up.crossVectors(side,tan).normalize();if(up.y<0)up.negate()
         const d=s-front
         if(d>0){
            // Still on the roll: round and round, from the outside in.
            const w=Math.sqrt(Math.max(core*core*.6,outer*outer-d*thick/Math.PI)),a=TAU/thick*(outer-w)
            p.addScaledVector(up,outer).addScaledVector(tan,Math.sin(a)*w).addScaledVector(up,-Math.cos(a)*w)
            t2.copy(tan).multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a));n2.copy(up).multiplyScalar(Math.cos(a)).addScaledVector(tan,-Math.sin(a))
         }else{
            t2.copy(tan);n2.copy(up)
            // It swings a little until it has come to rest.
            if(f<1)p.y+=.16*Math.sin(s*1.1-f*22)*smooth(0,3,-d)*(1-f)
         }
         m.makeBasis(x.crossVectors(n2,t2),n2,t2).setPosition(p);this.boards.setMatrixAt(i,m)
         lift.makeScale(1,Math.max(.001,clamp(-d*.7)),1);this.rails.setMatrixAt(i,m.multiply(lift))
      }
      this.boards.instanceMatrix.needsUpdate=this.rails.instanceMatrix.needsUpdate=true

   }
}
