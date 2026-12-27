import * as T from 'three'
import {Mason} from '../../src/environment/masonry'
import {Waterfall} from '../../src/environment/waterfall'
import {Site} from '../../src/gameplay/site'
import {Terrain} from '../../src/gameplay/terrain'
import type {Fields} from '../../src/render/field'
import {V} from '../../src/math'
import {Heave} from '../../src/render/heave'
import {Directory,surface,type Floor,type Place,type Roamer} from '../game/places'
import {sward} from '../../src/art/sward'
import {hideGrowth,roused} from '../render/hide'
import {floorGrowth,floorOf} from '../render/paints'
import {ruinOf} from '../../src/render/wildwood'
import {bays,causeway,relics,vineyard} from './crossing'
import {crossing,flora,shadeAt,type Flora} from './flora'
import {crest,hill,standing,type Hill} from './hill'
import {beyond,lanes,relief} from './land'
import {village_} from './village'

/** The falls in the west. Behind them is a ledge one can stand on. */
export const lantern=new Waterfall({name:'Lantern Falls',sill:[-84.7,13.1,.9],width:6.6,launch:[0,3.1],upstream:[.2,2.6],yaw:Math.PI/2,inletSeconds:4,seed:77,backlit:true})
export interface Isle{site:Site<Place,Roamer>;floor:Floor;land:T.Group;hill:Hill;flora:Flora;
   /** The hill, with all that stands on it, when it gets up. And the bed of the lake under it, which stays behind. */
   heave:Heave;bed:Heave}
/** What lies on her, seen from above: the hill in the lake and the foot of its stairs. */
const onHer='dot(P.xz/vec2(28.6,20.2),P.xz/vec2(28.6,20.2))<1.||abs(P.x)<3.3&&P.z>14.&&P.z<21.8',her=new T.Box3(new V(-28.6,-6,-20.2),new V(28.6,60,21.8))
// The whole island, put up from nothing. Whoever wants to look at it hands it
// to a stage, and whoever only wants to know whether one can walk there does
// without.
export function island(u:Fields):Isle{
   const book=new Directory(),site=new Site<Place,Roamer>(u,book)
   const land=relief.mesh(floorOf(u),(x,n,_y,out)=>{out.u=Math.min(9,lanes.at(x,n).distance);out.v=shadeAt(x,n);out.mask=[1,0,.5]},'Ground')
   const mount=hill(u),plants=flora(u),stone=ruinOf(u,.45),mason=new Mason(31,[0x857c92,0x928799,0x776d86,0x8d8496])
   causeway(mason);relics(mason);vineyard(mason)
   // His feet ask the two reliefs, not their triangles.
   site.set(mount.solid,m=>!m.name.startsWith('Back'))
   site.show(mount.light);site.show(mount.crown)
   site.set(mason.mesh(stone,'Old stones'));site.set(crossing(u))
   site.set(plants.wood,m=>m.name.startsWith('Giant '));site.set(plants.rocks)
   const homes=village_(u);site.set(homes.solid);site.show(homes.light)
   for(const g of [plants.crowns,plants.low,plants.grass,plants.water])site.show(g)
   const floor=new Terrain<Place>(book,{at:surface},site.matter,{beyond:(x,n,y)=>standing.up?0:beyond(x,n,y)})
   plants.grass.add(sward(u,{ground:land.children as T.Mesh[],growth:floorGrowth,high:.22,lying:site.matter,keep:(_x,y,_z,way)=>y>.3&&way>-.2}))
   const back:T.Mesh[]=[];mount.solid.traverse(o=>{if(o instanceof T.Mesh&&o.name.startsWith('Back '))back.push(o)})
   plants.grass.add(sward(u,{ground:back,growth:hideGrowth,wants:'uniform float roused;',uniforms:{roused},high:.20,lying:site.matter,keep:(_x,y,_z,way)=>y>.3&&way>0}))
   // Nobody walks through a vine.
   for(const o of bays)for(let i=-3;i<=3;i++)floor.add({x:o.x+Math.cos(o.yaw)*i*.36,z:-o.n-Math.sin(o.yaw)*i*.36,radius:.17,bottom:o.y-.3,top:o.y+1.85,smallProp:true})
   // Nor through the tree on the roof of the temple.
   floor.add({x:0,z:-.5,radius:.62,bottom:crest.y+8.6,top:crest.y+16})
   return {site,floor,land,hill:mount,flora:plants,heave:new Heave(onHer,her),bed:new Heave(onHer,her)}
}
