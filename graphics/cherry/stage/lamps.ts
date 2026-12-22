import type {Lamp} from '../render/petal'
import {cap,isleOf} from './isles'
import {knot,poles as crooks,stepAt} from './canopy'
import {brinkLights,tablet} from './court'
import {court,lanternPoles} from './terraces'

// Every lantern that hangs, stands or glows. The same list builds the
// metalwork and the light that it sheds on the turf and the rock.
export interface Hung{x:number;y:number;n:number;size:number;chain:number;turn:number}
const hung=(x:number,y:number,n:number,size=1,chain=.7,turn=0):Hung=>({x,y,n,size,chain,turn})
export const hanging:Hung[]=[
   hung(-79.4,57.6,-24.6,1.15,1.7,.3),hung(-41.6,27.6,-77.6,1.1,2.1,.7),hung(-10.6,38.6,-37.2,1.1,1.3,.2),hung(9.6,33.1,-42.4,1.35,2.5,.9),
   hung(17.6,25.6,-89.4,1.15,1.6,.4),hung(23.7,41.4,-33.2,1.1,.6,.1),hung(-21.4,82.6,-3.6,1.7,5.2,.5),hung(33.6,80.8,-10,1.5,5,.2),
   hung(-1.8,38.9,-43.3,.62,.3,.6),hung(11,38.9,-43.3,.62,.3,.2),hung(61.8,29.6,-89.6,1.1,2.2,.3)
]
// Four little ones on a line between two poles, over the eastern stones.
export const line={a:[49.4,-25.2,65.6] as const,b:[56.6,-26.6,66] as const,count:4}
for(let i=0;i<line.count;i++){
   const f=(i+.8)/(line.count+.6),sag=.9*4*f*(1-f)
   hanging.push(hung(line.a[0]+(line.b[0]-line.a[0])*f,line.a[2]+(line.b[2]-line.a[2])*f-sag-.55,line.a[1]+(line.b[1]-line.a[1])*f,.55,.12,i))
}
export interface Post{x:number;n:number;y:number;turn:number}
const post=(id:string,x:number,n:number,turn:number):Post=>({x,n,y:cap(isleOf.get(id)!,x,n),turn})
export const posts:Post[]=[post('lamp',-54.6,-73.4,-.4),post('mill',50.6,-78.6,2.2),post('heart',-15.6,-26,.6),post('heart',19.6,-24.6,2.6)]
export const stoneLanterns:Post[]=[post('lamp',-51.4,-70.6,.3),post('root',-12.6,-73.6,.9),post('meadow',-9.6,-98.8,.2),post('pond',40.2,-52.8,.5),
   post('heart',-28.8,-3,.1),post('heart',-6.8,27.4,.7),post('heart',27.6,14,.4),post('west1',-43.4,-15.6,.2)]
// And up on the terraces, where they are built with everything else.
export const highLanterns:Post[]=[post('steps',54.2,51.4,.4),post('roost',71.6,88.8,.2),post('roost',83.6,84,.7),post('roost',95.8,96.6,.5),post('belfry',80.2,14.6,.3)]
// What the bunting on the mill isle is tied to.
export const poles=[{x:48.2,n:-72.6,tall:3.9},{x:52.5,n:-69.9,tall:4.2},{x:66.4,n:-71.6,tall:4.3}].map(o=>({...o,y:cap(isleOf.get('mill')!,o.x,o.n)}))
export const lamps:Lamp[]=[
   ...hanging.map(o=>({x:o.x,n:o.n,y:o.y,reach:5.5+4.5*o.size,power:9*o.size,ink:[1,.6,.24] as [number,number,number]})),
   ...posts.map(o=>({x:o.x+Math.sin(o.turn)*.8,n:o.n-Math.cos(o.turn)*.8,y:o.y+2.5,reach:10,power:13,ink:[1,.6,.24] as [number,number,number]})),
   ...[...stoneLanterns,...highLanterns].map(o=>({x:o.x,n:o.n,y:o.y+1.25,reach:7,power:7,ink:[1,.56,.22] as [number,number,number]})),
   // Up in the crown: poles along the boughs, and the stair with its gates.
   ...crooks.map(o=>({x:o.lamp.x,n:-o.lamp.z,y:o.lamp.y,reach:8,power:8,ink:[1,.6,.26] as [number,number,number]})),
   ...[.1,.23,.36,.49,.62,.75,.88].map(f=>{const p=stepAt(f,0,2);return {x:p.x,n:-p.z,y:p.y,reach:7,power:6.5,ink:[1,.52,.24] as [number,number,number]}}),
   {x:knot.x,n:knot.n,y:knot.floor+2.4,reach:6,power:7,ink:[1,.62,.28]},
   ...lanternPoles.map(o=>({x:o.x+Math.sin(o.turn)*.72,n:o.n-Math.cos(o.turn)*.72,y:o.y+2,reach:8,power:8,ink:[1,.6,.26] as [number,number,number]})),
   // The king's parasol is a lamp as well, as big as a house.
   {x:court.x,n:court.n,y:court.y+3.4,reach:17,power:22,ink:[1,.56,.4]},
   ...brinkLights.map(o=>({x:o.x-Math.cos(o.angle)*.6,n:o.n-Math.sin(o.angle)*.6,y:o.y+1.7,reach:7,power:6.5,ink:[1,.6,.26] as [number,number,number]})),
   {x:tablet.x+.4,n:tablet.n-.3,y:tablet.y+1.7,reach:5,power:3,ink:[.5,1,.8]},
   // The buds in the passage.
   {x:4.9,n:-28.2,y:39.3,reach:7,power:8,ink:[1,.55,.4]}
]
