import {Journal as Page,carried,slot,stored} from '../../src/gameplay/journal'

export const lanterns=9
// Whoever comes here first, by the address, has what the islands before this one give him: nobody would get far without.
export class Journal extends Page{
   constructor(data?:unknown,replay=false,others=0){
      super(data,'castle',replay,others)
      this.completed=Math.min(lanterns,this.completed)
      for(const tool of ['shield','melodica','sling','parasol','sword','boots','boomerang','bubble','rain','lamp','sled','summit','anchor','tide','gills','gleam','truth','deep'])if(!this.carries(tool))this.flags.add(tool)
   }
   static override read(replay=false){return new Journal(stored(slot('castle',replay)),replay,carried('castle',replay)).carry()}
}
