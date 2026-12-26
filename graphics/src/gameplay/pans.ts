import * as T from 'three'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../math'
import type {Placed} from './directory'
import type {Mover} from './matter'
import type {Part} from './parts'
import type {Site} from './site'

// Two leaves on one vine that runs over a branch: when one goes up, the other
// comes down. Something else decides which. In the middle they meet.
export interface Pans{
   /** Where they hang: the first is low while `up` is 0, the other high. */
   a:{x:number;z:number;low:number;high:number};b:{x:number;z:number;low:number;high:number}
   /** The branch, at this height. */
   beam:number
   up():number
   radius?:number
}
/** A leaf big enough to stand on, its rim turned up, with its veins. */
export function leafPan(b:Draft,radius:number,seed=1){
   const cols=90,rows=12,dark=new T.Color(0x3c6e3f),light=new T.Color(0xb7cf62),c=new T.Color(),p=new V(),r=rng(seed),turn=r(0,TAU)
   for(const under of [0,1]){
      const first=b.count
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         // Five ribs, each on a row of points of its own, and veins that run out from them to where the next lobe begins.
         const f=j/rows,a=i%cols/cols*TAU-turn,rib=Math.abs(((i+9)%18)-9)/9,lobes=1+.055*Math.cos(5*(a+turn))+.03*(noise(Math.cos(a)*3+seed,Math.sin(a)*3)-.5),w=radius*f*lobes
         const vein=Math.pow(Math.abs(Math.cos((a+turn)*2.5)),26)*smooth(.05,.2,f),rim=.24*Math.pow(f,5)*(1+.35*Math.sin(a*7+seed))
         p.set(Math.cos(a)*w,rim+.025*vein-(under?.055+.02*f:0),Math.sin(a)*w)
         c.copy(dark).lerp(light,clamp(.30+.34*f+.55*vein+.25*(noise(a*2,f*4)-.5))).multiplyScalar(under?.62:1)
         b.point(p,c,rib,f,under?.55:mix(.86,1,f),0,seed*.21%1)
      }
      b.join(first,cols,rows,!under)
   }
   const n=cols+1,top=rows*n,low=(rows+1)*n+rows*n
   for(let i=0;i<cols;i++)b.quad(b.count-2*(rows+1)*n+top+i,b.count-2*(rows+1)*n+top+i+1,b.count-2*(rows+1)*n+low+i+1,b.count-2*(rows+1)*n+low+i,true)
}
const knot=1.75
export class HangingLeaves<P extends Placed=Placed,F=never> implements Part<P>{
   readonly movers:Mover[]=[]
   private readonly vines:T.Mesh[]=[]
   constructor(readonly site:Site<P,F>,readonly o:Pans,leaf:T.Material,bark:T.Material){
      const {radius=1.35}=o
      for(const [i,q] of [o.a,o.b].entries()){
         const root=new T.Group(),pan=new Draft(),line=new Draft(),long=new Draft(),ink=new T.Color(0x6f7d45)
         root.name='Hanging leaf';leafPan(pan,radius,i*3+2)
         for(let k=0;k<3;k++){
            const a=k/3*TAU+.5+i,e=new V(Math.cos(a)*radius*.92,.18,Math.sin(a)*radius*.92)
            sweep(line,[ring(e,.030),ring(e.clone().multiplyScalar(.62).setY(knot*.52),.026),ring(new V(Math.cos(a)*.03,knot,Math.sin(a)*.03),.030)],ink,{sides:6,divisions:10})
         }
         sweep(line,[ring(new V(0,knot-.10,0),.075),ring(new V(0,knot+.10,0),.055)],ink,{sides:8,divisions:3})
         const solid=pan.mesh(leaf,'Leaf'),cords=line.mesh(bark,'Cords');cords.userData.noClip=true
         root.add(solid,cords);root.position.set(q.x,i?q.high:q.low,q.z);this.movers.push(site.mover(root))
         // The vine up to the branch, one metre of it, pulled as long as it has to be.
         sweep(long,[0,.25,.5,.75,1].map(y=>ring(new V(.05*Math.sin(y*9+i),y,.05*Math.cos(y*7)),.042)),ink,{sides:7,divisions:18})
         const vine=long.mesh(bark,'Vine');vine.userData.noClip=true;site.show(vine,true);this.vines.push(vine)
      }
      this.place()
   }
   private place(){
      const {o}=this,k=o.up()
      for(const [i,q] of [o.a,o.b].entries()){
         const y=mix(q.low,q.high,i?1-k:k),{root}=this.movers[i]
         root.position.y=y
         const v=this.vines[i];v.position.set(q.x,y+knot,q.z);v.scale.set(1,Math.max(.1,o.beam-y-knot),1)
      }
   }
   before(){this.place()}
}
