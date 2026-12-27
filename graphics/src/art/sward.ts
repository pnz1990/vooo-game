import * as T from 'three'
import {byHand} from '../gpu/device'
import {TAU,rng} from '../math'
import type {Fields} from '../render/field'
import {material,turf} from '../render/surface'

// A closed cover of short grass over the ground near the lens, as thick as a lawn. Single tufts and flowers still stand in
// it. The ground is cut into squares; on each grow the same few blades, and the card leaves out every square that is out of
// the picture or too far away. Every blade asks the ground's own paint what colour it has where the blade comes out of it,
// and whether anything grows there. So the grass ends exactly where the painted path begins, and far away, where there are
// no blades any more, the paint goes on in the same colour.
//
// An island gives its ground meshes, and the few lines of its paint that say so (`Growth`). Phones do without.

/** GLSL for one root. Knows `P` (where), `patchUV` and `A` as the ground has them. Sets `base`, the colour the ground has
 *  there before any light falls on it, and `grows`, from 0 for bare ground to 1. `brush`, `turf`, `dye` and `sat` are there. */
export type Growth=string
export interface Sward{
   ground:readonly T.Mesh[]
   growth:Growth
   /** Pictures and values `growth` wants besides, declared. */
   wants?:string
   /** What may lie on that ground: floors, planks, stones. */
   lying?:{bodies():Iterable<T.BufferGeometry>}
   /** Worth a square at all? `u`, `v`, `a` and `b` are what the ground has there (`uv` and the last two of `mask`). For whatever is known to be bare. */
   keep?:(x:number,y:number,z:number,u:number,v:number,a:number,b:number)=>boolean
   uniforms?:Fields
   /** Height of a blade in metres, and how far one sees them. */
   high?:number
   reach?:number
}
/** `?bare`: the picture a phone gets, to compare the two. */
const bare=/[?&]bare\b/.test(globalThis.location?.search??'')
/** How wide a square is. */
const wide=.56

// The blades of one square. `uv` is where a blade comes out of the ground, `mask` how far up it a corner is (0 to 1), how
// far sideways the light may tilt, and a throw of the dice for the whole blade.
function square(seed:number,count:number,rows:number,broad:number){
   const r=rng(seed),position:number[]=[],normal:number[]=[],uv:number[]=[],mask:number[]=[],index:number[]=[],side=Math.ceil(Math.sqrt(count))
   for(let i=0;i<count;i++){
      const x=((i%side+r(.05,.95))/side-.5)*wide*1.06,z=((Math.floor(i/side)+r(.05,.95))/side-.5)*wide*1.06
      const a=r(0,TAU),lean=r(.22,.95),h=r(.5,1.15),w=r(.0042,.0078)*broad,turn=a+r(-.9,.9),dice=r(),first=position.length/3
      for(let k=0;k<=rows;k++){
         const f=k/rows,out=lean*h*f*f,up=h*(f-.16*lean*f*f)
         // Units of the blade's height; the width is in metres, and comes with it.
         const half=k===rows?0:w*(1-.62*f*f)
         for(const s of k===rows?[0]:[-1,1]){
            position.push(Math.cos(a)*out,up,Math.sin(a)*out);uv.push(x,z);mask.push(f,s*half,dice)
            normal.push(-Math.sin(turn),0,Math.cos(turn))
         }
         if(k&&k<rows)index.push(first+2*k-2,first+2*k-1,first+2*k,first+2*k-1,first+2*k+1,first+2*k)
         else if(k)index.push(first+2*k-2,first+2*k-1,first+2*k)
      }
   }
   const g=new T.BufferGeometry(),set=(n:string,l:number[],m:number)=>g.setAttribute(n,new T.BufferAttribute(new Float32Array(l),m))
   set('position',position,3);set('normal',normal,3);set('uv',uv,2);set('mask',mask,3);g.setIndex(index)
   // Its middle has to be nought, for the last row of a square's matrix is not what it usually is (see `sow`).
   g.boundingSphere=new T.Sphere(new T.Vector3(),wide*.78);g.boundingBox=new T.Box3(new T.Vector3(-wide,-.05,-wide),new T.Vector3(wide,.4,wide))
   return g
}
let shapes:{near:T.BufferGeometry;far:T.BufferGeometry}[]|undefined
const kinds=()=>shapes??=[41,97,233].map(s=>({near:square(s,100,3,1),far:square(s,42,1,2.4)}))

const vertex=(growth:Growth,high:number,wants:string)=>/*glsl*/`
 attribute vec3 mask;
 varying vec3 P,N,C,A;
 varying vec2 patchUV;
 uniform float t,wind,detail,isMirror;
 uniform vec4 followTarget;
 uniform sampler2D randomField,daubs;
 float sat(float x){return clamp(x,0.,1.);}
 vec3 dye(vec3 srgb){return pow(max(srgb,vec3(.0)),vec3(2.2));}
 vec3 brush(vec2 p){
  vec3 under=texture(daubs,p).rgb;vec2 q=mat2(2.71,.69,-.69,2.71)*p;vec3 marks=texture(daubs,q+under.rb*.034).rgb;
  return (under-.423)*.65+(marks-.428)*.53;
 }
 ${turf}
 ${wants}
 void growth(vec3 P,vec2 patchUV,vec3 A,vec3 n,inout vec3 base,inout float grows){
  ${growth}
 }
 void main(){
  // A square that is about to be left out shrinks. Its blades only get shorter, and stay where they are.
  float s=max(instanceMatrix[1].y,.001);vec3 ex=instanceMatrix[0].xyz/s,ez=instanceMatrix[2].xyz/s;
  vec3 root=(modelMatrix*vec4(instanceMatrix[3].xyz+ex*uv.x+ez*uv.y,1.)).xyz;
  N=normalize(cross(ez,ex));
  vec2 lay=vec2(instanceColor.x+(instanceMatrix[0].w*uv.x+instanceMatrix[2].w*uv.y)/s,instanceColor.y);
  vec3 about=vec3(floor(instanceColor.z)/255.,fract(instanceColor.z)/.99,0.);
  vec3 base=vec3(.2);float grows=1.;
  growth(root,lay,about,N,base,grows);
  // Where it thins out some blades are missing altogether, and the others are short.
  grows=sat(grows);grows=smoothstep(mask.z*.72,mask.z*.72+.28,grows)*mix(.66,1.,grows);
  float tall=${high.toFixed(3)}*grows*s*(.72+.56*texture(randomField,root.xz*.061+.37).g);
  vec2 cx=normalize(ex.xz),cz=normalize(ez.xz);
  vec3 up_=vec3(cx.x*position.x+cz.x*position.z,position.y,cx.y*position.x+cz.y*position.z)*tall;
  vec3 across=vec3(cx.x*normal.x+cz.x*normal.z,0.,cx.y*normal.x+cz.y*normal.z);
  P=root-vec3(0.,.012,0.)+up_+across*mask.y*min(1.,tall*14.);
  // The wind goes over it in long fronts, and it lies down under his feet and gets up again behind them.
  float front=dot(root.xz,vec2(1.8,.58))-t*3.26,gust=.32*sin(front*.36)+.4*cos(front)+.18*sin(front*1.79);
  float give=mask.x*mask.x*tall*wind;
  P.xz-=vec2(1.,.33)*give*(.34+.52*gust+.10*sin(front*2.03+root.z*7.28+t*1.4+mask.z*5.));
  if(followTarget.w>0.){
   vec3 q=root-followTarget.xyz;float d=length(q.xz),by=(1.-smoothstep(.16,.52,d))*smoothstep(-1.5,-1.0,q.y)*(1.-smoothstep(.2,.5,q.y))*followTarget.w;
   P+=vec3(q.x/(d+.05),-.72,q.z/(d+.05))*by*mask.x*tall;
  }
  C=base;A=vec3(mask.x,mask.z,grows);patchUV=vec2(across.x,across.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }
`
// It stands in the light of the ground, or one would see where it ends. What it has of its own is dark feet and bright tips.
const blade=/*glsl*/`
   n=normalize(N+vec3(patchUV.x,0.,patchUV.y)*(.16+.30*A.x)*(A.y-.5));
   base=C*mix(vec3(.66,.74,.80),vec3(1.62,1.52,1.10),A.x*A.x*.75+.25*A.x)*(.80+.40*A.y);
   ao=mix(.72,1.,A.x);thin=.55*A.x;rim=.16;rough=.95;
`
export function swardPaint(u:Fields,{growth,high=.26,uniforms={},wants=''}:Pick<Sward,'growth'|'high'|'uniforms'|'wants'>){
   const m=material(u,blade,uniforms)
   m.vertexShader=vertex(growth,high,wants)
   m.fragmentShader=m.fragmentShader.replace('air(colour,P),0.','air(colour,P),1.')
   return m
}

/** One square of the ground on which something may grow: where, how steep, what the ground has there, and how fast that changes. */
type Square=readonly [x:number,y:number,z:number,sx:number,sz:number,u:number,v:number,a:number,shade:number,ux:number,uz:number]
/** Goes over a face seen from above, square by square, and says how far along its two sides the middle of each one lies. */
function over(ax:number,az:number,bx:number,bz:number,cx:number,cz:number,area:number,found:(i:number,j:number,d:number,e:number)=>void){
   const x0=Math.ceil((ax+Math.min(0,bx,cx))/wide-.5),x1=(ax+Math.max(0,bx,cx))/wide-.5,z0=Math.ceil((az+Math.min(0,bz,cz))/wide-.5),z1=(az+Math.max(0,bz,cz))/wide-.5
   for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const dx=(i+.5)*wide-ax,dz=(j+.5)*wide-az,e=(bz*dx-bx*dz)/area,d=(cx*dz-cz*dx)/area
      // On an edge between two faces it belongs to one of them.
      if(d>=0&&e>=0&&d+e<1)found(i,j,d,e)
   }
}
const key=(i:number,j:number)=>(i+4096)*8192+j+4096
export function squares({ground,lying,keep}:Pick<Sward,'ground'|'lying'|'keep'>):Square[]{
   const all:(Square|undefined)[]=[],there=new Map<number,number[]>(),spot=new T.Vector3()
   for(const m of ground){
      const g=m.geometry,p=g.attributes.position,t=g.attributes.uv,k=g.attributes.mask,index=g.index!
      m.updateWorldMatrix(true,false)
      const {x:ox,y:oy,z:oz}=spot.setFromMatrixPosition(m.matrixWorld)
      for(let i=0;i<index.count;i+=3){
         const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
         const ax=p.getX(a)+ox,az=p.getZ(a)+oz,bx=p.getX(b)+ox-ax,bz=p.getZ(b)+oz-az,cx=p.getX(c)+ox-ax,cz=p.getZ(c)+oz-az,area=bz*cx-bx*cz
         // Seen from above it has to have a face, and not a steep one.
         if(area<1e-9)continue
         const ay=p.getY(a)+oy,by=p.getY(b)+oy-ay,cy=p.getY(c)+oy-ay,sx=(bz*cy-cz*by)/area,sz=(cx*by-bx*cy)/area
         if(sx*sx+sz*sz>.75)continue
         over(ax,az,bx,bz,cx,cz,area,(i,j,d,e)=>{
            const at=(q:T.BufferAttribute|T.InterleavedBufferAttribute,n:number)=>{const o=q.getComponent(a,n);return o+d*(q.getComponent(b,n)-o)+e*(q.getComponent(c,n)-o)}
            const x=(i+.5)*wide,z=(j+.5)*wide,y=ay+d*by+e*cy,u=at(t,0),v=at(t,1),lift=at(k,1)
            if(keep&&!keep(x,y,z,u,v,lift,at(k,2)))return
            const bu=t.getX(b)-t.getX(a),cu=t.getX(c)-t.getX(a),n=key(i,j),l=there.get(n)
            if(l)l.push(all.length);else there.set(n,[all.length])
            all.push([x,y,z,sx,sz,u,v,lift,at(k,0),(bz*cu-cz*bu)/area,(cx*bu-bx*cu)/area])
         })
      }
   }
   // Whatever lies on the ground, no higher than a knee, has no grass growing through it. Every body is gone over once: to
   // ask at every square what stands there would take ten times as long.
   if(lying)for(const g of lying.bodies()){
      const p=g.attributes.position,{index}=g,n=index?index.count:p.count
      for(let i=0;i<n;i+=3){
         const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2
         const ax=p.getX(a),az=p.getZ(a),bx=p.getX(b)-ax,bz=p.getZ(b)-az,cx=p.getX(c)-ax,cz=p.getZ(c)-az,area=bz*cx-bx*cz
         if(Math.abs(area)<1e-9)continue
         const ay=p.getY(a),by=p.getY(b)-ay,cy=p.getY(c)-ay
         over(ax,az,bx,bz,cx,cz,area,(i,j,d,e)=>{
            const l=there.get(key(i,j));if(!l)return
            const y=ay+d*by+e*cy
            for(const o of l){const s=all[o];if(s&&y>s[1]+.02&&y<s[1]+.45)all[o]=undefined}
         })
      }
   }
   return all.filter(o=>o!==undefined)
}
export function sward(u:Fields,plan:Sward){
   const root=new T.Group();root.name='Sward'
   if(byHand||bare)return root
   const lists:{m:number[];c:number[]}[]=kinds().map(()=>({m:[],c:[]})),{reach=27}=plan
   const all=squares(plan)
   for(const [x,y,z,sx,sz,U,V,a,shade,ux,uz] of all){
      // The same few squares again and again: another one each time, and turned by quarters.
      const h=Math.abs(Math.imul(Math.round(x/wide)*73856093^Math.round(z/wide)*19349663,0x45d9f3b)>>>7),o=lists[h%lists.length],q=(h>>4)&3,[p,r]=[[1,0],[0,1],[-1,0],[0,-1]][q]
      // Two sides that follow the slope, one straight up. The last row says how fast the way to the path changes.
      o.m.push(p,p*sx+r*sz,r,p*ux+r*uz, 0,1,0,0, -r,-r*sx+p*sz,p,-r*ux+p*uz, x,y,z,1)
      o.c.push(U,V,Math.floor(Math.min(1,Math.max(0,shade))*255)+Math.min(1,Math.max(0,a))*.99)
   }
   const mat=swardPaint(u,plan)
   lists.forEach(({m,c},k)=>{
      if(!c.length)return
      const {near,far}=kinds()[k],o=new T.InstancedMesh(near,mat,c.length/3)
      o.instanceMatrix.array.set(m);o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(c),3)
      o.name='Sward '+k;Object.assign(o.userData,{stand:true,noShade:true,noMirror:true,viewDistance:reach,distant:far,relativeRadius:wide*.78/11})
      root.add(o)
   })
   root.userData.squares=all.length
   return root
}
