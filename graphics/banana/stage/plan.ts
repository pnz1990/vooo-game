import {shippingHall} from './depot'
import {at,V,clamp} from '../../src/math'
import {rooftops} from './roofs'
import type {Shell,Turntable} from '../../src/gameplay/round'
import {sortingTower,upDoor,upY} from './tower'

// The factory on paper. Whatever a foot, a shoulder or the lens can meet is a
// plain solid in here: boxes, sloping ways and round posts. What is drawn is
// drawn over these, and the bots that try every way through the level walk on
// nothing else. East is x, north is n, and z is minus n.
//
// The great hall lies along the way one goes, from west to east. Its tall
// windows look north over the harbour, and that is where the sun is all day.
export type Look='stone'|'brick'|'steel'|'plank'|'grate'|'crate'|'none'
export interface Body{
   id?:string;look:Look
   x0:number;x1:number;n0:number;n1:number;y0:number;y1:number
   // Only there while this deed is done, or only until it is.
   when?:string;unless?:string
   // The lens passes through it.
   thin?:boolean
   // Part of something as thick as a pillar: no lens goes through it.
   stout?:boolean
   // A pebble does as well: it is only there for shoulders.
   soft?:boolean
   // Edges without the lip that every deck has: n, e, s, w.
   bare?:string
}
export interface Way{
   id:string;look:Look
   from:V;to:V
   half:number;thick:number
   // Which belt lies on it. It runs from `from` to `to` while its speed is above zero.
   belt?:string
   stairs?:boolean;rails?:boolean;thin?:boolean
   when?:string;unless?:string
}
export interface Post{x:number;n:number;r:number;y0:number;y1:number;thin?:boolean;soft?:boolean;stout?:boolean;when?:string;unless?:string}
export {at}

export const sea=0,floorY=12,upper=21,feedY=24,landingY=24.5
export const hall={x0:0,x1:112,n:30,eaves:46,ridge:56,wall:1.2,bay:14}
export const eavesAt=(n:number)=>hall.eaves+Math.max(0,hall.n-Math.abs(n))/hall.n*(hall.ridge-hall.eaves)
export const door={x0:16,x1:21,y0:upper,y1:26.2}
export const mouth={x0:33.2,x1:36.8,y0:23.3,y1:27.3}
// Tall windows with a round top. One in every bay, on both long walls.
export const windows=Array.from({length:8},(_,i)=>({x:7+14*i,half:3,y0:28.4,y1:38.6}))
export const gable=[-15,0,15].map(n=>({n,half:3.3,y0:24,y1:38.5}))

export const bodies:Body[]=[],ways:Way[]=[],posts:Post[]=[],discs:Turntable[]=[],shells:Shell[]=[]
type Extra=Partial<Omit<Body,'x0'|'x1'|'n0'|'n1'|'y0'|'y1'|'look'>>
const box=(look:Look,x0:number,x1:number,n0:number,n1:number,y0:number,y1:number,more:Extra={})=>{const b:Body={look,x0,x1,n0,n1,y0,y1,...more};bodies.push(b);return b}
const deck=(look:Look,x0:number,x1:number,n0:number,n1:number,y:number,thick=.8,more:Extra={})=>box(look,x0,x1,n0,n1,y-thick,y,more)
const way=(id:string,look:Look,from:V,to:V,half:number,more:Partial<Way>={})=>{const w:Way={id,look,from,to,half,thick:.5,...more};ways.push(w);return w}
const post=(x:number,n:number,r:number,y0:number,y1:number,more:Partial<Post>={})=>{const p:Post={x,n,r,y0,y1,...more};posts.push(p);return p}

// How high a barrel vault is, so far across from wall to wall.
export const vaultAt=(f:number,spring:number,top:number)=>spring+(top-spring)*Math.sqrt(Math.max(0,1-(2*f-1)**2))
// What the brick of a vault leaves free: flat over the middle, and down in steps
// to both walls, so that no lens climbs up into its shoulders. The rings of
// stone in it hang `ring` lower than the brick.
const vaulted=(x0:number,x1:number,n0:number,n1:number,spring:number,crown:number,roof:number,ring=0)=>{
   const m=14,q=(i:number)=>(1-Math.cos(i/m*Math.PI))/2,top=crown-ring
   box('none',x0,x1,n0,n1,top,roof)
   for(let i=0;i<5;i++){const a=q(i)*(n1-n0),b=q(i+1)*(n1-n0),y=vaultAt(q(i),spring,top);box('none',x0,x1,n0+a,n0+b,y,top,{id:'vault'});box('none',x0,x1,n1-b,n1-a,y,top,{id:'vault'})}
}

// ------------------------------------------------------------- the great hall
const {x0,x1,n:N,wall:W}=hall
// North wall, with the loading door and the mouth of the main belt.
box('none',x0-W,door.x0,N,N+W,-3,47);box('none',door.x1,mouth.x0,N,N+W,-3,47);box('none',mouth.x1,x1+W,N,N+W,-3,47)
box('none',door.x0,door.x1,N,N+W,-3,door.y0);box('none',door.x0,door.x1,N,N+W,door.y1,47)
box('none',mouth.x0,mouth.x1,N,N+W,-3,mouth.y0);box('none',mouth.x0,mouth.x1,N,N+W,mouth.y1,47)
// The south wall, with a door high up that only the lift gets to.
box('none',x0-W,upDoor.x0,-N-W,-N,-3,47);box('none',upDoor.x1,x1+W,-N-W,-N,-3,47);box('none',upDoor.x0,upDoor.x1,-N-W,-N,-3,upY);box('none',upDoor.x0,upDoor.x1,-N-W,-N,upDoor.y1,47)
box('none',x0-W,x0,-N,N,-3,58)
// The end wall in the east, with the biggest gate of the factory in it. Its
// arch is a few steps for whoever bumps his head on it.
export const portico={n:4.5,half:4.2,spring:14.9,top:19.1}
{
   const {n:m,half:w,spring,top}=portico
   box('none',x1,x1+W,-N,m-w,-3,58);box('none',x1,x1+W,m+w,N,-3,58);box('none',x1,x1+W,m-w,m+w,-3,floorY);box('none',x1,x1+W,m-w,m+w,top,58)
   for(let i=0;i<4;i++){const a=w*(1-i*.17),b=w*(1-(i+1)*.17),y=spring+Math.sqrt(w*w-b*b);for(const s of [-1,1])box('none',x1,x1+W,Math.min(m+s*a,m+s*b),Math.max(m+s*a,m+s*b),y,top)}
}
// The floor. Below the gallery everything is brick, and west of it the light
// falls down a well where the oldest wheels turn.
export const pit={x0:46,x1:54,n0:-29,n1:-21}
// Below the first of the moving floors there is a hole nobody knows of.
export const nook={x0:83.6,x1:88.6,n0:-10,n1:-4,y:floorY-2}
box('stone',20,nook.x0,pit.n1,N,floorY-1,floorY,{bare:'nesw'});box('stone',nook.x1,x1,pit.n1,N,floorY-1,floorY,{bare:'nesw'});box('stone',nook.x0,nook.x1,pit.n1,nook.n0,floorY-1,floorY,{bare:'nesw'});box('stone',nook.x0,nook.x1,nook.n1,N,floorY-1,floorY,{bare:'nesw'})
deck('stone',nook.x0,nook.x1,nook.n0,nook.n1,nook.y,.4,{bare:'nesw'});for(const [a,b,c,d] of [[nook.x0-.5,nook.x0,nook.n0-.5,nook.n1+.5],[nook.x1,nook.x1+.5,nook.n0-.5,nook.n1+.5],[nook.x0,nook.x1,nook.n0-.5,nook.n0],[nook.x0,nook.x1,nook.n1,nook.n1+.5]] as const)box('brick',a,b,c,d,nook.y-.4,floorY-.98)
box('stone',20,pit.x0,-N,pit.n1,floorY-1,floorY,{bare:'nesw'});box('stone',pit.x1,x1,-N,pit.n1,floorY-1,floorY,{bare:'nesw'})
box('stone',pit.x0,pit.x1,-N,pit.n0,floorY-1,floorY,{bare:'nesw'})
// The well in the west, and the shaft of the lift.
deck('stone',x0,10,-N,N,.7,.6,{bare:'nesw'});deck('stone',pit.x0-1,pit.x1+1,-N,pit.n1+1,.7,.6,{bare:'nesw'})
box('brick',pit.x0-1,pit.x0,-N,pit.n1+1,0,floorY-1);box('brick',pit.x1,pit.x1+1,-N,pit.n1+1,0,floorY-1);
// A way out of the bottom of the shaft, and the first room of the cellar.
export const cellarY=.7,arch={x0:47.7,x1:52.3,top:5.1},lobby={x0:43.4,x1:56.6,n0:pit.n1+1,n1:-8.6,top:7.4},side={n0:-17,n1:-13.4,spring:2.6,top:4.6}
box('brick',pit.x0,arch.x0,pit.n1,pit.n1+1,0,floorY-1);box('brick',arch.x1,pit.x1,pit.n1,pit.n1+1,0,floorY-1);box('brick',arch.x0,arch.x1,pit.n1,pit.n1+1,arch.top,floorY-1);box('stone',arch.x0,arch.x1,pit.n1,pit.n1+1,cellarY-.6,cellarY,{bare:'nesw'})
deck('stone',lobby.x0,lobby.x1,lobby.n0,lobby.n1,cellarY,.6,{bare:'nesw'});box('brick',lobby.x0-1,lobby.x0,lobby.n0,lobby.n1,0,lobby.top);box('brick',lobby.x1,lobby.x1+1,lobby.n0,side.n0,0,lobby.top);box('brick',lobby.x1,lobby.x1+1,side.n1,lobby.n1,0,lobby.top);box('brick',lobby.x1,lobby.x1+1,side.n0,side.n1,side.top,lobby.top);box('stone',lobby.x1,lobby.x1+1,side.n0,side.n1,cellarY-.6,cellarY,{bare:'nesw'});box('brick',lobby.x0-1,lobby.x1+1,lobby.n0,lobby.n1+1,lobby.top,lobby.top+.8)
box('brick',lobby.x0-1,47,lobby.n1,lobby.n1+1,0,lobby.top);box('brick',53,lobby.x1+1,lobby.n1,lobby.n1+1,0,lobby.top);box('brick',47,53,lobby.n1,lobby.n1+1,5,lobby.top)
// Briars have grown through the gate behind it.
box('none',47,53,lobby.n1+.2,lobby.n1+.9,0,5,{id:'briars',unless:'gateCut'})
box('brick',pit.x0,pit.x1,-N,pit.n0,0,floorY-1)
// The cage of the freight lift. Its braces are thin, but no lens looks
// through them. In the north it is open, and in the west at the landing.
box('none',pit.x0,pit.x1,pit.n0,pit.n0+.3,floorY,upY-.4,{id:'cage'});box('none',pit.x1-.3,pit.x1,pit.n0+.3,pit.n1-.3,floorY,45,{id:'cage'});box('none',pit.x0,pit.x0+.3,pit.n0+.3,pit.n1-.3,floorY,landingY-1,{id:'cage'})
// --------------------------------------------------------------- the underworks
// Below the hall lies a lake of banana syrup. A sluice in the west lets it out
// and holds it back, and there is a way over it when it is high and another one
// along its bed when it is low.
export const cave={x0:22,x1:108,n0:-7.6,n1:29.4,top:floorY-1,bed:-9}
export const tide={low:-7,high:-.15,causeway:-6.3}
export const gantryY=6.6
// The chamber where the roots keep their thorn, and what lies between it and
// the tunnel to the far shore.
export const chamber={x0:62,x1:84,n0:-29,n1:-11,top:9.6,brink:77,spring:6.2}
export const tunnel={x0:84,x1:101,n0:-18,n1:-14,east:97,top:4.9,spring:2.9}
export const sluice={n0:3.4,n1:9,foot:-7.6,top:2.6,rope:{x:24,n:-.6}}
// Rafts of barrels, each between two poles. They lie where they lie until
// somebody cuts them loose, and from then on they go up and down with the lake.
export const rafts=[{id:'raftA',x:45,n:5.6},{id:'raftB',x:58.1,n:19.3},{id:'raftC',x:33.8,n:21.5}] as const
export const raftHalf=2.1,raftHigh=.9
export const isle={x0:41,x1:50.6,n0:13,n1:20,y:1},northBank={x0:65.6,x1:84,n0:22.6,n1:cave.n1,y:1},far={x0:75,x1:92,n0:1.6,n1:9,y:cellarY},shore={x0:92,x1:cave.x1,n0:cave.n0,n1:14,y:cellarY},ledge={x0:cave.x0,x1:26.6,n0:18.5,n1:25,y:1.2}
export const southBank={x0:40,x1:58,n0:cave.n0,n1:-1.6,y:cellarY}
// A basket on the end of a rope, and the heavy vat on its other end.
export const cradle={x0:73.6,x1:76.4,n0:24.4,n1:27.2,low:northBank.y+.12,high:gantryY,vat:{x:70.6,n:19.4}}
export const westEnd={x0:35,x1:46,n0:21.4,n1:28.4},eastEnd={x0:90,x1:106,n0:17.5,n1:cave.n1},southEnd={x0:57,x1:65,n0:cave.n0,n1:-.4}
// The narrow walk in the north-west, and the vats that swing across it.
export const alley={x0:46,x1:66,n0:23.6,n1:25.4,vats:[61.9,58.2,51.6]}
// Two plates on long rods. Until somebody cuts them down they hang under the
// ceiling, and then they swing.
export const plates=[{id:'swingA',x:67.6,n:16.6,dx:0,dn:2.2},{id:'swingB',x:64,n:6.6,dx:2.4,dn:0}] as const
export const plateHalf=1.35,plateRod=4.2
export const anchors=[{id:'rootW',x:36.6,n:24.9},{id:'rootE',x:104.4,n:23.4},{id:'rootS',x:59,n:-4}] as const
export const knot={x:84,n:5.3,y:5.6}
// Iron grates in the floor of the hall. That is all the daylight there is.
export const grates=[{x:51.7,n:12},{x:28,n:10},{x:85.2,n:5.3},{x:70.5,n:-18.5},{x:98.8,n:4}].map(o=>({...o,half:1.7}))
export const ribs=[33,44.5,56,67.5,79,90.5,102]
// How high the underside of a rib is, that far from the middle of the cave.
export const soffit=(n:number)=>{const u=Math.min(1,Math.abs(n*2-cave.n0-cave.n1)/(cave.n1-cave.n0));return cave.top-.8-5.2*u**4.5}
export const deepIn=(x:number,n:number,y:number)=>y<floorY-1&&x>20.6&&x<109.4&&n<30&&!(n<pit.n1+.9&&x<pit.x1+1.4)
function underworks(){
   const {x0:a,x1:e,n0:s,n1:n,bed}=cave,Y=cellarY
   const bank=(o:{x0:number;x1:number;n0:number;n1:number;y:number},bare='')=>{box('brick',o.x0,o.x1,o.n0,o.n1,bed,o.y-.5);return deck('stone',o.x0,o.x1,o.n0,o.n1,o.y,.5,{bare})}
   // The walls round the lake.
   box('none',a-1,47,s-1,s,bed,cellarY-.6);box('none',a-1,lobby.x0-1,s-1,s,Y-.6,cave.top);box('none',lobby.x0-1,lobby.x1+1,s-1,s,lobby.top,cave.top);box('none',47,tunnel.east,s-1,s,bed,Y-.6)
   box('none',lobby.x1+1,tunnel.east,s-1,s,Y-.6,cave.top);box('none',tunnel.east,tunnel.x1,s-1,s,bed,Y-.6);box('none',tunnel.east,tunnel.x1,s-1,s,tunnel.top,cave.top);box('none',tunnel.x1,e+1,s-1,s,bed,cave.top)
   box('none',a-1,e+1,n,n+.6,bed,cave.top);box('none',e,e+1,s,n,bed,cave.top)
   // In the west with the mouth of the sluice.
   box('none',a-1,a,s,sluice.n0,bed,cave.top);box('none',a-1,a,sluice.n1,n,bed,cave.top);box('none',a-1,a,sluice.n0,sluice.n1,sluice.top,cave.top);box('none',a-1,a-.6,sluice.n0,sluice.n1,bed,sluice.top)
   for(const x of ribs)for(const [q,z] of [[n-1.5,n],[s,s+1]] as const)box('none',x-1,x+1,q,z,bed,cave.top,{id:'pier'})
   // The arches come down to them, and nobody gets through where they do.
   for(const x of ribs)for(const [q,z,y] of [[n-2.5,n-1.5,6.65],[n-3.5,n-2.5,7.5],[n-4.5,n-3.5,8.2],[n-5.5,n-4.5,8.7],[s+1,s+2.5,6.15],[s+2.5,s+3.5,7.5],[s+3.5,s+4.5,8.2],[s+4.5,s+5.5,8.7]] as const)box('none',x-.8,x+.8,q,z,y,cave.top,{id:'rib'})
   // Over the middle they are flat, and between them the ceiling hangs a little lower than the floor above it is thick.
   for(const x of ribs)for(let i=0,w=(n-s-11)/8;i<8;i++){const q=s+5.5+i*w;box('none',x-.85,x+.85,q,q+w,Math.min(soffit(q),soffit(q+w)),cave.top,{id:'rib'})}
   // In one place a hole of the hall hangs through it.
   for(const [q,z,m] of [[a,nook.x0-.5,s],[nook.x1+.5,e,s],[nook.x0-.5,nook.x1+.5,nook.n1+.5]] as const)box('none',q,z,m,n,cave.top-.7,cave.top,{id:'ceiling'})
   // The south bank, and west along the wall to the sluice.
   deck('stone',47,53,s-1,s,Y,.6,{bare:'nesw'});bank(southBank,'w');deck('steel',27,southBank.x0,s,-5,Y,.4,{bare:'esw'});bank({x0:a,x1:27,n0:s,n1:.8,y:Y},'w')
   // Down to the bed of the lake.
   way('deepStairs','steel',at(southBank.x1,-4.6,Y),at(70,-4.6,tide.causeway),1.4,{stairs:true,rails:true})
   const low=(x0:number,x1:number,n0:number,n1:number)=>box('stone',x0,x1,n0,n1,bed,tide.causeway,{id:'causeway',bare:'nesw'})
   low(69.8,75,s,-1.4);low(71,73.4,-1.4,18.8);low(47.3,71,3.9,6.5);low(60.4,71,16.2,18.8);low(60.4,62.8,18.8,24.2);low(36.1,60.4,21.6,24.2);low(23,31.5,20.2,23.2)
   for(const r of rafts)for(const k of [-1,1])post(r.x+k*(raftHalf+.16),r.n+k*(raftHalf-.25),.13,bed,2.4,{thin:true})
   bank(isle);bank(northBank);bank(far,'e');bank(shore,'w')
   deck('steel',ledge.x0,ledge.x1,ledge.n0,ledge.n1,ledge.y,.4,{bare:'w'})
   // The gantry, below the ceiling. In the middle of it a hole for the basket.
   const g=(x0:number,x1:number,n0:number,n1:number,bare='')=>deck('steel',x0,x1,n0,n1,gantryY,.35,{bare}),c=cradle
   g(66,c.x0-.1,21.6,n,'en');g(c.x1+.1,84,21.6,n,'wn');g(c.x0-.1,c.x1+.1,21.6,c.n0-.1,'ew');g(c.x0-.1,c.x1+.1,c.n1+.1,n,'ewn')
   g(alley.x0,alley.x1,alley.n0,alley.n1,'ew');g(westEnd.x0,westEnd.x1,westEnd.n0,westEnd.n1)
   g(84,eastEnd.x0,23.4,25.6,'ew');g(eastEnd.x0,eastEnd.x1,eastEnd.n0,eastEnd.n1,'n');g(southEnd.x0,southEnd.x1,southEnd.n0,southEnd.n1,'s')
   // From the first room to the chamber of the roots, and round it.
   const u=-3,t=cave.top,C=chamber,T=tunnel
   deck('stone',lobby.x1+1,C.x0,side.n0-.4,side.n1+.4,Y,.8,{bare:'nesw'});deck('stone',C.x0,C.brink,C.n0,C.n1,Y,.8,{bare:'nsw'})
   box('none',lobby.x1+1,C.x0,C.n0,side.n0-.4,u,t);box('none',lobby.x1+1,C.x0,side.n1+.4,s-1,u,t);vaulted(lobby.x1+1,C.x0,side.n0-.4,side.n1+.4,side.spring,side.top,t)
   box('none',C.x0,C.x1,C.n1,s-1,u,t);box('none',C.x1,T.east,T.n1,s-1,u,t);box('none',T.x1,cave.x1+1,-N,s-1,u,t);box('none',C.x1,T.x1,-N,T.n0,u,t);box('none',lobby.x1+1,C.x1+1,C.n0-1,C.n0,u,t)
   vaulted(C.x1,T.x1,T.n0,T.n1,T.spring,T.top,t,.5);box('none',T.east,T.x1,T.n1,s-1,T.top,t);vaulted(C.x0,C.x1,C.n0,C.n1,C.spring,C.top,t,.8)
   deck('stone',C.x1,T.x1,T.n0,T.n1,Y,.8,{bare:'nes'});deck('stone',T.east,T.x1,T.n1,s,Y,.6,{bare:'nesw'})
   // The bridge stands on end and shuts the tunnel, until its ropes are cut.
   box('none',C.x1-.45,C.x1-.05,T.n0,T.n1,Y-.4,7.8,{id:'bridgeUp',unless:'tunnel'});box('none',C.brink,C.x1,T.n0+.3,T.n1-.3,Y-.3,Y+.04,{id:'bridgeDown',when:'tunnel'})
   // Briars: over the way out once he has pulled the thorn, and round a chest.
   box('none',60.5,61.3,side.n0-.4,side.n1+.4,0,side.top,{id:'doorBriars',when:'sword',unless:'doorCut'})
   for(const [x0,x1,n0,n1] of [[64,66.8,-14.3,-13.9],[64,66.8,-11.7,-11.3],[64,64.4,-13.9,-11.7],[66.4,66.8,-13.9,-11.7]] as const)box('none',x0,x1,n0,n1,Y,Y+7,{id:'cageBriars',unless:'cageCut',thin:true})
}
underworks()
// Pilasters between the bays.
for(let x=14;x<x1;x+=14)for(const s of [-1,1])box('none',x-.75,x+.75,s>0?N-.55:-N,s>0?N:-N+.55,-3,46)
// The gallery, right across the west end.
box('brick',10,20,-N,N,-3,upper-.7);deck('stone',10,20,-N,N,upper,.7,{bare:'ns'})
// Its northern arm reaches along under the windows, as far as the stairs.
box('brick',20,31,17,N,floorY-1,upper-.7);deck('stone',20,31,17,N,upper,.7,{bare:'nw'})
export const stairs=way('stairs','steel',at(31,25.4,upper),at(46,25.4,floorY),1.5,{stairs:true,rails:true})
// The foreman's balcony, over the crates.
deck('steel',22,32,26.2,N,27,.4,{bare:'n'})
// The landing on the south side, on legs, where the main belt ends.
deck('steel',22,pit.x0,-N,-21.2,landingY,.45,{bare:'s'})
// There a machine eats whatever the belt brings, and a pipe behind it goes
// down through the floor.
export const eater={x:35,n1:-22.05,long:2.3,pipe:{n:-24.95,r:.60}} as const
box('none',33.42,36.58,eater.n1-eater.long,eater.n1,landingY,landingY+1.4,{id:'inlet'});box('none',33.8,36.2,eater.n1-eater.long,eater.n1,landingY+1.4,landingY+2.5,{id:'inlet'});post(eater.x,eater.pipe.n,eater.pipe.r+.08,landingY,landingY+1.8)
for(const x of [23,29.5,40.5,45.4])post(x,-21.9,.28,floorY,landingY-.4,{thin:true})
// The breast of the three furnaces, and the board with the wheels.
box('none',23.4,42.6,-N,-27.6,floorY,floorY+5.6,{id:'breast'});box('none',35.5,45.4,-N,-29.1,landingY,landingY+3.2,{id:'gears',thin:true})
// The walk that hangs from the roof, in one wide curve.
export const hung:V[]=[at(78.4,-13.4,34),at(78.4,-19.4,34),at(76.8,-22.9,34),at(73.2,-24.6,34),at(69.4,-23.4,34),at(66.8,-20,34),at(64.6,-15.4,34),at(61,-12.2,34),at(56.4,-11.4,34),at(50,-11.4,34)]
for(let i=1;i<hung.length;i++)way('hung'+i,'steel',hung[i-1],hung[i],1.15,{rails:true,thick:.35})
export const perch={x0:75,x1:81.8,n0:-13.4,n1:-7.6,y:34}
deck('steel',perch.x0,perch.x1,perch.n0,perch.n1,perch.y,.35)
// A gutter from its end down to the landing. Nobody walks up in there.
export const chute:V[]=[at(50,-11.4,34),at(47.6,-14.2,31.4),at(45.2,-18,28),at(43.9,-21.6,25.1)]
for(let i=1;i<chute.length;i++)way('chute'+i,'none',chute[i-1],chute[i],.95,{thick:.4,belt:'chute'})
// Two decks among the boilers, where the steam comes out.
export const vents=[{id:'valveA',x:78.6,n:8.9,y:floorY},{id:'valveB',x:78.5,n:-3.3,y:21.4}] as const
export const lowDeck={x0:76.1,x1:81,n0:-5.2,n1:5.4,y:21.4},highDeck={x0:69.4,x1:74.4,n0:-9.4,n1:-3.6,y:26.6}
deck('steel',lowDeck.x0,lowDeck.x1,lowDeck.n0,lowDeck.n1,lowDeck.y,.35);deck('steel',highDeck.x0,highDeck.x1,highDeck.n0,highDeck.n1,highDeck.y,.35)
for(const x of [76.5,80.6])for(const n of [-4.8,5])post(x,n,.2,floorY,lowDeck.y-.3,{thin:true})
// Three floors that hang from one another. When one goes up, another goes down.
export const levels=[floorY+.25,17.6,23] as const
export const slabs=[82,90.6,99.2].map(x0=>({x0,x1:x0+8.2,n0:-13,n1:-1}))
export const racks=[81.65,90.4,99,107.8]
for(const x of racks)post(x,-13.5,.24,floorY,26.8,{thin:true});for(const x of [racks[0],racks[3]])post(x,-.5,.24,floorY,26.8,{thin:true})
// The stamping line: a belt in a cage, and five stamps that come down on it.
export const press={x0:62,x1:99.4,n0:15.9,n1:22.5,mid:19.2,y:floorY+.24,roof:18.6,cell:94.6,stamps:[66,72.2,78.4,84.6,90.8],half:1.7,wide:2.7,door:[96,98.6]} as const
way('line','none',at(press.cell,press.mid,press.y),at(press.x0-.6,press.mid,press.y),press.wide+.1,{belt:'line',thick:.2})
box('stone',press.cell,press.x1,press.n0+.3,press.n1-.3,floorY-.2,press.y,{id:'cell'})
box('none',press.x0,press.door[0],press.n0,press.n0+.3,floorY,press.roof,{thin:true});box('none',press.door[1],press.x1,press.n0,press.n0+.3,floorY,press.roof,{thin:true});box('none',press.door[0],press.door[1],press.n0,press.n0+.3,floorY+3.4,press.roof,{thin:true})
box('none',press.x0,press.x1,press.n1-.3,press.n1,floorY,press.roof,{thin:true});box('none',press.x1,press.x1+.3,press.n0,press.n1,floorY,press.roof,{thin:true})
box('none',press.x0,press.x1+.3,press.n0,press.n1,press.roof,press.roof+.3,{thin:true})
export const hatchway=box('none',press.door[0],press.door[1],press.n0+.05,press.n0+.25,floorY,floorY+3.4,{id:'pressDoor',unless:'wheelS'})
// A walk across the far end, below the three windows.
deck('steel',108.2,x1,-N,N,23,.4,{bare:'nse'});deck('steel',107.55,108.2,-13,-1,23,.4,{bare:'e'})
// The legs of the overhead crane run on these ledges, out of everybody's way.

// The main belt: in through the wall, down, along, and up to the landing.
export const lowRun=19.5
const main:[number,number][]=[[57,feedY],[16,feedY],[6,lowRun],[-6,lowRun],[-16,landingY],[-21.9,landingY]]
export const mainBelt=main.slice(1).map(([n,y],i)=>way('main'+i,'none',at(35,main[i][0],main[i][1]),at(35,n,y),1.1,{belt:'main',thick:.7}))
for(const [n,y] of [[24,feedY],[15.6,23.6],[5.6,lowRun],[-5.6,lowRun],[-15.4,24]] as const)for(const s of [-1.3,1.3])post(35+s,n,.17,n>17?upper:floorY,y-.6,{thin:true})
// What stands on the floor. Whatever is round is a post.
export const boilers:{x:number;n:number;r:number;tall:number;copper?:boolean}[]=[{x:60,n:3.4,r:2.5,tall:8.4},{x:66.4,n:-1.6,r:3,tall:10.2,copper:true},{x:73.4,n:3.6,r:2.5,tall:8.8},{x:59,n:-22.6,r:2.7,tall:9.4,copper:true},{x:66,n:-24,r:2.3,tall:7.6}]
for(const b of boilers)post(b.x,b.n,b.r,floorY,floorY+b.tall)
// The gear train: three wheels in one plane, on a plinth.
export interface Wheel{x:number;n:number;y:number;r:number;teeth:number;wide:number;turn:number;ink:number;phase:number}
const tooth=.3376
const wheel=(x:number,n:number,y:number,teeth:number,wide:number,turn:number,ink:number,phase=0):Wheel=>({x,n,y,teeth,r:teeth*tooth/2,wide,turn,ink,phase})
export const train:Wheel[]=[wheel(44,9.4,22.6,34,.95,1,0xb98a35),wheel(44,1.2,19.45,18,.95,-1,0xc4933a,.1),wheel(46.6,14.4,25.6,30,.8,1,0x6d5530,.2)]
box('stone',42,49.6,-1.6,16.6,floorY,floorY+1,{id:'plinth'})
for(const w of train.slice(0,2))for(const [k,l] of [[.35,.93],[.72,.68]] as const)box('none',w.x-.55,w.x+.55,w.n-w.r*l,w.n+w.r*l,Math.max(floorY+1,w.y-w.r*k),w.y+w.r*k)
box('none',46.1,47.1,10,18.8,21.6,29.6)
// Old black wheels in the well, slower than anything; more by the lift, where
// the cable goes up; and two on the north wall. A wheel is as solid as it is
// round, whether it turns or not.
export const oldWheels:{x:number;n:number;y:number;teeth:number;wide:number;ink:number;spokes:number;rim?:number;size:number;face:'x'|'z';speed:number}[]=[
   {x:6.2,n:8.9,y:16.7,teeth:30,wide:.9,ink:0x5c5046,spokes:7,rim:.15,size:.88,face:'x',speed:.10},{x:6.4,n:15.9,y:13.3,teeth:22,wide:.9,ink:0x574a40,spokes:6,size:1.05,face:'x',speed:-.155},
   {x:6.2,n:-10.6,y:16.6,teeth:32,wide:1,ink:0x5c5046,spokes:7,rim:.15,size:.86,face:'x',speed:-.12},{x:8.7,n:-2.6,y:18.7,teeth:16,wide:.4,ink:0x6a5e50,spokes:5,size:.40,face:'x',speed:.3},
   {x:56.4,n:-26.4,y:26.6,teeth:30,wide:.8,ink:0x5b4a3c,spokes:8,size:.86,face:'x',speed:.2},{x:56.6,n:-18.6,y:16.2,teeth:34,wide:.9,ink:0x6a5a48,spokes:8,size:.9,face:'x',speed:-.16},{x:58.2,n:-16.4,y:15.4,teeth:28,wide:.9,ink:0x7d6233,spokes:7,size:.9,face:'x',speed:.2},
   {x:96,n:27.6,y:21,teeth:30,wide:.8,ink:0x7d6233,spokes:8,size:.9,face:'z',speed:.16},{x:87.6,n:27.4,y:18.2,teeth:22,wide:.8,ink:0x6a5a48,spokes:6,size:.9,face:'z',speed:-.2182}
]
for(const w of oldWheels){
   const r=(w.teeth/2+.8)*tooth*w.size,t=w.wide/2+.04
   for(let k=0;k<8;k++){
      const a=r*(k/4-1),b=a+r/4,l=Math.sqrt(Math.max(0,r*r-Math.min(Math.abs(a),Math.abs(b))**2))-.08
      box('none',w.x-(w.face==='x'?t:l),w.x+(w.face==='x'?t:l),w.n-(w.face==='x'?l:t),w.n+(w.face==='x'?l:t),w.y+a,w.y+b,{thin:true,soft:true,stout:true})
   }
}

// By the big gate in the east: its feet, and what waits to be sent.
for(const n of [-.4,9.4])box('none',hall.x1-.85,hall.x1,n-.6,n+.6,floorY,floorY+7,{thin:true})
for(const [x,n,r,h] of [[110.5,-3,.9,1.55],[109.5,-4.7,.58,1.1],[110.7,11.9,.8,1.2],[111,13.4,.48,.95],[109.7,10.7,.42,.6]] as const)box('none',x-r*.8,x+r*.8,n-r*.8,n+r*.8,floorY,floorY+h,{thin:true})

// ------------------------------------------------------------- the high docks
// The quay outside the loading door, twenty metres over the harbour.
export const hatch={x0:5.4,x1:8.8,n0:37.6,n1:41}
const quay=(a:number,b:number,c:number,d:number,bare='')=>deck('stone',a,b,c,d,upper,.8,{bare})
quay(2,44,N+W,hatch.n0,'s');quay(2,hatch.x0,hatch.n0,42,'s');quay(hatch.x1,44,hatch.n0,42,'s');quay(hatch.x0,hatch.x1,hatch.n1,42,'s')
box('brick',2,44,N+W,32.4,-3,upper-.8)
for(const x of [3.4,14,24,34,42.8])box('brick',x-1,x+1,38.4,41.2,-3,x<9?14.7:upper-.8,{id:'pier'})
// A plank walk under the quay. Nobody goes there without a reason.
export const lowY=15.5
deck('plank',4,28,33,36.4,lowY,.3);deck('plank',4,11,36.4,42,lowY,.3)
// Over to the yard, where the crane is.
deck('plank',16,22,42,46.5,upper,.4,{id:'yardBridge'})
export const yard={x0:8,x1:30,n0:46.5,n1:71.2}
deck('stone',yard.x0,yard.x1,yard.n0,yard.n1,upper,.8);box('brick',yard.x0+.8,yard.x1-.8,yard.n0+.8,yard.n1,-3,upper-.8)
// Painted squares, one for a container each. (0, 0) is the south-west one.
export const cells={x:13,n:56,size:3,wide:6,deep:5}
export const boxed={half:1.42,tall:2.2}
export const cellAt=(i:number,j:number)=>({x:cells.x+i*cells.size,n:cells.n+j*cells.size})
// The crane house. Its roof is two containers and a good jump high.
export const roofTop=27.2
box('brick',13,25,71.2,80,-3,roofTop-.5,{id:'craneHouse'});deck('stone',12.7,25.3,71.2,80.3,roofTop,.5,{bare:'s'})
export const runway={y:33.4,x:[8.4,29.6],n:[46.9,54.9,62.9,70.8]} as const
for(const x of runway.x)for(const n of runway.n)post(x,n,.3,upper,runway.y,{thin:true})
// Up to the feed, where the belt goes into the wall.
way('feedRamp','plank',at(23.4,40.9,upper),at(30,40.9,feedY),1,{rails:true,thick:.3})
deck('steel',30,33.9,39.8,46,feedY,.35,{bare:'e'});deck('steel',36.1,40,39.8,46,feedY,.35,{bare:'w'})
for(const x of [30.4,39.6])post(x,45.6,.2,8,feedY-.3,{thin:true})
export const shutter=box('none',mouth.x0,mouth.x1,N+.2,N+.9,mouth.y0,mouth.y1,{id:'shutter',unless:'feed'})
box('brick',32.6,37.4,57,62,-3,28.4,{id:'hopper'})
// Two belts and one paddle, and a lane where barrels come down.
way('beltA','none',at(44,37,upper),at(62,37,landingY),1.1,{belt:'A',thick:.7})
export const towers={one:{x0:62,x1:70,n0:33,n1:41,y:landingY},two:{x0:62,x1:70,n0:59,n1:67,y:28},east:{x0:92,x1:101,n0:58,n1:68,y:34}}
for(const t of Object.values(towers)){deck('stone',t.x0,t.x1,t.n0,t.n1,t.y,.7);box('brick',t.x0+1.2,t.x1-1.2,t.n0+1.2,t.n1-1.2,-3,t.y-.7)}
way('beltB','none',at(66,41,landingY),at(66,59,28),1.1,{belt:'B',thick:.7})
export const lane=way('lane','plank',at(70,63,28),at(92,63,34),1.7,{thick:.4})
// Two bays beside the lane, for whoever lets a barrel pass.
export const bays=[.32,.66].map((f,i)=>{const p=lane.from.clone().lerp(lane.to,f),s=i?1:-1;return {x:p.x,n:63+s*2.75,y:p.y}})
for(const b of bays)deck('plank',b.x-1.3,b.x+1.3,b.n-1.1,b.n+1.1,b.y+.06,.3)
for(const x of [76,84])for(const s of [-1.4,1.4])post(x,63+s,.2,-3,lane.from.y+(x-70)/22*6-.4,{thin:true})
// Where the cooper keeps his barrels.
export const shed={x0:98.1,x1:100.5,n0:60.7,n1:65.3,y0:34,y1:37.3}
box('none',shed.x0+.9,shed.x1,shed.n0,shed.n1,shed.y0,shed.y1,{id:'shed'});for(const n of [shed.n0,shed.n1-.45])box('none',shed.x0,shed.x1,n,n+.45,shed.y0,shed.y1)
// The mast of the ship that waits below, with a basket to look out of.
export const mast={x:50.5,n:62.6,y:26.4,r:1.15}
post(mast.x,mast.n,.24,0,mast.y+3.2,{thin:true})
box('none',mast.x-.95,mast.x+.95,mast.n-.95,mast.n+.95,mast.y-.3,mast.y,{id:'nest',thin:true})

// Somebody has put out pots with something green in them, against the walls.
export const pots=[[14.9,31.75,.36],[22.1,31.75,.36],[14.2,32.0,.24],[30.4,31.8,.40],[9.4,31.8,.38],[43,32,.34],[13.6,70.6,.36],[26.4,70.6,.40],[27.3,70.7,.26],[29.2,47.4,.34],[8.9,47.4,.36],[62.7,40.3,.32],[69.3,59.7,.32],[92.7,67.3,.34]].map(([x,n,r],i)=>({x,n,r,y:i===11?landingY:i===12?28:i===13?34:upper}))
for(const o of pots)box('none',o.x-o.r*.9,o.x+o.r*.9,o.n-o.r*.9,o.n+o.r*.9,o.y,o.y+o.r*1.45,{thin:true})

// ----------------------------------------------------------------- railings
// A hand above the hip. One can lean on them, and one can jump over them.
export const railHigh=1.04
export const rails:V[][]=[]
const rail=(y:number,...line:[number,number][])=>{
   rails.push(line.map(([x,n])=>at(x,n,y)))
   for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i];box('none',Math.min(a,c)-.04,Math.max(a,c)+.04,Math.min(b,d)-.04,Math.max(b,d)+.04,y,y+railHigh,{thin:true})}
}
rail(upper,[31,29.8],[31,27.1]);rail(upper,[31,23.7],[31,17.15],[19.85,17.15],[19.85,8.4])
rail(upper,[19.85,3.6],[19.85,-3.4]);rail(upper,[19.85,-10],[19.85,-16]);rail(upper,[19.85,-20.4],[19.85,-29.8])
rail(27,[22.15,29.8],[22.15,26.35],[31.85,26.35],[31.85,29.8])
rail(landingY,[33.2,-21.35],[22.15,-21.35],[22.15,-29.8]);rail(landingY,[36.8,-21.35],[42.7,-21.35])
rail(23,[108.35,29.8],[108.35,11.2]);rail(23,[108.35,8.2],[108.35,-.9]);rail(23,[108.35,-13.1],[108.35,-29.8])
rail(perch.y,[81.65,-7.75],[81.65,-13.25],[79.8,-13.25]);rail(perch.y,[77,-13.25],[75.15,-13.25],[75.15,-7.75])
rail(highDeck.y,[74.25,-9.25],[69.55,-9.25],[69.55,-3.75],[71.6,-3.75]);rail(lowDeck.y,[76.25,5.25],[76.25,-5.05],[77,-5.05]);rail(lowDeck.y,[80.85,-5.05],[80.85,3.2])
rail(upper,[15.8,41.85],[8.9,41.85]);rail(upper,[2.15,41],[2.15,32.6]);rail(upper,[22.2,41.85],[43.85,41.85],[43.85,38.4]);rail(upper,[43.85,35.6],[43.85,31.4])
rail(upper,[16.1,42],[16.1,46.5]);rail(upper,[21.9,42],[21.9,46.5])
rail(upper,[15.9,46.65],[8.15,46.65],[8.15,71]);rail(upper,[22.1,46.65],[29.85,46.65],[29.85,71])
rail(landingY,[62.15,35.7],[62.15,33.15],[69.85,33.15],[69.85,40.85],[67.3,40.85]);rail(landingY,[64.7,40.85],[62.15,40.85],[62.15,38.3])
rail(28,[64.7,59.15],[62.15,59.15],[62.15,66.85],[69.85,66.85],[69.85,64.9]);rail(28,[67.3,59.15],[69.85,59.15],[69.85,61.1])
rail(34,[92.15,61.1],[92.15,58.15],[100.85,58.15],[100.85,67.85],[92.15,67.85],[92.15,64.9])
rail(feedY,[30.15,41.95],[30.15,45.85],[33.75,45.85]);rail(feedY,[36.25,45.85],[39.85,45.85],[39.85,44.9]);rail(feedY,[39.85,42.1],[39.85,39.95],[36.25,39.95])

{
   const g=gantryY,{x0:a,x1:b,n0:c,n1:d}=cradle,{n1:n}=cave
   rail(g,[66.15,23.3],[66.15,21.75]);rail(g,[69.2,21.75],[83.85,21.75],[83.85,23.2]);rail(g,[66.15,25.7],[66.15,27.8]);rail(g,[83.85,25.8],[83.85,n-.1])
   rail(g,[a-.15,c-.15],[b+.15,c-.15]);rail(g,[a-.15,d+.15],[b+.15,d+.15]);rail(g,[b+.15,c+.4],[b+.15,d-.4])
   rail(g,[84,23.5],[90,23.5]);rail(g,[84,25.5],[90,25.5])
   rail(g,[90.15,23.2],[90.15,17.65],[105.85,17.65],[105.85,n-.1]);rail(g,[90.15,25.8],[90.15,n-.1])
   rail(g,[45.85,23.3],[45.85,21.55],[35.15,21.55],[35.15,28.25],[45.85,28.25],[45.85,25.7])
   rail(cellarY,[27,-5.15],[39.9,-5.15])
}

sortingTower({box,deck,way,post,rail})
rooftops({box,deck,way,post,rail},discs,shells)
shippingHall(box,discs,shells)

// ----------------------------------------------------------- small company
export interface Crate{x:number;n:number;y:number;s:number;turn:number}
export const crates:Crate[]=[]
const crate=(x:number,n:number,y:number,s:number,turn=0)=>{crates.push({x,n,y,s,turn});const h=s/2+.05*Math.abs(Math.sin(turn*2));box('none',x-h,x+h,n-h,n+h,y,y+s,{thin:s<1.4})}
// By the shutter on the gallery, as in the picture.
crate(24.4,28.2,upper,1.5,.06);crate(26.1,28.4,upper,1.4,-.05);crate(25,28.3,upper+1.5,1.3,.1);crate(28.6,28.6,upper,1.1,.2);crate(29.7,28.3,upper,.9,-.1);crate(28.8,28.6,upper+1.1,.8,.4)
crate(12,28.6,upper,1.3,.1);crate(11.8,27.1,upper,1,-.2);crate(11.6,-28.4,upper,1.5,.05);crate(13.2,-28.5,upper,1.2,-.1);crate(12,-26.9,upper,1,.3);crate(12.2,-28.4,upper+1.5,1.1,.2)
crate(23.6,29.1,27,.9,.1);crate(24.7,29.1,27,.8,-.15)
// From the floor up to the low run of the belt. One can always get back.
crate(31.9,0,floorY,2.2,.02);crate(31.9,2.3,floorY,2.2,-.02);crate(31.9,-2.3,floorY,2.2,.03);crate(29.6,1.2,floorY,2.2,-.04);crate(29.5,-1.2,floorY,2.1,.05);crate(27.45,.2,floorY,1.5,.2);crate(31.9,1.1,floorY+2.2,2.2,.04);crate(31.9,-1.2,floorY+2.2,2.1,-.05);crate(32,-.1,floorY+4.4,2,.06);crate(29.9,1.6,floorY+2.2,1.1,.3)
crate(52,24,floorY,1.7,.1);crate(53.8,24.2,floorY,1.5,-.08);crate(52.8,24.1,floorY+1.7,1.3,.2);crate(80,-26,floorY,1.7,0);crate(81.9,-25.8,floorY,1.7,.1);crate(80.8,-26,floorY+1.7,1.5,-.1);crate(106.4,26.4,floorY,1.7,.06);crate(108.2,26.8,floorY,1.4,-.2)
// On the quay.
crate(27.6,33.2,upper,1.5,.05);crate(29.3,33.1,upper,1.3,-.1);crate(28.4,33.2,upper+1.5,1.1,.25);crate(41.4,33.4,upper,1.5,.1);crate(41.2,35,upper,1.1,-.2);crate(3.6,33.2,upper,1.4,.1);crate(28.4,48.2,upper,1.4,.1);crate(9.8,48,upper,1.3,-.1)
crate(68.6,34.4,landingY,1.2,.1);crate(63.4,65.6,28,1.2,.2);crate(99.4,59.6,34,1.3,.1);crate(27.3,33.65,lowY,.9,.2)

// ------------------------------------------------------------------- queries
const key=(i:number,j:number)=>i*4096+j,cell=.2
export class Grid<X>{
   private map=new Map<number,X[]>()
   private none:X[]=[]
   add(o:X,x0:number,x1:number,n0:number,n1:number,pad=.5){
      for(let i=Math.floor((x0-pad)*cell);i<=Math.floor((x1+pad)*cell);i++)for(let j=Math.floor((n0-pad)*cell);j<=Math.floor((n1+pad)*cell);j++){
         const k=key(i+200,j+200)
         let l=this.map.get(k)
         if(!l)this.map.set(k,l=[])
         l.push(o)
      }
   }
   at(x:number,n:number){return this.map.get(key(Math.floor(x*cell)+200,Math.floor(n*cell)+200))??this.none}
}
// Where on a way a point is: along it, beside it, and how high it is there.
export class Slope{
   readonly long:number;readonly dx:number;readonly dn:number;readonly rise:number
   constructor(readonly way:Way){
      const {from:a,to:b}=way,x=b.x-a.x,n=a.z-b.z
      this.long=Math.hypot(x,n);this.dx=x/this.long;this.dn=n/this.long;this.rise=(b.y-a.y)/this.long
   }
   along(x:number,n:number){return (x-this.way.from.x)*this.dx+(n+this.way.from.z)*this.dn}
   aside(x:number,n:number){return (x-this.way.from.x)*this.dn-(n+this.way.from.z)*this.dx}
   height(s:number){return this.way.from.y+this.rise*clamp(s,0,this.long)}
   holds(x:number,n:number,pad=0){const s=this.along(x,n);return s>=-pad&&s<=this.long+pad&&Math.abs(this.aside(x,n))<=this.way.half+pad}
   point(s:number,side=0,out=new V()){return out.set(this.way.from.x+this.dx*s+this.dn*side,this.height(s),this.way.from.z-(this.dn*s-this.dx*side))}
}
export const slopes=ways.map(w=>new Slope(w)),slopeOf=new Map(slopes.map(s=>[s.way.id,s]))
export const indoors=(x:number,n:number,y:number)=>x>x0-W&&x<x1+W&&Math.abs(n)<N+W*.5&&y<eavesAt(n)+.1
