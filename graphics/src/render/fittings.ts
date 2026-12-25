import * as T from 'three'
import {V,clamp} from '../math'
import {shield} from '../environment/keepsakes'
import {Treasure} from '../environment/treasure'
import {Wayside,showProp} from '../environment/wayside'
import {Boons} from '../cast/boons'
import {twice} from '../cast/moss'
import {Swordplay} from '../cast/swordplay'
import {Tools} from '../cast/tools'
import type {Vooo} from '../cast/vooo'
import {wearShield} from '../motion/arms'
import type {Placed} from '../gameplay/directory'
import type {Fields} from './field'
import {STILL,type Shades} from './shadow'
import {Sparks} from './sparks'
import {Splash} from './splash'

// What there is on every island: signs, lanterns, chests, Moss, the tablet,
// gems and seeds, sparks and splashes, and all that Vooo wears and carries.
interface Studio{readonly u:Fields;readonly scene:T.Scene;readonly camera:T.PerspectiveCamera;readonly room:{hero:Vooo};readonly shades:Shades}
interface Holder{unlocked(o:{id:string}):boolean;opened:Map<string,number>;prize?:unknown;revealAge:number}
type Told=ConstructorParameters<typeof Boons>[1]&ConstructorParameters<typeof Tools>[1]&ConstructorParameters<typeof Swordplay>[1]&Parameters<Treasure['update']>[0]&Parameters<Sparks['draw']>[0]&{
   readonly book:{items:ConstructorParameters<typeof Treasure>[1];places:Placed[]}
   readonly trail:Holder
   readonly journal:{reach:number;flags:Set<string>;completed:number;checkpoint:string}
   readonly floor:{surface(x:number,z:number,limit?:number):number}
   t:number
}
export interface Trim{
   /** Which song is on the tablet, and the flag that says it is known. */
   song:number;known:string
   sparks?:ConstructorParameters<typeof Sparks>[1]
   /** How dark the parasol is dyed. */
   dusk?:number
   /** From how far away these things are still drawn. */
   sight?:number
   /** What nobody may talk to just now. */
   calm?():boolean
   /** Not there, for as long as this is true. */
   hidden?(o:Placed):boolean
}
export class Fittings{
   readonly root=new T.Group()
   readonly props=new Map<Placed,T.Group>()
   readonly treasure:Treasure
   readonly sparks:Sparks
   readonly splash:Splash
   private readonly still=new T.Group()
   private readonly buckler:T.Mesh
   private readonly boons:Boons
   private readonly tools:Tools
   private readonly sword:Swordplay
   private was=0
   constructor(readonly g:Studio,readonly run:Told,readonly trim:Trim){
      const {u,shades,room,scene}=g,{book,journal}=run,wayside=new Wayside(u,trim.song,journal.reach)
      this.root.name='Fittings'
      for(const o of book.places){
         const prop=wayside.make(o.kind,o.mark)
         if(!prop)continue
         prop.rotation.y=o.angle??0;prop.position.copy(o.at)
         this.still.add(prop);this.props.set(o,prop)
      }
      this.treasure=new Treasure(u,book.items)
      this.sparks=new Sparks(u,trim.sparks)
      this.splash=new Splash(u)
      this.buckler=shield(u)
      room.hero.node.add(this.buckler)
      this.boons=new Boons(u,run,room.hero,this.buckler)
      this.tools=new Tools(u,run,room.hero,shades,trim.dusk??1)
      this.sword=new Swordplay(u,run,room.hero,shades)
      shades.register(this.buckler,2);shades.register(this.still,STILL)
      this.root.add(this.still)
      scene.add(this.root,this.treasure.root,this.boons.root,this.tools.root,this.sword.root,this.sparks.mesh,this.splash.root)
   }
   /** Something that joins the others and is only this island's. */
   stand(o:Placed,node:T.Group){node.rotation.y=o.angle??0;node.position.copy(o.at);this.still.add(node);this.props.set(o,node);return node}
   render(t:number){
      const {run,g,trim}=this,{trail,journal}=run,eye=g.camera.position,dt=clamp(t-this.was,0,.1),h=run.hero as never as Parameters<typeof showProp>[4]['h'],far=(trim.sight??74)**2
      this.was=t
      this.treasure.update(run,eye,t)
      this.sparks.draw(t,g.camera)
      this.splash.draw(run.spill as never)
      this.buckler.visible=!trail.prize
      if(this.buckler.visible)wearShield(this.buckler,g.room.hero.rig,run.hero as never)
      this.boons.render(t,dt,g.camera);this.tools.render(t,dt,g.camera);this.sword.render(t)
      // Lanterns are lit one by one here, in no order.
      const view={t,dt,h,eye,journal:{completed:-1,checkpoint:journal.checkpoint},trail:trail as never,awake:journal.flags.has(trim.known),calm:trim.calm?.()??true}
      for(const [o,prop] of this.props){
         prop.visible=o.at.distanceToSquared(eye)<far&&!trim.hidden?.(o)&&!(o.kind==='stall'&&twice(o as never,this.props.keys() as never,g.camera))
         if(prop.visible)showProp(o as never,prop,trail.unlocked(o),run.t-(trail.opened.get(o.id)??-8),view)
      }
   }
}
export {V}
