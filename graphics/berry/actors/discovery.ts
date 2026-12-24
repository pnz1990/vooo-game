import * as T from 'three'
import {V,up,TAU,clamp,mix,smooth,wrap} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {melodica} from '../../src/cast/melodica'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Gallery} from '../../src/render/gallery'
type Studio=Pick<Gallery,'u'|'scene'|'camera'|'room'|'state'|'film'>
import {shield} from '../render/heritage'
import {heart,gem} from '../render/treasure'
import {reach,socket} from './arms'
import type {Company} from '../game/company'

function jewelled(u:Fields){
   const g=new T.Group(),stone=gem()
   const mat=celPaint(u,'rim=.24;add=.73*base+vec3(.016,.139,.074);')
   for(const side of [-1,0,1]){
      const mesh=new T.Mesh(stone,mat)
      mesh.scale.setScalar(side?.867:1.211)
      mesh.rotation.z=-side*.382
      mesh.position.set(side*.134,side?-.037:.022,side?-.04:.027)
      g.add(mesh)
   }
   return g
}

function glints(u:Fields){
   const d=new Draft(),white=new T.Color(0xfff3bf)
   for(let j=0;j<8;j++){
      const at=d.count
      d.point(new V(),white)
      for(let i=j;i<=j+1;i++){
         const a=i*TAU/8
         d.point(new V(.81*Math.sin(a),Math.cos(a),0).multiplyScalar(i%2?.201:1),white)
      }
      d.triangle(at,at+1,at+2)
   }
   const mesh=new T.InstancedMesh(d.geometry(),celPaint(u,'add=base*1.64;diffuseOnly=1.;'),18)
   mesh.name='A ring of notes'
   mesh.frustumCulled=false
   return mesh
}

export const showTime=2.72
// Something a later chapter hides in its chests, and how it is held up.
export interface Find{node:T.Object3D;wide:number;level:number}
const near=new V(),ray=new V(),from=new V(),at=new V(),left=new V(),right=new V(),item=new V()
const spin=new T.Object3D(),q=new T.Quaternion()

// A chest awards its contents before the shot starts. Hold the simulation
// and animate only the cast and lid. Skipping, pausing and reloading cannot
// double-award a prize or let an off-screen enemy attack the player.
export class Discovery {
   private root=new T.Group()
   private glitter:T.InstancedMesh
   private acorn:T.Mesh
   private reeds:T.Group
   private loot:T.Group
   private life:T.Mesh
   private starting=new T.PerspectiveCamera()
   private perch=new V()
   private eye=new V()
   private yaw=0
   private reduced=false
   constructor(readonly g:Studio,readonly run:Company,readonly finds:Record<string,Find>={}){
      const u=g.u
      this.acorn=shield(u)
      this.reeds=melodica(u)
      this.loot=jewelled(u)
      this.life=new T.Mesh(heart(),celPaint(u,'add=.57*base+vec3(.149,.026,.017);'))
      this.glitter=glints(u)
      this.root.name='The treasure in Vooo’s hands'
      this.root.add(this.acorn,this.reeds,this.loot,this.life)
      for(const f of Object.values(finds))this.root.add(f.node)
      g.scene.add(this.root,this.glitter)
      this.root.visible=this.glitter.visible=false
   }
   begin(){
      const {g,run}=this,{hero:h}=run
      const chest=run.trail.prize!
      this.starting.copy(g.camera)
      this.perch.copy(g.room.spirit.node.position)
      this.reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
      // Preserve vertical velocity if the player tapped just before
      // landing. A discovery must not become an extra jump or a fall.
      h.v.x=h.v.z=0
      h.push.setScalar(0);h.guard=false;h.pace=h.stride=h.spin=h.brace=0
      h.bashAge=1
      this.acorn.visible=chest.id==='shield'
      this.acorn.scale.setScalar(.746)
      this.reeds.visible=chest.id==='melodica'
      this.reeds.scale.setScalar(1.27)
      for(const [id,f] of Object.entries(this.finds))f.node.visible=chest.id===id
      this.loot.visible=run.trail.gold(chest)>0
      // Whatever holds nothing else heals him: his hands are never empty.
      this.life.visible=![this.acorn,this.reeds,this.loot,...Object.values(this.finds).map(f=>f.node)].some(o=>o.visible)
      // Prefer the player's side of the chest, but test both shoulders
      // before committing to a dolly. This also works against a cave wall.
      const bearing=Math.atan2(g.camera.position.x-h.p.x,g.camera.position.z-h.p.z)
      near.copy(h.p).y+=.963
      let score=-Infinity
      // Where every side is cramped there may still be room above him.
      search:for(const rise of [.178,1.24,2.05])for(const a of [0,.39,-.39,.84,-.84,1.37,-1.37,2.09,-2.09,Math.PI]){
         const yaw=bearing+a
         ray.set(Math.sin(yaw)*2.811,.178,Math.cos(yaw)*2.811)
         if(rise>.2)ray.setY(rise).setLength(2.811)
         const space=run.floor.cameraDistance(near,ray)
         const forward=ray.dot(at.subVectors(chest.at,h.p).setY(0).normalize())/2.811
         let value=Math.min(space,2.811)-.448*Math.abs(a)-1.31*smooth(.503,.992,forward)-.36*(rise-.178)
         // A patrolling berry can stand right between the lens and
         // the hands. Frame around it while the game is paused.
         for(const enemy of run.enemies){
            if(enemy.hit>=0||enemy.p.distanceToSquared(h.p)>16)continue
            at.subVectors(enemy.p,h.p)
            const along=at.x*Math.sin(yaw)+at.z*Math.cos(yaw)
            const side=Math.abs(at.x*Math.cos(yaw)-at.z*Math.sin(yaw))
            if(along>0&&along<space+.51&&Math.abs(at.y)<1.48)value-=1.58*smooth(.91,.37,side)
         }
         if(space<1.7)value-=1.6*(1.7-space)
         if(value<=score)continue
         this.yaw=yaw
         score=value
         this.eye.copy(near).addScaledVector(ray.normalize(),Math.min(2.811,space))
         if(value>2.79)break search
      }
   }
   close(){
      this.root.visible=this.glitter.visible=false
      this.g.state.focus=0
      this.g.film.lens.material.uniforms.portraitDepth.value=0
      const tr=this.run.trail
      if(tr.prize)tr.opened.set(tr.prize.id,this.run.t-1)
      tr.prize=undefined
      tr.revealAge=0
   }
   render(time:number){
      const {g,run,root,glitter}=this,{hero:h,trail}=run
      const {hero,spirit:pip}=g.room
      const chest=trail.prize!
      const age=trail.revealAge,a=g.camera.aspect
      const view=smooth(.11,.974,age)*smooth(showTime,2.28,age)
      const turn=smooth(.278,1.091,age)*smooth(showTime,2.238,age)
      const take=smooth(.31,1.033,age)
      const glow=take*smooth(2.631,2.224,age)
      const ask=smooth(0,.214,age)*smooth(showTime,2.31,age)
      const greet=Math.atan2(chest.at.x-h.p.x,chest.at.z-h.p.z)
      const bend=smooth(0,.244,age)*smooth(.747,.331,age)
      const pivot=h.yaw+wrap(greet-h.yaw)*ask+wrap(this.yaw-greet)*turn
      const lift=.049*Math.sin(Math.PI*turn)**2
      const sides=this.reduced?0:Math.sin(TAU*turn)
      hero.node.position.copy(h.p)
      hero.node.rotation.y=pivot
      hero.idle(time,false)
      hero.face.joy.value=.43+.567*take
      const rig=hero.rig
      rig.root.position.y-=.081*bend+.023*Math.abs(sides)
      rig.root.rotation.set(0,.087*sides,.027*sides)
      rig.waist.rotation.set(.044+.532*bend-.018*turn,-.118*sides,-.011+.029*sides)
      rig.chest.rotation.set(-.079*lift,.097*sides,.013)
      rig.head.rotation.set(.168*bend+.273*lift-.073*turn+.022*Math.sin(time*3.17),
         -.176*sides,-.071*turn+.027*Math.sin(time*2.333))
      const find=this.finds[chest.id]
      const wide=find?find.wide:this.reeds.visible?.243:this.life.visible?.136:this.acorn.visible?.236:.174
      const level=find?find.level:this.acorn.visible?.659:this.reeds.visible?.866:.776
      const height=level+.011*Math.sin(3.03*time)+lift-.304*bend
      for(const arm of rig.limbs){
         const {sign,hip,knee,ankle}=arm
         const step=Math.max(0,sign*sides)
         hip.rotation.x-=.588*bend+.452*step
         knee.rotation.x+=1.069*bend+.664*step
         ankle.rotation.x-=.393*bend+.174*step
         reach(rig,arm,sign*wide,height,(this.acorn.visible?.289:.324)+.057*bend,ask)
      }
      const lens=g.camera,eye=this.starting
      // A little space below the hands is reserved for the item name.
      // Keep the whole instrument in frame on a vertical screen.
      const portrait=smooth(1.18,.491,a)
      const cameraMix=this.reduced?Number(age>.356&&age<2.483):view
      lens.position.lerpVectors(eye.position,this.eye,cameraMix)
      at.copy(h.p).y+=.831-.054*portrait
      lens.lookAt(at)
      q.copy(lens.quaternion)
      lens.quaternion.slerpQuaternions(eye.quaternion,q,cameraMix)
      const heightInFrame=Math.max(1.796+.339*portrait,1.176/a)
      const fov=clamp(360/Math.PI*Math.atan2(.5*heightInFrame,this.eye.distanceTo(at)),27,87)
      lens.fov=mix(eye.fov,fov,cameraMix)
      lens.updateProjectionMatrix()
      lens.updateMatrixWorld()
      const focus=lens.position.distanceTo(at)
      g.state.focus=.797*view
      const optics=g.film.lens.material.uniforms
      optics.portraitDepth.value=focus
      optics.lensDistance.value=Math.max(.321,focus-.54)
      // The object starts inside the chest and finishes in both palms.
      socket(rig,0,left);socket(rig,1,right)
      item.lerpVectors(left,right,.5)
      item.y+=this.reeds.visible?.06:this.acorn.visible?.022:.12
      item.z+=this.acorn.visible?.049:.028
      hero.node.localToWorld(item)
      from.copy(chest.at).y+=.453
      root.visible=glitter.visible=age>.201&&age<2.606
      root.position.lerpVectors(from,item,smooth(.232,.721,age))
      root.position.y+=.294*Math.sin(Math.PI*smooth(.23,.716,age))
      root.rotation.set(-.085+.094*Math.sin(time*2.183),pivot+.092*Math.sin(age*4.644),-.058*Math.cos(4.67*age),'YXZ')
      root.scale.setScalar(smooth(.201,.548,age)*smooth(2.606,2.297,age))
      for(let i=0;i<glitter.count;i++){
         const a=i*2.39996+age*.31
         const beat=(.5-.5*Math.cos(age*6.3+1.63*i))**2*glow
         const radius=.386+(i%3)*.066+.04*glow
         spin.position.set(Math.sin(a)*radius,Math.cos(a)*radius*.88,.024)
            .applyAxisAngle(up,pivot).add(root.position)
         spin.quaternion.copy(lens.quaternion)
         spin.rotateZ(.318*Math.sin(time*3.21+i))
         spin.scale.setScalar((.014+.017*(i%3))*beat*(1-smooth(.62,.817,Math.cos(a))))
         spin.updateMatrix()
         glitter.setMatrixAt(i,spin.matrix)
      }
      glitter.instanceMatrix.needsUpdate=true
      const wing=mix(.648,.339,portrait)
      at.set(-wing,1.189+.102*portrait+.083*Math.sin(time*4.071),.091).applyAxisAngle(up,this.yaw).add(h.p)
      pip.node.position.lerpVectors(this.perch,at,view)
      pip.node.scale.setScalar(.812-.263*view)
      pip.node.rotation.set(-.071,this.yaw+.831,.081,'YXZ')
      pip.animate(time,1,.19,.413*glow)
      // At arm's length the faery's light should be a warm fill. Preserve
      // the soft shadow boundary across the face and the white key tops.
      g.u.pipLight.value.w*=1-view*(.524+.352*g.u.day.value)
   }
}
