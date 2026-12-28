import {Site} from '../src/gameplay/site'
import {Directory,type Placed} from '../src/gameplay/directory'
import type {PatrolPath} from '../src/gameplay/enemies'
import {Terrain} from '../src/gameplay/terrain'
import {Gifts} from '../src/gameplay/gifts'
import {Tips} from '../src/gameplay/nudge'
import {Stall} from '../src/gameplay/stall'
import {Handiwork} from '../src/gameplay/parts'
import {Quest} from '../src/gameplay/quest'
import {Journal} from '../src/gameplay/journal'
import {V,clamp} from '../src/math'

// A strand that is on no map, for whatever can be done on more than one island: level ground, deep water south of ten,
// a slope north of thirty, and a place in the west where it is dark.
interface Spot extends Placed{kind:'lantern'|'tablet'|'chest'}
interface Walk extends PatrolPath{id:string;area:number}
export const height=(x:number,n:number)=>n<-10?Math.max(-12,1+(n+10)*1.5):n>30?1+(n-30)*.45:1+0*x
export class Book extends Directory<Spot,Walk>{constructor(){super(height);this.put('light','lantern',this.at(0,4),'A lantern.',{faces:[0,0]})}}
class Trail extends Handiwork<Strand,Spot>{
   constructor(r:Strand){super(r,{home:()=>0,sings:()=>true} as never)}
}
export class Strand extends Quest<Spot,Terrain<Spot>>{
   readonly enemies:never[]=[]
   readonly trail:Trail
   readonly jan={battling:false,inTune:false,story:undefined,step(){},reset(){},proceed(){}} as never
   readonly gifts=new Gifts(this,{open:()=>true,lit:()=>true,told:()=>false,blow:()=>false,scene:()=>false,busy:()=>false,held:()=>false})
   readonly stall=new Stall(this)
   readonly tips=new Tips(this,{},()=>true)
   tide=0;current=0
   readonly heardOf:string[]=[]
   constructor(gifts:readonly string[]=[]){
      const journal=new Journal({flags:['awake','melodica',...gifts]} as never,'castle')
      for(const g of ['melodica',...gifts])journal.flags.add(g)
      const book=new Book(),site=new Site<Spot,Walk>({} as never,book)
      super(new Terrain<Spot>(book,{at:height},site.matter,{}),journal,0)
      this.hero.sea={level:()=>this.tide,flow:(_p,out)=>out.set(this.current,0,0)}
      this.floor.glide=()=>1
      this.trail=new Trail(this);this.resume()
   }
   protected override readonly tune=[67]
   protected override readonly beside=[.9,-.9,.6] as const
   protected override dawn(){return {at:new V(0,1,0),yaw:0}}
   protected override settle(){this.trail.reset()}
   protected override perils(){const h=this.hero;if(h.grounded&&h.wet<.5&&!h.sled)h.safe.copy(h.p);return false}
   protected override open(){return true}
   protected override passes(){return false}
   protected override landing(){return {water:true,sound:'splash' as const}}
   protected override gloom(){return clamp((-this.hero.p.x-20)/6)}
   protected override heard(tune:string){this.heardOf.push(tune)}
   mark(){}
   remember(){}
   objective(){return {at:this.hero.p,hint:'Nothing'}}
}
