import {berryLore,type Lore} from '../../berry/ui/song'
import type {Edition} from '../../berry/ui/screen'
import {STORY,type Line} from '../../../src/game/story'
import {hourAt} from '../game/sky'
import {areas} from '../game/route'
import {drawChart,mapX,mapY} from './chart'

export const volcano:Edition={
   title:'Strawblaze Volcano',areas,
   location:run=>(run.t===0?['home','isletLight'].includes(run.journal.checkpoint):
      run.hero.p.z>24&&run.hero.p.x< -13)?{
      name:'The Hanging Gardens',
      blurb:'Ring the Sun Bell, cross the little bridge to the Bell of Dusk, then beat the drum to call the sky ferry.'
   }:areas[run.section],last:'drum',rest:'The mountain’s drum',again:'Back to the drum',
   guardian:'The Triplets',phrases:['A A A','C B A','A A E'],
   clear:'Your Strawblaze Volcano lanterns, treasures and progress will be cleared. Your progress on the other islands is kept.',
   ending:{stamp:'Strawblaze Volcano · The Crater',title:'The Triplets remember',
      quote:'“We stopped... and we are still here!”',
      words:'The mountain rumbles in time again.',saved:'Your journey is saved beside the drum.',
      unsaved:'The drum will keep your place for this visit.'},
   treasure:run=>run.book.items.filter(o=>o.kind==='gem').length+
      ['jam','cellar','coffer','hoard','drift'].reduce((n,id)=>n+run.trail.gold({id,at:run.hero.p,text:''}),0),
   stamp:run=>['sunBell','duskBell','lowDrum'].map(x=>Number(run.journal.flags.has(x))).join('')+run.journal.completed,
   chart:(canvas,run)=>drawChart(canvas,run.journal.flags,run.journal.completed),
   hour:hourAt,
   mapX,mapY,
   lamps:{isletLight:'The islet',footLight:'Cinder Slopes',light1:'The mountain’s door',organLight:'The brass keys',light2:'The far shore',light3:'The shoulder',light4:'The old mine',light5:'The rim'}
}
export const lore:Lore={...berryLore,level:2,island:'Strawblaze Volcano',gate:'The Crater · Song gate',
   opened:'The gate is open! Put away the melodica to meet the Triplets.',first:'You did it! The mountain knocked back.',
   second:'Now it climbs. Three more!'}

// The same scenes as the 2D volcano. Only the line about holding Down
// had to change, because the shield is held differently here.
const tale=STORY[2]
export const story={
   intro:tale.intro,
   before:[tale.before![0],{who:'pip',text:'Only one of them glows at a time. Dodge its leap, then jump on it! Your shield sends their seeds straight back.'} as Line],
   after:tale.after!
}
