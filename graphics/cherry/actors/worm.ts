import * as T from 'three'
import {V,TAU,clamp,damp,mix,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {tuft} from '../../src/art/meadow'
import {flower} from '../../src/art/petals'
import {loft,oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {pods,shellAt,bearing} from '../stage/hollows'
import {segments,type Depths,type Worm} from '../game/depths'
import {lit} from '../../src/render/glow'

// The great glow-worm of the hollows. Eight soft cushions, a mossy back
// that has been a seat before, and a face one would share a pear with.
const jade=new T.Color(0x7fae93),cream=new T.Color(0xf6e6c8),deep=new T.Color(0x3f7468),blush=0xf2a59a,ink=0x2b2338
function cushion(b:Draft,r:number,h:number,long:number){
   loft(b,[[-1,.1,.1],[-.94,.42,.42],[-.7,.82,.8],[-.3,.99,.98],[.1,1,1],[.5,.86,.88],[.82,.55,.6],[.96,.24,.28],[1,0,0]],0xffffff,{segments:30,steps:3,
      deform:p=>{p.x*=r;p.y*=h;p.z*=long},
      pigment:(c,a,y)=>{const s=Math.abs(Math.sin(a));c.copy(cream).lerp(jade,smooth(-.5,.05,y+.1*Math.cos(a*2))).lerp(deep,.5*smooth(.25,.95,y)*(1-.4*s)).multiplyScalar(1+.05*Math.cos(a*8))},
      // A belly that glows softly. The third number is the height, for the paint.
      mask:(_a,y)=>[mix(.62,1,smooth(-.9,-.2,y)),.28*smooth(-.25,-.85,y),y*.5+.5]})
}
// Round windows of light along either side of every cushion.
const windows=/*glsl*/`
   if(A.z>.001){
      float a=(patchUV.x-.5)*6.2832,d=length(vec2((A.z*2.-1.02)*.9,cos(a)*.8)),side=smoothstep(.62,.8,abs(sin(a)));
      base*=1.-.42*smoothstep(.055,.0,abs(d-.262))*side;
      add+=vec3(.42,1.,.80)*heat*side*smoothstep(.262,.222,d)*(.62+.55*smoothstep(.24,.02,d));
   }`
const turned=new T.Quaternion(),pose=new T.Object3D(),a0=new V(),b0=new V(),m0=new T.Matrix4()
export class GlowWorm{
   readonly root=new T.Group()
   private body:T.InstancedMesh
   private moss:T.InstancedMesh
   private feet:T.InstancedMesh
   private head=new T.Group()
   private feelers:T.Group[]=[]
   private open=new T.Group()
   private shut:T.Mesh
   private jaw:T.Mesh
   readonly heat={value:.2}
   private look=0
   constructor(u:Fields,readonly worm:Worm){
      const skin=lit(u,this.heat,'vec3 g=brush(patchUV*vec2(3.,2.2));base*=.93+.16*g.r;rim=.34;wrap=.34;spice=.7;add=vec3(.42,1.,.80)*A.y*heat+C*heat*.055;'+windows),b=new Draft(),leaf=new Draft(),foot=new Draft(),r=rng(303)
      this.root.name='Glow-worm'
      cushion(b,.62,.53,.46)
      this.body=new T.InstancedMesh(b.geometry(),skin,segments-1)
      for(let i=0;i<13;i++){const a=i*2.4,d=.30*Math.sqrt(i/13);tuft(leaf,new V(Math.cos(a)*d*1.25,.50-.42*d*d*1.6,Math.sin(a)*d),r,r(.05,.11),5,r(.2,.7),false)}
      for(let i=0;i<4;i++){const a=i*1.9+.6,p=new V(Math.cos(a)*.29,.50,Math.sin(a)*.17);flower(leaf,p,new V(p.x*.7,1,p.z*.7).normalize(),.055,5,0xffe7c0,i%2?0xf6a9b6:0xfff4e2,.35,i)}
      this.moss=new T.InstancedMesh(leaf.geometry(),celPaint(u,'rim=.2;wrap=.2;'),segments-2)
      loft(foot,[[-.13,.05,.06],[-.1,.1,.12],[0,.115,.13],[.12,.08,.09],[.17,0,0]],0xd9b892,{segments:12,steps:2})
      this.feet=new T.InstancedMesh(foot.geometry(),celPaint(u,'rim=.2;wrap=.2;'),(segments-1)*2)
      for(const [m,name] of [[this.body,'Cushions'],[this.moss,'Saddle'],[this.feet,'Feet']] as const){m.name=name;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.userData.noClip=true;this.root.add(m)}
      this.moss.userData.noShade=true
      // The head.
      const h=new Draft(),face=new Draft(),lids=new Draft(),eye=new Draft(),mouth=new Draft()
      loft(h,[[-1,.12,.12],[-.92,.44,.44],[-.62,.86,.84],[-.15,1.02,1],[.3,.98,.98],[.68,.74,.76],[.93,.36,.38],[1,0,0]],0xffffff,{segments:36,steps:3,deform:p=>{p.x*=.7;p.y*=.62;p.z*=.62},
         pigment:(c,a,y)=>{const f=Math.max(0,Math.cos(a));c.copy(cream).lerp(jade,smooth(-.1,.62,y-.42*f)).lerp(deep,.45*smooth(.45,1,y))},mask:(_a,y)=>[mix(.66,1,smooth(-.9,-.1,y)),.2*smooth(-.2,-.9,y),0]})
      const on=(x:number,y:number,out=1)=>{const z=Math.sqrt(Math.max(.03,1-(x/.71)**2-(y/.63)**2));return new V(x,y,.625*z*out)}
      for(const s of [-1,1]){
         oval(eye,on(.27*s,.1,.985),.115,.15,.07,ink,{segments:20,steps:10})
         oval(eye,on(.235*s,.155,1.1),.037,.047,.02,0xffffff,{segments:12,steps:6})
         oval(eye,on(.305*s,.05,1.09),.018,.022,.012,0xbfeee0,{segments:10,steps:5})
         piping(lids,[on(.15*s,.12,1.02),on(.2*s,.065,1.03),on(.27*s,.045,1.03),on(.34*s,.065,1.03),on(.395*s,.125,1.02)],.017,ink,6,4)
         oval(face,on(.45*s,-.075,1),.095,.055,.035,blush,{segments:14,steps:6})
         piping(face,[on(.17*s,.30,1.02),on(.26*s,.345,1.02),on(.36*s,.33,1.02)],.014,0x4f7f70,6,3)
         const g=new T.Group(),f=new Draft()
         piping(f,[new V(0,0,0),new V(.05*s,.24,.05),new V(.13*s,.44,.16),new V(.2*s,.52,.31)],.026,0x5f9583,7,5)
         const k=f.count;oval(f,new V(.215*s,.53,.36),.085,.085,.085,0xd6fff0,{segments:14,steps:8});for(let i=k;i<f.count;i++)f.mask[3*i+1]=1.6
         g.position.copy(on(.2*s,.5,.72));g.add(f.mesh(skin,'Feeler'));this.feelers.push(g);this.head.add(g)
      }
      oval(face,on(0,-.035,1.01),.035,.024,.02,0xd98f86,{segments:10,steps:5})
      piping(face,[on(-.1,-.115,1.02),on(-.05,-.15,1.03),on(0,-.158,1.03),on(.05,-.15,1.03),on(.1,-.115,1.02)],.014,0x7a4a4c,6,4)
      oval(mouth,on(0,-.17,1),.1,.085,.03,0x7a3040,{segments:16,steps:8})
      this.open.add(eye.mesh(celPaint(u,'rim=.05;wrap=.3;spice=0.;'),'Eyes'))
      this.shut=lids.mesh(celPaint(u,'rim=.05;'),'Lids')
      this.jaw=mouth.mesh(celPaint(u,'rim=.05;'),'Mouth')
      this.head.add(h.mesh(skin,'Head'),face.mesh(celPaint(u,'rim=.14;wrap=.25;'),'Face'),this.open,this.shut,this.jaw)
      this.head.traverse(o=>{o.userData.noClip=true})
      this.root.add(this.head)
   }
   render(t:number,dt:number,hero:V){
      const w=this.worm,{joints}=w,full=w.fed/pods.length,moving=clamp(Math.abs(w.v)/1.6)
      this.heat.value=damp(this.heat.value,(w.awake?.42:.17)+1.25*full**1.2+.55*Math.exp(-w.gulp*2.2)*Number(w.fed>0)+.05*Math.sin(t*1.4),4,dt)
      for(let i=0;i<segments-1;i++){
         const a=joints[i+1],f=joints[i],k=joints[Math.min(segments-1,i+2)],s=[1,1.04,1.06,1.05,1,.9,.74][i]
         a0.subVectors(f,k);if(a0.lengthSq()<1e-6)a0.set(0,0,1)
         const breath=1+.022*Math.sin(t*(w.awake?2.4:1.2)-i*.6),step=.055*moving*Math.sin(t*9-i*1.15)
         // A swallow travels down the whole length of it.
         const lump=w.fed>0?.2*Math.exp(-(((w.gulp-.25)*7-i-1)**2)*.9):0
         turned.setFromRotationMatrix(m0.lookAt(a0.normalize(),b0.set(0,0,0),up))
         pose.quaternion.copy(turned);pose.position.set(a.x,a.y-.5*s-.01+step*.4,a.z);pose.scale.set(s*(1+lump)*breath,s*(1+lump*.5)/breath*(1-step*.6),s*(1+step*1.6)*1.04)
         pose.updateMatrix();this.body.setMatrixAt(i,pose.matrix)
         if(i<segments-2){pose.scale.set(s,s,s);pose.updateMatrix();this.moss.setMatrixAt(i,pose.matrix)}
         for(const e of [-1,1]){
            const lift=Math.max(0,Math.sin(t*9-i*1.15+(e>0?.5:0)))*moving
            a0.set(e*.36*s,-.50*s+.09*lift-.02,.09*Math.cos(t*9-i*1.15)*moving).applyQuaternion(turned)
            pose.position.set(a.x+a0.x,a.y-.5*s+a0.y,a.z+a0.z);pose.scale.setScalar(s);pose.updateMatrix();this.feet.setMatrixAt(i*2+(e>0?1:0),pose.matrix)
         }
      }
      for(const m of [this.body,this.moss,this.feet])m.instanceMatrix.needsUpdate=true
      // Asleep, the chin is on the ground. Awake, it looks where the fruit
      // is, and now and then at whoever sits behind it.
      const n=joints[0],c=joints[1],sleep=w.awake?smooth(1,0,w.risen):1,goal=pods[Math.min(w.ripe>w.fed?w.fed:w.ripe,pods.length-1)].at
      const heading=Math.atan2(n.x-c.x,n.z-c.z),want=clamp(Math.atan2(Math.sin(Math.atan2(goal.x-n.x,goal.z-n.z)-heading),Math.cos(Math.atan2(goal.x-n.x,goal.z-n.z)-heading)),-.6,.6)
      this.look=damp(this.look,w.awake?want:0,2.6,dt)
      const eat=w.ripe>w.fed&&w.awake,near=eat?smooth(2.4,.5,n.distanceTo(goal)-1.6):0,chew=w.gulp<1.5&&w.fed>0?Math.abs(Math.sin(w.gulp*9))*smooth(1.5,1,w.gulp):0
      this.head.position.set(n.x+Math.sin(heading)*.12,n.y-.36-.16*sleep+.03*Math.sin(t*2.1)*(1-sleep)+.05*Math.sin(t*1.15)*sleep,n.z+Math.cos(heading)*.12)
      this.head.rotation.set(.12*sleep-.3*near-.12*(1-sleep)+.05*Math.sin(t*1.2),heading+this.look,.10*Math.sin(t*.7)*(1-sleep)+.16*sleep,'YXZ')
      const blink=w.awake&&w.risen>.5&&(t%4.3>.13)&&w.risen!==0&&!(w.gulp>.2&&w.gulp<1.1&&w.fed>0)
      this.open.visible=blink;this.shut.visible=!blink
      this.jaw.scale.setScalar(Math.max(.01,near*1.15+chew*.7));this.jaw.visible=near>.05||chew>.05
      this.jaw.position.set(0,.0,0)
      this.feelers.forEach((g,i)=>{const e=i?1:-1;g.rotation.set(.12*Math.sin(t*1.9+i)+.7*sleep+.25*moving*Math.sin(t*4.5+i),0,e*(-.08*Math.sin(t*1.4+i)+.35*sleep))})
      void hero
   }
}

// Lantern pears. They hang from the roof, and one that has been hit comes
// down on its stalk to where a worm can reach it.
export class Pears{
   readonly root=new T.Group()
   private fruit:{node:T.Group;heat:{value:number};stalk:T.Mesh;hook:V;ripe:number;gone:number;at:V}[]=[]
   constructor(u:Fields,readonly deeds:Depths){
      this.root.name='Lantern pears'
      const skin=new Draft(),leaf=new Draft(),vine=new Draft(),r=rng(71)
      loft(skin,[[-.42,0,0],[-.4,.12,.12],[-.3,.27,.27],[-.12,.335,.335],[.08,.27,.27],[.24,.165,.165],[.36,.12,.12],[.42,.05,.05],[.43,0,0]],0xffffff,{segments:26,steps:3,
         pigment:(c,a,y)=>{c.set(0xffb65c).lerp(new T.Color(0xff7f6a),smooth(.05,-.36,y)).lerp(new T.Color(0xfff0a8),.8*smooth(.0,.4,y)).multiplyScalar(1+.05*Math.cos(a*9))},mask:(_a,y)=>[1,.72+.35*smooth(.2,-.3,y),0]})
      for(let i=0;i<4;i++){const a=i*TAU/4+.3;tuft(leaf,new V(Math.cos(a)*.03,.40,Math.sin(a)*.03),r,.16,3,.6,false)}
      flower(leaf,new V(0,.41,0),up,.24,5,0x55804a,0xb6cf86,-.25,.4)
      piping(vine,[new V(0,0,0),new V(0,1,0)],.028,0x6d6a42,6,1)
      const vineShape=vine.geometry(),leafShape=leaf.geometry(),fruitShape=skin.geometry(),plain=celPaint(u,'rim=.18;wrap=.16;')
      pods.forEach((o,i)=>{
         const node=new T.Group(),heat={value:0},hook=new V(),reach=Math.hypot(o.at.x,o.at.z)
         let roof=42;for(let f=.5;f<1;f+=.01){shellAt(bearing(o.at.x,-o.at.z),f,hook);if(Math.hypot(hook.x,hook.z)<reach){roof=hook.y+.3;break}}
         hook.set(o.at.x+.3*Math.sin(i*3),roof,o.at.z+.3*Math.cos(i*2))
         const stalk=new T.Mesh(vineShape,plain);stalk.name='Stalk'
         node.add(new T.Mesh(fruitShape,lit(u,heat,'add=C*A.y*heat;rim=.24;wrap=.3;spice=.4;')),new T.Mesh(leafShape,plain))
         node.name='Pear '+i
         this.root.add(node,stalk)
         this.fruit.push({node,heat,stalk,hook,ripe:0,gone:0,at:new V()})
      })
      this.root.traverse(o=>{o.userData.noClip=true;o.userData.noShade=true})
   }
   render(t:number,dt:number){
      const {worm}=this.deeds
      this.fruit.forEach((f,i)=>{
         const next=i===worm.ripe&&worm.ripe<=worm.fed,ripe=i<worm.ripe,eaten=i<worm.fed,o=pods[i]
         f.ripe=clamp(f.ripe+(ripe?dt/.9:-dt));f.gone=eaten?clamp(f.gone+dt/.28):0
         f.node.visible=f.gone<1;f.stalk.visible=true
         // Down with a bounce, and to the mouth when the mouth is there.
         const k=f.ripe,drop=k<=0?0:1-Math.exp(-k*5)*Math.cos(k*13),n=worm.joints[0],c=worm.joints[1],d=Math.hypot(n.x-c.x,n.z-c.z)||1
         a0.set(n.x+(n.x-c.x)/d*.72,n.y-.2,n.z+(n.z-c.z)/d*.72)
         b0.copy(o.at).setY(mix(o.at.y,o.at.y-1.5,drop))
         const reach=ripe?smooth(2.6,.4,Math.hypot(a0.x-b0.x,a0.z-b0.z)):0
         f.at.copy(b0).lerp(a0,reach)
         f.node.position.copy(f.at);f.node.position.x+=.05*Math.sin(t*1.3+i)*(1-reach);f.node.position.z+=.05*Math.cos(t*1.1+i*2)*(1-reach)
         f.node.rotation.set(.08*Math.sin(t*1.2+i),i*1.3,.08*Math.cos(t*1.4+i)+(ripe?.35*Math.exp(-k*3)*Math.sin(k*20):0))
         f.node.scale.setScalar(1.12*(1-smooth(0,1,f.gone))*(next?1+.05*Math.sin(t*4.2):1))
         f.heat.value=damp(f.heat.value,ripe?1.5:next?.92+.36*Math.sin(t*4.2):.24,7,dt)
         // The stalk springs back when its fruit is gone.
         a0.copy(f.gone>0?b0.copy(o.at).setY(mix(f.at.y,f.hook.y-1.1,smooth(0,1,f.gone))):f.node.position);if(f.gone<=0)a0.y+=.42
         f.stalk.position.copy(a0);b0.subVectors(f.hook,a0);f.stalk.scale.set(1,b0.length(),1);f.stalk.quaternion.setFromUnitVectors(up,b0.normalize())
      })
   }
}
