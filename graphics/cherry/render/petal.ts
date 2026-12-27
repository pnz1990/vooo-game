import * as T from 'three'
import {V} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {bake} from '../../src/render/bakery'
import {lampLight,lightMap,type Lamp} from '../../src/render/lamps'
import {glowUniforms,type Glow} from './glow'
import {heartUniforms} from './heartglow'

export type {Lamp} from '../../src/render/lamps'
export const lampBox={x:-112,y:18,z:-171.5,w:240,h:150,d:357.5,cell:2.5}
const lampGrid={x:lampBox.x,y:lampBox.y,z:lampBox.z,w:lampBox.w/lampBox.cell,h:lampBox.h/lampBox.cell,d:lampBox.d/lampBox.cell,cell:lampBox.cell}
export const lanterns=(lamps:readonly Lamp[])=>lampLight(lampGrid,lamps,{falloff:2.4,range:7.5})
export const lampVolume=(lamps:readonly Lamp[])=>bake(lightMap(new Uint8Array(lampGrid.w*lampGrid.h*lampGrid.d*4),lampGrid),'cherry','lanterns',[lamps],()=>lanterns(lamps))
export function petalUniforms(lamps:readonly Lamp[],glows:readonly Glow[]=[],hearts:readonly Glow[]=[]):Fields{
   const {x,y,z,w,h,d}=lampBox
   return {lampVolume:{value:lampVolume(lamps)},lampMin:{value:new V(x,y,z)},lampSpan:{value:new V(w,h,d)},...glowUniforms(glows),...heartUniforms(hearts)}
}

// Everything that takes the painted light or fades into the distance takes
// this chapter's version of both. What only stands in the open is spared the
// questions about the hall, and what never leaves the hall those about the sky.
const OPEN=1,HALL=2,TRUNK=4,MIXED=8
export const roofs={hall:{HOLLOWS:1},trunk:{HEART:1}} as const
function dress(m:T.ShaderMaterial,bank:Fields,where:number){
   if(m.defines?.PETAL!==undefined||!/paintedLight\(|horizonTint\(|air\(/.test(m.fragmentShader))return false
   m.defines={...m.defines,PETAL:1,...where===HALL?{...roofs.hall,INDOORS:1}:where===TRUNK?{...roofs.trunk,INDOORS:1}:{}}
   // No lake to be mirrored in. A paint that never drops a pixel lets the
   // depth test save the ones behind it.
   m.fragmentShader=m.fragmentShader.replace(/if\(isMirror\*P\.y<-[\d.]+\)discard;/,'')
   Object.assign(m.uniforms,bank)
   m.needsUpdate=true
   return ![OPEN,HALL,TRUNK].includes(where)
}
// Returns the paints that are used both under the sky and under a roof.
export function blossomise(scene:T.Object3D,bank:Fields,open:readonly T.Object3D[],hall:readonly T.Object3D[],trunk:readonly T.Object3D[]=[]){
   const used=new Map<T.ShaderMaterial,number>()
   const visit=(o:T.Object3D,where:number)=>{
      if(open.includes(o))where=OPEN;else if(hall.includes(o))where=HALL;else if(trunk.includes(o))where=TRUNK
      if(o instanceof T.Mesh)for(const m of (o.userData.paints??[o.material].flat()) as T.Material[])if(m instanceof T.ShaderMaterial)used.set(m,(used.get(m)??0)|where)
      for(const c of o.children)visit(c,where)
   }
   visit(scene,MIXED)
   return [...used].filter(([m,where])=>dress(m,bank,where)).map(([m])=>m)
}
