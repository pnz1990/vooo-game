import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {key} from '../../src/camera/scenes'
import {breeze} from '../../src/environment/breeze'
import {Mason} from '../../src/environment/masonry'
import type {Bowl,Fires} from '../../src/gameplay/fire'
import {Gale} from '../../src/gameplay/gale'
import {HangingLeaves} from '../../src/gameplay/pans'
import {V,smooth} from '../../src/math'
import {fireBowl,rim} from '../../src/render/flames'
import {Color} from 'three'
import {breath} from '../game/breath'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {bronzeOf,frondOf,giantBarkOf,ruinOf} from '../render/paints'
import {nostrils} from '../stage/hill'
import {halt,leafA,leafB,lee,niche,spark} from '../stage/hearths'
import type {Isle} from '../stage/island'
import {shrine} from '../stage/land'
import type {Gate} from './gate'

// The Flame of Breath. Two caves in the Nodding Rock breathe out across the
// road. Between two breaths one gets by, behind a stone one can wait, and up
// the wall go two leaves on one vine: her breath lifts the one, and when she
// takes the next, down it comes and the other goes up.
export function nose(r:Run,isle:Isle,fires:Fires<Place>,gate:Gate){
   const {site}=isle,{u}=site,bronze=new Draft(),bark=giantBarkOf(u),m=new Mason(77,[0x857c92,0x928799,0x776d86])
   const bowls:Bowl[]=[
      {id:'breathFire',at:spark.clone().add(new V(0,rim,0)),source:true},
      {id:'breathRest',at:halt.clone().add(new V(0,rim,0))},
      {id:'flameBreath',at:niche.clone().add(new V(0,.55+rim*1.35,0)),size:1.35,reach:1.9,lit:()=>gate.show(1,[
         key(0,new V(5.2,12.4,-69.6),niche.clone().setY(11.2),50,true),key(1.7,new V(4.8,12.8,-70.4),niche.clone().setY(11.3),47),
         key(1.71,new V(9.3,13.0,-78.2),new V(7.2,12.6,-66),50,true),key(4.6,new V(9.1,13.3,-78.9),new V(6.4,13.0,-60),45)])}
   ]
   fireBowl(bronze,spark.clone().setY(spark.y-.04),1);fireBowl(bronze,halt.clone().setY(halt.y-.04),1);fireBowl(bronze,niche.clone().setY(niche.y+.50),1.35)
   gate.stand(1,niche,.95,0);fires.add({bowls})
   // Her breath, and what it does.
   const way=new V(0,0,-1),chest=()=>breath(r.t),wall=(p:V)=>smooth(-57.5,-60.5,p.z)*smooth(14.2,11,p.y)*7.6
   const gale=r.trail.add(new Gale<Place>(r,{mouths:nostrils.map(at=>({at,way})),near:7.6,far:15,wide:[.9,.40],power:()=>chest().wind,push:3.4,lift:wall}))
   fires.add({wet:[gale.wet]});r.air.push(gale.lift)
   const wind=breeze(u,nostrils.map((p,i)=>({path:[p.clone(),p.clone().add(new V(i?.4:-.4,-.7,-4.2)),p.clone().add(new V(i?1:-1.2,-.2,-8.2)),p.clone().add(new V(i?1.3:-1.8,3.2,-9.6)),p.clone().add(new V(i?1.4:-2.2,8.4,-11.5))],wide:[.35,2.5] as const,many:15})))
   site.show(wind.mesh,true)
   // Two stones to stand behind, as tall as he is and a half.
   for(const [i,p] of lee.entries()){
      m.block(new V(p.x,p.y+.92,p.z),new V(.82,1.12,.30),{yaw:i?.10:-.08,tip:.05,roll:i?-.03:.04,round:.14,cells:4,band:[.62,.86]});m.rubble(p.x+(i?-1.3:1.3),p.y,p.z+.2,.5,2)
   }
   // The two leaves, and the root they hang from.
   const pans=r.trail.add(new HangingLeaves(site,{a:leafA,b:leafB,beam:13.1,radius:1.42,up:()=>chest().chestUp},frondOf(u),bark))
   const root=new Draft(),ink=new Color(0x7a5f55),x=(leafA.x+leafB.x)/2,z=(leafA.z+leafB.z)/2
   sweep(root,[ring(new V(x+.6,8.6,-70.2),.62),ring(new V(x+.2,11.6,-67.4),.44),ring(new V(x,13.1,-64.6),.32),ring(new V(x,13.25,z),.27)],ink,{sides:12,divisions:22,length:1,ribs:(a,v)=>1+.10*Math.sin(3*a+v*9)})
   sweep(root,[ring(new V(leafA.x-.7,13.22,leafA.z-.1),.10),ring(new V(leafA.x,13.05,leafA.z),.17),ring(new V(x,13.25,z),.24),ring(new V(leafB.x,13.05,leafB.z),.17),ring(new V(leafB.x+.8,13.35,leafB.z-.2),.08)],ink,{sides:9,divisions:20,length:1,ribs:(a,v)=>1+.08*Math.sin(3*a+v*7)})
   site.set(root.mesh(bark,'Root over the wall'))
   // The shrine: two columns, a beam, and the bowl between them.
   const y=shrine.y,n=-75.1
   for(const e of [-1,1])m.column(new V(shrine.x+.6+e*1.9,y-.1,n),.34,4.4,{turn:e+2,flutes:12})
   m.block(new V(shrine.x+.6,y+4.56,n),new V(2.75,.30,.52),{band:[.16,.84],round:.10,roll:.015});m.block(new V(shrine.x+.6,y+5.06,n),new V(1.7,.20,.44),{round:.09})
   m.rubble(shrine.x-3.3,y,-72.8,.8,4)
   site.set(m.mesh(ruinOf(u),'Shrine of the breath'));site.set(bronze.mesh(bronzeOf(u),'Fire bowls'))
   // Something to wonder about.
   r.trail.add({step:()=>{if(chest().phase>3.6&&!r.journal.flags.has('songGate')&&Math.hypot(r.hero.p.x-8.4,r.hero.p.z+55)<7)r.trail.once('caves','Caves that breathe. Caves do not breathe, do they? And it smells of grapes.',4.6)}})
   r.trail.add({draw:()=>{wind.power.value=chest().wind;wind.mesh.visible=wind.power.value>.02}})
   return {gale,pans}
}
