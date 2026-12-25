import type {V} from '../math'
import type {Line} from '../../../src/game/story'
import type {Placed} from './directory'

// People one meets on the way. Each stands somewhere, looks round for Vooo, and
// has something to say that depends on what has happened so far.
export interface Chat{
   lines:Line[]
   /** Who talks: where, how tall, and which way they look now. */
   p:V;tall:number
   age:number;saying:number
   line?:Line
   /** What their voice sounds like, as a note. */
   tone?:number
   /** A picture of its own, where the usual one from beside them does not do. */
   shot?:{eye:V;look:V;fov:number}
   then?():void
}
export interface Person<R>{
   /** The place in the directory where they stand. */
   id:string
   name:string
   tall:number
   tone?:number
   /** What they say now. The first name in a line is theirs if none is given. */
   says(r:R):string|readonly(string|Line)[]
   /** A picture of its own, where the usual one does not do. */
   shot?(r:R):Chat['shot']
   /** What comes of it. */
   then?(r:R):void
   /** Not here, or not in a mood to talk. */
   away?(r:R):boolean
}
interface Talker{chat?:Chat;t:number;hero:{p:V;yaw:number};sayFor:number}
/** A part of the island: whoever has a place of the kind 'folk'. */
export class Folk<R extends Talker,P extends Placed=Placed>{
   private readonly by:Map<string,Person<R>>
   constructor(readonly r:R,readonly people:readonly Person<R>[]){this.by=new Map(people.map(p=>[p.id,p]))}
   at(o:{id:string}){const p=this.by.get(o.id);return p&&!p.away?.(this.r)?p:undefined}
   prompt(o:P){return o.kind==='folk'?this.at(o)?'Talk':'':undefined}
   use(o:P){
      const {r}=this,p=o.kind==='folk'?this.at(o):undefined
      if(!p)return false
      const said=p.says(r),list=typeof said==='string'?[said]:said
      r.sayFor=0
      r.hero.yaw=Math.atan2(o.at.x-r.hero.p.x,o.at.z-r.hero.p.z)
      r.chat={p:o.at,tall:p.tall,age:0,saying:0,tone:p.tone,shot:p.shot?.(r),then:p.then&&(()=>p.then!(r)),
         lines:list.map(l=>typeof l==='string'?{who:'grape',name:p.name,text:l}:l.who==='pip'||l.name?l:{...l,name:p.name})}
      return true
   }
}
