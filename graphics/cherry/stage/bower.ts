import * as T from 'three'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {pieces} from '../../src/art/pieces'
import type {Fields} from '../../src/render/field'
import {Bloom,blossoms,openness,type Puff} from '../../src/render/blossom'
import {airy,clump,puffs,rooms,weeping} from './crown'
import {free,stair,stepAt,tunnel} from './canopy'

// The crown from within. Where the wind has kept a room open its walls are in
// flower, in small lit heaps with dark between them, branches weep from the
// ceiling between one room and the next, and the stair to the top of the
// world winds up through a tunnel of blossom. Nobody sees any of this from
// outside, and there it is not drawn.
export const amid=new T.Box3(new V(-34,84,-46),new V(74,128,50))
export function bower(u:Fields){
   const root=new T.Group(),r=rng(5150),shell=puffs()
   root.name='Bower'
   const quarters=[0,1,2,3].map(()=>Object.assign(new Bloom(r),{facing:true})),mass=new Draft(),wall=new Draft(),white=new T.Color(1,1,1),p=new V(),d=new V()
   const part=(q:V)=>quarters[(q.x>22?1:0)+(q.z>8?2:0)]
   // Flowers behind the wall they grow on are never seen.
   const back=new V(),seat=new V();let deep=Infinity
   for(const f of quarters)f.skip=q=>back.subVectors(q,seat).dot(d)>deep||free(q.x,-q.z,q.y)<.1
   // A heap of flowers: light on top, and in its own shade below. `form` is
   // the great shape it belongs to: that gives it most of its direction, or
   // the walls would look like piled stones.
   const heap=(at:V,s:number,light:number,hue:number,form?:Puff,out?:V,low=-.92)=>{
      // A thin wall is seen from both sides, and has no room for a thick heap.
      const room=free(at.x,-at.z,at.y),body=s>1.9&&room>s*.72
      if(!body&&s>1.9)s=1.9
      if(room<s*1.2)out=undefined
      const patch=noise(at.x*.11+at.y*.07+5,at.z*.11-at.y*.05),f=part(at)
      const o:Puff={at,r:s,h:s*r(.68,.84),light:light*mix(.86,1.14,patch),hue:hue*.5+(noise(at.z*.07+31,at.x*.07+at.y*.09)-.5)*.7}
      const lit=(q:V)=>mix(.66,1.16,smooth(-.8,.75,(q.y-at.y)/o.h))
      if(out){d.copy(out);seat.copy(at);deep=s*.42}else deep=Infinity
      if(body)f.core(mass,o,.6,.8,undefined,form)
      f.add(o,Math.round(5+s*s*(out?2.3:2.8)),mix(.62,1.2,smooth(.6,3,s)),low,lit,form)
   }
   const behind=(at:V,out:V):Puff=>({at:at.clone().addScaledVector(out,9),r:9,h:9,light:1,hue:0})
   // How bright a place is: by how much of the sky gets there.
   const sun=(q:V,face:number)=>mix(.34,.76,smooth(.02,.5,openness(q,shell,15)))*mix(.90,1.08,.5-.5*face)
   // The walls of the rooms, wherever blossom has been cut away for them.
   const side=new V(),lift=new V(),axis=new V()
   for(const [x0,n0,y0,r0,x1,n1,y1,r1] of rooms){
      axis.set(x1-x0,y1-y0,n0-n1);const long=axis.length();axis.normalize()
      side.set(-axis.z,0,axis.x);if(side.lengthSq()<.02)side.set(1,0,0);side.normalize();lift.crossVectors(side,axis).normalize()
      // A dark wall behind, so that nobody looks into the hollow of the crown.
      const spin=(s:number,a:number,far:number,out:V)=>{
         const f=clamp(s/long),q=mix(r0,r1,f)+far,over=s<0?-s:Math.max(0,s-long),w=Math.sqrt(Math.max(0,q*q-over*over))
         d.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(lift,Math.sin(a))
         out.set(x0,y0,-n0).addScaledVector(axis,s).addScaledVector(d,w)
         return w
      }
      const cols=20,rows=Math.ceil((long+r0+r1+3)/1.7),first=wall.count,open:boolean[]=[]
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         const s=mix(-r0-1.5,long+r1+1.5,j/rows),a=i/cols*TAU
         spin(s,a,1.45+.5*Math.sin(a*3+s*.7)+.3*Math.sin(a*5-s*1.3),p)
         open.push(clump(p.x,-p.z,p.y)<-3&&free(p.x,-p.z,p.y)>.8)
         wall.point(p,white,-1,-1,sun(p,d.y)*.72,Math.max(0,p.y),0,d.clone().multiplyScalar(-1).normalize())
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*(cols+1)+i;if(open[k]&&open[k+1]&&open[k+cols+1]&&open[k+cols+2])wall.quad(first+k,first+k+1,first+k+cols+2,first+k+cols+1)}
      // Two sizes: the forms one reads from afar, and what fills the gaps.
      const way=new V()
      for(const [gap,least,most,sink] of [[4,2.5,3.8,.66],[3.1,1.2,1.8,.22]] as const){
         const steps=Math.ceil((long+r0+r1)/gap)
         for(let j=0;j<=steps;j++){
            const s=-r0+(long+r0+r1)*(j+(gap<3.5?.5:0))/steps,w=spin(s,0,0,p)
            if(w<1)continue
            const count=Math.max(4,Math.round(w*TAU/gap))
            for(let i=0;i<count;i++){
               spin(s+r(-.6,.6),(i+.5*(j%2)+r(-.25,.25))*TAU/count,0,p)
               // Only where there is something to line, and once where two rooms meet.
               if(clump(p.x,-p.z,p.y)>-.2||airy(p.x,-p.z,p.y)<-.35||tunnel(p.x,-p.z,p.y)<1.2)continue
               const s1=mix(least,most,r()**1.4),light=sun(p,d.y)
               way.copy(d)
               heap(p.clone().addScaledVector(way,s1*sink),s1,light,r(-.12,.14),behind(p,way),way)
            }
         }
      }
   }
   // Weeping branches: long tresses that end in the open.
   for(const [x,n,y,q,h] of weeping){
      const count=Math.round(5+q*1.7),form:Puff={at:new V(x,y+h*.2,-n),r:q,h,light:1,hue:0}
      for(let i=0;i<count;i++){
         const a=i*2.39996+x,k=q*Math.sqrt((i+.6)/count),cx=x+Math.cos(a)*k,cn=n+Math.sin(a)*k,rim=Math.sqrt(Math.max(.05,1-(k/q)**2)),top=y+h*rim,low=y-h*rim*r(.72,1.12)
         for(let yy=top;yy>low;){
            const f=(yy-low)/(top-low),s=mix(.5,1.55,smooth(0,.55,f))*r(.85,1.15)
            p.set(cx+.5*Math.sin(yy*.35+a),yy,-(cn+.5*Math.cos(yy*.3+a)))
            if(free(p.x,-p.z,p.y)>-s*.4)heap(p.clone(),s,sun(p,.2-.8*f)*mix(1.08,.94,f),r(-.1,.14),form)
            yy-=s*1.18
         }
      }
   }
   // The coat of the stair.
   for(let f=.05;f<.965;f+=.021){
      const step=stepAt(f),next=stepAt(f+.004),way=next.sub(step).setY(0).normalize(),across=new V(-way.z,0,way.x)
      for(let i=0;i<7;i++){
         const a=mix(-.32,Math.PI+.32,(i+r(-.2,.2))/6),s=r(.95,1.5),w=stair.half+.55+s*.42,q=step.clone().addScaledVector(across,Math.cos(a)*w).add(new V(0,.75+Math.sin(a)*(2.55+s*.42),0))
         const out=across.clone().multiplyScalar(Math.cos(a)).add(new V(0,Math.sin(a),0));heap(q,s,mix(.5,.8,f)*r(.95,1.05),r(-.1,.14),behind(q,out),out)
      }
      const s=r(1.1,1.7);heap(step.clone().add(new V(r(-.8,.8),-1.15-s*.3,r(-.8,.8))),s,.5,0)
   }
   const paint=blossoms(u,1,{facing:true}),{mass:solid}=blossoms(u,3.2)
   for(const [b,name] of [[mass,'Bower mass'],[wall,'Bower wall']] as const)for(const m of pieces(b,solid,name,(x,_,z)=>(x>22?'east':'west')+(z>8?' south':' north')))root.add(m)
   quarters.forEach((f,i)=>{
      if(!f.faces.length)return
      const m=f.mesh(paint.spray,'Bower flowers '+i),first=new T.Mesh(m.geometry,paint.outline)
      // The cards only get their size on the way to the screen.
      m.geometry.computeBoundingSphere();m.geometry.boundingSphere!.radius+=2.4
      // After everything solid, so that whatever is hidden is not even begun.
      first.name='Bower outlines '+i;first.renderOrder=1;m.renderOrder=2
      root.add(m,first)
   })
   for(const m of root.children){m.userData.noClip=m.userData.noShade=true;m.userData.viewBox=amid;m.userData.viewDistance=26}
   return root
}
