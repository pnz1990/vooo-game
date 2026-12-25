import {Journal as Page,slot,stored,carried} from '../../src/gameplay/journal'

export const logKey=slot('cherry')
export const replayKey=slot('cherry',true)
export const available=5
// The sky opens one lantern at a time. What lies beyond the last released
// lantern stays behind a curtain of roots until it has been played.
export const released=6
// Shield and melodica were earned on the first two islands.
export class Journal extends Page{
   constructor(data?:unknown,replay=false,others=0){
      super(data,'cherry',replay,others)
      this.completed=Math.min(available,this.completed)
      this.flags.add('shield').add('melodica')
   }
   static override read(replay=false){
      return new Journal(stored(slot('cherry',replay)),replay,carried('cherry',replay)).carry()
   }
}
