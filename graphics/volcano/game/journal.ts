import {Journal as Page} from '../../berry/game/journal'

export const logKey='vooo.volcano.journal.v1'
export const available=5
// The climb opens one lantern at a time. Everything above the last released
// lantern is built and tested, but roped off until it has been looked at.
export const released=2
// Same page as Berry Island, bound to a chapter of its own. The shield and
// the melodica were both earned there, so every ascent begins with them.
export class Journal extends Page{
   protected override get key(){return logKey}
   constructor(data?:unknown){
      super(data)
      this.completed=Math.min(available,this.completed)
      this.flags.add('shield').add('melodica')
   }
   static override read(){
      try{return new Journal(JSON.parse(localStorage.getItem(logKey)??'null'))}
      catch{return new Journal()}
   }
}
