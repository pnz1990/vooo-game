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
   area('The Landing',[0,-50],'A lake, a hill with a temple on it, and ways to everywhere.'),
   area('Lantern Falls',[-76,-1],'The water comes down so thin that one can see a light behind it.'),
   area('The Village of the Elders',[-50,50],'Three raisins sit here and remember. Each remembers something else.'),
   area('The Nodding Rock',[8,60],'Twice a minute a warm wind comes out of its caves.'),
   area('The Treetops',[66,42],'Bridges, vines and somebody who is very fast.'),
   area('The Turning Court',[73,8],'Three rings of stone. Somebody liked puzzles.'),
   area('The Grape Terraces',[45,-45],'Grapes as big as Vooo’s head. Some of them have got up and left.'),
   area('The Hill in the Lake',[0,0],'Moss, leaning stones, and a very old temple. The ground is warm.')
]
export const grape:Edition={
   title:'Grape Jungle',areas,
   last:'drum',rest:'The Vine Drum',again:'Back to the drum',
   guardian:'Grapezilla',phrases:['Boom','ba-boom','Boom','ba-boom','Boom'],
   clear:'Your Grape Jungle lanterns, treasures and progress will be cleared. The other islands are kept.',
   ending:{stamp:'Grape Jungle · Above the trees',title:'Grapezilla remembers',quote:'“Boom... ba-boom. There it is.”',
      words:'The whole jungle beats in time again.',saved:'Your journey is saved beside the drum.',unsaved:'The drum will keep your place for this visit.'},
   treasure:run=>run.book.items.filter(o=>o.kind==='gem').length+Object.values(gold).reduce((n,o)=>n+o,0),
   stamp:run=>[...run.journal.flags].filter(f=>f.startsWith('flame')||f==='container').sort().join()+run.journal.completed,
   chart:(canvas,run)=>drawChart(canvas,here(run)),
   mapExtra:run=>here(run).errands.page(),
   hour:hourAt,mapX,mapY,lamps:lampName.grape
}
export const lore:Lore={level:5,island:'Grape Jungle',gate:'The heart of the hill · Vine Drum',
   opened:'Something answered. Put away the melodica, and hold on tight.',first:'Did you feel that? It came from below.',second:'Once more, and slowly!'}
const tale=STORY[5]
export const story={intro:tale.intro as Line[],before:tale.before as Line[],after:tale.after as Line[]}
