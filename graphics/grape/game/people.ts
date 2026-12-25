import {V} from '../../src/math'
import type {Person} from '../../src/gameplay/folk'
import {Brood,type Child} from '../../src/gameplay/brood'
import {stones} from '../stage/hill'
import {dell,ground,terraces,village} from '../stage/land'
import {houses,pot} from '../stage/village'
import {flames} from './errands'
import type {Place} from './places'
import type {Run} from './run'

// ------------------------------------------- those who live round the lake
const lit=(r:Run)=>flames.filter(([id])=>r.journal.flags.has(id)).length
const C='Currant',O='Corinth',S='Old Sultana'
const say=(name:string,text:string)=>({who:'grape' as const,name,text}),pip=(text:string)=>({who:'pip' as const,text})
const gossip=[
   [say(O,'In my day the hill was further to the left.'),say(C,'Hills do not walk, Corinth.'),say(O,'That is what I told the hill.')],
   [say(C,'At night it roars up there. ROOOAR! Then it stops, and then it sneezes.'),say(S,'Monsters do not sneeze, Currant.'),say(C,'This one has a cold!')],
   [say(S,'My grandmother used to say: under the vines beats a drum, and as long as it beats, the jungle sleeps well.'),say(O,'WHAT DOES SHE EAT?'),say(S,'BEATS, Corinth.')],
   [say(O,'The ground was warm again this morning. Good for my feet.'),say(C,'He thinks somebody heats the lake for him.')]
]
// And when the hill has been for a walk.
const after=[
   [say(O,'Hills do not walk, they said. HA!'),say(C,'It went for ONE walk, Corinth. In a thousand years.'),say(S,'And it winked at me when it came back.')],
   [say(C,'So the painter could do hills after all.'),say(S,'He could. It was us who could not do pictures.')],
   [say(S,'Do you hear it? Boom, ba-boom. Now I know what my grandmother meant.'),say(O,'WHAT DID SHE EAT?'),say(S,'Good night, Corinth.')]
]
/** What the three make of the three walls. */
const readings=[
   [say(S,'You have read the wall by the court! What is on it?'),pip('A purple lady, as high as the sun, and people who wave at her.'),say(C,'That is the MONSTER! And the people are running away!'),say(O,'They are waving. My grandfather is the one on the left.')],
   [say(S,'The wall in the north! And?'),pip('A hill that is asleep, and people who play the drum for it.'),say(C,'With a nose? The painter was no good at hills.'),say(S,'It is hard to get hills right. They will not sit still.')],
   [say(S,'And the wall in the south, what does that one say?'),pip('They build the temple. And inside the hill there is something red, and it beats.'),say(C,'That will be the cellar.'),say(O,'I always said that the cellar is damp.')]
]
export const wallsRead=(r:Run)=>[0,1,2].filter(i=>r.journal.flags.has('wall'+i))
const untold=(r:Run)=>wallsRead(r).find(i=>!r.journal.flags.has('told:'+i))
export const people:Person<Run>[]=[
   {id:'elders',name:S,tall:1.15,tone:45,
      says:r=>{
         const f=r.journal.flags,n=lit(r)
         if(!f.has('met:elders'))return [
            say(C,'Halt! Who goes there? If it has teeth, we are not at home!'),
            say(O,'It is a boy. He has a piano on his back.'),
            say(S,'A melodica, Corinth. Welcome, little musician. We three know everything there is to know about this jungle.'),
            say(C,'There is a MONSTER in the temple! As big as a house!'),say(O,'It has three heads. I counted them twice, so six.'),
            say(S,'It has a shadow. Nobody has seen more of it than that. The temple door opens for four flames: water, breath, stone and leaves.'),
            pip('West, north, east, and high up. In any order we like!')
         ]
         const wall=untold(r)
         if(wall!==undefined){
            const all=[0,1,2].every(i=>i===wall||f.has('told:'+i))
            return [...readings[wall],...all?[say(S,'Three walls, and at last I know what is on them. I still do not know what it means. But that was worth something.'),say(S,'It fell into my knitting last spring, straight from the sky. Take it!')]:[]]
         }
         if(!f.has('walls:asked')&&!f.has('walls'))return [
            say(S,'You have young eyes. Round the lake stand three painted walls, older than my grandmother. One by the Turning Court, one in the north, and one in the south, behind the dell.'),
            say(S,'Dry vines have grown over all of them. Nobody has read them since.'),say(C,'Burn them, I always say.'),say(O,'THE WALLS?'),say(S,'The vines, Corinth. Come and tell us what is on them!')]
         if(n===4&&!f.has('told:door'))return [say(S,'All four flames! The door stands open.'),say(C,'We would come along. But somebody has to guard the bench.')]
         const list=f.has('mama')?after:gossip
         return list[(r.journal.clock/20|0)%list.length]
      },
      then:r=>{
         const f=r.journal.flags,wall=untold(r)
         if(!f.has('met:elders'))f.add('met:elders')
         else if(wall!==undefined){f.add('told:'+wall);f.add('walls:asked');if([0,1,2].every(i=>f.has('told:'+i))){f.add('walls');r.cue('levelComplete',r.hero.p)}}
         else if(!f.has('walls:asked')&&!f.has('walls'))f.add('walls:asked')
         else if(lit(r)===4)f.add('told:door')
         r.dirty=true
      }},
   {id:'mama',name:'Mama Muscat',tall:1.25,tone:52,
      says:r=>{
         const f=r.journal.flags,b=r.brood
         if(f.has('mama')&&f.has('muscat')&&(r.journal.clock/20|0)%2)return ['A FOOT! As big as my kitchen, and right over the soup! And then it wiggled its toes and went away again.','Not a drop spilt. She has good manners, for a hill.']
         if(f.has('muscat'))return ['Listen to them. Do, Re, Mi, Fa, Sol, all day long. I would not want to miss a note of it.']
         if(b.complete)return ['Do, Re, Mi, Fa and Sol! All five! Come here and let me count you again.','This fell into the soup last night, straight from the sky. It is nothing for cooking. You have earned it!']
         if(f.has('met:mama'))return [b.found?`${['','One','Two','Three','Four','Five'][b.found]} of them ${b.found>1?'are':'is'} back! ${['','Four','Three','Two','One','None'][b.found]} still ${b.found===4?'has':'have'} an idea of a hiding place that is much too good.`:'Five of them, and not a sound! When they are quiet I worry.',
            'They cannot keep from giggling when somebody comes near. Prick up your ears!']
         return ['Five children, and all five are playing hide-and-seek. For two days!','Do, Re, Mi, Fa and Sol. They are so good at it that I cannot find a single one.','If you come across them: they will follow you home. They always follow whoever wins.']
      },
      then:r=>{
         const f=r.journal.flags
         if(r.brood.complete&&!f.has('muscat')){f.add('muscat');r.cue('levelComplete',r.hero.p)}
         f.add('met:mama');r.dirty=true
      }}
]
// Where the little ones hide. Everyone sings a note of the scale.
const hide=(x:number,n:number,look:readonly [number,number],y=ground(x,n))=>({at:new V(x,y,-n),yaw:Math.atan2(look[0]-x,-(look[1]-n))})
const step=stones[8],row=(k:number,deg:number,out:number)=>{const d=terraces.from+terraces.deep*k+out,a=deg*Math.PI/180;return hide(Math.sin(a)*d,Math.cos(a)*d,[0,0])},back=houses[3]
export const children:Child[]=[
   {id:'do',name:'Do',tone:60,...hide(back.x-2.3,back.n+1.7,[village.x,village.n+4])},
   {id:'re',name:'Re',tone:62,...hide(dell.x-1.2,dell.n-7.4,[dell.x,dell.n])},
   {id:'mi',name:'Mi',tone:64,...hide(step.x,step.n,[-30,-40],step.y)},
   {id:'fa',name:'Fa',tone:65,...row(2,150.5,3.9)},
   {id:'sol',name:'Sol',tone:67,...hide(76.6,27.2,[66,43])}
]
const home=children.map((_,i)=>{const x=pot.x-1.5+.02*i,n=pot.n-2.0+i*.72;return new V(x-.35*Math.abs(i-2),ground(x,n),-n)})
export const broodOf=(r:Run)=>new Brood<Place>(r,{children,home,yaw:-Math.PI/2,
   hint:'Did you hear that? Somebody is giggling.',
   counts:(n,who)=>r.journal.flags.has('met:mama')?n===5?`${who.name}! That makes five. Now home with all of them!`:`Found! That is ${who.name}. ${5-n} more ${n===4?'is':'are'} hiding somewhere.`:`"You found me! I am ${who.name}. Now I have to come with you, those are the rules."`})
