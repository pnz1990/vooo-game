import * as T from 'three'
import {Draft} from '../art/mesh'
import {V,clamp,profile,fbm,smooth,mix,noise} from '../math'
import {home} from './layout'

// The game and the graphics laboratory have separate page roots. A game
// can specify local grading and planting easements before creating its valley.
export interface Landscape {
  // A complete surface can skip construction of the lake underneath.
  independent?:boolean
  sculpt:(x:number,north:number,under:number)=>number
  paint:(x:number,north:number,band:number)=>number
  open:(x:number,north:number)=>boolean
  stations?:number[][]
  crosslines?:number[][]
  woodland?:readonly [number,number,number,number,number?][]
  /** How much further north than elsewhere the southern bluff ends at x. Its noses are a little higher, too. */
  cape?:(x:number)=>number
  /** Bushes that are put down by hand: x, north, how wide, and how likely in bloom. */
  bushes?:readonly (readonly [number,number,number,number])[]
}
export let landform:Landscape|undefined
export function useLandscape(value?:Landscape){landform=value}

// Distance north, path centre, elevation, half width in plan and cliff lip.
// The clear margin is sculpted separately from the path to leave room for
// a promontory, two little coves, a slope to the water and the shelter.
const walk=[
 [-45,-14,12.3,1.7,-22],[-18,-6,11.2,1.25,-13],[-7,-3,10.5,1.05,-9],
 [-1,.28,10.44,.89,-4],[4,2.26,10.13,.78,-2.2],[5.6,2.57,9.69,.646,-1.34],[7,3.43,9.14,.62,-.45],
 [9,4.27,8.47,.609,.43],[11.44,5.52,7.78,.679,.58],[12.91,5.995,7.421,.855,.74],[14.1,6.08,7.19,.944,1.28],[16.1,5.79,6.957,.916,1.31],
 [17.8,5.867,6.83,.925,1.35],[20,6.79,6.45,1.01,1.83],[23.4,8.74,6.04,1.13,2.85],
 [26,11.24,5.92,1.14,4.36],[31,13.97,5.51,1.09,6.45],
 [36,18.95,4.85,1.32,8.61],[41,22.72,4.61,1.22,10.62],[45,25.17,4.35,1.26,14.17],
 [50.5,26.72,4.31,1.24,20.13],[55.8,30.78,4.05,1.51,23.76],
 [59,32.57,3.65,1.64,23.45],[64,33.34,3.36,1.44,24.67],[67.5,36.12,3.44,1.93,26.4],
 [73,42.91,3.67,2.4,30.68],[78,46.2,3.14,2.,36.73],[83,49.4,2.04,1.47,43.6],
 [92,65,1.42,1.4,56],[102,82,3.7,2.9,74],[150,124,6,2,113],[200,122,12,2,118]
]
export function pathAt(d:number){
 return {x:profile(walk,d,1,1),y:profile(walk,d,2,1),half:profile(walk,d,3),lip:profile(walk,d,4,.98)}
}
export function track(d:number){
  const a=pathAt(d)
  return new V(a.x,a.y,-d)
}
export function trackDistance(x:number,z:number){
 if(landform?.independent)return landform.paint(x,-z,0)
 const a=pathAt(-z)
 const band=Math.abs(x-a.x)-a.half
 return landform?landform.paint(x,-z,band):band
}

export function ground(x:number,z:number){
 if(landform?.independent)return landform.sculpt(x,-z,0)
 const d=-z
 const path=pathAt(d)
 const broad=fbm(x*.125,d*.123,3)
 const chip=fbm(x*.697,d*.714,3)
 const heft=smooth(.27,1.05,Math.hypot(x-home.x,z-home.z))
 const road=Math.abs(x-path.x)-path.half
 const distance=Math.max(0,road)
 const crest=path.lip+.61*broad+.17*chip
 const lip=x-crest
 const rise=smooth(0,1,clamp(distance*.22))
 const cliff=path.y-(Math.max(.0,-lip)*2.86+1.62*(1-smooth(-.8,.59,lip)))
 const terrace=cliff+.137*chip+.372*broad+rise*(1.12*broad+smooth(.5,12,x-path.x)*1.95)
 const trail=mix(path.y+chip*.043,terrace,smooth(-.12,1.14,road))
 const cape=landform?.cape?.(x)??0,crown=home.y+.3*cape
 const headland=crown+.064*chip+.104*broad-Math.max(0,d-cape-(4.714+.066*broad+.07*smooth(-2,1,x)))*(1.21+.33*smooth(6,9,d-cape))
 const down= Math.min(headland,home.y-Math.max(0,x-1.5)*.89)
 // Behind the start it goes over into a meadow with hillocks, without a step.
 const back=smooth(0,3.4,-d)
 let front=d<0?mix(crown,home.y,back)+mix(.104,.86,back)*broad+mix(.064,.34,back)*chip+back*Math.sin(z*.25)*.6:down
 front-=2.3*smooth(.7,4.3,x)+.65*smooth(6,11,d)
 if(d<3)front=mix(home.y+.048*chip,front,Math.max(smooth(.4,3,3-d),smooth(-4,-6.5,x)))
 const shoulder=1-smooth(-.76,.43,lip)
 let y=mix(trail,Math.max(front,trail),shoulder)
 if(d<5.5)y=Math.max(front,trail)
 y=mix(home.y+.007*chip,y,heft)
 const radius=Math.hypot(x, .782*(z+82))
 const far=-14+fbm(x*.027,z*.023,4)*7+.57*broad+Math.max(0,radius-92-3.6*broad)*.43
 const quarry=-11.6+3.1*fbm((x+56)*.042,z*.041)+1.93*broad+.46*chip
 const outer=Math.min(4.95+fbm(x*.023,d*.023)*5.37,far)-smooth(109,124,radius)*12
 // A shallow glacial apron under the headland, with a channel opening
 // east into deep water. Keep the sand continuous below the shoreline.
 const shelf=Math.hypot((x+14.36+.66*broad)/9,(d-16)/11.4)
 const sandy=-.42-.44*shelf+chip*.221+broad*.289
 const cove=sandy-11.28*smooth(.771,1.55,shelf)+1.43*smooth(-15.23,-21.65,x)*smooth(1.16,.58,shelf)
 const under=Math.max(y,quarry,outer,cove)
 return landform?landform.sculpt(x,d,under):under
}
export function normalAt(x:number,z:number,r=.06){
 return new V(ground(x-r,z)-ground(x+r,z),r*2,ground(x,z-r)-ground(x,z+r)).normalize()
}

function sequence(anchors:number[][]){
 const axis:number[]=[]
 for(let j=0;j<anchors.length-1;j++){
    const [a,spacing]=anchors[j],b=anchors[j+1][0]
    const count=Math.ceil((b-a)/spacing)
    for(let i=0;i<count;i++)axis.push(mix(a,b,i/count))
 }
 axis.push(anchors.at(-1)![0])
 return axis
}

export function earth(mat:T.Material){
 const group=new T.Group()
 group.name='Terrace and lake bed'
 const row=sequence(landform?.crosslines??[[-310,6],[-72,1.5],[-23,.25],[-5,.103],[6,.156],[14,.26],[32,.56],[67,1.57],[136,5.1],[311,0]])
 const lines=sequence(landform?.stations??[[-280,6],[-24,.87],[0,.14],[9,.233],[29,.57],[80,1.5],[128,3],[256,0]])
 const soil=new T.Color(0x879442)
 // Camera frusta and the reflection plane cull these tiles independently.
 const step=57
 for(let j=0;j<lines.length-1;j+=step)for(let i=0;i<row.length-1;i+=step){
   const b=new Draft(),w=Math.min(step,row.length-i-1),h=Math.min(step,lines.length-j-1)
   for(let k=0;k<=h;k++)for(let l=0;l<=w;l++){
     const d=lines[j+k],x=row[i+l]
     const y=ground(x,-d)
     const band=trackDistance(x,-d)
     const field=noise(x*.478+10,d*.39)
     b.point(new V(x,y,-d),soil,band,landform&&(d<129&&x>=39||d>116&&d<163&&x> -20&&x<50||x> -27&&x<20&&d>69&&d<133)?Math.min(71,d):d,1,field,noise(x*.037,d*.07))
   }
   b.drape(w,h)
   const terrain=b.mesh(mat,'Shore '+i+'/'+j)
   terrain.geometry.computeBoundingBox()
   group.add(terrain)
 }
 return group
}
