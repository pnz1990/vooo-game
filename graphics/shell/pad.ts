import {clamp} from '../src/math'
import {ears} from './ears'

// Whatever a browser calls a controller, here its buttons lie where the thumbs
// find them. South is the lowest of the four. A Nintendo pad has a B there, the
// others an A or a cross, so that a name is only ever looked up at the end.
export type Make='nintendo'|'sony'|'xbox'
export const spots=['south','east','west','north','l','r','zl','zr','minus','plus','ls','rs','up','down','left','right'] as const
export type Spot=typeof spots[number]
// One entry for each spot: the number of a button, an axis and its side, or a
// way of a cross that comes as one single axis.
export type Key=number|[axis:number,side:number]|{hat:number;way:number}
export type Layout=(Key|null|undefined)[]
export interface Taught{keys:Layout;axes:[number,number][];make?:Make}
export interface Named{id:string;mapping:string;axes?:readonly number[];buttons?:readonly unknown[]}

const vendorOf=(id:string)=>{const m=/vendor:\s*([\da-f]{1,4})\s+product:\s*([\da-f]{1,4})/i.exec(id)??/^([\da-f]{1,4})-([\da-f]{1,4})-/i.exec(id);return m?[parseInt(m[1],16),parseInt(m[2],16)]:undefined}
// PowerA, PDP and Hori make pads for the Switch under their own name. On a
// cable they say who they are; over the air they say nothing, or zero.
const licensed=[0x20d6,0x62dd,0x0e6f,0x0f0d]
export function makeOf(id:string):Make{
   const v=vendorOf(id)
   if(/xbox|xinput/i.test(id))return 'xbox'
   if(v&&(v[0]===0x57e||!v[0]&&!v[1]||(v[0]===0x20d6||v[0]===0x62dd)&&v[1]>>8===0xa7))return 'nintendo'
   if(/nintendo|switch|\bnsw\b|joy-?con|pro controller|^wireless gamepad \(vendor/i.test(id))return 'nintendo'
   if(v?.[0]===0x54c||/dualshock|dualsense|playstation|^wireless controller/i.test(id))return 'sony'
   return v&&licensed.includes(v[0])&&!/standard gamepad/i.test(id)?'nintendo':'xbox'
}
// How its buttons are counted. `air` is a Switch pad as it speaks for itself
// over Bluetooth, `cable` the same on a wire, and a stranger is anybody's guess.
export type Kin='standard'|'lettered'|'air'|'cable'|'stranger'
export function kinOf(pad:Named):Kin{
   const nintendo=makeOf(pad.id)==='nintendo'
   if(nintendo&&/extended gamepad/i.test(pad.id))return 'lettered'
   if(pad.mapping==='standard')return 'standard'
   if(!nintendo)return 'stranger'
   return licensed.includes(vendorOf(pad.id)?.[0]??0)?'cable':'air'
}
const standard:Layout=spots.map((_,i)=>i)
// Safari goes by the letters on a Nintendo pad and not by their place.
const lettered:Layout=[1,0,3,2,...standard.slice(4)]
const cross=(pad:Named):Layout=>{
   const axes=pad.axes?.length??4,buttons=pad.buttons?.length??0
   if(axes>9)return [0,4,6,2].map(way=>({hat:9,way}))
   if(axes===6)return [[5,-1],[5,1],[4,-1],[4,1]]
   return buttons===18||buttons===20?[4,3,2,1].map(i=>buttons-i):[]
}
export function layoutOf(pad:Named):Layout{
   const kin=kinOf(pad)
   if(kin==='standard')return standard
   if(kin==='lettered')return lettered
   if(kin==='stranger')return (pad.axes?.length??0)>9?[...standard.slice(0,12),...cross(pad)]:standard
   return [...kin==='air'?[0,1,2,3]:[1,2,0,3],...standard.slice(4,12),...cross(pad)]
}
// The two sticks. Whoever counts nine axes and more has each at its own place.
export function sticksOf(pad:Named):[number,number][]{
   const kin=kinOf(pad),wide=(pad.axes?.length??0)>9
   return [[0,1],[1,1],...(!wide||kin==='standard'||kin==='lettered'?[[2,1],[3,1]]:kin==='air'?[[3,1],[4,1]]:[[2,1],[5,1]]) as [number,number][]]
}
// Eight ways round, beginning at the top. At rest it points nowhere.
const points=(v:number,way:number)=>{
   if(!v||Math.abs(v)>1.05)return false
   const off=Math.abs(Math.round((v+1)*3.5)-way)
   return Math.min(off,8-off)<2
}
export function down(pad:{axes:readonly number[];buttons:readonly {pressed:boolean;value:number}[]},k:Key|null|undefined){
   if(k===undefined||k===null)return false
   if(typeof k==='number')return !!pad.buttons[k]?.pressed||(pad.buttons[k]?.value??0)>.5
   return Array.isArray(k)?(pad.axes[k[0]]??0)*k[1]>.5:points(pad.axes[k.hat]??0,k.way)
}
// What a browser is known to get wrong, so that somebody can be told.
export const halfDeaf=(id:string,agent=navigator.userAgent)=>makeOf(id)==='nintendo'&&/firefox/i.test(agent)

const face:Record<Make,Partial<Record<Spot,string>>>={
   nintendo:{south:'B',east:'A',west:'Y',north:'X',l:'L',r:'R',zl:'ZL',zr:'ZR',minus:'−',plus:'+'},
   sony:{south:'✕',east:'○',west:'□',north:'△',l:'L1',r:'R1',zl:'L2',zr:'R2',minus:'Create',plus:'Options'},
   xbox:{south:'A',east:'B',west:'X',north:'Y',l:'LB',r:'RB',zl:'LT',zr:'RT',minus:'View',plus:'Menu'}
}
export const faceOf=(make:Make,spot:Spot)=>face[make][spot]??({ls:'Left stick',rs:'Right stick'} as Partial<Record<Spot,string>>)[spot]??spot

// What the thumbs do. On a Nintendo pad the A on the right says yes and the B
// below says no, as on everything else that comes with that pad.
export type Deed='jump'|'act'|'tool'|'music'|'guard'|'dash'|'map'|'pause'|'call'|'ok'|'back'|'listen'|'guide'|'heart'|'centre'|'mic'
const ours=(make:Make):Record<Deed,Spot>=>({jump:'south',music:'north',guard:'zl',dash:'r',tool:make==='nintendo'?'west':'east',act:make==='nintendo'?'east':'west',
   map:'minus',pause:'plus',call:'ls',ok:make==='nintendo'?'east':'south',back:make==='nintendo'?'south':'east',listen:'west',guide:'north',heart:'r',centre:'l',mic:'l'})
export const nameOf=(make:Make,deed:Deed)=>faceOf(make,ours(make)[deed])
// While he is out and about.
export function playing(make:Make,spot:Spot,armed:boolean){
   const o=ours(make)
   switch(spot){
      case o.jump:return 'jump'
      case o.act:return 'act'
      case o.tool:return 'tool'
      case o.music:return 'music'
      case 'zl':return 'guard'
      case 'l':return 'centre'
      case 'rs':return 'lens?'
      case 'r':return 'dash'
      case 'zr':return armed?'tool':'dash'
      case 'minus':return 'map'
      case 'plus':return 'pause'
      case 'ls':return 'call'
      default:return spot
   }
}
// On a page. While somebody talks every button means go on, but for the one
// that is there to skip.
export function paging(make:Make,spot:Spot,where:'talk'|'music'|'page'){
   const o=ours(make)
   if(where==='talk')return spot==='plus'?'skip':['south','east','west','north','r','zr'].includes(spot)?'next':''
   if(spot===o.ok)return 'next'
   if(spot===o.back||spot==='plus')return 'esc'
   if(where==='music'){
      if(spot===o.listen)return 'listen'
      if(spot===o.guide)return 'guided'
      if(spot==='r'||spot==='zr')return 'solo'
      if(spot==='l'||spot==='zl')return 'microphone'
   }
   if(spot==='minus')return 'map'
   return spot==='up'||spot==='down'||spot==='left'||spot==='right'?spot:''
}

const inner=.16,outer=.86
// A stick is round, and few of them reach the very edge.
export function stick(x=0,y=0,out:[number,number]=[0,0]){
   const l=Math.hypot(x,y),k=l>inner?clamp((l-inner)/(outer-inner))/l:0
   out[0]=x*k;out[1]=y*k
   return out
}
const store='vooo.pad.v1'
export const lessons=():Record<string,Taught>=>{try{return JSON.parse(localStorage.getItem(store)??'{}')}catch{return {}}}
export function teach(id:string,how?:Taught){
   const all=lessons()
   if(how)all[id]=how
   else delete all[id]
   try{localStorage.setItem(store,JSON.stringify(all))}catch{ /* for this visit only */ }
   known=all
}
let known:Record<string,Taught>|undefined
export const makeFor=(id:string)=>(known??=lessons())[id]?.make??makeOf(id)

// What he holds goes with him to the next page. A browser only shows it there
// once a button has been pressed again.
const hands='vooo.hands'
export function holding(make?:Make|''){
   try{
      if(make!==undefined)sessionStorage.setItem(hands,make)
      return (sessionStorage.getItem(hands)||undefined) as Make|undefined
   }catch{return undefined}
}

type Held=Gamepad&{direct?:true}
interface Mark{axes:number[];buttons:number;at:number}
export class Pad{
   make:Make=holding()??'xbox'
   name=''
   // Both sticks, east and south being positive.
   readonly left:[number,number]=[0,0]
   readonly right:[number,number]=[0,0]
   readonly down=new Set<Spot>()
   readonly fresh:Spot[]=[]
   // Held since another page was up. It counts again once it has been let go.
   private readonly stale=new Set<Spot>()
   private was=new Set<Spot>()
   private marks=new Map<string,Mark>()
   private clock=0
   // The furthest a stick has been, where nobody says how far it goes.
   private reach=new Map<string,number[]>()
   // Those whose left stick has said something, and those that pressed a button.
   private steered=new Set<string>()
   // Where its left stick was at first, for as long as it has not moved.
   private first=new Map<string,number|undefined>()
   private pressed=new Map<string,number>()
   raw?:Held
   get here(){return !!this.raw}
   holds(spot:Spot){return this.down.has(spot)&&!this.stale.has(spot)}
   // A new page: whatever is still held was meant for the last one.
   turn(){for(const s of this.down)this.stale.add(s)}
   get kin(){return this.raw&&kinOf(this.raw)}
   get taught(){return !!this.raw&&!!(known??=lessons())[this.raw.id]}
   // Its buttons arrive, and its left stick does not. A stick that is only at
   // rest is never at nought to the last digit. One we listen to already has
   // the time of a few buttons to be heard. And whoever has pressed that many
   // buttons without a single step has a stick that does not arrive.
   get deaf(){
      const o=this.raw
      if(!o||!this.helped)return false
      const n=this.pressed.get(o.id)??0,first=this.first.get(o.id)
      return n>(ears.size?3:0)&&!this.steered.has(o.id)||n>14&&first!==undefined
   }
   // Would it be any use to listen to it ourselves?
   get helped(){const o=this.raw;return !!o&&!o.direct&&!this.taught&&o.mapping!=='standard'&&ears.possible}
   // There may be several, and some of them are not there at all: a program that
   // plays a pad, or the same one twice. It is the one on which something moves.
   private pick(){
      const direct=ears.pads() as unknown as Held[],own=(o:Held)=>String(vendorOf(o.id))
      const all=[...direct,...(navigator.getGamepads?.()??[]).filter((p):p is Held=>!!p?.connected&&p.buttons.length>5&&!(p.mapping!=='standard'&&direct.some(d=>own(d)===own(p))))]
      this.clock++
      const rank=(o:Held)=>o.direct?3:(known??=lessons())[o.id]?2:o.mapping==='standard'?1:0
      let best:Held|undefined,since=-1,current:Held|undefined,now=-1
      for(const p of all){
         const key=(p.direct?'d':'')+p.index+p.id,mark=this.marks.get(key)
         let bits=0,at=mark?.at??0
         p.buttons.forEach((b,i)=>{if(b.pressed)bits|=1<<i})
         if(mark?bits!==mark.buttons||p.axes.some((v,i)=>Math.abs(v-(mark.axes[i]??0))>.25):bits)at=this.clock
         if(!mark||at===this.clock)this.marks.set(key,{axes:[...p.axes],buttons:bits,at})
         if(!best||at>since||at===since&&rank(p)>rank(best)){best=p;since=at}
         if(this.raw&&p.id===this.raw.id&&p.index===this.raw.index&&!!p.direct===!!this.raw.direct){current=p;now=at}
      }
      // Two that say the same must not take turns.
      if(!current||best===current||best?.direct&&!current.direct)return best
      return since<=now||now>0&&this.clock-now<20?current:best
   }
   read(){
      const {down:held,fresh,stale,left,right}=this,pad=this.raw=this.pick(),before=this.was
      this.was=new Set(held)
      held.clear();fresh.length=0
      if(!pad){stale.clear();left[0]=left[1]=right[0]=right[1]=0;before.clear();this.was.clear();return false}
      const own=(known??=lessons())[pad.id],keys=own?.keys??layoutOf(pad),axes=own?.axes??sticksOf(pad)
      this.make=own?.make??makeOf(pad.id);this.name=pad.id
      spots.forEach((s,i)=>{if(down(pad,keys[i]))held.add(s)})
      const lean=(pad.axes[0]??0)+3*(pad.axes[1]??0)
      if(lean)this.steered.add(pad.id)
      if(!this.first.has(pad.id))this.first.set(pad.id,lean)
      else if(Math.abs(lean-(this.first.get(pad.id)??lean))>.2)this.first.set(pad.id,undefined)
      let far=this.reach.get(pad.id)
      if(!far)this.reach.set(pad.id,far=[.62,.62,.62,.62])
      const a=(i:number)=>{
         const [k,side]=axes[i]??[i,1],v=(pad.axes[k]??0)*side
         if(pad.mapping==='standard'||Math.abs(v)>1.05)return Math.abs(v)>1.05?0:v
         far[i]=Math.max(far[i],Math.abs(v))
         return v/far[i]
      }
      stick(a(0),a(1),left);stick(a(2),a(3),right)
      for(const s of stale)if(!held.has(s))stale.delete(s)
      for(const s of held)if(!this.was.has(s)){this.pressed.set(pad.id,(this.pressed.get(pad.id)??0)+1);if(!stale.has(s))fresh.push(s)}
      return true
   }
   get moving(){return !!(this.left[0]||this.left[1]||this.right[0]||this.right[1])}
}
// On a page the stick and the cross do the same, and go on while they are held.
export class Steps{
   private way=''
   private wait=0
   next(pad:Pad,dt:number,repeat=true){
      const [x,y]=pad.left,held=(s:Spot)=>pad.holds(s)
      const lean=Math.max(Math.abs(x),Math.abs(y))>(this.way?.38:.56)
      const way=held('left')?'left':held('right')?'right':held('up')?'up':held('down')?'down':lean?Math.abs(x)>Math.abs(y)?x<0?'left':'right':y<0?'up':'down':''
      if(way!==this.way){this.way=way;this.wait=.42;return way}
      if(!way||!repeat)return ''
      this.wait-=dt
      if(this.wait>0)return ''
      this.wait=.115
      return way
   }
   // Whoever comes from another page has to let go first.
   settle(pad:Pad){
      const [x,y]=pad.left
      if(Math.max(Math.abs(x),Math.abs(y))>.38)this.way=Math.abs(x)>Math.abs(y)?x<0?'left':'right':y<0?'up':'down'
      this.wait=.6
   }
}
