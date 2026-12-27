import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {Course} from '../../src/environment/course'
import {giant} from '../../src/environment/jungle'
import {Mason} from '../../src/environment/masonry'
import {V,TAU,clamp,fbm,mix,noise,rng,smooth,up} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {Relief} from '../../src/world/relief'
import {hideOf} from '../render/hide'
import {violet} from '../render/paints'
import {giantBarkOf,ruinOf} from '../../src/render/wildwood'
import {leaves} from '../../src/art/foliage'
import {below,crestY,inWell} from './hollow'
import {tail} from './land'

// The hill in the lake. A back, two shoulders, two hips, a row of leaning
// stones along the spine. Whoever knows it sees nothing else any more.
export const crest={x:0,n:.4,y:crestY,r:9.2}
export const climb=new Course([[0,-24,1.05],[0,-19.6,1.25],[.8,-16.6,3],[4.6,-14.2,5],[9.4,-12,7],[12.7,-8.5,8.95],[12.5,-5.3,10.35],[10.3,-3.9,11.5],[7.9,-5.1,12.7],[4.9,-7,12.95],[0,-7.4,13]])
const limbs=[[13.5,-9.6,5.6,4.4],[14.5,9.4,5.2,4],[-13,-10,6.8,5.6],[-13.6,9.8,6.6,5.2]] as const
function back(x:number,n:number){
   const rough=fbm(x*.21+7,n*.21,3)-.5
   let e=Math.hypot(x/23.4,n/16.4)
   // Folds between the ribs, faint enough to be gullies.
   e+=.012*Math.sin(x*1.35+.8*Math.sin(n*.3))*smooth(.35,.8,e)-rough*.075
   let y=e<1?15.2*Math.pow(1-Math.pow(e,2.5),.60):-5*smooth(1,1.12,e)
   for(const [lx,ln,rx,rn] of limbs){
      const d=Math.hypot((x-lx)/rx,(n-ln)/rn),up_=6.6*Math.pow(Math.max(0,1-Math.pow(d,2.3)),.62)*(rx>6?1.18:1)
      // A crease where the leg lies against the body.
      y=Math.max(y-1.3*smooth(.34,.0,Math.abs(d-1.02))*smooth(1.12,.9,e),d<1.1?up_-5*smooth(1,1.1,d):-9)
   }
   y+=rough*1.6*smooth(-1,3,y)+(fbm(x*.9,n*.9,2)-.5)*.42
   const t=Math.hypot(x-crest.x,n-crest.n)
   y=t<crest.r?crest.y:mix(crest.y,y,smooth(crest.r,crest.r+3,t))
   const c=climb.near(x,n)
   if(c.distance<4&&n<-1)y=mix(c.y,y,smooth(1.5,2.7,c.distance+rough))
   // Where her neck and her tail begin, one walks up and down without a jump.
   const d=Math.abs(x)-9.9,w=(x>0?smooth(4.3,1.9,Math.abs(n-.9)):smooth(4.7,2.0,Math.abs(n-.3)))*smooth(0,.6,d)*(x>0?smooth(9.9,8.9,d):smooth(8.5,7.1,d))
   if(w>0)y=mix(y,crest.y-(d<3?.146*d*d:.875*(d-1.5)),w)
   return y
}
export const body=new Relief(back,[[-26,.38],[26,.38]],[[-20,.38],[19,.38]])
/** She stands. Then there is no lake round the hill any more, and no shore. */
export const standing={up:false}
/** The highest corner of a piece of it. Where the rock goes down steeply it goes on down to the bed of the lake. */
const deepest=(x:number,n:number)=>Math.max(...[-.19,.19].flatMap(a=>[-.19,.19].map(b=>body.at(clamp(x+a,-26,26),clamp(n+b,-20,19)))))
export const onBack=(x:number,n:number)=>Math.abs(x)<26&&n>-20&&n<19?body.at(x,n):-9
/** The same for feet: whoever is inside has the floor of the cave under them. */
export const underfoot=(x:number,n:number,y=Infinity)=>{const top=onBack(x,n);return below(x,n,y,top)??top}
// ------------------------------------------------------------------ the head
// Seen from above it is a head. From the road it is the Nodding Rock, with two
// caves in it and ferns over them.
export const skull={x:8.4,n:47.2,long:13.4}
export const nostrils=[new V(6.7,3.0,-53.1),new V(10.1,3.0,-53.1)]
const sections=[[0,2.4,2.6,.4],[.10,3.3,3.9,.4],[.24,4.4,5.5,.5],[.36,4.7,6.1,.5],[.46,4.4,5.7,.5],[.58,3.7,4.7,.5],[.72,3.3,4.2,.5],[.86,3.1,4.0,.5],[1,3.0,3.9,.5]]
const section=(s:number,k:number)=>{let i=1;while(i<sections.length-1&&sections[i][0]<s)i++;const a=sections[i-1],b=sections[i];return mix(a[k],b[k],smooth(a[0],b[0],s))}
/** Each cave leads in from the corner of the snout: inwards, down, and back into the head. */
const into=nostrils.map(p=>new V(p.x>skull.x?-.42:.42,-.34,.84).normalize()),gap=new V()
/** How dark it is there: at the mouth, and in the caves. */
const gloom={mouth:0,cave:0,deep:0}
/** The rock without its caves. */
function skin(s:number,a:number,out:V){
   // From here on it rounds off, and closes at the tip of the nose.
   const front=smooth(0,1,(s-.86)/.14),t=clamp((s-.86)/.14),round=Math.pow(Math.max(0,1-Math.pow(t,2.4)),1/2.2),lo=mix(section(s,3),1.3,front)
   const w=section(s,1)*round,h=mix(lo,section(s,2),round),c=Math.cos(a),q=Math.sin(a)
   let x=Math.sign(c)*Math.pow(Math.abs(c),.78)*w,y=q>0?lo+Math.pow(q,.82)*(h-lo):lo-Math.pow(-q,.7)*1.5*mix(round,1,.15*(1-front))
   const n=skull.n+(s-.5)*skull.long
   // Two brows with a valley between them, and cheeks.
   const brow=Math.exp(-(((s-.40)/.085)**2)-(((Math.abs(x)-2.75)/.95)**2))*Math.max(0,q);y+=1.15*brow;x+=Math.sign(c)*.35*brow
   y-=.55*Math.exp(-(((s-.52)/.14)**2)-((x/1.2)**2))*Math.max(0,q)
   const mouth=smooth(.40,.50,s)*Math.exp(-(((y-1.55-.35*Math.sin((s-.4)*9))/.16)**2))*Math.max(smooth(.2,.5,Math.abs(c)),front)
   x*=1-.10*mouth
   const wob=((noise(s*9+3,a*2.2)-.5)*.5+(noise(s*27,a*6.3)-.5)*.16)*mix(1,round,front)
   out.set(skull.x+x*(1+wob*.10),y+wob*.7*Math.max(0,q),-n+.22*mouth*front)
   gloom.mouth=mouth
}
/** And what a cave does to a point of it. */
function dent(out:V){
   gloom.cave=gloom.deep=0
   nostrils.forEach((p,i)=>{
      gap.subVectors(out,p);const along=gap.dot(into[i]);if(Math.abs(along)>1.5)return
      const d=gap.addScaledVector(into[i],-along).length(),f=smooth(1.02,.40,d),rim=smooth(.80,1.02,d)*smooth(1.55,1.08,d)
      out.addScaledVector(into[i],2.1*f-.17*rim);if(f>gloom.cave){gloom.cave=f;gloom.deep=2.1*f-.17*rim}
   })
}
// The rim of a cave would run across the squares of the net, and have teeth. So the net has a gap there, and in it
// lies a piece of the same surface made of circles.
const circles=[0,.14,.28,.40,.50,.58,.65,.71,.77,.82,.87,.92,.97,1.02,1.08,1.15,1.24,1.36],spokes=88,gapAt=15
function rings(i:number){
   const axis=into[i],x=new V().crossVectors(up,axis).normalize(),y=new V().crossVectors(axis,x),q=new V(),at=(s:number,a:number)=>{skin(s,a,q);q.sub(nostrils[i]);return [q.dot(x),q.dot(y)] as const}
   // Which point of the skin lies so far to the side of the axis: a few steps of Newton, short ones.
   const find=(s:number,a:number,u:number,v:number)=>{
      for(let k=0;k<30;k++){
         const [u0,v0]=at(s,a),eu=u-u0,ev=v-v0;if(eu*eu+ev*ev<1e-7)break
         const h=.0008,g=.003,[us,vs]=at(s-h,a),[ua,va]=at(s,a+g),A=(u0-us)/h,B=(ua-u0)/g,C=(v0-vs)/h,D=(va-v0)/g,det=A*D-B*C;if(Math.abs(det)<.02)break
         const ds=(D*eu-B*ev)/det,da=(A*ev-C*eu)/det,far=Math.hypot(ds*skull.long,da*3),short=Math.min(1,.12/Math.max(far,1e-6));s=clamp(s+ds*short,.5,.9995);a+=da*short
      }
      return [s,a] as const
   }
   let best=[.95,0] as readonly [number,number],near=Infinity
   for(let j=0;j<40;j++)for(let k=0;k<60;k++){const s=.88+j*.0029,a=k/60*Math.PI,[u,v]=at(s,a);if(q.dot(axis)>1.2||q.dot(axis)<-1.2)continue;const d=u*u+v*v;if(d<near){near=d;best=[s,a]}}
   const out:(readonly [number,number])[][]=[]
   for(const [k,d] of circles.entries())out.push(Array.from({length:spokes},(_,l)=>{const t=l/spokes*TAU,from=k?out[k-1][l]:best;return find(...from,Math.cos(t)*d,Math.sin(t)*d)}))
   return out
}
function head(paint:T.Material){
   // Close rings where the snout rounds off: there it is more than a metre from one to the next.
   const at=[...Array.from({length:104},(_,j)=>j/104*.87),...Array.from({length:62},(_,j)=>.87+.13*Math.sin(j/61*Math.PI/2))],rows=at.length-1
   const b=new Draft(),cols=148,ink=new T.Color(),d1=new V(),d2=new V(),lean=new V()
   /** One net of points, with the way each of them looks worked out from its four neighbours, also where a piece is missing. */
   const net=(nx:number,ny:number,front:V,where:(i:number,j:number)=>readonly [s:number,a:number],sink?:(j:number)=>number)=>{
      const first=b.count,points:V[]=[],paints:[shade:number,deep:number][]=[]
      for(let j=0;j<=ny;j++)for(let i=0;i<nx;i++){
         const [s,a]=where(i,j),p=new V();skin(s,a,p);dent(p)
         let shade=1-.55*gloom.mouth
         // Its eyes are shut: a long curve with the lid above it.
         const ex=(s-.415)/.075,ey=(p.y-2.75-.42*(1-ex*ex)*-1),eye=Math.abs(ex)<1&&Math.abs(p.x-skull.x)>2.6?Math.exp(-((ey/.10)**2))*(1-ex**4):0
         shade*=1-.62*eye;points.push(p);paints.push([shade,clamp(gloom.deep/2.1)])
      }
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
         const k=i%nx,o=j*nx+k,[s]=where(k,j),[shade,deep]=paints[o]
         d1.subVectors(points[j*nx+(k+1)%nx],points[j*nx+(k+nx-1)%nx]);d2.subVectors(points[Math.min(ny,j+1)*nx+k],points[Math.max(0,j-1)*nx+k])
         lean.crossVectors(d1,d2);if(lean.lengthSq()<1e-12)lean.copy(front)
         lean.normalize();ink.setRGB(shade,shade,shade)
         const p=points[o].clone();if(sink)p.addScaledVector(lean,-sink(j))
         b.point(p,ink,20,s*13,clamp(.55+.45*shade),deep,.5,lean)
      }
      return first
   }
   const mouths=nostrils.map((_,i)=>rings(i)),inside=(s:number,a:number)=>mouths.some(r=>{
      const line=r[gapAt];let odd=false
      for(let i=0,k=line.length-1;i<line.length;k=i++){const [s0,a0]=line[i],[s1,a1]=line[k];if(a0>a!==a1>a&&s<(s1-s0)*(a-a0)/(a1-a0)+s0)odd=!odd}
      return odd
   })
   const angle=(i:number)=>-.5*Math.PI+TAU*i/cols,first=net(cols,rows,new V(0,0,-1),(i,j)=>[at[j],angle(i)]),row=cols+1
   const covered=new Uint8Array(row*(rows+1));for(let j=0;j<=rows;j++)if(at[j]>.8)for(let i=0;i<=cols;i++)covered[j*row+i]=Number(inside(at[j],angle(i)))
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const o=j*row+i;if(covered[o]&&covered[o+1]&&covered[o+row]&&covered[o+row+1])continue;b.quad(first+o,first+o+1,first+o+row+1,first+o+row)}
   // The outermost circles go under the net, so that there is no gap between the two.
   mouths.forEach((r,k)=>b.join(net(spokes,circles.length-1,into[k].clone().negate(),(i,j)=>r[j][i],j=>j>gapAt?.03*(j-gapAt):0),spokes,circles.length-1))
   return b.mesh(paint,'The Nodding Rock')
}
// ----------------------------------------------------- the stones on the spine
export const spines=[[-20.4,1.5,1.5],[-17.2,.9,2.4],[-13.6,.5,3.2],[-11.5,.3,2.6],[10.8,.1,2.7],[14,.4,3.3],[17.4,.8,2.4],[20.4,1.2,1.5]] as const
function plate(b:Draft,x:number,n:number,high:number,seed:number,thick=.42,foot=-1){
   const r=rng(seed),y0=foot,rows=16,cols=30,p=new V(),c=new T.Color(),turn=r(-.22,.22),lean=r(.10,.26)*(x<0?-1:1),wide=high*.62
   const first=b.count,co=Math.cos(turn),si=Math.sin(turn)
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const f=j/rows,a=TAU*(i%cols)/cols,up_=mix(-.7,high,f),w=wide*Math.pow(Math.max(0,1-Math.pow(f,2.2)),.62)*(.86+.24*Math.sin(f*2.6)),d=thick*(1-.55*f)*(f>=1?0:1)
      const chip=1+.10*(noise(a*2+seed,f*6)-.5)+.07*(noise(a*6+seed,f*14)-.5),u=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.8)*w*chip,v=Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.7)*d*chip
      p.set(x+u*co-v*si+up_*lean,y0+up_*Math.cos(lean),-(n+u*si+v*co))
      c.set(0x857c92).multiplyScalar(.80+.36*noise(u*2+seed,f*7))
      b.point(p,c,u,f,mix(.55,1,smooth(0,.3,f)),0,seed*.21%1)
   }
   b.join(first,cols,rows)
}
// Where the tail lies under the water, its plates stand out of it.
export const stones=Array.from({length:11},(_,i)=>{const s=mix(9.5,tail.length-3.4,i/10),p=tail.at(s,(i%2?1:-1)*.45);return {x:p.x,n:-p.z,y:.34+.10*Math.sin(i*2.1),r:1.02-.03*Math.abs(i-4)}})
function steppingStone(b:Draft,o:{x:number;n:number;y:number;r:number},seed:number){
   const cols=26,rows=9,first=b.count,p=new V(),c=new T.Color()
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const a=TAU*(i%cols)/cols,edge=o.r*(1+.13*Math.sin(3*a+seed)+.08*Math.sin(7*a+seed*2)),f=j/rows
      const w=f<.6?edge*mix(1.25,1,smooth(0,.6,f)):edge*mix(1,0,smooth(.62,1,f)),y=f<.6?mix(-1.4,-.10,f/.6):-.10+.10*smooth(.6,.78,f)
      p.set(o.x+Math.cos(a)*w,o.y+y+(noise(a*2+seed,f*4)-.5)*.05,-o.n+Math.sin(a)*w)
      c.set(0x8a8198).multiplyScalar(.82+.32*noise(a*2+seed,f*5));b.point(p,c,a,f,mix(.5,1,smooth(0,.6,f)),0,seed*.17%1)
   }
   b.join(first,cols,rows,true)
}
// ------------------------------------------------------------------ the temple
export const door={x:0,n:-4.6,wide:1.25,high:2.9}
/** The little shrine at the west side of the temple, open to the south. */
export const cella={x:-7.72,n:-.9,half:.66,deep:1.7,high:1.86}
export function temple(m:Mason,floor=m){
   m.plain=true
   const y=crest.y,w=(ax:number,an:number,bx:number,bn:number,y0:number,h:number,d:number,o={})=>m.wall(new V(ax,y0,-an),new V(bx,y0,-bn),h,d,o)
   // Paving. Nobody has squared it, and every slab stands out of the ground all round, by no more than a foot does not feel.
   const r=rng(77)
   for(let i=-5;i<=5;i++)for(let j=-6;j<=5;j++){
      const x=i*1.62+(j%2?.4:-.2),n=j*1.42+.4
      if(Math.hypot(x,n-.4)>8.6||r()<.13||inWell(x,n)||inWell(x-.8,n)||inWell(x+.8,n)||inWell(x,n-.7)||inWell(x,n+.7))continue
      // Where the stairs come up they are the floor.
      const c=climb.near(x,n);if(c.distance<2.1&&climb.at(c.station).y<y-.14)continue
      ;(hall(x,n)?floor:m).block(new V(x,y-.178+r(-.006,.010),-n),new V(.75,.2,.65),{yaw:r(-.05,.05),tip:r(-.006,.006),roll:r(-.006,.006),round:.05,cells:2,bare:'-y',skew:.075})
   }
   // Three storeys, each smaller, and each with a carved band.
   const a=5.4,s0=-4.6,s1=5.6,h1=3.75
   w(-a,s0,-door.wide,s0,y,h1,1.15,{band:3,ruin:.03});w(door.wide,s0,a,s0,y,h1,1.15,{band:3,ruin:.03})
   w(-a,s1,a,s1,y,h1,1.15,{band:3,ruin:.05});w(-a,s0,-a,s1,y,h1,1.15,{band:3,ruin:.05});w(a,s0,a,s1,y,h1,1.15,{band:3,ruin:.05})
   m.block(new V(0,y+door.high+.42,-s0-.05),new V(2.15,.42,.72),{band:[.16,.84],round:.1})
   for(const e of [-1,1]){m.block(new V(e*(door.wide+.28),y+1.45,-s0+.22),new V(.34,1.48,.5),{round:.09});m.block(new V(e*(a+.05),y+1.95,-s0+.05),new V(.85,1.98,.8),{round:.12});m.block(new V(e*(a+.05),y+1.9,-s1-.05),new V(.85,1.95,.8),{round:.12})}
   m.block(new V(0,y+h1+.17,-.5),new V(a+.75,.24,5.75),{round:.12,cells:9})
   const y2=y+h1+.38,b=3.9,n0=-3,n1=4
   w(-b,n0,b,n0,y2,2.2,.9,{band:1,course:.73,ruin:.04});w(-b,n1,b,n1,y2,2.2,.9,{band:1,course:.73});w(-b,n0,-b,n1,y2,2.2,.9,{band:1,course:.73});w(b,n0,b,n1,y2,2.2,.9,{band:1,course:.73})
   m.block(new V(0,y2+2.32,-.5),new V(b+.6,.2,4.15),{round:.1,cells:7})
   const y3=y2+2.5
   for(const [ax,an,bx,bn] of [[-2.4,-1.5,2.4,-1.5],[-2.4,2.5,2.4,2.5],[-2.4,-1.5,-2.4,2.5],[2.4,-1.5,2.4,2.5]])w(ax,an,bx,bn,y3,1.75,.8,{course:.88,band:0})
   m.block(new V(0,y3+1.92,-.5),new V(2.95,.19,2.55),{round:.1,cells:5});m.block(new V(0,y3+2.42,-.5),new V(1.7,.34,1.5),{round:.14,band:[.2,.85]});m.block(new V(0,y3+2.95,-.5),new V(.95,.24,.85),{round:.14})
   // Four columns before the door. Two have stood long enough. By the north-east corner only a
   // stump is left: whoever leads the thread round the temple comes past there, and the lens with him.
   m.column(new V(-3.3,y-.1,6.5),.46,4.1,{turn:1});m.column(new V(3.3,y-.1,6.5),.46,4.1,{broken:.46,turn:2})
   m.column(new V(-6.7,y-.1,5.1),.44,3.7,{broken:.62});m.column(new V(8.4,y-.1,-3.9),.44,2.6,{broken:.40,lean:.05,turn:2.4})
   m.rubble(8.4,y,-5.0,.8,11);m.rubble(-7.3,y,-4.4,1.2,5)
}
/** Roots that have come down over the storeys from the tree on the top. They lie on every ledge and against every
 * wall, as solid as those, so that nobody and no lens gets behind them: how high, and how far out to the east and to the north. */
const levels=[[9.95,.7,.6],[9.45,1.7,1.5],[8.82,1.95,1.75],[8.82,2.9,2.5],[8.35,3.12,2.72],[7.1,3.0,2.6],[6.74,3.4,3.0],[6.74,4.35,4.0],[6.25,4.68,4.33],[4.7,4.5,4.12],[4.26,4.9,4.5],[4.26,6.0,5.6],[3.7,6.34,5.94],[2.2,6.2,5.86],[.6,6.22,5.88],[-.12,6.6,6.3]] as const
/** Where one may end: a tip that hangs down a wall, or one that lies on a ledge or on the ground. */
const ends=[5,7,9,11,13,15]
function roots(b:Draft){
   const r=rng(41),y=crest.y,tint=new T.Color(0x6d5a58)
   for(let i=0;i<17;i++){
      let a=TAU*i/17+r(-.10,.10);const w=r(.10,.21),thick=(k:number)=>w*(1-.55*k/levels.length),line:V[]=[],s0=Math.sin(a),c0=Math.cos(a)
      // Over the front with the door and the bowls, and over the little shrine, they stay on the ledges.
      let far=ends[Math.min(ends.length-1,Math.floor(r(1,6.6)))];const front=s0>.62,shrine=c0<-.8&&Math.abs(s0)<.45;if(front||shrine)far=Math.min(far,11)
      for(let k=0;k<=far;k++){
         // It wanders a little, but not round a corner: there stand the piers.
         a+=r(-.035,.035);const [h,X,Z]=levels[k],c=Math.cos(a),s=Math.sin(a),q=Math.min(X/Math.max(.001,Math.abs(c)),Z/Math.max(.001,Math.abs(s)));let x=c*q,z=s*q
         if(k>10){const wide=Math.abs(x)>=X-.01?Z:X,at=Math.abs(x)>=X-.01?z:x,keep=Math.sign(at)*Math.min(Math.abs(at),wide-1.5);if(Math.abs(x)>=X-.01)z=keep;else x=keep}
         // On a ledge it has sunk into the moss, so that he walks over it.
         const lies=k>0&&(levels[k-1][0]===h||levels[k+1]?.[0]===h);line.push(new V(x,y+h-(lies?thick(k)+.035:0),-.5+z))
      }
      sweep(b,line.map((p,k)=>ring(p,thick(k)*(k===far?.35:1))),tint,{sides:8,divisions:line.length*4,length:1,offset:r(),ribs:(q,v)=>1+.14*Math.sin(3*q+v*19+i)})
   }
}
export interface Hill{root:T.Group;solid:T.Group;light:T.Group;head:T.Group;crown:T.Group}
/** Under the roof of the temple nothing grows. */
const hall=(x:number,n:number)=>Math.abs(x)<5&&n>-4.4&&n<5.2
export function hill(u:Fields):Hill{
   const root=new T.Group(),solid=new T.Group(),light=new T.Group(),skull_=new T.Group(),crown=new T.Group(),hide=hideOf(u),stone=ruinOf(u,.3),ink=new T.Color(1,1,1)
   root.name='The hill in the lake'
   solid.add(body.mesh(hide,(x,n,_y,out)=>{const c=climb.near(x,n);out.colour.copy(ink);out.u=Math.min(c.distance-1.05,hall(x,n)?-1:9);out.v=0;out.mask=[1,0,.5]},'Back',60,(x,n)=>inWell(x,n)||deepest(x,n)<-3.4))
   const m=new Mason(5),paved=new Mason(6);temple(m,paved)
   m.flight(climb,1.27,{from:3.5,to:34.2,y:s=>climb.at(s).y+.11})
   // What the lowest step stands on. The lake covers it, for now.
   for(const [y,h,w] of [[.56,.48,2.14],[-.44,.54,2.50],[-1.5,.56,2.36]] as const)for(const e of [-1,1])m.block(new V(e*w*.5+.06,y,20.12+.05*e),new V(w*.5+.02,h,.46),{yaw:e*.02,round:.09,cells:3})
   solid.add(m.mesh(stone,'Temple'),paved.mesh(ruinOf(u,1),'Floor of the temple'))
   const slabs=new Draft()
   spines.forEach(([x,n,h],i)=>plate(slabs,x,n,h,i*7+3,.42,onBack(x,n)-.5))
   stones.forEach((o,i)=>steppingStone(slabs,o,i*3.7+1))
   solid.add(slabs.mesh(stone,'Leaning stones'))
   skull_.add(head(hide));solid.add(skull_)
   const tree=giant(91,{tall:9.6,girth:.62,fins:5,reach:1.15,spread:4.3,boughs:6,head:1.15,thick:15,first:.45}),bark=giantBarkOf(u),leaf=leaves(u,violet),grown=new Draft()
   roots(grown)
   const trunk=new T.Mesh(tree.wood,bark);trunk.name='Temple tree';trunk.position.set(0,crest.y+9.1,-.5)
   const sprays=new T.InstancedMesh(tree.canopy,leaf.colour,1);sprays.setMatrixAt(0,new T.Matrix4().setPosition(0,crest.y+9.1,-.5));sprays.setColorAt(0,new T.Color(.96,.4,.6));sprays.customDepthMaterial=leaf.cutout;sprays.name='Temple tree leaves'
   solid.add(grown.mesh(bark,'Roots over the temple'));light.add(trunk);crown.add(sprays)
   root.add(solid,light,crown)
   return {root,solid,light,head:skull_,crown}
}
