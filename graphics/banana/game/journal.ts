import {Journal as Page,slot,stored,carried} from '../../berry/game/journal'

export const logKey=slot('banana')
// Three lanterns can be lit so far. What lies behind it opens section by section.
export const available=3
export const released=3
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
