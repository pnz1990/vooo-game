import * as T from 'three'
import {V,clamp,smooth} from '../../src/math'
import {fracture} from '../../src/art/rock'
import {bake} from '../../src/render/bakery'
import {material} from '../../src/render/surface'
import {closeup} from '../../src/render/closeup'
import {pebbles} from '../../src/render/pebbles'
import {crag} from '../../src/render/crag'
import {slabs} from '../../src/render/slabs'
import type {Fields} from '../../src/render/field'
import {lava,roomAt,skin,covered} from '../stage/mountain'
import {W,H,cell,span,plot,survey} from '../stage/survey'
import {spillways,spillwayLight} from '../stage/spillways'
import {lamps} from '../stage/lamps'

const texture=(data:Uint8Array|Uint16Array,type:T.TextureDataType)=>{
   const map=new T.DataTexture(data,W,H,T.RGBAFormat,type)
   map.magFilter=map.minFilter=T.LinearFilter
   map.needsUpdate=true
   return map
}
// Where the fire is, how high it stands, which ground lies under a vault,
// and which way the light comes from. Drawn once in plan, then read by
// every surface on the mountain.
export function plans(){
   const n=W*H,hot=new Float32Array(n),level=new Float32Array(n),cap=new Float32Array(n),shade=new Float32Array(n),height=survey()
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const k=i+j*W,[x,no]=plot(i,j)
      const l=lava(x,no),y=height[k]
      if(l>y+.05){hot[k]=1;level[k]=l}
      const h=roomAt(x,no,.9)
      if(h){
         const top=skin(x,no)
         if(covered(h,x,no,top)||h.open?.(x,no)){shade[k]=h.open?.(x,no)?.45:1;cap[k]=h.ceiling(x,no)}
      }
   }
   // Spread each pool's level outward before softening its warmth.
   for(let pass=0;pass<26;pass++){
      const from=level.slice(),roof=cap.slice()
      for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
         const k=i+j*W
         if(!level[k])level[k]=Math.max(from[k-1],from[k+1],from[k-W],from[k+W])
         if(!cap[k]&&pass<5)cap[k]=Math.max(roof[k-1],roof[k+1],roof[k-W],roof[k+W])
      }
   }
   const blur=(a:Float32Array,r:number,times:number)=>{
      const b=new Float32Array(n)
      for(let p=0;p<times;p++){
         for(const [from,to,step,length,rows,stride] of [[a,b,1,W,H,W],[b,a,W,H,W,1]] as const){
            for(let q=0;q<rows;q++){
               let sum=0
               const get=(i:number)=>from[q*stride+clamp(i,0,length-1)*step]
               for(let i=-r;i<=r;i++)sum+=get(i)
               for(let i=0;i<length;i++){to[q*stride+i*step]=sum/(2*r+1);sum+=get(i+r+1)-get(i-r)}
            }
         }
      }
      return a
   }
   blur(hot,5,3);blur(shade,1,1)
   // Ground that lies below its surroundings sees less of the light.
   const nook=blur(height.map((y,k)=>clamp(y,-4,60)+(shade[k]>.2?2.2:0)),2,2)
   const glow=new Float32Array(n*4),aim=new Float32Array(n*2),weight=new Float32Array(n)
   for(const o of lamps){
      const i0=(o.x-span.x)/cell-.5,j0=(span.n-o.n)/cell-.5,r=Math.ceil(o.reach/cell)
      for(let j=Math.max(0,Math.floor(j0-r));j<=Math.min(H-1,j0+r);j++)for(let i=Math.max(0,Math.floor(i0-r));i<=Math.min(W-1,i0+r);i++){
         const [x,no]=plot(i,j),dx=o.x-x,dz=no-o.n,d=dx*dx+dz*dz,f=1-d/(o.reach*o.reach)
         if(f<=0)continue
         const w=o.power*f*f/(.85+d),k=i+j*W,l=Math.sqrt(d+.3)
         for(let c=0;c<3;c++)glow[4*k+c]+=o.ink[c]*w
         glow[4*k+3]+=o.y*w;weight[k]+=w
         aim[2*k]+=dx/l*w;aim[2*k+1]+=dz/l*w
      }
   }
   const plan=new Uint8Array(n*4),lean=new Uint8Array(n*4),light=new Uint16Array(n*4),dark=new Uint8Array(n*4)
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const k=i+j*W,e=(q:number)=>hot[Math.min(n-1,Math.max(0,q))]
      plan[k*4]=255*smooth(0,.62,hot[k])
      plan[k*4+1]=clamp(level[k]*5.1,0,255)
      plan[k*4+2]=255*shade[k]
      plan[k*4+3]=clamp((cap[k]||0)*5.1,0,255)
      // The warmth falls away from the fire, so its slope points back to it.
      const gx=e(k+1)-e(k-1),gz=e(k+W)-e(k-W),g=Math.hypot(gx,gz),f=g>1e-5?Math.min(1,g*7.5)/g:0
      const w=weight[k]||1
      lean[k*4]=127.5+127*gx*f;lean[k*4+1]=127.5+127*gz*f
      lean[k*4+2]=127.5+127*aim[2*k]/w;lean[k*4+3]=127.5+127*aim[2*k+1]/w
      for(let c=0;c<3;c++)light[k*4+c]=T.DataUtils.toHalfFloat(glow[4*k+c])
      light[k*4+3]=T.DataUtils.toHalfFloat(glow[4*k+3]/w)
      dark[k*4]=255*clamp(1-(nook[k]-clamp(height[k],-4,60))*.24,.34,1)
   }
   return [plan,lean,light,dark] as const
}
export function ashUniforms():Fields{
   const n=W*H*4,blank=()=>texture(new Uint8Array(n),T.UnsignedByteType),lavaMap=blank(),aimMap=blank(),nookMap=blank(),glowMap=texture(new Uint16Array(n),T.HalfFloatType)
   bake([lavaMap,aimMap,glowMap,nookMap],'volcano','plans',[],plans)
   return {lavaMap:{value:lavaMap},aimMap:{value:aimMap},glowMap:{value:glowMap},nookMap:{value:nookMap},
      lavaSpan:{value:new T.Vector4(span.x,-span.n,span.w,span.d)},camp:{value:new T.Vector4()},beat:{value:0}}
}
// Everything that takes the painted light takes the fire's light with it.
function light(m:T.Material,bank:Fields){
   if(!(m instanceof T.ShaderMaterial)||m.defines?.ASH!==undefined)return
   if(!/paintedLight\(|horizonTint\(/.test(m.fragmentShader))return
   m.defines={...m.defines,ASH:1}
   m.fragmentShader=m.fragmentShader
      // What shines by itself shines as brightly under a vault.
      .replace(/rim\)\+add;(\s*)colour=paintedLight\(colour,base,n,P\);/,'rim);$1colour=paintedLight(colour,base,n,P)+add;')
      // There is no lake here to be mirrored in. A paint that never drops a
      // pixel lets the depth test save the ones behind it.
      .replace('if(isMirror*P.y<-.045)discard;','')
   Object.assign(m.uniforms,bank)
   m.needsUpdate=true
}
export function kindle(root:T.Object3D,bank:Fields){
   root.traverse(o=>{
      if(o instanceof T.Mesh)for(const m of (o.userData.paints??[o.material].flat()) as T.Material[])light(m,bank)
   })
}

// What the ground is made of at one spot, however it is looked at.
const daub=/*glsl*/`
void daub(vec2 q,float up,vec2 dx,vec2 dy,out vec4 grit,out vec4 paint,out vec4 pattern,out vec3 stroke){
   grit=textureGrad(randomField,q*vec2(.86,.71)+up*.31,dx*vec2(.86,.71),dy*vec2(.86,.71));
   paint=textureGrad(randomField,q*.089+vec2(.475,.21)+up*.026,dx*.089,dy*.089);
   pattern=textureGrad(randomField,q*.021,dx*.021,dy*.021);
   vec2 b=(q+vec2(.449,.286)*up)*vec2(.214,.291)+.074*(pattern.gb-.5),bx=dx*vec2(.214,.291),by=dy*vec2(.214,.291);
   const mat2 turn=mat2(2.71,.69,-.69,2.71);
   vec3 under=textureGrad(daubs,b,bx,by).rgb,marks=textureGrad(daubs,turn*b+under.rb*.034,turn*bx,turn*by).rgb;
   stroke=(under-.423)*.65+(marks-.428)*.53;
}
`
// Basalt breaks into slabs underfoot and into columns where it stands
// steep. Ash drifts over the flats, and the joints glow beside the fire.
const cinder=/*glsl*/`
   vec2 p=P.xz;
   float steep=1.-smoothstep(.52,.8,n.y);
   // Flat ground is painted from above and a wall from whichever side it faces, or the
   // strokes run down it like rain. How fast each of them passes by is asked first.
   float side=smoothstep(.43,.57,abs(n.z)/(abs(n.x)+abs(n.z)+.0001));
   vec4 grit,paint,pattern;vec3 stroke;
   vec2 px=dFdx(p),py=dFdy(p);
   vec3 wx=dFdx(P),wy=dFdy(P);
   Crag cliff=Crag(.5,1.,vec3(0.));
   if(steep<.98)daub(p,P.y,px,py,grit,paint,pattern,stroke);
   if(steep>.02){
      vec3 way=facing(n,wx,wy);Faces wall=facesOf(P,way,wx,wy);
      vec4 pattern1=lay(randomField,wall,.055,vec2(0.),6.),grit1=lay(randomField,wall,.43,vec2(0.)),paint1=lay(randomField,wall,.11,vec2(.31));
      vec3 stroke1=brush(wall.a*vec2(.214,.291)+.074*(pattern1.gb-.5))*smoothstep(.46,.20,wall.k);
      cliff=cragOf(P,way,wx,wy,pattern1,grit1,stroke1.x*detail);
      if(steep<.98){grit=mix(grit,grit1,steep);paint=mix(paint,paint1,steep);pattern=mix(pattern,pattern1,steep);stroke=mix(stroke,stroke1,steep);}
      else{grit=grit1;paint=paint1;pattern=pattern1;stroke=stroke1;}
   }
   stroke*=detail;
   vec4 plan=forge(P);
   float cave=sheltered(P,plan);
   float near=plan.r*(1.-smoothstep(.6,4.2,P.y-plan.g*50.));
   vec2 crook=(paint.gb-.5)*.0125+(grit.gb-.5)*.0028;
   Slab lies=slabsOf(plates,p*.0535+crook,.0535,P,n,.13*(1.-steep));vec4 joint=lies.cell;
   float flat_=1.-steep;
   float seam=(1.-smoothstep(.0,.085,joint.r+.05*(grit.g-.5)))*flat_;
   float chip=smoothstep(.06,.13,joint.r)*(1.-smoothstep(.13,.36,joint.r))*flat_;
   // The road is swept by feet, and the slabs under it still show.
   float road=1.-smoothstep(-.16,.3,patchUV.x+(paint.g-.5)*.62+(grit.g-.5)*.26+(pattern.b-.5)*.5);
   road*=(1.-cave*.62)*(1.-steep);
   float drift=smoothstep(.43,.6,pattern.b*.5+paint.b*.33+.25*A.y+.16*stroke.x+.05*grit.r)*(1.-steep)*(1.-.4*cave);
   float tone=mix(sat(.42+.74*(joint.b-.5)+.7*(paint.r-.5)+.42*(grit.r-.5)+.34*stroke.x),cliff.tone,steep);
   vec3 rock=mix(vec3(.212,.168,.196),vec3(.505,.41,.39),tone);
   // No two slabs cooled alike: some are rusty, some the blue of slate.
   rock*=mix(vec3(1.),mix(vec3(.88,.95,1.12),vec3(1.16,.96,.84),joint.a),flat_*.8)*mix(1.,cliff.worn,steep);
   rock=mix(rock,vec3(.5,.29,.215),.3*smoothstep(.52,.66,texture(randomField,vec2(P.y*.043+.08*pattern.g,pattern.b*.4)).r)*steep);
   vec3 ash=mix(vec3(.5,.385,.325),vec3(.83,.655,.49),sat(.48+1.1*(paint.g-.5)+.55*stroke.y+.3*(grit.g-.5)));
   // Rust and gold lichen where the warmth reaches, never under a roof.
   float moss=smoothstep(.5,.63,pattern.g*.52+paint.r*.36+.13*grit.b+.1*stroke.z);
   ash=mix(ash,mix(vec3(.66,.47,.17),vec3(.62,.27,.1),sat(plan.r*1.4+paint.b-.42)),moss*.7);
   ash=mix(ash,ash*vec3(.56,.52,.62),cave);
   vec3 trail=mix(vec3(.575,.435,.355),vec3(.93,.745,.565),sat(.5+1.05*(paint.g-.5)+.42*(grit.g-.5)+.22*stroke.x));
   if(road>.01)trail=trodden(trail,p,lying(n,vec2(0.)),patchUV.x,grit,paint,pattern,vec3(.54,.46,.49),vec3(.97,.86,.79),detail);
   vec3 land=mix(rock,ash,drift*.9);
   // Rich tuff on the old lava, young iron-red scree around fresh fire.
   // These broad painted edges follow the slopes between wild fruit beds.
   float fertility=1.-smoothstep(9.,41.,-P.z);
   float orchard=(1.-cave)*(1.-steep)*(1.-smoothstep(.042,.61,near));
   orchard*=sat(fertility+.33*smoothstep(40.,26.,P.y));
   float gleam=sat(.48+1.55*(pattern.r-.5)+.82*(paint.g-.5)+.66*(A.y-.5)+.7*stroke.z);
   vec3 turf=mix(vec3(.168,.208,.12),vec3(.583,.626,.198),gleam);
   turf=mix(turf,vec3(.683,.563,.209),.66*smoothstep(.45,.73,pattern.b+.62*stroke.y));
   float border=smoothstep(.26,.53,pattern.b*.43+paint.g*.26+grit.r*.16+.25*fertility+.21*stroke.y);
   land=mix(land,turf,orchard*border);
   float mantle=smoothstep(12.,25.,P.y)*(1.-cave)*smoothstep(35.,55.,-P.z);
   float flake=mix(sat(.49+1.1*(pattern.g-.5)+.78*(paint.r-.5)+.85*(joint.b-.5)+.8*stroke.x),sat(.30+.80*cliff.tone+.25*(paint.r-.5)),steep);
   vec3 mauve=mix(vec3(.132,.123,.214),vec3(.446,.34,.37),flake)*mix(1.,mix(1.,cliff.worn,.7),steep);
   mauve+=vec3(.171,.09,.047)*smoothstep(.46,.64,n.y+stroke.g*.7)*flake;
   land=mix(land,mauve,mantle);
   land=mix(land,trail,road*.94);
   float bare=(1.-max(drift*.8*(1.-mantle),road*.76))*(1.-.86*orchard*border);
   land*=mix(vec3(1.),vec3(.50,.42,.52),seam*bare);
   land+=vec3(.105,.078,.058)*chip*bare*(.35+1.2*grit.r);
   land*=mix(vec3(1.),vec3(.84,.90,1.10),cave);
   // Fire in the joints. They widen and brighten towards the pools.
   vec2 long1=mix(vec2(P.z,P.y*.6),vec2(P.x,P.y*.6),side)*.029;
   vec4 rift=texture(plates,mix(p*.0243,long1,step(.5,steep))+crook*.8);
   float lit=near*smoothstep(.4,.56,paint.g*.5+pattern.r*.3+near*.42)*(1.-road);
   float core=1.-smoothstep(.012,.03+.085*near,rift.r+.05*(grit.b-.5));
   float wane=.72+.28*sin(t*1.1+rift.b*21.+p.x*.4);
   land*=1.-.5*core*lit;
   add=(vec3(3.1,.78,.085)*core+vec3(.62,.1,.012)*exp(-rift.r*8.))*lit*wane;
   // Swept over with earth or ash, the slabs lie under it, and nothing stands out.
   float stands=bare*(1.-steep)*(1.-core*lit);land*=1.-.34*lies.shade*stands;
   base=dye(land)*mix(1.,.68+.26*grit.r+.3*paint.b+.27*stroke.y,detail);
   vec3 tilt=vec3(joint.b-.5,0.,joint.a-.5)*.34*bare*flat_+cliff.tilt*steep;
   n=normalize(mix(n,emboss(n,P,lies.metres),stands));
   n=normalize(n+tilt*detail+vec3(grit.g-.5,0.,grit.b-.5)*.2*detail+vec3(paint.g-.5,0.,paint.b-.5)*.17*detail);
   ao=texture(nookMap,planned(P)).r*mix(1.,.62,seam*bare)*mix(.8,1.,paint.r);
   closeup(n,base,ao,mix(1.,.62,orchard*border),dFdx(P),dFdy(P));
   rough=.93;
   ${spillwayLight}
`
/** The rich old tuff of the orchards has grass, for `sward` (src/art/sward.ts); ash, slabs and whatever is near the fire have none. */
export const cinderWants='uniform sampler2D lavaMap;uniform vec4 lavaSpan;'
export const cinderGrowth=/*glsl*/`
   vec2 q=P.xz+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,P.xz*vec2(.86,.71)+P.y*.31),paint=texture(randomField,P.xz*.089+vec2(.475,.21)+P.y*.026),pattern=texture(randomField,P.xz*.021);
   vec3 stroke=brush(q*vec2(.214,.291)+.074*(pattern.gb-.5))*detail;
   vec4 plan=texture(lavaMap,(P.xz-lavaSpan.xy)/lavaSpan.zw);
   float near=plan.r*(1.-smoothstep(.6,4.2,P.y-plan.g*50.)),cave=plan.b*(1.-smoothstep(-.8,1.1,P.y-plan.a*50.));
   float fertility=1.-smoothstep(9.,41.,-P.z);
   float orchard=(1.-cave)*smoothstep(.70,.86,n.y)*(1.-smoothstep(.042,.40,near))*sat(fertility+.33*smoothstep(40.,26.,P.y));
   float gleam=sat(.48+1.55*(pattern.r-.5)+.82*(paint.g-.5)+.66*(A.y-.5)+.7*stroke.z);
   vec3 turf=mix(vec3(.168,.208,.12),vec3(.583,.626,.198),gleam);
   turf=mix(turf,vec3(.683,.563,.209),.66*smoothstep(.45,.73,pattern.b+.62*stroke.y));
   float border=smoothstep(.30,.56,pattern.b*.43+paint.g*.26+grit.r*.16+.25*fertility+.21*stroke.y);
   base=dye(turf)*mix(1.,.68+.26*grit.r+.3*paint.b+.27*stroke.y,detail);
   grows=smoothstep(.16,.72,orchard*border)*smoothstep(.22,.75,patchUV.x+(paint.g-.5)*.62+(grit.g-.5)*.26+(pattern.b-.5)*.5);
`
export function crust(u:Fields){
   u.plates??={value:fracture()}
   u.veins??={value:spillways()}
   const m=material(u,cinder)
   m.fragmentShader='uniform sampler2D nookMap,veins;\n'+m.fragmentShader.replace('void main()',daub+crag+closeup+slabs+pebbles+'void main()')
   return m
}
export const at=(x:number,n:number,y:number)=>new V(x,y,-n)
