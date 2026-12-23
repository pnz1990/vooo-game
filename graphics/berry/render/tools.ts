import * as T from 'three'
import type {Vooo} from '../../src/cast/vooo'
import {himself} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Shades} from '../../src/render/shadow'
import {Flights,slingshot,takeAim} from '../actors/sling'
import {parasol,underParasol} from '../actors/parasol'

// What he found in the Cherry Sky and has with him on every island from then
// on: the slingshot on his hip and the parasol across his back. Nobody who has
// not been there yet has to wait for them to be made.
type Bearer=Parameters<typeof takeAim>[2]&Parameters<typeof underParasol>[2]
export class Tools{
   readonly root=new T.Group()
   private flights?:Flights
   private fork?:T.Group
   private shade?:T.Group
   constructor(private readonly u:Fields,readonly run:Bearer,private readonly hero:Vooo,private readonly shades:Pick<Shades,'register'>,
      private readonly dusk=0){
      this.root.name='Tools'
      this.make()
   }
   private make(){
      const {u,run,hero}=this
      if(!this.fork&&run.sling.armed){
         this.fork=slingshot(u);this.flights=new Flights(u)
         hero.node.add(himself(this.fork));this.root.add(this.flights.root)
      }
      if(!this.shade&&run.journal.carries('parasol')){
         this.shade=parasol(u,this.dusk);hero.node.add(himself(this.shade));this.shades.register(this.shade,2)
      }
   }
   render(t:number,dt:number,camera:T.PerspectiveCamera){
      const {run,hero}=this
      this.make()
      if(this.fork)takeAim(this.fork,hero,run)
      this.flights?.render(run,camera,dt)
      if(this.shade)underParasol(this.shade,hero,run,t)
   }
}
