import * as T from 'three'
import { Draft } from './mesh'
import {clamp,noise,rng,mix,smooth,TAU} from '../math'
import {bake} from '../render/bakery'
import {texture,type Fields} from '../render/field'
import {plates} from './plates'
import {material} from '../render/surface'

// Tileable cell crackle. Stores distance to a plate boundary, distance to
// the nucleus and two independent mineral values. Only the *coordinates*
// repeat. Facet-scale projection, warping and layering break up the period.
export const fracture=(size=384)=>bake(texture(new Uint8Array(size*size*4),size),'shared','plates',[size],()=>plates(size))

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
   // The great planes it split along: each turned its own way and of one tone, bent out of line, pale where they are worn.
   vec4 slab=triAxis(plates,q*vec3(.058,.034,.058)+.115*(wide.gbr-.5)+.012*(fine.gbr-.5)+.31,planar);
   float ridge_=smoothstep(.03,.10,slab.r)*smoothstep(.26,.11,slab.r)*smoothstep(.38,.60,fine.g+.3*(wide.b-.5)),seam_=(1.-smoothstep(0.,.05+fwidth(slab.r)*.7,slab.r))*smoothstep(.36,.54,wide.g+.3*(fine.b-.5));
   float cleft=1.-smoothstep(.034,.105+fwidth(crust.r)*.6,crust.r);
   cleft*=smoothstep(.284,.437,fine.r)*smoothstep(.331,.57,wide.b);
   float scaleShade=sat(.05+.53*wide.r+.37*fine.r+.22*chip.b+.33*(crust.a-.5)+.46*(slab.a-.5));
   float chipped=smoothstep(.49,.546,.42*fine.b+.31*surface.b+.27*chip.r);
   float scratches=1.-smoothstep(.033,.127,surface.r);
   float roughness=1.-.57*cleft-.137*scratches+.197*chipped+.56*scumble.r+.26*scumble.b;
   vec3 rock=C*mix(.294,1.01,scaleShade);
   rock=mix(rock,rock*vec3(1.13,1.02,.92),sunbleach);
   float salt=smoothstep(.59,.72,fine.g*.51+crust.a*.21+surface.a*.28);
   rock+=vec3(.058,.046,.039)*salt;
   rock*=1.+vec3(.31,.197,-.26)*scumble.g;
   rock*=mix(1.,(1.-.42*seam_)*(1.+.20*ridge_),detail);
   rock=mix(rock,rock*vec3(.90,.97,1.12),smoothstep(.5,.85,slab.b)*.8);
   // Clefts one could lay a finger in, flakes, and grains from near.
   float closer=near(P,3.,14.)*detail;
   float pit=grit(q.zy,closer*planar.x)+grit(q.xz,closer*planar.y)+grit(q.xy,closer*planar.z);
   // Moss is a wash from afar. From near it has tufts, and an edge with a dark foot.
   float creeps=patchUV.y-.73+max(.0,n.y)*.19+(wide.g-.5)*.35+(fine.g-.5)*.26+(chip.b-.5)*mix(.16,.34,closer)+.62*pit-.143,wide_=mix(.075,.026,closer);
   float moss=smoothstep(-wide_,wide_,creeps),foot=smoothstep(-.16,-.02,creeps)*(1.-moss)*closer*A.z;
   moss*=A.z*smoothstep(.14,.64,P.y);
   float tuft=smoothstep(.486,.59,wide.g*.33+fine.g*.3+surface.g*.2+chip.b*.17);
   vec3 growth=mix(dye(vec3(.164,.241,.149)),dye(vec3(.539,.572,.243)),sat(.17+.5*wide.g+.26*tuft+.31*(fine.b-.5)+1.5*pit+.55*(chip.g-.5)*closer));
   float lichen=smoothstep(.54,.62,surface.a*.27+fine.b*.34+wide.g*.39)*.56*A.z;
   float wet=1.-smoothstep(.17,.39,P.y+fine.g*.166);
   rough=mix(.95,.71,wet);
   ao=A.x*(.79+.21*crust.r)*mix(1.,1.-.43*cleft,detail);
   base=mix(rock*mix(1.,roughness,detail),growth,sat(moss+lichen*detail))*mix(1.,.39,wet);
   n=normalize(outcrop+(.167*(fine.gbr-.5)+.069*(chip.gbr-.5)+.056*(surface.abr-.5)+.263*scumble+.62*(vec3(slab.b,.6*slab.a+.2,fract(slab.a*7.3+slab.b*3.1))-.5))*detail);
   base*=(1.+1.05*pit)*(1.-.34*foot);
   // Flakes that broke off leave a hollow with an edge: one sees it in the shade as well.
   float flake=smoothstep(.02,.10,surface.r)*.6+.4*chip.r;
   base*=1.-.30*(1.-flake)*closer*(1.-moss);
   vec3 hewn=emboss(n,P,((.050*smoothstep(.0,.13,crust.r)+.034*flake+.022*moss)*near(P,10.,34.)+(.014+.012*moss)*pit)*detail);
   n=normalize(mix(n,hewn,.85));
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
 /** A boulder that lies on the ground: so high above it, and as deep in it as it takes on a slope. */
 rest(x:number,ground:number,z:number,wide:number,tall:number,options:RockOptions={}){const h=tall*.62+wide*.30+.10;this.boulder(x,ground+tall-h*.86,z,wide,h,wide*.92,options)}
 // One that somebody stands beside. Stone splits along planes and is then worn: so there is a handful of planes, turned
 // every way, whose edges are rounded, and over them lie the layers, the lumps and what has been chipped off the edges.
 // It throws the common dice as often as `add` does, and then its own: no other stone changes when one becomes a boulder.
 boulder(x:number,y:number,z:number,rx:number,ry:number,rz:number,{yaw,moss=.6,color=0x878184,size=26}:RockOptions={}){
    const r=rng(Math.floor(this.random()*1e9));for(let i=0;i<11;i++)this.random()
    const turn=yaw??r(0,TAU),cs=Math.cos(turn),sn=Math.sin(turn),phase=r(-83,64),first=this.count,rows=Math.round(size*.58),many=5+Math.floor(r()*2.99),big=Math.max(rx,ry,rz)
    const base=new T.Color(color).multiplyScalar(r(.84,1.12)),c=new T.Color(),tint=r()+3.62*(1.-smooth(.47,2.34,Math.max(ry,rz))),d=new T.Vector3(),faces:[number,number,number,number][]=[]
    const split=(a:number,up:number,far:number)=>{const l=Math.hypot(1,up);faces.push([Math.cos(a)/l/far,up/l/far,Math.sin(a)/l/far,0])}
    for(let k=0;k<many;k++)split((k+r(-.3,.3))/many*TAU,r(-.20,.46),r(.72,.98))
    // Above it is flatter than below. What hangs out of a wall shows its underside, and that tapers.
    for(let k=0;k<3;k++){split((k+r(-.4,.4))/3*TAU,r(.8,1.7),r(.80,1.0));split((k+r(-.4,.4))/3*TAU,r(-1.5,-.7),r(.70,.90))}
    split(r(0,TAU),r(2.4,6),r(.76,.92));split(r(0,TAU),-3,.96)
    for(let j=0;j<=rows;j++)for(let i=0;i<(j%rows?size:1);i++){
      const b=Math.PI*j/rows,a=TAU*(i+.5*(j&1))/size
      d.set(Math.sin(b)*Math.cos(a),-Math.cos(b),Math.sin(b)*Math.sin(a))
      let all=0,most=0
      for(const f of faces){const q=Math.max(0,f[0]*d.x+f[1]*d.y+f[2]*d.z)**9;all+=q;if(q>most)most=q}
      const edge=1-smooth(.5,.97,most/all),X=d.x*rx,Y=d.y*ry,Z=d.z*rz
      const lump=noise(phase+X*.9+.5*Y,phase*.7+Z*.9-.4*Y)-.5,layer=noise(Y*2.3+phase+1.2*noise(X*.5+phase,Z*.5),.4*X+phase)-.5,chip=noise(X*2.6-Y*1.1+phase,Z*2.6+Y*1.4)-.5
      const out=all**(-1/9)*(1+(.17*lump+.075*layer+.05*chip)*Math.min(1,.55+.35*big)-.085*edge*smooth(.02,.30,chip+.5*lump))
      d.multiplyScalar(out)
      const under=smooth(-.95,.25,d.y)
      c.copy(base).multiplyScalar(1+.24*edge*under+.18*layer-.10*(1-under))
      this.point(new T.Vector3(x+d.x*rx*cs-d.z*rz*sn,y+d.y*ry,z+d.x*rx*sn+d.z*rz*cs),c,i/size,.5+.5*d.y,clamp(.50+.50*under+.35*Math.min(0,layer+lump)),tint,moss)
    }
    const at=(j:number,i:number)=>j===0?first:j===rows?first+1+(rows-1)*size:first+1+(j-1)*size+(i+size)%size
    for(let j=0;j<rows;j++)for(let i=0;i<size;i++){
      // Every other row lies half a step further round, so the net has no straight lines to be seen.
      const s=j&1,A=at(j,i),B=at(j,i+1),C=at(j+1,i+s),D=at(j+1,i+s-1)
      if(j)this.triangle(A,C,B)
      if(j<rows-1)this.triangle(A,D,C)
    }
 }
}
