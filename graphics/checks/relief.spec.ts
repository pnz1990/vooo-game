// reads: world/stage/relief.ts
import {readFileSync,writeFileSync} from 'node:fs'
import {expect,it} from 'vitest'
import {clamp,fbm,mix,noise,smooth} from '../src/math'
import {ground,trackDistance} from '../src/world/land'
import {gradeIsland} from '../berry/stage/valley'
import {Directory as Berry} from '../berry/game/places'
import {inland} from '../berry/ui/chart'
import {Directory as Volcano} from '../volcano/game/places'
import {Directory as Cherry} from '../cherry/game/places'
import {Directory as Banana} from '../banana/game/places'
import {Directory as Cotton} from '../cotton/game/places'
import {Directory as Grape} from '../grape/game/places'
import {onBack} from '../grape/stage/hill'
import {ground as wild,lanes as ways} from '../grape/stage/land'
import {promontory} from '../volcano/stage/gardens'
import {lava,relief as mountain,raise,trodden} from '../volcano/stage/mountain'

// The islands on the world map are the islands themselves, seen from far
// away. This samples their ground into world/stage/relief.ts and makes sure
// that it still agrees with them. After changing the lie of the land run
//    RELIEF=write npx vitest run checks/relief.spec.ts
const file=new URL('../world/stage/relief.ts',import.meta.url)
const size=128
interface Lantern{id:string;area:number;at:{x:number;y:number;z:number}}
interface Plan{west:number;east:number;south:number;north:number;low:number;high:number;height:(x:number,n:number)=>number;kind:(x:number,n:number,y:number)=>number}
const lowest=(values:number[])=>values.reduce((a,b)=>Math.min(a,b))
function sample({west,east,south,north,low,high,height,kind}:Plan,lamps:Lantern[]){
   const y=new Uint8Array(size*size),k=new Uint8Array(size*size)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=mix(west,east,i/(size-1)),n=mix(south,north,j/(size-1)),h=height(x,n)
      y[i+j*size]=Math.round(255*clamp((h-low)/(high-low)));k[i+j*size]=kind(x,n,h)
   }
   return {west,east,south,north,low,high,size,height:Buffer.from(y).toString('base64'),kind:Buffer.from(k).toString('base64'),lamps:spots(lamps)}
}
const spots=(lamps:Lantern[])=>lamps.map(({id,at,area})=>[id,area,...[at.x,at.y,-at.z].map(v=>Math.round(v*100)/100)])
/** The jungle from above: the hill, and not the cave in it. */
const jungle=(x:number,n:number)=>Math.max(wild(x,n),onBack(x,n))
const lanterns=(book:{places:readonly (Lantern&{kind:string})[]})=>book.places.filter(o=>o.kind==='lantern')

it('keeps the little islands true to the big ones',()=>{
   gradeIsland()
   const berry=sample({west:-46,east:128,south:-26,north:156,low:-8,high:56,
      height:(x,n)=>{const bank=inland(x,n)+1.4*fbm(x*.09+3,n*.09,3);const y=Math.max(1.1,ground(x,-n)),beach=.5+.62*bank+.07*bank*bank
         return bank<0?-8*smooth(.3,-7,bank)+.4:mix(Math.min(y,beach),y,smooth(9,15,y))},
      kind:(x,n,y)=>y<.6?0:trackDistance(x,-n)<.25?1:2},lanterns(new Berry()))
   raise()
   const volcano=sample({west:-84,east:80,south:-92,north:176,low:-8,high:72,
      height:(x,n)=>{
         const bluff=n> -92&&n<13?promontory(x,n):-4,isle=bluff>2.4,y=isle?bluff:mountain(x,n)
         // The chart's own coast: the skirts of the mountain end a little way outside its roads.
         const shore=Math.hypot(x/66,(n-78)/91)+.17*fbm(x*.047+8,n*.043,3)+.035*noise(x*.31,n*.29)
         const rim=smooth(-84,-76,x+3*noise(n*.13,2))
         return isle?mix(-8,y,rim*smooth(-92,-87,n)):mix(y,-8,Math.max(smooth(.93,1.06,shore),smooth(-6,-16,n)))
      },
      kind:(x,n,y)=>y<.1?0:lava(x,n)>y-.05?3:trodden(x,n)<.25?1:n<13&&promontory(x,n)>2.4?2:4},lanterns(new Volcano()))
   // Grape Jungle ends where its forest does, in a coast of its own. 1 is trodden
   // ground, 2 meadow, 4 forest, 5 the hill in the lake.
   const grape=sample({west:-118,east:118,south:-118,north:118,low:-8,high:26,
      height:(x,n)=>{const r=Math.hypot(x,n)+5*fbm(x*.045+4,n*.045,3)+2*noise(x*.21,n*.21);return mix(jungle(x,n)+(r<80?0:1.5),-8,smooth(100,113,r))},
      kind:(x,n,y)=>{const r=Math.hypot(x,n);return y<.1?0:r<29?5:ways.at(x,n).distance<.3?1:jungle(x,n)>6?4:2}},lanterns(new Grape()))
   const plain=JSON.stringify({berry,volcano,cherry:{lamps:spots(lanterns(new Cherry()))},banana:{lamps:spots(lanterns(new Banana()))},grape,cotton:{lamps:spots(lanterns(new Cotton()))}})
   const text=`// Sampled from the ground of the islands by checks/relief.spec.ts. Do not edit.\nexport type Lamp=readonly [id:string,area:number,x:number,y:number,n:number]\nexport interface Relief{west:number;east:number;south:number;north:number;low:number;high:number;size:number;height:string;kind:string;lamps:readonly Lamp[]}\nexport const reliefs=${plain} as unknown as {berry:Relief;volcano:Relief;grape:Relief;cherry:{lamps:readonly Lamp[]};banana:{lamps:readonly Lamp[]};cotton:{lamps:readonly Lamp[]}}\n`
   if(process.env.RELIEF)writeFileSync(file,text)
   expect(readFileSync(file,'utf8')===text).toBe(true)
   for(const o of [berry,volcano,grape])expect(lowest(o.lamps.map(l=>l[3] as number))).toBeGreaterThan(0)
   expect(berry.lamps).toHaveLength(7)
},900_000)
