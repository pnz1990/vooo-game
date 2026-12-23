import * as T from 'three'
import {V,TAU,clamp,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Vooo} from '../../src/cast/vooo'
import {globals,type Fields} from '../../src/render/field'
import {reach,socket} from './arms'
import type {Sling} from '../game/sling'

// Whoever carries it, on whatever island.
interface Slinger{
   readonly hero:{p:V}
   readonly sling:Pick<Sling,'armed'|'aim'|'aimAge'|'shots'|'raise'|'draw'>
   readonly trail:{prize?:unknown}
   spill?:unknown;showEnd:boolean
}
const gilt=0xd9a24b,rose=0xe58a9a

const tips=[new V(-.088,.17,.012),new V(.088,.17,.012)]
// A fork of cherry wood with a rose wound round its grip. The origin is
// where the fist closes, the fork stands up, and the pouch comes to -z.
export function slingshot(u:Fields){
   const root=new T.Group(),wood=new Draft(),trim=new Draft(),bark=new T.Color(0x9a6040)
   sweep(wood,[ring(new V(0,-.17,.004),.024),ring(new V(0,-.09,0),.027),ring(new V(0,.02,0),.026),ring(new V(0,.06,0),.03)],bark,{sides:10,divisions:10,ribs:(a,v)=>1+.07*Math.sin(3*a+v*5)})
   for(const s of [-1,1])sweep(wood,[ring(new V(0,.045,0),.026),ring(new V(s*.052,.085,.002),.022),ring(new V(s*.084,.13,.008),.019),ring(new V(s*.09,.195,.012),.017),ring(new V(s*.088,.205,.012),.008)],bark,{sides:9,divisions:14,ribs:(a,v)=>1+.06*Math.sin(3*a+v*4)})
   piping(trim,Array.from({length:41},(_,i)=>{const a=i*TAU/8;return new V(Math.cos(a)*.03,-.13+i*.0031,Math.sin(a)*.03)}),.008,0xc8485a,5,1)
   for(const s of [-1,1])piping(trim,Array.from({length:17},(_,i)=>{const a=i*TAU/8;return new V(s*.088+Math.cos(a)*.021,.165+i*.0011,.012+Math.sin(a)*.021)}),.006,gilt,5,1)
   for(let i=0;i<5;i++){const a=i*TAU/5,d=new V(Math.sin(a),Math.cos(a),0);petal(trim,new V(0,.055,.03).addScaledVector(d,.006),new V(0,.055,.034).addScaledVector(d,.04),new V(d.y,-d.x,0).multiplyScalar(.013),rose,new V(0,0,.008))}
   root.add(wood.mesh(celPaint(u,'vec3 g=brush(patchUV*vec2(.7,3.));base*=.86+.4*g.r;rim=.17;'),'Fork'),trim.mesh(celPaint(u,'rim=.16;'),'Fork trim'))
   // Two bands and a pouch, stretched anew for every frame.
   const cord=new Draft(),pouch=new Draft()
   piping(cord,[new V(0,0,0),new V(0,1,0)],.0075,0xb8434c,5,1)
   oval(pouch,new V(),.03,.018,.012,0x6b4130,{segments:12,steps:6})
   const band=new T.InstancedMesh(cord.geometry(),celPaint(u,'rim=.13;'),2),cup=pouch.mesh(celPaint(u),'Pouch')
   band.name='Bands';band.frustumCulled=false
   root.add(band,cup)
   const at=new V(),d=new V(),m=new T.Object3D(),y=new V(0,1,0)
   root.userData.draw=(pull:number,sag=0)=>{
      at.set(0,.165-.03*pull-sag,-.035-.27*pull)
      cup.position.copy(at)
      tips.forEach((p,i)=>{
         d.subVectors(at,p);m.position.copy(p);m.scale.set(1,d.length(),1);m.quaternion.setFromUnitVectors(y,d.normalize());m.updateMatrix();band.setMatrixAt(i,m.matrix)
      })
      band.instanceMatrix.needsUpdate=true
   }
   root.userData.draw(0,.012)
   return root
}
const hand=new V(),hip=new V(-.205,.6,-.1),q0=new T.Quaternion(),q1=new T.Quaternion(),e=new T.Euler()
// Overlay on the finished walk: one fist out in front with the fork, the
// other back at the cheek. Everything else keeps moving as it did.
export function takeAim(node:T.Object3D,hero:Vooo,run:Slinger){
   const {sling}=run,r=hero.rig,w=sling.raise,pull=sling.draw
   node.visible=sling.armed&&!run.trail.prize&&!run.spill
   if(!node.visible)return
   let tilt=0
   const m=sling.aim
   if(m&&w>.01)tilt=clamp(Math.atan2(m.at.y-run.hero.p.y-1.1,Math.max(.8,Math.hypot(m.at.x-run.hero.p.x,m.at.z-run.hero.p.z))),-.6,1.05)
   if(w>.002){
      r.waist.rotation.x-=.3*tilt*w
      r.waist.rotation.y+=(.12+.2*pull)*w
      r.head.rotation.x-=.42*tilt*w
      r.head.rotation.y-=.12*w
      const up=Math.sin(tilt),far=Math.cos(tilt)
      reach(r,r.limbs[0],-.045,.985+.33*up,.1+.31*far,w)
      reach(r,r.limbs[1],mix(.02,.075,pull),1.0+mix(.27,-.02,pull)*up,mix(.33,.1,pull)*far,w*smooth(.05,.6,Math.max(pull,w-.5)))
   }
   socket(r,0,hand)
   node.position.lerpVectors(hip,hand,smooth(0,.55,w))
   node.position.y+=.02*w
   q0.setFromEuler(e.set(.35,-.5,2.5));q1.setFromEuler(e.set(-tilt,0,-.12))
   node.quaternion.slerpQuaternions(q0,q1,smooth(.05,.7,w))
   node.scale.setScalar(1.18)
   node.userData.draw(pull,.012*(1-pull))
}

// Pebbles on the wing, and a wreath of petals round whatever is in reach.
export class Flights{
   readonly root=new T.Group()
   private stones:T.InstancedMesh
   private wreath:T.Mesh
   private look={value:new T.Vector4(0,0,0,0)}
   private tint={value:new T.Color()}
   private pose=new T.Object3D()
   private shown=0
   private at=new V()
   constructor(u:Fields){
      const b=new Draft()
      oval(b,new V(),.062,.062,.062,0xf2e4d4,{segments:12,steps:8})
      const tail=b.count,c=new T.Color(0xffe9c4)
      for(let i=0;i<=5;i++)for(const s of [-1,1])b.point(new V(s*.05*(1-i/5),0,-.05-i*.2),c,s,i/5,1,1)
      b.join(tail,1,5)
      this.stones=new T.InstancedMesh(b.geometry(),celPaint(u,'add=C*(.35+.8*A.y);diffuseOnly=.6*A.y;rim=.2;'),8)
      this.stones.name='Pebbles';this.stones.frustumCulled=false;this.stones.count=0
      const g=new T.PlaneGeometry(2.6,2.6)
      this.wreath=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...u,look:this.look,tint:this.tint},transparent:true,depthTest:false,depthWrite:false,vertexShader:/*glsl*/`
         uniform vec4 look;varying vec2 q;
         void main(){
            q=position.xy;
            vec4 p=viewMatrix*vec4(modelMatrix[3].xyz,1.);
            p.xy+=position.xy*look.x;p.z+=look.x*.6;
            gl_Position=projectionMatrix*p;
         }`,fragmentShader:globals+/*glsl*/`
         uniform vec4 look;uniform vec3 tint;varying vec2 q;
         float leaf(vec2 p){p.y-=1.;float w=.13*(1.-sq(p.y*5.4))*(1.-1.6*p.y);return smoothstep(.02,-.02,abs(p.x)-w);}
         void main(){
            float r=length(q),a=atan(q.x,q.y)+t*.9*look.z,k=6.2832/5.,s=mod(a+.5*k,k)-.5*k;
            vec2 p=r*vec2(sin(s),cos(s));
            float line=smoothstep(.035,.015,abs(r-.86))*step(.18,abs(s));
            float ink=max(leaf(p),line*.85);
            float dark=max(smoothstep(.3,.0,abs(r-.94))*.30,0.);
            float alpha=max(ink,dark)*look.y;
            if(alpha<.01)discard;
            gl_FragColor=vec4(mix(vec3(.16,.08,.16),tint,ink/(ink+dark+.001)),alpha);
         }`}))
      this.wreath.name='Mark';this.wreath.frustumCulled=false;this.wreath.renderOrder=60
      this.wreath.userData.noShade=this.stones.userData.noShade=true
      this.root.add(this.stones,this.wreath)
   }
   render(run:Slinger,camera:T.PerspectiveCamera,dt:number){
      const {sling}=run,{pose,stones}=this
      stones.count=0
      for(const s of sling.shots){
         if(s.spent>=0||stones.count>7)continue
         pose.position.copy(s.p);pose.scale.setScalar(1)
         pose.lookAt(this.at.copy(s.to).addScaledVector(this.at.clone().sub(s.from).normalize(),.6))
         pose.updateMatrix();stones.setMatrixAt(stones.count++,pose.matrix)
      }
      stones.instanceMatrix.needsUpdate=true
      const m=!run.spill&&!run.trail.prize&&!run.showEnd?sling.aim:undefined
      this.shown+=((m?1:0)-this.shown)*(1-Math.exp(-dt*(m?13:20)))
      this.wreath.visible=this.shown>.02
      if(m)this.wreath.position.copy(m.at)
      const d=this.wreath.position.distanceTo(camera.position),size=m?.bell?1.02:.62
      const settle=1+.7*smooth(.24,0,sling.aimAge)
      this.look.value.set(Math.max(size,d*.034)*settle,this.shown,m?.bell?1:1.8,0)
      this.tint.value.set(m?.bell?0xfff3d6:0xffd0d2)
   }
}
