import {closed,glyph} from './emblems'
import {button} from './kit'
import type {V} from '../../src/math'
import type {Gifts} from '../../src/gameplay/gifts'

// What Moss's chart and the leaf whistle add to the map of an island: marks
// for what is still to be found, and lanterns that take him along.
export function legend(gifts:Pick<Gifts,'marks'|'lit'|'grounded'|'owns'>,spot:(at:V)=>[x:number,y:number],names:Record<string,string>={}){
   const {marks}=gifts,lit=gifts.grounded?gifts.lit:[]
   const place=(at:V)=>{const [x,y]=spot(at);return `left:${(Math.max(14,Math.min(916,x))/9.3).toFixed(2)}%;top:${(Math.max(14,Math.min(916,y))/9.3).toFixed(2)}%`}
   const pins=marks.map(o=>`<i class="mark" style="${place(o.at)}" title="${o.star?'Star Seed':'Closed chest'}">${o.star?glyph.seed:closed}</i>`).join('')+
      lit.map(o=>button('fly:'+o.id,'','lamp',names[o.id]??'Lantern').replace('<button','<button style="'+place(o.at)+'"')).join('')
   const words=(gifts.owns('chart')?`<p class="legend">${marks.length?`${closed} chest &nbsp; ${glyph.seed} Star Seed`:'Every chest and every Star Seed is found!'}</p>`:'')+
      (lit.length?'<p class="legend">Tap a glowing lantern: the leaf takes you there.</p>':'')
   return {pins,words}
}
