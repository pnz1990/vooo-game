import * as T from 'three'
import {V,clamp,damp,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {eye,gateAt,inKnot,knot} from '../stage/canopy'
import {blossom} from './props'
import {lit} from '../../src/render/glow'
import {sheer} from '../../src/render/shy'

// The watcher in the knot. An old branch broke off there, and over the years
// the scar has become a face: an eye that sleeps, and under it a mouth that
// is a door. It only opens the one while it can see you with the other.
const size=.98,lid=1.055
const bark=new T.Color(0x8a5f56),rosy=new T.Color(0xc27c78),deep=new T.Color(0x5b3a41),lip=new T.Color(0xc9727a)
function ball(u:Fields,heat:{value:number},wide:{value:number}){
   const b=new Draft(),c=new T.Color(1,1,1),rows=26,cols=48
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const a=i/cols*Math.PI*2,s=j/rows*2.1,n=new V(Math.sin(s)*Math.cos(a),Math.sin(s)*Math.sin(a),Math.cos(s));b.point(n.clone().multiplyScalar(size),c,a,s,1,0,0,n)}
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*(cols+1)+i;b.quad(k,k+cols+1,k+cols+2,k+1)}
   const m=celPaint(u,/*glsl*/`
      float a=patchUV.x,s=patchUV.y,fibre=texture(randomField,vec2(a*.9549,s*.35)).r*.6+texture(randomField,vec2(a*2.2282+.3,s*.9)).g*.4;
      // The pupil is a blossom. It is wide while the eye is on somebody.
      float bud=wide*(.80+.20*cos(a*5.)-.05*cos(a*10.));
      vec3 white_=mix(dye(vec3(.985,.945,.87)),dye(vec3(.90,.70,.68)),smoothstep(.62,1.30,s)*.8);
      vec3 rose_=mix(dye(vec3(.93,.60,.36)),dye(vec3(.70,.27,.36)),smoothstep(.26,.58,s+.16*(fibre-.5)));
      rose_=mix(rose_,dye(vec3(1.,.83,.50)),smoothstep(.42,.70,fibre)*smoothstep(.60,.30,s)*.75);
      float in_=smoothstep(.626,.612,s);
      base=mix(white_,rose_,in_);
      base=mix(base,dye(vec3(.30,.12,.20)),max(smoothstep(.555,.612,s)*in_,smoothstep(.014,-.014,s-bud)));
      base=mix(base,dye(vec3(.34,.15,.22)),smoothstep(.03,.0,s-bud)*.6);
      rim=.12;wrap=.42;spice=.1;
      add=base*(.16+in_*heat*(.35+.5*fibre))*mix(.7,1.,day);`,{heat,wide})
   m.fragmentShader='uniform float heat,wide;\n'+m.fragmentShader
   return b.mesh(m,'Eye')
}
// Half a shell that turns on the corners of the eye. Its rim is thick, and
// where another eye has lashes this one has twigs in flower.
function cover(u:Fields,upper:boolean){
   const root=new T.Group(),b=new Draft(),t=new Draft(),c=new T.Color(),cols=40,rows=22,s_=upper?1:-1,p=new V()
   const at=(x:number,a:number,r:number,out:V)=>out.set(Math.sin(x)*r,s_*Math.cos(x)*Math.sin(a)*r,Math.cos(x)*Math.cos(a)*r)
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      // The first rows roll round the edge.
      const x=(i/cols-.5)*Math.PI*.995,a=j<4?0:(j-4)/(rows-4)*2.3,edge=j<4?[-.10,-.055,0,.012][j]:0,fold=.028*Math.abs(Math.sin(a*8.5))**.6*smooth(0,.14,a)*Math.cos(x),r=lid+edge+(j>=4?fold+.030*Math.exp(-((a/.10)**2)):.03*(j/3))
      at(x,j<4?-.012*(3-j)*(j<2?-1:1)*0+a:a,r,p)
      const groove=smooth(.004,.026,fold)
      c.copy(rosy).lerp(bark,smooth(.02,.5,a)).lerp(deep,.55*(1-groove)*smooth(.05,.2,a)).lerp(lip,.8*smooth(.10,0,a))
      b.point(p,c,x*2,a*2,mix(.72,1,groove),.2,.2)
   }
   b.join(0,cols,rows,!upper)
   const wood=new T.Color(0x5e4038)
   if(upper)for(let i=-5;i<=5;i++){
      const x=i*.215,root_=at(x,.02,lid+.02,new V()),out=new V(Math.sin(x)*.9,.10+.10*Math.abs(i%2),Math.cos(x)).normalize(),l=.40-.022*Math.abs(i),bend=root_.clone().addScaledVector(out,l*.55),tip=bend.clone().addScaledVector(out,l*.4).add(new V(0,.16*l+.05,0))
      sweep(t,[ring(root_,.030),ring(bend,.020),ring(tip,.008)],wood,{sides:6,divisions:8})
      blossom(t,tip,new V(Math.cos(x),0,-Math.sin(x)),new V(0,1,0),i%2?.085:.115,i%2?0xf6b8bd:0xffd6d4)
   }
   root.add(b.mesh(celPaint(u,sheer+'vec3 g=brush(patchUV*vec2(.9,1.6));base*=.82+.40*g.r;rim=.24;wrap=.16;spice=.45;'),upper?'Upper lid':'Lower lid'))
   if(upper)root.add(t.mesh(celPaint(u,sheer+'rim=.22;wrap=.34;spice=.3;add=base*.10*day;'),'Lashes'))
   return root
}
// The mouth. Two lips of bark meet in a smile, and draw back up and down.
const half=knot.door.half,shoulder=knot.door.tall-half,out0=gateAt-.10
const roof=(s:number)=>shoulder+Math.sqrt(Math.max(0,half*half-s*s)),smile=(s:number)=>.72+.56*(s/half)**2
function lips(u:Fields){
   const b=new Draft(),cols=34,rows=20,roll=8,white=new T.Color(1,1,1),spots:{s:number;v:number;k:number;upper:boolean}[]=[]
   for(const upper of [true,false]){
      const k0=b.count
      for(let j=0;j<=rows+roll;j++)for(let i=0;i<=cols;i++){const s=(i/cols*2-1)*(half+.10);b.point(new V(),white,s,j/(rows+roll),1,0,0);spots.push({s,v:Math.min(1,j/rows),k:Math.max(0,j-rows)/roll,upper})}
      b.join(k0,cols,rows+roll,upper)
   }
   const m=b.mesh(celPaint(u,sheer+/*glsl*/`
      vec3 g=brush(vec2(patchUV.x*1.1+A.z*3.,patchUV.y*3.4));
      base=mix(dye(vec3(.545,.375,.335)),dye(vec3(.80,.46,.475)),smoothstep(.45,.78,A.y))*(.78+.44*g.r);
      rim=.22;wrap=.18;spice=.45;`),'The door'),pos=m.geometry.getAttribute('position') as T.BufferAttribute,col=m.geometry.getAttribute('mask') as T.BufferAttribute
   pos.setUsage(T.DynamicDrawUsage);col.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
   let shown=-1
   const set=(open:number,hum=0)=>{
      const key=open+hum*.01
      if(Math.abs(key-shown)<.0008)return
      shown=key
      spots.forEach((o,i)=>{
         const s=clamp(o.s,-half,half),rim=o.upper?roof(s)+.12:-.12,shut=smile(s),edge=mix(shut,o.upper?roof(s)-.03:-.06,open)+(o.upper?1:-1)*.012*hum,f=o.v,turn=o.k*Math.PI*1.35
         const fold=Math.abs(Math.sin(f*mix(7,15,open)+s*.6))**.7,full=Math.sin(Math.min(1,f*1.02)*Math.PI*.5)*.10+.05*fold*(1-.4*open)*smooth(0,.2,f)+.10*smooth(.72,1,f)*(1-.55*open)
         // Round the lip and back in behind it.
         const plump=.105,back=o.k?plump*(1-Math.cos(turn)):0,over=o.k?plump*Math.sin(turn):0
         const y=mix(rim,edge,f)+(o.upper?-1:1)*over,p=inKnot(out0-full+back-.10*(1-(s/half)**2),o.s,knot.floor+y)
         pos.setXYZ(i,p.x,p.y,p.z);col.setXYZ(i,mix(.55,1,fold)*mix(1,.62,o.k),Math.max(smooth(.80,.97,f),Number(o.k>0)),o.upper?1:0)
      })
      pos.needsUpdate=col.needsUpdate=true;m.geometry.computeVertexNormals()
   }
   set(0)
   m.userData.set=set
   return m
}
const q0=new T.Quaternion(),q1=new T.Quaternion(),d0=new V(),front=new V(0,0,1)
export class Watcher{
   readonly root=new T.Group()
   private look=new T.Group()
   private upper:T.Group
   private lower:T.Group
   private mouth:T.Mesh
   private heat={value:0}
   private wide={value:.2}
   private open=0
   private inverse=new T.Quaternion()
   constructor(u:Fields){
      const way=eye.way.clone(),x=new V(0,1,0).cross(way).normalize(),y=way.clone().cross(x),face=new T.Group()
      this.root.name='The watcher'
      face.position.copy(eye.at).addScaledVector(way,-.80);face.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,way))
      this.inverse.copy(face.quaternion).invert()
      // Two lights that stay where they are, whatever the eye looks at.
      const glint=new Draft(),white=new T.Color(1,1,1)
      for(const [a,b,r] of [[-.34,.40,.115],[-.10,.27,.045],[.30,-.30,.055]] as const){
         const n=new V(a,b,Math.sqrt(1-a*a-b*b)),s=new V(0,1,0).cross(n).normalize(),v=n.clone().cross(s),k=glint.count
         glint.point(n.clone().multiplyScalar(size+.022),white,0,0,1,0,0,n)
         for(let i=0;i<=16;i++){const g=i/16*Math.PI*2;glint.point(n.clone().multiplyScalar(size+.014).addScaledVector(s,Math.cos(g)*r).addScaledVector(v,Math.sin(g)*r*1.15),white,0,0,1,0,0,n)}
         for(let i=1;i<=16;i++)glint.triangle(k,k+i,k+i+1)
      }
      this.look.add(ball(u,this.heat,this.wide))
      this.upper=cover(u,true);this.lower=cover(u,false)
      face.add(this.look,glint.mesh(lit(u,{value:.85}),'Glint'),this.upper,this.lower)
      this.mouth=lips(u)
      this.root.add(face,this.mouth)
   }
   // How far it is awake, whether it is on duty for good, and whom it sees.
   render(t:number,dt:number,awake:boolean,friend:boolean,ajar:number,guest:V){
      const {look,upper,lower}=this,blink=friend||awake?smooth(.10,0,Math.abs((t*.27+.2*Math.sin(t*.1))%1-.5)*3.4):0
      const goal=(friend?.62:awake?1:.0)*(1-blink)
      this.open=damp(this.open,goal,awake&&!friend?13:9,dt)
      const doze=.035*Math.sin(t*1.25)*(1-this.open),o=this.open
      // Asleep, the upper lid lies on the lower one.
      upper.rotation.x=mix(.24,-.80,o)+doze;lower.rotation.x=mix(.24,friend?.42:.74,o)+doze
      d0.copy(guest).setY(guest.y+1).sub(eye.at).applyQuaternion(this.inverse).normalize()
      const far=Math.acos(clamp(d0.z,-1,1)),most=.62
      if(far>most){d0.z=0;d0.normalize().multiplyScalar(Math.sin(most));d0.z=Math.cos(most)}
      q0.setFromUnitVectors(front,d0);q1.copy(look.quaternion).slerp(q0,1-Math.exp(-dt*(awake?9:4)));look.quaternion.copy(q1)
      this.wide.value=damp(this.wide.value,awake&&!friend?.215+.03*Math.sin(t*7):.27,6,dt)
      this.heat.value=damp(this.heat.value,awake?1.1:friend?.55:0,5,dt)
      ;(this.mouth.userData.set as (a:number,h:number)=>void)(ajar,ajar<.02?Math.round(3*Math.sin(t*1.25))/3:0)
   }
}
