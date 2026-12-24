import * as T from 'three'
import {V} from '../../src/math'
import {ivy,ivyOf,type Patch} from '../../src/environment/ivy'
import type {Fields} from '../../src/render/field'
import {at,cellarY,floorY,grates,hall,pots,towers,upper,windows,yard} from './plan'
import type {Kit} from './kit'

// What nobody planted. For eighty years nobody has cut it back either, and so
// it has got up to the eaves and down to the water.
const N=new V(0,0,-1),S=new V(0,0,1),E=new V(1,0,0),W=new V(-1,0,0),front=hall.n+hall.wall
const window_=(u:number,y:number)=>windows.some(w=>Math.abs(u-w.x)<w.half+.6&&y>w.y0-.5&&y<w.y1+2.5)
const north=(u0:number,u1:number,root:number,reach:number,full=1):Patch=>({at:(u,y)=>at(u,front+.06,y),out:N,u0,u1,root,reach,full,free:window_})
const wall=(n:number,out:V,u0:number,u1:number,root:number,reach:number,full=1):Patch=>({at:out.x?(u,y)=>at(n,u,y):(u,y)=>at(u,n,y),out,u0,u1,root,reach,full})
export function overgrown(u:Fields,outer:T.Group,inner:T.Group,deep:T.Group){
   const m=ivyOf(u),{one,two,east}=towers,g=1.14
   ivy(outer,'Ivy of the harbour front',m,[
      north(9.6,14.4,upper-.1,34),north(23.6,30.6,upper-.1,31),north(39.4,45,upper-.1,35),
      north(46,57,46,33),north(70,85,46,35),north(97,113,46,30),north(-1,5,46,37),
      north(47,60,0,24),north(74,82,0,19),north(90,108,0,27)
   ],{seed:3})
   // Down over the edge of the quay and of the yard.
   ivy(outer,'Ivy of the quay',m,[
      wall(42.14,N,24,43,upper-.35,15.5,.8),wall(42.14,N,2.4,8,upper-.35,16,.8),
      wall(yard.x0+.8-g*.05,W,yard.n0+1,yard.n1,upper-.7,6),wall(yard.x1-.8+.06,E,yard.n0+1,yard.n1,upper-.7,8),wall(yard.n0+.74,S,yard.x0+1,15,upper-.7,9),wall(yard.n0+.74,S,23,yard.x1-1,upper-.7,6),
      wall(70.6,S,22.6,25,26.6,20.9),wall(12.94,W,71.6,79.6,26.6,12),wall(25.06,E,71.6,79.6,26.6,15)
   ],{seed:5})
   ivy(outer,'Ivy of the towers',m,[
      wall(one.x0+g,W,one.n0+1.3,one.n1-1.3,one.y-.7,9),wall(one.n0+g,S,one.x0+1.3,one.x1-1.3,one.y-.7,12),wall(one.n1-g,N,one.x0+1.3,one.x1-1.3,one.y-.7,14),
      wall(two.x0+g,W,two.n0+1.3,two.n1-1.3,two.y-.7,11),wall(two.n0+g,S,two.x0+1.3,two.x1-1.3,two.y-.7,13),
      wall(east.x0+g,W,east.n0+1.3,east.n1-1.3,east.y-.7,15),wall(east.n0+g,S,east.x0+1.3,east.x1-1.3,east.y-.7,19)
   ],{seed:7,distance:140})
   // Through panes that have been missing for a long time.
   const sill=(n:number,out:V,x:number,reach:number):Patch=>({...wall(n,out,x-2.7,x+2.7,28.2,reach,.9),tones:[0x6c8a3a,0x7f9d45,0x55752f]})
   ivy(inner,'Ivy in the hall',m,[sill(-hall.n+.34,N,21,20),sill(-hall.n+.34,N,77,21),sill(-hall.n+.34,N,105,19),sill(hall.n-.34,S,49,21.5),sill(hall.n-.34,S,91,20.5),
      wall(hall.x1-.08,W,-29,-20,floorY,24),wall(hall.x1-.08,W,20,29,floorY,22)],{seed:11,distance:90})
   // And wherever a little daylight falls into the cellar.
   ivy(deep,'Ivy below the grates',m,grates.flatMap(o=>{const top=o.n<-8?8.95:10.0,h=o.half+.42;return [wall(o.n-h,S,o.x-h,o.x+h,top,top-2.6,.75),wall(o.x+h,E,o.n-h,o.n+h,top,top-2.0,.75),wall(o.x-h,W,o.n-h,o.n+h,top,top-3.0,.75)]}),{seed:13,distance:60})
   void cellarY
}
// Pots by the wall, and grass in the corners where the wind leaves its dust.
export function planted(k:Kit){
   const r=k.dice
   for(const [i,o] of pots.entries()){
      const top=k.pot(at(o.x,o.n,o.y),o.r,[0xa55a3a,0x3b6d66,0xb9864a][i%3])
      if(i%3===2){k.tuft(top,o.r*2.6,16,0xf0c24a);continue}
      for(let j=0;j<8;j++)k.leaf(top.clone().add(new V(r(-.05,.05),0,r(-.05,.05))),j*2.4+r(-.2,.2),o.r*r(1.9,2.8),o.r*r(1.6,3.2),o.r*r(.30,.44),j%3?0x5f8a35:0x7f9d45,{droop:.8})
   }
   const strip=(x0:number,x1:number,n0:number,n1:number,y:number,many:number)=>{for(let i=0;i<many;i++)k.tuft(at(r(x0,x1),r(n0,n1),y),r(.16,.36),6,r()<.28?[0xf2ead2,0xf0c24a,0xe88a9a][Math.floor(r(0,2.99))]:0)}
   strip(2.4,15.4,31.35,31.6,upper,18);strip(22,31,31.35,31.6,upper,12);strip(2.4,15,41.7,41.9,upper,14);strip(23,43,41.7,41.9,upper,20)
   strip(8.2,8.5,47,70.8,upper,24);strip(29.5,29.8,47,70.8,upper,22);strip(8.4,15.4,46.7,47,upper,8);strip(22.6,29.6,46.7,47,upper,8);strip(8.4,12.4,70.8,71.1,upper,6);strip(25.6,29.6,70.8,71.1,upper,6)
   for(const t of Object.values(towers)){strip(t.x0+.15,t.x0+.4,t.n0+.3,t.n1-.3,t.y,8);strip(t.x1-.4,t.x1-.15,t.n0+.3,t.n1-.3,t.y,8)}
}
