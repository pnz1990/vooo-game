import { fbm, mix, smooth } from '../../src/math'
import { pathAt, useLandscape, type Landscape } from '../../src/world/land'
import {royal,royalPath,royalClear} from './royal'
import {windy,windClear,windPaint} from './highlands'
import {fallsClear,fallsGround,fallsPaint} from './cascade'
import {groveFloor,woodClear,woodPaint} from './canopy'
import { orchard } from './orchard'
import {cape,hedge} from './threshold'
import { fieldClear,fieldPaint,strawberry } from './fields'
import { hollow,hillPaint,hillRoad,cavern } from './hill'
import {areas} from '../game/route'
import {closest} from '../../src/gameplay/atlas'

// The southern bluff is shared with the look development scene. The
// meadow climb is graded across the trail so it cannot be skirted on foot.
function grade(x:number,n:number,h:number){
 if(n>43||n<0)return royal(x,n,windy(x,n,fallsGround(x,n,groveFloor(x,n,strawberry(x,n,hollow(x,n,h))))))
 const t=pathAt(n)
 const side=x-t.x
 const bank=smooth(5.8,11.1,side)*smooth(3,18,n)*smooth(43,36.2,n)
 const bluff=bank*(4.36+1.92*fbm(x*.21,n*.137))
 const spring=1.84*smooth(24.72,24.875,n)*(1-smooth(27.8,36.46,n))
 const crown=smooth(15.6,20.4,n)
 const pad=smooth(3.52,1.21,Math.hypot(x-15.7,n-28))
 const terrace=mix(h,6.24,pad)
 const bankTop=Math.max(h,terrace+bluff)
 return hollow(x,n,mix(h,bankTop+spring,crown*smooth(-1.21,1.07,x-t.lip)))
}
export function trace(x:number,n:number){
 if(n<41)return Math.abs(x-pathAt(n).x)
 return Math.min(...areas.slice(1).map(a=>closest(a.route,x,n)))
}
const valley:Landscape={
 sculpt:grade,
 woodland:orchard(),
 cape,bushes:hedge(),
 paint:(x,n,band)=>royalPath(x,n,windPaint(x,n,fallsPaint(x,n,woodPaint(x,n,fieldPaint(x,n,n>39&&n<72?hillPaint(x,n,band):band))))),
 open:(x,n)=>{
   if(n<41){
     if(n<3)return false
     const path=pathAt(n)
     return Math.abs(x-path.x)<path.half+1.16||Math.hypot(x-17.5,n-30)<4.94
   }
   if(fieldClear(x,n)||woodClear(x,n)||fallsClear(x,n)||windClear(x,n)||royalClear(x,n))return true
   if(n<69.44)return Math.abs(x-hillRoad(n))<3.68||Math.abs(x-cavern(n))<3.83
   return trace(x,n)<3.01
 },
 // Keep extra rows at each abrupt break. Elsewhere the coarse LOD can
 // carry long wavelength terrain without stretching stairs into ramps.
 crosslines:[[-310,6],[-72,1.5],[-23,.25],[-5,.103],[6,.183],[14,.23],[22,.212],[42,.26],[47.4,.146],[49.2,.246],[52.51,.103],[54.166,.07],[54.44,.22],[56.851,.071],[57.102,.132],[58,.248],[64.43,.117],[69.69,.213],[79,.236],[90,.294],[102,.526],[107,1.072],[116,1.8],[136,5.1],[311,0]],
 stations:[[-280,6],[-24,.87],[0,.14],[9,.233],[24.72,.068],[24.875,.21],[41,.221],[48.68,.174],[61.52,.152],[68.08,.204],[80.4,.236],[92,.251],[106,.32],[111,.244],[120,.196],[131.66,.23],[151,.31],[160.6,1.63],[256,0]]
}
export function gradeIsland(){useLandscape(valley)}
