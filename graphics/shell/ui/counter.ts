import {glyph} from './emblems'
import {button} from './kit'
import type {Stall,Ware} from '../../src/gameplay/stall'

// The page at the counter: what there is, what it costs, and what Moss says.
const art:Record<string,string>={
   pie:'<path d="M4 17Q16 7 28 17L25 25H7Z" fill="#d89a4e" stroke="#ffe3b0"/><path d="M8 17Q16 11 24 17M12 13L17 19M20 13L15 19" stroke="#a51f36" stroke-width="2.4"/>',
   chart:'<path d="M7 6H25V26H7Z" fill="#f3e3bd" stroke="#8a5a36"/><path d="M4 4H28V8H4ZM4 24H28V28H4Z" fill="#d9bf8a" stroke="#8a5a36"/><path d="M10 21Q12 13 16 17T21 12" stroke="#c4524c" stroke-width="2" stroke-dasharray="2 3"/><path d="M20 10L24 14M24 10L20 14" stroke="#c4524c" stroke-width="2"/>',
   whistle:'<path d="M3 20Q12 5 29 8Q27 24 9 24Z" fill="#6ea645" stroke="#d6eea0"/><path d="M5 20Q15 14 27 9" stroke="#d6eea0"/><path d="M9 24Q8 29 14 29" stroke="#c4524c"/>',
   band:'<path d="M6 5Q9 14 16 15Q23 14 26 5" stroke="#a24c43" stroke-width="3.4"/><path d="M16 15V28" stroke="#8a5a36" stroke-width="4.4"/><path d="M16 17Q5 15 6 5M16 17Q27 15 26 5" stroke="#8a5a36" stroke-width="3"/><ellipse cx="16" cy="8" rx="4" ry="3" fill="#ffd87a" stroke="#fff3c8"/><path d="M6 5Q11 7 12.4 8M26 5Q21 7 19.6 8" stroke="#ff9a6a" stroke-width="2"/>',
   sip:'<path d="M9 4H14V8L18 13Q20 20 11.5 21Q3 20 5 13L9 8Z" fill="#4cc8cf" stroke="#e9fff4"/><path d="M20 13H24V16L27 20Q29 27 22 28Q15 27 17 20L20 16Z" fill="#7fe0dd" stroke="#e9fff4"/>'
}
const scarf=(a:number,b:number)=>{const c=(n:number)=>'#'+n.toString(16).padStart(6,'0');return `<path d="M16 15Q24 17 28 27L21 29Q18 22 11 18Z" fill="${c(a)}" stroke="${c(b)}"/><path d="M3 11Q4 5 16 5T29 11Q28 18 16 18T3 11Z" fill="${c(a)}" stroke="${c(b)}"/><path d="M8 10Q16 14 24 10" stroke="${c(b)}"/><path d="M22 25L26 23.6" stroke="${c(b)}"/>`}
const icon=(o:Ware)=>`<svg width="38" height="38" viewBox="0 0 32 32" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${o.tint?scarf(...o.tint):art[o.id]??scarf(0x2672ae,0xfff3e4)}</svg>`
export function counter(stall:Stall){
   const row=(o:Ware)=>{
      const state=stall.state(o),price=`${glyph.gem}<b>${o.price}</b>`
      const tag=state==='bought'?'Yours':state==='worn'?'Wearing':state==='owned'?'Wear':state==='needs'?'Needs a flask':state==='full'?'Hearts full':price
      return `<button type="button" class="ware ${state}" data-op="buy:${o.id}" aria-label="${o.name}, ${o.does} ${state==='buy'||state==='poor'?o.price+' gems':tag}">${icon(o)}<span><strong>${o.name}</strong><small>${o.does}</small></span><i>${tag}</i></button>`
   }
   return `<section class="page market"><span class="stamp">Moss, who trades</span>
      <p class="patter" role="status">“${stall.says}”</p>
      <div class="shelf">${stall.shelf.map(row).join('')}</div>
      <div class="buttons"><span class="loot">${glyph.gem} ${stall.purse}</span>${button('back','Goodbye, Moss','gold')}</div></section>`
}
