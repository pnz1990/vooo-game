import {Course,sample} from '../environment/course'
import {V,clamp} from '../math'

interface End{at:V;into:Course;from:number;way:number}
export interface RouteSettings{
   /** Lateral and vertical capture limits in metres. */
   width?:number
   height?:number
   /** Maximum gap between two traversable path ends. */
   gap?:number
   lookAhead?:number
   open?:(path:Course)=>boolean
}

// A path can cross itself, be followed in reverse, have a locked bridge
// at the end, or have another path one storey above it. This query always
// starts from the player's height and current heading.
export class CameraRoutes{
   private readonly ends:End[]
   private readonly probe=sample()
   private readonly before=new V()
   private readonly after=new V()
   private readonly end=new V()
   constructor(private readonly roads:readonly Course[],private readonly options:RouteSettings={}){
      this.ends=roads.flatMap(road=>[[0,1],[road.length,-1]].map(([from,way])=>({at:road.at(from),into:road,from,way})))
   }
   ahead(p:V,heading:number,out:V){
      const {x,y}=p,n=-p.z,{width=3.3,height=2.6,gap=4.4,lookAhead=3.1,open}=this.options
      let near=width,road:Course|undefined,station=0
      for(const c of this.roads){
         const s=c.near(x,n,this.probe)
         if(s.distance<near&&Math.abs(s.y-y)<height&&(!open||open(c))){
            near=s.distance;road=c;station=s.station
         }
      }
      if(!road)return
      const a=road.at(station-.3,0,this.before),b=road.at(station+.3,0,this.after)
      const si=Math.sin(heading),co=Math.cos(heading)
      const way=si*(b.x-a.x)-co*(b.z-a.z)<0?-1:1
      const at=station+way*lookAhead
      if(at>=0&&at<=road.length)return road.at(at,0,out)
      const end=road.at(at<0?0:road.length,0,this.end),left=at<0?-at:at-road.length
      let best=gap,next:End|undefined
      for(const e of this.ends){
         const d=e.at.distanceTo(end)
         if(e.into===road||d>=best||(open&&!open(e.into)))continue
         e.into.at(e.from+e.way*2.6,0,out)
         if(si*(out.x-x)-co*(out.z+n)<.4)continue
         best=d;next=e
      }
      if(!next)return
      return next.into.at(clamp(next.from+next.way*Math.max(.6,left-best*.5),0,next.into.length),0,out)
   }
}
