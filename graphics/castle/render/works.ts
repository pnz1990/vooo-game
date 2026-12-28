import {Fittings} from '../../src/render/fittings'
import type {Run} from '../game/run'
import type {Scene} from './scene'

// All that moves or is shown apart from the land itself.
export class Works{
   readonly fittings:Fittings
   private was=0
   constructor(readonly g:Scene,readonly run:Run){
      this.fittings=new Fittings(g,run as never,{song:10,known:'tablet',dusk:.92,calm:()=>!run.jan.battling})
   }
   get props(){return this.fittings.props}
   render(t:number){
      const dt=Math.min(.1,Math.max(0,t-this.was));this.was=t
      this.fittings.render(t);this.run.trail.draw(t,dt,this.g.camera.position)
   }
}
