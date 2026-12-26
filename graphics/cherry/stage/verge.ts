import * as T from 'three'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {blade,leaf,outlines} from '../../src/art/petals'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {decks,cap,drowned,heart,isles,mouth,onCap,terrace,type Deck,type Isle} from './isles'
import {lawnBlades} from './turf'

// What hangs over the edge of an isle: long grass that has lost its
// footing, ivy, and now and then a strand of blossom. All of it is built
// looking out along +z with the brink at the origin.
type Dice=ReturnType<typeof rng>
function drape(r:Dice,long:number,blades:number){
   const b=new Draft(),dark=new T.Color(0x6b8433),light=new T.Color(0x9ba348)
   for(let i=0;i<blades;i++){
      const x=mix(-.34,.34,(i+r(.1,.9))/blades),l=long*r(.45,1.15)*(1-.5*Math.abs(x)),out=r(.1,.27),side=r(-.16,.16)
      // Its foot is in the turf, a hand's breadth back from the brink.
      blade(b,new V(x,-.13,r(-.27,-.09)),new V(x+side,-l,out),new V(side*.2,.21+.1*l,.14+.06*l),new V(r(.022,.036),0,r(-.012,.012)),dark,light.clone().multiplyScalar(r(.78,1.22)),{rows:7,cols:1,taper:-.7,crease:.3,wind:.34*l,weight:r(.2,.9)})
   }
   // It comes out of the lawn in full light: a root in the dark of itself looks like the teeth of a comb.
   for(let i=0;i<b.count;i++)b.mask[i*3]=mix(b.mask[i*3],1,.75)
   return b.geometry()
}
function strand(r:Dice,long:number,flowers:boolean){
   const b=new Draft(),stem=new T.Color(flowers?0x8b6a55:0x66753c),c=new T.Color(),n=Math.round(long/.13),spot=(f:number)=>new V(.05*Math.sin(f*7+long)*f,-long*f+.1*Math.sin(Math.min(1,f*9)*Math.PI),.05+.13*smooth(0,.12,f)-.05*f)
   const k=b.count
   for(let i=0;i<=8;i++){const p=spot(i/8);for(const s of [-1,1])b.point(p.clone().add(new V(s*.011,0,0)),stem,s,i/8,.9,(i/8)**2*long*.12)}
   b.join(k,1,8)
   for(let i=1;i<=n;i++){
      const f=i/n,p=spot(f),sway=f*f*long*.12
      const leaves=flowers?3:2
      for(let j=0;j<leaves;j++){
         const a=i*2.4+j*TAU/leaves,size=(flowers?r(.07,.11):r(.11,.19))*(1-.4*f),d=new V(Math.cos(a),r(-.7,-.05),Math.sin(a)*.7+.25).normalize().multiplyScalar(size),w=new V(-d.z,.1*size,d.x).normalize().multiplyScalar(size*.42)
         c.set(flowers?(r()<.3?0xffe3df:0xf2a5b4):r()<.35?0xa9ae54:0x6d8640).multiplyScalar(r(.88,1.12))
         leaf(b,p,p.clone().add(d),new V(0,size*.12,0),w,c,c,flowers?outlines.oval:outlines.ivy,{crease:-.14,sway})
      }
   }
   return b.geometry()
}
const lands=(d:Deck,x:number,n:number,y:number)=>{const e=d.road.near(x,n);return e.distance<=d.half+.5&&Math.abs(e.y-y)<=2.4}
// A way of clouds rests on nothing and most of the time is not there: the grass below it hangs on.
const clouded=(_:Isle,x:number,n:number,y:number)=>decks.some(d=>d.build==='cloud'&&lands(d,x,n,y))
// No curtain in front of a door, over a bridge head or under a stream.
function open(s:Isle,x:number,n:number,y:number){
   if(drowned(s,x,n)<.25)return false
   if(s===heart&&n<-20&&Math.abs(x-mouth.x)<4.4)return false
   if(Math.abs(x-terrace.x)<terrace.w+.6&&Math.abs(n-terrace.n)<terrace.d+.6&&Math.abs(y-terrace.y)<3)return false
   return !decks.some(d=>lands(d,x,n,y))
}
export function verges(u:Fields,stones:{at:V;w:number;d:number}[]=[]){
   const root=new T.Group(),r=rng(4021)
   root.name='Verges'
   const kinds=[...[.5,.72,.95].map(l=>drape(r,l,9)),...[1.1,1.8,2.7].map(l=>strand(r,l,false)),...[1,1.6].map(l=>strand(r,l,true))]
   const grass=lawnBlades(u),leaf=celPaint(u,'rim=.15;wrap=.24;add=base*.12*day;',{},'P.xz+=A.y*vec2(sin(t*1.7+P.x*1.3),cos(t*1.4+P.z*1.1))*(.25+.9*wind);')
   const place=new T.Object3D(),q:[number,number]=[0,0],e:[number,number]=[0,0]
   for(const s of isles){
      if(s.far)continue
      const cells=kinds.map(()=>[] as T.Matrix4[]),girth=TAU*Math.sqrt((s.w*s.w+s.d*s.d)/2)
      const put=(a:number,kind:number,scale:number,out:number,r_=r,may=open)=>{
         onCap(s,a,1,q);onCap(s,a+.01,1,e)
         const tx=e[0]-q[0],tn=e[1]-q[1],l=Math.hypot(tx,tn),ox=tn/l,on=-tx/l,sign=Math.sign(ox*(q[0]-s.x)+on*(q[1]-s.n)),y=cap(s,...onCap(s,a,.999,e),0)
         if(!may(s,q[0],q[1],y))return
         place.position.set(q[0]+ox*sign*out,y+.06,-(q[1]+on*sign*out))
         place.rotation.set(0,Math.atan2(ox*sign,-on*sign)+r_(-.35,.35),0)
         place.scale.set(scale*r_(.9,1.15),scale*r_(.8,1.25),scale);place.updateMatrix()
         cells[kind].push(place.matrix.clone())
      }
      const n=Math.round(girth/.4)
      for(let i=0;i<n;i++){
         const a=(i+r(-.4,.4))*TAU/n,thick=noise(Math.cos(a)*s.w*.32+s.seed,Math.sin(a)*s.d*.32)
         put(a,Math.floor(clamp(thick*3.6+r(-.6,.6)-.3,0,2.99)),r(.85,1.25),r(.02,.12))
         if(r()<.16+.5*smooth(.5,.8,thick))put(a+r(-.01,.01),3+Math.floor(r(0,2.99)),r(.85,1.2),r(.04,.12))
         if(r()<.1*smooth(.35,.7,noise(Math.cos(a)*s.w*.2-s.seed,Math.sin(a)*s.d*.2+4)))put(a,6+Math.floor(r(0,1.99)),r(.9,1.2),r(.06,.12))
      }
      const own=rng(4022)
      for(let i=0;i<n;i++)put((i+own(-.4,.4))*TAU/n,Math.floor(own(0,2.99)),own(.85,1.25),own(.02,.12),own,clouded)
      cells.forEach((list,i)=>{
         if(!list.length)return
         const m=new T.InstancedMesh(kinds[i],i<3?grass:leaf,list.length)
         list.forEach((v,j)=>m.setMatrixAt(j,v))
         m.name=`Verge ${s.id} ${i}`;m.userData.noShade=true;m.userData.viewDistance=i<3?64:92
         root.add(m)
      })
   }
   // The floating stones wear the same fringe, a little shorter.
   const cells=kinds.map(()=>[] as T.Matrix4[])
   for(const o of stones){
      const n=Math.round(TAU*(o.w+o.d)/2/.3)
      for(let i=0;i<n;i++){
         const a=(i+r(-.3,.3))*TAU/n,c=Math.cos(a),k=Math.sin(a),kind=r()<.16?3+Math.floor(r(0,1.99)):Math.floor(r(0,1.99))
         place.position.set(o.at.x+c*o.w*1.02,o.at.y,o.at.z+k*o.d*1.02);place.rotation.set(0,Math.atan2(c,k)+r(-.3,.3),0)
         place.scale.setScalar(r(.62,.86));place.updateMatrix();cells[kind].push(place.matrix.clone())
      }
   }
   cells.forEach((list,i)=>{
      if(!list.length)return
      const m=new T.InstancedMesh(kinds[i],i<3?grass:leaf,list.length)
      list.forEach((v,j)=>m.setMatrixAt(j,v))
      m.name='Verge stones '+i;m.userData.noShade=true;m.userData.viewDistance=60
      root.add(m)
   })
   return root
}
