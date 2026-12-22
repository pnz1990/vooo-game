import * as T from 'three'
import {V} from '../../src/math'
import {Solids} from '../../src/world/solids'
import {STILL} from '../../src/render/shadow'
import type {Directory} from '../game/places'
import {caps} from '../stage/caps'
import {cavern} from '../stage/cavern'
import {crags,roots} from '../stage/crag'
import {flags,halls,lanterns,windmill} from '../stage/crafts'
import {elder} from '../stage/elder'
import {falls} from '../stage/falls'
import {firm} from '../stage/firm'
import {mouth,vestibule} from '../stage/isles'
import {hollow as gateway} from '../stage/hollow'
import {hollow} from '../stage/hollows'
import {sakuras} from '../stage/sakura'
import {rubble,shrubs,turfs} from '../stage/turf'
import {awakening} from '../stage/awakening'
import {aside,undergrowth} from '../stage/undergrowth'
import {verges} from '../stage/verge'
import {ways} from '../stage/ways'
import {winds} from '../stage/winds'
import {afar,daylight,distance,dusk} from './daylight'
import {cranes,drift,type Current} from './drift'
import {pool} from './pool'
import {islets} from './props'
import type {Heaven} from './heaven'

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
// What one can see through the gate from where the lens is: four planes
// through its frame, and everything behind it.
const keyhole=new T.Frustum(),corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>new V(outer.x+x*outer.wide,y<0?outer.low:outer.high,-outer.n)),a0=new V(),b0=new V(),amid=new V(outer.x,(outer.low+outer.high)/2,-outer.n)
function keep(eye:V){
   corners.forEach((c,i)=>{
      a0.subVectors(c,eye);b0.subVectors(corners[(i+1)%4],eye)
      const p=keyhole.planes[i]
      p.setFromNormalAndCoplanarPoint(a0.cross(b0).normalize(),eye)
      if(p.distanceToPoint(amid)<0)p.negate()
   })
   for(const i of [4,5]){keyhole.planes[i].normal.set(0,0,1);keyhole.planes[i].constant=outer.n+1}
}
// Everything in Cherry Sky that would be there without Vooo.
export class Realm{
   // What a shoulder meets, and what only the lens has to mind.
   readonly solids:Solids
   readonly veil:Solids
   // The wind over the isles, and what stirs in the hall.
   readonly air:ReturnType<typeof drift>
   readonly breath:ReturnType<typeof drift>
   readonly hall:T.Group
   readonly water:T.Group
   readonly bloom:T.Mesh
   // The isles, the tree and all that grows under the open sky.
   readonly open=new T.Group()
   private dusk=dusk()
   private glare:T.Mesh
   private far:T.Mesh
   private dawn=new V()
   private sails:T.Object3D
   private outside?:{mesh:T.Mesh;box:T.Box3}[]
   private narrow=false
   constructor(readonly g:Heaven,book:Directory){
      const {u,scene,shades,visibility}=g
      const tops=caps(u),rocks=crags(u),limbs=roots(u),mill=windmill(u,shades),pavilions=halls(u,shades),stones=rubble(u,shades),gate=gateway(u,shades),roads=ways(u,shades)
      this.open.name='Under the sky'
      scene.add(this.open)
      for(const o of [tops,rocks,limbs]){this.open.add(o);shades.register(o,STILL)}
      const tree=elder(u,shades),grove=sakuras(u,shades)
      // Room for feet, props and gems.
      const taken=(x:number,n:number,r:number)=>book.places.some(o=>!o.hung&&Math.hypot(x-o.at.x,n+o.at.z)<r+(o.kind==='breeze'?1.25:o.kind==='chest'?.8:.5))||
         book.places.some(o=>!!o.hung?.crook&&Math.hypot(x-o.hung.from.x,n+o.hung.from.z)<r+.7)
      const loose=book.slabs.filter(s=>s.kind==='stone').map(s=>({at:new V(s.x,s.y,-s.n),w:s.w+.06,d:s.d+.06,deep:1.6+s.w*1.3}))
      const lawn=turfs(u,taken),brink=verges(u,loose),dress=[lanterns(u,shades),flags(u,shades),shrubs(u,shades)]
      // Loose stones hang in the air wherever a leap needs one.
      const floes=islets(u,loose)
      floes.name='Floating stones'
      shades.register(floes,STILL)
      const flocks=cranes(u,[{at:new V(-30,88,40),r:46,count:7,speed:.07},{at:new V(66,74,96),r:30,count:5,speed:-.085}])
      this.open.add(tree,grove,falls(u),mill,pavilions,stones,roads,lawn,brink,floes,flocks,...dress)
      scene.add(gate)
      visibility.register(grove,lawn,brink)
      this.hall=cavern(u)
      const green=undergrowth(u)
      this.water=pool(u)
      this.bloom=awakening(u,this.hall,aside)
      this.hall.add(this.water,green,this.bloom)
      visibility.register(green)
      scene.add(this.hall)
      const streams:Current[]=book.places.filter(o=>o.line).map(o=>({id:o.id,line:o.line!,wide:2.6,petals:o.asks?420:3000,strokes:o.asks?5:15,ribbons:o.asks?3:12,core:.55,turns:o.asks?3:6,speed:.05,thick:.03,span:.085}))
      const low=(o:Current)=>within(o.line[0])
      this.air=drift(u,[...winds,...streams.filter(o=>!low(o))])
      this.breath=drift(u,streams.filter(low),{far:0})
      this.open.add(this.air.root)
      this.hall.add(this.breath.root)
      this.glare=daylight(u);this.far=distance(u)
      scene.add(this.dusk,this.glare,this.far)
      this.sails=mill.userData.turn as T.Object3D
      this.solids=firm(u,{crags:rocks,halls:pavilions,mill,stones,gate})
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
   }
   // From below the world is a hole of light. What does not stand behind that
   // hole is left out of the picture, though not out of the shadow maps, which
   // have layers of their own.
   private peek(eye?:V){
      if(!eye&&!this.narrow)return
      if(!this.outside){
         const {groups}=this.g.visibility
         this.outside=[]
         this.open.updateWorldMatrix(true,true)
         this.open.traverse(o=>{
            if(!(o instanceof T.Mesh))return
            const stand=groups.find(s=>s.mesh===o||s.low===o),box=new T.Box3()
            if(stand)for(const b of stand.bounds)box.expandByPoint(a0.copy(b.center).subScalar(b.radius)).expandByPoint(a0.copy(b.center).addScalar(b.radius))
            else{
               // Whatever moves by itself is always drawn.
               if(!o.frustumCulled||o instanceof T.InstancedMesh)return
               if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
               if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
               let turns=false
               o.traverseAncestors((q:T.Object3D)=>{turns||=q===this.sails})
               if(turns)new T.Sphere().copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld).getBoundingBox(box)
               else box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
            }
            this.outside!.push({mesh:o,box:box.expandByScalar(.6)})
         })
      }
      if(eye)keep(eye)
      this.narrow=!!eye
      for(const {mesh,box} of this.outside)if(!eye||keyhole.intersectsBox(box))mesh.layers.enable(0);else mesh.layers.disable(0)
   }
   // Is this side of the gate in sight at all?
   shows(at:V){return within(at)?this.hall.visible:this.open.visible}
   // What can be seen from where the lens is. True if the sky is in sight.
   look(ajar:boolean){
      const {camera,shades,u}=this.g,eye=camera.position,n=-eye.z
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      const shows=(e:End)=>{door.min.set(e.x-e.wide,e.low,-e.n-.4);door.max.set(e.x+e.wide,e.high,-e.n+.4);return frustum.intersectsBox(door)}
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
      if(sky&&!this.open.visible){
         // The sun has moved on while nobody was looking.
         const key=u.keyLight.value as V
         if(this.dawn.distanceToSquared(key)>.006)shades.dirty()
      }
      if(sky)this.dawn.copy(u.keyLight.value as V)
      // Whoever looks in through the open gate sees the light change, too.
      this.g.descend(under||ajar&&eye.distanceToSquared(this.dusk.position)<96*96)
      this.peek(under&&sky?eye:undefined)
      return this.open.visible=sky
   }
   render(t:number,eye:V){
      const {wind}=this.g.state
      this.air.step(eye,t,wind);this.breath.step(eye,t,wind)
      this.sails.rotation.z=-t*(.22+wind*1.7)
   }
}

