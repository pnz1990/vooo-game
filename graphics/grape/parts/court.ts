import {Draft} from '../../src/art/mesh'
import {loft} from '../../src/art/loft'
import {key} from '../../src/camera/scenes'
import {Mason} from '../../src/environment/masonry'
import {stoneRing} from '../../src/environment/ringstones'
import {Dials} from '../../src/gameplay/dials'
import type {Bowl,Fires} from '../../src/gameplay/fire'
import {V,TAU,mix} from '../../src/math'
import {fireBowl,rim} from '../../src/render/flames'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {bronzeOf,giantBarkOf,ruinOf} from '../../src/render/wildwood'
import {balcony,dial} from '../stage/hearths'
import type {Isle} from '../stage/island'
import {ground} from '../stage/land'
import type {Gate} from './gate'

// The Flame of Stone. The fire never went out here, it only does not get to the
// middle any more: somebody has turned the floor.
const inlet=3
export function turning(r:Run,isle:Isle,fires:Fires<Place>,gate:Gate){
   const {site}=isle,{u}=site,stone=ruinOf(u),bark=giantBarkOf(u),bronze=new Draft(),hub=new Draft(),f=new Mason(71,[0x857c92,0x928799,0x776d86,0x8d8496]),m=new Mason(53,[0x857c92,0x928799,0x776d86,0x8d8496])
   const mid=new V(dial.x,dial.y,-dial.n),a=inlet/8*TAU,way=(d:number,y=0)=>new V(mid.x+Math.cos(a)*d,mid.y+y,mid.z-Math.sin(a)*d),fount=way(12.3)
   fount.y=ground(fount.x,-fount.z)
   const has=()=>r.journal.flags.has('flameStone')
   // The groove comes in at the third step. Two rings turn at a time.
   const dials=r.trail.add(new Dials(r,site,{at:mid,steps:8,
      rings:[{inner:7.15,outer:9.6,stones:24,in:0,out:2,start:-1},{inner:4.65,outer:7.05,stones:17,in:0,out:-3,start:-1},{inner:2.15,outer:4.55,stones:11,in:0,out:1,start:-1}],
      turns:{turnA:[0,1],turnB:[1,2],turnC:[0,2]},
      feed:[way(11.75,.10),way(11.2,.06),way(9.66,.012)],end:[way(2.1,.012),way(1.5,.04),way(1.0,.10)]},ruinOf(u,1),bark,
      {angle:a,solved:has,done:()=>{fires.light(bowls[1])}}))
   const bowls:Bowl[]=[
      {id:'courtFire',at:fount.clone().setY(fount.y+1.0+rim*1.3),size:1.3,source:true},
      {id:'flameStone',at:new V(mid.x,mid.y+.62+rim*1.35,mid.z),size:1.35,shut:()=>true,lit:()=>gate.show(2,[
         key(0,new V(mid.x-6.5,mid.y+8.2,mid.z+9.5),mid.clone(),50,true),key(2.0,new V(mid.x-4.2,mid.y+6.6,mid.z+7.6),mid.clone().setY(mid.y+.6),46),key(4.0,new V(mid.x-2.6,mid.y+3.2,mid.z+5.2),mid.clone().setY(mid.y+1.2),44)])}
   ]
   fires.add({bowls});fires.running.push(()=>dials.flames())
   gate.stand(2,mid,.95,0,.62);fireBowl(bronze,mid.clone().setY(mid.y+.57),1.35)
   // The well of the fire, with a spout into the groove.
   loft(m,[[-.4,.95,.95],[.0,.95,.95],[.14,.82,.82],[.8,.70,.70],[.96,.84,.84],[1.02,.84,.84],[1.03,0,0]],0x8d8496,{origin:fount.clone(),segments:36,steps:3})
   fireBowl(bronze,fount.clone().setY(fount.y+.96),1.3)
   stoneRing(hub,{inner:.25,outer:2.05,stones:7,seed:31})
   // A kerb round the rings, broken where the path comes in.
   for(let i=0;i<30;i++){
      const g=(i+.5)/30*TAU;if(Math.abs(Math.atan2(Math.sin(g-Math.PI),Math.cos(g-Math.PI)))<.22||Math.abs(Math.atan2(Math.sin(g-a),Math.cos(g-a)))<.08)continue
      m.block(new V(mid.x+Math.cos(g)*10.35,mid.y-.10+m.r(-.04,.03),mid.z-Math.sin(g)*10.35),new V(1.03,.24,.42),{yaw:g+Math.PI/2,round:.08,cells:3,tip:m.r(-.03,.03),band:i%5===2?[.3,.86]:undefined})
   }
   for(const [g,h,b] of [[.55,3.6,.35],[1.25,3.9,0],[2.0,3.4,.6],[-.35,3.7,0],[3.75,3.5,.45]] as const){const x=mid.x+Math.cos(g)*12.1,n=dial.n+Math.sin(g)*12.1;m.column(new V(x,ground(x,n)-.1,-n),.42,h,{broken:b,turn:g*3,lean:.02})}
   // The terrace, its stairs, and a wall in the back.
   const {x,n,y,wide,deep}=balcony,low=Math.min(ground(x-wide,n),ground(x+wide,n))
   m.block(new V(x,y-.32,-n),new V(wide-.06,.24,deep-.06),{round:.03,cells:4})
   for(let j=0;j<3;j++)for(let i=0,at=-wide,row=m.r(.7,1.2);at<wide-.05;i++){
      const long=Math.min(i?m.r(1.15,1.95):row,wide-at),far=wide-at-long<.6?wide-at:long;f.block(new V(x+at+far/2,y-.17+m.r(-.012,.012),-(n+(j-1)*deep*2/3)),new V(far/2-.014,.18,deep/3-.014),{round:.06,cells:4,tip:m.r(-.008,.008),roll:m.r(-.006,.006)});at+=far
   }
   m.wall(new V(x-wide,low-.3,-(n+deep-.35)),new V(x+wide,low-.3,-(n+deep-.35)),y-low-.05,.62,{course:.62,band:1})
   m.wall(new V(x-wide,low-.3,-(n-deep+.35)),new V(x+wide,low-.3,-(n-deep+.35)),y-low-.05,.62,{course:.62});for(const e of [-1,1])m.wall(new V(x+e*(wide-.3),low-.3,-(n-deep+.5)),new V(x+e*(wide-.3),low-.3,-(n+deep-.5)),y-low-.05,.6,{course:.62})
   const foot=new V(x-wide-5.7,ground(x-wide-5.7,n)-.05,-n),head=new V(x-wide+.1,y,-n)
   m.stair(foot,head,1.1,{rise:.25})
   // What it rests on, course by course.
   for(let k=0;k<5;k++)for(let h=low-.2,top=mix(foot.y,head.y,(k+.3)/5.6)-.42;h<top;h+=.62){const tall=Math.min(.31,(top-h)/2);if(tall>.07)m.block(new V(mix(foot.x,head.x,(k+.9)/5.4),h+tall,-n),new V(.58,tall,1.0+m.r(-.03,.03)),{round:.07,cells:3})}
   for(const e of [-1,1])m.block(new V(x+e*(wide-.4),y+.34,-(n-deep+.4)),new V(.34,.36,.34),{round:.08,cells:3,band:[.2,.8]})
   const heart=hub.mesh(ruinOf(u,1),'Heart of the court');heart.position.copy(mid);site.set(heart)
   site.set(m.mesh(stone,'The Turning Court'));site.set(f.mesh(ruinOf(u,.8),'Terrace of the court'));site.set(bronze.mesh(bronzeOf(u),'Fire bowls'))
   return dials
}
