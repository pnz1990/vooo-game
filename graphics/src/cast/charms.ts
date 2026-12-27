import {Group} from 'three'
import type {V} from '../math'
import type {Fields} from '../render/field'
import {Rain} from '../render/rain'
import type {Bubble} from '../gameplay/bubble'
import type {Weather} from '../gameplay/weather'
import {Moonrang} from './moonrang'
import {Skin} from './bubble'
import type {Vooo} from './vooo'

// What he can do on every island since the caverns: throw the moon, stand in a bubble, make it rain. They are made with
// him, so that they wear the light of whatever island he is on, and nobody has to put them there.
interface Magician{
   readonly bubble?:Bubble;readonly weather?:Weather
   readonly floor?:{surface(x:number,z:number,limit?:number):number}
}
export class Charms{
   readonly root=new Group()
   private readonly moon:Moonrang
   private readonly skin:Skin
   private readonly rain:Rain
   private was=0
   constructor(u:Fields,hero:Vooo){
      this.root.name='Charms';this.moon=new Moonrang(u,hero);this.skin=new Skin(u);this.rain=new Rain(u)
      this.root.add(this.moon.root,this.skin.root,this.rain.root)
   }
   render(run:Parameters<Moonrang['render']>[0]&Magician,state:{wetness:number},t:number,eye:V){
      const dt=Math.min(.1,Math.max(0,t-this.was));this.was=t
      if(run.sling)this.moon.render(run,t,eye)
      if(run.bubble)this.skin.render(run.bubble,run.hero.p,t,!!run.trail.prize||!!run.spill||run.showEnd)
      const {weather,floor}=run;if(!weather)return
      this.rain.render(weather.fall,t,dt,run.hero.p,floor&&((x,z,limit)=>floor.surface(x,z,limit)))
      state.wetness=.55*weather.fall
   }
}
