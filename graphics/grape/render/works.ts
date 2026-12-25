import {Flames} from '../../src/render/flames'
import {Fittings} from '../../src/render/fittings'
import type {Run} from '../game/run'
import {People} from '../actors/people'
import {Grumblers} from '../actors/grumblers'
import type {Jungle} from './jungle'
import {standing} from '../stage/hill'

const onHer=(at:{x:number;z:number})=>Math.abs(at.x)<27&&Math.abs(at.z)<20

// All that moves or is shown on the island apart from the land itself.
export class Works{
   readonly fittings:Fittings
   readonly grumblers:Grumblers
   readonly people:People
   readonly flames:Flames
   private was=0
   constructor(readonly g:Jungle,readonly run:Run){
      this.fittings=new Fittings(g,run as never,{song:5,known:'vines',dusk:.92,calm:()=>!run.jan.battling})
      this.grumblers=new Grumblers(g.u,run.enemies)
      this.people=new People(g.u,run)
      this.flames=new Flames(g,run,run.fires);g.scene.add(this.flames.root)
      g.scene.add(this.grumblers.root,this.people.root);g.shades.register(this.grumblers.root,2);g.shades.register(this.people.root,2)
   }
   get props(){return this.fittings.props}
   render(t:number){
      const dt=Math.min(.1,Math.max(0,t-this.was));this.was=t
      this.fittings.render(t);this.grumblers.render(t,this.g.camera.position);this.people.render(t,this.g.camera.position)
      this.run.trail.draw(t,dt,this.g.camera.position);this.flames.render(t,this.g.camera.position,standing.up?onHer:undefined)
      this.run.hollow.glow(this.g.mood.fires,t)
   }
}
