import * as T from 'three'
import {LIVE,Shades} from '../src/render/shadow'
import {Visibility} from '../src/render/visibility'
import {expect,it} from 'vitest'
import {V} from '../src/math'
import {clockFrom} from '../src/day'
import {fresh} from '../src/state'
import {lights} from '../src/render/field'
import {bakeLamps} from '../src/render/lamps'
import {Lighting,coast,setLight} from '../src/render/lighting'
import {skyArc as morning} from '../cherry/game/sky'
import {skyArc as windows} from '../banana/game/sky'

it('keeps direct light and the appearance of the sky continuous all the way around the clock',()=>{
   const f=lights(),state=fresh(),last=new V()
   for(const arc of [coast,morning,windows]){
      const hourAt=clockFrom(arc.hour)
      let step=0,error=0,exposure=0
      for(let second=0;second<=7200;second++){
         state.hour=hourAt(second/10)
         setLight(f,state,second/10,true,arc)
         const {keyLight,sun}=f
         error=Math.max(error,Math.abs(keyLight.value.length()-1),Math.abs(sun.value.length()-1))
         if(second)step=Math.max(step,last.distanceTo(keyLight.value),Math.abs(exposure-f.exposure.value))
         last.copy(keyLight.value)
         exposure=f.exposure.value
      }
      expect(step,arc.key).toBeLessThan(.025)
      expect(error).toBeLessThan(1e-10)
   }
})
it('adapts per camera, respects overrides and rebuilds the outdoor baseline each frame',()=>{
   const state=Object.freeze({...fresh(),hour:0}),u=lights()
   const rig=new Lighting(u,{sky:windows,underwater:{exposure:.3}})
   rig.begin(state,0,true,0)
   const baseline=u.exposure.value
   rig.begin(state,.1,true,.1)
   const x=rig.layer('indoor',2)
   expect(x).toBeCloseTo(1-Math.exp(-.22))
   expect(u.exposure.value).toBeCloseTo(baseline+.14*x)
   rig.begin(state,.2,true,.1)
   expect(rig.layer('indoor',0)).toBeLessThan(x)
   for(let i=0;i<40;i++){
      rig.begin(state,1+i/60,true,1/60)
      rig.layer('underground',1)
      rig.layer('underwater',1)
   }
   expect(u.exposure.value).toBeCloseTo(baseline-.44+.3)
   expect(u.shadow.value).toBeCloseTo(.72)
   expect(u.indirect.value).toBeCloseTo(1.16)
   rig.begin(state,3,true,.05)
   expect(u.exposure.value).toBe(baseline)
   expect(u.shadow.value).toBe(1)
   expect(u.indirect.value).toBe(1)
})
it('bakes light only on the correct side of walls and respects window occluders',()=>{
   const grid={x:0,y:0,z:-4,w:6,h:1,d:1,cell:1}
   const lamp={x:.5,y:.5,n:3.5,ink:[1,.3,0] as [number,number,number],reach:8,power:8}
   const config={range:8,falloff:2,inside:(x:number)=>x<3}
   const bytes=bakeLamps(grid,[lamp],config).image.data!
   expect(bytes[0]).toBeGreaterThan(bytes[1])
   expect(bytes[0]).toBeGreaterThan(bytes[4])
   expect(bytes[12]).toBe(0)
   expect(bytes[3]).toBe(255)
   const sky=(wall:boolean)=>bakeLamps(grid,[],{...config,windows:[[8,0,-3.5,-1,0,80]],occupied:()=>wall}).image.data!
   expect(sky(true)[3]).toBeLessThan(sky(false)[3])
   expect(sky(true)[15]).toBe(255)
})

it('always binds an initialised shadow map when starting or returning to an unoccupied view',()=>{
   const f=lights(),shades=new Shades(f),scene=new T.Scene()
   const visibility=new Visibility(new T.Group(),new T.Group())
   const targets=new Set<T.Texture>()
   const renderer={
      setRenderTarget(b:T.WebGLRenderTarget|null){if(b?.depthTexture)targets.add(b.depthTexture)},
      render(){}
   } as unknown as T.WebGLRenderer
   setLight(f,fresh(),0)
   shades.register(new T.Group(),LIVE)
   for(const active of [0,1,0]){
      f.actorShade.value=active
      shades.draw(renderer,scene,new V(),visibility)
      expect(targets.has(f.actorsMap.value)).toBe(true)
      expect(f.actorsMap.value).toBe((active?shades.actors:shades.near).target.depthTexture)
   }
})
