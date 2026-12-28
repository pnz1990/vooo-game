// He has two hands: one tool for what is far away, one for what is near, and the shield on his arm. Whatever else he
// owns stays in the satchel until he takes it out, or until he needs it, as the parasol in the air or the lamp in the dark:
// nobody walks about with all of it on him. He has one spell on his lips, and there is room for one thing on his back, or
// for none. A flag remembers what he has chosen, and it goes from island to island.
export type Hand='far'|'near'|'spell'|'back'
export interface Tool{id:string;hand:Hand;name:string;does:string}
export const tools:readonly Tool[]=[
   {id:'sling',hand:'far',name:'Slingshot',does:'Flies far, and hits one thing.'},
   {id:'boomerang',hand:'far',name:'Moon Boomerang',does:'Hits everything on its way, and brings things along.'},
   {id:'sword',hand:'near',name:'Thorn Sword',does:'Cuts whatever is close.'},
   {id:'anchor',hand:'near',name:'Anchor Hammer',does:'Breaks what has a crack in it. Under water it keeps Vooo on the ground.'},
   {id:'bubble',hand:'spell',name:'Bubble Spell',does:'For a minute nothing can hurt Vooo. Then it needs a rest.'},
   {id:'gleam',hand:'spell',name:'Light Spell',does:'A burst of light. Shadows cannot stand it.'},
   {id:'melodica',hand:'back',name:'Blue melodica',does:'On his back. He plays it either way.'},
   {id:'parasol',hand:'back',name:'Parasol',does:'On his back. It opens in the air either way.'}
]
interface Owner{flags:Set<string>;carries(tool:string):boolean}
const mark='hand:',bare=mark+'none'
export const isHand=(flag:string)=>flag.startsWith(mark)
/** What he could take into that hand. */
export const choices=(j:Owner,hand:Hand)=>tools.filter(t=>t.hand===hand&&j.carries(t.id))
/** What is in it. Whoever has never chosen holds what he found first. */
export function held(j:Owner,hand:Hand){
   if(hand==='back'&&j.flags.has(bare))return undefined
   let first:Tool|undefined
   for(const t of tools)if(t.hand===hand&&j.carries(t.id)){if(j.flags.has(mark+t.id))return t;first??=t}
   return first
}
/** Takes it out. What is on his back already goes away again. */
export function hold(j:Owner,id:string){
   const t=tools.find(o=>o.id===id)
   if(!t||!j.carries(id))return undefined
   if(t.hand==='back'){if(held(j,'back')===t){j.flags.add(bare);return t}j.flags.delete(bare)}
   for(const o of tools)if(o.hand===t.hand)j.flags.delete(mark+o.id)
   j.flags.add(mark+id);return t
}
/** The next one along. */
export function swap(j:Owner,hand:Hand='far'){
   const all=choices(j,hand),i=all.indexOf(held(j,hand)!)
   return all.length>1?hold(j,all[(i+1)%all.length].id):undefined
}
