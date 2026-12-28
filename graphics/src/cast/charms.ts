import {Group} from 'three'
import type {V} from '../math'
import type {Fields} from '../render/field'
import {Rain} from '../render/rain'
import type {Bubble} from '../gameplay/bubble'
import type {Weather} from '../gameplay/weather'
import {Moonrang} from './moonrang'
import {Kit} from './kit'
import {held} from '../gameplay/hands'
import {Calls} from './calls'
import type {Echo} from '../gameplay/echo'
import type {Gleam} from '../gameplay/gleam'
import type {Breath} from '../gameplay/breath'
import type {Sight} from '../gameplay/sight'
import {Skin} from './bubble'
import type {Vooo} from './vooo'

// What he can do on every island since the caverns: throw the moon, stand in a bubble, make it rain. They are made with
// him, so that they wear the light of whatever island he is on, and nobody has to put them there.
interface Magician{
   readonly bubble?:Bubble;readonly weather?:Weather
   readonly echo?:Echo;readonly gleam?:Gleam;readonly breath?:Breath;readonly sight?:Sight
   readonly floor?:{surface(x:number,z:number,limit?:number):number}
}
export class Charms{
   readonly root=new Group()
   private readonly moon:Moonrang
   private readonly skin:Skin
   private readonly rain:Rain
   /** What he wears, and the calls that go out from him. Neither is made before it can be needed. */
   readonly kit:Kit
   private calls?:Calls
   private was=0
   constructor(private readonly u:Fields,private readonly hero:Vooo){
      this.kit=new Kit(u,hero)
      this.root.name='Charms';this.moon=new Moonrang(u,hero);this.skin=new Skin(u);this.rain=new Rain(u)
      this.root.add(this.moon.root,this.skin.root,this.rain.root)
   }
   render(run:Parameters<Moonrang['render']>[0]&Magician,state:{wetness:number},t:number,eye:V){
      const dt=Math.min(.1,Math.max(0,t-this.was));this.was=t
      if(run.sling)this.moon.render(run,t,eye)
      if(run.bubble)this.skin.render(run.bubble,run.hero.p,t,!!run.trail.prize||!!run.spill||run.showEnd)
      const {journal}=run as {journal?:Parameters<typeof held>[0]}
      if(journal){
         this.kit.render(run as never,t,dt)
         this.hero.case.visible=held(journal,'back')?.id==='melodica'&&(run.trail as {prize?:{id:string}}).prize?.id!=='melodica'
      }
      if(!this.calls&&((run.hero as {sea?:unknown}).sea||run.echo&&['echo','gleam'].some(o=>(run as {journal?:{carries(tool:string):boolean}}).journal?.carries(o)))){this.calls=new Calls(this.u);this.root.add(this.calls.root)}
      this.calls?.render(t,dt,run.hero as never,run.echo,run.gleam,run.breath)
      const {weather,floor}=run;if(!weather)return
      this.rain.render(weather.fall,t,dt,run.hero.p,floor&&((x,z,limit)=>floor.surface(x,z,limit)))
      state.wetness=.55*weather.fall
   }
}
