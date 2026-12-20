import {CatmullRomCurve3} from 'three'
import {V,clamp,mix} from '../../src/math'
import type {Point} from '../game/route'

type Knot=[east:number,north:number,height:number]
type Sample={x:number;n:number;y:number;distance:number;station:number;offset:number}
export const sample=():Sample=>({x:0,n:0,y:0,distance:0,station:0,offset:0})

// Distance in plan, not time around the spline. The closest station drives
// the ground, verge, camera and compass even where the trail doubles back.
export class Course{
   private line:V[]
   private stations:number[]=[0]
   readonly length:number
   readonly road:Point[]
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
      const {line,stations}=this
      let best=Infinity,j=0,t=0
      for(let i=1;i<line.length;i++){
         const a=line[i-1],b=line[i],u=x-a.x,v=n+a.z
         const dx=b.x-a.x,dn=a.z-b.z
         const f=clamp((u*dx+v*dn)/(dx*dx+dn*dn))
         const d=(u-dx*f)**2+(v-dn*f)**2
         if(d<best){best=d;t=f;j=i}
      }
      const a=line[j-1],b=line[j]
      out.station=mix(stations[j-1],stations[j],t)
      out.distance=Math.sqrt(best)
      out.offset=Math.sign((x-a.x)*(a.z-b.z)-(n+a.z)*(b.x-a.x))*out.distance
      out.x=mix(a.x,b.x,t);out.n=-mix(a.z,b.z,t);out.y=mix(a.y,b.y,t)
      return out
   }
}
