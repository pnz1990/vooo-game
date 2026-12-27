import * as T from 'three'
import {sward} from '../../src/art/sward'
import {humusGrowth,lawnGrowth} from '../../src/render/soils'
import {V,clamp} from '../../src/math'
import {Solids} from '../../src/gameplay/solids'
import {stretch} from '../../src/render/visibility'
import {STILL} from '../../src/render/shadow'
import {carpetHalf,offCarpet,onBall,throne} from '../stage/court'
import type {Directory} from '../game/places'
import {caps} from '../stage/caps'
import {cavern} from '../stage/cavern'
import {crags,roots} from '../stage/crag'
import {flags,halls,lanterns,windmill} from '../stage/crafts'
import {elder} from '../stage/elder'
import {falls} from '../stage/falls'
import {firm} from '../stage/firm'
import {heart,isles,mouth,streams,vestibule} from '../stage/isles'
import {hollow as gateway} from '../stage/hollow'
import {hollow} from '../stage/hollows'
import {sakuras,type Ghost} from '../stage/sakura'
import {rubble,shrubs,turfs} from '../stage/turf'
import {aerie} from '../stage/aerie'
import {arbour} from '../stage/arbour'
import {awakening} from '../stage/awakening'
import {ballroom} from '../stage/ballroom'
import {bower} from '../stage/bower'
import {aloft,crown,floorY,gaps,gullet,hollow as shaft,inGap,bark as barkAt,reachOf,seat} from '../stage/heartwood'
import {nave} from '../stage/nave'
import {porch} from '../stage/porch'
import {undergrowth} from '../stage/undergrowth'
import {verges} from '../stage/verge'
import {ways} from '../stage/ways'
import {winds} from '../stage/winds'
import {afar,daylight,distance,dusk} from './daylight'
import {cranes,drift,type Current} from '../../src/render/currents'
import {gusts} from './gusts'
import {pool,poolSurface} from './pool'
import {openWater} from './mere'
import {islets} from './props'
import {skyRocks} from '../stage/aloft'
import type {Heaven} from './heaven'
import {Ledge} from './ledge'

// Both ends of the passage. What lies beyond is only drawn while the lens can
// look through one and the other.
interface End{n:number;x:number;wide:number;low:number;high:number}
const outer:End={n:mouth.n-.5,x:mouth.x,wide:mouth.wide+.5,low:mouth.y-.3,high:mouth.y+mouth.high+.6},inner:End={n:vestibule.to,x:vestibule.x,wide:vestibule.wide+.3,low:vestibule.y-.3,high:vestibule.y+vestibule.high+.3}
const frustum=new T.Frustum(),view=new T.Matrix4(),door=new T.Box3()
function peep(eye:V,near:End,far:End){
   const n=-eye.z,k=(far.n-n)/(near.n-n),on=(q:number,e:number)=>e+(q-e)*k
   if(!(k>1))return true
   return on(near.x-near.wide,eye.x)<far.x+far.wide&&on(near.x+near.wide,eye.x)>far.x-far.wide&&on(near.low,eye.y)<far.high&&on(near.high,eye.y)>far.low
}

const within=(p:V)=>hollow(p.x,-p.z,p.y)
// The wall of the trunk begins at its nominal hollow. Its bark is grooved, up
// to half a metre deeper than its nominal line: a lens that hangs in a groove
// is outside. So the border lies in the middle of the wood.
export const amid=.45
const a0=new V(),b0=new V()
// The heart is no lid: there are halls and stairs in it.
const ledges=isles.filter(s=>!s.far&&s!==heart).map(s=>new Ledge(s))
// What one can see through an opening from where the lens is: four planes
// through its frame, and everything behind it.
class Keyhole{
   readonly view=new T.Frustum()
   readonly amid:V
   constructor(readonly corners:V[],readonly out:V){this.amid=corners.reduce((s,c)=>s.add(c),new V()).multiplyScalar(1/corners.length)}
   // Is it in the picture, and does one look out of it?
   shows(eye:V){return a0.subVectors(this.amid,eye).dot(this.out)>-.4&&frustum.intersectsBox(door.setFromPoints(this.corners).expandByScalar(.2))}
   turn(eye:V){
      const {corners,view,amid,out}=this
      corners.forEach((c,i)=>{
         a0.subVectors(c,eye);b0.subVectors(corners[(i+1)%4],eye)
         const p=view.planes[i]
         // Right in the frame there is no saying what is hidden by it.
         if(a0.cross(b0).lengthSq()<.04){p.normal.copy(out);p.constant=1e4;return}
         p.setFromNormalAndCoplanarPoint(a0.normalize(),eye)
         if(p.distanceToPoint(amid)<0)p.negate()
      })
      for(const i of [4,5])view.planes[i].setFromNormalAndCoplanarPoint(out,amid).translate(b0.copy(out).multiplyScalar(-1))
      return view
   }
}
const gateway_=new Keyhole([[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>new V(outer.x+x*outer.wide,y<0?outer.low:outer.high,-outer.n)),new V(0,0,1))
// The ways out of the trunk, the last one through its crown.
const holes=[...gaps.map(o=>{const r=barkAt(o.deg,o.y)+.1,c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>inGap(o,x*(o.half+.1),r,o.y+y*(o.tall+.1)));return new Keyhole(c,inGap(o,0,r+1,o.y).sub(inGap(o,0,r,o.y)))}),
   new Keyhole([45,135,225,315].map(d=>seat(d,crown.r*1.45,crown.y+.4)),new V(0,1,0))]
// Everything in Cherry Sky that would be there without Vooo.
export class Realm{
   // What a shoulder meets, and what only the lens has to mind.
   readonly solids:Solids
   readonly veil:Solids
   // The wind over the isles, and what stirs in the hall.
   readonly air:ReturnType<typeof drift>
   readonly breath:ReturnType<typeof drift>
   readonly hall:T.Group
   readonly trunk:T.Group
   // Which openings of the trunk are open: door, three windows, crown.
   readonly ajar=[false,false,false,false,false]
   readonly water:T.Group
   readonly bloom:T.Mesh
   readonly ghosts:readonly Ghost[]
   // The isles, the tree and all that grows under the open sky.
   readonly open=new T.Group()
   private dusk=dusk()
   private glare:T.Mesh
   private far:T.Mesh
   private dawn=new V()
   private sails:T.Object3D
   // An isle hides its own rock, unless a stream has cut a notch into its brink.
   private readonly sights:{mesh:T.Mesh;box:T.Box3;floor?:Ledge}[]=[]
   private holes?:readonly T.Frustum[]
   private above:readonly Ledge[]=[]
   constructor(readonly g:Heaven,book:Directory){
      const {u,scene,shades,visibility}=g
      const tops=caps(u),rocks=crags(u),limbs=roots(u),mill=windmill(u,shades),pavilions=halls(u,shades),stones=rubble(u,shades),gate=gateway(u,shades),roads=ways(u,shades)
      this.open.name='Under the sky'
      scene.add(this.open)
      for(const o of [tops,rocks,limbs]){this.open.add(o);shades.register(o,STILL)}
      const tree=elder(u,shades),grove=sakuras(u,shades)
      this.ghosts=grove.userData.ghosts as Ghost[]
      // Room for feet, props and gems.
      const taken=(x:number,n:number,r:number)=>onBall(x,n,-.62-r*.5)||offCarpet(x,n)<carpetHalf+.1+r||Math.hypot(x-throne.x,n-throne.n)<1.25+r||book.places.some(o=>!o.hung&&Math.hypot(x-o.at.x,n+o.at.z)<r+(o.kind==='stall'?1.02:o.kind==='breeze'?1.25:o.kind==='chest'?.8:.5))||
         book.places.some(o=>!!o.hung?.crook&&Math.hypot(x-o.hung.from.x,n+o.hung.from.z)<r+.7)
      const loose=book.slabs.filter(s=>s.kind==='stone').map(s=>({at:new V(s.x,s.y,-s.n),w:s.w+.06,d:s.d+.06,deep:1.6+s.w*1.3}))
      const lawn=turfs(u,taken),brink=verges(u,loose),bushes=shrubs(u,shades),dress=[lanterns(u,shades),flags(u,shades),bushes]
      // Loose stones hang in the air wherever a leap needs one.
      const floes=islets(u,loose)
      floes.name='Floating stones'
      shades.register(floes,STILL)
      // They circle in front of the crown, clear of the tree.
      const flocks=cranes(u,[{at:new V(-20,90,99),r:35,count:7,speed:.092},{at:new V(66,74,96),r:30,count:5,speed:-.085}])
      const porches=porch(u,shades),fair=arbour(u,shades),within_=bower(u),high=aerie(u,shades),hall_=ballroom(u,shades)
      this.open.add(tree,grove,falls(u),mill,pavilions,stones,roads,lawn,brink,floes,flocks,porches,fair,within_,high,hall_,skyRocks(u),...dress)
      scene.add(gate)
      visibility.register(grove,lawn,brink,porches,fair,within_,high,hall_)
      // Its flowers are far too many to be asked one by one.
      const wood=new T.Group();wood.name='Wood of the great tree';wood.add(...tree.children.filter(o=>o.userData.viewDistance));tree.add(wood);visibility.register(wood)
      this.hall=cavern(u)
      const green=undergrowth(u)
      this.water=pool(u)
      this.bloom=awakening(u,this.hall)
      this.hall.add(this.water,green,this.bloom)
      visibility.register(green)
      scene.add(this.hall)
      const streams:Current[]=book.places.filter(o=>o.line).map(o=>({id:o.id,line:o.line!,wide:2.6,petals:o.asks?420:3000,strokes:o.asks?5:15,ribbons:o.asks?3:12,core:.55,turns:o.asks?3:6,speed:.05,thick:.03,span:.085}))
      const low=(o:Current)=>within(o.line[0])
      this.air=drift(u,[...winds,...streams.filter(o=>!low(o)),...gusts])
      this.breath=drift(u,streams.filter(low),{far:0})
      this.open.add(this.air.root)
      this.hall.add(this.breath.root)
      this.trunk=nave(u);this.trunk.traverse(o=>{if(o.name==='Sprouts')visibility.register(o)})
      scene.add(this.trunk)
      this.glare=daylight(u);this.far=distance(u)
      scene.add(this.dusk,this.glare,this.far)
      this.sails=mill.userData.turn as T.Object3D
      this.solids=firm(u,{crags:rocks,halls:pavilions,mill,stones,gate,ways:roads,hall:this.hall,green,sprouts:this.trunk,shrubs:bushes,fair,grove,tree,high,porches,terraces:hall_})
      this.open.add(sward(u,{ground:tops.children.filter((m):m is T.Mesh=>m.name.startsWith('Cap ')&&!m.userData.noShade),growth:lawnGrowth,high:.24,
         lying:this.solids,keep:(x,_y,z,_way,rim,_petals,flat)=>rim>.03&&Math.abs(flat)<.12&&!taken(x,-z,.02)}))
      this.hall.add(sward(u,{ground:['Hall floor','Shelves'].map(n=>this.hall.getObjectByName(n) as T.Mesh),growth:humusGrowth,high:.17,lying:this.solids,keep:(_x,_y,_z,_way,rim,_petals,flat)=>rim>.03&&Math.abs(flat)<.12}))
      const near=new T.Group()
      near.add(...rocks.children.filter(m=>!m.userData.noShade).map(m=>m.clone()),...tops.children.filter(m=>!m.userData.noClip).map(m=>m.clone()))
      this.veil=new Solids(near)
      this.veil.add(floes)
      for(const name of ['Planks','Living roots','Stone steps']){
         const m=roads.getObjectByName(name) as T.Mesh,twin=new T.Mesh(m.geometry)
         twin.name=name
         this.veil.add(twin)
      }
      const passage=gate.getObjectByName('Passage') as T.Mesh
      this.veil.add(new T.Mesh(passage.geometry))
      // The blocks of the wall jut out further than a shoulder would like.
      this.veil.add(new T.Mesh((this.hall.getObjectByName('Hall blocks') as T.Mesh).geometry))
      this.survey()
   }
   // Everything built here with a close box round it. Whoever joins the sky
   // later on walks, flies or hops about in it, and is always drawn.
   private survey(){
      this.open.updateWorldMatrix(true,true)
      this.open.traverse(o=>{
         if(!(o instanceof T.Mesh)||!(o.layers.mask&1))return
         const box=new T.Box3()
         if(o instanceof T.InstancedMesh&&o.userData.stand)stretch(o,box)
         else{
            // Whatever moves by itself is always drawn as well.
            if(!o.frustumCulled||o instanceof T.InstancedMesh)return
            if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
            if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
            let turns=false
            o.traverseAncestors((q:T.Object3D)=>{turns||=q===this.sails})
            if(turns)new T.Sphere().copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld).getBoundingBox(box)
            else{
               // The box round a dome is mostly air, and so is the one round a
               // root. What sprawls is drawn cell by cell.
               const wide=box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getSize(a0).length()
               if(wide>22&&(o.geometry.index?.count??0)>15000)this.g.visibility.cut(o,clamp(wide/12,4,9),.6)
            }
         }
         this.sights.push({mesh:o,box:box.expandByScalar(.6),floor:ledges.find(l=>o.name==='Crag '+l.s.id&&!streams.some(s=>s.isle===l.s.id))})
      })
   }
   // Left out of the picture, though not out of the shadow maps, which have
   // layers of their own, is what lies beside it, what hangs under the ground
   // one stands on and, seen from below, where the world is a hole of light,
   // whatever does not stand behind that hole.
   private covers(b:T.Box3){
      return !!this.holes&&!this.holes.some(o=>o.intersectsBox(b))||this.under(b)
   }
   private under(b:T.Box3){
      for(const o of this.above)if(o.hides(this.g.camera.position,b))return true
      return false
   }
   private peek(eye?:V,through:readonly Keyhole[]=[]){
      const at=this.g.camera.position
      this.holes=eye&&through.map(o=>o.turn(eye));this.above=ledges.filter(o=>o.under(at))
      for(const {mesh,box,floor} of this.sights)if(frustum.intersectsBox(box)&&!this.covers(box)&&!floor?.beneath(at))mesh.layers.enable(0);else mesh.layers.disable(0)
   }
   // Is this side of the gate in sight at all?
   // The waters look into the finished picture. Once everything knows what light
   // it stands in, they come in.
   flood(){
      const {mere}=this.g,hall=()=>this.hall.visible
      for(const g of openWater())mere.lay(g,false,()=>this.open.visible)
      mere.lay(poolSurface(),true,hall,this.water.userData.wake)
   }
   shows(at:V){return within(at)?this.hall.visible:shaft(at.x,-at.z,at.y)?this.trunk.visible:this.open.visible}
   // What can be seen from where the lens is. True if the sky is in sight.
   look(ajar:boolean){
      const {camera}=this.g,eye=camera.position,n=-eye.z
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      const shows=(e:End)=>{door.min.set(e.x-e.wide,e.low,-e.n-.4);door.max.set(e.x+e.wide,e.high,-e.n+.4);return frustum.intersectsBox(door)}
      const height=eye.y,r=reachOf(eye.x,n,Math.min(height,crown.y))
      // In the chimney, with the deck over it: both sides are in sight.
      if(this.ajar[4]&&height>crown.y-.2&&height<aloft.y+.4&&Math.hypot(eye.x-aloft.x,n-aloft.n)<gullet(height)+.3){
         this.trunk.visible=true
         this.hall.visible=this.dusk.visible=this.glare.visible=this.far.visible=false
         this.wakeSun(true);this.g.descend('trunk');this.peek()
         return this.open.visible=true
      }
      if(height>floorY-1.4&&height<crown.y+9&&(shaft(eye.x,n,Math.min(height,crown.y),height>crown.y?-3:amid)||holes.some((o,i)=>i<4&&this.ajar[i]&&a0.subVectors(eye,o.amid).lengthSq()<6&&a0.dot(o.out)<0))){
         // In the trunk. The sky is what one sees through its openings.
         const out=holes.filter((o,i)=>this.ajar[i]&&o.shows(eye)),sky=out.length>0
         this.trunk.visible=true
         this.hall.visible=this.dusk.visible=this.glare.visible=this.far.visible=false
         this.wakeSun(sky)
         this.g.descend('trunk')
         this.peek(sky?eye:undefined,out)
         return this.open.visible=sky
      }
      // From outside one looks in where something is open, if it is close.
      const close_=height>floorY-4&&height<crown.y+14&&r<34
      this.trunk.visible=close_&&holes.some((o,i)=>this.ajar[i]&&eye.distanceToSquared(o.amid)<(i<4?26:22)**2&&a0.subVectors(eye,o.amid).dot(o.out)>-.5&&frustum.intersectsBox(door.setFromPoints(o.corners)))
      const beside=close_&&(height>62&&r<19||this.ajar[0]&&eye.distanceToSquared(holes[0].amid)<18*18)
      const under=n>outer.n&&eye.y<43&&eye.y>22&&(n<inner.n?Math.abs(eye.x-vestibule.x)<vestibule.wide+1.4:Math.hypot(eye.x,n)<23.4)
      const deep=under&&n>=inner.n
      const seen=!under||(deep?peep(eye,inner,outer)&&shows(inner):shows(outer)),away=deep?Math.hypot(eye.x-inner.x,n-inner.n):0
      const sky=seen&&away<afar.to
      const close=n<=outer.n&&eye.distanceToSquared(this.dusk.position)<70*70
      const hall=under||ajar&&close&&peep(eye,outer,inner)&&shows(outer)
      this.hall.visible=hall
      this.dusk.visible=!hall&&!under
      this.glare.visible=under&&seen
      this.far.visible=under&&seen&&away>afar.from
      this.wakeSun(sky)
      // Whoever looks in through the open gate sees the light change, too.
      this.g.descend(beside?'trunk':under||ajar&&eye.distanceToSquared(this.dusk.position)<96*96?'hall':'open')
      this.peek(under&&sky?eye:undefined,[gateway_])
      return this.open.visible=sky
   }
   private wakeSun(sky:boolean){
      const key=this.g.u.keyLight.value as V
      // The sun has moved on while nobody was looking.
      if(sky&&!this.open.visible&&this.dawn.distanceToSquared(key)>.006)this.g.shades.dirty()
      if(sky)this.dawn.copy(key)
   }
   render(t:number,eye:V){
      const {wind}=this.g.state
      this.air.step(eye,t,wind);this.breath.step(eye,t,wind)
      this.sails.rotation.z=-t*(.22+wind*1.7)
   }
}

