import {Fittings} from '../../src/render/fittings'
import type {Run} from '../game/run'
import {People} from '../actors/people'
import {Hoppers} from '../actors/hoppers'
import type {Cave} from './cave'

// All that moves or is shown in the cave apart from the cave itself.
export class Works{
   readonly fittings:Fittings
   readonly hoppers:Hoppers
   readonly people:People
   private was=0
   constructor(readonly g:Cave,readonly run:Run){
      this.fittings=new Fittings(g,run as never,{song:6,known:'lullaby',dusk:.92,calm:()=>!run.jan.battling})
      this.hoppers=new Hoppers(g.u,run.enemies);g.scene.add(this.hoppers.root);g.shades.register(this.hoppers.root,2)
      this.people=new People(g.u,run);g.scene.add(this.people.root);g.shades.register(this.people.root,2)
   }
   get props(){return this.fittings.props}
   render(t:number){
      const dt=Math.min(.1,Math.max(0,t-this.was));this.was=t
      this.fittings.render(t);this.hoppers.render(t,this.g.camera.position);this.people.render(t,this.g.camera.position);this.run.trail.draw(t,dt,this.g.camera.position)
   }
}
