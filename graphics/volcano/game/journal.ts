import {Journal as Page,slot,stored,carried} from '../../src/gameplay/journal'

export const logKey=slot('volcano')
export const replayKey=slot('volcano',true)
export const available=5
// The climb opens one lantern at a time. Everything above the last released
// lantern is built and tested, but roped off until it has been looked at.
export const released=5
// Same page as Berry Island, bound to a chapter of its own. The shield and
// the melodica were both earned there, so every ascent begins with them.
export class Journal extends Page{
   constructor(data?:unknown,replay=false,others=0){
      super(data,'volcano',replay,others)
      this.completed=Math.min(available,this.completed)
      this.flags.add('shield').add('melodica')
      // Earlier saves started at the foot. Keep both directions of the
      // ferry open for everyone who has already entered the mountain.
      if(this.completed>0)this.flags.add('sunBell').add('duskBell').add('lowDrum')
      if(this.completed>=2||this.flags.has('bellows'))this.flags.add('key1').add('key2').add('key3')
      if(['seal1','seal2','seal3'].every(id=>this.flags.has(id)))this.flags.add('crucible')
   }
   static override read(replay=false){
      return new Journal(stored(slot('volcano',replay)),replay,carried('volcano',replay)).carry()
   }
}
