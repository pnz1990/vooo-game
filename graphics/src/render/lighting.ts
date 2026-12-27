import {V,TAU,clamp,damp,mix,smooth} from '../math'
import {star} from '../world/layout'
import {defaults,type LightStudy} from '../state'
import type {Fields} from './field'

export interface SolarArc{
   /** Clock and solar bearing at the first shot. */
   hour:number
   azimuth:number
   height:number
   direction:1|-1
   dawn:number
   gold:readonly [start:number,end:number,twilight:number]
   nightGain:number
   /** The key can favour silhouettes, faces or a bank of windows. */
   key:'rim'|'side'|'windows'|'roof'
}
export const coast:SolarArc={
   hour:defaults.hour,azimuth:Math.atan2(star.x,-star.z),height:.5903,direction:1,
   dawn:.035,gold:[.06,.38,-.18],nightGain:.65,key:'rim'
}
export const bearing=(arc:SolarArc,hour:number)=>arc.azimuth+arc.direction*(hour-arc.hour)*TAU/24

// Keep one continuous 24-hour light field. The sky and water read the sun,
// while faces, shadows and beams can use a slightly higher artistic key.
export function setLight(u:Fields,state:LightStudy,time:number,cycling=false,arc:SolarArc=coast){
   u.t.value=time
   for(const k in state)u[k].value=state[k as keyof LightStudy]
   const height=arc.height*Math.sin((18-state.hour)*TAU/24),level=Math.sqrt(1-height*height)
   const studio=!cycling&&arc.key==='rim'
   const a=studio?arc.azimuth+(state.hour-arc.hour)*.205:bearing(arc,state.hour)
   const sun=u.sun.value as V,key=u.keyLight.value as V
   sun.set(level*Math.sin(a),height,-level*Math.cos(a))
   const day=u.day.value=smooth(-.2,arc.dawn,height),night=1-day
   const [from,to,twilight]=arc.gold
   u.gold.value=(1-smooth(from,to,height))*smooth(twilight,-.01,height)
   if(!studio){
      u.exposure.value=state.exposure+arc.nightGain*night
      u.shadow.value=state.shadow*(1-2.1*night*day)
   }
   switch(arc.key){
      case 'side':{
         const b=a+.78*smooth(-.7,.7,a)*day+Math.PI*night
         key.set(Math.sin(b)*level,mix(.47,clamp(height,.44,.66),day),-Math.cos(b)*level)
         break
      }
      case 'roof':{
         // Through a hole high above it always falls steeply, and in a day it goes once round. The moon goes on where
         // the sun has left off.
         key.set(Math.sin(a)*.40,.915,-Math.cos(a)*.40)
         break
      }
      case 'windows':{
         // Centre the moon's arc on midnight. Blend through twilight so a
         // shaft never jumps across the room when the key changes hands.
         const midnight=state.hour-24*Math.round(state.hour/24)
         const moon=.35*Math.sin(midnight*.5)
         const b=mix(clamp(a,-1.02,.9),moon,smooth(.1,.9,night))
         const h=mix(.60,clamp(height,.44,.62),day),l=Math.sqrt(1-h*h)
         key.set(Math.sin(b)*l,h,-Math.cos(b)*l)
         break
      }
      case 'rim':{
         if(studio)key.copy(sun).multiplyScalar(height<-.1?-1:1)
         else{
            const b=a+Math.PI*night
            key.set(Math.sin(b)*level,height,-Math.cos(b)*level)
         }
         key.x-=.529*u.gold.value
         key.y=mix(.33,Math.max(.537,height),day)
      }
   }
   key.normalize()
}

export interface LightLayer{
   /** Stops relative to the sky, plus a night-only correction. */
   exposure?:number
   nightExposure?:number
   haze?:number
   indirect?:number
   shadow?:number
   /** Rate in inverse seconds. Omit for a spatially blended zone. */
   adaptation?:number
}
export interface LightingProfile{
   sky?:SolarArc
   indoor?:LightLayer
   underground?:LightLayer
   underwater?:LightLayer
}
type Zone='indoor'|'underground'|'underwater'
export const naturalLight={
   indoor:{exposure:.14,adaptation:2.2},
   underground:{nightExposure:-.44},
   underwater:{exposure:.12,shadow:.72,haze:.72,indirect:1.16}
} satisfies Record<Zone,LightLayer>

// One adaptation history per camera. Rebase every frame so crossing the
// same threshold repeatedly never alters the player's saved lab settings.
export class Lighting{
   private readonly weights:Record<Zone,number>={indoor:0,underground:0,underwater:0}
   private dt=0
   private readonly layers:Record<Zone,LightLayer>
   constructor(readonly u:Fields,readonly profile:LightingProfile={}){
      this.layers={
         indoor:{...naturalLight.indoor,...profile.indoor},
         underground:{...naturalLight.underground,...profile.underground},
         underwater:{...naturalLight.underwater,...profile.underwater}
      }
   }
   begin(state:LightStudy,time:number,cycling:boolean,dt:number){
      this.dt=clamp(dt,0,.1)
      setLight(this.u,state,time,cycling,this.profile.sky)
   }
   layer(zone:Zone,amount:number){
      const settings=this.layers[zone]
      const {adaptation,exposure=0,nightExposure=0,haze=1,indirect=1,shadow=1}=settings
      const goal=clamp(amount)
      const f=this.weights[zone]=adaptation&&this.dt>0?damp(this.weights[zone],goal,adaptation,this.dt):goal
      const {u}=this
      u.exposure.value+=(exposure+nightExposure*(1-u.day.value))*f
      u.haze.value*=mix(1,haze,f)
      u.indirect.value*=mix(1,indirect,f)
      u.shadow.value*=mix(1,shadow,f)
      return f
   }
}
