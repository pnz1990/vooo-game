import {hourAt} from '../../src/day'
import type {Edition,Tale} from '../../shell/ui/screen'
import type {Lore} from '../../shell/ui/song'
import {areas} from '../game/route'
import {drawChart,mapX,mapY} from './chart'

const sealsOf=({journal}:Tale)=>journal.completed<5?0:1+Number(journal.flags.has('sun'))*2+Number(journal.flags.has('moon'))*4
export const berry:Edition={
   title:'Berry Island',areas,last:'keeper',rest:'Jan’s little sprouts',again:'Back to Jan',
   guardian:'Jan',phrases:['E G C','E G C','D B C'],
   clear:'Your Berry Island lanterns, treasures and progress will be cleared. The other islands are kept.',
   ending:{stamp:'Berry Island · The Royal Garden',title:'Jan remembers',
      quote:'“I was big so I could shelter the little sprouts.”',
      words:'The Song of Sprouting is safe again.',saved:'Your journey is saved at the little sprouts.',
      unsaved:'The sprouts will keep your place for this visit.'},
   treasure:run=>run.book.items.filter(o=>o.kind==='gem').length+
      ['treasury','bounty'].reduce((n,id)=>n+run.trail.gold({id,at:run.hero.p,text:''}),0),
   stamp:run=>String(sealsOf(run)),
   chart:(canvas,run)=>drawChart(canvas,sealsOf(run)),
   hour:hourAt,
   mapX,mapY,
   lamps:{light1:'Hollow Hill',light2:'Strawberry Fields',light3:'The Old Canopy',light4:'The waterfall',light5:'The highlands',light6:'The Royal Garden',light7:'Jan’s gate'}
}
export const lore:Lore={level:1,island:'Berry Island',gate:'Royal Garden · Song gate',
   opened:'The gate is open! Put away the melodica to meet Jan.',first:'You did it! The trees remember their song.',
   second:'Beautiful! Now play those three again.'}
