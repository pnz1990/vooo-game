import type {V} from '../../src/math'
import type {Journal} from './journal'

interface Finder {
   journal:Journal
   cue(kind:'heartContainer'|'itemGet',at:V):void
   speak(text:string,time?:number):void
}

// Called once, immediately after a previously unclaimed seed is recorded.
// Never freeze the simulation here. Several seeds are caught mid-jump.
export function rewardSeed(run:Finder,at:V){
   const j=run.journal
   if(j.seeds===3){
      j.hearts=j.maxHearts
      run.cue('heartContainer',at)
      run.speak('All three Star Seeds! Our new heart goes everywhere with us.',4.12)
   }else{
      run.cue('itemGet',at)
      run.speak(j.seeds===2?'Two Star Seeds! One more for a Heart Container.':'A Star Seed! Three on this island grow a new heart.')
   }
}
