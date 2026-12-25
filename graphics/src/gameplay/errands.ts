import type {V} from '../math'

// An open island has no next lantern. It has errands: one that matters, and
// others that somebody would be glad about. They are written down as he hears
// of them, in any order, and the needle follows the one he is at.
export interface Aim{at:V;hint:string}
export interface Errand<R>{
   id:string
   title:string
   main?:boolean
   /** What the book says about it now. */
   note(r:R):string
   /** Has he heard of it? What matters is known from the beginning, unless it says otherwise. */
   known?(r:R):boolean
   done(r:R):boolean
   /** Where it goes on. Without one it only stands in the book. */
   aim?(r:R):Aim|undefined
   /** Is he at it just now? Then the needle shows this one before any other. */
   here?(r:R):boolean
   /** How many of how many. */
   tally?(r:R):readonly [number,number]
}
export class Errands<R>{
   constructor(readonly r:R,readonly list:readonly Errand<R>[]){}
   known(){return this.list.filter(e=>e.done(this.r)||(e.known?e.known(this.r):!!e.main))}
   get current():Errand<R>|undefined{
      const {r}=this,open=this.known().filter(e=>!e.done(r)&&e.aim)
      return open.find(e=>e.here?.(r))??open.find(e=>e.main)??open[0]
   }
   aim():Aim|undefined{const {r}=this,first=this.current?.aim?.(r);return first??this.known().find(e=>e.main&&!e.done(r))?.aim?.(r)}
   /** For the page with the chart. */
   page(){
      const {r}=this,safe=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),now=this.current
      return `<ul class="errands">${this.known().map(e=>{const done=e.done(r),t=e.tally?.(r);return `<li class="${done?'done':''}${e.main?' main':''}${e===now?' now':''}"><b>${safe(e.title)}</b>${t&&!done?`<i>${t[0]} / ${t[1]}</i>`:''}<span>${safe(done?'Done':e.note(r))}</span></li>`}).join('')}</ul>`
   }
}
