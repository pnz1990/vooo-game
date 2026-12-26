import * as T from 'three'
import {Wings} from './boots'
import type {Vooo} from './vooo'
import {himself} from './paint'
import type {Fields} from '../render/field'
import type {Shades} from '../render/shadow'
import {Flights,slingshot,takeAim} from './sling'
import {parasol,underParasol} from './parasol'

// What he found in the Cherry Sky and has with him on every island from then
// on: the slingshot on his hip and the parasol across his back. Nobody who has
// not been there yet has to wait for them to be made, but whatever he can find on
// this island is made with it and stays out of sight until he has it.
type Bearer=Parameters<typeof takeAim>[2]&Parameters<typeof underParasol>[2]&{readonly hero:{grounded:boolean;launch:string;liftAge:number};readonly journal:{expects(tool:string):boolean}}
export class Tools{
   readonly root=new T.Group()
   private wings?:Wings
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
      if(!this.fork&&(run.sling.armed||run.journal.expects('sling'))){
         this.fork=slingshot(u);this.flights=new Flights(u)
         hero.node.add(himself(this.fork));this.root.add(this.flights.root)
      }
      if(!this.shade&&run.journal.expects('parasol')){
         this.shade=parasol(u,this.dusk);hero.node.add(himself(this.shade));this.shades.register(this.shade,2)
      }
      if(!this.wings&&run.journal.expects('boots')){
         this.wings=new Wings(u,hero)
         for(const {g} of this.wings.pair){himself(g);this.shades.register(g,2)}
      }
   }
   private fly(t:number){
      const {run:{hero:h,journal},wings}=this
      if(!wings)return
      wings.render(t,h.grounded||h.launch!=='doubleJump'?9:h.liftAge,!h.grounded)
      for(const {g} of wings.pair)g.visible=journal.carries('boots')
   }
   render(t:number,dt:number,camera:T.PerspectiveCamera){
      const {run,hero}=this
      this.make();this.fly(t)
      if(this.fork)takeAim(this.fork,hero,run)
      this.flights?.render(run,camera,dt)
      if(this.shade)underParasol(this.shade,hero,run,t)
   }
}
