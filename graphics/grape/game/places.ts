import {Directory as Shared,type Knot,type Placed} from '../../src/gameplay/directory'
import type {Present} from '../../src/gameplay/parts'
import type {PatrolPath} from '../../src/gameplay/enemies'
import {V} from '../../src/math'
import {cella,crest,standing,stones,underfoot} from '../stage/hill'
import {drum,stump} from '../stage/hollow'
import {bench,pot,seat} from '../stage/village'
import {painted,press} from '../stage/crossing'
import {before} from '../../src/gameplay/paintedwall'
import {balcony,capstans,decks,onDeck,shelfA,toLake,zipAt} from '../stage/hearths'
import {booth,court,dell,descent,ground,ring,shrine,start,terraces,village} from '../stage/land'

export type Kind='sign'|'lantern'|'chest'|'tablet'|'stall'|'gate'|'folk'|'brazier'|'bowl'|'lever'|'spring'|'mushroom'|'capstan'|'drum'|'knot'|'mural'
export interface Place extends Placed{kind:Kind}
export interface Roamer extends PatrolPath{id:string;area:number}
/** What the grey dream has tied into her sleep, in the order one gets to them. */
export const tangles=['knotDoor','knotTail','knotTemple','knotNeck','knotBrow'] as const
export const areas=['The Landing','Lantern Falls','The Village of the Elders','The Nodding Rock','The Treetops','The Turning Court','The Grape Terraces','The Hill'] as const
export const surface=(x:number,n:number,y?:number)=>{if(!standing.up)return Math.max(ground(x,n),underfoot(x,n,y));const h=underfoot(x,n,y);return h>-2.4?h:-60}
export const presents:Record<string,Present>={
   bootsChest:{gift:'boots',name:'Wind Boots',says:'The Wind Boots! Up in the air there is a third jump in them. Press [jump] once more!',does:'A third jump, off thin air.'}
}
export const gold:Record<string,number>={deckChest:25,courtChest:20,shrineChest:20,fallsChest:20,ledgeChest:15,dellChest:20,terraceChest:20,hollowChest:25}

const arc=(from:number,to:number,side:number,step=2.1):Knot[]=>{const out:Knot[]=[];for(let s=from;s<=to;s+=step){const p=ring.at(s,side);out.push([p.x,-p.z])}return out}
export class Directory extends Shared<Place,Roamer>{
   constructor(){
      super(surface)
      const {put,item}=this,lamp=(id:string,x:number,n:number,area:number,text:string,faces:readonly [number,number]=[0,0])=>{this.area=area;return this.put(id,'lantern',this.at(x,n),text,{faces})}
      void put;void item
      // ---------------------------------------------------- the landing, south
      this.area=0
      this.put('startSign','sign',this.at(6.4,-82.6),'Down to the lake. The jungle is open: go wherever you like.',{faces:[4,-86],mark:0})
      this.put('ledgeChest','chest',this.at(1.4,-88.2),'The view was free as well.',{faces:[4,-84]})
      this.gems('way',[[4,-80.4],[1,-77],[-4,-73.4],[-6.4,-68.5],[-4.6,-63],[-1,-57]],7)
      lamp('hubLight',-6.4,-48.6,0,'The lantern at the landing. From here every way leads round the lake.',[0,-52])
      this.put('hubSign','sign',this.at(4.8,-46.8),'Left, the Lantern Falls. Right, the Grape Terraces. Straight on, the temple. Mind the steps, some of them are gone.',{faces:[0,-53],mark:0})
      this.put('hubStall','stall',this.at(booth.x,booth.n),'Moss',{faces:[2,-50]})
      // Along the back of the Stone Serpent.
      stones.forEach((o,i)=>{if(i%2)this.item('serpent'+i,'gem',new V(o.x,o.y,-o.n))})
      // ------------------------------------------ what the people of the lake painted
      for(const o of painted){const p=before(o.at,o.yaw);this.put(o.id,'mural',this.at(p.x,-p.z),'',{faces:[o.at.x,-o.at.z]})}
      // ---------------------------------------------------- once round the lake
      const road=(id:string,s:number,count:number,side=0)=>this.gems(id,arc(s,s+count*2.1,side),count)
      road('sw',26,5);road('nw',118,5,.5);road('ne',206,5,-.4);road('se',290,5)
      this.area=1
      lamp('fallsLight',-60.4,7.4,1,'Under the falls it is never quite dry.',[-57,4])
      this.gems('log',[[-57.5,-8.2,1.7],[-57.5,.4,1.7]],4)
      this.put('fallsSign','sign',this.at(-59.2,2.3),'Fire for the bowl behind the water. It does not like getting wet.',{faces:[-55,3],mark:0})
      this.put('fallsChest','chest',this.at(-83.4,-5.3),'Dry as a bone, behind all that water.',{faces:[-82.6,2]})
      this.gems('pool',[[-80.4,-2.6,4.6],[-79.0,-3.3,2.6],[-77.7,-3.9,.35]],3)
      this.put('dellChest','chest',this.at(dell.x-6.2,dell.n-6.6),'Something was growing on it.',{faces:[dell.x,dell.n]})
      this.gems('dell',[[dell.x-4,dell.n+3],[dell.x,dell.n+4.6],[dell.x+4,dell.n+3],[dell.x+4.6,dell.n-1]],5)
      this.area=2
      lamp('villageLight',-44.6,44,2,'The elders nod. They would have lit it themselves, but the stairs…',[-40,43])
      this.put('elders','folk',seat(1).setY(ground(bench.x,bench.n)),'The elders',{angle:bench.yaw})
      this.put('mama','folk',this.at(pot.x-1.0,pot.n+1.6),'Mama Muscat',{faces:[village.x,village.n+1]})
      this.item('star1','star',this.at(pot.x-2.4,pot.n+1.2),.9,'muscat')
      this.item('star2','star',this.at(bench.x+2.9,bench.n-.6),.9,'walls')
      this.put('tablet','tablet',this.at(village.x-6.8,village.n+7),'Echo Tablet',{faces:[village.x,village.n]})
      this.area=3
      lamp('headLight',18.6,60.6,3,'It is warm here. And it smells of grapes.',[16,56])
      this.put('noseSign','sign',this.at(14.2,60.6),'It breathes in, it breathes out. In between one gets by.',{faces:[13,57],mark:0})
      this.put('shrineChest','chest',this.at(11.5,72.7),'Whoever built this liked the view.',{faces:[8,69]})
      this.area=4
      lamp('groveLight',57.4,31,4,'High above somebody is humming.',[53,30])
      this.put('groveSign','sign',this.at(57.6,37.2),'Up there one goes by vine. And one needs both hands for it!',{faces:[60,31],mark:0})
      this.put('groveCap','spring',this.at(55.7,35.7),'')
      this.put('shelfCap','spring',new V(decks.a.x+Math.cos(shelfA.a)*(shelfA.d+.25),shelfA.y,-decks.a.n-Math.sin(shelfA.a)*(shelfA.d+.25)),'')
      {const o=onDeck(decks.b,-1.15,2.5);this.put('deckChest','chest',o,'For whoever comes by air.',{faces:[decks.b.x,decks.b.n+1]})}
      this.put('zip','folk',onDeck(decks.c,toLake+.60,3.0),'Zip',{faces:[zipAt.x,-zipAt.z]})
      this.item('star3','star',this.at(1.9,-53.4),.9,'zip')
      this.area=5
      lamp('courtLight',59.4,10.6,5,'The stones here have been turned often. One can see it.',[56,7])
      capstans.forEach((o,i)=>this.put('turn'+'ABC'[i],'capstan',new V(o.x,o.y,-o.n),'',{angle:Math.PI}))
      this.put('courtSign','sign',this.at(balcony.x-balcony.wide-6.2,balcony.n+2.2),'Every wheel turns two rings. The fire goes in from the outside.',{faces:[62,2],mark:0})
      this.put('courtChest','chest',this.at(84.4,10.5),'It rattles. One of the stones was loose.',{faces:[80,8]})
      this.area=6
      lamp('vineLight',42.2,-40.6,6,'A good place for grapes, and for a rest.',[44,-34])
      const row=(k:number,b:number)=>{const r=terraces.from+terraces.deep*(k+.5),a=b*Math.PI/180;return this.at(Math.sin(a)*r,Math.cos(a)*r)}
      this.put('corky','folk',this.at(press.corky.x,press.corky.n),'Corky',{faces:[press.x,press.n]})
      this.put('terraceChest','chest',row(4,139.2),'The best grapes grow at the top.',{faces:[0,0]})
      for(let k=0;k<4;k++)this.gems('row'+k,Array.from({length:4},(_,i)=>{const p=row(k,122+k%2*8+i*4);return [p.x,-p.z] as Knot}),3)
      // Who rolls about here.
      const walk=(id:string,area:number,a:readonly [number,number],b:readonly [number,number],pace=1)=>this.foes.push({id,area,from:this.at(...a),to:this.at(...b),pace})
      walk('g1',0,[-26,-55],[-34,-51],.9);walk('g2',1,[-61,-14],[-62,-22]);walk('g3',2,[-40,55],[-31,57],.8);walk('g4',3,[25,60],[31,57]);walk('g5',4,[49,45],[55,48],.9);walk('g6',5,[61,-6],[60,-14]);walk('g7',6,[30,-49],[38,-47],.8);walk('g8',1,[-62,17],[-60,26],.9)
      this.area=7
      lamp('templeLight',2.7,-8.35,7,'All the way up. Somebody has kept this one burning for a very long time.',[0,-6])
      this.put('bootsChest','chest',new V(cella.x,crest.y+.03,-(cella.n+.95)),'',{faces:[cella.x,cella.n-6]})
      this.put('drum','lantern',new V(3.9,1.0,-4.7),'Warm light, and below it a heart that beats.',{faces:[0,2]})
      this.put('heartDrum','drum',new V(0,drum.y,-drum.n),'')
      this.put('hollowChest','chest',new V(stump.x,stump.y+.02,-stump.n),'That was a jump more than anybody had reckoned with.',{faces:[4,1]})
      for(const id of tangles)this.put(id,'knot',new V(0,-40,0),'')
      void start;void descent;void court;void shrine
   }
}
export type Floor=import('../../src/gameplay/terrain').Terrain<Place>
