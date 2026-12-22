import * as T from 'three'
import {V,TAU,clamp,fbm,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {plume} from '../render/plume'
import {basalt,shaft} from './basalt'
import {sea} from './mountain'

// The mountain is one of a chain. Its sisters stand in the burning sea,
// each with a torn rim, ribs of ash and a stream or two finding the shore.
interface Sister {bearing:number;away:number;r:number;h:number;streams:number;smoke?:number}
const chain:Sister[]=[
   {bearing:-28,away:560,r:240,h:172,streams:3,smoke:1.3},{bearing:14,away:760,r:300,h:226,streams:2,smoke:1.7},
   {bearing:47,away:430,r:150,h:92,streams:2},{bearing:78,away:640,r:250,h:188,streams:3,smoke:1.4},
   {bearing:104,away:370,r:118,h:66,streams:1},{bearing:131,away:590,r:230,h:150,streams:3,smoke:1.1},
   {bearing:168,away:470,r:176,h:112,streams:2},{bearing:205,away:690,r:280,h:214,streams:3,smoke:1.6},
   {bearing:238,away:400,r:128,h:78,streams:1},{bearing:266,away:610,r:236,h:166,streams:3,smoke:1.2},
   {bearing:304,away:455,r:150,h:98,streams:2}
]
export function vista(u:Fields){
   const root=new T.Group(),b=new Draft()
   root.name='The chain'
   for(const [k,s] of chain.entries()){
      const a=s.bearing*Math.PI/180,cx=Math.sin(a)*s.away,cz=-90-Math.cos(a)*s.away,seed=k*17.3+3
      // Radius runs from inside the crater to the shore, the angle all round.
      const at=(f:number,q:number,lift=0)=>{
         const co=Math.cos(q),si=Math.sin(q)
         const rib=fbm(co*3.1+seed,si*3.1+f*.9,3),fold=fbm(co*7.3+seed,si*7.3+f*2.1+9,2)
         const g=clamp((f-.12)/.88),rim=noise(co*2.4+seed*2,si*2.4)
         const height=f<.12?mix(.78,.93,f/.12)*(.92+.16*rim):(.93*(.92+.16*rim*(1-g)**3))*((1-g)**1.62*.82+.18*(1-g))
         const wide=s.r*mix(.045,1,f)*(1+.3*rib*smooth(.05,.6,f)+.12*fold*smooth(.1,.5,f))
         return new V(cx+si*wide,height*s.h*(1-(.3*Math.max(0,-rib)+.16*Math.max(0,-fold))*g*(1-g)*4)-3+lift,cz+co*wide)
      }
      const first=b.count,seg=96,rows=24,foot=new T.Color(0x6b5054),head=new T.Color(0x3d2f38)
      for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
         const f=(j/rows)**1.25,q=i%seg*TAU/seg
         b.point(at(f,q),head.clone().lerp(foot,smooth(.08,.85,f)),i/seg*9,f*5,1,0,smooth(.2,.1,f)*(s.smoke?1:.45))
      }
      b.join(first,seg,rows)
      const r=rng(700+k)
      for(let i=0;i<s.streams;i++){
         // Keep them on the side that can be seen from here.
         const q=-a+(i-(s.streams-1)/2)*r(.42,.66)+r(-.12,.12)
         const swing=r(.08,.17),phase=r(0,9),wide=r(.008,.0145)*s.r,line=b.count,steps=44,reach=r(.7,1)
         for(let j=0;j<=steps;j++){
            const f=.1+j/steps*.9*reach,w=q+swing*Math.sin(f*7+phase)*f,half=wide*(.7+2.6*f*f)/Math.max(.05,s.r*mix(.045,1,f))
            b.point(at(f,w-half,s.h*.006),head,0,f*6,1,1,j/steps);b.point(at(f,w+half,s.h*.006),head,1,f*6,1,1,j/steps)
         }
         b.join(line,1,steps)
      }
      if(s.smoke)root.add(plume(u,{x:cx,n:-cz,y:s.h*.86-3,h:210*s.smoke,r0:s.r*.045,r1:62*s.smoke,lean:120*s.smoke,near:false,seed:k*2.7}))
   }
   const cones=b.mesh(material(u,`
      vec4 broad=texture(randomField,P.xz*.0043+P.y*.0061);
      vec4 fine=texture(randomField,vec2(patchUV.x*.31,patchUV.y*.09)+broad.gb*.05);
      vec4 rill=texture(randomField,vec2(patchUV.x*1.3+(fine.g-.5)*.12,patchUV.y*.045));
      float gully=smoothstep(.4,.62,rill.r*.7+fine.r*.34);
      base=mix(C*.44,C*1.22,gully)*(.72+.5*broad.r);
      base=mix(base,dye(vec3(.62,.36,.27)),.34*smoothstep(.55,.7,broad.g*.7+fine.b*.35));
      rim=.08;
      if(A.y>.5){
         // Streams crust over on their way down and break out again below.
         vec4 skin=texture(randomField,vec2(patchUV.x*.21+A.z*3.,patchUV.y*.62-t*.0035));
         vec4 grit=texture(randomField,vec2(patchUV.x*.6,patchUV.y*2.1-t*.006));
         float edge=abs(patchUV.x-.5)*2.+.75*(skin.g-.5)+.4*(grit.r-.5);
         if(edge>.72)discard;
         float open=smoothstep(.36,.6,skin.r*.72+grit.g*.3+.22*(1.-A.z)-.1);
         vec3 molten=mix(vec3(.9,.13,.018),vec3(1.5,.58,.09),smoothstep(.6,.05,edge)*open);
         base=vec3(.03,.012,.012);add=molten*mix(.2,1.,open)*mix(1.1,.7,A.z);
      }else add=vec3(1.5,.3,.036)*A.z*A.z*(.6+.6*fine.b);`),'Sisters')
   cones.userData.noClip=cones.userData.noShade=true
   cones.frustumCulled=false
   root.add(cones)
   // Nearer in, the sea breaks on stacks of old column.
   const stacks=new Draft(),r=rng(8128)
   for(const [bearing,away,size] of [[158,98,1],[176,132,1.5],[196,104,.8],[214,140,1.4],[140,128,1.2],[88,104,1.1],[66,134,1.6],[108,140,1],[44,116,1],[20,126,1.4],[-8,112,.9],[-34,122,1.3],[-62,104,1],[-88,126,1.5],[-116,108,.9]]){
      const a=bearing*Math.PI/180,cx=Math.sin(a)*away,cn=90+Math.cos(a)*away,tall=r(9,19)*size
      for(let i=0;i<34;i++){
         const q=i*2.39996,d=Math.sqrt(i/34)*7.4*size,x=cx+Math.sin(q)*d,n=cn+Math.cos(q)*d
         const top=sea+tall*(1-(d/(8.6*size))**1.5)*r(.62,1.12)+.6
         shaft(stacks,new V(x,top,-n),r(1,1.5)*size,sea-1,r,new T.Color(0x54434a).lerp(new T.Color(0x7d645e),r()),1)
      }
   }
   const m=stacks.mesh(basalt(u),'Sea stacks')
   m.userData.noClip=m.userData.noShade=true
   root.add(m)
   return root
}
