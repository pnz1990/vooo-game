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
export const areas=[area('The beginning',[0,0],'Nothing has been built here yet.')]
export const castle:Edition={
   title:'Blackberry Castle',areas,
   last:'top',rest:'The top',again:'Back to the top',
   guardian:'The Blackberry King',phrases:['Call','it','higher'],
   clear:'Your Blackberry Castle lanterns, treasures and progress will be cleared. The other islands are kept.',
   ending:{stamp:'Blackberry Castle',title:'It remembers',quote:'“…”',words:'…',saved:'Your journey is saved.',unsaved:'It will keep your place for this visit.'},
   treasure:run=>run.book.items.filter(o=>o.kind==='gem').length+Object.values(gold).reduce((n,o)=>n+o,0),
   stamp:run=>String(run.journal.completed),
   chart:(canvas,run)=>drawChart(canvas,here(run)),
   mapExtra:run=>here(run).errands.page(),
   hour:hourAt,mapX,mapY,lamps:lampName.castle
}
export const lore:Lore={level:10,island:'Blackberry Castle',gate:'Song of Homecoming',opened:'It has heard us.',first:'That is how it goes!',second:'Once more!'}
export const story={intro:STORY[10].intro as Line[]}
