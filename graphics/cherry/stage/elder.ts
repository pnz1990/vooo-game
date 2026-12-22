import * as T from 'three'
import {V,TAU,clamp,mix,noise,profile,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep,timber} from '../../src/art/sweep'
import {STILL,type Shades} from '../../src/render/shadow'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {Bloom,blossoms,openness,type Puff} from '../render/blossom'
import {cap,heart} from './isles'

// The great tree. Its bole is a function, so that the bark one climbs on,
// the hollow inside it and the picture always agree.
export const bole={foot:43,fork:91}
const girth=[[43,14.6],[46,12.9],[50,11.1],[56,9.7],[64,8.9],[74,8.7],[82,9.4],[88,10.6],[93,11.4]]
const drift=[[43,0,0],[56,-.7,.3],[70,.5,-.2],[82,.9,.2],[93,.2,0]]
// Bearings of the buttress roots, in radians from east towards north, with
// how far each runs and how thick it leaves the bole.
export const buttress:[a:number,reach:number,thick:number][]=[
   [-2.62,1.12,3],[-2.12,.94,2.5],[-1.72,1.04,2.7],[-1.18,1.08,2.9],[-.72,.9,2.3],[-.24,1,2.8],[.33,.92,2.4],[.9,1,2.7],[1.5,.95,2.5],[2.1,1,2.8],[2.72,.9,2.4]]
const turnOf=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
export const axisAt=(y:number):[number,number]=>[profile(drift,y,1),profile(drift,y,2)]
export function boleAt(a:number,y:number){
   let r=profile(girth,y)
   const low=smooth(62,44,y)
   let flare=0
   for(const [b,,w] of buttress)flare+=Math.exp(-((turnOf(a-b)/(.17+.03*w))**2))
   r*=1+.3*low*low*(flare-.55)
   // Long muscles that wind a little on their way up.
   const wind=a+.013*(y-43)
   r*=1+.052*Math.sin(5*wind+1.2)*smooth(100,60,y)+.036*Math.sin(9*wind-y*.031)+.017*Math.sin(17*wind+y*.09)
   return r+.42*(noise(a*5+40,y*.22)-.5)
}

// Bark in long plates with moss in the lee and gold where the sun rakes it.
const skin=timber.replace('base=mix(base,dye(vec3(.281,.325,.063)),moss*detail);','')+/*glsl*/`
   vec2 trunk=vec2(patchUV.x*9.,patchUV.y*.085);
   vec3 knife=brush(trunk*vec2(.92,.41)+A.z)*detail;
   vec4 plate=texture(plates,vec2(trunk.x*.34,trunk.y*.13)+.02*(knife.rg));
   float split=(1.-smoothstep(.03,.17,plate.r))*smoothstep(.25,.7,A.x);
   float vertical=texture(randomField,vec2(trunk.x*.71,trunk.y*.23)+knife.rg*.05).g;
   float groove=1.-smoothstep(.01,.1,abs(vertical-.43));
   base*=(1.-.34*split-.24*groove)*(.94+.5*knife.r);
   base=mix(base,base*vec3(1.24,1.08,.9),smoothstep(.1,.34,knife.g));
   base+=vec3(.05,.03,.017)*smoothstep(.17,.29,plate.r)*(1.-smoothstep(.29,.42,plate.r));
   float lee=smoothstep(.56,.8,texture(randomField,P.xz*.045+P.y*vec2(.021,.013)).g+.4*n.y+.12*knife.b-.009*max(0.,P.y-47.));
   base=mix(base,dye(vec3(.43,.44,.215))*(.8+.6*knife.r),lee*.66*A.y);
   n=normalize(n+vec3(plate.b-.5,.0,plate.a-.5)*.22*detail);
   ao=A.x*(1.-.3*split);
   rim=.22;
`
export function hide(u:Fields){
   const m=material(u,skin)
   m.fragmentShader='uniform sampler2D plates;\n'+m.fragmentShader
   return m
}

type Limb=[x:number,y:number,n:number,r:number][]
export const limbs:Limb[]=[
   [[-3.4,81,-.6,4.6],[-11.5,87,-3.5,3.3],[-22,90.8,-7.4,2.5],[-34,92.4,-9.4,1.9],[-46,95.4,-8.6,1.15],[-57,99.4,-6,.45]],
   [[3.8,79.5,-.8,4.7],[12.2,84.4,-4,3.4],[23.4,87.6,-7,2.55],[35.4,89.6,-8.8,1.9],[46.6,93.4,-8,1.15],[57,97.8,-5.6,.45]],
   [[-2.6,86,.6,5],[-7.4,96.6,1.8,3.6],[-13.6,104.6,4.4,2.6],[-22,111.4,7.8,1.6],[-32,117.4,11,.5]],
   [[2.8,86,.8,4.8],[7.8,96.4,1.4,3.5],[15.6,104.8,3.2,2.4],[25.4,111,6,1.5],[36,115.8,9,.5]],
   [[.2,85,-2.4,4.1],[1.2,94.4,-10.6,2.9],[-2.6,100.6,-21.6,2.1],[-7.4,104,-33.6,1.35],[-10,107,-45,.45]],
   [[1.6,84,3.4,4.6],[5.6,92.4,13,3.2],[10.6,97.4,26,2.3],[13,101.6,40,1.4],[14.6,106,53,.45]],
   [[-3,84.6,3,4.2],[-12.6,91.6,13,2.9],[-24,96.4,24.4,2.05],[-34,101,35.4,1.2],[-43,105.6,45,.4]],
   [[4,84,2,4.2],[16,91,10.6,2.9],[29,95.6,20.4,2],[40.6,100.6,30,1.15],[50,105.4,38,.4]],
   [[2.4,88,-2,3.4],[9.4,97.6,-9.6,2.5],[19.6,103.4,-19,1.75],[30.4,106.4,-28.4,1.05],[39,109.6,-36,.35]],
   [[-2,88,-2,3.3],[-11.4,97.8,-10.4,2.4],[-22,103,-20,1.7],[-32.4,106,-28.6,1],[-41,109,-36,.35]]
]
export function puffs(){
   const r=rng(4242),list:Puff[]=[]
   const put=(x:number,y:number,n:number,rad:number,h:number,light:number,hue=0)=>list.push({at:new V(x,y,-n),r:rad,h,light,hue})
   put(0,126,2,19.5,11.5,1.08)
   const hoop=(count:number,reach:number,y:number,rad:number,h:number,light:number,turn:number,skip?:(a:number)=>boolean)=>{
      for(let i=0;i<count;i++){
         const a=turn+i*TAU/count+r(-.1,.1)
         if(skip?.(a))continue
         const q=reach*r(.93,1.06),x=Math.cos(a)*q
         // Coral on the side the sun rises over, cooler rose on the other.
         put(x,y+r(-1.6,1.6),Math.sin(a)*q*.95,rad*r(.88,1.12),h*r(.9,1.12),light*r(.95,1.03),.16*x/60+r(-.06,.06))
      }
   }
   const facing=(a:number,w:number)=>Math.abs(turnOf(a+Math.PI/2))<w
   hoop(7,22,120,16.5,10,1.05,.3)
   hoop(11,42,110.5,15,9.4,1,.1)
   hoop(15,56.5,99.5,12.6,8.6,.95,.24,a=>facing(a,.1))
   hoop(13,59,89.5,9.8,7.2,.86,.05,a=>facing(a,.62))
   hoop(7,50,82.5,7.4,5.4,.78,.62,a=>facing(a,.8))
   // A dim inner storey, seen between the limbs from below.
   hoop(9,33,103.5,13.5,8,.62,.5)
   hoop(4,15,108.5,13,7,.6,.8)
   return list
}

function twig(b:Draft,from:V,to:V,thick:number,tint:T.Color,r:ReturnType<typeof rng>,sides=7){
   const mid=from.clone().lerp(to,.52)
   mid.y-=from.distanceTo(to)*r(.03,.12);mid.x+=r(-1,1)*thick*2;mid.z+=r(-1,1)*thick*2
   sweep(b,[ring(from,thick),ring(mid,thick*.62),ring(to,thick*.2)],tint,{sides,divisions:9,ribs:(a,v)=>1+.12*Math.sin(3*a+v*7),offset:r(0,3)})
}
// Bole, buttresses and boughs, without a twig. Shoulders meet this too.
export function trunk(r:ReturnType<typeof rng>,limbed=true){
   const bark=new Draft(),tint=new T.Color(0x8d6449),p=new V(),joints:V[]=[]
   const seg=150,rows=96,top=94
   for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
      const f=j/rows,y=mix(bole.foot-1.5,top,f**1.12),a=(i%seg)*TAU/seg,q=boleAt(a,y),[cx,cn]=axisAt(y)
      p.set(cx+Math.cos(a)*q,y,-(cn+Math.sin(a)*q))
      // Hollows between the muscles are darker than their backs.
      const rib=q-(boleAt(a-.09,y)+boleAt(a+.09,y))/2
      bark.point(p,tint,i/seg*6,y*.5,clamp(.8+.5*rib)*mix(.72,1,smooth(43,54,y)),1,.3)
   }
   bark.join(0,seg,rows,true)
   for(const [a,reach,w] of buttress){
      const c=Math.cos(a),s=Math.sin(a),side=r(-.4,.4),line=[]
      const spots:[number,number,number][]=[[7.6,54.5,1],[11,50.6,1.04],[14.2,47.9,.86],[18,46.5,.66],[22.4,45.5,.48],[27,44,.36]]
      for(const [d,y,k] of spots){
         const f=(d-7.6)/19,q=d*mix(1,reach,f),bend=side*f*f*7+1.1*Math.sin(f*5+a*3)*f
         const x=c*q-s*bend,n=s*q+c*bend,ground=cap(heart,x,n)
         line.push(ring(new V(x,Number.isFinite(ground)&&d>13?Math.max(ground+w*k*.36-(d>25?1.4:0),0):y,-n),w*k,w*k*.82))
      }
      sweep(bark,line,tint,{sides:16,divisions:40,cavity:.7,offset:r(0,4),bend:1,ribs:(b,v)=>1+.1*Math.sin(3*b+v*6+a)+.06*Math.sin(7*b-v*9)})
      // Side roots that let go of the big one and slip under the grass.
      for(let i=0;i<3;i++){
         const from=line[2+(i%2)].point.clone(),b=a+r(.35,.8)*(i%2?1:-1),l=r(5,10)
         const to=from.clone().add(new V(Math.cos(b)*l,0,-Math.sin(b)*l)),g=cap(heart,to.x,-to.z)
         to.y=(Number.isFinite(g)?g:43)-.5
         const mid=from.clone().lerp(to,.5);mid.y=Math.max(mid.y,cap(heart,mid.x,-mid.z)+.1)
         sweep(bark,[ring(from,w*.32),ring(mid,w*.24),ring(to,w*.1)],tint,{sides:9,divisions:12,bend:1,ribs:(q,v)=>1+.1*Math.sin(3*q+v*5)})
      }
   }
   if(limbed)for(const limb of limbs){
      const nodes=limb.map(([x,y,n,q])=>ring(new V(x,y,-n),q))
      sweep(bark,nodes,tint,{sides:18,divisions:44,cavity:.72,offset:r(0,4),bend:.6,ribs:(a,v)=>1+(.1-.05*v)*Math.sin(4*a+v*9)+.05*Math.sin(9*a-v*12)})
      const curve=new T.CatmullRomCurve3(nodes.map(o=>o.point),false,'centripetal')
      for(let i=3;i<=10;i++)joints.push(curve.getPoint(i/10))
   }
   return {bark,joints,tint}
}
export function elder(u:Fields,shades?:Shades){
   const root=new T.Group(),r=rng(91),{bark,joints,tint}=trunk(r)
   root.name='The great tree'
   const cloud=puffs(),flowers=[0,1,2,3].map(()=>new Bloom(r)),mass=new Draft()
   for(const o of cloud){
      const under=o.at.clone().setY(o.at.y-o.h*.3)
      let best=joints[0],d=Infinity
      for(const j of joints){const e=j.distanceToSquared(under)+(j.y>under.y?90:0);if(e<d){d=e;best=j}}
      if(d>4)twig(bark,best,under,clamp(Math.sqrt(d)*.034,.24,.72),tint,r)
      for(let i=0;i<3;i++){
         const a=r(0,TAU),end=under.clone().add(new V(Math.cos(a)*o.r*.72,r(-.1,.35)*o.h,Math.sin(a)*o.r*.72))
         twig(bark,under,end,.26,tint,r,5)
      }
      // Every great form is a heap of smaller ones: many on its back, a few
      // under it. Quarters of the crown are drawn apart, so that a lens
      // inside the tree only pays for what it looks at.
      const part=flowers[(o.at.x>0?1:0)+(o.at.z>0?2:0)],open=(p:V)=>.17+1.12*openness(p,cloud,17)
      const many=Math.round(5+o.r*.5)
      for(let i=0;i<many;i++){
         const y=i?1-1.5*(i+r(-.2,.2))/many:1,a=i*2.39996+o.r,k=Math.sqrt(Math.max(0,1-y*y)),s=o.r*(y>.4?r(.4,.56):r(.3,.46))
         const at=o.at.clone().add(new V(Math.cos(a)*k*o.r*.66,y*o.h*.58,Math.sin(a)*k*o.r*.66))
         const child:Puff={at,r:s,h:s*r(.62,.82),light:o.light*(y>0?1:.9),hue:o.hue+r(-.08,.08)}
         part.core(mass,child,.82,1,open,o)
         part.add(child,Math.round(14+s*s*1.25),1.12+s*.075,y>.2?-.35:-.8,open,o)
      }
      part.core(mass,o,.6,1.2,open)
   }
   // Long strands that hang from the rim of the crown like slow rain.
   const strand=(x:number,y:number,n:number,long:number,wide:number)=>{
      const part=flowers[(x>0?1:0)+(n<0?2:0)],count=Math.round(long*2.1)
      for(let i=0;i<count;i++){
         const f=i/count,w=wide*(1-.62*f)*(.7+.5*Math.sin(f*9+x)**2)
         part.add({at:new V(x+.9*Math.sin(f*2.3+n)*f,y-f*long,-n+.7*Math.cos(f*2+x)*f),r:w*.42,h:.5,light:mix(.98,1.2,f),hue:.1},2,mix(.62,.32,f),-.9)
      }
   }
   strand(-35.5,86,-30,30,2.3);strand(-31.6,85,-34,17,1.3);strand(-19.4,93,-46,12,1.2);strand(15.6,87,-43,17,1.4);strand(21.8,97,-50,11,1.4)
   strand(27.8,80,-32,12,1.3);strand(41.6,92,-34,31,2.5);strand(45,90,-31,13,1.2);strand(51.6,92,-22,17,1.6);strand(-52,88,-12,15,1.6)
   strand(-47,86,17,16,1.6);strand(48,87,20,19,1.7);strand(12,88,50,17,1.6);strand(-20,90,48,15,1.4)
   const paint=blossoms(u,6),wood=bark.mesh(hide(u),'Bole and limbs')
   root.add(wood)
   shades?.register(wood,STILL)
   const inner=mass.mesh(paint.colour,'Crown mass')
   inner.userData.noClip=true
   root.add(inner)
   shades?.register(inner,STILL)
   flowers.forEach((f,i)=>{
      const m=f.mesh(paint.colour,'Crown flowers '+i)
      m.userData.noShade=m.userData.noClip=true
      root.add(m)
   })
   return root
}
