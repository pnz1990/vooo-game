import * as T from 'three'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../math'
import type {Placed} from './directory'
import type {Mover} from './matter'
import type {Part} from './parts'
import type {Site} from './site'
import {material} from '../render/surface'
import type {Fields} from '../render/field'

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
// Five ribs from the stalk to the rim, thinner on the way. Veins leave them on both sides and bend outwards, and
// halfway to the next rib they are lost in a fine net. Between them the leaf is raised a little.
const leafPaint=/*glsl*/`
   vec4 g=texture(randomField,P.xz*.31+P.y*.17);
   float to_=abs(patchUV.x),f_=patchUV.y,off_=to_*f_,run_=f_*6.4-to_*(.55+1.15*to_)+.10*sin(patchUV.x*4.+f_*5.),w_=fwidth(run_),turn_=abs(fract(run_)-.5)*2.;
   float near_=smoothstep(.98,.42,to_),clear_=smoothstep(.60,.18,w_)*smoothstep(1.,.90,f_)*smoothstep(.06,.22,f_);
   float rib=1.-smoothstep(.016+.020*(1.-f_),.040+.040*(1.-f_),off_),vein=smoothstep(.86-.06*(1.-to_)-w_,.985-.03*(1.-to_),turn_)*near_*clear_;
   // Finer ones between them, across from vein to vein.
   float fine_=abs(fract(to_*7.+.35*sin(run_*6.283)+.5*floor(run_+.5))-.5)*2.,thread=smoothstep(.90-1.4*fwidth(to_*7.),1.,fine_)*smoothstep(.30,.55,to_)*clear_*(1.-smoothstep(.10,.30,fwidth(to_*7.)));
   float swell_=1.-turn_*turn_;
   base*=(.80+.36*g.r)*mix(1.,.90+.16*swell_,near_*clear_)*(1.+.14*smoothstep(.90,1.,f_));
   base=mix(base,base*1.5+vec3(.02,.03,.0),max(rib*.66*smoothstep(0.,.08,f_),max(vein*.46,thread*.10)));
   thin=.62;rim=.30;rough=.92;ao=A.x;
`
/** A leaf big enough to stand on, its rim turned up, with its veins. */
export function leafPan(b:Draft,radius:number,seed=1){
   const cols=180,rows=16,dark=new T.Color(0x3c6e3f),light=new T.Color(0xb7cf62),c=new T.Color(),p=new V(),r=rng(seed),turn=r(0,TAU)
   for(const under of [0,1]){
      const first=b.count
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         // Five ribs, each on a row of points of its own, and a rim that waves.
         const f=j/rows,a=i%cols/cols*TAU-turn,rib=Math.abs(((i+18)%36)-18)/18,edge=f**3,lobes=1+.026*Math.cos(5*(a+turn))+edge*(.012*Math.sin(11*a+seed*2)+.009*Math.sin(19*a+seed))+.03*(noise(Math.cos(a)*3+seed,Math.sin(a)*3)-.5),w=radius*f*lobes
         const vein=Math.pow(Math.abs(Math.cos((a+turn)*2.5)),26)*smooth(.05,.2,f),rim=.24*Math.pow(f,5)*(1+.30*Math.sin(a*7+seed)+.12*Math.sin(a*13+seed*3))
         p.set(Math.cos(a)*w,rim+.025*vein-(under?.055+.02*f:0),Math.sin(a)*w)
         c.copy(dark).lerp(light,clamp(.32+.36*f+.22*vein+.25*(noise(Math.cos(a)*2.4+5,Math.sin(a)*2.4+f*3)-.5))).multiplyScalar(under?.62:1)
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
   constructor(readonly site:Site<P,F>,readonly o:Pans,u:Fields,bark:T.Material){
      const {radius=1.35}=o,leaf=material(u,leafPaint)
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
