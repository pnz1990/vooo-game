import * as T from 'three'
import {Draft} from '../art/mesh'
import {roundness} from '../art/round'
import {TAU,V,clamp,rng,up,xAxis} from '../math'
import {at} from '../math'

// Iron, brick and boards are all flat faces with an edge round them. A face
// carries how far each of its points is from its middle, in metres, and how
// big it is. With that the paint finds its own edges to wear down, and puts a
// rivet where a rivet belongs.
export const iron=0x4b403b,dark=0x352d2d,steel=0x59605a,copper=0x9a4f35,brass=0xc39a3f,bronze=0x7d6233,stone=0xb9a88c,brick=0x854a33,rust=0x7c4630,wood=0xb98343,plank=0x8a6a4a,cream=0xd9c9a4
const tones=new Map<number,T.Color>()
export const ink=(c:number|T.Color)=>{
   if(typeof c!=='number')return c
   let t=tones.get(c)
   if(!t)tones.set(c,t=new T.Color(c))
   return t
}
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]] as const
// One stands right beside the levers, the lamps and the railings: nearer than one ever gets to a branch. A bolt with six
// sides is meant to have them, and so is a tower with eight.
const turned=(radius:number,sides:number,meant=6)=>sides<=meant||sides<9&&radius>1.2?sides:roundness(radius,sides,1.7)
type Rings=readonly (readonly [number,number])[]
/** A knob or a bell is given by a few rings: where these lead gently on from one to the next, there are more in between.
 * A rim or a collar has a corner, and what is long and straight stays so. */
export function curved(rings:Rings):Rings{
   const n=rings.length;if(n<3)return rings
   const long=(i:number)=>Math.hypot(rings[i+1][0]-rings[i][0],rings[i+1][1]-rings[i][1]),way=(i:number)=>Math.atan2(rings[i+1][1]-rings[i][1],rings[i+1][0]-rings[i][0])
   const bend=rings.map((_,i)=>{
      if(i===0||i===n-1)return 0
      const d=Math.atan2(Math.sin(way(i)-way(i-1)),Math.cos(way(i)-way(i-1))),a=long(i-1),b=long(i)
      return Math.min(a,b)>.003&&Math.max(a,b)<.7&&Math.max(a,b)<2.7*Math.min(a,b)&&Math.abs(d)<1.12?d:0
   })
   const out:[number,number][]=[[...rings[0]]]
   for(let i=0;i<n-1;i++){
      const l=long(i),k=Math.min(4,Math.ceil((Math.abs(bend[i])+Math.abs(bend[i+1]))/2/.27))
      // Half of the bend on either side of a ring that is no corner.
      const s=way(i)-bend[i]/2,e=way(i)+bend[i+1]/2,[x0,y0]=rings[i],[x1,y1]=rings[i+1]
      for(let j=1;j<k;j++){
         const t=j/k,u=1-t,a=u*u*(1+2*t),b=t*t*(3-2*t),c=u*u*t*l,d=-t*t*u*l
         out.push([Math.max(0,a*x0+b*x1+c*Math.cos(s)+d*Math.cos(e)),a*y0+b*y1+c*Math.sin(s)+d*Math.sin(e)])
      }
      out.push([x1,y1])
   }
   return out
}
const X=new V(),Y=new V(),Z=new V(),p=new V(),q=new V(),a=new V(),b=new V()
export interface BoxStyle{
   // Faces to leave out: t b n e s w, or along a beam: a (start) and z (end).
   skip?:string
   // How dark it gets towards its foot, and at the top.
   foot?:number;head?:number
   // How far its edges are rounded, for whoever wants more than usual.
   soft?:number
}
export class Smith extends Draft{
   readonly dice:ReturnType<typeof rng>
   constructor(seed=7){super();this.dice=rng(seed)}
   // A box with axes of its own. x is right, y is up, z is towards the eye.
   // Nothing that was cast, sawn or hewn has an edge like a knife: where two
   // of its faces meet, a narrow strip leads from one into the other, and the
   // light runs round the corner with it.
   solid(centre:V,x:V,y:V,z:V,hx:number,hy:number,hz:number,colour:number|T.Color,{skip='',foot=1,head=1,soft:round}:BoxStyle={}){
      const tone=ink(colour),axes=[x,y,z],half=[hx,hy,hz],least=Math.min(hx,hy,hz),soft=round===undefined?least<.045?0:Math.min(.075,least*.36):Math.min(round,least*.62)
      // The sides by axis, first the one that looks along it.
      const names=['e','w','t','b','s','n'],there=names.map(k=>!skip.includes(k)),at_=[-1,-1,-1,-1,-1,-1]
      const shade=(face:number,up_:number)=>face===2?head:face===3?foot*.8:up_<0?foot:head
      for(let f=0;f<6;f++){
         if(!there[f])continue
         const i=f>>1,s=f&1?-1:1,[j,k]=i===0?[2,1]:i===1?[0,2]:[0,1]
         at_[f]=this.count
         for(const [u,v] of corners){
            // Back from the edge, if there is another side to lead over to.
            const du=soft&&there[j*2+(u<0?1:0)]?soft:0,dv=soft&&there[k*2+(v<0?1:0)]?soft:0
            p.copy(centre).addScaledVector(axes[i],s*half[i]).addScaledVector(axes[j],u*(half[j]-du)).addScaledVector(axes[k],v*(half[k]-dv))
            this.point(p,tone,u*half[j],v*half[k],shade(f,k===1?v:1),half[j],half[k])
         }
         this.turned(at_[f],at_[f]+1,at_[f]+2,at_[f]+3,centre)
      }
      if(!soft)return this
      const corner=(f:number,s:readonly number[])=>{const i=f>>1,[j,k]=i===0?[2,1]:i===1?[0,2]:[0,1];return at_[f]+corners.findIndex(([u,v])=>u===s[j]&&v===s[k])}
      const s=[0,0,0]
      for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)for(const a_ of [1,-1])for(const b_ of [1,-1]){
         const f=i*2+(a_<0?1:0),g=j*2+(b_<0?1:0),k=3-i-j
         if(!there[f]||!there[g])continue
         s[i]=a_;s[j]=b_
         s[k]=1;const p0=corner(f,s),q0=corner(g,s);s[k]=-1;const p1=corner(f,s),q1=corner(g,s)
         this.turned(p0,p1,q1,q0,centre)
      }
      for(const a_ of [1,-1])for(const b_ of [1,-1])for(const c_ of [1,-1]){
         const f=[a_<0?1:0,b_<0?3:2,c_<0?5:4]
         if(!f.every(k=>there[k]))continue
         s[0]=a_;s[1]=b_;s[2]=c_
         const [u,v,w]=f.map(k=>corner(k,s))
         if(this.inward(u,v,w,centre))this.triangle(u,w,v);else this.triangle(u,v,w)
      }
      return this
   }
   // Whether three points, taken in this order, look towards the middle.
   private inward(u:number,v:number,w:number,c:V){
      const P=this.p,g=(k:number,o:V)=>o.set(P[3*k],P[3*k+1],P[3*k+2])
      g(u,X);g(v,Y).sub(X);g(w,Z).sub(X);q.crossVectors(Y,Z)
      return q.dot(X.sub(c))<0
   }
   private turned(u:number,v:number,w:number,k:number,c:V){this.quad(u,v,w,k,this.inward(u,v,k,c))}
   box(x0:number,x1:number,n0:number,n1:number,y0:number,y1:number,colour:number|T.Color,style?:BoxStyle){
      return this.solid(at((x0+x1)/2,(n0+n1)/2,(y0+y1)/2),new V(1,0,0),new V(0,1,0),new V(0,0,1),(x1-x0)/2,(y1-y0)/2,(n1-n0)/2,colour,style)
   }
   // Standing upright, turned by an angle.
   block(c:V,w:number,h:number,d:number,turn:number,colour:number|T.Color,style?:BoxStyle){
      const s=Math.sin(turn),k=Math.cos(turn)
      return this.solid(c,new V(k,0,-s),new V(0,1,0),new V(s,0,k),w/2,h/2,d/2,colour,style)
   }
   // From one point to another, w wide and h high.
   beam(from:V,to:V,w:number,h:number,colour:number|T.Color,style?:BoxStyle,roof?:V){
      const x=new V().subVectors(to,from),long=x.length()
      x.multiplyScalar(1/long)
      const side=new V().crossVectors(x,roof??(Math.abs(x.y)>.98?xAxis:up)).normalize(),high=new V().crossVectors(side,x)
      return this.solid(new V().addVectors(from,to).multiplyScalar(.5),x,high,side,long/2,h/2,w/2,colour,style)
   }
   // Two flanges and what holds them together.
   girder(from:V,to:V,w:number,h:number,colour:number|T.Color){
      const x=X.subVectors(to,from).normalize(),side=Y.crossVectors(x,Math.abs(x.y)>.98?xAxis:up).normalize(),high=new V().crossVectors(side,x),f=Math.max(.03,h*.09),d=high.clone().multiplyScalar(h/2-f/2)
      this.beam(from.clone().add(d),to.clone().add(d),w,f,colour,{skip:'ew'});this.beam(from.clone().sub(d),to.clone().sub(d),w,f,colour,{skip:'ew'})
      this.beam(from,to,w*.18,h-2*f,colour,{skip:'tbew',foot:.72,head:.72})
      return this
   }
   // A lattice between two chords.
   truss(from:V,to:V,h:number,panels:number,w:number,colour:number|T.Color,plates=true){
      const rise=new V(0,h,0),step=new V().subVectors(to,from).multiplyScalar(1/panels),lo=(k:number)=>from.clone().addScaledVector(step,k),hi=(k:number)=>lo(k).add(rise)
      this.beam(from,to,w,w*.9,colour,{skip:'ew'});this.beam(hi(0),hi(panels),w,w*.9,colour,{skip:'ew'})
      for(let k=0;k<=panels;k++){
         this.beam(lo(k),hi(k),w*.55,w*.5,colour,{skip:'ew'})
         if(k<panels)this.beam(k%2?hi(k):lo(k),k%2?lo(k+1):hi(k+1),w*.5,w*.42,colour,{skip:'ew'})
         if(plates&&k>0&&k<panels)for(const c of [lo(k),hi(k)])this.solid(c,step.clone().normalize(),up,new V().crossVectors(step,up).normalize(),w*1.25,w*.8,w*.52,colour,{skip:'tbew'})
      }
      return this
   }
   // A tube through a line of points. `turn` is how wide its elbows are.
   tube(line:readonly V[],r:number,colour:number|T.Color,{turn=r*2.2,sides=10,steps=5,caps=false,ao=1}:{turn?:number;sides?:number;steps?:number;caps?:boolean;ao?:number}={}){
      sides=turned(r,sides,5)
      const path:V[]=[line[0].clone()]
      for(let i=1;i<line.length-1;i++){
         a.subVectors(line[i-1],line[i]);b.subVectors(line[i+1],line[i])
         const cut=Math.min(turn,a.length()*.48,b.length()*.48),s=a.normalize().clone().multiplyScalar(cut).add(line[i]),e=b.normalize().clone().multiplyScalar(cut).add(line[i])
         if(a.dot(b)<-.999){path.push(line[i].clone());continue}
         for(let k=0;k<=steps;k++){const t=k/steps,m=1-t;path.push(new V().addScaledVector(s,m*m).addScaledVector(line[i],2*m*t).addScaledVector(e,t*t))}
      }
      path.push(line[line.length-1].clone())
      const tone=ink(colour),first=this.count,dir=new V().subVectors(path[1],path[0]).normalize(),nor=new V().crossVectors(dir,Math.abs(dir.y)>.9?xAxis:up).normalize(),turnBy=new T.Quaternion(),was=dir.clone(),bi=new V()
      let far=0
      for(let i=0;i<path.length;i++){
         if(i>0)far+=path[i].distanceTo(path[i-1])
         dir.subVectors(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]).normalize()
         nor.applyQuaternion(turnBy.setFromUnitVectors(was,dir));was.copy(dir)
         bi.crossVectors(dir,nor)
         for(let k=0;k<=sides;k++){const w=k/sides*TAU;p.copy(path[i]).addScaledVector(nor,Math.cos(w)*r).addScaledVector(bi,Math.sin(w)*r);this.point(p,tone,k/sides,far,ao,0,0)}
      }
      this.join(first,sides,path.length-1,false)
      if(caps)for(const i of [0,path.length-1]){
         const mid=this.point(path[i],tone,0,0,ao,0,0),row=first+i*(sides+1)
         for(let k=0;k<sides;k++)i?this.triangle(mid,row+k,row+k+1):this.triangle(mid,row+k+1,row+k)
      }
      return path
   }
   // Round, from one point to another: posts, flanges, hubs, drums.
   drum(from:V,to:V,r:number,colour:number|T.Color,{sides=14,top=r,caps='az',ao=1,foot=ao}:{sides?:number;top?:number;caps?:string;ao?:number;foot?:number}={}){
      sides=turned(Math.max(r,top),sides)
      const x=new V().subVectors(to,from),long=x.length(),tone=ink(colour)
      x.normalize()
      const u=new V().crossVectors(x,Math.abs(x.y)>.9?xAxis:up).normalize(),v=new V().crossVectors(x,u),first=this.count
      for(const [c,w,s,k] of [[from,r,0,foot],[to,top,long,ao]] as const)for(let i=0;i<=sides;i++){const g=i/sides*TAU;p.copy(c).addScaledVector(u,Math.cos(g)*w).addScaledVector(v,Math.sin(g)*w);this.point(p,tone,i/sides,s,k,0,0)}
      this.join(first,sides,1,false)
      for(const [key,c,w,s] of [['a',from,r,1],['z',to,top,-1]] as const){
         if(!caps.includes(key))continue
         const m=this.point(c,tone,0,0,ao,0,0)
         for(let i=0;i<=sides;i++){const g=i/sides*TAU;p.copy(c).addScaledVector(u,Math.cos(g)*w).addScaledVector(v,Math.sin(g)*w);this.point(p,tone,Math.cos(g)*w,Math.sin(g)*w,ao,0,0)}
         for(let i=0;i<sides;i++)s>0?this.triangle(m,m+i+2,m+i+1):this.triangle(m,m+i+1,m+i+2)
      }
      return this
   }
   // A turned shape: rings of radius and height round an upright axis.
   lathe(x:number,n:number,rings:Rings,colour:number|T.Color,sides=20,dye?:(y:number,f:number)=>number|T.Color){
      // A chimney is built of courses, however round it is. A knob is not.
      const first=this.count,piece=this.piece&&rings.every(o=>o[0]<1.2)?this.piece:0
      // Of drops there are thousands, and none of them ever stands still. A thin post does not get thicker by the plate it
      // stands on: what counts is how thick it is for the most part.
      if(sides>7){const wide=rings.map(o=>o[0]).filter(r=>r>.001).sort((a,b)=>b-a);sides=turned(wide[wide.length-1>>1]??0,sides);rings=curved(rings)}
      let far=0
      rings.forEach(([r,y],j)=>{
         if(j)far+=Math.hypot(r-rings[j-1][0],y-rings[j-1][1])
         const tone=ink(dye?dye(y,j/(rings.length-1)):colour)
         for(let i=0;i<=sides;i++){const g=i/sides*TAU;this.point(p.set(x+Math.cos(g)*r,y,-n+Math.sin(g)*r),tone,i/sides,far,1,piece,0)}
      })
      this.join(first,sides,rings.length-1,true)
      return this
   }
   // Pipes with a collar at every joint and brackets that hold them.
   pipe(line:readonly V[],r:number,colour:number|T.Color,{every=6,turn=r*2.4,sides=12}:{every?:number;turn?:number;sides?:number}={}){
      this.tube(line,r,colour,{turn,sides})
      const collar=(c:V,d:V)=>{const h=r*.2;this.drum(c.clone().addScaledVector(d,-h),c.clone().addScaledVector(d,h),r*1.3,colour,{sides,ao:.92})}
      for(let i=1;i<line.length;i++){
         const d=new V().subVectors(line[i],line[i-1]),long=d.length()
         d.normalize()
         const from=i>1?turn:0,to=i<line.length-1?long-turn:long
         if(to<=from)continue
         if(i>1)collar(line[i-1].clone().addScaledVector(d,from),d)
         if(i<line.length-1)collar(line[i-1].clone().addScaledVector(d,to),d)
         const n=Math.floor((to-from)/every)
         for(let k=1;k<=n;k++)if(n*every<to-from-1||k<n)collar(line[i-1].clone().addScaledVector(d,from+(to-from)*k/(n+1)),d)
      }
      return this
   }
   // Railings along a line of points at foot height.
   rail(line:readonly V[],colour:number|T.Color=copper,high=1.04){
      const top=line.map(o=>o.clone().setY(o.y+high)),mid=line.map(o=>o.clone().setY(o.y+high*.54))
      this.tube(top,.034,colour,{turn:.12,sides:6,steps:2});this.tube(mid,.022,colour,{turn:.1,sides:5,steps:2})
      for(let i=1;i<line.length;i++){
         const d=new V().subVectors(line[i],line[i-1]),n=Math.max(1,Math.round(d.length()/1.7))
         for(let k=i>1?1:0;k<=n;k++){const c=line[i-1].clone().addScaledVector(d,k/n);this.drum(c,c.clone().setY(c.y+high),.028,colour,{sides:5,caps:''})}
      }
      return this
   }
   // A cable that hangs through.
   cable(from:V,to:V,drop:number,r=.03,colour:number|T.Color=dark){
      const line:V[]=[]
      for(let i=0;i<=10;i++){const t=i/10,o=from.clone().lerp(to,t);o.y-=4*drop*t*(1-t);line.push(o)}
      this.tube(line,r,colour,{turn:.2,sides:5,steps:1})
      return this
   }
   chain(top:V,long:number,size=.14,colour:number|T.Color=dark){
      const n=Math.max(1,Math.round(long/(size*1.35)))
      for(let i=0;i<n;i++){
         const y=top.y-(i+.5)*size*1.35,c=new V(top.x,y,top.z),s=i%2?new V(1,0,0):new V(0,0,1),f=new V().crossVectors(s,up),w=size*.38,h=size*.62,t=size*.12
         for(const k of [-1,1])this.solid(c.clone().addScaledVector(s,k*w),s,up,f,t,h,t,colour,{skip:'tb'})
         for(const k of [-1,1])this.solid(c.clone().addScaledVector(up,k*h),s,up,f,w+t,t,t,colour)
      }
      return this
   }
   // A ladder leaning on nothing: two bars and the rungs.
   ladder(foot:V,top:V,side:V,colour:number|T.Color=iron,wide=.52){
      const l=new V().subVectors(top,foot),n=Math.floor(l.length()/.42)
      for(const s of [-1,1])this.beam(foot.clone().addScaledVector(side,s*wide/2),top.clone().addScaledVector(side,s*wide/2),.06,.06,colour)
      for(let i=1;i<n;i++){const c=foot.clone().addScaledVector(l,i/n);this.drum(c.clone().addScaledVector(side,-wide/2),c.clone().addScaledVector(side,wide/2),.022,colour,{sides:4,caps:''})}
      return this
   }
}
export interface GearStyle{spokes?:number;hub?:number;rim?:number;crown?:number}
// A gear round the z axis, its middle at the origin. Every gear in the
// factory has teeth of the same size, or they could not run together.
export const tooth=.3376
export function gear(teeth:number,wide:number,colour:number,{spokes=6,hub=.16,rim=.17,crown=1}:GearStyle={},size=1,seed=3){
   const s=new Smith(seed),m=tooth*size,r=teeth*m/2,tip=r+m*.95*crown,root=r-m*1.12*crown,inner=root-Math.max(m*.8,r*rim),h=wide/2,tone=ink(colour),light=tone.clone().multiplyScalar(1.18),shadow=tone.clone().multiplyScalar(.74)
   const line:[number,number][]=[]
   for(let i=0;i<teeth;i++)for(const [f,q] of [[-.335,root],[-.285,root+(tip-root)*.16],[-.185,tip-(tip-root)*.20],[-.125,tip],[.125,tip],[.185,tip-(tip-root)*.20],[.285,root+(tip-root)*.16],[.335,root]] as const){const g=(i+f)/teeth*TAU;line.push([Math.cos(g)*q,Math.sin(g)*q])}
   // The rim of every tooth has been worn round by its neighbours.
   const n=line.length,v=new V(),bev=Math.min(h*.28,m*.16),edge=(k:number)=>{const [ax,ay]=line[(k+n-1)%n],[bx,by]=line[(k+1)%n],[x,y]=line[k%n],l=Math.hypot(bx-ax,by-ay)||1;return [x-(by-ay)/l*bev,y+(bx-ax)/l*bev] as const}
   for(const side of [1,-1]){
      const first=s.count
      for(let i=0;i<=n;i++){
         const [x,y]=edge(i%n),k=Math.hypot(x,y),high=k>r,a0=Math.atan2(y,x)
         s.point(v.set(x,y,side*h),high?light:tone,k,a0*r,1,0,0)
         s.point(v.set(Math.cos(a0)*inner,Math.sin(a0)*inner,side*h),shadow,inner,a0*r,.8,0,0)
      }
      for(let i=0;i<n;i++){const k=first+2*i;s.quad(k,k+2,k+3,k+1,side<0)}
   }
   for(let i=0;i<n;i++){
      const [x,y]=line[i],[w,z]=line[(i+1)%n],k=s.count,high=Math.hypot(x,y)>r&&Math.hypot(w,z)>r
      for(const [px,py,pz] of [[x,y,h-bev],[x,y,bev-h],[w,z,bev-h],[w,z,h-bev]] as const)s.point(v.set(px,py,pz),high?light:tone,pz,i,high?1:.74,0,0)
      s.quad(k,k+1,k+2,k+3)
      const [ex,ey]=edge(i),[fx,fy]=edge((i+1)%n)
      for(const side of [1,-1]){const q=s.count;for(const [px,py,pz] of [[x,y,h-bev],[w,z,h-bev],[fx,fy,h],[ex,ey,h]] as const)s.point(v.set(px,py,pz*side),light,pz,i,1,0,0);s.quad(q,q+1,q+2,q+3,side<0)}
   }
   const sides=Math.max(24,Math.round(teeth*1.2)),k0=s.count
   for(let i=0;i<=sides;i++)for(const z of [h,-h]){const g=i/sides*TAU;s.point(v.set(Math.cos(g)*inner,Math.sin(g)*inner,z),shadow,z,g*inner,.7,0,0)}
   for(let i=0;i<sides;i++)s.quad(k0+2*i,k0+2*i+2,k0+2*i+3,k0+2*i+1)
   const core=Math.max(m*1.5,r*hub),z=new V(0,0,1)
   for(let i=0;i<spokes;i++){
      const g=(i+.5)/spokes*TAU,d=new V(Math.cos(g),Math.sin(g),0),t=new V(-Math.sin(g),Math.cos(g),0),mid=(core+inner)/2,l=(inner-core)/2+m*.3
      s.solid(d.clone().multiplyScalar(mid),t,d,z,Math.max(m*.55,r*.052),l,h*.42,colour,{skip:'tb'})
      s.solid(d.clone().multiplyScalar(mid),t,d,z,Math.max(m*.2,r*.018),l,h*.74,colour,{skip:'tb'})
   }
   s.drum(new V(0,0,-h*1.28),new V(0,0,h*1.28),core,colour,{sides:18,ao:.96})
   s.drum(new V(0,0,-h*1.62),new V(0,0,h*1.62),core*.52,dark,{sides:14})
   for(let i=0;i<6;i++){const g=i/6*TAU,c=new V(Math.cos(g)*core*.76,Math.sin(g)*core*.76,0);s.drum(c.clone().setZ(-h*1.38),c.clone().setZ(h*1.38),core*.1,dark,{sides:6})}
   return s
}
export const spread=(n:number,f:(i:number)=>void)=>{for(let i=0;i<n;i++)f(i)}
export {at,clamp}
