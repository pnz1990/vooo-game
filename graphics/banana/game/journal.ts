import {Journal as Page,slot,stored,carried} from '../../src/gameplay/journal'

export const logKey=slot('banana')
// Five lanterns on the way, and the sixth is lit when everybody goes home.
export const available=6
export const released=6
// Shield, melodica, slingshot and parasol were earned on the way here. Without
// them nobody would get far, so whoever comes here first has them as well.
export class Journal extends Page{
   constructor(data?:unknown,replay=false,others=0){
      super(data,'banana',replay,others)
      this.completed=Math.min(available,this.completed)
      this.flags.add('shield').add('melodica').add('sling').add('parasol')
   }
   static override read(replay=false){
      return new Journal(stored(slot('banana',replay)),replay,carried('banana',replay)).carry()
   }
}
