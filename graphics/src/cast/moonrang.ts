import * as T from 'three'
import {V,TAU,mix,smooth} from '../math'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {reach,socket} from '../motion/arms'
import {celPaint} from './paint'
import type {Vooo} from './vooo'
import type {Fields} from '../render/field'
import type {Sling} from '../gameplay/sling'

// The boomerang is a crescent that has fallen out of a painted sky: pale gold, with a seam of brass along its back, and
// one closed eye. Its middle is the origin, and it lies in the plane of x and y.
export function crescent(u:Fields,size=1){
   // Two circles, one bitten out of the other: fat in the middle, and it ends in two points that nearly look at each other.
   const d=new Draft(),trim=new Draft(),pale=new T.Color(0xfff4d6),deep=new T.Color(0xeecb86),brass=new T.Color(0xc98d3c),c=new T.Color(),p=new V()
   const R=.235*size,bite=.190*size,off=.088*size,half=Math.acos((off*off+R*R-bite*bite)/(2*off*R)),long=72,round=22
   // Across: from the outer edge to the inner one, and swollen between them.
   const edge=(f:number,s:number)=>{const g=mix(-1,1,f)*(Math.PI-half)*.992,x=-Math.cos(g)*R,y=Math.sin(g)*R,b=Math.atan2(y,-(x-off)),ix=off-Math.cos(b)*bite,iy=Math.sin(b)*bite;return [mix(x,ix,s),mix(y,iy,s),Math.hypot(x-ix,y-iy)] as const}
   for(let j=0;j<=long;j++)for(let i=0;i<=round;i++){
      const f=j/long,v=i%round/round*TAU,s=.5-.5*Math.cos(v),[x,y,w]=edge(f,s),z=Math.sin(v)*Math.min(.032*size,w*.34)
      c.copy(pale).lerp(deep,smooth(.45,1,s)*.75);d.point(p.set(x,y,z),c,i/round,f*6,1,s,f)
   }
   d.join(0,round,long)
   const on=(f:number,s:number,z:number)=>{const [x,y]=edge(f,s);return new V(x,y,z*size)}
   // A seam of brass along its back.
   sweep(trim,Array.from({length:25},(_,i)=>{const f=.10+.80*i/24;return ring(on(f,-.02,0),(.0055+.005*Math.sin(Math.PI*f))*size)}),brass,{sides:9,divisions:52})
   for(const k of [-1,1]){
      // One closed eye with three lashes, a mouth that smiles in its sleep, and three small stars.
      sweep(trim,Array.from({length:9},(_,i)=>{const a=i/8*2-1;return ring(on(.585,.52+.17*a,k*(.0335-.003*a*a)).add(new V(0,-.013*size*(1-a*a),0)),.0042*size)}),new T.Color(0x6d4b3c),{sides:7,divisions:16})
      for(const a of [-.6,0,.6])sweep(trim,[ring(on(.585,.52+.17*a,k*.033).add(new V(0,-.013*size*(1-a*a),0)),.003*size),ring(on(.585,.52+.21*a,k*.032).add(new V(0,-.028*size,0)),.0015*size)],new T.Color(0x6d4b3c),{sides:6,divisions:3})
      sweep(trim,Array.from({length:7},(_,i)=>{const a=i/6*2-1;return ring(on(.415,.60+.13*a,k*.0325).add(new V(0,-.010*size*(1-a*a),0)),.0036*size)}),new T.Color(0x9a5a4a),{sides:7,divisions:12})
      for(const [f,s_,r] of [[.24,.5,.013],[.76,.48,.013],[.83,.5,.008]]){const o=on(f,s_,k*.030),at=trim.count;trim.point(o.clone().setZ(o.z+k*.004*size),brass);for(let i=0;i<10;i++){const a=i/10*TAU,q=(i%2?.45:1)*r*size;trim.point(p.set(o.x+Math.sin(a)*q,o.y+Math.cos(a)*q,o.z),brass)}for(let i=0;i<10;i++)trim.triangle(at,at+1+(k>0?(i+1)%10:i),at+1+(k>0?i:(i+1)%10))}
   }
   const g=new T.Group();g.name='Moon boomerang'
   g.add(d.mesh(celPaint(u,'vec4 g_=texture(randomField,P.xy*1.7+P.z);vec4 h_=texture(randomField,patchUV*vec2(3.,2.)+.3);base*=.84+.24*h_.r+.12*h_.g;base*=mix(.80,1.,1.-day);add=C*vec3(1.,.90,.66)*(.05+.20*(1.-day))*(.7+.4*h_.g);rim=.34;wrap=.22;'.replace('vec4 g_=texture(randomField,P.xy*1.7+P.z);','')),'Crescent'),trim.mesh(celPaint(u,'rim=.18;add=C*.06;'),'Brass on the crescent'))
   return g
}
interface Holder{
   readonly hero:{p:V}
   readonly sling:Pick<Sling,'armed'|'moon'|'aim'|'raise'|'draw'|'disc'>
   readonly trail:{prize?:unknown;scene?:unknown}
   spill?:unknown;showEnd:boolean
}
const hand=new V(),hip=new V(-.215,.60,-.10),q0=new T.Quaternion(),q1=new T.Quaternion(),e=new T.Euler(),flat=new V()
const length=15
/** In his fist, on his hip, and on its way. */
export class Moonrang{
   readonly root=new T.Group()
   private readonly own:T.Group
   private readonly flying:T.Group
   private readonly tail:T.Mesh
   private readonly path:V[]=Array.from({length},()=>new V())
   private seen=0
   constructor(u:Fields,private readonly hero:Vooo){
      this.own=crescent(u);this.flying=crescent(u,1.7);this.root.name='The moon that comes back';hero.node.add(this.own)
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(length*6),3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(Array.from({length},(_,i)=>[i/(length-1),0,i/(length-1),1]).flat()),2))
      g.setIndex(Array.from({length:length-1},(_,i)=>[2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2]).flat())
      this.tail=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
         vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
         fragmentShader:'varying vec2 st;void main(){float e=1.-abs(st.y*2.-1.),f=1.-st.x;gl_FragColor=vec4(vec3(1.,.80,.42)*e*e*f*f*.9,1.);}'}))
      this.tail.name='Trail of the moon';this.tail.frustumCulled=false;this.tail.renderOrder=40
      for(const o of [this.flying,this.tail])o.traverse(m=>{m.userData.noShade=true;m.frustumCulled=false})
      this.root.add(this.flying,this.tail);this.own.visible=this.flying.visible=this.tail.visible=false
   }
   render(run:Holder,t:number,eye:V){
      const {own,flying,tail,path,hero}=this,{sling}=run,{disc}=sling
      flying.visible=disc.out&&!run.trail.prize;tail.visible=flying.visible&&disc.age>.03
      if(flying.visible){
         flying.position.copy(disc.p);flying.rotation.set(-.72+.16*Math.sin(disc.turn*.31),Math.PI-disc.look,-disc.turn,'YXZ')
         if(disc.age<.04||t<this.seen)for(const p of path)p.copy(disc.p)
         else if(t>this.seen){for(let i=length-1;i;i--)path[i].copy(path[i-1]);path[0].copy(disc.p)}
         const at=tail.geometry.attributes.position as T.BufferAttribute
         path.forEach((p,i)=>{flat.subVectors(path[Math.max(0,i-1)],path[Math.min(length-1,i+1)]).cross(hand.subVectors(eye,p)).normalize().multiplyScalar(.30*(1-i/length));at.setXYZ(2*i,p.x+flat.x,p.y+flat.y,p.z+flat.z);at.setXYZ(2*i+1,p.x-flat.x,p.y-flat.y,p.z-flat.z)})
         at.needsUpdate=true
      }
      this.seen=t
      own.visible=sling.armed&&sling.moon&&!disc.out&&!run.trail.prize&&!run.spill
      if(!sling.moon||run.trail.prize||run.spill)return
      // Drawn back over the shoulder, then the arm goes through. The same arm is out to catch it again.
      const r=hero.rig,back=sling.draw,catches=disc.out&&disc.home?smooth(5,1.5,disc.p.distanceTo(run.hero.p)):smooth(.28,.0,disc.caught),w=Math.max(sling.raise,catches),through=disc.out?smooth(.30,.0,disc.age):0
      if(w>.002){
         r.waist.rotation.y+=(-.50*back+.42*through)*w;r.head.rotation.y+=(.34*back-.2*through)*w
         reach(r,r.limbs[0],mix(-.10,-.30,back)+.22*through,mix(1.06,1.34,back)-.16*through,mix(.34,-.16,back)+.10*through,w)
      }
      if(!own.visible)return
      socket(r,0,hand);const up=smooth(0,.5,w);own.position.lerpVectors(hip,hand,up);own.position.y+=.05*up
      q0.setFromEuler(e.set(.25,1.35,.5));q1.setFromEuler(e.set(-.3,1.2,-.5-.9*back));own.quaternion.slerpQuaternions(q0,q1,up)
   }
}
