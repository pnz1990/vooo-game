import * as T from 'three'
import {V,rng,TAU,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft} from '../../src/art/loft'
import {petal} from '../../src/cast/form'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {ground} from '../../src/world/land'
import {GardenRock} from '../../src/environment/rocks'
import {Flags} from '../../src/environment/flags'
import type {Verge} from '../../src/environment/verge'
import {tiers,span,tierHeight,dressedStone as stair,janRing as circle,songGate} from './royal'

const earth=(x:number,n:number)=>ground(x,-n)
const sin=Math.sin,cos=Math.cos
const brass=0xd39647,bronze=0x82502e,teal=0x145656

const site=(s:number,d:number)=>{
   const v=stair(s,d)
   return v.setY(ground(v.x,v.z))
}
const limewash=`
 vec3 daub=brush((P.xz+P.y*vec2(.373,.579))*.431);
 vec3 grit=texture(randomField,P.xz*.173+P.y*.079).rgb;
 vec3 cut=texture(plates,P.xz*.511).rgb;
 float dirt=sat(.39+1.36*daub.y+.72*(grit.r-.5));
 float crack=1.-smoothstep(.031,.117+fwidth(cut.x),cut.x);
 float moss=smoothstep(.49,.69,grit.g+.11*(cut.g-.5)+daub.g*.387);
 base=mix(base,vec3(.191,.254,.073),moss*.33);
 base*=.697+.37*dirt+.176*cut.b-.151*crack+.09*daub.x;
 ao=A.x;rough=.98;`

const paving=limewash+`
 float x=abs(patchUV.x);
 float border=1.-smoothstep(.027,.043,abs(x-1.194));
 float edge=smoothstep(1.223,1.243,x);
 float tile=abs(fract((patchUV.x+.519*A.z+.014*daub.g)*.932)-.5);
 float groove=1.-smoothstep(.002,.017+fwidth(tile)*.617,tile);
 float nosing=1.-smoothstep(.008,.031,patchUV.y);
 vec3 band=mix(vec3(.058,.095,.087),vec3(.102,.226,.198),cut.r);
 base=mix(base,band,edge*.92);
 base=mix(base,vec3(.748,.41,.081),border*.791);
 base*=1.-.41*groove-.26*nosing;
 ao*=1.-.332*smoothstep(1.169,1.66,x);
`

function flights(b:Draft,rim:Draft){
   const r=rng(3977)
   for(const lip of tiers){
      // Cut a shallow rebate in each tread. The long sloping surface
      // remains close to the analytic grade so the camera glides down.
      const sections=19
      for(let j=0;j<sections;j++){
         const tone=new T.Color([0x9f8d7f,0xbca18d,0xccad92,0xaca28d,0xb5a48a][Math.floor(5*r())])
         const rows=[[0,.015,.736],[.056,.032,.898],[.87,.076,1],[.97,.079,1],[1,.068,.891],[1,.002,.467]]
         const first=b.count
         for(const [f,height,tint] of rows){
            const s=lip+span*(j+f)/sections
            for(let i=0;i<=12;i++){
               const side=1.685*(i/6-1),point=stair(s,side)
               point.y+=height-.018*smooth(1.28,1.65,Math.abs(side))
               b.point(point,tone.clone().multiplyScalar(tint),side,f,1,0,j%2)
            }
         }
         b.join(first,12,rows.length-1)
      }
      // Raised twin kerbs. Expose coloured strata at the ends.
      for(const sign of [-1,1]){
         const profile=[[1.526,-.582,.61],[1.526,.101,.74],[1.493,.163,.92],[1.493,.219,1],
            [1.543,.277,1],[1.778,.277,.931],[1.829,.204,.84],[1.829,-.581,.667]]
         for(let cut=0;cut<5;cut++){
            const start=rim.count
            const c=new T.Color(cut%2?0xb9a28a:0x918272)
            for(let i=0;i<=6;i++){
               const s=lip-.094+(span+.241)*(cut+i/6)/5
               for(const [d,y,alpha] of profile){
                  const a=stair(s,sign*d)
                  const shade=i===0||i===6
                  a.y+=y-(shade?.028:0)
                  rim.point(a,c.clone().multiplyScalar(alpha),d,y,shade?.71:.99)
               }
            }
            rim.join(start,profile.length-1,6,sign<0)
         }
      }
   }
}

// Terracotta vessels wear a scalloped bronze collar. A rosette of
// strawberry leaves cradles a warm seed light at each change of grade.
function lamp(stone:Draft,metal:Draft,lights:Draft,o:V){
   const pot={origin:o,steps:2,segments:16}
   loft(stone,[[-.542,.211,.211],[.027,.259,.259],[.118,.251,.251],[.153,.183,.183],
      [.252,.144,.144],[.491,.248,.248],[.581,.241,.241],[.612,.197,.197],[.736,.214,.214],[.74,.03,.03]],
      teal,{...pot,flatten:.614,pigment:(c,_,y)=>{if(y<.127)c.set(0x87786b);if(y>.54)c.set(0x554435)}})
   for(const [y,d] of [[.192,.176],[.541,.248],[.653,.223]]){
      loft(metal,[[y-.021,d,d],[y,d+.008,d+.008],[y+.024,d,d]],brass,{...pot,steps:1,flatten:.623})
   }
   for(let k=0;k<7;k++){
      const a=k*TAU/7
      const v=(d:number,h:number)=>new V(d*sin(a),h,d*cos(a)).add(o)
      petal(metal,v(.131,.693),v(.214,.934),new V(.113*cos(a),0,-.113*sin(a)),k%2?bronze:brass)
   }
   loft(lights,[[.711,.071,.069],[.831,.143,.144],[.946,.096,.095],[1.067,.009,.007,.03]],0xffb732,pot)
}
function plantings(f:Verge){
   return f.patch('Banks of the royal stair',64821,earth,(plant,r)=>{
      for(let i=0;i<224;i++){
         const s=r(1.916,42.491),side=r()<.496?1:-1
         const r0=r(s<28?1.929:1.523,3.928)
         const kind=r()<.461?6:r()<.516?4:r()<.551?5:7
         const flowerBed=r()<.68
         for(let j=0;j<17;j++){
            const d=Math.max(s<28?1.764:1.242,r0+r(-.511,.511))
            const v=stair(s+r(-.842,.825),d*side)
            const family=r()<.146?9:j<9&&flowerBed?kind:undefined
            plant(v.x,-v.z,r(.636,1.268)*(family===9?1.419:1),family)
         }
      }
   })
}

function escarpments(m:GardenRock){
   const {rock,r}=m
   const quartz=[0x927e75,0x897b7b,0xb9a390,0x84777e,0xa88973]
   const colour=()=>quartz[Math.floor(5*r())]
   for(let s=1.93;s<40.374;s+=r(.479,1.094)){
      for(const sign of [-1,1]){
         const d=r(2.83,4.657),v=site(s,sign*d)
         if(v.y<1.07||Math.abs(tierHeight(s)-v.y)>3.16)continue
         const w=r(.43,1.014)
         const h=w*r(.974,2.781)
         rock.add(v.x,v.y-h*.471,v.z,w,h,w*1.14,{size:10,color:colour(),cut:.77,moss:r(.417,.95),shape:r(.31,.742)})
         if(r()<.376){
            const a=stair(s,0).sub(v).setY(0).normalize()
            const point=v.addScaledVector(a,.881*w)
            point.y+=h*.337
            m.spill(point,a.x,a.z,r(.522,1.471))
            m.verge(point,.331,true)
         }
      }
   }
   // Dress the buttresses on both sides of the final song gate. Each
   // moving section slides behind these walls and clear of the path.
   for(const side of [-1,1]){
      for(let i=0;i<18;i++){
         const d=2.707+r()**1.16*2.126
         const x=songGate.x+side*d,z=-songGate.n+r(-1.083,1.317)
         const top=10.725-.43*(d-2.58)+r(-1.546,1.07)
         const w=r(.508,.94),h=(top-circle.y+.571)*.543
         rock.add(x,top-h,z,w,h,w*1.41,{size:12,color:colour(),moss:.992,cut:.87,tilt:.037})
         if(i%2===0){
            const a=new V(x,top-.221,z-w*1.27)
            m.spill(a,0,-1,r(1.327,3.48))
            m.verge(a,.32,true)
         }
      }
   }
}

function masonry(u:Fields,pattern:string){
   const shader=material(u,pattern)
   shader.fragmentShader='uniform sampler2D plates;\n'+shader.fragmentShader
   return shader
}
export function switchbacks(u:Fields,verge:Verge){
   const group=new T.Group(),rocks=new GardenRock(86123)
   const granite=new Draft(),fittings=new Draft(),lights=new Draft(),steps=new Draft()
   const flag=new Flags(3489)
   flights(steps,granite)
   escarpments(rocks)
   for(const s of [2.677,8.129,15.318,22.382,29.392]){
      for(const side of [-1,1]){
         const p=site(s,side*1.767)
         lamp(granite,fittings,lights,p)
         if(s===8.129||s===22.382){
            const pole=site(s+.693,side*2.16)
            const out=stair(s+.693,side*3.18).sub(pole)
            flag.put(pole,Math.atan2(out.z,out.x),s<10?2.587:2.314,0xb83d41)
         }
      }
   }
   const tread=steps.mesh(masonry(u,paving),'Gilt-edged treads')
   tread.userData.noClip=true
   const trim=fittings.mesh(material(u,'base*=.931+.28*brush(P.xz).x;'),'Enamel collars')
   trim.userData.noClip=true
   const fire=lights.mesh(material(u,'add=vec3(2.491,1.254,.162);'),'Stair lights')
   fire.userData.noShade=true
   group.add(rocks.draw(u),flag.group(u),plantings(verge),
      granite.mesh(masonry(u,limewash),'Fluted balustrade'),trim,fire,tread)
   return group
}
