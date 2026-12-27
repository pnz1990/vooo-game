import {V,mix} from '../../src/math'
import {arm,backAt,emblem} from './emblem'
import {Round,type Shell,type Turntable} from '../../src/gameplay/round'
import type {Tools} from './tower'

// The rooftops. One comes out of the clock and looks down on everything that
// has been so far. The roof of the great hall is a meadow of zinc with a
// boardwalk along its ridge, and over it stand a banana on a mast, a glass
// house, a dovecote on legs, a water tank and three chimneys.
//
// Up here it matters what time it is. The big clock has stood still for eighty
// years, and so has the shift. Once it goes, every time clock on the roofs
// starts the next one: the sun races over the sky, and it is night, or day.
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
// The zinc, as it is drawn.
export const pitch=10.3/30,peak=56.75
export const roofY=(n:number)=>peak-Math.abs(n)*pitch
export const eave=32.1,glass=4.3
export const boards={y:57.35,half:.95,x0:4,x1:88}
// Two wings of the glass that open when the whistle blows.
export const skylight={x0:90,x1:102,n:glass}

// ------------------------------------------------------ the clock and its balcony
export const chamber={y:80,ceil:95}
export const pendulum={x:50,n:-66,pivot:94,bob:83.5,r:1.5}
// Where its two ropes are made fast.
export const ties=[{id:'tieLow',x:36.4,n:-66,y:80.9},{id:'tieHigh',x:50,n:-75.9,y:86.2}] as const
export const loft={x0:42.4,x1:60,n0:-78,n1:-75.1,y:85.4}
// Wheels that somebody took out of the clock and put down there.
export const piles=[{x:41,n:-70.4,r:1.35,y:81.85},{x:39.6,n:-74.6,r:1.3,y:83.7}] as const
export const doorway={x0:57.4,x1:59.6,y1:82.8}
export const balcony={x:50,n:-44.6,r:6.4,y:80,walk:{x0:55,x1:61,n1:-42.5}}

// ------------------------------------------------------------------ on the roof
export const camp={x0:45.4,x1:57.6,n:4.7,y:57.35}
// A house of glass for the plants, with a door on the side of the ridge.
export const palms={x:17,n:-15,r:5.5,y:53.75,wall:58.4,dome:63.6}
// Moonflowers. They open at night, and then each of them carries him.
export const moonflowers=[[-2.05,55.75],[-1,57.65],[.05,59.55],[1.1,61.2]].map(([g,y],i)=>({id:'moon'+i,x:palms.x+Math.sin(g)*3.45,n:palms.n+Math.cos(g)*3.45,y,r:.92,g}))
// The pigeons live on legs, right above a flue. One gets in from below.
export const dovecote={x:63,n:15,r:3.4,hole:1.2,y:60.4,wall:64.4,peak:68}
// The night watchman's wagon. Its door is only open while he is on watch.
export const wagon={x0:71.6,x1:76.4,n0:-22.6,n1:-16.6,y:51.35,wall:53.6,top:54.7}
export const tank={x:102,n:18,r:3.7,y:67.5,foot:60.2}
export const hub={x:emblem.x,n:emblem.n,r:1.95,y:backAt(0)+.34}
// How far out on the banana one gets.
export const tip=arm
// The basket from the quay, for the way back up.
export const winch={x0:4.6,x1:6.9,n0:32.5,n1:34.8,low:21,high:roofY(eave)+.05}

// ------------------------------------------------------------------- the ropes
// Three of them hold the banana. `to` is where each is tied to it.
export const stays=[
   {id:'stayA',x:6.4,n:12,y:roofY(12)+.75,u:-10.6,tall:roofY(12)},
   {id:'stayB',x:dovecote.x-2.7,n:dovecote.n,y:dovecote.y+1.15,u:10.8,tall:dovecote.y},
   {id:'stayC',x:palms.x,n:palms.n,y:62.3,u:-6.4,tall:61.5}
] as const

// ---------------------------------------------------------- what the flues breathe
// Warm air rises by day, when there is a fire below. How wide, from where, and
// how high it lifts him. Two of them breathe in turns, `beat` tells which.
export interface Flue{id:string;x:number;n:number;y:number;top:number;r:number;needs?:string;beat?:0|1}
export const flues:Flue[]=[
   {id:'homeFlue',x:56,n:-29.4,y:roofY(29.4),top:84,r:1.7},
   {id:'mastFlue',x:30,n:12.4,y:roofY(12.4),top:68,r:1.7},
   {id:'doveFlue',x:dovecote.x,n:dovecote.n,y:roofY(dovecote.n),top:62.5,r:1.5},
   {id:'draft1',x:107,n:-5.6,y:roofY(5.6),top:78,r:1.9,needs:'draft'},
   {id:'draft2',x:96,n:-23,y:roofY(23),top:85.4,r:1.9,needs:'draft',beat:0},
   {id:'draft3',x:88,n:-39.5,y:62,top:96,r:1.9,needs:'draft',beat:1}
]
export const breath={on:3.4,off:2.2}

// ------------------------------------------------------------------ the chimneys
// Galleries round two of them. On the western one lies something that shines,
// and on the middle one is the whistle.
export const stacks=[{x:18,n:-46,top:82},{x:84,n:-50,top:90},{x:106,n:-46,top:78}] as const
const stackR=(top:number,y:number)=>y<52?mix(3.9,3.3,(y-24)/28):mix(3.3,2.9,Math.min(1,(y-52)/(top-58)))
export const starDeck={x:18,n:-46,y:74,r0:stackR(82,74),r1:4.7}
export const whistleDeck={x:84,n:-50,y:84,r0:2.95,r1:5.9}

// ----------------------------------------------------------------- the cable cars
// Two lines in a ring. The first fetches him at the tip of the banana, by night,
// and takes him out over the harbour. The second passes it, and the tank. They
// run side by side for a while, the same way and equally fast.
export const west=new Round([[30,35.8,65.7],[17,37.2,66.3],[8,45,67.4],[5.4,58,68.2],[11,72,69],[25,80,69.6],[41,78.4,70.1],[51.4,71,70.4],[54.4,59,70.3],[53.6,46.6,69.6],[44.6,38.2,67.4]])
export const east=new Round([[60.4,69,70.9],[58.8,58,70.7],[59.4,46.6,70.4],[67.6,37,69.8],[81,34,69.1],[91.6,28.6,68.5],[102,24.2,67.9],[110.4,29,68.3],[113.4,42,69.2],[108,58,70],[93,68.4,70.6],[74,73.4,71]])
// Where the two lie side by side, a basket of the one is always beside one of
// the other.
export const car={r:1.35,pace:3.5,west:11,east:13,beside:[[54.2,56],[58.8,56.8]]} as const
// Arms of signals that hang over the line. A pebble lifts them for a while.
export const signals=[{id:'signal1',line:0,s:west.near(6.4,50)},{id:'signal2',line:0,s:west.near(32,80)},{id:'signal3',line:1,s:east.near(82,33.6)}] as const
export const lifted=9
// The rope runs over the inner rim of the baskets, so that one can jump on and
// off on the other side.
export const rope={side:1.72,up:4.15}
export const ropeAt=(line:0|1,s:number,out:{x:number;n:number;y:number})=>{
   const l=line?east:west,q={x:0,n:0,y:0};l.at(s,out);l.at(s+.4,q);const dx=q.x-out.x,dn=q.n-out.n,d=Math.hypot(dx,dn)||1,w=line?1:-1
   out.x+=-dn/d*rope.side*w;out.n+=dx/d*rope.side*w;out.y+=rope.up;return out
}
export const pylons=[[0,18.3],[0,44],[0,72],[0,94],[1,3],[1,50.4],[1,91.5],[1,113],[1,141]] as const
// The trees they hang from. They stand beside the line, never in it, some in the
// water and one on the zinc.
export const trunks=pylons.map(([line,s])=>{
   const l=line?east:west,q={x:0,n:0,y:0},c={x:0,n:0,y:0};l.at(s,c);ropeAt(line,s,q)
   const dx=(c.x-q.x)/rope.side,dn=(c.n-q.n)/rope.side,x=c.x+dx*2.75,n=c.n+dn*2.75,onRoof=n<eave
   return {line,s,x,n,dx,dn,top:c.y+rope.up+1.3,foot:onRoof?roofY(n)-.2:-5,onRoof}
})

// Round windows that look out of the zinc, each under a hood like an eyelid.
export const dormers=[[43.6,24.6],[67.4,25.2],[79.6,24.6],[89.4,24.2],[8.2,-25],[33.4,-25.4],[64.4,-25],[84.6,-24.4]].map(([x,n])=>({x,n,r:1.35,y:roofY(n)+1.25}))
export const inYardAir=(_x:number,n:number)=>n>eave&&n<96

export function rooftops({box,deck,way,post,rail}:Tools,discs:Turntable[],shells:Shell[]){
   const disc=(id:string,x:number,n:number,r1:number,y:number,thick:number,more:Partial<Turntable>={})=>{const o:Turntable={id,x,n,r0:0,r1,y,thick,spin:0,firm:true,...more};discs.push(o);return o}
   const wall=(o:Shell)=>{shells.push(o);return o}
   // ------------------------------------------------------------------- zinc
   for(const s of [1,-1]){
      const down=(id:string,q0:number,q1:number,x0:number,x1:number,more={})=>way(id,'none',at((x0+x1)/2,s*q0,roofY(q0)),at((x0+x1)/2,s*q1,roofY(q1)),(x1-x0)/2,{thick:1,...more})
      down(s>0?'roofN':'roofS',eave,glass,-1.8,113.8)
      down('glass',glass,0,-1.8,skylight.x0);down('glass',glass,0,skylight.x1,113.8);down('skylight',glass,0,skylight.x0,skylight.x1,{unless:'whistle'})
      // The wings, once they stand open.
      box('none',skylight.x0,skylight.x1,s>0?glass:-glass-.12,s>0?glass+.12:-glass,roofY(glass)-.4,roofY(glass)+3.1,{id:'wing',when:'whistle',thin:true})
   }
   // The gables end above the zinc.
   for(const x of [-1.9,113.6])for(const s of [1,-1])for(let q=0;q<30;q+=3)box('none',x,x+.3,s>0?q:-q-3,s>0?q+3:-q,roofY(q+3)-1,roofY(q)+.32,{thin:true,id:'coping'})
   // ------------------------------------------------- the boardwalk on the ridge
   const b=boards
   deck('plank',b.x0,camp.x0,-b.half,b.half,b.y,.25,{bare:'e'});deck('plank',camp.x1,b.x1,-b.half,b.half,b.y,.25,{bare:'w'});deck('plank',camp.x0,camp.x1,-camp.n,camp.n,b.y,.25)
   deck('plank',103.4,112,-b.half,b.half,b.y,.25)
   // Roofers' ladders lie on the zinc, wherever one wants to get up there.
   for(const x of [12,36,68,83,108.6])for(const s of [1,-1])way('ladder','plank',at(x,s*3.7,roofY(3.7)+.04),at(x,s*b.half,b.y),.85,{thick:.12})
   for(const s of [1,-1])way('campSteps','plank',at(51.5,s*10.8,roofY(10.8)+.05),at(51.5,s*camp.n,camp.y),1.25,{thick:.25})
   rail(b.y,[camp.x0+.08,-b.half-.1],[camp.x0+.08,-camp.n+.08],[50.1,-camp.n+.08]);rail(b.y,[52.9,-camp.n+.08],[camp.x1-.08,-camp.n+.08],[camp.x1-.08,-b.half-.1])
   rail(b.y,[camp.x0+.08,b.half+.1],[camp.x0+.08,camp.n-.08],[50.1,camp.n-.08]);rail(b.y,[52.9,camp.n-.08],[camp.x1-.08,camp.n-.08],[camp.x1-.08,b.half+.1])
   // The trunks lean a little, and are only in the way where one can get at them.
   for(const o of trunks)if(o.onRoof){post(o.x+o.dx*.48,o.n+o.dn*.48,.36,o.foot,o.foot+9);post(o.x+o.dx*.5,o.n+o.dn*.5,.62,o.foot,o.foot+.6)}else post(o.x+o.dx*.375,o.n+o.dn*.375,.5,o.foot,30)
   for(const o of dormers)disc('dormer',o.x,o.n,o.r,o.y,2.4,{top:d=>o.y-.75*(d/o.r)**2,slick:true,firm:false})
   // ------------------------------------------------------------- the glass house
   const P=palms
   disc('palmFloor',P.x,P.n,P.r+.25,P.y,5,{firm:true})
   // Its door looks up to the ridge.
   wall({id:'palmWall',x:P.x,n:P.n,r:P.r,t:.24,y0:P.y-4,y1:P.wall+.4,thin:true,gaps:[{g:0,w:.2,y:P.y+2.5,y0:P.y-.4}]})
   const round=(rise:number,r:number)=>(d:number)=>P.wall+rise*Math.sqrt(Math.max(0,1-(d/r)**2))
   disc('palmDome',P.x,P.n,P.r+.12,P.wall+.2,.3,{top:round(P.dome-P.wall,P.r+.2),slick:true,firm:false,thin:true})
   post(P.x,P.n,.42,P.y,60.6,{thin:true})
   // ---------------------------------------------------------------- the dovecote
   const D=dovecote
   discs.push({id:'doveFloor',x:D.x,n:D.n,r0:D.hole,r1:D.r+.1,y:D.y,thick:.45,spin:0,firm:true})
   wall({id:'doveWall',x:D.x,n:D.n,r:D.r,t:.3,y0:D.y-.45,y1:D.wall+.3})
   disc('doveRoof',D.x,D.n,D.r+.7,D.wall+.2,.3,{top:d=>D.peak-(D.peak-D.wall)*Math.min(1,d/(D.r+.7)),slick:true,firm:false})
   for(let i=0;i<4;i++){const g=Math.PI/4+i*Math.PI/2;post(D.x+Math.sin(g)*2.7,D.n+Math.cos(g)*2.7,.2,48,D.y-.4,{thin:true})}
   // --------------------------------------------------------- the watchman's wagon
   const w=wagon
   box('plank',w.x0,w.x1,w.n0,w.n1,w.y-.5,w.y,{id:'wagon',bare:'nesw'});for(const x of [w.x0,w.x1-.16])box('none',x,x+.16,w.n0,w.n1,w.y,w.wall,{id:'wagon'})
   box('none',w.x0,w.x1,w.n1-.16,w.n1,w.y,w.top,{id:'wagon'});box('none',w.x0,73.1,w.n0,w.n0+.16,w.y,w.top,{id:'wagon'});box('none',74.9,w.x1,w.n0,w.n0+.16,w.y,w.top,{id:'wagon'});box('none',73.1,74.9,w.n0,w.n0+.16,w.y+2.05,w.top,{id:'wagon'})
   box('none',w.x0,w.x1,w.n0,w.n1,w.wall+.5,w.top,{id:'wagon'})
   // Inside: a bed under the round window, and a small stove.
   box('none',71.9,73.24,-18.95,w.n1-.16,w.y,w.y+.52,{id:'wagon'});post(75.7,-17.6,.27,w.y,w.y+.95,{thin:true})
   for(const x of [72.6,75.4])for(const n of [-18.2,-21.2])post(x,n,.24,roofY(n)-.4,w.y-.5,{thin:true})
   way('wagonSteps','plank',at(74,-26.2,roofY(26.2)+.05),at(74,w.n0,w.y),.95,{thick:.14})
   // ------------------------------------------------------------------- the tank
   disc('tank',tank.x,tank.n,tank.r,tank.y,tank.y-tank.foot)
   for(let i=0;i<6;i++){const g=(i+.5)*Math.PI/3;post(tank.x+Math.sin(g)*3,tank.n+Math.cos(g)*3,.2,48,tank.foot,{thin:true})}
   // -------------------------------------------------------- the mast of the banana
   disc('hub',hub.x,hub.n,hub.r,hub.y,.22)
   post(hub.x,hub.n,.45,48,backAt(0)-5.4);for(const [x,n] of [[-1.7,-1.7],[1.7,-1.7],[-1.7,1.7],[1.7,1.7]] as const)post(hub.x+x,hub.n+n,.16,48,55,{thin:true})
   // ------------------------------------------------------------ the third flue, and
   // the two galleries
   post(88,-39.5,1.15,14,61.4);post(88,-39.5,1.7,60.6,61.9)
   for(const o of [starDeck,whistleDeck])discs.push({id:'gallery',x:o.x,n:o.n,r0:o.r0,r1:o.r1,y:o.y,thick:.35,spin:0,firm:true})
   for(const o of stacks){post(o.x,o.n,5.62,0,21.4);post(o.x,o.n,5.9,21.4,22.8);post(o.x,o.n,4.9,22.8,24);const cuts=[24,38,52,66,o.top];for(let i=1;i<cuts.length;i++)post(o.x,o.n,stackR(o.top,cuts[i-1]),cuts[i-1],cuts[i]);disc('stack',o.x,o.n,2.95,o.top,1.2,{slick:true,firm:false})}
   wall({id:'starRail',x:starDeck.x,n:starDeck.n,r:starDeck.r1-.1,t:.08,y0:starDeck.y,y1:starDeck.y+1,thin:true,gaps:[{g:.9,w:.9}]})
   wall({id:'whistleRail',x:whistleDeck.x,n:whistleDeck.n,r:whistleDeck.r1-.1,t:.08,y0:whistleDeck.y,y1:whistleDeck.y+1,thin:true,gaps:[{g:.42,w:.62}]})
   // ------------------------------------------------- the clock chamber once more
   for(const p of piles)disc('pile',p.x,p.n,p.r,p.y,p.y-80)
   deck('plank',loft.x0,loft.x1,loft.n0,loft.n1,loft.y,.3,{bare:'s'});rail(loft.y,[43.9,loft.n1-.1],[loft.x1-.1,loft.n1-.1],[loft.x1-.1,loft.n0+.1])
   const c=balcony
   disc('balcony',c.x,c.n,c.r,c.y,.7);deck('stone',c.walk.x0,c.walk.x1,-46,c.walk.n1,c.y,.7,{bare:'sw'})
   wall({id:'parapet',x:c.x,n:c.n,r:c.r-.12,t:.16,y0:c.y,y1:c.y+1.06,thin:true,gaps:[{g:0,w:.26},{g:1.42,w:.17}]});for(const g of [-1.55,-.26,.26,1.25])post(c.x+Math.sin(g)*(c.r-.12),c.n+Math.cos(g)*(c.r-.12),.2,c.y,c.y+1.72,{thin:true});rail(c.y,[56.1,c.walk.n1-.1],[c.walk.x1-.1,c.walk.n1-.1],[c.walk.x1-.1,-44.6])
}
