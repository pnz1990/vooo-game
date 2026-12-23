import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {celPaint} from '../../src/cast/paint'
import type {Vooo} from '../../src/cast/vooo'
import type {Fields} from '../../src/render/field'
import type {Journal} from '../game/journal'
import {squall,type Gifts} from '../game/gifts'
import {scarfIn} from '../game/wares'
import {hardHat} from './cap'
import {rubberDuck} from './duck'

const pale=0xffe7a6
interface Bearer{readonly hero:{p:V};readonly journal:Journal;readonly gifts:Pick<Gifts,'has'|'burst'|'capped'|'swam'>;readonly spill?:{at:V;age:number};readonly trail:{prize?:{id?:string}|unknown;revealAge:number}}
// The buckler he has carried since the first island, with the storm let into
// it: the walnut has gone to blue slate, and three arms of a whirl run from
// the boss out to the rim.
export function gild(m:T.Mesh){
   if(m.userData.gilt)return m
   m.geometry=m.geometry.clone();m.userData.gilt=true
   const c=m.geometry.getAttribute('color') as T.BufferAttribute,at=m.geometry.getAttribute('position'),tint=new T.Color(),slate=new T.Color(0x2b6aa3),light=new T.Color(0xffd873)
   for(let i=0;i<c.count;i++){
      tint.fromBufferAttribute(c,i)
      const bright=Math.max(tint.r,tint.g,tint.b),r=Math.hypot(at.getX(i)/.37,at.getY(i)/.41)
      if(bright<.5&&r<.9)tint.copy(slate).multiplyScalar(.70+.42*r)
      else if(bright>=.35)tint.lerp(light,.6)
      c.setXYZ(i,tint.r,tint.g,tint.b)
   }
   const b=new Draft(),pearl=new T.Color(pale),p=new V()
   for(let k=0;k<3;k++){
      const q=b.count
      for(let j=0;j<=18;j++)for(let i=-1;i<=1;i++){
         const f=j/18,r=mix(.30,.86,f),a=k*TAU/3+.52+1.75*f+i*.21*Math.sin(Math.PI*clamp(f*1.02))**.8*(1-.45*f)
         // The shell is a shallow cup. Lie on it, a hair above the paint.
         const x=Math.sin(a),y=Math.cos(a),deep=r<.62?mix(.119,.074,r/.62):mix(.074,.046,(r-.62)/.223)
         p.set(x*.342*(1+.166*y)*r,(y*.399+.043*x*x-.041*smooth(.71,1,-y)**2)*r,deep+.005+(i?0:.004));b.point(p,pearl,i,f,.98)
      }
      b.join(q,2,18,true)
   }
   const whirl=b.mesh(m.material as T.Material,'Whirl');m.add(whirl)
   return m
}
function sparkle(){
   const b=new Draft(),white=new T.Color(0xfff0b8),k=b.point(new V(),white)
   for(let i=0;i<8;i++){const a=i*TAU/8;b.point(new V(Math.sin(a),Math.cos(a),0).multiplyScalar(i%2?.2:1),white)}
   for(let i=0;i<8;i++)b.triangle(k,k+1+(i+1)%8,k+1+i)
   return b.geometry()
}
interface Mote{at:V;v:V;born:number;life:number;size:number}
// What the prizes do that one can see: the ring of the storm, and the tail
// of the comet.
export class Boons{
   readonly root=new T.Group()
   private ring:T.Mesh
   private spent={value:9}
   private tail:T.InstancedMesh
   private motes:Mote[]=Array.from({length:110},()=>({at:new V(),v:new V(),born:-9,life:1,size:0}))
   private next=0
   private owed=0
   private last=new V()
   private tip=new V()
   private spin=new T.Object3D()
   private r=rng(4471)
   private worn='sky'
   // The hard hat on his head, and the one that flies off when it is hit.
   private hat:T.Mesh
   private lost:T.Mesh
   private fled=9
   // What comes up under him when he has fallen in.
   private duck:T.Mesh
   private from=new V()
   constructor(u:Fields,readonly run:Bearer,readonly hero:Vooo,readonly buckler:T.Mesh){
      const b=new Draft(),white=new T.Color(0xffffff),p=new V()
      for(let j=0;j<=5;j++)for(let i=0;i<=72;i++){const a=i*TAU/72;p.set(Math.sin(a)*(.72+.28*j/5),.55*Math.sin(j/5*Math.PI)*.4,Math.cos(a)*(.72+.28*j/5));b.point(p,white,i/72,j/5,1,0,0)}
      b.join(0,72,5)
      this.ring=b.mesh(celPaint(u,/*glsl*/`
         float f=patchUV.y,a=patchUV.x*6.2831853,left=sat(1.-spent_/.5);
         float curl=sin(a*9.+f*7.-spent_*26.)*.5+.5;
         float body=smoothstep(0.,.5,f)*smoothstep(1.,.86,f)*(.42+.58*curl)*left;
         if(body<rand(gl_FragCoord.xy)*.96+.02)discard;
         base=mix(dye(vec3(.42,.72,.98)),dye(vec3(1.,.93,.70)),smoothstep(.5,.92,f));
         diffuseOnly=1.;add=base*.55;`.replaceAll('spent_','spentStorm'),{spentStorm:this.spent}),'The storm in the shield')
      const material=this.ring.material as T.ShaderMaterial
      material.fragmentShader='uniform float spentStorm;\n'+material.fragmentShader
      this.ring.frustumCulled=false;this.ring.visible=false
      this.tail=new T.InstancedMesh(sparkle(),celPaint(u,'diffuseOnly=1.;base=mix(base,dye(vec3(1.,.74,.32)),.5);add=base*1.15;'),this.motes.length)
      this.tail.name='Tail of the comet';this.tail.frustumCulled=false;this.tail.instanceMatrix.setUsage(T.DynamicDrawUsage);this.tail.visible=false
      this.root.add(this.ring,this.tail)
      this.hat=hardHat(u);this.hat.visible=false;this.hat.position.set(-.003,.226,-.012);this.hat.rotation.x=-.13
      this.lost=this.hat.clone();this.lost.name='A cap in the air';this.root.add(this.lost)
      this.duck=rubberDuck(u);this.duck.visible=false;this.root.add(this.duck)
   }
   // The scarf he has chosen, or the one he came with.
   dress(){
      const {id,tint}=scarfIn(this.run.journal.flags,this.run.gifts.has('comet'))
      if(id===this.worn)return
      this.worn=id
      if(tint)this.hero.scarf.dye(...tint);else this.hero.scarf.plain()
   }
   // One knock, and it hops off his head, turns over, and is gone until the
   // next lantern.
   private topple(dt:number){
      const {hat,lost,run,from}=this,on=run.gifts.capped&&!(run.trail.prize&&run.trail.revealAge<1.2)
      if(hat.visible&&!on&&!run.trail.prize&&run.gifts.has('cap')){this.fled=0;hat.getWorldPosition(from)}
      if(!hat.parent)this.hero.rig.head.add(hat)
      hat.visible=on
      const f=this.fled+=dt
      lost.visible=f<1.05
      if(!lost.visible)return
      lost.position.copy(from);lost.position.y+=3.5*f-4.6*f*f;lost.position.x+=.7*f;lost.rotation.set(f*9,f*3,f*2);lost.scale.setScalar(smooth(1.05,.75,f))
   }
   render(t:number,dt:number,camera:T.Camera){
      const {run,ring,hero}=this,{gifts,hero:h}=run,{at,age}=gifts.burst
      if(gifts.has('storm'))gild(this.buckler)
      ring.visible=age<.5&&!run.trail.prize
      if(ring.visible){
         this.spent.value=age
         const w=squall*(1-(1-clamp(age/.42))**3)
         ring.position.copy(at).y+=.12+.3*age;ring.scale.set(Math.max(.2,w),1+1.4*clamp(age/.3),Math.max(.2,w))
      }
      this.topple(dt)
      const spill=run.spill,duck=this.duck
      duck.visible=!!spill&&gifts.swam<1.2
      if(spill&&duck.visible){
         const f=smooth(.10,.42,spill.age)
         duck.position.copy(spill.at).y+=.16+.05*Math.sin(t*7)-.7*(1-f);duck.rotation.set(.05*Math.sin(t*6),t*1.4,.09*Math.sin(t*5));duck.scale.setScalar(1.9*f+.02)
      }
      if(run.trail.prize&&run.trail.revealAge<1.2)return
      this.dress()
      if(!gifts.has('comet')){this.last.copy(h.p);return}
      const {tail,motes,tip,spin,r}=this
      hero.scarf.end(tip)
      const pace=dt>0?tip.distanceTo(this.last)/dt:0
      if(!run.trail.prize&&pace>2.9&&pace<60&&dt>0){
         this.owed=Math.min(6,this.owed+dt*mix(22,62,smooth(3.4,7,pace)))
         for(;this.owed>=1;this.owed--){
            const m=motes[this.next=(this.next+1)%motes.length],f=r(0,1)
            m.at.lerpVectors(this.last,tip,f).add(new V(r(-.09,.09),r(-.09,.09),r(-.09,.09)))
            m.v.set(r(-.24,.24),r(-.05,.34),r(-.24,.24));m.born=t;m.life=r(.7,1.7);m.size=r(0,1)<.16?r(.11,.15):r(.035,.085)
         }
      }
      this.last.copy(tip)
      let n=0
      for(const m of motes){
         const f=(t-m.born)/m.life
         if(f<0||f>=1)continue
         spin.position.copy(m.at).addScaledVector(m.v,(t-m.born));spin.quaternion.copy(camera.quaternion);spin.rotateZ(t*1.6+m.size*90)
         spin.scale.setScalar(m.size*smooth(0,.035,f)*(1-f)**.8*(.8+.2*Math.sin(t*17+m.size*400)));spin.updateMatrix()
         tail.setMatrixAt(n++,spin.matrix)
      }
      tail.count=n;tail.visible=n>0;tail.instanceMatrix.needsUpdate=true
   }
}
