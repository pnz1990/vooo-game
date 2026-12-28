import type {Lore} from '../../shell/ui/song'
import type {Edition,Tale} from '../../shell/ui/screen'
import {STORY,type Line} from '../../../src/game/story'
import {hourAt} from '../render/light'
import {lampName} from '../../world/names'
import {gold} from '../game/places'
import type {Run} from '../game/run'
import {drawChart,mapX,mapY} from './chart'

const here=(run:Tale)=>run as unknown as Run
const area=(name:string,mark:[number,number],blurb:string)=>({name,mark,label:mark,route:[],branches:[],blurb})
export const areas=[
   area('The Keyhole',[0,-46],'The way in, high up in the south wall.'),
   area('The Landing',[0,-25],'Moss, a lantern, and ways to everywhere.'),
   area('The Rolling Hill',[-54,0],'It has not rolled for a long time. Something is stuck.'),
   area('Behind the Hill',[-71,-8],'Nobody comes here. Somebody is crying.'),
   area('The Singing Steps',[50,-37],'Eight long crystals. Each has a note, if one lands on it.'),
   area('Nod',[60,5],'All the windows are lit, all night long.'),
   area('The Meadow',[61,27],'Good grass, and sheep that nobody has finished counting.'),
   area('The Coil',[-64,36],'High up in the corner. It used to go round.')
]
export const cotton:Edition={
   title:'Cotton Candy Caverns',areas,
   last:'lake',rest:'The lake',again:'Back to the lake',
   guardian:'Sir Floofalot',phrases:['Float','a','while','and','come','down'],
   clear:'Your Cotton Candy Caverns lanterns, treasures and progress will be cleared. The other islands are kept.',
   ending:{stamp:'Cotton Candy Caverns · By the lake',title:'Sir Floofalot remembers',quote:'“I was guarding nothing at all.”',
      words:'The crystals sing together again.',saved:'Your journey is saved beside the lake.',unsaved:'The lake will keep your place for this visit.'},
   treasure:run=>run.book.items.filter(o=>o.kind==='gem').length+Object.values(gold).reduce((n,o)=>n+o,0),
   stamp:run=>[...run.journal.flags].filter(f=>f.startsWith('works:')||f.startsWith('cane')||f==='container').sort().join()+run.journal.completed,
   chart:(canvas,run)=>drawChart(canvas,here(run)),
   mapExtra:run=>here(run).errands.page(),
   hour:hourAt,mapX,mapY,lamps:lampName.cotton
}
export const lore:Lore={level:6,island:'Cotton Candy Caverns',gate:'The lake · Lantern Lullaby',
   opened:'Something is coming up. Put away the melodica!',first:'Did you see that? The lake blinked.',second:'Once more, and very softly!'}
const tale=STORY[6]
const floof=(text:string,mood='happy')=>({who:'floof',text,mood}) as Line,pip=(text:string,mood='happy')=>({who:'pip',text,mood}) as Line
export const story={intro:tale.intro as Line[],
   before:[floof('Halt! None shall pass! I forget why … but NONE SHALL PASS!','angry'),pip('Pass where? This is a lake.'),floof('I have stood here for a hundred years, and I have not closed an eye. A knight never … haaaah … never yawns!','angry'),
      pip('That armour is too hard for us. But a lance as long as that has to get stuck somewhere!')],
   after:[floof('That song … I know that song. When it plays, I go up on my toes. Look! They do it by themselves.'),pip('And the lance?'),floof('What lance? Oh. I believe that I was only holding on to it. I was so afraid of falling over.'),
      floof('Forgive me, little musician. I was guarding nothing at all. There is something else that I am. If only it would come back to me …'),floof('The Hush rose to the mountains. Somebody very tall and very polite asked me the way there. But stay for a moment. I should like to dance for you.')]}
