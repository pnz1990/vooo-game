import type {Person} from '../../src/gameplay/folk'
import type {Run} from './run'

// Who cannot sleep in here.
const pip=(text:string)=>({who:'pip' as const,text})
const later=[
   ['Drip. That means hello.'],
   ['If you play it anywhere else, will you tell them that it was mine?'],
   ['I used to think that I was in the way. Now I think I was only in the wrong places.'],
   ['Sheep of floss get very thin in the rain. They do not mind. They say it tickles.']
]
export const people:Person<Run>[]=[
   {id:'drizzle',name:'Drizzle',tall:1.9,tone:76,away:r=>!r.drizzle.friend&&!r.drizzle.here,
      says:r=>{
         const f=r.journal.flags
         if(!r.journal.carries('rain'))return f.has('met:drizzle')?['You are back. And you stand so nicely still. Shall I sing it once more?']:[
            'You … you do not run away?',
            'Everybody runs away from me. Where I cry the floss melts, and then somebody has no roof any more.',
            pip('It is only water. We are used to worse.'),
            'I have a song for it. When I sing it, it is not crying at all. Then it is rain.',
            'Do you want to hear it? It goes down, like drops do.'
         ]
         if(!f.has('told:bale')&&!f.has('bale'))return [
            'That was my song! And it came out of a person!',
            'In the east, by the stream, there is a bale of floss as high as a house. Something in it shines. I would so much have liked to see what.',
            'But they said I had better not come any closer.',
            pip('Then we shall go and rain on it for you!')
         ]
         if(f.has('moon')&&!f.has('told:moon'))return ['The moon was in it? And it comes back when one throws it?','That is nice. Things ought to come back.']
         return later[(r.journal.clock/20|0)%later.length]
      },
      then:r=>{
         const f=r.journal.flags;f.add('met:drizzle');r.dirty=true
         if(!r.journal.carries('rain')){r.lesson='rain';r.teaching=true;return}
         if(f.has('moon'))f.add('told:moon')
         f.add('told:bale')
      }},
   {id:'bubble',name:'Gloop',tall:1,tone:52,
      says:r=>r.journal.carries('bubble')?r.great.has('coil')?['It ticks again! I had completely forgotten that it used to tick.','Gumbo has blown a bubble in the same beat. He does not know it.']:[
            'Shield up, and breathe out. Then you are inside. Or press the button with the bubble.',
            'It lasts for one minute. In a minute one can get as far as the key.'
         ]:[
            'Oh! Did Gumbo blow you up here? He does that. I am his sister. I got off here in spring, and I like the view.',
            'At the far end stands a key. When it was last wound the whole cave went to sleep like that. Snap!',
            pip('Then why does nobody wind it?'),
            'Because of the needles. They never stop. With gum round you nothing gets at you, but gum is Gumbo’s. Mine is a spell.',
            'Watch my mouth. You breathe in … and then you think of something round.'
         ],
      then:r=>{const o=r.book.get('bubble');if(!r.journal.carries('bubble')){r.trail.receive(o);r.bubble.rest=0}}}
]
