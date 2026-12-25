import {Fittings} from '../../src/render/fittings'
import type {Run} from '../game/run'
import {Grumblers} from '../actors/grumblers'
import type {Jungle} from './jungle'

// All that moves or is shown on the island apart from the land itself.
export class Works{
   readonly fittings:Fittings
   readonly grumblers:Grumblers
   private was=0
   constructor(readonly g:Jungle,readonly run:Run){
      this.fittings=new Fittings(g,run as never,{song:5,known:'vines',dusk:.92,calm:()=>!run.jan.battling})
      this.grumblers=new Grumblers(g.u,run.enemies)
      g.scene.add(this.grumblers.root);g.shades.register(this.grumblers.root,2)
   }
   get props(){return this.fittings.props}
   render(t:number){
      const dt=Math.min(.1,Math.max(0,t-this.was));this.was=t
      this.fittings.render(t);this.grumblers.render(t,this.g.camera.position)
      this.run.trail.draw(t,dt,this.g.camera.position)
   }
}
