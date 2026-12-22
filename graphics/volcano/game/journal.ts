import {Journal as Page} from '../../berry/game/journal'

export const logKey='vooo.volcano.journal.v1'
export const replayKey=logKey+'.replay'
export const available=5
// The climb opens one lantern at a time. Everything above the last released
// lantern is built and tested, but roped off until it has been looked at.
export const released=5
// Same page as Berry Island, bound to a chapter of its own. The shield and
// the melodica were both earned there, so every ascent begins with them.
export class Journal extends Page{
   protected override get key(){return this.replay?replayKey:logKey}
   constructor(data?:unknown,readonly replay=false){
      super(data)
      this.completed=Math.min(available,this.completed)
      this.flags.add('shield').add('melodica')
      // Earlier saves started at the foot. Keep both directions of the
      // ferry open for everyone who has already entered the mountain.
      if(this.completed>0)this.flags.add('sunBell').add('duskBell').add('lowDrum')
   }
   static override read(replay=false){
      try{return new Journal(JSON.parse(localStorage.getItem(replay?replayKey:logKey)??'null'),replay)}
      catch{return new Journal(undefined,replay)}
   }
}
