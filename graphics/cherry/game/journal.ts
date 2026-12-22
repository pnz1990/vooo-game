import {Journal as Page} from '../../berry/game/journal'

export const logKey='vooo.cherry.journal.v1'
export const replayKey=logKey+'.replay'
export const available=5
// The sky opens one lantern at a time. What lies beyond the last released
// lantern stays behind a curtain of roots until it has been played.
export const released=3
// Shield and melodica were earned on the first two islands.
export class Journal extends Page{
   protected override get key(){return this.replay?replayKey:logKey}
   constructor(data?:unknown,readonly replay=false){
      super(data)
      this.completed=Math.min(available,this.completed)
      this.flags.add('shield').add('melodica')
   }
   static override read(replay=false){
      try{return new Journal(JSON.parse(localStorage.getItem(replay?replayKey:logKey)??'null'),replay)}
      catch{return new Journal(undefined,replay)}
   }
}
