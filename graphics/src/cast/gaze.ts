import * as T from 'three'
import {oval} from '../art/loft'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {V,TAU,clamp,mix} from '../math'
import type {Fields} from '../render/field'
import {celPaint} from './paint'

// An eye one can come close to: the white, an iris with its rays, a pupil that
// goes where the look goes, and a lid that closes over it from above. It looks
// along +z.
export interface EyeStyle{size:number;
   /** Colours of the iris, from the rim to the pupil. */
   iris?:readonly [T.ColorRepresentation,T.ColorRepresentation]
   lid:T.Material;
   /** The lid's colour, from -1 at the bottom to 1 at the top. */
   ink(c:T.Color,y:number):void
   /** Where the lid is when open and when shut, in radians round x. */
   lids?:readonly [open:number,shut:number]
   /** Turns the lids about the way it looks, in radians. An eye that looks out to the side needs it: seen from in front its
    * lid hangs down towards the nose, and whoever has two of those looks angry. With the outer corner lower one looks kind. */
   roll?:number
   /** How much of the eye the iris takes, from 0 to 1. */
   wide?:number}
export class Eye{
   readonly root=new T.Group()
   private readonly lid=new T.Group()
   private readonly under=new T.Group()
   private readonly ball:T.Mesh
   private readonly look={eyeLook:{value:new V(0,0,1)},eyeIris:{value:new T.Color()},eyeHeart:{value:new T.Color()},eyeWide:{value:.5}}
   private readonly way=new V(0,0,1)
   private readonly to=new V()
   constructor(u:Fields,readonly o:EyeStyle){
      const {size:s,iris=[0x3f7f4a,0xe8c85a],wide=.52,roll=0}=o,b=new Draft()
      this.look.eyeIris.value.set(iris[0]);this.look.eyeHeart.value.set(iris[1]);this.look.eyeWide.value=wide
      const fine=Math.round(clamp(30+s*32,40,84));oval(b,new V(),s,s,s,0xffffff,{segments:fine,steps:Math.round(fine*.7)})
      const m=celPaint(u,/*glsl*/`
         vec3 o_=normalize(vOwn),e_=normalize(eyeLook);float d_=acos(clamp(dot(o_,e_),-1.,1.))/eyeWide;
         vec3 s_=normalize(cross(vec3(0.,1.,0.),e_)),t_=cross(e_,s_);vec2 q_=vec2(dot(o_,s_),dot(o_,t_));float a_=atan(q_.y,q_.x);
         float ray_=texture(randomField,vec2(a_*1.2,d_*.12)).r,rim_=smoothstep(1.02,.94,d_);
         vec3 iris_=mix(eyeHeart,eyeIris,smoothstep(.36,.95,d_+.28*(ray_-.5)))*(.74+.52*ray_);
         iris_*=mix(.34,1.,smoothstep(1.0,.84,d_));iris_=mix(iris_,iris_*1.45,smoothstep(.2,-.6,q_.y));
         base=mix(vec3(.93,.89,.80)*mix(.84,1.,smoothstep(-.9,.4,o_.y)),iris_,rim_);
         base=mix(base,vec3(.030,.014,.045),smoothstep(.46,.42,d_));
         float hi_=smoothstep(.20,.16,length(q_-vec2(-.20,.24)*eyeWide*1.5)/eyeWide)+.55*smoothstep(.10,.07,length(q_-vec2(.24,-.20)*eyeWide*1.4)/eyeWide);
         add=vec3(.95,.93,.88)*hi_*mix(.45,1.,day);rim=.05;wrap=.35;spice=0.;broad=${clamp(s*.5-.1,0,.45).toFixed(2)};`,this.look as unknown as Fields,'vOwn=position;')
      m.vertexShader='varying vec3 vOwn;\n'+m.vertexShader;m.fragmentShader='varying vec3 vOwn;uniform vec3 eyeLook,eyeIris,eyeHeart;uniform float eyeWide;\n'+m.fragmentShader
      this.root.add(this.ball=b.mesh(m,'Eye'))
      for(const [g,flip] of [[this.lid,1],[this.under,-1]] as const){
         const l=new Draft(),w=s*(flip>0?1.09:1.055);oval(l,new V(),w,w,w,0xffffff,{segments:fine,steps:Math.round(fine/2),deform:v=>{if(v.y*flip<0)v.y*=.03},pigment:(c,_a,y)=>o.ink(c,y/s)})
         // A lid has an edge, thicker in front. Without it an eye that is shut is only a ball.
         const edge=new T.Color();o.ink(edge,-.4);edge.multiplyScalar(.46)
         sweep(l,Array.from({length:33},(_,i)=>{const a=i/32*TAU;return ring(new V(Math.cos(a)*w*1.004,0,Math.sin(a)*w*1.004),s*.044*(.45+.55*clamp(Math.sin(a)*1.6)))}),edge,{sides:8,divisions:Math.round(fine*.9),close:false,from:Math.max(1,s*4)})
         g.add(l.mesh(o.lid,'Lid'));const turned=new T.Group();turned.rotation.z=roll*(flip>0?1:.5);turned.add(g);this.root.add(turned)
      }
      this.pose(0,1)
   }
   /** `open` from 0, asleep, to 1, wide awake. */
   pose(dt:number,open:number,target?:V){
      const {lid,under,o:{lids=[-1.02,.62]},way,to,look}=this
      // Shut is shut, from behind too, where the two lids do not quite meet.
      this.ball.visible=open>.01
      lid.rotation.x=mix(lids[1],lids[0],clamp(open));under.rotation.x=mix(-.62,.42,clamp(open*1.4))
      if(target){to.copy(target);this.root.updateWorldMatrix(true,false);this.root.worldToLocal(to).normalize();to.z=Math.max(.72,to.z);to.normalize()}else to.set(0,-.08,1).normalize()
      way.lerp(to,dt?1-Math.exp(-7*dt):1).normalize();look.eyeLook.value.copy(way)
   }
}
