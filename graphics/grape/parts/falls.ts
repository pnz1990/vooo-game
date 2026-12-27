import {Draft} from '../../src/art/mesh'
import {key} from '../../src/camera/scenes'
import {hollowLog,prop} from '../../src/environment/logs'
import {drips} from '../../src/environment/spout'
import type {Bowl,Fires,Wet} from '../../src/gameplay/fire'
import {RollingGutter} from '../../src/gameplay/gutter'
import {TippingLeaf} from '../../src/gameplay/tipping'
import {V,rng} from '../../src/math'
import {fireBowl,rim} from '../../src/render/flames'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {bronzeOf,giantBarkOf} from '../../src/render/wildwood'
import {lantern,type Isle} from '../stage/island'
import {on,rest,shelf,source} from '../stage/hearths'
import {falls,ground} from '../stage/land'
import type {Gate} from './gate'

// The Flame of Water. An ember has to go up beside the falls, past two leaves
// that tip over, under an old water pipe that leaks, and through a curtain of
// water, on to the ledge behind the falls. From there it shines through them.
const leaves=[{s:8.9,offset:0},{s:12.9,offset:.46}]
const door={at:new V(-83,6.3,-5),high:3.1}
export function water(r:Run,isle:Isle,fires:Fires<Place>,gate:Gate){
   const {site}=isle,{u}=site,wood=new Draft(),bronze=new Draft(),bark=giantBarkOf(u),stand=(o:V,size:number)=>{fireBowl(bronze,o.clone().setY(o.y-.04),size)}
   const bowls:Bowl[]=[
      {id:'fallsFire',at:source.clone().add(new V(0,rim,0)),source:true},
      {id:'fallsRest',at:rest.clone().add(new V(0,rim,0))},
      {id:'flameWater',at:shelf.clone().add(new V(0,.55+rim*1.35,0)),size:1.35,reach:1.9,lit:()=>gate.show(0,[key(0,new V(-83.9,8.7,-1.3),shelf.clone().setY(7.6),50,true),key(1.7,new V(-84.0,8.9,-1.9),shelf.clone().setY(7.7),47),key(1.71,new V(-60,6.4,-.4),new V(-80,6.6,1.2),44,true),key(4.4,new V(-56,7.4,-.6),new V(-80,7.0,1.2),42)])}
   ]
   stand(source,1);stand(rest,1);fireBowl(bronze,shelf.clone().setY(6.8),1.35)
   gate.stand(0,shelf,.95,Math.PI/2)
   fires.add({bowls})
   for(const o of leaves){
      const at=on(o.s),out=falls.at(o.s,-1).sub(falls.at(o.s,1)).setY(0).normalize(),leaf=new TippingLeaf<Place>(r,u,{at,yaw:Math.atan2(-out.x,-out.z),lean:new V(ground(at.x-.4,-at.z)-ground(at.x+.4,-at.z),.8,ground(at.x,-at.z+.4)-ground(at.x,-at.z-.4)),period:5.4,offset:o.offset,stalk:2.3})
      site.show(leaf.node,true);r.trail.add(leaf);fires.add({wet:[leaf.wet]})
      const foot=at.clone().addScaledVector(out,2.35);r.floor.add({x:foot.x,z:foot.z,radius:.18,bottom:at.y-1,top:at.y+3,smallProp:true})
   }
   // The old pipe: out of the cliff, over the door, and along the path.
   const axis=door.at.y+door.high+.42,a=new V(-86.6,axis+.10,-5),b=new V(-80.2,axis-.06,-5),c=on(23.4,-.35,3.7),d=on(18.2,-.25,3.6)
   const log=new RollingGutter<Place>(r,u,{id:'gutter',from:a,to:b,radius:.62,slot:[.26,.84],paddle:.66,face:-1,high:door.high+.02,seconds:8.5},bark)
   site.show(log.node,true);r.trail.add(log);fires.add({wet:[log.wet]})
   const p1=new V(-80.35,ground(-80.35,5.3),-5.25),p2=on(24.1,-1.5),p3=on(18.0,-1.55)
   // The second lies in the first.
   const far=new V(-80.0,axis-.16,-5.4),over=c.clone().setY(c.y+.10);over.addScaledVector(over.clone().sub(far).normalize(),.30)
   hollowLog(wood,far,over,{radius:.44,turn:Math.PI,slot:[-.2,1.2,.75],seed:9});hollowLog(wood,c.clone().addScaledVector(d.clone().sub(c).normalize(),-.26),d,{radius:.38,turn:Math.PI,slot:[-.2,1.2,.75],seed:13})
   // The last post stands a little before the end, and the whole of it lies in the fork.
   const down=d.clone().sub(c),end=d.clone().addScaledVector(down,-.12)
   prop(wood,p1,new V(-80.35,axis-.75,-5.05),.74,b.clone().sub(a));prop(wood,p2,c.clone().setY(c.y-.46),.55,down);prop(wood,p3,end.setY(end.y-.42),.48,down)
   for(const p of [p2,p3])r.floor.add({x:p.x,z:p.z,radius:.17,bottom:p.y-1,top:p.y+3,smallProp:true})
   const dice=rng(5),drops=Array.from({length:64},(_,i)=>{const q=c.clone().lerp(d,(i+dice())/64).add(new V(dice(-.42,.42),-.36,dice(-.42,.42)));return {at:q,high:q.y-ground(q.x,-q.z)}})
   site.show(drips(u,drops,.0125),true)
   const rain=(p:V):Wet=>{const x=d.x-c.x,z=d.z-c.z,k=((p.x-c.x)*x+(p.z-c.z)*z)/(x*x+z*z);return k>-.02&&k<1.02&&Math.hypot(c.x+x*k-p.x,c.z+z*k-p.z)<.85&&p.y<d.y?1:0}
   const sheet=(p:V):Wet=>p.x>-81.35&&p.x<-74&&Math.abs(-p.z+.9)<4.6&&p.y<10?2:0
   fires.add({wet:[rain,sheet]})
   site.set(wood.mesh(bark,'Old water pipe'));site.set(bronze.mesh(bronzeOf(u),'Fire bowls'))
   lantern.lamp.set(shelf.x,shelf.y+1.7,shelf.z,0)
   r.trail.add({draw:()=>{const w=fires.burns(bowls[2])?1:0;lantern.lamp.w+=(w-lantern.lamp.w)*.04}})
}
