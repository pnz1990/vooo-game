import {Directory as Shared,type Knot,type Placed} from '../../src/gameplay/directory'
import type {PatrolPath} from '../../src/gameplay/enemies'
import type {Present} from '../../src/gameplay/parts'
import type {Terrain} from '../../src/gameplay/terrain'
import {V} from '../../src/math'
import {bale,booth,comb,corner,ground,hub,meadow,nod,offTop,onTop,ring,start} from '../stage/land'
import {surface} from '../stage/crossings'
import {bed,stool} from '../stage/village'
import {nest} from '../parts/climb'

export type Kind='sign'|'lantern'|'chest'|'tablet'|'stall'|'folk'|'crystal'|'prize'
export interface Place extends Placed{kind:Kind}
export interface Roamer extends PatrolPath{id:string;area:number}
export const areas=['The Keyhole','The Landing','The Rolling Hill','Behind the Hill','The Singing Steps','Nod','The Meadow','The Coil'] as const
export {surface}
export const presents:Record<string,Present>={
   bubble:{gift:'bubble',name:'Bubble Spell',says:'The Bubble Spell! For a whole minute nothing gets at us. After that it has to rest for a while.',does:'For a minute nothing can hurt Vooo. Guardians burst it.'},
   moon:{gift:'boomerang',name:'Moon Boomerang',says:'It is the moon! It fell out of the painted sky. And I believe that it comes back when one throws it.',does:'Hits everything on its way out and home, and brings gems along.'}
}
export const gold:Record<string,number>={fallChest:25,keyChest:15,tableChest:20,stepsChest:20,hillChest:20}
const arc=(from:number,to:number,side:number,step=2.1):Knot[]=>{const out:Knot[]=[];for(let s=from;s<=to;s+=step){const p=ring.at(s,side);out.push([p.x,-p.z])}return out}
export class Directory extends Shared<Place,Roamer>{
   constructor(){
      super(surface)
      const lamp=(id:string,x:number,n:number,area:number,text:string,faces:readonly [number,number])=>{this.area=area;return this.put(id,'lantern',this.at(x,n),text,{faces})}
      // ---------------------------------------------------- the way in, high up in the south
      this.area=0
      this.put('startSign','sign',this.at(3.2,-44.2),'Please be quiet. Nobody in here can sleep as it is.',{faces:[0,-47],mark:0})
      this.put('keyChest','chest',this.at(-3.4,-47.6),'Lost by somebody who yawned.',{faces:[0,-45]})
      this.gems('way',[[-9,-45.6],[-20,-44.3],[-30,-41.6],[-35,-34],[-30,-28.6]],8)
      this.area=1
      lamp('hubLight',-5.4,-22.4,1,'The lantern by the lake. Every way goes round it.',[0,-25])
      this.put('hubSign','sign',this.at(4.6,-22.4),'Left, the Rolling Hill. Right, the Singing Steps. Neither rolls nor sings.',{faces:[0,-26],mark:0})
      this.put('hubStall','stall',this.at(booth.x,booth.n),'Moss',{faces:[2,-25]})
      const road=(id:string,s:number,count:number,side=0)=>this.gems(id,arc(s,s+count*2.1,side),count)
      road('sw',16,5);road('nw',92,5,.5);road('ne',150,5,-.4);road('se',240,4)
      this.area=2
      lamp('hillLight',-39.4,-21,2,'It is warm here, and it smells of cake.',[-42,-18])
      this.put('hillSign','sign',this.at(-36.4,-24.6),'The Rolling Hill. Three canes are stuck under it. One does not need a sword to knock.',{faces:[-33,-22],mark:0})
      this.put('hillCrystal','crystal',new V(offTop.x,ground(offTop.x,offTop.n+1.3),-(offTop.n+1.3)),'')
      this.put('hillChest','chest',this.at(-49.8,-38.8),'Somebody was saving it for after a nap.',{faces:[-46,-36]})
      this.gems('ramp',[[-38,-27],[-46,-29],[-53,-27.6]],4)
      this.area=3
      lamp('backLight',-68.4,-29.4,3,'Hardly anybody ever comes round the back.',[-71,-26])
      this.put('drizzle','folk',this.at(corner.x,corner.n),'Drizzle')
      this.gems('back',[[-71.6,-20],[-71.4,-8],[-71,6]],5)
      this.area=4
      lamp('stepsLight',30.4,-31.6,4,'The big crystals here used to sing. One can still see how.',[34,-30])
      this.put('stepsSign','sign',this.at(33.2,-30.6),'The Singing Steps. Do not walk. Jump!',{faces:[31,-29],mark:0})
      this.put('stepsCrystal','crystal',new V(comb.x+comb.wide*comb.count+1.8,ground(comb.x+comb.wide*comb.count+1.8,-31.6),31.6),'')
      this.put('stepsChest','chest',this.at(27.6,-39.6),'It plays a note when it opens. The wrong one.',{faces:[31,-36]})
      this.put('baleSign','sign',this.at(66.2,-9.4),'PLEASE DO NOT PULL AT THE BALE. We have lost two spoons and a fork already.',{faces:[63,-6],mark:0})
      this.put('moon','prize',this.at(bale.x,bale.n),'Moon Boomerang')
      this.area=5
      lamp('nodLight',53.4,1.4,5,'The village of Nod. All the windows are lit, all night.',[50,4])
      this.put('tablet','tablet',this.at(nod.x+6.4,nod.n-5.2),'Echo Tablet',{faces:[nod.x,nod.n]})
      this.put('praline','folk',this.at(58.4,8.4),'Praline',{faces:[54,4]})
      this.put('nougat','folk',this.at(63,-.2),'Nougat',{faces:[60,3]})
      this.put('nodSign','sign',this.at(51.6,8.6),'NOD. Please make as much noise as you like. It makes no difference.',{faces:[48,7],mark:0})
      this.gems('overBed',[[bed.x-.6,bed.n-.5],[bed.x+.6,bed.n+.5]],3,3.1)
      this.gems('nodRow',[[55.4,5.2],[58,6]],3)
      this.area=6
      this.put('dragee','folk',this.at(stool.x,stool.n),'Dame Dragée',{faces:[56,25]})
      this.item('star1','star',this.at(stool.x-1.5,stool.n-.7),.9,'counted')
      lamp('meadowLight',52.6,26.6,6,'Good grass for sheep, they say.',[49,24])
      this.put('tableChest','chest',this.at(-27,8),'What a view. Whoever sat here could have slept anywhere.',{faces:[-20,2]})
      this.area=1
      this.put('nonpareil','folk',this.at(-14.6,21.4),'Nonpareil',{faces:[-15,27]})
      this.item('star2','star',this.at(-11,19.6),.9,'mobile')
      this.put('cloudSign','sign',this.at(-31.2,-13.2),'To bed, for people who like to lie high up. NOT IN THE RAIN!',{faces:[-34,-16],mark:0})
      this.item('star3','star',new V(nest.x,nest.y,-nest.n),1.1)
      this.area=7
      lamp('coilLight',-47.2,30.2,7,'Something up there used to go round.',[-44,28])
      this.put('coilCrystal','crystal',this.at(-53.4,37.4),'')
      this.put('pondSign','sign',this.at(33.2,29.0),'Gumbo blows the largest bubbles in the cave. Please do not step in. It takes one along!',{faces:[34,26],mark:0})
      this.put('bubble','folk',new V(28.6,ground(28.6,44.6),-44.6),'Gloop',{faces:[33,44]})
      this.put('fallChest','chest',new V(4,ground(4,45.2),-45.2),'Behind a waterfall there is always something. That is a rule.',{faces:[4,40]})
      this.gems('shelf',[[10,44],[1,44.2]],4);this.gems('shelf2',[[-15.5,43.8],[-24.5,44]],4)
      const walk=(id:string,area:number,a:readonly [number,number],b:readonly [number,number],pace=1)=>this.foes.push({id,area,from:this.at(...a),to:this.at(...b),pace})
      walk('h1',1,[-15,-29],[-20,-22],.9);walk('h2',2,[-37,-8],[-34,4],.9);walk('h3',7,[-32,31],[-24,27],1);walk('h4',6,[45,14],[41,24],.9);walk('h5',4,[24,-26],[28,-20],1);walk('h6',3,[-70,-16],[-73,-2],.8)
      void start;void hub;void meadow;void onTop
   }
}
export type Floor=Terrain<Place>
