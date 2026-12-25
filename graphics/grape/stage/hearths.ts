import {V} from '../../src/math'
import {court,falls,ground} from './land'

/** A point on the path beside the falls, on the ground. */
export const on=(s:number,side=0,up=0)=>{const p=falls.at(s,side);p.y=ground(p.x,-p.z)+up;return p}
/** Where the fire is, where it can rest, and where it belongs. */
export const source=on(5.2,-1.75),rest=on(16.6,-1.8),shelf=new V(-83.1,6.3,2.4)
// North: across the road under her nose, and up to the shrine on two leaves.
const at=(x:number,n:number,y=ground(x,n))=>new V(x,y,-n)
export const spark=at(17.6,56.4),halt=at(.9,60.9),leafA={x:3.5,z:-62.5,low:1.35,high:5.6},leafB={x:6.95,z:-62.9,low:5.6,high:9.75},niche=at(8.6,73.0)
export const lee=[at(10.9,56.0),at(5.7,56.2)]
// East: three rings in the floor of the court, and a terrace to turn them from.
export const dial={x:court.x,n:court.n,y:court.y+.20,steps:8,turn:0}
export const balcony={x:court.x,n:-6.4,y:court.y+2.5,wide:5.6,deep:1.75}
export const capstans=[-3.1,0,3.1].map(x=>({x:balcony.x+x,n:balcony.n+.55,y:balcony.y}))
// North-east: three decks in the big trees. Bearings here are angles, east is
// 0 and north a quarter turn, as in environment/treehouse.
const top=(x:number,n:number,y:number,outer:number)=>({x,n,y,outer})
export const decks={a:top(59,41,9.2,3.8),b:top(73,31,9.6,3.8),c:top(69,53,10.7,4.0)}
export type Deck=typeof decks.a
export const onDeck=(o:Deck,a:number,d:number,up=0)=>new V(o.x+Math.cos(a)*d,o.y+up,-o.n-Math.sin(a)*d)
const facing=(o:Deck,q:Deck)=>Math.atan2(q.n-o.n,q.x-o.x)
/** Where one leaves each of them and gets on to the next. Never straight away
 * from the trunk: then it would stand between him and the lens. */
export const toB=facing(decks.a,decks.b)+1.05,toA=facing(decks.b,decks.a)-1.05,toC=facing(decks.b,decks.c)-1.0,fromC=facing(decks.c,decks.b)+1.0,toLake=Math.PI+.62
/** Where Zip hangs: the middle of him, from the beam over the way out to the lake. */
export const zipAt=onDeck(decks.c,toLake+.66,3.42,1.98)
export const shelfA={a:-2.23,d:3.2,y:5.75,size:1.75}
const leave=onDeck(decks.a,toB,3.6),land=onDeck(decks.b,toA,3.6)
export const swing={at:leave.clone().lerp(land,.5).setY(18.35),long:9.5,yaw:Math.atan2(land.x-leave.x,leave.z-land.z),most:.76}
