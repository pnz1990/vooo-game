import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {Vines,barkOf,leafOf} from '../../src/art/vines'
import {oval} from '../../src/art/loft'
import {petal} from '../../src/cast/form'
import {celPaint,himself} from '../../src/cast/paint'
import type {Vooo} from '../../src/cast/vooo'
import type {Fields} from '../../src/render/field'
import type {Shades} from '../../src/render/shadow'
import {slashMark,swing,thornSword} from '../actors/blade'
import {flightTime,type Blade} from '../game/blade'
import {cageHeight,cageRadius,type RoseCage} from '../game/roses'

const inks=[[0xf2a7b8,0xf7c3cc,0xd9738c],[0xf08a5a,0xf7b183,0xc9502f],[0xf6ecd8,0xfff8ea,0xe3c08a]] as const
// A rose, the way it lies in his hands: from the garden, from the fire, and
// from the clouds.
export function rose(u:Fields,which:0|1|2){
   const b=new Draft(),r=rng(77+which),ink=inks[which],stem=new V(.02,-.26,0)
   for(const [n,wide,high,open] of [[6,.125,.05,.115],[5,.105,.085,.075],[4,.078,.105,.042],[3,.05,.112,.018]] as const)for(let k=0;k<n;k++){
      const a=(k+n*.31)/n*TAU+r(-.08,.08),d=new V(Math.sin(a),0,Math.cos(a)),foot=d.clone().multiplyScalar(.012),tip=d.clone().multiplyScalar(open+.045).setY(high)
      petal(b,foot,tip,new V(d.z,0,-d.x).multiplyScalar(wide*.62),ink[(k+n)%2],d.clone().multiplyScalar(.030).setY(-.012))
   }
   oval(b,new V(0,.07,0),.030,.042,.030,ink[2],{segments:12,steps:8})
   for(let k=0;k<5;k++){const a=k/5*TAU+.3,d=new V(Math.sin(a),0,Math.cos(a));petal(b,d.clone().multiplyScalar(.01).setY(-.005),d.clone().multiplyScalar(.10).setY(-.012),new V(d.z,0,-d.x).multiplyScalar(.020),0x5f8f45,new V(0,-.01,0))}
   sweep(b,[ring(new V(0,0,0),.012),ring(new V(-.012,-.12,.01),.010),ring(stem,.008)],new T.Color(0x5d7a3a),{sides:7,divisions:10})
   for(const s of [-1,1])petal(b,new V(-.008,-.12,.01),new V(s*.10,-.09-.02*s,.02),new V(0,.028,.01),0x6b9a4b,new V(0,-.01,.012))
   for(const [y,s] of [[-.07,1],[-.17,-1],[-.21,1]] as const)sweep(b,[ring(new V(s*.006,y,.006),.006),ring(new V(s*.030,y+.014,.006),.001)],new T.Color(0xb98a5a),{sides:5,divisions:2})
   const m=b.mesh(celPaint(u,'rim=.20;add=base*.05;'),'Rose'),g=new T.Group();m.scale.setScalar(1.15);m.rotation.set(.42,0,-.22);m.position.y=.02;g.add(m)
   return g
}
// Briars over a chest: hoops from one side to the other, and what winds its
// way round them. They stand on whatever ground there is.
export function briarCage(at:V,ground:(x:number,z:number)=>number,seed:number){
   const v=new Vines('Briars round a chest'),r=rng(seed*91+5),R=cageRadius,p=(a:number,f:number,h:number)=>new V(at.x+Math.sin(a)*R*f,at.y+h,at.z+Math.cos(a)*R*f)
   const foot=(a:number,f=1.04)=>{const q=p(a,f,0);q.y=Math.min(at.y+.4,ground(q.x,q.z))-.12;return q}
   for(let i=0;i<9;i++){
      const a=i/9*TAU+r(-.12,.12),b=a+Math.PI+r(-.55,.55),h=cageHeight*r(.90,1.10)
      v.stem([foot(a),p(a+r(-.1,.1),1.06,h*.42),p(a+r(-.2,.2),.80,h*.82),p((a+b)/2,.10,h),p(b+r(-.2,.2),.80,h*.82),p(b+r(-.1,.1),1.06,h*.42),foot(b)],{r0:.075*r(.8,1.3),r1:.06*r(.8,1.2),steps:6,ink:i%3?0x5d6b3a:0x6b5138,thorns:13,leaves:10,split:'middle',seed:seed*31+i})
   }
   for(let i=0;i<4;i++){
      const a=r(0,TAU),y=.28+.36*i
      v.stem(Array.from({length:9},(_,k)=>p(a+k/8*TAU*.94,1.10-.17*smooth(.8,1.7,y)+r(-.05,.05),y+r(-.13,.13)+.12*Math.sin(k*1.7+i))),{r0:.058,r1:.042,steps:5,ink:0x5d6b3a,thorns:14,leaves:9,split:'middle',seed:seed*53+i})
   }
   return v
}
type Bearer=Parameters<typeof swing>[3]&{t:number;readonly trail:{readonly blade:Pick<Blade,'armed'|'age'|'side'|'round'|'waves'>;readonly rose?:RoseCage}}
const spin=new T.Object3D(),many=44,most=3
// The Thorn Sword, wherever he is: at his side and in his hand, the petals it
// lets fly, and the briars that wait for it.
export class Swordplay{
   readonly root=new T.Group()
   private thorn?:T.Group
   private path?:T.Mesh
   private gusts?:T.InstancedMesh
   private crest:T.Mesh[]=[]
   private cage?:Vines
   private pulse={value:.25}
   private bits:{a:number;y:number;lag:number;turn:number;size:number}[]=[]
   // Where the sword can be found, it is made before anybody needs it.
   constructor(private readonly u:Fields,readonly run:Bearer,private readonly hero:Vooo,private readonly shades:Pick<Shades,'register'>,{here=false,ground}:{here?:boolean;ground?:(x:number,z:number)=>number}={}){
      this.root.name='Swordplay'
      const {rose:den}=run.trail
      if(den?.shut&&ground){
         this.cage=briarCage(den.chest.at,ground,den.chest.id.length).build(barkOf(u,this.pulse),leafOf(u))
         shades.register(this.cage.root,1);this.root.add(this.cage.root)
      }
      if(here||run.trail.blade.armed)this.make()
   }
   private make(){
      if(this.thorn)return
      const {u,hero,shades}=this
      this.thorn=thornSword(u);this.path=slashMark(u)
      hero.node.add(himself(this.thorn),this.path);shades.register(this.thorn,2)
      const b=new Draft(),white=new T.Color(0xffffff),r=rng(909)
      petal(b,new V(0,0,-.12),new V(0,.02,.15),new V(.095,0,0),0xe4597f,new V(0,.04,0))
      this.gusts=new T.InstancedMesh(b.geometry(),celPaint(u,'add=base*.14;rim=.12;'),many*most);this.gusts.name='A wave of petals'
      this.gusts.frustumCulled=false;this.gusts.visible=false;this.gusts.userData.noShade=true;this.gusts.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.bits=Array.from({length:many},(_,i)=>({a:mix(-1.15,1.15,(i+.5)/many)+r(-.04,.04),y:r(-.52,.62),lag:r(0,1)**2*1.3,turn:r(-9,9),size:r(.75,1.35)}))
      // The front of it: a crescent that stands up a little.
      const c=new Draft(),n=30
      for(let j=0;j<=3;j++)for(let i=0;i<=n;i++){const f=i/n,a=mix(-1.2,1.2,f),w=Math.sin(Math.PI*f)**.7,q=j/3;c.point(new V(Math.sin(a)*(1.22-.34*q*w),.42+.85*q*w-.04*Math.cos(a*2),Math.cos(a)*(1.22-.34*q*w)-.62),white,f,q,1,0,0)}
      c.join(0,n,3)
      const paint=celPaint(u,/*glsl*/`
         float f=patchUV.x,h=patchUV.y,body=smoothstep(0.,.16,f)*smoothstep(1.,.84,f)*smoothstep(1.,.35,h)*.82;
         if(body<rand(gl_FragCoord.xy)*.94+.04)discard;
         base=mix(dye(vec3(1.,.80,.70)),dye(vec3(.86,.30,.46)),smoothstep(0.,.7,h));diffuseOnly=1.;add=base*.10;`)
      paint.side=T.DoubleSide
      for(let i=0;i<most;i++){const m=c.mesh(paint,'Front of the wave');m.frustumCulled=false;m.visible=false;m.userData.noShade=true;this.crest.push(m)}
      this.root.add(this.gusts,...this.crest)
   }
   render(t:number){
      const {run,cage}=this,{blade,rose:den}=run.trail
      if(cage&&den){
         const f=den.shut?0:smooth(0,.85,den.age)
         if(cage.root.visible)cage.retreat(0,f)
         cage.root.visible=f<1&&den.chest.at.distanceToSquared(run.hero.p)<70*70
         this.pulse.value=.20+.10*Math.sin(t*1.1)
      }
      if(blade.armed)this.make()
      const {thorn,path,gusts,crest,bits}=this
      if(!thorn||!path||!gusts)return
      swing(thorn,path,this.hero,run)
      const {waves}=blade
      gusts.visible=waves.length>0
      for(let k=0;k<most;k++){
         const w=waves[k],m=crest[k]
         m.visible=!!w
         const grown=w?smooth(0,.10,w.age)*smooth(w.span,w.span-.16,w.age):0
         if(w){m.position.copy(w.p).y+=.04;m.rotation.y=w.yaw;m.scale.setScalar(Math.max(.01,grown)*(1+.25*clamp(w.age/flightTime)))}
         for(let i=0;i<many;i++){
            if(w){
               const o=bits[i],a=o.a+w.yaw,back=o.lag*smooth(0,.3,w.age),size=o.size*grown
               spin.position.set(w.p.x+Math.sin(a)*1.05-w.dir.x*(.62+back),w.p.y+.78+o.y+.14*Math.sin(t*7+i),w.p.z+Math.cos(a)*1.05-w.dir.z*(.62+back))
               spin.rotation.set(t*o.turn,a,t*o.turn*.6);spin.scale.setScalar(Math.max(.001,size))
            }else spin.scale.setScalar(.0001)
            spin.updateMatrix();gusts.setMatrixAt(k*many+i,spin.matrix)
         }
      }
      if(gusts.visible)gusts.instanceMatrix.needsUpdate=true
   }
}
