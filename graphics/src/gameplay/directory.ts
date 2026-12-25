import {V} from '../math'
import type {Good,Item,Point} from './atlas'
import type {Spot} from './quest'

/** Something with a name on an island. An island adds kinds and fields of its own. */
export interface Placed extends Spot{
   angle?:number
   /** What a signpost shows. See woodSign. */
   mark?:number
   needs?:readonly string[]
}
type Spare<P>=Partial<Omit<P,'id'|'kind'|'at'|'text'>>&{faces?:Point}
export type Knot=readonly [x:number,n:number,y?:number]

// Who and what stands where. The chart, the rules, the picture and the checks
// all read it from here.
export class Directory<P extends Placed,F=never>{
   readonly items:Item[]=[]
   readonly places:P[]=[]
   readonly foes:F[]=[]
   readonly named=new Map<string,P>()
   area=0
   constructor(readonly height:(x:number,n:number)=>number){}
   at(x:number,n:number,y=this.height(x,n)){return new V(x,y,-n)}
   get(id:string):P{
      const o=this.named.get(id)
      if(!o)throw new Error('Nothing here is called '+id)
      return o
   }
   put(id:string,kind:P['kind'],at:V,text='',more:Spare<P>={}):P{
      if(this.named.has(id))throw new Error('Two of them are called '+id)
      const {faces,...rest}=more,o={id,kind,at,text,area:this.area,...rest} as unknown as P
      if(faces)o.angle=Math.atan2(faces[0]-at.x,-faces[1]-at.z)
      this.places.push(o);this.named.set(id,o)
      return o
   }
   item(id:string,kind:Good,at:V,lift=.62,when?:string){this.items.push({id,kind,at:at.clone().setY(at.y+lift),area:this.area,...(when?{when}:{})})}
   /** Gems at even distances along a line. Without a height they lie on the land. */
   gems(id:string,line:readonly Knot[],count:number,lift=.62){
      const far=[0]
      for(let i=1;i<line.length;i++)far.push(far[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
      for(let k=0;k<count;k++){
         const d=count>1?far.at(-1)!*k/(count-1):0
         let i=1
         while(i<line.length-1&&far[i]<d)i++
         const a=line[i-1],b=line[i]??a,f=b===a||far[i]===far[i-1]?0:(d-far[i-1])/(far[i]-far[i-1])
         const x=a[0]+(b[0]-a[0])*f,n=a[1]+(b[1]-a[1])*f,y=a[2]===undefined||b[2]===undefined?this.height(x,n):a[2]+(b[2]-a[2])*f
         this.item(id+k,'gem',new V(x,y,-n),lift)
      }
   }
}
