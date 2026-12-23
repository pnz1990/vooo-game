import * as T from 'three'
import {V,TAU,clamp,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Vooo} from '../../src/cast/vooo'
import type {Fields} from '../../src/render/field'
import {reach,socket} from './arms'
import type {Blade} from '../game/blade'

interface Swordsman{
   readonly hero:{p:V}
   readonly trail:{prize?:unknown;readonly blade?:Pick<Blade,'armed'|'age'|'side'|'round'>}
   spill?:unknown
}
// One long thorn, as long as his arm and a half, with two leaves for a guard
// and a rose where the hand ends. The fist closes at the origin, and the
// point is up.
export function thornSword(u:Fields){
   const root=new T.Group(),b=new Draft(),trim=new Draft(),g=new T.Color(),long=.70
   // The blade: a flat thorn with a ridge, a little bent.
   const rows=20,k=b.count
   for(let j=0;j<=rows;j++){
      const f=j/rows,w=.046*(1-f**2.4)*(1+.35*Math.exp(-(((f-.18)/.12)**2)))+.0008,x=.034*Math.sin(f*2.4)*f,y=.075+long*f
      for(let i=0;i<8;i++){
         const a=i/8*TAU,edge=Math.abs(Math.cos(a))
         g.set(0x5f8f4a).lerp(new T.Color(0xd9e6a8),smooth(.75,1,edge)*.85).lerp(new T.Color(0x8a5a34),smooth(.22,0,f)*.8)
         b.point(new V(x+Math.cos(a)*w,y,Math.sin(a)*w*.34),g,i/8,f,.9+.1*edge)
      }
   }
   for(let j=0;j<rows;j++)for(let i=0;i<8;i++){const a=k+j*8+i,c=k+j*8+(i+1)%8;b.quad(a,c,c+8,a+8,true)}
   // Small thorns along one side.
   for(const [f,s] of [[.24,1],[.42,-1],[.6,1]] as const){const p=new V(.034*Math.sin(f*2.4)*f+s*.04,.075+long*f,0);sweep(b,[ring(p,.012),ring(p.clone().add(new V(s*.022,.03,0)),.0015)],new T.Color(0x9a6a3a),{sides:6,divisions:4})}
   sweep(b,[ring(new V(0,-.105,0),.020),ring(new V(0,-.05,0),.023),ring(new V(0,.03,0),.021),ring(new V(0,.085,0),.028)],new T.Color(0x6a4630),{sides:10,divisions:10,ribs:(a,v)=>1+.09*Math.sin(3*a+v*11)})
   piping(trim,Array.from({length:33},(_,i)=>{const a=i*TAU/8;return new V(Math.cos(a)*.027,-.085+i*.0037,Math.sin(a)*.027)}),.0062,0x4f7f3f,5,1)
   for(const s of [-1,1]){petal(trim,new V(s*.012,.066,0),new V(s*.135,.112,0),new V(0,.034,.0),0x5b9a4a,new V(0,-.012,.016));petal(trim,new V(s*.012,.066,0),new V(s*.115,.040,.012),new V(0,.02,.0),0x477a3c,new V(0,-.010,.012))}
   for(let i=0;i<6;i++){const a=i*TAU/6,d=new V(Math.sin(a),0,Math.cos(a));petal(trim,new V(0,-.108,0).addScaledVector(d,.004),new V(0,-.128,0).addScaledVector(d,.042),new V(d.z,0,-d.x).multiplyScalar(.020),i%2?0xd9546a:0xe87a88,new V(0,-.010,0))}
   root.add(b.mesh(celPaint(u,'vec3 g=brush(patchUV*vec2(.9,3.));base*=.88+.3*g.r;rim=.22;add=base*.06;'),'Thorn'),trim.mesh(celPaint(u,'rim=.16;'),'Leaves of the thorn'))
   return root
}
// The path of the point through the air, as a ribbon that is gone again
// before one has really seen it.
export function slashMark(u:Fields){
   const b=new Draft(),white=new T.Color(0xffffff),n=40
   for(let j=0;j<=3;j++)for(let i=0;i<=n;i++){const a=i/n;b.point(new V(a,j/3,0),white,a,j/3,1,0,0)}
   b.join(0,n,3)
   const age={value:9},side={value:1},whole={value:0}
   const m=b.mesh(celPaint(u,/*glsl*/`
      float f=patchUV.x,h=patchUV.y,head=1.18*smoothstep(0.,.17,cutAge),tail=1.18*smoothstep(.07,.34,cutAge);
      float on=smoothstep(tail,tail+.35,f)*smoothstep(head+.02,head-.03,f);
      float body=on*smoothstep(0.,.75,h)*smoothstep(1.,.93,h);
      if(body<rand(gl_FragCoord.xy)*.9+.05)discard;
      base=mix(dye(vec3(.62,.86,.42)),dye(vec3(1.,.98,.82)),smoothstep(.45,.95,h));
      diffuseOnly=1.;add=base*.42;`),'Path of the sword')
   const material=m.material as T.ShaderMaterial
   Object.assign(material.uniforms,{cutAge:age,cutSide:side,cutWhole:whole})
   material.fragmentShader='uniform float cutAge;\n'+material.fragmentShader
   material.side=T.DoubleSide
   // The ribbon is bent into an arc here, so that one mesh does for both sides.
   const p=m.geometry.getAttribute('position') as T.BufferAttribute
   const flat=Float32Array.from(p.array as Float32Array)
   m.frustumCulled=false;m.userData.noShade=true
   m.userData.bend=(s:number,all:boolean)=>{
      const span=all?TAU*.98:2.9,from=all?-Math.PI:-1.75,r0=all?1.25:.62,r1=all?2.1:1.62
      for(let i=0;i<p.count;i++){
         const f=flat[i*3],h=flat[i*3+1],a=(from+span*f)*s,r=mix(r0,r1,h)*(1-.10*Math.abs(f-.5))
         p.setXYZ(i,Math.sin(a)*r,1.0+.20*(f-.5)*(all?0:1)+.05*h,Math.cos(a)*r)
      }
      p.needsUpdate=true
   }
   m.userData.age=age;m.userData.bend(1,false)
   return m
}
const hand=new V(),belt=new V(.186,.655,.015),q0=new T.Quaternion(),q1=new T.Quaternion(),e=new T.Euler(),look=new V(),up=new V(),across=new V(),m4=new T.Matrix4()
let stroke=9
// Over the finished walk: the right arm goes round, and the hips with it.
export function swing(node:T.Object3D,mark:T.Mesh,hero:Vooo,run:Swordsman){
   const blade=run.trail.blade,r=hero.rig
   node.visible=!!blade?.armed&&!run.trail.prize&&!run.spill
   mark.visible=false
   if(!blade||!node.visible)return
   const {age,side,round}=blade,w=smooth(0,.045,age)*smooth(.46,.27,age)
   if(w>.002){
      const f=smooth(0,.19,age),all=round?1:0,a=mix(-1.95,1.35+all*2.6,f)*side,turn=round?TAU*f*side:0
      r.root.quaternion.multiply(q0.setFromEuler(e.set(0,turn,0)))
      r.waist.rotation.y+=(.55*clamp(a,-1.4,1.4))*w;r.waist.rotation.x+=.13*w;r.head.rotation.y-=.34*clamp(a,-1.2,1.2)*w
      const b=round?clamp(a,-1.95,1.35):a
      reach(r,r.limbs[0],Math.sin(b)*.36-.03,.98+.05*Math.cos(b),Math.cos(b)*.36,w)
      if(age<stroke)mark.userData.bend(side,round)
      mark.userData.age.value=age;mark.visible=age<.36
      socket(r,0,hand)
      // Outward from the shoulder, and a little behind the hand.
      look.set(Math.sin(b-.45*side*(1-f)+.25*side*f),.10,Math.cos(b-.45*side*(1-f)+.25*side*f)).normalize();up.set(0,1,0);across.crossVectors(up,look).normalize();up.crossVectors(across,look)
      q1.setFromRotationMatrix(m4.makeBasis(across,look,up))
      if(round)q1.premultiply(q0.setFromEuler(e.set(0,turn,0)))
   }
   stroke=age
   q0.setFromEuler(e.set(-2.28,.30,.24))
   node.position.lerpVectors(belt,hand,w);node.quaternion.slerpQuaternions(q0,w>.002?q1:q0,w)
   node.scale.setScalar(mix(.92,1.12,w))
}
