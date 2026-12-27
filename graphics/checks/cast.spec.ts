import {it,expect} from 'vitest'
import {accidentals,naturals,reeds,isBlack} from '../src/cast/melodica'
import {Draft} from '../src/art/mesh'
import {loft} from '../src/art/loft'

it('carries Theo’s F3 to C6 melodica',()=>{
 expect(reeds).toHaveLength(32)
 expect(naturals[0]).toEqual(53)
 expect(naturals.at(-1)).toEqual(84)
 expect(naturals).toHaveLength(19)
 expect(accidentals).toHaveLength(13)
 expect(naturals.map((n,i)=>isBlack(n+1)?i:-1).slice(0,-1).filter(i=>i>=0))
  .toEqual([0,1,2,4,5,7,8,9,11,12,14,15,16])
})

it('section surface wraps the first vertex without a normal discontinuity',()=>{
 const b=new Draft()
 loft(b,[[0,.14,.16],[.25,.086,.066],[.3,.13,.10]],0x936a39,{steps:5,segments:18})
 expect(b.count).toEqual(198)
 expect(b.faces).toHaveLength(6*10*18)
 const n=b.geometry().getAttribute('normal')
 for(let i=0;i<b.count;i++){
    const dot=n.getX(i)*b.p[3*i]+n.getZ(i)*b.p[3*i+2]
    expect(dot).toBeGreaterThan(0)
 }
})

import {Vooo} from '../src/cast/vooo'
import {Mesh} from 'three'

it('weights the coat, limbs and harness to the same skeleton',()=>{
 const {rig}=new Vooo({wind:{value:.5}})
 expect(rig.bones.length).toBe(16)
 expect(rig.meshes.length).toBeGreaterThan(10)
 for(const mesh of rig.meshes){
    expect(mesh.skeleton).toBe(rig.skeleton)
    const {skinWeight,skinIndex}=mesh.geometry.attributes
    let maxError=0,maxJoint=0
    for(let i=0;i<skinWeight.count;i++){
       const sum=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i)
       maxError=Math.max(maxError,Math.abs(sum-1))
       maxJoint=Math.max(maxJoint,skinIndex.getX(i),skinIndex.getY(i))
    }
    expect(maxError).toBeLessThan(1.e-6)
    expect(maxJoint).toBeLessThan(rig.bones.length)
 }
})

it('resets the cloth simulation and blinks without a camera dependency',()=>{
 const hero=new Vooo({wind:{value:.52}})
 const tail=hero.node.getObjectByName('First Song scarf') as Mesh
 const data=()=>Array.from(tail.geometry.attributes.position.array)
 hero.idle(1.8,true)
 expect(hero.face.blink.value).toBe(0)
 hero.idle(2.1,true)
 expect(hero.face.blink.value).toBe(1)
 const afterCut=data()
 for(let i=0;i<12;i++)hero.animate(1.88+i/60,3.7,-1,.75)
 expect(data()).not.toEqual(afterCut)
 hero.scarf.reset()
 hero.idle(2.1,true)
 expect(data()).toEqual(afterCut)
})

import {Pip,airy} from '../src/cast/pip'

import {Vector4} from 'three'

it('flutters, blinks and casts brighter firefly light when a seed calls',()=>{
 const pipLight={value:new Vector4()}
 const pip=new Pip({wind:{value:.5},pipLight})
 pip.node.position.set(2,4,-1)
 pip.animate(0,1)
 const quiet=pipLight.value.w
 const resting=pip.wings.map(x=>x.rotation.y)
 pip.animate(.067,1)
 expect(pip.wings[0].rotation.y-resting[0]).toBeLessThan(-.46)
 expect(pip.wings[1].rotation.y-resting[1]).toBeGreaterThan(.46)
 pip.animate(0,1,0,1)
 expect(pipLight.value.w).toBeGreaterThan(quiet*2)
 expect(pipLight.value.x).toBe(2)
 expect(pipLight.value.z).toBe(-1)
 pip.animate(.364)
 expect(pip.openEye.value).toBe(0)
})

it('composites the translucent vanes after outdoor water only',()=>{
 const pip=new Pip({})
 pip.outdoors(true)
 // Alone in its layer: 1 to 18 are painted into the shadow maps.
 expect(pip.wings.every(w=>w.layers.mask===1<<airy&&airy>18)).toBe(true)
 pip.outdoors(false)
 expect(pip.wings.every(w=>w.layers.mask===1)).toBe(true)
})
