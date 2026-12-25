import {Journal as Page,carried,slot,stored} from '../../src/gameplay/journal'

export const logKey=slot('grape')
export const lanterns=7
// Everything he found on the four islands before this one. Whoever comes here
// first, by the address, has the tools as well: nobody would get far without.
export class Journal extends Page{
   constructor(data?:unknown,replay=false,others=0){
      super(data,'grape',replay,others)
      this.completed=Math.min(lanterns,this.completed)
      for(const tool of ['shield','melodica','sling','parasol','sword'])if(!this.carries(tool))this.flags.add(tool)
   }
   static override read(replay=false){return new Journal(stored(slot('grape',replay)),replay,carried('grape',replay)).carry()}
}
