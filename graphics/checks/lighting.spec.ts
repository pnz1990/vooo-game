import * as T from 'three'
import type {Painter} from "../src/gpu/painter"
import {LIVE,STILL,Shades,moving} from '../src/render/shadow'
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
it('keeps the lamps of a cellar and of the hall above it apart, and daylight out of the cellar',()=>{
   const grid={x:0,y:0,z:-1,w:1,h:6,d:1,cell:1},lamp=(y:number)=>({x:.5,y,n:.5,ink:[1,1,1] as [number,number,number],reach:8,power:8})
   const room=(_x:number,y:number)=>y<2?2:y<5?1:0,config={range:8,falloff:2,room,dark:(_x:number,y:number)=>y<2}
   const red=(y:number)=>{const b=bakeLamps(grid,[lamp(y)],config).image.data!;return [0,1,2,3,4,5].map(i=>b[4*i]>0)}
   expect(red(.5)).toEqual([true,true,false,false,false,false])
   expect(red(3.5)).toEqual([false,false,true,true,true,false])
   const alpha=bakeLamps(grid,[],{...config,windows:[[.5,8,-.5,0,0,80]]}).image.data!
   expect([alpha[3],alpha[7],alpha[11]>0]).toEqual([0,0,true])
})

it('always binds an initialised shadow map when starting or returning to an unoccupied view',()=>{
   const f=lights(),shades=new Shades(f),scene=new T.Scene()
   const visibility=new Visibility(new T.Group(),new T.Group())
   const targets=new Set<T.Texture>()
   const renderer={
      setRenderTarget(b:T.WebGLRenderTarget|null){if(b?.depthTexture)targets.add(b.depthTexture)},
      render(){}
   } as unknown as Painter
   setLight(f,fresh(),0)
   shades.register(new T.Group(),LIVE)
   for(const active of [0,1,0]){
      f.actorShade.value=active
      shades.draw(renderer,scene,new V(),visibility)
      expect(targets.has(f.actorsMap.value)).toBe(true)
      expect(f.actorsMap.value).toBe((active?shades.actors:shades.near).target.depthTexture)
   }
})

it('redraws a map out of sight, a slice in each frame, and never shows half of one',()=>{
   const f=lights(),shades=new Shades(f),scene=new T.Scene(),visibility=new Visibility(new T.Group(),new T.Group())
   const drawn:(T.Texture|null)[]=[],renewed=new Set<T.Texture>();let to:T.Texture|null=null
   const renderer={autoClear:true,setRenderTarget(b:T.WebGLRenderTarget|null){to=b?.depthTexture??null},render(){drawn.push(to)},copyTextureToTexture(_:T.Texture,b:T.Texture){renewed.add(b)}} as unknown as Painter
   for(let i=0;i<20;i++)scene.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()))
   shades.register(scene);shades.cycling=true
   const maps=()=>[f.wideMap.value,f.nearbyMap.value,f.glancingMap.value] as T.Texture[]
   setLight(f,fresh(),0);shades.draw(renderer,scene,new V(),visibility)
   const shown=maps();let last=0
   for(let i=1;i<=120;i++){
      const state=fresh();state.hour=10+i/60/30;setLight(f,state,0)
      drawn.length=0;shades.draw(renderer,scene,new V(),visibility)
      // One slice at most, and not into a map that this picture looks at unfinished.
      expect(drawn.length).toBeLessThanOrEqual(1)
      expect(maps()).toEqual(shown);expect(shown.includes(drawn[0] as T.Texture)).toBe(false)
      if(drawn[0])last=i
   }
   // All three were renewed, and it goes on.
   expect(shown.every(m=>renewed.has(m))).toBe(true);expect(last).toBeGreaterThan(90)
})

it('draws the shadow of what moves in every frame, also when it stands among still things',()=>{
   const group=new T.Group(),mill=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()),sails=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
   group.add(mill,moving(sails));new Shades(lights()).register(group)
   expect([mill.layers.isEnabled(STILL),mill.layers.isEnabled(LIVE),sails.layers.isEnabled(STILL),sails.layers.isEnabled(LIVE)]).toEqual([true,false,false,true])
})
