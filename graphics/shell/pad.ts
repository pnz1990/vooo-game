import {clamp} from '../src/math'

// Whatever a browser calls a controller, here its buttons lie where the thumbs
// find them. South is the lowest of the four. A Nintendo pad has a B there, the
// others an A or a cross, so that a name is only ever looked up at the end.
export type Make='nintendo'|'sony'|'xbox'
export const spots=['south','east','west','north','l','r','zl','zr','minus','plus','ls','rs','up','down','left','right'] as const
export type Spot=typeof spots[number]
// One entry for each spot: the number of a button, or an axis and its side.
export type Layout=(number|[axis:number,side:number])[]
export interface Taught{keys:Layout;axes:[number,number][]}

export const makeOf=(id:string):Make=>/057e|nintendo|switch|joy-?con|pro controller/i.test(id)?'nintendo':/054c|dualshock|dualsense|playstation|^wireless controller/i.test(id)?'sony':'xbox'
const standard:Layout=spots.map((_,i)=>i)
// Safari goes by the letters on a Nintendo pad and not by their place.
const lettered:Layout=[1,0,3,2,...standard.slice(4)]
export const layoutOf=(pad:{id:string;mapping:string}):Layout=>makeOf(pad.id)==='nintendo'&&/extended gamepad/i.test(pad.id)?lettered:standard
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
export type Deed='jump'|'act'|'tool'|'music'|'guard'|'dash'|'map'|'pause'|'call'|'ok'|'back'|'listen'|'guide'|'heart'
const ours=(make:Make):Record<Deed,Spot>=>({jump:'south',music:'north',guard:'zl',dash:'r',tool:make==='nintendo'?'west':'east',act:make==='nintendo'?'east':'west',
   map:'minus',pause:'plus',call:'ls',ok:make==='nintendo'?'east':'south',back:make==='nintendo'?'south':'east',listen:'west',guide:'north',heart:'r'})
export const nameOf=(make:Make,deed:Deed)=>faceOf(make,ours(make)[deed])
// While he is out and about.
export function playing(make:Make,spot:Spot,armed:boolean){
   const o=ours(make)
   switch(spot){
      case o.jump:return 'jump'
      case o.act:return 'act'
      case o.tool:return 'tool'
      case o.music:return 'music'
      case 'l':case 'zl':return 'guard'
      case 'r':return 'dash'
      case 'zr':return armed?'tool':'dash'
      case 'minus':return 'map'
      case 'plus':return 'pause'
      case 'ls':case 'rs':return 'call'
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

// What he holds goes with him to the next page. A browser only shows it there
// once a button has been pressed again.
const hands='vooo.hands'
export function holding(make?:Make|''){
   try{
      if(make!==undefined)sessionStorage.setItem(hands,make)
      return (sessionStorage.getItem(hands)||undefined) as Make|undefined
   }catch{return undefined}
}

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
   raw?:Gamepad
   get here(){return !!this.raw}
   holds(spot:Spot){return this.down.has(spot)&&!this.stale.has(spot)}
   // A new page: whatever is still held was meant for the last one.
   turn(){for(const s of this.down)this.stale.add(s)}
   // The one that was touched last, if there are several.
   private pick(){
      let best:Gamepad|undefined
      for(const p of navigator.getGamepads?.()??[])if(p?.connected&&p.buttons.length>5&&(!best||p.timestamp>best.timestamp))best=p
      return best
   }
   read(){
      const {down,fresh,stale,left,right}=this,pad=this.raw=this.pick(),before=this.was
      this.was=new Set(down)
      down.clear();fresh.length=0
      if(!pad){stale.clear();left[0]=left[1]=right[0]=right[1]=0;before.clear();this.was.clear();return false}
      this.make=makeOf(pad.id);this.name=pad.id
      known??=lessons()
      const own=known[pad.id],keys=own?.keys??layoutOf(pad)
      spots.forEach((s,i)=>{
         const k=keys[i]
         if(k===undefined||k===null)return
         if(typeof k==='number'?pad.buttons[k]?.pressed||(pad.buttons[k]?.value??0)>.5:(pad.axes[k[0]]??0)*k[1]>.5)down.add(s)
      })
      const a=(i:number)=>{const o=own?.axes[i];return o?(pad.axes[o[0]]??0)*o[1]:pad.axes[i]??0}
      stick(a(0),a(1),left);stick(a(2),a(3),right)
      for(const s of stale)if(!down.has(s))stale.delete(s)
      for(const s of down)if(!this.was.has(s)&&!stale.has(s))fresh.push(s)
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
