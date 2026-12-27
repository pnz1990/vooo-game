import {CatmullRomCurve3} from 'three'
import {V,clamp,mix} from '../math'
type Point=[east:number,north:number]

type Knot=[east:number,north:number,height:number]
type Sample={x:number;n:number;y:number;distance:number;station:number;offset:number}
export const sample=():Sample=>({x:0,n:0,y:0,distance:0,station:0,offset:0})

const eight=8
// Distance in plan, not time around the spline. The closest station drives
// the ground, verge, camera and compass even where the trail doubles back.
export class Course{
   private line:V[]
   private stations:number[]=[0]
   readonly length:number
   readonly road:Point[]
   // Each stretch between two stations as x, z and where it leads, and the box round every eight of them.
   private readonly legs:Float64Array
   private readonly boxes:Float64Array
   private last=1
   constructor(knots:Knot[],spacing=1.31){
      const curve=new CatmullRomCurve3(knots.map(([x,n,y])=>new V(x,y,-n)))
      this.line=curve.getSpacedPoints(Math.ceil(curve.getLength()/spacing))
      this.road=this.line.map(p=>[p.x,-p.z])
      let length=0
      for(let j=1;j<this.line.length;j++){
         const p=this.line[j],q=this.line[j-1]
         length+=Math.hypot(p.x-q.x,p.z-q.z)
         this.stations.push(length)
      }
      this.length=length
      const {line}=this,many=line.length-1
      this.legs=new Float64Array(4*many);this.boxes=new Float64Array(4*Math.ceil(many/eight))
      for(let i=0;i<many;i++){
         const a=line[i],b=line[i+1],k=4*Math.floor(i/eight),box=this.boxes
         this.legs.set([a.x,a.z,b.x-a.x,a.z-b.z],4*i)
         if(i%eight===0)box.set([Infinity,-Infinity,Infinity,-Infinity],k)
         box[k]=Math.min(box[k],a.x,b.x);box[k+1]=Math.max(box[k+1],a.x,b.x);box[k+2]=Math.min(box[k+2],-a.z,-b.z);box[k+3]=Math.max(box[k+3],-a.z,-b.z)
      }
   }
   at(station:number,side=0,point=new V()){
      const d=clamp(station,0,this.length)
      const {line,stations}=this
      let i=clamp(Math.ceil((line.length-1)*d/this.length),1,line.length-1)
      while(i>1&&stations[i-1]>d)i--
      while(i<line.length-1&&stations[i]<d)i++
      const span=stations[i]-stations[i-1],a=line[i-1],b=line[i]
      point.lerpVectors(a,b,(d-stations[i-1])/span)
      point.x+=(a.z-b.z)*side/span
      point.z+=(b.x-a.x)*side/span
      return point
   }
   near(x:number,n:number,out=sample()){
      // An island asks this half a million times while it is built, mostly for one spot beside the other: so the stretch
      // that was nearest last time comes first, and a box farther off than that is not opened.
      const {line,stations,legs,boxes}=this,many=line.length-1
      let best=Infinity,j=0,t=0
      const look=(i:number)=>{
         const k=4*i-4,u=x-legs[k],v=n+legs[k+1],dx=legs[k+2],dn=legs[k+3]
         const f=clamp((u*dx+v*dn)/(dx*dx+dn*dn)),p=u-dx*f,q=v-dn*f,d=p*p+q*q
         if(d<best||d===best&&i<j){best=d;t=f;j=i}
      }
      look(this.last)
      for(let b=0;b<boxes.length;b+=4){
         const e=Math.max(0,boxes[b]-x,x-boxes[b+1]),g=Math.max(0,boxes[b+2]-n,n-boxes[b+3])
         if(e*e+g*g>best+1e-7)continue
         for(let i=2*b+1,end=Math.min(many,i+eight-1);i<=end;i++)look(i)
      }
      if(j)this.last=j
      const a=line[j-1],b=line[j]
      out.station=mix(stations[j-1],stations[j],t)
      out.distance=Math.sqrt(best)
      out.offset=Math.sign((x-a.x)*(a.z-b.z)-(n+a.z)*(b.x-a.x))*out.distance
      out.x=mix(a.x,b.x,t);out.n=-mix(a.z,b.z,t);out.y=mix(a.y,b.y,t)
      return out
   }
}
