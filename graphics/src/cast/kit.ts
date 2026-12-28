import * as T from 'three'
import {V,TAU,clamp,mix,smooth} from '../math'
import {Draft} from '../art/mesh'
import {loft,oval} from '../art/loft'
import {ring,sweep} from '../art/sweep'
import {reach,socket} from '../motion/arms'
import {piping} from './form'
import {celPaint,himself} from './paint'
import type {Vooo} from './vooo'
import type {Fields} from '../render/field'
import type {Blade} from '../gameplay/blade'
import type {Sight} from '../gameplay/sight'
import type {Gleam} from '../gameplay/gleam'
import type {Player} from '../gameplay/player'

// What the last four islands give him to wear: the Miner's Lamp at his belt, the Walnut Goggles on his forehead or before
// his eyes, and the Anchor Hammer over his shoulder.
const brass=new T.Color(0xc08a3e),dark=new T.Color(0x6d4a2c),iron=new T.Color(0x5b6a78)
/** Hangs from its ring, which is the origin. `glow` is how brightly it burns. */
export function minersLamp(u:Fields,glow={value:1}){
   const g=new T.Group(),b=new Draft(),light=new Draft();g.name='Miner’s Lamp'
   sweep(b,Array.from({length:15},(_,i)=>{const a=Math.PI*(i/14*1.7-.85);return ring(new V(Math.sin(a)*.040,-.034+Math.cos(a)*.034,0),.0052)}),dark,{sides:8,divisions:30})
   // A cap like a bell, a cage of four rods, and a round tank with a small tap.
   loft(b,[[-.066,.012,.012],[-.070,.030,.030],[-.082,.046,.046],[-.094,.049,.049],[-.099,.044,.044]],brass,{segments:26,steps:3})
   loft(b,[[-.180,.040,.040],[-.186,.050,.050],[-.206,.054,.054],[-.228,.046,.046],[-.236,.020,.020],[-.237,.001,.001]],brass,{segments:26,steps:3})
   for(let i=0;i<4;i++){const a=i/4*TAU+.4,p=(y:number,r:number)=>new V(Math.cos(a)*r,y,Math.sin(a)*r);sweep(b,[ring(p(-.095,.044),.0036),ring(p(-.138,.049),.0036),ring(p(-.184,.045),.0036)],dark,{sides:7,divisions:9})}
   oval(b,new V(.052,-.208,0),.012,.008,.008,dark,{segments:10,steps:5})
   loft(light,[[-.099,.030,.030],[-.116,.040,.040],[-.140,.042,.042],[-.166,.038,.038],[-.181,.030,.030]],0xffd98c,{segments:22,steps:3})
   g.add(b.mesh(celPaint(u,'rim=.26;vec3 g_=brush(patchUV*vec2(2.,3.));base*=.86+.28*g_.r;'),'Case of the lamp'),
      light.mesh(celPaint(u,'float f_=1.-smoothstep(.0,.055,abs(P.y-lampAtY));vec3 hot=mix(dye(vec3(1.,.62,.22)),dye(vec3(1.,.93,.66)),f_);base=mix(base*.45,hot,burning);add=hot*burning*(1.1+.12*sin(t*9.1)+.08*sin(t*14.7));',{burning:glow,lampAtY:{value:0}}),'Flame of the lamp'))
   for(const o of g.children){const m=(o as T.Mesh).material as T.ShaderMaterial;if(m.uniforms.burning)m.fragmentShader='uniform float burning,lampAtY;\n'+m.fragmentShader}
   return g
}
/** Two halves of a walnut with glass in them. Their zero is the middle between his eyes, and they look along z. */
export function walnutGoggles(u:Fields){
   const g=new T.Group(),b=new Draft(),glass=new Draft();g.name='Walnut Goggles'
   const nut=new T.Color(0x8a5a32),pale=new T.Color(0xc99a5e),strap=new T.Color(0x5c3a26),c=new T.Color()
   for(const s of [-1,1]){
      // A shell: wrinkled as walnuts are, with a smooth cut edge in front.
      const at=new V(s*.074,0,-.006),n=30,h=9,k=b.count
      for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
         const a=i%n/n*TAU,f=j/h,r=mix(.066,.047,f*f)*(1+.05*Math.sin(a*2+s)),wrinkle=.0042*Math.sin(a*7+3*Math.sin(f*5+a*2))*Math.sin(Math.PI*clamp(f*1.1))
         c.copy(nut).lerp(pale,.35+.35*Math.sin(a*7+3*Math.sin(f*5+a*2))*Math.sin(Math.PI*f)+(j===0?.35:0)).lerp(strap,f*.35)
         b.point(new V(at.x+Math.cos(a)*(r+wrinkle),Math.sin(a)*(r*.94+wrinkle),.040-.052*f-.010*Math.cos(a)*s*f),c,i/n,f,1-.25*f)
      }
      b.join(k,n,h,true)
      piping(b,Array.from({length:33},(_,i)=>{const a=i/32*TAU;return new V(at.x+Math.cos(a)*.0585*(1+.05*Math.sin(a*2+s)),Math.sin(a)*.055*(1+.05*Math.sin(a*2+s)),.041)}),.0068,0xd8b070,7,1)
      const q=glass.count;glass.point(new V(at.x,0,.046),new T.Color(0xbfe8d8),0,0,1)
      for(let i=0;i<=28;i++){const a=i/28*TAU;glass.point(new V(at.x+Math.cos(a)*.054,Math.sin(a)*.051,.036),new T.Color(0x7cc4b4),1,i/28,1)}
      for(let i=0;i<28;i++)glass.triangle(q,q+1+i,q+2+i)
   }
   sweep(b,[ring(new V(-.022,.006,.034),.010),ring(new V(0,.014,.040),.0085),ring(new V(.022,.006,.034),.010)],strap,{sides:8,divisions:10})
   // The strap goes all the way round his head.
   sweep(b,Array.from({length:23},(_,i)=>{const a=mix(.62,TAU-.62,i/22);return ring(new V(Math.sin(a)*.232,.012+.014*Math.cos(a),-.215+Math.cos(a)*.238),.0045,.015)}),strap,{sides:8,divisions:60})
   g.add(b.mesh(celPaint(u,'rim=.18;vec3 g_=brush(patchUV*vec2(3.,2.));base*=.82+.34*g_.r;'),'Shells of the goggles'),
      glass.mesh(celPaint(u,'float e_=patchUV.x;base*=mix(1.15,.7,e_);add=base*mix(.10,.42,seeing)*(1.-.5*e_);',{seeing:{value:0}}),'Glasses of the goggles'))
   const m=(g.children[1] as T.Mesh).material as T.ShaderMaterial;m.fragmentShader='uniform float seeing;\n'+m.fragmentShader
   return g
}
/** The hand closes at the origin, and the head of it is up. */
export function anchorHammer(u:Fields){
   const g=new T.Group(),b=new Draft(),wood=new Draft();g.name='Anchor Hammer'
   sweep(wood,[ring(new V(0,-.20,0),.022),ring(new V(.004,-.05,0),.021),ring(new V(-.003,.22,0),.023),ring(new V(0,.50,0),.026)],new T.Color(0x7b4b33),{sides:12,divisions:18,ribs:(a,v)=>1+.05*Math.sin(3*a+v*9)})
   piping(wood,Array.from({length:57},(_,i)=>{const a=i*TAU/8;return new V(Math.cos(a)*.0255,-.10+i*.0040,Math.sin(a)*.0255)}),.0068,0xd9c39a,6,1)
   // A stock with a ball at both ends, two thick arms that come round again, and a fluke on each.
   sweep(b,[ring(new V(0,.44,0),.040),ring(new V(0,.56,0),.046),ring(new V(0,.70,0),.050),ring(new V(0,.80,0),.060)],iron,{sides:14,divisions:12})
   for(const s of [-1,1]){
      const arm=[new V(0,.80,0),new V(s*.10,.812,0),new V(s*.20,.765,0),new V(s*.265,.675,0),new V(s*.285,.575,0)]
      sweep(b,arm.map((p,i)=>ring(p,[.066,.060,.050,.040,.024][i],[.066,.062,.054,.042,.026][i])),iron,{sides:14,divisions:26})
      sweep(b,[ring(new V(s*.215,.640,0),.012,.060),ring(new V(s*.268,.625,0),.020,.066),ring(new V(s*.310,.560,0),.010,.036),ring(new V(s*.318,.505,0),.003,.006)],new T.Color(0x71828f),{sides:12,divisions:14})
   }
   sweep(b,Array.from({length:21},(_,i)=>{const a=i/20*TAU;return ring(new V(Math.cos(a)*.036,-.236+Math.sin(a)*.036,0),.0085)}),iron,{sides:8,divisions:42})
   // Barnacles have moved in on one side.
   for(const [x,y,r] of [[.05,.858,.018],[.085,.850,.013],[.015,.866,.012],[-.17,.812,.014]] as const)loft(b,[[0,r,r],[r*.7,r*.62,r*.62],[r*.75,r*.4,r*.4],[r*.4,r*.25,r*.25]],0xd9d2bd,{origin:new V(x,y,.012),segments:12,steps:2})
   g.add(wood.mesh(celPaint(u,'rim=.16;vec3 g_=brush(patchUV*vec2(1.,4.));base*=.84+.32*g_.r;'),'Shaft of the hammer'),b.mesh(celPaint(u,'rim=.20;vec3 g_=brush(patchUV*vec2(2.,3.)+.4);base*=.74+.5*g_.r;base=mix(base,base*vec3(1.35,.86,.60),smoothstep(.58,.80,g_.g)*.55);'),'Head of the hammer'))
   return g
}
interface Wearer{
   readonly hero:Player
   readonly journal:{expects(tool:string):boolean;carries(tool:string):boolean}
   readonly sight?:Sight;readonly gleam?:Gleam
   readonly trail:{prize?:unknown;readonly blade?:Pick<Blade,'armed'|'age'|'hammer'>}
   spill?:unknown
}
const hand=new V(),q0=new T.Quaternion(),q1=new T.Quaternion(),e=new T.Euler(),lie=new T.Quaternion(),rest=new V(-.05,.98,-.20)
export class Kit{
   private lamp?:T.Group
   private lens?:T.Group
   private anchor?:T.Group
   private readonly glow={value:0}
   private swing=0
   private rate=0
   /** Where the lamp hangs, and how bright it is: an island hands this to its mood. */
   readonly light=new T.Vector4()
   constructor(private readonly u:Fields,private readonly hero:Vooo){}
   private make(run:Wearer){
      const {u,hero}=this,has=(id:string)=>run.journal.expects(id)
      if(!this.lamp&&has('lamp')){this.lamp=himself(minersLamp(u,this.glow));this.lamp.scale.setScalar(.92);hero.rig.root.add(this.lamp)}
      if(!this.lens&&has('goggles')){this.lens=himself(walnutGoggles(u));hero.rig.head.add(this.lens)}
      if(!this.anchor&&has('anchor')){this.anchor=himself(anchorHammer(u));hero.node.add(this.anchor)}
   }
   render(run:Wearer,t:number,dt:number){
      this.make(run)
      const {lamp,lens,anchor,light,hero}=this,{hero:h,journal,sight}=run,r=hero.rig,shown=!run.trail.prize
      light.w=0
      if(lamp){
         lamp.visible=journal.carries('lamp')&&(sight?.lamp??0)>.01
         const n=Math.max(1,Math.ceil(dt*90)),goal=clamp(-.10*h.spin,-.7,.7)+.10*Math.sin(h.footsteps*3.1)*clamp(h.pace/4)
         for(let i=0;i<n;i++){this.rate+=(95*(goal-this.swing)-5*this.rate)*dt/n;this.swing+=this.rate*dt/n}
         lamp.position.set(-.168,-.028,.112);lamp.rotation.set(-r.root.rotation.x*.8+.3*this.swing,.5,this.swing)
         this.glow.value=sight?.lamp??0
         if(lamp.visible&&sight&&sight.lamp>0){lamp.getWorldPosition(hand);light.set(hand.x,hand.y+.25,hand.z,sight.lamp*(1+.035*Math.sin(t*9.1)+.025*Math.sin(t*14.7)))}
      }
      // The Light Spell is a lamp too, for one breath, and a far stronger one.
      const {gleam}=run;if(gleam&&gleam.power>.01)light.set(gleam.at.x,gleam.at.y+.6,gleam.at.z,Math.max(light.w,7*gleam.power))
      if(lens){
         const w=sight?.truth??0
         lens.visible=journal.carries('goggles')&&w>.01
         // From his forehead down over his eyes.
         lens.position.set(0,mix(.318,.158,w),mix(.196,.232,w));lens.rotation.x=mix(-.62,-.02,w)
         ;((lens.children[1] as T.Mesh).material as T.ShaderMaterial).uniforms.seeing.value=w
      }
      if(anchor){
         const {blade}=run.trail,held=!!blade?.hammer
         anchor.visible=held&&shown&&!run.spill
         if(anchor.visible)this.strike(anchor,r,blade!.age,h)
      }
   }
   // Up over his head with both hands, and down on whatever is there.
   private strike(node:T.Object3D,r:Vooo['rig'],age:number,h:Player){
      const w=smooth(0,.07,age)*smooth(.66,.42,age),up=smooth(0,.15,age),fall=smooth(.15,.25,age),a=mix(mix(-.2,-.55,up),1.72,fall)
      lie.setFromEuler(e.set(.10,0,2.62,'YXZ'))
      if(w>.002){
         const y=mix(mix(.95,1.42,up),.62,fall),z=mix(mix(.25,.02,up),.40,fall),bow=mix(-.20*up,.62,fall)*w
         r.waist.rotation.x+=bow;r.head.rotation.x-=.5*bow;r.root.position.y-=.09*fall*w
         reach(r,r.limbs[0],-.05,y,z,w);reach(r,r.limbs[1],.07,y-.09,z-.03,w)
         socket(r,0,hand);q1.setFromEuler(e.set(a,0,.06,'YXZ'))
      }else hand.copy(rest)
      // Else it lies over his shoulder, head up, the way one carries an oar.
      const back=q0.copy(lie);node.position.copy(rest).setY(rest.y+(r.root.position.y-.565));if(h.swim)node.position.y-=.1
      node.position.lerp(hand,w);node.quaternion.slerpQuaternions(back,w>.002?q1:back,w);node.scale.setScalar(.86)
   }
}
