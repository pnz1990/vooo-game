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
      then:r=>{const o=r.book.get('bubble');if(!r.journal.carries('bubble')){r.trail.receive(o);r.bubble.rest=0}}},
   {id:'praline',name:'Praline',tall:1.35,tone:59,away:r=>r.journal.flags.has('home'),
      says:r=>{
         const f=r.journal.flags
         if(!f.has('met:nod'))return [
            'Good morning! Or good night. We stopped telling them apart a hundred years ago.',
            'This is Nod. Nobody sleeps here. We have tried milk, and sheep, and the big bed over there.',
            'There used to be a sound, when I was small. One lay down, and it came from everywhere, round and round. I never heard how it ended.',
            pip('Because you were asleep by then!'),
            'It is on the old tablet, behind the houses. But a song like that needs more than one voice. The hill, the Steps, the Coil … they all had a part in it.'
         ]
         if(r.jan.song&&!r.jan.awake)return ['Somebody is standing on the lake? With a lance? Then he cannot sleep either, poor thing.']
         if(r.great.all)return ['I can hear them, all three! Now somebody should play them the Lullaby, down by the lake. I would only fall over.']
         if(!f.has('lullaby'))return ['The tablet stands behind the houses, in the south-east. Play it softly.']
         return [['The hill rolls as soon as nothing sticks under it. In the west.','The Steps want to be jumped on. In the south-east. They tell you how.','The Coil is up in the north-west. The frogs know how one gets there.'].filter((_,i)=>!r.great.has((['hill','steps','coil'] as const)[i]))[(r.journal.clock/15|0)%(3-r.great.done)]]
      },
      then:r=>{r.journal.flags.add('met:nod');r.dirty=true}},
   {id:'nougat',name:'Nougat',tall:1.25,tone:66,away:r=>r.journal.flags.has('home'),
      says:r=>{
         const f=r.journal.flags,out:string[][]=[]
         if(!r.journal.carries('rain'))out.push(['I hear everything, because I am always awake. Behind the Rolling Hill somebody cries. Every night. I would go and look, but it runs away.'])
         if(!f.has('bale'))out.push(['There is a bale of floss by the stream, south of here. It has eaten my fork. And in the middle of it something shines!'])
         if(!f.has('counted'))out.push(['Dame Dragée is up in the meadow, counting. She has been at seven since Tuesday.'])
         if(!f.has('mobile'))out.push(['Little Nonpareil sits by the lake, in the north, and looks up all day. There are seven stars on threads. They say they wait for the moon.'])
         if(!r.journal.inventory.has('star3'))out.push(['Somebody made a bed on the clouds, in the west of the lake. It is wonderful up there. One only must not stand still on the way.'])
         return out.length?out[(r.journal.clock/12|0)%out.length]:['I have nothing left to tell. That has never happened to me. I am getting … a little …']
      },
      then:r=>{const f=r.journal.flags;f.add('met:nougat');r.dirty=true}},
   {id:'dragee',name:'Dame Dragée',tall:1.5,tone:55,away:r=>r.journal.flags.has('counted')||r.journal.flags.has('home'),
      says:r=>r.journal.flags.has('met:dragee')?r.flock.counted?[`That makes ${['','one','two','three','four','five','six'][r.flock.counted]}. Haaah … do not stop now!`]:r.weather.raining?['They do not run away from you in the rain! They want to stand under you. How nice.']:['Get behind them, dear, and walk. They always go to where you are not.']:[
         'One … two … no, that one I had already.',
         'I count sheep, dear. It is said to help. But they will not stand still, and they all look alike!',
         'If they went through that little gate, one after the other, over the bar … then I could count them properly.',
         pip('Seven sheep, and one gate. We can do that!'),
         'They are shy. And one of them is black, and does everything the other way round.'
      ],
      then:r=>{r.journal.flags.add('met:dragee');r.dirty=true}},
   {id:'nonpareil',name:'Nonpareil',tall:.95,tone:79,away:r=>r.journal.flags.has('home'),
      says:r=>{
         const f=r.journal.flags
         if(f.has('mobile'))return ['They are all awake! Look! LOOK! Now I shall never sleep. That is quite all right.']
         if(r.journal.carries('boomerang'))return f.has('told:stars')?['All seven at once! They only stay awake for a little while, so you have to be quick.']:[
            'You have the MOON?',
            'Then throw it at them! They ring when the moon goes by. All seven, before the first one falls asleep again!']
         return [
            'Shh. I am watching the stars. The real ones up there are only painted. But these seven hang on threads.',
            'When the moon comes by they ring, says my grandmother. But the moon has fallen down. One can see the hole.',
            pip('Then it must be lying somewhere!')]
      },
      then:r=>{const f=r.journal.flags;f.add('met:nonpareil');if(r.journal.carries('boomerang'))f.add('told:stars');r.dirty=true}}
]
