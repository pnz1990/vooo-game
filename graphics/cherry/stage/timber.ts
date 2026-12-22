import * as T from 'three'
import {V,TAU,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {about,aloft,bark,core,crown,cut,floorY,gaps,inGap,seat,shelves,sill,within,type Gap,type Shelf} from './heartwood'

// The shapes of the hollow trunk. What one sees is built on the same lines
// as what a shoulder meets, only finer.
const rad=Math.PI/180,white=new T.Color(1,1,1)
// The edge of an opening, from its left foot over the arch to the right one,
// or once round where there is no foot. `pad` widens it.
export function edge(o:Gap,f:number,pad=0):[side:number,y:number]{
   const w=o.half+pad,h=o.tall+pad
   if(o.round){const a=f*TAU;return [-Math.cos(a)*w,o.y+Math.sin(a)*h]}
   if(f<=.22)return [-w,mix(sill(o),o.y,f/.22)]
   if(f>=.78)return [w,mix(o.y,sill(o),(f-.78)/.22)]
   const a=(f-.22)/.56*Math.PI
   return [-Math.cos(a)*w,o.y+Math.sin(a)*h]
}
// The bearing under a point beside an opening.
export const degOf=(o:Gap,side:number)=>o.deg-side/((o.id==='rootDoor'?13.4:8.1)*rad)
// Through the wall, and a collar on either face of it that hides where the
// bark was cut.
export function sleeve(b:Draft,o:Gap,steps=22,{collar=[0,.4,.85],inward=.06,outward=.06}={}){
   const p=new V(),r0=core(o.deg,o.y),r1=bark(o.deg,o.y)
   const wall=(k:number,out:number)=>{for(let i=0;i<=steps;i++){const [s,y]=edge(o,i/steps,k);p.copy(inGap(o,s,out,y));b.point(p,white,i/steps*4,out,1,.5,.5)}}
   const first=b.count
   wall(0,r0-.12);wall(0,(r0+r1)/2);wall(0,r1+.12)
   b.join(first,steps,2)
   for(const inside of [true,false]){
      const k0=b.count
      for(const k of collar)for(let i=0;i<=steps;i++){
         const [s,y]=edge(o,i/steps,k),d=degOf(o,s),f=smooth(0,collar[1],k)
         // From the lip of the sleeve onto the wall as it really runs.
         const q=inside?mix(r0-.12,core(d,y)-inward,f):mix(r1+.12,bark(d,y)+outward,f)
         p.copy(inGap(o,s,inside?r0-.12:r1+.12,y)).lerp(seat(d,q,y),f)
         b.point(p,white,i/steps*4,k,1,.5,.5)
      }
      b.join(k0,steps,collar.length-1,inside)
   }
}
// The inner face of the hollow, foot to crown, with holes where there are ways out.
export function lining(b:Draft,cols:number,rows:number,at:(deg:number,y:number,out:V)=>void,paint?:(deg:number,y:number,p:V)=>void){
   const p=new V(),first=b.count,y0=floorY-1.2,y1=crown.y
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const deg=(i%cols)*360/cols,y=mix(y0,y1,j/rows)
      at(deg,y,p)
      if(paint)paint(deg,y,p);else b.point(p,white)
   }
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      if(cut((i+.5)*360/cols,mix(y0,y1,(j+.5)/rows),.06))continue
      const k=first+j*(cols+1)+i
      b.quad(k,k+1,k+cols+2,k+cols+1)
   }
}
// The open edge of a ledge, from wall to wall.
export function brink(o:Shelf,step=.34){
   const list:[number,number][]=[],span=((o.a1-o.a0)%360+360)%360
   const inner=(d:number)=>{let a=o.r0-.6,b=o.r0+2.4;for(let i=0;i<20;i++){const m=(a+b)/2,[x,n]=about(d,m,o.y);within(o,x,n)<0?a=m:b=m}return b}
   const e0=o.a0+.05,e1=o.a0+span-.05,far=(d:number)=>core(d,o.y+.2)+.35
   for(let r=far(e0);r>inner(e0);r-=.4)list.push(about(e0,r,o.y))
   const n=Math.round(span*rad*5.4/step)
   for(let i=0;i<=n;i++){const d=mix(e0,e1,i/n);list.push(about(d,inner(d),o.y))}
   for(let r=inner(e1)+.4;r<far(e1);r+=.4)list.push(about(e1,r,o.y))
   return list
}
export function outward(line:[number,number][],i:number):[number,number]{
   const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1
   return [-(b[1]-a[1])/l,(b[0]-a[0])/l]
}
// How deep a ledge reaches down, and how it swings back to the wall there.
export const swell=(o:Shelf)=>o.boards?[[.0,0],[.34,0]] as const:[[0,0],[.42,.02],[.95,.24],[1.6,.62],[2.3,.97]] as const

// The same hollow for shoulders: smooth, and nothing juts out of it.
export function heartBodies(){
   const root=new T.Group(),plain=new T.MeshBasicMaterial({side:T.DoubleSide}),add=(b:Draft,name:string)=>root.add(b.mesh(plain,name)),p=new V()
   const w=new Draft()
   lining(w,150,86,(deg,y,out)=>{const [x,n]=about(deg,core(deg,y)-.05,y);out.set(x,y,-n)})
   add(w,'Heart wall')
   const s=new Draft()
   for(const o of gaps)sleeve(s,o)
   add(s,'Heart sleeves')
   const side=new Draft()
   for(const o of shelves){
      const line=brink(o),first=side.count,rows=swell(o)
      for(const [down,back] of rows)line.forEach((q,i)=>{
         const [ox,on]=outward(line,i),deg=(Math.atan2(q[0]-about(0,0,o.y)[0],about(0,0,o.y)[1]-q[1])/rad+360)%360
         const [wx,wn]=about(deg,core(deg,o.y-down)+.1,o.y-down)
         side.point(p.set(mix(q[0]-ox*.1,wx,back),o.y-.2-down,-mix(q[1]-on*.1,wn,back)),white)
      })
      side.join(first,line.length-1,rows.length-1)
      // A lid under the top, so that nobody jumps up through it.
      const span=((o.a1-o.a0)%360+360)%360,lid=side.count,c=Math.round(span/4)
      for(const e of [0,.5,1])for(let i=0;i<=c;i++){const d=mix(o.a0+1.5,o.a0+span-1.5,i/c),[x,n]=about(d,mix(o.r0+1,core(d,o.y)+.2,e),o.y);side.point(p.set(x,o.y-.32,-n),white)}
      side.join(lid,c,2)
   }
   add(side,'Heart ledges')
   // Under the deck in the fork.
   const d=new Draft()
   for(const [x0,x1,n0,n1] of [[-aloft.w,aloft.w,-aloft.d,-aloft.hole],[-aloft.w,aloft.w,aloft.hole,aloft.d],[-aloft.w,-aloft.hole,-aloft.hole,aloft.hole],[aloft.hole,aloft.w,-aloft.hole,aloft.hole]]){
      const k=d.count
      for(const [x,n] of [[x0,n0],[x1,n0],[x1,n1],[x0,n1]])d.point(p.set(aloft.x+x,aloft.y-.3,-(aloft.n+n)),white)
      d.quad(k,k+1,k+2,k+3)
   }
   add(d,'Fork deck')
   root.updateMatrixWorld(true)
   return root
}
