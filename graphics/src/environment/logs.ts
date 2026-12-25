import * as T from 'three'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {V,TAU,mix,noise,smooth} from '../math'

// Hollow logs. They carry water across a path, or Vooo across a gorge.
export interface Hollow{
   radius?:number;thick?:number
   /** The opening along its side: from where to where (0 to 1), and half its
    * width as an angle. It looks down; `turn` says where to otherwise. */
   slot?:readonly [from:number,to:number,half:number]
   turn?:number;tone?:number;seed?:number
}
/** From one end to the other. A.y in the mask is moss, patchUV runs along it. */
export function hollowLog(b:Draft,from:V,to:V,{radius=.6,thick=.11,slot,turn=0,tone=0x7a5f55,seed=1}:Hollow={}){
   const way=new V().subVectors(to,from),long=way.length(),q=new T.Quaternion().setFromUnitVectors(new V(1,0,0),way.normalize()),cols=30,rows=Math.max(8,Math.round(long*3.2)),p=new V(),c=new T.Color(),ends:number[][]=[]
   const gap=(f:number)=>slot?slot[2]*smooth(slot[0]-.02,slot[0]+.03,f)*(1-smooth(slot[1]-.03,slot[1]+.02,f)):0
   for(const inner of [0,1]){
      const first=b.count
      for(let j=0;j<=rows;j++){
         const f=j/rows,g=gap(f)
         for(let i=0;i<=cols;i++){
            // Zero looks down; the seam lies in the opening.
            const a=mix(g,TAU-g,i/cols),n=i===cols&&!g?0:a,knob=1+.05*Math.sin(3*n+f*4+seed)+.07*(noise(Math.cos(n)*2+seed,f*long*.7+Math.sin(n)*2)-.5),end=1+.07*smooth(.06,0,Math.min(f,1-f)*long*.4),w=(radius-inner*thick)*knob*end,b_=a+turn
            const ragged=(f===0||f===1?1:0)*(noise(Math.cos(n)*3+seed*3,Math.sin(n)*3+f*7)-.5)*.34
            p.set(f*long+(f?ragged:-ragged),-Math.cos(b_)*w,Math.sin(b_)*w).applyQuaternion(q).add(from)
            const up=smooth(-.1,.85,-Math.cos(b_))*(inner?0:1)
            c.set(tone).multiplyScalar(inner?.46:.82+.32*noise(n*2+seed,f*long))
            b.point(p,c,i/cols*3,f*long,inner?mix(.35,.8,Math.pow(Math.abs(f*2-1),6)):1,up,seed*.173%1)
         }
      }
      b.join(first,cols,rows,!inner)
      ends.push([first,first+rows*(cols+1)])
   }
   // The two ends, and the lips of the opening.
   const [o,n]=ends
   const seam=(a:number,b0:number,step:number,many:number,flip:boolean)=>{for(let i=0;i<many;i++)b.quad(a+i*step,a+(i+1)*step,b0+(i+1)*step,b0+i*step,flip)}
   seam(o[0],n[0],1,cols,false);seam(o[1],n[1],1,cols,true)
   if(slot){seam(o[0],n[0],cols+1,rows,true);seam(o[0]+cols,n[0]+cols,cols+1,rows,false)}
}
/** A forked branch that holds one up. */
export function prop(b:Draft,foot:V,top:V,wide=.62,tone=0x8a6c58){
   const mid=foot.clone().lerp(top,.72),ink=new T.Color(tone),side=new V(wide,0,0)
   sweep(b,[ring(foot.clone().add(new V(0,-.6,0)),.15),ring(mid.clone().add(new V(.04,0,.03)),.115)],ink,{sides:9,divisions:8,length:1,ribs:(a,v)=>1+.07*Math.sin(3*a+v*5)})
   for(const e of [-1,1])sweep(b,[ring(mid.clone().add(new V(.04,-.08,.03)),.105),ring(mid.clone().lerp(top,.55).addScaledVector(side,e*.82),.085),ring(top.clone().addScaledVector(side,e*1.05).add(new V(0,.36,0)),.05)],ink,{sides:8,divisions:9,length:1})
}
