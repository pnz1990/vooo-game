import {V} from '../../src/math'
import type {Sfx} from '../../../src/audio/audio'
import type {Cut} from './blade'
import type {Stop} from './floor'

// On each of the first three islands stands a chest behind briars. Nobody can
// do anything about it when he first comes by. The thorn that cuts them grows
// in the cellar of the Banana Factory, and in each chest there is a rose for
// it. With every rose the thorn reaches a little further.
export const roses=['rose1','rose2','rose3'] as const
export const cageRadius=1.16,cageHeight=1.72
interface Spot{id:string;at:V}
interface Ground{
   readonly hero:{p:V;grounded:boolean}
   readonly journal:{flags:Set<string>;has(gift:string):boolean;carries(tool:string):boolean}
   readonly floor:{add(o:Stop):void}
   readonly sayFor:number
   dirty:boolean
   cue(kind:Sfx,at:V):void
   speak(text:string,time?:number,id?:string):void
}
const word=['','The first rose! It winds itself round the thorn, and the thorn grows a little.','A second rose! The thorn has grown again. One more is out there.',
   'The third rose! When every heart is full, the thorn sends out a wave of petals!']
export class RoseCage{
   // How long ago the briars were cut.
   age=99
   private told=false
   constructor(private readonly r:Ground,readonly chest:Spot){
      const {x,y,z}=chest.at
      for(let i=0;i<14;i++){const a=i/14*Math.PI*2;r.floor.add({x:x+Math.sin(a)*cageRadius,z:z+Math.cos(a)*cageRadius,radius:.29,bottom:y-.6,top:y+3.4,smallProp:true,when:()=>this.shut})}
   }
   private get cut(){return this.chest.id+':cut'}
   get shut(){return !this.r.journal.flags.has(this.cut)}
   // Nobody reaches through thorns.
   keeps(o:{id:string}){return this.shut&&o.id===this.chest.id}
   cuts():Cut[]{
      if(!this.shut)return []
      const {r,chest}=this,{x,z}=r.hero.p,d=Math.hypot(x-chest.at.x,z-chest.at.z)
      if(d>4)return []
      const k=d>.01?Math.min(1,cageRadius/d):0
      return [{id:this.cut,at:new V(chest.at.x+(x-chest.at.x)*k,chest.at.y+.9,chest.at.z+(z-chest.at.z)*k),cut:()=>{
         r.journal.flags.add(this.cut);r.dirty=true;this.age=0;r.cue('briar',chest.at)
      }}]
   }
   // What Pip says when it has been opened.
   open(o:{id:string}){
      if(o.id!==this.chest.id)return false
      this.r.speak(word[roses.filter(id=>this.r.journal.has(id)).length],6.4)
      return true
   }
   step(dt:number){
      this.age+=dt
      const {r,chest}=this
      if(this.told||!this.shut||r.sayFor>.3||!r.hero.grounded||chest.at.distanceToSquared(r.hero.p)>3.6**2)return
      this.told=true
      r.speak(r.journal.carries('sword')?'Briars! Those are something for the thorn. [shoot] when we are close.':'Briars all round it. An acorn shield is no good against those. We will be back with something sharper!',5.2,'briars')
   }
}
