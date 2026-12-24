import type {V} from '../../src/math'
import {at,landingY} from './plan'

// The gear board by the freight lift. Pegs on the wall, one wheel that the
// great belt turns, and one that turns the lift. What is missing lies about in
// the hall. A wheel runs only if its teeth reach into those of its neighbour,
// and it goes on a peg only if there is room for it. So the board needs no
// rules of its own: whoever understands it has already solved it.
export const pitch=.09,wallN=-29.18
export type Size='S'|'M'|'L'|'F'
export const teeth:Record<Size,number>={S:10,M:15,L:22,F:12}
export const radius=(n:number)=>n*pitch/2
export const sizes=Object.keys(teeth) as Size[]
export const driver={x:39,y:landingY+2.05,teeth:16},driven={x:44.086,y:landingY+2.09,teeth:20}
// Pegs in the order of the drawing: the lower road with three wheels, and one
// over the top that needs a fourth. One wheel more, and the lift turns round.
export interface Slot{id:string;x:number;y:number;rack?:boolean}
const peg=(id:string,x:number,y:number):Slot=>({id,x:driver.x+x,y:driver.y+y})
export const slots:Slot[]=[
   peg('a',1.143,.800),peg('b',2.005,.077),peg('c',3.310,.686),peg('d',1.750,1.852),peg('e',2.729,2.003),
   // Where the wheels wait that nobody has hung up yet.
   {id:'w',x:37.0,y:landingY+1.75,rack:true},{id:'x',x:35.25,y:landingY+1.75,rack:true},{id:'y',x:34.0,y:landingY+1.75,rack:true},{id:'z',x:32.9,y:landingY+1.75,rack:true}
]
export const slotOf=new Map(slots.map(s=>[s.id,s]))
// Their place on the rack when they are brought in, as near to the board as
// there is room.
export const home:Record<Size,string>={L:'w',M:'x',S:'y',F:'w'}
export const onWall=(x:number,y:number,out?:V)=>out?out.set(x,y,-wallN):at(x,wallN,y)
// Over the wheel of the lift, where an arrow says which way it goes.
export const plate={x:44.95,n:wallN-.27,y:landingY+4.3}
// How it is done, one wheel after the other. Nobody needs it who plays about
// with the board. Pip looks at it for those who are stuck.
export const ways:Record<'three'|'four',readonly (readonly [Size,string,string])[]>={
   three:[
      ['M','a','The middle wheel goes right next to the first one, over there on the right!'],
      ['S','b','Now the small wheel. It belongs low down, next to the middle one.'],
      ['L','c','And the big wheel goes next to the wheel of the lift!']
   ],
   four:[
      ['M','a','The middle wheel goes right next to the first one, over there on the right!'],
      ['F','d','The new wheel goes up high, onto the peg above the middle wheel!'],
      ['S','e','The small wheel has to leave its place! Hang it at the very top, beside the new one.'],
      ['L','c','And the big wheel goes next to the wheel of the lift!']
   ]
}
