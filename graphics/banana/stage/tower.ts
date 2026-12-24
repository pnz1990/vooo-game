import {V} from '../../src/math'
import type {Body,Post,Way} from './plan'

// The sorting tower stands on the hill behind the hall. For eighty years every
// parcel of the factory went through it, and it still goes by the same rule:
// a parcel wears a label, and the label says where it may go. Vooo is a parcel
// as soon as somebody has stamped him.
//
// It is one shaft from the letters at the bottom to the clock at the top, with
// lofts along its walls: 32 metres square, and 70 high.
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
export const tower={x:50,n:-62,x0:34,x1:66,n0:-78,n1:-46,wall:1.4,foot:26,ceil:79,floor:80,top:95,peak:109}
// Where the lift stops, and the bridge that leads over from the hall.
export const upY=41
export const upDoor={x0:47.9,x1:52.1,y0:upY,y1:44.2}
export const span={x0:48.2,x1:51.8,n0:-46.1,n1:-31.2}
export const inTower=(x:number,n:number,y:number,pad=.7)=>x>tower.x0-pad&&x<tower.x1+pad&&n>tower.n0-pad&&n<tower.n1+pad&&y>18&&y<tower.top+4

// What a label can say.
export type Label=0|1|2|3
export const labels=['nothing','a banana','a star','a leaf'] as const
export const labelInk=[0xb98d5e,0xf0b429,0xe06a4f,0x6fae54] as const

export const reception={x0:tower.x0,x1:tower.x1,n0:-53.4,n1:tower.n1,y:upY}
export const westLoft={x0:tower.x0,x1:40.5,n0:-69,n1:-56,y:46}
export const ledgeA={x0:60,x1:tower.x1,n0:-66.5,n1:-56,y:47.6}
export const eastLoft={x0:59.2,x1:tower.x1,n0:-69.5,n1:-54.5,y:52}
// The sorting ring turns with the clock, seen from above.
export const ring={x:tower.x,n:tower.n,r0:5.2,r1:8.6,y:52,thick:.5,spin:.235}
// Three decks round the ring, each behind a flap that knows one label.
export const south={x0:47,x1:53,n0:tower.n0,n1:-71.2,y:52},westDeck={x0:tower.x0,x1:40.8,n0:-65,n1:-59,y:52},northDeck={x0:47,x1:53,n0:-52.8,n1:tower.n1,y:52}
export const fence=3.4,dome=ring.y+4.8
// The stamping street: a belt against him, stamps that do not ask, and three
// gates that do.
export const street={x0:38.5,x1:60.6,n0:-77.4,n1:-72,mid:-74.7,y:58,roof:62.5,gates:[45.8,53.2,60.4]} as const
export const eastEnd={x0:street.x1,x1:tower.x1,n0:tower.n0,n1:-60.3,y:58},arm={x0:53.9,x1:street.x1,n0:-63.7,n1:-60.3,y:58}
// Trays on an endless chain, up on one side and down on the other.
export const spine={x:tower.x,n:tower.n,off:2.4,low:30,high:71.6,half:1.15,trays:15,speed:1.6,phase:1.1445}
export const loop=2*(spine.high-spine.low)+2*Math.PI*spine.off
// Where a tray is after `s` metres, from the foot of the side that goes up.
export function along(s:number,out:{x:number;y:number}){
   const {x,off:r,low,high}=spine,h=high-low,a=Math.PI*r
   s=((s%loop)+loop)%loop
   if(s<h){out.x=x+r;out.y=low+s;return out}
   if(s<h+a){const g=(s-h)/r;out.x=x+r*Math.cos(g);out.y=high+r*Math.sin(g);return out}
   if(s<2*h+a){out.x=x-r;out.y=high-(s-h-a);return out}
   const g=(s-2*h-a)/r;out.x=x-r*Math.cos(g);out.y=low-r*Math.sin(g);return out
}
export const gangway={x0:50.9,x1:53.9,n0:-60.7,n1:-53.4,y:upY}
export const crown={x0:47,x1:57,n0:-60.6,n1:-55,y:70}
export const shelf={x0:57.5,x1:tower.x1,n0:tower.n0,n1:-69,y:76}
export const steps={x:63.6,n0:-69,n1:-60,half:1.3}
// Parcels that nobody ever unpacked. Cut the ribbon, and all four sides fold
// down into a cross one can stand on. `hang` is how much higher it hangs while
// it is shut, so that nobody climbs on its lid.
export interface Parcel{id:string;x:number;n:number;y:number;hang?:number;swing?:[dx:number,dn:number,pace:number];bob?:[number,number];ink:number;ribbon:number}
export const packed=1.3
export const parcels:Parcel[]=[
   {id:'gift1',x:44.6,n:-69,y:46,hang:1.4,ink:0xc79a63,ribbon:0xc8473a},
   {id:'gift2',x:52.6,n:-71.6,y:46.6,ink:0xd8b27a,ribbon:0x3f7fa8},
   {id:'gift3',x:60.6,n:-70.4,y:47.2,swing:[1.3,0,.95],ink:0xc08a58,ribbon:0x5b9a58},
   {id:'gift4',x:42.6,n:-58.5,y:71.2,hang:.4,ink:0xd8b27a,ribbon:0xc8473a},
   {id:'gift5',x:41.6,n:-66.9,y:72.6,bob:[.6,.9],ink:0xc79a63,ribbon:0xe0a030},
   {id:'gift6',x:49.8,n:-70.6,y:74.1,swing:[1.2,.5,.85],ink:0xc08a58,ribbon:0x3f7fa8}
]
// Stamps. One that waits for him comes down when he stands below it, the
// others come down on their beat whether he is there or not.
export interface Stamp{id:string;x:number;n:number;y:number;mark:Label;along:number;aside:number;beat?:number;needs?:string}
export const stamps:Stamp[]=[
   {id:'stampBanana',x:43.2,n:-49.8,y:upY,mark:1,along:.95,aside:.95},
   {id:'stampStar',x:63.2,n:-58.4,y:ledgeA.y,mark:2,along:.95,aside:.95,needs:'airA'},
   {id:'ringStar',x:tower.x+4.9,n:tower.n-4.9,y:ring.y,mark:2,along:1.1,aside:1.1,beat:0},
   {id:'ringBanana',x:tower.x-4.9,n:tower.n-4.9,y:ring.y,mark:1,along:1.1,aside:1.1,beat:2},
   {id:'street1',x:42.4,n:street.mid,y:street.y,mark:1,along:1,aside:2.6,beat:0},
   {id:'street2',x:48.4,n:street.mid+1.3,y:street.y,mark:2,along:1,aside:1.3,beat:1},
   {id:'street3',x:51.2,n:street.mid,y:street.y,mark:3,along:1,aside:2.6,beat:3},
   {id:'street4',x:54.7,n:street.mid-1.3,y:street.y,mark:3,along:.9,aside:1.3,beat:0},
   {id:'street5',x:56.6,n:street.mid,y:street.y,mark:2,along:.8,aside:2.6,beat:2},
   {id:'street6',x:59.1,n:street.mid,y:street.y,mark:1,along:.7,aside:2.6,beat:2.5}
]
// Flaps and gates. `way` points through it, to where the label counts.
export interface Flap{id:string;mark:Label;x:number;n:number;y:number;half:number;high:number;way:[number,number];open?:string}
export const flaps:Flap[]=[
   {id:'flapLeaf',mark:3,x:50,n:south.n1-.15,y:52,half:1.1,high:2.4,way:[0,-1]},
   {id:'flapBanana',mark:1,x:westDeck.x1-.15,n:-62,y:52,half:1.1,high:2.4,way:[-1,0]},
   {id:'flapStar',mark:2,x:50,n:northDeck.n0+.15,y:52,half:1.1,high:2.4,way:[0,1]},
   ...street.gates.map((x,i):Flap=>({id:'gate'+i,mark:([1,2,3] as const)[i],x,n:street.mid,y:street.y,half:2.7,high:4.4,way:[1,0],open:'spineOn'})),
   {id:'flapNone',mark:0,x:57,n:-53.8,y:tower.foot,half:1.1,high:2.4,way:[0,1]}
]
// The office for letters that nobody can read any more.
export const office={x0:52,x1:62,n0:-54,n1:tower.n1,y:tower.foot,top:30.4}
// Chests of drawers along its walls.
export const drawers=[[53,-46.7],[54.4,-46.7],[55.8,-46.7],[61.4,-51]] as const
// A pipe has been dripping there for years. No ink survives that.
export const drip={x:41,n:-72.4,r:1.25,y:tower.foot,from:39}
// Glass tubes. Air takes along whoever has the right label on.
export interface Tube{id:string;mark?:Label;mouth:[number,number,number];in:[number,number];line:[number,number,number][];out:[number,number];needs?:string}
const trunk:[number,number,number][]=[[61.2,-49.6,42.3],[63.7,-49.6,42.5],[64.7,-49.4,45.4]]
export const tubes:Tube[]=[
   {id:'toWest',mark:1,mouth:[60.4,-49.6,upY],in:[1,0],line:[...trunk,[64.7,-48.6,52],[62,-47.3,56.4],[50,-47.2,57],[38.4,-47.3,56.4],[35.3,-49.6,54],[35.1,-54.6,50.4],[35.3,-57.8,47.7],[37,-59.4,47.2]],out:[.8,-.6]},
   {id:'toEast',mark:2,mouth:[60.4,-49.6,upY],in:[1,0],line:[...trunk,[64.8,-49.2,51],[64.8,-51,54.4],[64.6,-54.4,54.1],[63.6,-56.8,53.3]],out:[-.35,-.94]},
   {id:'toSouth',mark:3,mouth:[60.4,-49.6,upY],in:[1,0],line:[...trunk,[64.8,-48.8,54],[63,-47.3,61.6],[50,-47.2,63.4],[38,-47.3,63.6],[35.1,-50,63.4],[34.9,-60,62.6],[34.9,-70,61.2],[35.3,-73.6,59.4],[37,-74.7,59.2]],out:[1,0],needs:'airB'},
   {id:'leafTube',mark:3,mouth:[50,-76.2,south.y],in:[0,-1],line:[[50,-76.5,53.3],[49.4,-77.3,54.4],[46,-77.4,55.4],[38,-77.4,56.4],[35.1,-77.2,57.6],[34.9,-76.4,59],[36.4,-75.2,59.2]],out:[1,0],needs:'airB'},
   {id:'bananaTube',mark:1,mouth:[36,-62,westDeck.y],in:[-1,0],line:[[35.6,-62,53.3],[34.9,-61.2,52.6],[34.8,-58,50],[34.8,-54,45],[35.2,-52,42.7],[37,-51.2,42.3]],out:[1,0]},
   {id:'returns',mouth:[42,-50.4,tower.foot],in:[0,1],line:[[42,-49.6,27.3],[41.4,-47.6,28],[40,-46.8,31],[39.6,-46.8,39],[39.8,-47.4,42],[40.6,-49,42.3]],out:[.5,-.86]}
]
export const mouths=[...new Map(tubes.map(t=>[t.mouth.join(),t])).values()]

export interface Tools{
   box(look:Body['look'],x0:number,x1:number,n0:number,n1:number,y0:number,y1:number,more?:Partial<Body>):Body
   deck(look:Body['look'],x0:number,x1:number,n0:number,n1:number,y:number,thick?:number,more?:Partial<Body>):Body
   way(id:string,look:Body['look'],from:V,to:V,half:number,more?:Partial<Way>):Way
   post(x:number,n:number,r:number,y0:number,y1:number,more?:Partial<Post>):Post
   rail(y:number,...line:[number,number][]):void
}
type Room={x0:number;x1:number;n0:number;n1:number;y:number}
export function sortingTower({box,deck,way,post,rail}:Tools){
   const {x0,x1,n0,n1,wall:W,foot,ceil,floor,top}=tower,D=upDoor
   // Four walls, with one door in the north.
   box('none',x0-W,x0,n0-W,n1+W,foot-6,top+1);box('none',x1,x1+W,n0-W,n1+W,foot-6,top+1);box('none',x0,x1,n0-W,n0,foot-6,top+1)
   box('none',x0,D.x0,n1,n1+W,foot-6,top+1);box('none',D.x1,57.4,n1,n1+W,foot-6,top+1);box('none',59.6,x1,n1,n1+W,foot-6,top+1);box('none',57.4,59.6,n1,n1+W,foot-6,floor);box('none',57.4,59.6,n1,n1+W,82.8,top+1);box('none',D.x0,D.x1,n1,n1+W,foot-6,D.y0);box('none',D.x0,D.x1,n1,n1+W,D.y1,top+1)
   box('none',x0-W,x1+W,n0-W,n1+W,top+1,top+2)
   // The threshold in the hall, and the bridge across the yard.
   deck('steel',47.6,52.4,-31.2,-28.95,upY,.35,{bare:'s'});deck('steel',span.x0,span.x1,span.n0,span.n1,upY,.4,{bare:'ns',id:'span'})
   rail(upY,[span.x0+.12,span.n1-.1],[span.x0+.12,n1+W+.1]);rail(upY,[span.x1-.12,span.n1-.1],[span.x1-.12,n1+W+.1]);rail(upY,[46.3,-20.92],[53.7,-20.92])
   // Letters, metres deep. Whoever falls falls softly.
   box('none',x0,x1,n0,n1,foot-3,foot,{id:'letters'})
   const loft=(o:Room,look:Body['look'],bare='',thick=.5)=>deck(look,o.x0,o.x1,o.n0,o.n1,o.y,thick,{bare})
   loft(reception,'plank','new');
   // Where one lands who steps off the ledge.
   deck('plank',62,x1,-55.2,reception.n0,upY,.5,{bare:'ne'});loft(westLoft,'plank','w');loft(ledgeA,'steel','e');loft(eastLoft,'plank','e')
   for(const [o,b] of [[south,'s'],[westDeck,'w'],[northDeck,'n']] as const)loft(o,'steel',b)
   // Sills, as close to the ring as a hand is thick.
   deck('steel',58.68,eastLoft.x0,-63.7,-60.3,ring.y,.3,{bare:'e'});deck('steel',48.5,51.5,south.n1,-70.68,ring.y,.3,{bare:'s'});deck('steel',westDeck.x1,41.32,-63.5,-60.5,ring.y,.3,{bare:'w'});deck('steel',48.5,51.5,-53.32,northDeck.n0,ring.y,.3,{bare:'n'})
   // Bars round each of the three decks. A flap is the only way in.
   const bars=(a:number,b:number,c:number,d:number,y0:number=ring.y,y1:number=ring.y+fence)=>box('none',a,b,c,d,y0,y1,{id:'bars',thin:true})
   for(const o of [south,northDeck]){
      bars(o.x0,o.x0+.12,o.n0,o.n1);bars(o.x1-.12,o.x1,o.n0,o.n1)
      const f=o===south?[o.n1-.24,o.n1-.06] as const:[o.n0+.06,o.n0+.24] as const
      bars(o.x0,48.9,...f);bars(51.1,o.x1,...f);bars(48.9,51.1,...f,ring.y+2.4)
   }
   {const o=westDeck,f=[o.x1-.24,o.x1-.06] as const;bars(o.x0,o.x1,o.n0,o.n0+.12);bars(o.x0,o.x1,o.n1-.12,o.n1);bars(...f,o.n0,-63.1);bars(...f,-60.9,o.n1);bars(...f,-63.1,-60.9,ring.y+2.4)}
   // And a dome over each, too high for whoever comes from a tray that rests.
   // The painted plates over the flaps: a lens behind one sees nothing else.
   for(const f of flaps)if(f.half<2&&f.mark){
      const [a,b]=f.way,m=.13,x=f.x-a*m,n=f.n-b*m,wx=a?.15:.64,wn=b?.15:.64
      box('none',x-wx,x+wx,n-wn,n+wn,f.y+f.high-.06,f.y+f.high+1.17,{id:'plate'})
   }
   for(const o of [south,westDeck,northDeck])box('none',o.x0,o.x1,o.n0,o.n1,ring.y+fence,dome,{id:'bars',thin:true})
   // The street, with glass along it and a lid on top.
   const s=street
   deck('plank',x0,s.x0,n0,-71.4,s.y,.5,{bare:'sw'});loft(eastEnd,'plank','se');loft(arm,'steel','ew')
   way('street','none',at(s.x1,s.mid,s.y),at(s.x0,s.mid,s.y),(s.n1-s.n0)/2,{belt:'street',thick:.4})
   box('steel',s.x0,s.x1,n0,s.n0,s.y-.8,s.y+1.1,{id:'housing'});box('none',s.x0,s.x1,s.n1,s.n1+.3,s.y-.5,s.roof,{id:'glass',thin:true});box('none',s.x0,s.x1,s.n0-.16,s.n0-.04,s.y+1.1,s.roof,{id:'glass',thin:true});box('none',s.x0,s.x1,n0,s.n1+.3,s.roof,s.roof+.3,{id:'lid',thin:true})
   // From the reception to the trays. Shut until they run.
   deck('steel',gangway.x0,gangway.x1,gangway.n0,gangway.n1,upY,.35,{bare:'ns'})
   box('none',gangway.x0,gangway.x1,-53.62,-53.5,upY,upY+1.5,{id:'chainGate',unless:'spineOn',thin:true})
   box('none',49.5,50.5,-62.35,-61.65,foot,spine.high+1,{id:'mast',thin:true})
   loft(crown,'steel');loft(shelf,'plank','se')
   way('clockStairs','steel',at(steps.x,steps.n0,shelf.y),at(steps.x,steps.n1,floor),steps.half,{stairs:true,rails:true})
   // The floor of the clock chamber, with a hole for the stairs.
   const a=steps.x-steps.half-.1,b=steps.x+steps.half+.1,slab=(p:number,q:number,c:number,d:number)=>box('stone',p,q,c,d,ceil,floor,{id:'clockFloor',bare:'nesw'})
   slab(x0,a,n0,n1);slab(b,x1,n0,n1);slab(a,b,n0,steps.n0);slab(a,b,steps.n1,n1)
   // The office at the bottom.
   const o=office,brick=(p:number,q:number,c:number,d:number,y0:number=o.y,y1:number=o.top)=>box('brick',p,q,c,d,y0,y1,{id:'office'})
   brick(o.x0,55.9,o.n0,o.n0+.4);brick(58.1,o.x1,o.n0,o.n0+.4);brick(55.9,58.1,o.n0,o.n0+.4,o.y+2.4);brick(o.x0-.4,o.x0,o.n0,o.n1);brick(o.x1,o.x1+.4,o.n0,o.n1);box('plank',o.x0-.4,o.x1+.4,o.n0,o.n1,o.top,o.top+.3,{id:'office'})
   for(const [x,n] of drawers)box('none',x-.6,x+.6,n-.33,n+.3,o.y,o.y+2.2,{id:'drawers'})
   // ------------------------------------------------------------- railings
   const R=reception
   rail(upY,[x0+.1,R.n0+.12],[gangway.x0,R.n0+.12]);rail(upY,[gangway.x1,R.n0+.12],[62,R.n0+.12]);rail(upY,[62.12,R.n0],[62.12,-55.08],[x1-.1,-55.08])
   rail(upY,[gangway.x0+.12,R.n0],[gangway.x0+.12,gangway.n0+.1]);rail(upY,[gangway.x1-.12,R.n0],[gangway.x1-.12,gangway.n0+.1])
   rail(westLoft.y,[x0+.1,westLoft.n1-.12],[westLoft.x1-.12,westLoft.n1-.12],[westLoft.x1-.12,-66.6])
   rail(ledgeA.y,[ledgeA.x0+.12,-65],[ledgeA.x0+.12,ledgeA.n1-.12],[62.2,ledgeA.n1-.12])
   rail(eastLoft.y,[x1-.1,eastLoft.n0+.12],[eastLoft.x0+.12,eastLoft.n0+.12],[eastLoft.x0+.12,-64.6]);rail(eastLoft.y,[eastLoft.x0+.12,-59.4],[eastLoft.x0+.12,eastLoft.n1-.12],[x1-.1,eastLoft.n1-.12])
   rail(s.y,[x0+.1,-71.52],[s.x0,-71.52]);rail(s.y,[s.x1+.12,-71.6],[s.x1+.12,arm.n0+.12],[arm.x0+.4,arm.n0+.12]);rail(s.y,[arm.x0+.4,arm.n1-.12],[x1-.1,arm.n1-.12])
   rail(crown.y,[crown.x0+.12,-57],[crown.x0+.12,crown.n1-.12],[crown.x1-.12,crown.n1-.12],[crown.x1-.12,crown.n0+.12],[54.4,crown.n0+.12])
   rail(shelf.y,[59.6,shelf.n1-.12],[62.1,shelf.n1-.12])
   rail(floor,[a-.1,steps.n1-.6],[a-.1,steps.n0-.1],[b+.1,steps.n0-.1],[b+.1,steps.n1-.6])
   // What stands about up there is round.
   for(const [x,n] of [[41,-52],[59,-72.4]] as const)post(x,n,.3,floor,floor+7,{thin:true})
}
