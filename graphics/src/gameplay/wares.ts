import {isHand} from './hands'
// What gems buy. Moss the snail sells it on every island and brings something
// new to each of them. What is bought stays with Vooo wherever he goes, and
// gems from anywhere will do.
// `from` is the island, counted from the first, on which it turns up.
export interface Ware{id:string;name:string;does:string;price:number;says:string;from:number;tint?:[number,number]}
export const wares:Ware[]=[
   {id:'pie',from:0,name:'Cherry pie',does:'Fills every heart, here and now.',price:12,says:'Warm from the shell! There, that looks better already.'},
   {id:'chart',from:0,name:'Treasure chart',does:'Marks every chest and Star Seed on every map.',price:50,says:'Drawn it myself. Very slowly, so it is very exact.'},
   {id:'whistle',from:1,name:'Leaf whistle',does:'From the map, fly to any lantern you have lit.',price:80,says:'Blow, and a leaf comes. Open the map and tap a lantern!'},
   {id:'sip',from:2,name:'Second sip',does:'The Dew Flask catches you twice.',price:90,says:'A bigger bottle. Dew is dew, but more dew is more dew.'},
   {id:'fern',from:0,name:'Fern scarf',does:'Green as a garden after rain.',price:25,says:'My favourite colour. I nibbled the hem a bit.',tint:[0x3d8a55,0xc9e08a]},
   {id:'ember',from:1,name:'Ember scarf',does:'Red as the mountain on a good day.',price:25,says:'It is not hot. I sat on it all the way here to be sure.',tint:[0xb5412c,0xffc46b]},
   {id:'rose',from:2,name:'Rose scarf',does:'Pink as the king’s own blossoms.',price:25,says:'Oh, that suits you.',tint:[0xc6506f,0xffc0c8]},
   {id:'plum',from:2,name:'Plum scarf',does:'The evening sky, just before the stars.',price:25,says:'Very elegant. Mind the lanterns.',tint:[0x5b3f8c,0xd9b8f0]},
   {id:'band',from:3,name:'Spare band',does:'The slingshot is drawn in half the time.',price:70,says:'Stronger than the old one. It held my shell shut in the storm.'},
   {id:'sunny',from:3,name:'Sunny scarf',does:'Yellow as a ripe banana.',price:25,says:'They asked me to pack it in a crate. I said it is a gift.',tint:[0xd9a21f,0xfff0a8]}
]
export const sky:Ware={id:'sky',from:0,name:'Blue scarf',does:'The one from home.',price:0,says:'The old one is still the best one.'}
export const comet:Ware={id:'comet',from:0,name:'Comet Scarf',does:'It draws its tail in any colour.',price:0,says:'You found that yourself? I am impressed.',tint:[0xc9862b,0xf2c35b]}

/** What nobody can buy: somebody has made it for him. Once he has it, Moss keeps it with the others. */
export const made:Ware[]=[{id:'vintage',from:0,name:'Vintage scarf',does:'Trodden in time, by his own feet.',price:0,says:'This year is a very good year. It smells of feet, though.',tint:[0x7d1f4f,0xcfe07a]}]

const pies='pies:',worn='wear:'
export const wareKey=(id:string)=>'ware:'+id
const tag=(flags:Iterable<string>,start:string)=>{for(const f of flags)if(f.startsWith(start))return f.slice(start.length)}
export const piesIn=(flags:Iterable<string>)=>{const n=Number(tag(flags,pies));return Number.isInteger(n)&&n>0?Math.min(999,n):0}
export const spentIn=(flags:Set<string>)=>wares.reduce((n,o)=>n+(o.id==='pie'?piesIn(flags)*o.price:flags.has(wareKey(o.id))?o.price:0),0)
// The scarf round his neck. The comet is put on when it is found.
export function scarfIn(flags:Set<string>,found:boolean):Ware{
   const id=tag(flags,worn)??(found?'comet':'sky')
   return [sky,comet,...wares,...made].find(o=>o.id===id&&(o===sky||(o===comet?found:o.tint&&flags.has(wareKey(o.id)))))??sky
}
export function wear(flags:Set<string>,id:string){
   for(const f of [...flags])if(f.startsWith(worn))flags.delete(f)
   flags.add(worn+id)
}
export function eat(flags:Set<string>){
   const n=piesIn(flags)
   flags.delete(pies+n);flags.add(pies+(n+1))
}
// Bought, worn, sipped: it is his, not the island's.
export const belongs=(flag:string)=>isHand(flag)||/^(ware|wear|pies):/.test(flag)||flag==='moss'||flag==='mossTale'||flag==='sipped'||flag==='sipped:2'||flag==='bite'||flag==='bite:2'||flag==='soaked'||flag==='dented'||flag==='posted'||flag==='posted:2'||/^card:\d$/.test(flag)
