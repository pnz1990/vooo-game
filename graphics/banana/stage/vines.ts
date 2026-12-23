import {V,clamp,mix,rng,up} from '../../src/math'
import {Vines,type StemStyle} from '../../src/art/vines'
import {at,cave,cellarY,chamber,lobby,side,southBank,tide,tunnel} from './plan'

// Roots, briars, and what grows on them. Living wood in a place of iron: it is
// the one thing down here that has no straight line in it.
export {barkOf,earthPaint,leafOf,thicket,Vines} from '../../src/art/vines'
// Where a flower will open once the machine has let go of the roots.
export interface Bud{at:V;out:V;late:number}
// All the roots that stay. They have come through the walls and the vault, and
// they all lead to the one place.
export function undergrowth(){
   const v=new Vines('Roots of the jungle'),r=rng(515),buds:Bud[]=[],o=(x:number,n:number,y:number)=>at(x,n,y)
   const root=(line:V[],r0:number,{leaves=Math.round(line.length*2.2),flowers=line.length,...more}:StemStyle&{flowers?:number}={},seed=buds.length+7)=>{
      const curve=v.stem(line,{r0,r1:r0*.42,sides:r0>.2?9:7,steps:6,leaves,seed,...more})
      for(let i=0;i<flowers;i++){const f=clamp((i+r(.15,.85))/flowers),c=curve.getPoint(f),d=curve.getTangent(f),q=new V().crossVectors(d,up).normalize().applyAxisAngle(d,r(-2.7,-.4)),w=mix(r0,r0*.42,f);buds.push({at:c.addScaledVector(q,w*.9),out:q,late:clamp(Math.hypot(c.x-84,c.z+5.3)/42)})}
      // A few hairs that hang off it.
      for(let i=0;i<Math.floor(line.length*.8);i++){const c=curve.getPoint(r(.15,.9)),l=r(.5,1.5);v.stem([c,c.clone().add(new V(r(-.12,.12),-l*.5,r(-.12,.12))),c.clone().add(new V(r(-.2,.2),-l,r(-.2,.2)))],{r0:r0*.16+.012,r1:.008,sides:5,steps:3,seed:seed*9+i})}
   }
   // Out from the grate over the knot, under the ceiling, to all sides.
   root([o(83.6,6.6,11.1),o(82,9,10.1),o(80,13,9.9),o(80.6,18,9.7),o(79.4,22.2,9.6),o(80.4,26.4,8.8),o(80.2,29.2,7.4)],.30)
   root([o(86.6,7,11.1),o(88.4,8.8,10),o(92.6,10.6,9.8),o(97,10,9.8),o(101.4,12.2,9.6),o(106,12.6,8.9),o(107.6,13,6)],.34)
   root([o(86.8,3.8,11.1),o(89,1.6,9.9),o(91.6,-1.8,9.5),o(94,-5.4,8.2),o(95.2,-7.3,6),o(95.6,-7.35,3.4)],.30)
   root([o(83.4,3.8,11.1),o(81,1.8,10),o(78.8,-1.6,9.6),o(77.4,-5.2,8.2),o(77,-7.2,5.4),o(76,-7.3,1),o(75.6,-7.2,-5)],.28)
   root([o(83.5,5,11.1),o(79,4.8,10),o(73.4,6,9.8),o(68.8,4.6,9.7),o(63.6,7,9.7),o(58.4,6.4,9.8),o(54,8.6,10)],.26)
   // Down the east wall and over the edge of the shore.
   root([o(107.8,7,10.4),o(107,6.4,8),o(107.2,4.8,5.4),o(106.7,3.6,2.8),o(106.9,1.6,1.2),o(106.2,-.8,.86),o(105,-2.4,.72)],.30)
   root([o(107.8,10,9.2),o(107.1,10.8,6),o(107,11.8,3),o(106.3,13.2,1.1),o(105.6,14.5,.2),o(104.4,15.6,-1.6),o(103.8,16,-6.6)],.32)
   root([o(107.8,25,9.6),o(107.2,25.6,7.6),o(107.1,27,5.4),o(106.4,28.4,3),o(105.4,28.9,-1),o(104,28.6,-7)],.26)
   // Out of the south wall, beside the gate.
   root([o(62,-7.8,9.4),o(62.6,-6.9,7.4),o(63.8,-6.9,4.6),o(63.4,-6.8,2.2),o(64.6,-6.5,-1),o(65,-6.2,-6.8)],.26)
   root([o(40.4,-7.8,8.6),o(39.8,-7,6.6),o(38.4,-7.1,4.6),o(38.4,-7.2,2.6),o(37.2,-7,1.2)],.20)
   root([o(56.2,-7.8,7.4),o(55.4,-7.2,6.2),o(53.4,-7.1,5.9),o(50.6,-7.2,6.1),o(47.6,-7.1,5.8),o(46,-7.2,4.4)],.17)
   // North wall and the pier behind the basket.
   root([o(64,29.6,9.8),o(64.6,28.9,8),o(63.2,28.8,5.2),o(63.8,28.7,2),o(62.6,28.3,-1.4),o(63,27.6,-6.8)],.26)
   root([o(86.6,29.6,9),o(86,28.8,6.4),o(87.2,28.7,3.4),o(86.4,28.6,1),o(86.8,28,-2),o(87.4,27.2,-7)],.28)
   root([o(48,29.6,9.4),o(48.4,28.9,7.2),o(47.4,28.8,4.4),o(48.4,28.7,1),o(48,28.3,-6.8)],.22)
   // Some lie on the ground of the lake, and one comes out beside the island.
   root([o(76.6,12,-8.6),o(77.6,14.6,-5.6),o(79.6,16.4,-5.2),o(82,17.4,-6.4),o(85,18.6,-8.6)],.44,{flowers:0,leaves:0})
   root([o(53,10.2,-8.6),o(54,11.4,-4.4),o(53.8,13,-1),o(53,14.8,.9),o(52.4,16.8,-.5),o(53.2,18.6,-4.6),o(54,19.6,-8)],.40)
   root([o(31,8,-8.8),o(33,10.6,-6.2),o(35.4,12.6,-5.8),o(37.6,13.4,-7),o(39.6,15,-8.8)],.46,{flowers:0,leaves:0})
   root([o(88,20,-8.8),o(91,17.8,-5.4),o(94.6,17.2,-5.6),o(98,18.6,-8.6)],.42,{flowers:0,leaves:0})
   // The chamber: from the walls and the vault they all lean in to the thorn.
   const Y=cellarY,C=chamber
   root([o(C.x0-.1,-26.6,7.4),o(63.4,-26,6.4),o(63.1,-24.7,5.2),o(62.7,-23.4,3),o(63.6,-22.2,1.4),o(65.6,-20.8,.86),o(67.6,-19.7,.80)],.28,{flowers:5})
   root([o(66.6,C.n0-.1,8.2),o(67,-27.9,6.6),o(66.2,-27.7,4),o(67.2,-27.2,2),o(68.6,-25.2,.90),o(69.4,-22.8,.82),o(69.7,-21.2,.80)],.30,{flowers:5})
   root([o(76.4,C.n0-.1,8),o(75.6,-28,6.8),o(74.2,-28,5.4),o(73.4,-28.1,3.6),o(74.4,-27.4,1.7),o(73.6,-24.8,.88),o(72.4,-21.8,.82),o(71.8,-20.8,.80)],.28,{flowers:5})
   root([o(68.6,C.n1+.1,8.4),o(69,-11.6,6.4),o(68.4,-11.7,4),o(69.2,-11.9,2),o(69.6,-13.6,.90),o(69.8,-15.4,.82),o(70,-16.2,.80)],.27,{flowers:5})
   root([o(78.6,C.n1+.1,8),o(77.8,-11.9,6.8),o(75.8,-12.6,6.6),o(73.4,-12,6.2),o(71.8,-11.6,4.6),o(72.6,-11.8,2),o(73.8,-13.6,.92),o(73,-16,.82),o(72,-17,.80)],.24,{flowers:5})
   root([o(84.1,-22.6,7.6),o(83.2,-23,5.6),o(83.3,-24.4,2.8),o(82.6,-25.6,-.6),o(82,-26,-2)],.26)
   root([o(75,-24,9.5),o(74.6,-22,8.9),o(75.2,-19.4,8.5),o(75,-16.4,8.3),o(75.4,-13.4,8.0),o(76.4,-11.2,7.4)],.22)
   // Through the low passage, and over the first door. That is how one knows.
   root([o(63.6,side.n0-.2,3.9),o(61,side.n0,4.0),o(58.6,side.n0-.1,3.9),o(56.9,side.n0-.3,4.6),o(56.2,-15.2,4.98),o(56.3,side.n1+.2,4.7),o(56.2,-12.2,3.8),o(56.3,-11.2,2.2),o(56.2,-10.6,.8)],.17,{flowers:6})
   root([o(63,side.n1,3.4),o(60,side.n1+.05,3.2),o(57.6,side.n1,2.6),o(56,side.n1+.3,1.4),o(55.2,-12.4,.82),o(54.2,-12.2,.74)],.13)
   // And a few that found the tunnel.
   root([o(84.3,tunnel.n0,4.2),o(87,tunnel.n0+.1,4.4),o(90,tunnel.n0+.2,3.8),o(93,tunnel.n0+.1,4.3),o(96,tunnel.n0+.1,3.4),o(98.6,tunnel.n0+.2,4.1)],.15)
   void lobby;void southBank;void tide;void cave;void Y
   return {vines:v,buds}
}
