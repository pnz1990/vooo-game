import {gemsOn,islands,satchel,satchelKey,slot,stored,type Island} from '../src/gameplay/journal'
import {spentIn} from '../src/gameplay/wares'

// The order of the journey, and what the saves say about it. Reads the pages
// the islands write and never changes one.
export interface Chapter{
   name:Island;title:string;song:string;guardian:string;home:string
   lanterns:number;seeds:readonly string[]
   // What Pip says about it on the map: before, on the way, and after.
   far:string;near:string;sung:string
   // Still being built. One sees it on the map, and nobody can land there yet.
   // Whoever knows the address may have a look at how far it is.
   building?:true
}
export const chapters:readonly Chapter[]=[
   {name:'berry',title:'Berry Island',song:'Song of Sprouting',guardian:'Jan',home:'Bramble’s tree',lanterns:7,seeds:['seed1','seed2','seed3'],
      far:'',near:'Jan has forgotten why he is so big. Let’s find out what his garden sounds like.',sung:'Jan remembers, and the little sprouts are safe.'},
   {name:'volcano',title:'Strawblaze Volcano',song:'Ember Call',guardian:'The Triplets',home:'The Hanging Gardens',lanterns:5,seeds:['star1','star2','star3'],
      far:'Too much smoke to land! Once Jan remembers his song, the wind will turn.',near:'The Triplets are afraid to stand still. The mountain shakes with them.',sung:'The mountain rumbles in time again.'},
   {name:'cherry',title:'Cherry Sky',song:'Blossom Waltz',guardian:'King Pitt',home:'The Lookout',lanterns:5,seeds:['star1','star2','star3'],
      far:'The way up is hidden in the clouds. When the mountain is calm, they will part.',near:'King Pitt lost his crown, and thinks his name went with it.',sung:'The whole sky waltzes again.'},
   {name:'banana',title:'Banana Factory',song:'Gearwork March',guardian:'Bannamageddon',home:'The gallery',lanterns:6,seeds:['star1','star2','star3'],
      far:'So much steam, and no whistle to steer by. Once the king remembers his dance, the wind will blow it away.',near:'The belts are running, but nobody remembers what for.',sung:'The whistle blows every morning again.'},
   {name:'grape',title:'Grape Jungle',song:'Vine Drum',guardian:'Grapezilla',home:'The ledge over the lake',lanterns:8,seeds:['star1','star2','star3'],
      far:'Something in there roars, and no wind will take us near it. Once the whistle blows again, we might be brave enough.',near:'The temple used to have a heartbeat. Now one only hears leaves.',sung:'The whole jungle beats in time again.'},
   {name:'cotton',title:'Cotton Candy Caverns',song:'Lantern Lullaby',guardian:'Sir Floofalot',home:'The way in',lanterns:8,seeds:['star1','star2','star3'],building:true,
      far:'All the windows are lit in there, all night long. Once the jungle sleeps again, we will find out why.',near:'Nobody in there has slept for a very long time. Not even the sheep.',sung:'The crystals sing together again.'}
]
export const chapterOf=(name:Island)=>chapters.find(o=>o.name===name)!
export const pageOf=(name:Island)=>'../'+name+'/'
export const mapPage='../world/'

const flagsOf=(name:Island,replay:boolean)=>{const flags=stored(slot(name,replay))?.flags;return new Set(Array.isArray(flags)?flags:[])}
export const healed=(name:Island,replay=false)=>flagsOf(name,replay).has('container')
export const begun=(name:Island,replay=false)=>{const page=stored(slot(name,replay));return !!page&&(page.clock>0||flagsOf(name,replay).has('awake'))}
// An island opens when the one before it has its song back. Whoever has been
// there already may always return.
export function reachable(name:Island,replay=false){
   const i=chapters.findIndex(o=>o.name===name)
   if(chapters[i].building)return false
   return i===0||healed(chapters[i-1].name,replay)||chapters.slice(i).some(o=>!o.building&&begun(o.name,replay))
}
export interface Account{begun:boolean;reachable:boolean;healed:boolean;lit:number;of:number;seeds:number;gems:number;checkpoint:string;flags:Set<string>}
export function account(name:Island,replay=false):Account{
   const page=stored(slot(name,replay)),c=chapterOf(name),flags=flagsOf(name,replay),items=new Set(Array.isArray(page?.inventory)?page.inventory:[])
   return {begun:begun(name,replay),reachable:reachable(name,replay),healed:flags.has('container'),
      lit:Math.max(0,Math.min(c.lanterns,Math.floor(Number(page?.completed)||0))),of:c.lanterns,
      seeds:c.seeds.filter(id=>items.has(id)).length,gems:gemsOn(name,replay),checkpoint:typeof page?.checkpoint==='string'?page.checkpoint:'home',flags}
}
// What he owns, before he is on any island.
export function purse(replay=false){
   const bag=satchel(replay),flags=new Set(bag?.flags??[...flagsOf('cherry',replay)])
   return Math.max(0,islands.reduce((n,o)=>n+gemsOn(o,replay),0)-spentIn(flags))
}
// The island he was on last, or the first that waits for him.
export function current(replay=false):Island{
   const last=satchel(replay)?.last
   if(last&&islands.includes(last)&&begun(last,replay)&&!chapterOf(last).building)return last
   const been=chapters.filter(o=>!o.building&&begun(o.name,replay))
   return been.at(-1)?.name??'berry'
}
export const started=(replay=false)=>chapters.some(o=>!o.building&&begun(o.name,replay))
// The next one that has not got its song back.
export const onward=(replay=false)=>chapters.find(o=>!healed(o.name,replay)&&reachable(o.name,replay))?.name
// The island after this one, as far as it is finished.
export const after=(name:Island)=>{const next=chapters[chapters.findIndex(o=>o.name===name)+1];return next?.building?undefined:next}
export function forget(replay=false){
   try{for(const o of islands)localStorage.removeItem(slot(o,replay));localStorage.removeItem(satchelKey(replay));return true}
   catch{return false}
}
