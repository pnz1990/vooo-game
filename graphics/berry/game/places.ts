import { V, mix, TAU } from '../../src/math'
import { ground, pathAt } from '../../src/world/land'
import { home } from '../../src/world/layout'
import { type Point, type Road } from './route'
import { hillRoad,cavern,roof } from '../stage/hill'
import { fieldTrack, ridgeTrack, highStones } from '../stage/fields'
import {woodland,limbs,echoStone,onLimb,toGround} from '../stage/canopy'
import {flight} from './flight'
import {court,janRing,songGate} from '../stage/royal'
import {divide,dell,lilyRock,starShelf,gardenGate} from '../stage/highlands'
import {strand,crestRoad,lilyCap,sill,crownFlower,lip,crossN} from '../stage/cascade'
import { gradeIsland } from '../stage/valley'

export const available = 7
export const start=home.clone()
export type Good='gem'|'heart'|'star'
export type Threat='bite'|'pod'
export type PlaceKind='spring'|'lantern'|'sign'|'chest'|'brazier'|'web'|'switch'|'updraft'|'gate'|'tablet'|'brambles'|'home'|'stall'
export interface Item {
  id:string
  kind:Good
  at:V
  area:number
}
export interface Place {
  id:string
  kind:PlaceKind
  at:V
  area:number
  text:string
  target?:V
  returnOf?:string
  angle?:number
}
export interface Shelf {
  id:string
  x:number;n:number;y:number;w:number;d:number
  kind:'sky'|'step'
}
export interface Foe {
  id:string
  kind:Threat
  area:number
  from:V
  to:V
  pace:number
  shelf?:Shelf
}
export const place=(x:number,n:number,y=ground(x,-n))=>new V(x,y,-n)
export const onRoad=(n:number,offset=0)=>place(pathAt(n).x+offset,n)
export function heightAt(s:Shelf,x:number,n:number){
 return s.y+.051*Math.sin(1.7*(x-s.x))*Math.sin(n-s.n)
}
export const holds=(s:Shelf,x:number,n:number,margin=.038)=>((x-s.x)/(s.w+margin))**2+((n-s.n)/(s.d+margin))**2<1
export class Directory {
  readonly items:Item[]=[]
  readonly places:Place[]=[]
  readonly foes:Foe[]=[]
  readonly shelves:Shelf[]=[]
  readonly named=new Map<string,Place>()
  area=0
  constructor(){
    gradeIsland()
    this.meadow()
    this.hill()
    this.fields()
    this.canopy()
    this.waterfall()
    this.highlands()
    this.royal()
    this.market()
    this.briars()
  }
  put(id:string,kind:PlaceKind,at:V,text=''):Place{
    const mark={id,kind,at,area:this.area,text}
    this.places.push(mark);this.named.set(id,mark)
    return mark
  }
  // One snail, four places, beside the road and never on it. Always the one
  // Vooo happens to come by.
  market(){
    for(const [area,x,n,to] of [[0,20.7,42.2,[22.5,40.7]],[2,39.4,72.15,[40.3,70.2]],[4,41.15,124.3,[42.3,125.9]],[5,-7.05,132.6,[-8.8,132.5]]] as [number,number,number,Point][]){
       this.area=area
       const o=this.put('moss'+area,'stall',place(x,n),'Moss, who trades')
       o.angle=Math.atan2(to[0]-x,n-to[1])
    }
  }
  // A chest that nobody can open before he has been to the Banana Factory.
  briars(){
    this.area=1
    this.put('roseGarden','chest',place(33.2,72.6),'A rose for the thorn').angle=Math.atan2(38.4-33.2,72.6-69.8)
  }
  get(id:string){return this.named.get(id)!}
  item(id:string,kind:Good,at:V,offset=.43){
    this.items.push({id,kind,at:at.clone().setY(at.y+offset),area:this.area})
  }
  gems(id:string,points:Road,count:number,arc=0,top?:(x:number,n:number)=>number){
    for(let i=0;i<count;i++){
       const f=i/Math.max(1,count-1),seg=f*(points.length-1),k=Math.min(points.length-2,Math.floor(seg))
       const q=points[k],r=points[k+1],x=mix(q[0],r[0],seg-k),n=mix(q[1],r[1],seg-k)
       this.item(id+i,'gem',place(x,n,top?.(x,n)),.43+arc*Math.sin(f*TAU/2))
    }
  }
  foe(id:string,from:V,to:V,pace=1,kind:Threat='bite',shelf?:Shelf){
    this.foes.push({id,kind,from,to,pace,area:this.area,shelf})
  }
  shelf(id:string,p:Point,w:number,d:number,y:number,kind:Shelf['kind']='sky'){
    const s={id,x:p[0],n:p[1],w,d,y,kind}
    this.shelves.push(s)
    return s
  }
  hill(){
    this.area=1
    const high=(x:number,n:number)=>Math.max(roof(x,n),ground(x,-n))
    const along=(n:number,dx=0)=>place(hillRoad(n)+dx,n,high(hillRoad(n)+dx,n))
    const under=(n:number,dx=0)=>place(cavern(n)+dx,n)
    this.put('shield','chest',place(25.82,43.63),'Acorn Shield').angle=-.653
    this.put('podsign','sign',place(28.17,44.32),'Raise the shield to send peas back to their pods.').angle=-1.26
    this.put('fire','brazier',place(25.32,46.86),'Brush the flame to carry an ember through the webs.')
    this.put('veil1','web',under(48.84))
    this.put('veil2','web',under(54.17))
    this.put('treasury','chest',under(56.13,1.49),'20 gems').angle=-1.04
    this.put('vault','gate',under(58.33),'The switch above the hill opens this gate.')
    const sky=this.shelf('windmill',[40.69,56.93],2.936,2.362,15.64)
    const light=(x:number,n:number)=>heightAt(sky,x,n)
    this.put('wind1','updraft',along(55.57,.75),'Ride the flower up to the cloud switch.').target=
       place(39.68,56.34,sky.y)
    this.put('cloud','switch',place(42.08,57.47,light(42.08,57.47)),'The seed vault is open. Take the ember into the hill!')
    this.put('light2','lantern',along(68.64,.79),'Strawberry Fields')
    this.gems('approach',[[27.56,45.07],[28.6,45.78]],2,.43)
    this.gems('ascent',[[30.64,46.79],[33.68,48.58],[35.23,50.6],[36.14,53.44]],10,0,high)
    this.gems('descent',[[35.42,57.78],[35.15,60.1],[35.37,63.56]],10,0,high)
    this.gems('return',[[35.4,63.98],[36.72,65.85],[38.86,68.55]],7,0,high)
    this.gems('gust',[[38.68,56.51],[39.58,55.37],[41.24,55.72],[42.17,56.74]],8,0,light)
    this.gems('gate1',[[27.54,49.21],[28.88,51.54],[29.94,53.45]],8)
    this.gems('gate2',[[30.06,54.56],[30.41,55.67],[30.59,57.94]],10)
    this.gems('vault',[[31.87,58.91],[33.23,59.81]],4)
    this.item('hillHeart','heart',along(54.92,-1.289),.617)
    this.item('seed1','star',under(59.97,-.36),1.427)
    const pea=(id:string,p:V)=>this.foe(id,p,p,0,'pod')
    pea('greenhorn',along(50.88))
    pea('keeper',along(61.96,-.48))
    pea('vaultguard',under(52.77))
    this.foe('crown',along(54.03,-.54),along(56.74,-.771),1.24)
    this.foe('webbed',under(55.28,-.68),under(57.81,-.44),.87)
    this.foe('slide',along(63.27,.49),along(65.71,.64),1.23)
    this.foe('cottage',along(66.26,-.82),along(67.62,-.63),1.58)
  }
  fields(){
    this.area=2
    const low=(x:number,offset=0)=>place(x,fieldTrack(x)+offset)
    const high=(x:number,offset=0)=>place(x,ridgeTrack(x)+offset)
    this.put('melodica','chest',place(41.96,70.73),'Bramble’s blue melodica').angle=-1.193
    this.put('fork','sign',place(45.04,70.972),'Pick a trail! Follow the strawberries or bounce up to the pickers’ ridge.').angle=-.83
    this.put('shroom','spring',place(46.937,70.654),'Head up the ridge! Jump from stone to stone to reach the heart.')
    this.put('brook','sign',low(51.59,-1.472),'Jump at the bank, then jump again over the water.').angle=-1.587
    for(const [i,[x,width,h]] of highStones.entries()){
       this.shelf('stone'+i,[x,ridgeTrack(x)],width,1.188,h,'step')
    }
    const rows=(id:string,from:number,to:number,count:number,track:typeof low)=>{
       for(let i=0;i<count;i++)this.item(id+i,'gem',track(mix(from,to,i/(count-1))))
    }
    const arc=(id:string,left:number,right:number)=>{
       for(let i=0;i<5;i++){
          const f=i/4,x=mix(left,right,f)
          this.item(id+i,'gem',place(x,fieldTrack(x),1.23),.914+1.34*Math.sin(f*Math.PI))
       }
    }
    rows('patchA',47.616,52.286,10,low)
    arc('brookA',52.86,55.692)
    rows('patchB',56.283,65.326,14,low)
    arc('brookB',65.981,68.981)
    rows('patchC',69.73,81.148,10,low)
    rows('ridgeA',49.393,52.391,9,high)
    rows('ridgeB',58.089,64.374,10,high)
    rows('ridgeC',69.4,77.914,9,high)
    this.item('ridgeHeart','heart',high(63.296,.721),.679)
    for(const [i,x] of [48.87,50.42,51.782,57.96,60.2,63.17,71.36,74.3,78.5].entries()){
       const side=i%2===0?1:-1
       const width=i<3?.473:.867
       this.foe('patch'+i,low(x-width,-side*.519),low(x+width,side*.415),1.06+i%3*.18)
    }
    for(const [i,x] of [50.374,60.331,73.44].entries()){
       this.foe('picker'+i,high(x-.77,.207),high(x+.791,-.364),1.252+.126*i)
    }
    this.put('light3','lantern',place(85.058,79.54),'The Old Canopy')
  }
  canopy(){
    this.area=3
    const foot=(s:number,d=0)=>toGround(woodland.at(s,d),ground)
    const tablet=this.put('tablet','tablet',place(...echoStone),'Song of Sprouting')
    tablet.angle=.754
    this.put('sprout','brambles',foot(7.71),'Play the song on the stone to wake these vines.')
    const flower=this.put('wind2','updraft',place(85.57,87.141),'Ride the wind to four great branches. A Star Seed is shining up there!')
    flower.target=onLimb(0,.709)
    for(const [i,path] of limbs.entries()){
       const last=i===limbs.length-1
       const count=last?3:6
       for(let j=0;j<count;j++){
           const d=mix(.27,path.length-(last?1.49:.344),j/(count-1))
           this.item('bough'+i+'-'+j,'gem',path.at(d))
       }
       if(last)break
       for(let j=0;j<3;j++){
          const f=(j+.38)/2.76
          const p=path.at(path.length-.21).lerp(limbs[i+1].at(.26),f)
          this.item('bud'+i+'-'+j,'gem',p,.537+1.008*Math.sin(f*Math.PI))
       }
    }
    this.foe('treetop',onLimb(1,1.62,.21),onLimb(1,3.489,-.208),1.353)
    this.item('seed2','star',onLimb(3,limbs[3].length-.27),.78)
    for(let i=0;i<14;i++)this.item('grove'+i,'gem',foot(mix(10.713,26.793,i/13)))
    const bounce=this.put('bluecap','spring',foot(33.879,.937),'Bounce over the Strawbites! Look for a chest in the flowers beyond them.')
    for(let k=0;k<5;k++){
       const f=k/4,p=bounce.at.clone().lerp(foot(38.384),f)
       this.item('arc'+k,'gem',p,.782+4.543*Math.sin(f*Math.PI))
    }
    for(let i=0;i<12;i++)this.item('loam'+i,'gem',foot(mix(38.846,48.167,i/11)))
    for(const [i,s] of [13.99,17.44,22.56,28.11,34.64,39.91,44.54,48.33].entries()){
       const sign=i%2?1:-1
       this.foe('wood'+i,foot(s-1.16,sign*.48),foot(s+1.02,-sign*.334),1.031+.177*(i%3))
    }
    this.put('bounty','chest',foot(42.646,1.39),'A chest under the trees').angle=2.49
    this.put('light4','lantern',foot(51.117,.897),'The Waterfall Cliff')
  }
  returnPoint(lift:Place,id:string){
    const ring=this.put(id,'updraft',lift.target!.clone(),'Ride back')
    ring.target=lift.at
    ring.returnOf=lift.id
  }
  waterfall(){
    this.area=4
    const sand=(s:number,side=0)=>toGround(strand.at(s,side),ground)
    const rim=(s:number,side=0)=>toGround(crestRoad.at(s,side),ground)
    const {x,n,y,w,d}=sill
    const shelf=this.shelf('wildflower',[x,n],w,d,y)
    const island=(x:number,n:number)=>place(x,n,heightAt(shelf,x,n))
    this.put('lily','spring',place(...lilyCap),'Ride the mushroom to the green shelf. Step on the seed switch!')
    this.put('valve','switch',island(63.027,94.42),'You woke the wind flower! Follow the glow to the waterfall.')
    const lift=this.put('wind3','updraft',toGround(crownFlower.clone(),ground),'The wind will carry us all the way up!')
    lift.target=toGround(lip.clone(),ground)
    this.returnPoint(lift,'down3')
    this.put('race','sign',rim(12.778,1.559),'The current is fast. Jump between the pennants, then jump again.').angle=-1.093
    this.put('light5','lantern',rim(26.087,-.866),'The Windy Highlands')
    for(let k=0;k<4;k++)this.item('shelf'+k,'gem',island(68.94-k*1.467,95.694-k*.369))
    for(let k=0;k<10;k++)this.item('spray'+k,'gem',sand(2.54+k*3.146))
    this.item('mistHeart','heart',crownFlower,5.611)
    for(let k=0;k<8;k++)this.item('sill'+k,'gem',rim(1.37+k*1.689))
    for(let k=0;k<5;k++){
       const f=k/4,x=mix(57.27,53.975,f)
       this.item('current'+k,'gem',place(x,crossN(x),mix(24.071,23.89,f)),.871+1.47*Math.sin(f*Math.PI))
    }
    for(let k=0;k<10;k++)this.item('west'+k,'gem',rim(18.415+k*.781))
    this.foe('torrent',rim(6.321,-.449),rim(8.52,.368),1.142)
    this.foe('crozier',rim(20.31,.531),rim(22.713,-.54),1.26)
  }
  highlands(){
    this.area=5
    const rim=(s:number,d=0)=>toGround(divide.at(s,d),ground)
    const low=(s:number,d=0)=>toGround(dell.at(s,d),ground)
    this.put('split','sign',rim(4.87,-1.391),'Run to the blue flags. Jump and jump again to land on the ridge.').angle=1.197
    this.put('draft','sign',rim(21.144,-1.323),'Look down between the amber banners. Walk off the edge to catch the wind.').angle=1.696
    const {at,w,d}=lilyRock
    this.shelf('windCradle',[at.x,-at.z],w,d,at.y)
    const lily=this.put('wind4','updraft',at.clone(),'Spread your arms! The wind will take us across.')
    lily.target=rim(35.472)
    this.returnPoint(lily,'back4')
    this.get('back4').target=rim(22.645)
    for(let k=0;k<5;k++){
       const f=k/4,pos=divide.at(mix(6.45,9.733,f))
       this.item('skyline'+k,'gem',pos,.723+1.68*Math.sin(f*Math.PI))
    }
    for(let k=0;k<7;k++)this.item('ridgeWind'+k,'gem',rim(10.941+k*1.741))
    for(let k=0;k<3;k++){
       const pos=flight(new V(),at,at,lily.target,.446+k*.143,3.641)
       this.item('windGem'+k,'gem',pos,.711)
    }
    for(let k=0;k<7;k++)this.item('tallGrass'+k,'gem',rim(36.378+k*1.55))
    this.foe('miller',rim(14.877,.381),rim(17.641,-.577),1.21)
    this.foe('leaf',rim(38.264,-.273),rim(40.946,.398),1.29)
    this.put('twoSeals','sign',rim(45.637,1.234),'Two seals! One is up in the sky. The other is down among the bluebells.').angle=1.141
    const sky=starShelf
    const ledge=this.shelf('bellCloud',[sky.x,sky.n],sky.w,sky.d,sky.y)
    const high=(x:number,n:number)=>place(x,n,heightAt(ledge,x,n))
    const flower=this.put('wind5','updraft',place(4.717,147.847),'The upper seal! See the little sun floating above it?')
    flower.target=high(1.057,151.997)
    this.returnPoint(flower,'down5')
    this.put('sun','switch',high(-.722,152.771),'The sun seal is awake. Look for the moon below.')
    this.item('seed3','star',high(-3,153),.821)
    this.put('moon','switch',low(8.134),'The moon seal is awake. Ride the flower for the sun.')
    this.put('garden','gate',place(gardenGate.x,gardenGate.n),'Two lights open the Garden Gate. Listen for their chimes.')
    this.item('sunRoad','gem',place(4.583,146.812))
    this.item('moonRoad','gem',low(2.528))
    this.item('moonRoad2','gem',low(5.273))
    for(let k=0;k<3;k++)this.item('door'+k,'gem',rim(65.664+k*1.019))
    this.put('light6','lantern',rim(69.135,1.074),'The Royal Garden')
  }
  royal(){
    this.area=6
    const stair=(s:number,d=0)=>toGround(court(s,d),ground)
    this.put('steps','sign',stair(3.317,-1.338),'Four terraces to Jan’s garden. The flowers are waiting for his song.').angle=-.841
    for(const [j,start] of [2.306,8.493,15.575].entries()){
       for(let i=0;i<3;i++)this.item('tier'+j+'-'+i,'gem',stair(start+1.569*i))
    }
    for(let i=0;i<16;i++)this.item('parade'+i,'gem',stair(22.149+1.137*i))
    for(const [i,s] of [9.179,24.114,33.462,38.68].entries()){
       const side=i%2?1:-1
       this.foe('rose'+i,stair(s-.738,.416*side),stair(s+.664,-.44*side),1.181+.08*i)
    }
    this.put('light7','lantern',stair(30.921,1.291),'The Royal Garden')
    this.put('rest','chest',stair(35.836,-1.333),'Healing heart').angle=-.673
    this.put('janSign','sign',stair(40.341,1.447),'When Jan leaps, move away from the ring. When he bows, jump onto his leaves!').angle=-.19
    this.put('songGate','gate',place(songGate.x,songGate.n),'Play the Song of Sprouting for the last gate.')
    this.put('keeper','home',place(janRing.x,janRing.n-9.841),'Jan’s garden')
  }
  meadow(){
    this.area=0
    this.put('trailhead','sign',onRoad(6.48,.96),'Follow the green gems to the lantern.')
    this.put('bop','sign',onRoad(11.02,-1.22),'Jump onto a Strawbite to bounce off its crown.')
    this.put('lip','sign',onRoad(22.5,-1.42),'Jump again in the air to reach the grass above.')
    this.put('cap','spring',place(15.72,27.44),'Land on the mushroom to reach the sky ledge.')
    const shelf=this.shelf('lookout',[18.32,31.31],2.18,2.96,10.88)
    this.put('light1','lantern',onRoad(40.9,1.392),'Hollow Hill')
    this.gems('st',[[1.36,4.67],[2.84,6.27],[4.55,9.52]],7)
    this.gems('bp',[[5.53,11.61],[6.09,14.19]],4,.75)
    this.gems('sh',[[4.36,16.15],[3.56,18.23],[5.73,20.96]],6)
    this.gems('up',[[7.02,20.44],[9.65,24.1]],5,.3)
    this.gems('lip',[[10.02,24.22],[10.49,25.32],[11.25,26.07]],3,.433)
    this.gems('wind',[[12.64,28.42],[14.9,32.1],[18.6,35.79]],6)
    const clouds=(x:number,n:number)=>heightAt(shelf,x,n)
    this.gems('sky',[[17.52,29.62],[18.11,31.66],[19.23,33.11]],5,.087,clouds)
    this.item('meadowHeart','heart',place(17.14,32.62,clouds(17.14,32.62)),.67)
    this.gems('last',[[19.26,36.5],[22.19,40.23]],5)
    this.foe('bramble',onRoad(12.04),onRoad(14.15),.872)
    this.foe('hedge',onRoad(15.16,-.32),onRoad(17.76,.31),1.08)
    this.foe('dancer',onRoad(19.42,.176),onRoad(21.45,-.196),.94)
    this.foe('crook',onRoad(27.03,.13),onRoad(29.83,-.12),1.11)
    this.foe('foothill',onRoad(32.91,-.22),onRoad(35.42,.22),.93)
    this.foe('skipper',place(19.05,29.92,shelf.y),place(18.64,33.56,shelf.y),.84,'bite',shelf)
    this.foe('watch',onRoad(36.4),onRoad(38.61),1.03)
  }
}
