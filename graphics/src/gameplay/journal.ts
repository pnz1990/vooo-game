import {belongs} from './wares'

// The three page roots share an origin on the deployed site. A page owns
// what happened on its island. What Vooo carries is in a satchel of its own:
// how many hearts are left, what he bought and the scarf he wears. Containers,
// gems and gifts are counted on the page where they were found, so whoever
// starts an island over loses exactly what came from there.
const books={
   berry:{key:'vooo.berry.journal.v1',seeds:['seed1','seed2','seed3']},
   volcano:{key:'vooo.volcano.journal.v1',seeds:['star1','star2','star3']},
   cherry:{key:'vooo.cherry.journal.v1',seeds:['star1','star2','star3']},
   banana:{key:'vooo.banana.journal.v1',seeds:['star1','star2','star3']},
   grape:{key:'vooo.grape.journal.v1',seeds:['star1','star2','star3']},
   cotton:{key:'vooo.cotton.journal.v1',seeds:['star1','star2','star3']},
   mallow:{key:'vooo.mallow.journal.v1',seeds:['star1','star2','star3']},
   bay:{key:'vooo.bay.journal.v1',seeds:['star1','star2','star3']},
   deep:{key:'vooo.deep.journal.v1',seeds:['star1','star2','star3']},
   castle:{key:'vooo.castle.journal.v1',seeds:['star1','star2','star3']}
} as const
// Four chests in the Cherry Sky hold a quarter of a heart each.
const quarters=['nicheChest','westChest','cloudChest','roostChest']
const petalCount=(name:Island,flags:Set<string>)=>name==='cherry'?quarters.filter(id=>flags.has(id)).length:0
export type Island=keyof typeof books
export const islands=Object.keys(books) as Island[]
export function slot(name:Island,replay=false){return books[name].key+(replay?'.replay':'')}
export const satchelKey=(replay=false)=>'vooo.satchel.v1'+(replay?'.replay':'')
// What comes out of the chests of an island and is good for something wherever
// he goes: the tools, and the gifts.
// On 2026-12-27 three chests of the factory changed places, so that nobody owns a thing before he has missed it. What was
// taken out of them before stays his.
const moved={'kept:soles':'soles','kept:lunch':'lunch','kept:cogs':'cogs'}
const before={yardChest:'kept:soles',dockChest:'kept:lunch',hallChest:'kept:cogs'} as const
const flagsOf=(name:Island,page?:{flags?:unknown;gifts?:number})=>{
   const flags=list(page?.flags)
   if(name==='banana'&&page&&page.gifts!==2)for(const id of Object.keys(before) as (keyof typeof before)[])if(flags.includes(id)&&!flags.includes(before[id]))flags.push(before[id])
   return flags
}
const given:Partial<Record<Island,Record<string,string>>>={
   berry:{roseGarden:'rose1'},
   volcano:{roseEmber:'rose2'},
   cherry:{roseCloud:'rose3',sling:'sling',parasol:'parasol',loftChest:'twins',nookChest:'bell',fallChest:'magnet',denChest:'flask',barrowChest:'storm',cradleChest:'comet'},
   banana:{hallChest:'soles',tideChest:'lunch',yardChest:'cogs',...moved,balconyChest:'cap',sword:'sword',cageChest:'whirl',ledgeChest:'duck',cardChest:'card',letterChest:'letter',doveChest:'pigeon',wagonChest:'alarm',logeChest:'label'},
   grape:{bootsChest:'boots'},
   cotton:{moon:'boomerang',bubble:'bubble',rain:'rain'},
   // Levels 7 to 10: each has something the next ones cannot do without.
   mallow:{lamp:'lamp',sled:'sled',summit:'summit',echo:'echo'},
   bay:{gills:'gills',anchor:'anchor',tide:'tide'},
   deep:{gleam:'gleam',truth:'truth',deep:'deep'},
   castle:{goggles:'goggles'}
}
/** Out of a chest on this very island. Two islands may have a chest of the same name. */
export const own=(name:Island,gift:string,flags:ReadonlySet<string>)=>{const g=given[name];if(g)for(const id in g)if(g[id]===gift&&flags.has(id))return true;return false}
// Whether it is this island where he may find it.
const offered=(name:Island,gift:string)=>Object.values(given[name]??{}).includes(gift)
export const giftOf:Record<string,string>=Object.assign({},...Object.values(given))
// Chests that hold gems, and what has a heart in it instead of a gem.
export const hoards:Record<Island,Record<string,number>>={berry:{treasury:20,bounty:15},volcano:{jam:30,cellar:15,coffer:10,hoard:25,drift:20},cherry:{},banana:{dockChest:20},grape:{ledgeChest:15,dellChest:20,terraceChest:20},cotton:{keyChest:15,tableChest:20,hillChest:20},mallow:{},bay:{},deep:{},castle:{}}
export const isGem=(id:string)=>!/^(seed|star)\d$/.test(id)&&!/heart/i.test(id)&&id!=='chord'
export const logKey=slot('berry')
export const replayKey=slot('berry',true)
export interface RecordPage {
  version:1
  completed:number
  checkpoint:string
  inventory:string[]
  flags:string[]
  hearts:number
  clock:number
  // Used only to tell a newly awarded refill from ordinary saved damage.
  // Capacity itself is always earned by the inventory and guardian flags.
  capacity?:number
  // Gems found on this island, for the purse on the others.
  gems?:number
  // Which chest holds what: 2 since three of them changed places.
  gifts?:number
}
export interface Satchel{version:1;hearts:number;capacity:number;flags:string[];last:Island}
const text=(x:unknown):x is string=>typeof x==='string'&&x.length<64
const list=(x:unknown)=>Array.isArray(x)?x.filter(text).slice(0,2000):[]
const finite=(x:unknown,f=0)=>typeof x==='number'&&Number.isFinite(x)?x:f
export function stored(key:string):RecordPage|undefined{
   try{
      const data=JSON.parse(localStorage.getItem(key)??'null')
      if(data?.version===1)return data
   }catch{ /* A bad or unavailable page cannot strand the other islands. */ }
}
export function satchel(replay=false):Satchel|undefined{
   try{
      const data=JSON.parse(localStorage.getItem(satchelKey(replay))??'null')
      if(data?.version===1&&Array.isArray(data.flags))return data
   }catch{ /* What he carries is a comfort, not a condition. */ }
}
export function gemsOn(name:Island,replay=false){
   const page=stored(slot(name,replay))
   if(!page)return 0
   if(typeof page.gems==='number')return Math.max(0,Math.floor(finite(page.gems)))
   const flags=list(page.flags)
   return new Set(list(page.inventory).filter(isGem)).size+Object.entries(hoards[name]).reduce((n,[id,k])=>n+(flags.includes(id)?k:0),0)
}
const gemsAbroad=(name:Island,replay=false)=>islands.reduce((n,o)=>n+(o===name?0:gemsOn(o,replay)),0)
const giftsAbroad=(name:Island,replay=false)=>islands.flatMap(o=>{const gifts=o===name?undefined:given[o];return gifts?flagsOf(o,stored(slot(o,replay))).filter(id=>gifts[id]).map(id=>'gift:'+gifts[id]):[]})
function seedCount(name:Island,items:Set<string>){
   const [a,b,c]=books[name].seeds
   return Number(items.has(a))+Number(items.has(b))+Number(items.has(c))
}
export function carried(name:Island,replay=false){
   let count=0
   for(const other of islands){
      if(other===name)continue
      const page=stored(slot(other,replay))
      if(!page)continue
      if(list(page.flags).includes('container'))count++
      if(petalCount(other,new Set(list(page.flags)))===4)count++
      if(seedCount(other,new Set(list(page.inventory)))===3)count++
   }
   return count
}

export class Journal {
 completed=0
 checkpoint='home'
 inventory=new Set<string>()
 flags=new Set<string>()
 hearts=3
 clock=0
 // A pre-reward save with all three seeds gets its presentation on resume.
 restoredSeeds=false
 // Gems found here, kept up by whoever counts them, and those from elsewhere.
 gems=0
 abroad=0
 // How far into the journey he has come, counted from the first island.
 reach=0
 get key(){return slot(this.name,this.replay)}
 get seeds(){return seedCount(this.name,this.inventory)}
 get petals(){return petalCount(this.name,this.flags)}
 get maxHearts(){return 3+this.travel+Number(this.flags.has('container'))+Number(this.seeds===3)+Number(this.petals===4)}
 constructor(data?:unknown,readonly name:Island='berry',readonly replay=false,private travel=0){
    this.hearts=this.maxHearts
    this.reach=islands.indexOf(name)
    if(!data||typeof data!=='object')return
    const page=data as RecordPage
    if(page.version!==1)return
    this.completed=Math.min(7,Math.max(0,Math.floor(finite(page.completed))))
    this.checkpoint=text(page.checkpoint)?page.checkpoint:'home'
    this.inventory=new Set(list(page.inventory))
    this.flags=new Set(flagsOf(name,page))
    this.clock=Math.max(0,finite(page.clock))
    const oldMax=finite(page.capacity,3+Number(this.flags.has('container')))
    this.restoredSeeds=page.capacity===undefined&&this.seeds===3
    // A reward also heals. Never heal a second time on reload, even after
    // a hit on the same tick. Defeat saves, as before, start at full health.
    const max=this.maxHearts
    this.hearts=page.hearts===0||oldMax<max?max:Math.max(1,Math.min(max,Math.floor(finite(page.hearts,3))))
    this.gems=Math.max(0,Math.floor(finite(page.gems)))
 }
 // Out of a chest on this island, or brought along from another.
 has(gift:string){return this.flags.has('gift:'+gift)||own(this.name,gift,this.flags)}
 // A tool, whether he found it here or brought it along.
 carries(tool:string){return this.flags.has(tool)||this.has(tool)}
 // He has it, or could find it before he leaves. Then it is made while the title
 // is up, and nothing has to be painted for the first time as he puts it on.
 expects(tool:string){return this.carries(tool)||offered(this.name,tool)}
 // What he carries comes with him. A page from before there was a satchel
 // still has it among its own flags.
 protected carry(){
    const bag=satchel(this.replay)
    if(bag)this.unpack(bag)
    this.gather()
    return this
 }
 private unpack(bag:Satchel){
    for(const f of [...this.flags])if(belongs(f))this.flags.delete(f)
    for(const f of list(bag.flags))if(belongs(f))this.flags.add(f)
    const max=this.maxHearts,hearts=Math.floor(finite(bag.hearts,max))
    this.hearts=hearts<1||finite(bag.capacity,max)<max?max:Math.min(max,hearts)
 }
 private gather(){
    for(const f of [...this.flags])if(f.startsWith('gift:'))this.flags.delete(f)
    for(const f of giftsAbroad(this.name,this.replay))this.flags.add(f)
    this.abroad=gemsAbroad(this.name,this.replay)
    this.reach=islands.reduce((far,o,i)=>o===this.name||stored(slot(o,this.replay))?Math.max(far,i):far,0)
 }
 // Re-read other pages when returning via browser history or another tab.
 // A reset of that chapter can remove its hearts but never changes this
 // chapter's inventory, guardian state or checkpoint.
 refresh(){
    const before=this.maxHearts
    this.travel=carried(this.name,this.replay)
    this.gather()
    // He has been elsewhere since this page was last written.
    const bag=satchel(this.replay)
    if(bag&&bag.last!==this.name&&islands.includes(bag.last))this.unpack(bag)
    const next=this.maxHearts
    if(this.hearts>0)this.hearts=next>before?next:Math.min(next,this.hearts)
    return before!==next
 }
 watch(){
    const update=()=>this.refresh()
    addEventListener('pageshow',e=>{if(e.persisted)update()})
    addEventListener('storage',e=>{
       if(e.key===null||islands.some(id=>id!==this.name&&slot(id,this.replay)===e.key))update()
    })
 }
 snapshot():RecordPage{
    return {version:1,completed:this.completed,checkpoint:this.checkpoint,inventory:[...this.inventory],
       flags:[...this.flags].filter(f=>!f.startsWith('gift:')),hearts:this.hearts,capacity:this.maxHearts,clock:Math.round(this.clock*1000)/1000,gems:this.gems,...this.name==='banana'?{gifts:2}:{}}
 }
 save(){
    try{
       const bag:Satchel={version:1,hearts:this.hearts,capacity:this.maxHearts,flags:[...this.flags].filter(belongs),last:this.name}
       localStorage.setItem(this.key,JSON.stringify(this.snapshot()))
       localStorage.setItem(satchelKey(this.replay),JSON.stringify(bag))
       return true
    }
    catch{return false}
 }
 static read(replay=false){
    return new Journal(stored(slot('berry',replay)),'berry',replay,carried('berry',replay)).carry()
 }
}
