import type {V} from '../../src/math'
import type {Run} from './run'

// What Pip says to somebody who has not got any further for a while. The
// goal in the corner says what to do. This says how.
export const tips:Record<string,string>={
   'Shoot the silver bell':'The bell hangs too high to reach. Look up at it. [shoot]!',
   'Shoot the bell over the pond':'It hangs right over the water. Go to the edge and look up. [shoot]!',
   'Shoot the bell under the rock':'Look up under the big rock. The bell hangs in its shadow. [shoot]!',
   'Hop up the floating stones':'They bob up and down. Jump when the next one is low!',
   // The hollows.
   'Turn the dewdrop until the light finds the fern':'Knock on the dewdrop with [shield]. The dots show where its light goes next!',
   'Send the light over here: shoot the first dewdrop':'The light has to follow us. Look back, and shoot the first dewdrop!',
   'Turn this dewdrop to the bud':'This drop is full of light now. Knock on it until it shines on the bud.',
   'Shoot the glowing fruit':'Something glows up there in the dark. Shoot it down for the glow-worm!',
   'Shoot the next fruit':'It only goes where fruit is ripe. Shoot the next one that glows!',
   // The trunk.
   'Break the amber in the doorway':'This amber is old and brittle. Knock on it four times, with pebbles or [shield]!',
   'Step into the wind':'The wind in the middle carries us. Walk in, then steer out over a ledge.',
   'Up over the fungus shelves':'The mushrooms on the wall are steps. Jump from one to the next!',
   'Shoot the little amber pane':'See the round window of amber? Two pebbles, and the wind blows higher.',
   'Quick, over the brittle bark':'That bark crumbles under our feet. Keep jumping, and never stop!',
   'Step onto the leaf':'When one leaf goes down, the other goes up. Stand on the near one!',
   'Shoot the drop of honey':'Honey is heavy! Shoot the drop, it falls on the far leaf, and ours goes up.',
   'Break the amber in the window':'Three pebbles will crack this window. Or knock with [shield]!',
   'Shoot the bell under the bough':'The bell hangs outside, under the bough. Step to the edge. [shoot]!',
   'Shoot the second bell':'There it hangs, under the bough. Step to the edge. [shoot]!',
   'Get the beetle to run into the amber':'Stand right in front of the amber. When the beetle charges, jump aside!',
   // The canopy.
   'Hold jump, and float into the wind':'Jump, then hold [jump] in the air: the parasol opens. Into the petals with us!',
   'Set the paper wheels spinning':'Paper wheels call the wind. Shoot all three of them!',
   'Leap onto the wind road':'See the stream of petals? Open the parasol in it, and it takes us along.',
   'Ring the dinner bell':'Shoot the dinner bell! The bees come flying, and their backs are soft.',
   'Hop from bee to bee':'Jump onto a bee. It throws us up again, straight on to the next one!',
   'Shoot the eye, and be quick':'Shoot the great eye from up here. Its door only stays open while it is awake!',
   // The terraces and the court.
   'Dance across on the stones':'The stones waltz in pairs. Wait until one comes by, and step on!',
   'Wake both of her eyes at once':'She has an eye on either side. Shoot one, run round, and shoot the other!',
   'Quick, the other eye!':'Run round to the other side, before the first eye shuts again!',
   'Ring the bells like the chime':'Listen: high, middle, low. Shoot the highest bell first!',
   'High, and then the middle one':'High, middle, low. The middle bell is next!',
   'The lowest bell hangs behind the wall':'The lowest bell hides behind the wall. That springy mushroom throws us over!',
   'Ring the lowest bell':'High, middle, low. Only the lowest one is missing!',
   'Read the Echo Tablet':'The stone with the notes knows the song for the gate. Go close to it!',
   'Play the waltz at the king’s gate':'Stand before the gate, take out the melodica, and play what the tablet shows.',
   'Up onto the king’s parasol, with the wind':'That wind goes all the way up. Open the parasol in it!'
}
// Half a minute at the same riddle, and he helps. After that he waits longer,
// because somebody may just be enjoying the view.
export const patience=30,again=55
export class Tips{
   private waited=new Map<string,number>()
   private deeds=-1
   private rest=0
   // Where he flies to while he says it.
   call?:V
   constructor(readonly r:Run){}
   reset(){this.call=undefined}
   step(tick:number){
      // Four times a second is often enough to ask.
      this.rest+=tick
      if(this.rest<.25)return
      const dt=this.rest,{r}=this,{journal:j,trail}=r,deeds=j.flags.size+j.completed*1000
      this.rest=0
      if(deeds!==this.deeds){this.deeds=deeds;this.waited.clear()}
      if(trail.busy||trail.prize||r.spill||r.down||r.trading||r.jan.story)return
      const aim=r.objective(),tip=tips[aim.hint]
      if(!tip)return
      const was=this.waited.get(aim.hint)??0,now=was+dt
      // Never into the middle of something else he is saying.
      if(now>=patience&&r.sayFor>0){this.waited.set(aim.hint,patience-1);return}
      if(now<patience){this.waited.set(aim.hint,now);return}
      this.waited.set(aim.hint,patience-again)
      r.speak(tip,6)
      this.call=aim.at.clone()
   }
}
