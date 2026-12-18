import * as T from 'three'
import { Draft } from './mesh'
import {clamp,hash,noise,rng,mix,smooth,TAU} from '../math'
import {texture,type Fields} from '../render/field'
import {material} from '../render/surface'

// Tileable cell crackle. Stores distance to a plate boundary, distance to
// the nucleus and two independent mineral values. Only the *coordinates*
// repeat. Facet-scale projection, warping and layering break up the period.
export function fracture(size=384){
 const cells=16,bytes=new Uint8Array(size*size*4)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=cells*i/size,y=cells*j/size,X=Math.floor(x),Y=Math.floor(y)
   let f=4,s=4,id=0,v=0
   for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
      const p=X+a,q=Y+b,r=p&15,t=q&15
      const dx=p+.078+.844*hash(r+2,t)-x
      const dy=q+.078+.844*hash(t+918,r-51)-y
      const d=dx*dx+dy*dy
      if(d<f){s=f;f=d;id=hash(19+r,t+19);v=hash(t-719,r)}
      else s=Math.min(s,d)
   }
   const k=4*(i+size*j)
   bytes[k]=255*clamp(1.65*(Math.sqrt(s)-Math.sqrt(f)))
   bytes[k+1]=255*Math.sqrt(clamp(f))
   bytes[k+2]=255*id;bytes[k+3]=255*v
 }
 return texture(bytes,size)
}

export const stoneSurface=/*glsl*/`
   vec3 face=normalize(cross(dFdx(P),dFdy(P)));
   vec3 outcrop=normalize(mix(n,face,.39));
   // Quartz veins run up the exposed faces and scatter on horizontal planes.
   vec3 q=vec3(P.x-P.y*.155,P.y*.644,P.z+P.y*.142);
   vec3 planar=pow(abs(outcrop),vec3(4.));
   planar/=max(.001,planar.x+planar.y+planar.z);
   q*=mix(.84,1.6,A.y);
   vec4 wide=triAxis(randomField,q*.059,planar);
   vec4 fine=triAxis(randomField,q*.362,planar);
   vec4 chip=triAxis(randomField,q*1.175,planar);
   vec3 vein=q+.158*(wide.gbr-.5)+.056*(fine.gbr-.5)+.018*(chip.gbr-.5);
   vec4 crust=triAxis(plates,vein*.169,planar);
   vec4 surface=triAxis(plates,vein*.84,planar);
   vec3 scumble=(triAxis(daubs,q*vec3(.327,.102,.39)+.04*wide.rgb,planar).rgb-.417)*detail;
   float sunbleach=smoothstep(.29,.72,fine.g*.67+wide.g*.52);
   float cleft=1.-smoothstep(.034,.105+fwidth(crust.r)*.6,crust.r);
   cleft*=smoothstep(.284,.437,fine.r)*smoothstep(.331,.57,wide.b);
   float scaleShade=sat(.05+.53*wide.r+.37*fine.r+.22*chip.b+.33*(crust.a-.5));
   float chipped=smoothstep(.49,.546,.42*fine.b+.31*surface.b+.27*chip.r);
   float scratches=1.-smoothstep(.033,.127,surface.r);
   float roughness=1.-.57*cleft-.137*scratches+.197*chipped+.56*scumble.r+.26*scumble.b;
   vec3 rock=C*mix(.294,1.01,scaleShade);
   rock=mix(rock,rock*vec3(1.13,1.02,.92),sunbleach);
   float salt=smoothstep(.59,.72,fine.g*.51+crust.a*.21+surface.a*.28);
   rock+=vec3(.058,.046,.039)*salt;
   rock*=1.+vec3(.31,.197,-.26)*scumble.g;
   float moss=smoothstep(.068,.219,patchUV.y-.73+max(.0,n.y)*.19+(wide.g-.5)*.35+(fine.g-.5)*.26+(chip.b-.5)*.16);
   moss*=A.z*smoothstep(.14,.64,P.y);
   float tuft=smoothstep(.486,.59,wide.g*.33+fine.g*.3+surface.g*.2+chip.b*.17);
   vec3 growth=mix(dye(vec3(.164,.241,.149)),dye(vec3(.539,.572,.243)),sat(.17+.5*wide.g+.26*tuft+.31*(fine.b-.5)));
   float lichen=smoothstep(.54,.62,surface.a*.27+fine.b*.34+wide.g*.39)*.56*A.z;
   float wet=1.-smoothstep(.17,.39,P.y+fine.g*.166);
   rough=mix(.95,.71,wet);
   ao=A.x*(.79+.21*crust.r)*mix(1.,1.-.43*cleft,detail);
   base=mix(rock*mix(1.,roughness,detail),growth,sat(moss+lichen*detail))*mix(1.,.39,wet);
   n=normalize(outcrop+(.167*(fine.gbr-.5)+.069*(chip.gbr-.5)+.056*(surface.abr-.5)+.263*scumble)*detail);
   float incidence=dot(outcrop,keyLight);
   float warmPaint=smoothstep(.091,.41,incidence+.27*scumble.x);
   float boulderSky=smoothstep(.34,.98,patchUV.y);
   float chipLight=smoothstep(.407,.668,wide.r*.45+crust.a*.29+scumble.g*.35+.23);
   float shaft=shadeAt(P+keyLight*.063,outcrop);
   float splitPaint=mix(.18,1.,shaft)*warmPaint*boulderSky*(.63+.58*chipLight);
   add+=day*gold*sunlight*vec3(.547,.237,.071)*splitPaint*(.78+.43*scumble.y);
   rim=.17;
`
export function stone(u:Fields){
 if(!u.plates)u.plates={value:fracture()}
 const mat=material(u,stoneSurface)
 mat.fragmentShader=`uniform sampler2D plates;
 vec4 triAxis(sampler2D field,vec3 q,vec3 weight){
   return texture2D(field,q.zy)*weight.x+texture2D(field,q.xz)*weight.y+texture2D(field,q.xy)*weight.z;
 }
 `+mat.fragmentShader
 return mat
}

type RockOptions={yaw?:number;moss?:number;color?:number;cut?:number;tilt?:number;size?:number;shape?:number}
function power(x:number,round:number){return Math.sign(x)*Math.pow(Math.abs(x),round)}

export class Rocks extends Draft {
 random
 constructor(seed:number){
    super()
    this.random=rng(seed)
 }
 // A displaced cross-section loft, with split planes, undercuts, a broken
 // crown bevel, and irregular dip. The bottom closes below the water line.
 add(x:number,y:number,z:number,rx:number,ry:number,rz:number,options:RockOptions={}){
    const r=this.random
    const {yaw=r(-.88,.88),moss=r(.05,.61),color=0x878184,cut=r(.69,1.24),tilt=r(-.17,.17),size=10,shape=r(.49,.89)}=options
    const phase=r(-83,64),cs=Math.cos(yaw),sn=Math.sin(yaw),first=this.count
    const pebble=ry<.65||ry<rx*.6
    const stretch=r(.68,1.41)
    const bevel=r(.066,.181)
    const flank=r(-.162,.146)
    const base=new T.Color(color).multiplyScalar(r(.71,1.14))
    const steps=size>12?11:size>8?8:6
    const tint=r(.0,1.)+3.62*(1.-smooth(.47,2.34,Math.max(ry,rz)))
    const xs=r(-.21,.18),zs=r(-.17,.18)
    for(let j=0;j<=steps;j++){
      const v=j/steps
      const end=j===0||j===steps
      const edge=j===steps-1||j===1
      const bend=pebble?Math.cos(Math.PI*v):v<.5?1-v*2:-(v-.5)*2
      const h=pebble?-bend:v<.20?mix(-1,-.73,v/.2):v>.69?mix(.64,1,(v-.69)/.31):mix(-.73,.64,(v-.2)/.49)
      const narrow=pebble?Math.sin(Math.PI*v)**.614:1-.59*smooth(.661,1.029,Math.abs(h))+bevel
      const taper=end?.022:narrow
      for(let i=0;i<=size;i++){
         const a=TAU*(i%size)/size
         const q=a+.109*Math.sin(a*3+phase)+.038*Math.sin(5*a+v*9)
         const X=power(Math.cos(q),shape),Z=power(Math.sin(q),shape)
         const joints=noise(phase+X*2.86+v*.72,phase+Z*2.86)
         const facet=noise(phase+X*2.92+v*1.1,phase+Z*3.52+v*stretch*3.21)
         const strata=noise(phase+v*5.2,phase+X*.31+Z*.18)
         const split=(joints-.5)*.42+(facet-.5)*.318+(strata-.5)*.141
         const radius=taper*(1+split*cut+flank*h)
         const px=rx*(X*radius+xs*h),pz=rz*(Z*radius+zs*h)
         const py=ry*(h+radius*((facet-.5)*(edge?.161:.243)*cut+tilt*X*.76))
         const cavity=(.55+.42*smooth(-1,.54,h))*(.88+.18*facet)
         this.point(new T.Vector3(x+px*cs-pz*sn,y+py,z+px*sn+pz*cs),base,i/size,v,clamp(cavity),tint,moss)
      }
    }
    this.join(first,size,steps,true)
    const last=first+steps*(size+1)
    for(let i=1;i<size-1;i++){
      this.triangle(first,first+i,first+i+1)
      this.triangle(last,last+i+1,last+i)
    }
 }
}
