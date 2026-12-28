import {V} from '../math'
import type {Sfx} from '../../../src/audio/audio'

// The Light Spell. One burst, as bright as noon, and whatever is made of shadow has to go. It rests a little after that.
export const glows=1.15,widest=9.5,pauses=6
interface Caster{readonly journal:{carries(tool:string):boolean};readonly hero:{p:V};cue(kind:Sfx,at:V):void;speak(text:string,time?:number):void}
export class Gleam{
   age=9;rest=0
   readonly at=new V()
   constructor(private readonly r:Caster){}
   get known(){return this.r.journal.carries('gleam')}
   reset(){this.age=9;this.rest=0}
   cast(){
      const {r}=this;if(!this.known)return false
      if(this.rest>0){r.speak('It has to gather itself first.',1.2);return false}
      this.age=0;this.rest=pauses;this.at.copy(r.hero.p);this.at.y+=1;r.cue('gleam',r.hero.p);return true
   }
   step(dt:number){this.age+=dt;this.rest=Math.max(0,this.rest-dt)}
   /** How far it has spread by now, while it lasts. */
   get reach(){return this.age<glows?widest*(1-Math.exp(-6*this.age)):0}
   get power(){return this.age<glows?Math.min(1,this.age*14)*(1-(this.age/glows)**2):0}
   lights(p:V,more=0){const r=this.reach;return r>0&&this.at.distanceTo(p)<r+more}
}
