import {Group,type Object3D} from 'three'
import type {Fields} from '../render/field'
import type {Directory,Placed} from './directory'
import {Matter,type Mover} from './matter'

// An island while it is being built: where everything has its name, what one
// can stand on, and what one sees of it. It needs no screen, so the checks
// build the very same island as the game does.
export class Site<P extends Placed=Placed,F=never>{
   readonly root=new Group()
   /** Never moves again. Its shadow is only drawn once in a while. */
   readonly still=new Group()
   /** Moves, and so does its shadow. */
   readonly live=new Group()
   readonly matter=new Matter()
   constructor(readonly u:Fields,readonly book:Directory<P,F>){
      this.root.name='Island';this.still.name='What stands';this.live.name='What moves'
      this.root.add(this.still,this.live)
   }
   /** Drawn, and solid exactly where it is drawn. */
   set<O extends Object3D>(o:O,solid:boolean|((mesh:Object3D)=>boolean)=true){
      this.still.add(o)
      if(solid){const g=new Group();g.add(o);this.still.add(g);this.matter.add(g,typeof solid==='function'?solid as never:undefined)}
      return o
   }
   /** Drawn only. */
   show<O extends Object3D>(o:O,moves=false){(moves?this.live:this.still).add(o);return o}
   /** A thing that moves and carries whoever stands on it. */
   mover(o:Object3D,filter?:Parameters<Matter['mover']>[1]):Mover{this.live.add(o);return this.matter.mover(o,filter)}
}
