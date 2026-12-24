import {TAU,type V} from '../../src/math'
import type {Lamp} from './lamps'
import {inDepot} from './depot'
import {deepIn} from './plan'
import {inTower} from './tower'
import {balcony,camp,dovecote,east,hub,palms,starDeck,wagon,west,whistleDeck} from './roofs'
import {pylons,rope,ropeAt} from './aloft'

// Light on the roofs. Every lamp of these is drawn with the thing it hangs on.
const warm:[number,number,number]=[1,.60,.24],milk:[number,number,number]=[1,.78,.46],moon:[number,number,number]=[.52,.66,1.1]
export const roofLamps:Lamp[]=[]
const put=(x:number,n:number,y:number,power=9,reach=12,ink=warm)=>roofLamps.push({x,n,y,power,reach,ink,roof:true})
for(const [x,n] of [[46,-4],[51.5,0],[57,4],[46,4],[57,-4]] as const)put(x,n,camp.y+3,8,11)
put(palms.x,palms.n,palms.y+3.6,8,12,milk);for(const g of [.6,2.7,4.8])put(palms.x+Math.sin(g)*3.4,palms.n+Math.cos(g)*3.4,palms.y+5.6,2.2,8,moon)
put(dovecote.x,dovecote.n,dovecote.y+2.8,3.2,8);for(const g of [1.2,4.4])put(dovecote.x+Math.sin(g)*4.6,dovecote.n+Math.cos(g)*4.6,dovecote.wall-1,6,9)
put((wagon.x0+wagon.x1)/2,(wagon.n0+wagon.n1)/2,wagon.wall-.3,2.3,8);put(75.45,-17.95,wagon.y+.45,.7,4,[1,.42,.14]);put(74,wagon.n0-1.4,wagon.y+1.8,7,8);for(const s of [-1,1])put(74+s*3.6,-19.6,wagon.y+1.5,5,7)
put(hub.x,hub.n,hub.y+2.4,7,11);put(24,0,58.6,6,11);put(34,-7,55.8,6,10);put(74,0,58.6,6,11);put(96,6,57,6,11)
for(const g of [-1.2,-.4,.5,1.1])put(balcony.x+Math.sin(g)*5.4,balcony.n+Math.cos(g)*5.4,balcony.y+2.1,1.7,8)
for(const o of [starDeck,whistleDeck])for(let i=0;i<3;i++){const g=i/3*TAU+.7;put(o.x+Math.sin(g)*4.3,o.n+Math.cos(g)*4.3,o.y+1.8,7,9)}
{const q={x:0,n:0,y:0},c={x:0,n:0,y:0};for(const [i,s] of pylons){(i?east:west).at(s,c);ropeAt(i,s,q);const dx=(c.x-q.x)/rope.side,dn=(c.n-q.n)/rope.side;put(c.x+dx*3.3,c.n+dn*3.3,c.y+rope.up+.7,8,12)}}
// Wherever he may rest there is a lamp of Pip's, and it is warm beside it.
export const restLamps=(places:Iterable<{kind:string;at:V}>):Lamp[]=>[...places].filter(o=>o.kind==='lantern').map(({at:{x,y,z}})=>{
   const tower=inTower(x,-z,y),round=inDepot(x,-z,y+1)
   return {x,n:-z,y:y+1.9,power:tower?1.6:3.4,reach:8,ink:warm,tower,depot:round,deep:deepIn(x,-z,y+1),roof:!tower&&!round&&y>44}
})
