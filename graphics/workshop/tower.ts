import {Group} from 'three'
import {at,V,TAU,rng} from '../src/math'
import {Draft} from '../src/art/mesh'
import {loft,oval} from '../src/art/loft'
import {piping,petal} from '../src/cast/form'
import {celPaint} from '../src/cast/paint'
import {Smith,cream,brass,wood,gear} from '../src/environment/smith'
import {archRing} from '../src/environment/arches'
import {honey,indigo,sigil,wheat} from '../src/environment/keepsakes'
import {buildingPaints} from '../src/render/buildings'
import type {Seaside} from '../src/level/stage'
import {terrace,type Trial} from './trial'

const verdigris=0x377271,lead=0x224551,vermilion=0xb44932
export function tower(g:Seaside,r:Trial){
   const {x0,x1,n0,n1,y1:y}=terrace,u=g.u,paints=buildingPaints(u)
   const group=new Group(),boards=new Smith(),ironwork=new Smith(),tiles=new Smith(),buttress=new Smith()
   const posts=new Smith(),shield=new Draft(),flags=new Draft()
   const rdm=rng(r.map.seed)
   // Three spans support the garden stage. The front one flanks the lift.
   for(const n of [31.24,37,42.7]){
      for(let i=0;i<3;i++){
         const x=2+(i-1)*4.1
         archRing(buttress,at(x,n,1.24),1.81,2.58,1.54,.236,.41,0xb59373)
         archRing(tiles,at(x,n-.04,1.24),1.77,2.58,1.54,.105,.081,cream)
      }
      for(const x of [-4.15,-.05,4.05,8.15]){
         buttress.box(x-.23,x+.23,n,n+.54,1,4.36,0xceaf90)
         tiles.box(x-.34,x+.34,n-.09,n+.63,1.01,1.94,0xafa58d)
         tiles.box(x-.31,x+.31,n-.06,n+.61,3.72,3.91,cream)
      }
   }
   boards.box(x0,x1,n0,n1,y-.54,y-.11,0x684136)
   const edge=0x826343
   const length=(n1-n0)/36
   for(let i=0;i<36;i++){
      const n=n0+i*length,x=rdm(-2,6)
      for(const [a,b] of [[x0,x],[x,x1]])boards.box(a,b,n,n+length,y-.132,y,rdm()<.48?0xb67b46:0xc98d58)
   }
   ironwork.box(x0,x1,n0-.044,n0+.05,y-.46,y-.397,brass)
   ironwork.box(x0,x1,n0-.032,n0+.025,y-.19,y-.152,verdigris)
   // Sunset-coloured lacquer inlaid into the performance circle.
   const ring=(radius:number,w:number,c:number)=>ironwork.lathe(2,38.6,[[radius-w,y+.012],[radius,y+.012]],c,72)
   ring(3.33,.055,0xe7b769);ring(3.24,.15,indigo);ring(3.05,.041,honey)
   for(let i=0;i<24;i++){
      const a=i*TAU/24
      ironwork.block(at(2+Math.sin(a)*3.165,38.6+Math.cos(a)*3.165,y+.014),.078,.013,.078,a+.785,wheat)
   }
   const post=(x:number,n:number,long:number)=>{
      boards.box(x-.105,x+.105,n-.105,n+.105,y-.53,y+long,edge)
      for(const dy of [.07,long-.13,long-.025])ironwork.box(x-.14,x+.14,n-.14,n+.14,y+dy,y+dy+.067,dy<.1?lead:brass)
      ironwork.drum(at(x,n,y+long+.047),at(x,n,y+long+.183),.137,0xdda65b,{top:.03,sides:8})
   }
   for(const x of [x0+.1,x1-.1]){
      for(let j=0;j<=6;j++)post(x,n0+.16+(n1-n0-.32)*j/6,1.16)
      for(const l of [.47,.96])boards.box(x-.062,x+.062,n0+.13,n1-.13,y+l,y+l+.11,0x804936)
      for(const side of [-1,1]){
         const z=x+side*.07
         ironwork.box(z-.014,z+.014,n0+.13,n1-.13,y+1,y+1.037,brass)
      }
   }
   for(let i=0;i<7;i++)post(x0+.1+(x1-x0-.2)*i/6,n1-.1,1.16)
   for(const l of [.47,.96])boards.box(x0,x1,n1-.166,n1-.044,y+l,y+l+.11,0x804936)
   for(const x of [.43,3.57]){
      const left=x<2
      post(x,31.28,1.53)
      for(const l of [.48,.99])boards.box(left?x0:x,left?x:x1,n0+.09,n0+.22,y+l,y+l+.1,wood)
      // Grooved lift runner and plinth.
      ironwork.box(x-.075,x+.075,29.64,29.84,1.23,y+.82,lead)
      ironwork.box(x-.051,x+.051,29.607,29.65,1.26,y+.78,honey)
      posts.box(x-.17,x+.17,29.84,30.07,1.25,y+1.01,0x8d4b34)
      for(const h of [1.48,1.76,y-.38,y+.78])ironwork.box(x-.21,x+.21,29.57,30.08,h,h+.13,brass)
   }
   // An open belfry with a swept tile roof and a tall weather vane.
   for(const x of [-.19,4.19]){
      const n=42.86
      posts.drum(at(x,n,y),at(x,n,y+5.24),.207,vermilion,{top:.138,sides:12})
      for(const h of [.18,.61,3.61,4.67])ironwork.drum(at(x,n,y+h),at(x,n,y+h+.19),.239,brass,{sides:12})
      ironwork.drum(at(x,n,y+.01),at(x,n,y+.36),.37,lead,{top:.31,sides:12})
      for(const d of [-1,1])posts.beam(at(x,n,y+3.3),at(x+d*1.1,n,y+4.67),.14,.18,0x762f28)
   }
   for(const rise of [3.86,4.64])posts.box(-.8,4.8,42.57,43.14,y+rise,y+rise+.27,vermilion)
   for(const side of [1,-1]){
      for(let i=0;i<15;i++){
         const x=.21*i,xx=2+side*x
         const h=y+6.182-.48*x+.097*x*x
         const amt=.68+x*.325
         const c=side>0?0x336268:verdigris
         ironwork.block(at(xx,42.83,h),.333,.186,amt*2,.0,i%4===0?0x4a8279:c)
         for(const edge of [-amt,amt])ironwork.drum(at(xx,42.83+edge,h-.091),at(xx,42.83+edge,h+.092),.105,0xdda960,{sides:9})
      }
   }
   for(let i=0;i<6;i++){
      const a=.49-i*.056,h=y+6.21+i*.164
      ironwork.lathe(2,42.82,[[a,h],[a*.78,h+.09],[a*.78,h+.167]],i%2?honey:indigo,12)
   }
   ironwork.drum(at(2,42.82,y+6.83),at(2,42.82,y+8.21),.05,brass)
   oval(shield,at(2,42.82,y+8.21),.109,.177,.109,honey)
   for(const h of [7.56,7.86])piping(shield,[at(2,42.82,y+h),at(2.39,42.82,y+h-.04)],.024,honey)
   petal(flags,at(2.22,42.82,y+7.76),at(4.65,42.66,y+7.42),new V(0,.37,0),vermilion,new V(.33,-.39,.38))
   // The bronze bell hangs between the beams. Mouldings catch the evening sun.
   const bell=new Draft()
   loft(bell,[[0,.88,.88],[.105,.956,.956],[.24,.75,.75],[.77,.563,.563],[1.18,.49,.49],[1.36,.37,.37],[1.49,0,0]],0xd69145,{segments:36})
   for(const [h,a] of [[.02,.926],[.24,.754],[.95,.551],[1.09,.539]]){
      piping(bell,Array.from({length:37},(_,i)=>new V(a*Math.sin(i*TAU/36),h,a*Math.cos(i*TAU/36))),.036,honey,7,1)
   }
   oval(bell,new V(0,-.08,0),.188,.258,.188,indigo)
   sigil(bell,new V(0,.63,.637),.263,indigo)
   const cast=bell.mesh(celPaint(u),'Dusk bell')
   cast.position.copy(at(2,42.83,y+2.48))
   group.add(cast,shield.mesh(celPaint(u),'Vane'),flags.mesh(celPaint(u),'Swallowtail'))
   const woodwork=boards.mesh(paints.board,'Dance floor and gallery')
   group.add(woodwork,posts.mesh(paints.board,'Vermilion supports'),buttress.mesh(paints.brick,'Belfry arcade'),
      tiles.mesh(paints.slab,'Limestone voussoirs'),ironwork.mesh(paints.iron,'Worn brass and copper'))
   r.floor.rock.add(group,m=>m.material===paints.slab||m.material===paints.board||m.material===paints.brick)
   g.add(group)
   const lift=new Group(),planks=new Smith(),inlay=new Smith()
   for(let i=0;i<10;i++)planks.box(-1.455,1.455,-1.55+i*.31,-1.24+i*.31,-.217,0,rdm()<.55?wood:0xc4823f)
   for(const x of [-1.38,1.38])inlay.box(x-.06,x+.06,-1.56,1.56,-.236,.014,brass)
   for(const n of [-1.506,1.506])inlay.box(-1.44,1.44,n-.05,n+.05,-.236,.02,brass)
   inlay.lathe(0,0,[[.02,.011],[1.042,.011],[1.046,.025],[1.142,.025]],indigo,36)
   inlay.lathe(0,0,[[.937,.024],[1.001,.024]],honey,36)
   const sun=new Draft()
   sigil(sun,new V(),.76)
   const token=sun.mesh(celPaint(u,'add=base*.42;'),'The sun returns')
   token.rotation.x=-Math.PI/2;token.position.y=.047
   lift.add(planks.mesh(paints.board,'Lift deck'),inlay.mesh(paints.iron,'Marquetry'),token)
   g.add(lift,true)
   const wheels=[.43,3.57].map(x=>{
      const wheel=gear(14,.18,0xc08d49,{spokes:5},.65).mesh(paints.iron,'Windlass')
      wheel.position.copy(at(x,29.46,y+.41))
      g.add(wheel,true)
      return wheel
   })
   return (t:number)=>{
      lift.position.set(2,r.lift.y1,-29.46)
      token.visible=r.ready
      token.rotation.z=t*.34
      wheels.forEach((wheel,i)=>wheel.rotation.z=r.lift.y1*(i?-1:1))
   }
}
