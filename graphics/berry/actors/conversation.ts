import type {PerspectiveCamera} from 'three'
import type {Vooo} from '../../src/cast/vooo'
import type {Pip} from '../../src/cast/pip'
import {V,clamp,mix,smooth} from '../../src/math'
import type {Company,Speaker} from '../game/company'

const ray=new V(),forward=new V()

// Work in Jan’s local frame. A player can arrive at any point of the
// circle or finish the last bounce at the opposite edge. The marks in
// this shot affect the cast only, never the physical capsule or the save.
// Whoever is a head or two taller than Jan needs `tall` metres more room.
export function conversation(lens:PerspectiveCamera,hero:Vooo,pip:Pip,run:{hero:Company['hero'];jan:Speaker},t:number,reduced:boolean,tall=0){
   const {jan}=run,p=jan.p,after=jan.story==='after'
   const age=jan.lines,word=jan.saying
   const ease=reduced?1:smooth(0,2.7,age)
   const d=clamp(Math.hypot(p.x-run.hero.p.x,p.z-run.hero.p.z),3.61,8.04)
   const a=lens.aspect,portrait=smooth(1.28,.559,a)
   const si=Math.sin(jan.yaw),co=Math.cos(jan.yaw)
   const push=after?.38:.589
   const height=Math.max(4.369/a,5.744-push*ease+portrait*2.431+.51*smooth(1.85,2.38,a))+tall*.62
   const width=height*Math.min(a,1.92)
   const toSide=width*mix(.128,.073,portrait)
   const back=.411+d*(.282+.056*portrait)
   const away=d+back
   const side=back*(width*.257+toSide)/d
   const up=1.523-.064*ease+.319*portrait
   const target=.879-.142*ease-.38*portrait-.304*smooth(1.78,2.38,a)+tall*.60
   lens.position.set(p.x+si*away+co*side,p.y+up,p.z+co*away-si*side)
   lens.lookAt(p.x-co*toSide,p.y+target,p.z+si*toSide)
   lens.fov=2*Math.atan2(height*.5,Math.hypot(away,side))*180/Math.PI
   lens.updateProjectionMatrix()
   lens.updateMatrixWorld()

   hero.node.position.set(p.x+si*d,p.y,p.z+co*d)
   hero.node.rotation.y=jan.yaw+Math.PI-.122
   hero.idle(t,false)
   const rig=hero.rig
   const nod=smooth(.23,.579,word)*smooth(1.09,.579,word)
   rig.head.rotation.x+=-.146+(after?.182*nod:-.057*nod)
   rig.head.rotation.y+=.118
   rig.waist.rotation.x+=after?.019:-.146+.082*ease
   // Pip hovers in the gap between the two faces. The same world-
   // space light as during play follows the faery, including at night.
   const x=mix(.387,.168,portrait)+.013*Math.sin(t*1.63)
   const y=mix(.288,.281,portrait)+.022*Math.sin(t*3.17)-.037*nod
   const distance=away-.615*d
   lens.getWorldDirection(forward)
   ray.set(2*x-1,1-2*y,.53).unproject(lens).sub(lens.position)
   pip.node.position.copy(lens.position).addScaledVector(ray,distance/ray.dot(forward))
   pip.node.rotation.set(.02,jan.yaw+Math.PI+.811,-.061,'YXZ')
   const size=clamp(distance*height/Math.hypot(away,side)*mix(.165,.138,portrait),.396,.748)
   pip.node.position.y-=.236*size
   pip.node.scale.setScalar(size)
   pip.animate(t,1,-.24,after?.464:.159)
}
