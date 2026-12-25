import * as T from 'three'
import {V,TAU,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {piping,petal} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {janRing as j} from '../stage/royal'
import {dangerRadius} from '../game/keeper'
import type {Run} from '../game/run'
import {heart} from '../../src/environment/treasure'
import {honey,wheat} from '../../src/environment/keepsakes'

const centre=new V(j.x,j.y,-j.n)
const ring=`
   vec2 uv=P.xz-plaza.xz;
   float radius=length(uv);
   float theta=atan(uv.y,uv.x);
   vec3 cloudlet=texture(randomField,.142*uv).rgb;
   vec3 dry=brush(uv*.573+cloudlet.xz*.012)*detail;
   vec3 chalk=texture(randomField,uv*.852).rgb;
   float dab=sat(.461+dry.r*.794+dry.g*.491+cloudlet.g*.329);
   float wear=sat(.591+.431*cloudlet.b+.167*chalk.x+.491*dry.r);
   float p=radius+.033*(chalk.r-.5)+.026*dry.g;
   float feather=max(fwidth(p),.008);
   float bloom=1.-smoothstep(restore-.94,restore+.35,p);
   float surge=1.-smoothstep(.019,1.078,abs(restore-p));
   // Nine petals share the seams of the ashlar floor. All outlines pick
   // up the same chipped edge, from a child's footprint to the wide view.
   float ray=cos(9.*theta);
   float petal=pow(sat(.5+.5*ray),.402);
   float inside=1.-smoothstep(5.896,5.94,p);
   float leaf=abs(p-3.265)-petal*2.404;
   float flower=1.-smoothstep(-.039,.027,leaf);
   float leafline=1.-smoothstep(.041,.082+feather,abs(leaf));
   float centre=1.-smoothstep(.948,1.013,p);
   float vein=(1.-smoothstep(.016,.039+feather,(1.-petal)*p))*flower;
   float strip=smoothstep(6.538,6.619,p)*(1.-smoothstep(7.646,7.718,p));
   float braid=abs(p-7.134-.294*cos(18.*theta));
   float branch=abs(p-7.134+.294*cos(18.*theta));
   float gilded=1.-smoothstep(.028,.054+feather,min(min(braid,branch),min(abs(p-6.483),abs(p-7.765))));
   float ornament=1.-smoothstep(.039,.073+feather,min(abs(p-1.135),abs(p-6.116)));
   float pitch=abs(fract(p*1.567+.121)-.5);
   float cut=abs(fract(theta*floor(p*1.567+.121)*1.432394+.5)-.5);
   float joint=min(pitch,cut);
   float seam=(1.-smoothstep(.009,.032+1.19*feather,joint))*smoothstep(.31,.62,p);
   vec3 clay=mix(dye(vec3(.615,.502,.412)),dye(vec3(.812,.717,.544)),dab);
   vec3 teal=mix(dye(vec3(.202,.334,.321)),dye(vec3(.363,.537,.463)),dab);
   vec3 jasper=mix(dye(vec3(.411,.449,.361)),dye(vec3(.579,.663,.398)),dab);
   vec3 medal=mix(dye(vec3(.759,.487,.247)),dye(vec3(.988,.838,.482)),dab);
   float band=max(strip,.49*smoothstep(8.17,8.42,p));
   base=mix(clay,jasper,.753*flower*wear);
   base=mix(base,teal,band);
   base=mix(base,teal,.67*centre);
   float leafGold=inside*max(leafline,vein*.689)*(1.-centre);
   base=mix(base,medal,max(gilded,max(leafGold,ornament))*wear);
   base*=.861+.24*chalk.g+.247*dry.b-.327*seam;
   base=mix(mix(base,vec3(.16,.161,.181),.372)*vec3(.92,1.,1.129),base,bloom);
   float dist=length(P.xz-fruit.xz);
   float above=fruit.y-plaza.y;
   float occlude=(1.-smoothstep(.101,1.553+.136*above,dist))/(1.+above*.915);
   float shoe=1.-smoothstep(.013,.638,length(P.xz-followTarget.xz));
   ao=1.-.607*occlude-.281*shoe*sat(1.947+P.y-followTarget.y)-.214*smoothstep(7.97,8.63,radius);
   add=vec3(1.67,.824,.24)*surge*(.314+.667*max(flower,gilded));
   add+=bloom*vec3(.162,.061,.013)*(leafGold+gilded);
   // The hit test and the gold rim have the exact same radius. The
   // smaller moving circle is a timer. It meets the rim at touchdown.
   if(warning.w>0.){
      vec2 d=P.xz-warning.xy;
      float l=length(d);
      float a=atan(d.y,d.x);
      float u=l/${dangerRadius};
      float da=max(.007,fwidth(u));
      float teeth=abs(u-.883-.036*sin(12.*a-3.*t));
      float glow=1.-smoothstep(.037,.069+da,abs(u-1.));
      float flare=1.-smoothstep(.034,.079+da,abs(u-warning.z));
      float pen=1.-smoothstep(.006,.024+da,teeth);
      float disc=1.-smoothstep(.971,1.023,u);
      base=mix(base,vec3(.81,.151,.039),disc*warning.w*.671);
      add+=warning.w*(vec3(2.761,1.464,.366)*glow+vec3(.876,.401,.073)*pen+
            vec3(1.461,.573,.113)*flare+vec3(.289,.059,.014)*disc);
   }
   if(shock>0.&&shock<1.){
      float splash=1.-smoothstep(.023,.286+feather,abs(dist-3.148*sqrt(shock)));
      add+=vec3(1.912,1.211,.327)*splash*(1.-shock);
   }
`

function floor(u:Fields,run:Run){
   const b=new Draft(),c=new T.Color(0xe5c183)
   b.point(centre.clone().addScaledVector(up,.013),c)
   for(let i=0;i<144;i++){
      const a=i*TAU/144
      b.point(new V(j.x+8.627*Math.sin(a),j.y+.013,-j.n+8.627*Math.cos(a)),c)
      b.triangle(0,i+1,1+(i+1)%144)
   }
   const jan=run.jan
   const uniforms={plaza:{value:centre},fruit:{value:jan.p},warning:{value:new T.Vector4()},shock:{value:0},restore:{value:-1}}
   const slab=material(u,ring,uniforms)
   slab.fragmentShader='uniform vec3 plaza,fruit;uniform vec4 warning;uniform float shock,restore;\n'+slab.fragmentShader
   const mesh=b.mesh(slab,'Courtyard of the nine glass seeds')
   mesh.userData.noShade=mesh.userData.noClip=true
   const change=()=>{
      const {phase,f}=jan
      const landing=phase==='warn'||phase==='leap'
      const age=run.t-jan.impact
      const light=jan.awake?14*smooth(.044,2.143,run.t-jan.bloom):-1
      uniforms.restore.value=light
      uniforms.shock.value=age/.476
      uniforms.warning.value.set(jan.target.x,jan.target.z,phase==='warn'?.093+.281*f:.374+.626*f,
         landing?1:1-smooth(0,.221,age))
   }
   return {mesh,change}
}

// Every guardian gives one of these, and it is the same on every island.
export interface Keeper{readonly jan:{readonly gift:V;readonly picked:number};readonly journal:{readonly flags:{has(id:string):boolean}};readonly t:number;readonly hero:{readonly p:V}}
export function container(u:Fields,run:Keeper){
   const root=new T.Group(),jewel=new T.Mesh(heart(),celPaint(u,'rim=.3;add=.614*base+vec3(.218,.026,.011);'))
   jewel.scale.setScalar(2.572)
   jewel.name='Heart Container'
   const gold=new Draft(),red=new Draft(),leaf=new Draft()
   const border=(radius:number,dy:number,z:number)=>Array.from({length:71},(_,i)=>{
      const a=i*TAU/70
      const y=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16
      return new V(Math.sin(a)**3*radius,y*radius+dy,z)
   })
   piping(gold,border(.538,.01,0),.054,honey,8,1)
   piping(gold,border(.503,.0,.046),.018,wheat,6,1)
   piping(red,border(.477,.003,.012),.041,0xb51539,7,1)
   for(const side of [-1,1]){
      const origin=new V(side*.451,-.104,-.047)
      for(let k=0;k<3;k++){
         const p=new V(side*(.657+.086*k),-.257+.239*k,-.03)
         petal(leaf,origin,p,new V(-.021*k,side*.063,0),k%2?wheat:honey)
      }
   }
   const crown=new V(0,.231,-.029)
   for(const d of [-1,0,1]){
      petal(leaf,crown,new V(d*.211,.611-.114*d*d,0),new V(.084,-d*.047,0),d?honey:wheat)
   }
   oval(gold,new V(-.179,.122,.204),.056,.073,.017,0xffefaf,{segments:12,steps:7})
   const sheen=celPaint(u,'add=base*1.1;')
   root.add(jewel,gold.mesh(sheen,'Heart bezel'),red.mesh(celPaint(u),'Garnet seam'),leaf.mesh(sheen,'Golden wings'))
   const {jan,journal}=run
   const change=(t:number,eye:V)=>{
      const has=journal.flags.has('container')
      const age=run.t-jan.picked
      root.visible=journal.flags.has('memory')&&(!has||age<.946)
      if(!root.visible)return
      const amount=has?smooth(.011,.973,age):0
      const f=has?smooth(0,.322,age):0
      root.position.copy(jan.gift).lerp(run.hero.p,f)
      root.position.y+=1.042+.117*Math.cos(t*2.846)+1.686*f+.291*amount
      root.rotation.set(0,Math.atan2(eye.x-root.position.x,eye.z-root.position.z)+.372*Math.sin(t*2.421)+amount*TAU,.057*Math.cos(3.298*t))
      root.scale.setScalar(.896+.219*f-smooth(.548,.952,amount))
   }
   return {root,change}
}

// The same sparks orbit the low crown when it can be jumped on, then
// gather around the gift. They always face the player, including at dusk.
function wishes(u:Fields,run:Run){
   const b=new Draft()
   for(let i=0;i<4;i++){
      const s=(i+.5)*TAU/4
      petal(b,new V(),new V(Math.cos(s+.784),Math.sin(s+.784),0),new V(-Math.sin(s+.784)*.188,Math.cos(s+.784)*.188,0),wheat)
   }
   const dust=new T.InstancedMesh(b.geometry(),celPaint(u,'add=base*2.03;'),22)
   dust.name='Promises'
   dust.frustumCulled=false
   const m=new T.Object3D()
   const {jan,journal}=run
   const change=(t:number,eye:V)=>{
      const bow=jan.phase==='bow'
      const gift=journal.flags.has('memory')&&!journal.flags.has('container')
      dust.visible=bow||gift
      if(!dust.visible)return
      const p=bow?jan.p:jan.gift
      dust.count=bow?9:22
      for(let i=0;i<dust.count;i++){
         const f=(t*(bow?.667:.476)+i*.3819)%1
         const theta=(bow?i*TAU/9:i*2.378)+t*(bow?2.671:.767)
         const radius=bow?.962+.146*f:.553+.134*Math.cos(2.742*i)
         const h=bow?1.067+.367*f:.267+1.763*f
         const scale=(bow?.146:.093)*Math.sin(Math.PI*f)
         m.position.set(p.x+radius*Math.cos(theta),p.y+h,p.z+radius*Math.sin(theta))
         m.scale.set(scale,scale*1.16,scale)
         m.lookAt(eye)
         m.rotateZ(.237*Math.sin(theta+t*2))
         m.updateMatrix()
         dust.setMatrixAt(i,m.matrix)
      }
      dust.instanceMatrix.needsUpdate=true
   }
   return {dust,change}
}

export function courtArt(u:Fields,run:Run){
   const root=new T.Group(),pavement=floor(u,run),prize=container(u,run),lights=wishes(u,run)
   root.add(pavement.mesh,prize.root,lights.dust)
   root.visible=false
   const change=(t:number,eye:V)=>{
      root.visible=centre.distanceToSquared(eye)<112*112
      if(!root.visible)return
      pavement.change()
      prize.change(t,eye)
      lights.change(t,eye)
   }
   return {root,change}
}
