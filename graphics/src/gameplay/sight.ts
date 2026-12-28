import {damp,type V} from '../math'
import type {Sfx} from '../../../src/audio/audio'

// What he sees by. The Miner's Lamp from the mountains burns by itself wherever an island says that it is dark. Through
// the Walnut Goggles a false wall is only the ghost of one, and what nobody was meant to see is there after all. Neither
// changes what is solid: a false wall never held anybody, and a hidden step always did.
interface Seer{readonly journal:{carries(tool:string):boolean};readonly hero:{p:V};cue(kind:Sfx,at:V):void}
export class Sight{
   /** Are they on his nose? */
   worn=false
   /** How much of the truth one sees, and how bright the lamp burns, both from 0 to 1. */
   truth=0;lamp=0
   /** How dark it is where he stands. */
   gloom=0
   constructor(private readonly r:Seer){}
   get goggles(){return this.r.journal.carries('goggles')}
   get carriesLamp(){return this.r.journal.carries('lamp')}
   toggle(){if(!this.goggles)return false;this.worn=!this.worn;this.r.cue(this.worn?'lensOn':'lensOff',this.r.hero.p);return true}
   reset(){this.worn=false;this.truth=0}
   step(dt:number,gloom:number){
      this.gloom=gloom
      this.truth=damp(this.truth,this.worn?1:0,this.worn?7:11,dt);if(this.truth<.002)this.truth=0
      const lit=this.carriesLamp&&(gloom>.35||this.lamp>.5&&gloom>.22)
      if(lit&&this.lamp<.02)this.r.cue('lamp',this.r.hero.p)
      this.lamp=damp(this.lamp,lit?1:0,lit?4:3,dt);if(this.lamp<.002)this.lamp=0
   }
}
