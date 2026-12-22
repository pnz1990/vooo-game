// Store milestones and stable pickup names. Never persist a transient
// position, an enemy timer, or an index into the current build's draw list.
export const logKey='vooo.berry.journal.v1'
export interface RecordPage {
  version:1
  completed:number
  checkpoint:string
  inventory:string[]
  flags:string[]
  hearts:number
  clock:number
}
const text=(x:unknown):x is string=>typeof x==='string'&&x.length<64
const list=(x:unknown)=>Array.isArray(x)?x.filter(text).slice(0,2000):[]
const finite=(x:unknown,f=0)=>typeof x==='number'&&Number.isFinite(x)?x:f

export class Journal {
 completed=0
 checkpoint='home'
 inventory=new Set<string>()
 flags=new Set<string>()
 hearts=3
 clock=0
 protected get key(){return logKey}
 get maxHearts(){return this.flags.has('container')?4:3}
 constructor(data?:unknown){
    if(!data||typeof data!=='object')return
    const page=data as RecordPage
    if(page.version!==1)return
    this.completed=Math.min(7,Math.max(0,Math.floor(finite(page.completed))))
    this.checkpoint=text(page.checkpoint)?page.checkpoint:'home'
    this.inventory=new Set(list(page.inventory))
    this.flags=new Set(list(page.flags))
    // The defeat fade saves immediately. Closing the tab during it
    // must give the same refill as waiting for the lantern to relight.
    this.hearts=page.hearts===0?this.maxHearts:Math.max(1,Math.min(this.maxHearts,Math.floor(finite(page.hearts,3))))
    this.clock=Math.max(0,finite(page.clock))
 }
 snapshot():RecordPage{
    return {version:1,completed:this.completed,checkpoint:this.checkpoint,inventory:[...this.inventory],
       flags:[...this.flags],hearts:this.hearts,clock:Math.round(this.clock*1000)/1000}
 }
 save(){
    try{localStorage.setItem(this.key,JSON.stringify(this.snapshot()));return true}
    catch{return false}
 }
 static read(){
    try{return new Journal(JSON.parse(localStorage.getItem(logKey)??'null'))}
    catch{return new Journal()}
 }
}
