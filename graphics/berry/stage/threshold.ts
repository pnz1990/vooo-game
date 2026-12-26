import * as T from 'three'
import {V,clamp,noise,rng,smooth,TAU} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {barkPaint} from '../../src/world/elder'
import {ground,pathAt} from '../../src/world/land'
import {GardenRock} from '../../src/environment/rocks'
import type {Verge} from '../../src/environment/verge'

// The way he came. Behind the first meadow an old tree has come down across the path, there are boulders and
// bushes on either side of it, and it is over them that one looks back, not at the end of the world.

/** The bluff goes on to the west in coves and noses, never in a line. */
export const cape=(x:number)=>x>-5?0:smooth(-5,-11,x)*clamp(2.1*Math.sin(x*.37+.6)+1.6*Math.sin(x*.171+2.1)+1.8*(noise(x*.55,3)-.5),-3,4)
// Where he cannot go on: along the south, up the bank in the east as far as the crags, and in the west as far as the big tree.
// `Floor.move` ends there. The stones stand so that he touches them just then.
export const yard={south:-1.88,west:-4.5,east:(n:number)=>pathAt(n).x+8.6}
const south=yard.south-1.07,west=yard.west-.85,touch=.19
// Nature lays no stones in a row: a big one, small ones that have rolled off it, a bush in the gap, then the next.
interface Edge {stones:[x:number,n:number,wide:number,high:number][];bushes:[x:number,n:number,wide:number,bloom:number][]}
let known:Edge|undefined
function edging(){
   if(known)return known
   const r=rng(91807),stones:Edge['stones']=[],bushes:Edge['bushes']=[]
   // `out` goes from a place on the border, `s` along it, so and so far away from him.
   const lay=(from:number,to:number,out:(s:number,away:number)=>readonly[number,number])=>{
      const stone=(s:number,away:number,w:number,h:number)=>{const [x,n]=out(s,away);stones.push([x,n,w,h])},bush=(s:number,away:number,w:number)=>{const [x,n]=out(s,away);bushes.push([x,n,w,.2])}
      for(let s=from;s<to;){
         const w=r(.66,1.24);stone(s+w*.8,touch+w*.9+r(-.04,.04),w,w*r(.74,1.2));s+=w*1.52
         for(let k=Math.floor(r(1,3.7));k>0&&s<to;k--){const v=r(.22,.46);stone(s+v*.75,touch+v*.92+r(0,.10),v,v*r(.7,1.15));s+=v*1.42}
         const gap=r(.5,1.25);bush(s+gap*.5,.36+gap*.2,.52+gap*.44);if(r()<.5)bush(s-r(.2,1.6),r(1.1,2),r(.5,1.1))
         if(r()<.55){const v=r(.45,1.05);stone(s-r(0,2),1.5+v+r(0,.8),v,v*r(.6,1.2))}
         s+=gap
      }
   }
   lay(west-.4,-5,(s,a)=>[s,yard.south-a]);lay(5.5,11,(s,a)=>[s,yard.south-a])
   lay(south+.5,4.9,(s,a)=>[yard.west-a,s]);lay(south+.4,15.5,(s,a)=>[yard.east(s)+a,s])
   return known={stones,bushes}
}
export function hedge(){
   const r=rng(77213),out:[number,number,number,number][]=[...edging().bushes]
   // Behind the fallen tree.
   for(let x=-5;x<6;x+=r(.8,1.5))if(Math.abs(x-pathAt(south).x)>1.5)out.push([x,south-r(.5,1.5),r(.5,1.05),.22])
   // Clumps in the meadow beyond, and along the rim of the bluff.
   for(let i=0;i<34;i++){const x=r(-26,24),n=r(-22,-5);if(Math.abs(x-pathAt(n).x)>2.2)out.push([x,n,r(.4,1.2),.25])}
   for(let x=-9;x>-60;x-=r(1.2,3))out.push([x,4.4+cape(x)+r(-1,.8),r(.4,1.25),.18])
   return out
}
const moss=/*glsl*/`
   vec4 m_=texture(randomField,P.xz*.37);
   float moss_=smoothstep(.38,.84,n.y+.62*(m_.r-.5));
   base=mix(base,mix(vec3(.13,.21,.045),vec3(.40,.42,.11),m_.g)*(.72+.6*texture(randomField,P.xz*2.3).b),moss_*.92);
   add*=1.-.8*moss_;
   rim=.17;`
export function oldWay(u:Fields,verge:Verge){
   const group=new T.Group(),bank=new GardenRock(40417),{r,rock}=bank,wood=new Draft()
   group.name='The way he came'
   const y=(x:number,n:number)=>ground(x,-n),at=(x:number,n:number,up=0)=>new V(x,y(x,n)+up,-n)
   // ---- the old tree: its roots in the west, where it stood, and what is left of its crown up the bank
   const bark=new T.Color(0x5e4034),nodes=[at(-4.3,-2.86,.60),at(-2.2,-2.90,.50),at(.2,-3.0,.47),at(2.5,-3.12,.40),at(4.6,-3.42,.30),at(6.1,-3.9,.34)],thick=[.74,.60,.54,.47,.40,.30]
   const ribs=(k:number,s:number)=>(a:number,v:number)=>1+k*(.7*Math.sin(5*a+v*2.6+s)+.5*Math.sin(9*a-v*3.4+s)+.3*Math.sin(17*a+v*5))
   sweep(wood,nodes.map((p,i)=>ring(p,thick[i])),bark,{sides:30,divisions:44,ribs:ribs(.07,.4)})
   const butt=nodes[0]
   for(let i=0;i<13;i++){
      const a=i*TAU/13+r(-.2,.2),l=r(.75,1.35)*(Math.sin(a)<-.3?.6:1),up=Math.sin(a),side=Math.cos(a),w=r(.13,.23)
      const go=(d:number,out:number,twist=0)=>butt.clone().add(new V(-out,up*d+twist*.12,side*d+twist*.1))
      sweep(wood,[ring(go(.12,-.34),w*1.5),ring(go(.52,.10),w*1.12),ring(go(.52+.5*l,.34,r(-1,1)),w*.66),ring(go(.45+l,.30+.35*r(),r(-1.4,1.4)),w*.16)],bark,{sides:9,divisions:9,ribs:ribs(.08,i)})
   }
   // Stumps of its limbs, broken off.
   for(const [f,dx,up,dz,l,w] of [[1.3,.2,.9,.35,.62,.17],[2.4,.3,.75,-.62,.9,.15],[3.3,.5,1,.3,.8,.12],[4.2,.45,.7,.65,1.1,.11],[4.6,.7,.9,-.3,1.2,.10]]){
      const i=Math.floor(f),p=nodes[i].clone().lerp(nodes[i+1],f-i),d=new V(dx,up,dz).normalize()
      sweep(wood,[ring(p,w*1.7),ring(p.clone().addScaledVector(d,.42),w*1.08),ring(p.clone().addScaledVector(d,.42+l*.6).add(new V(.05,.03,-.04)),w*.8),ring(p.clone().addScaledVector(d,.42+l),w*.34)],bark,{sides:10,divisions:8,ribs:ribs(.07,f)})
   }
   for(let i=0;i<120;i++){
      const f=r(0,4.6),k=Math.floor(f),p=nodes[k].clone().lerp(nodes[k+1],f-k),side=r(-1,1),w=thick[k]*.94
      p.z+=side*w*.82;p.y+=Math.sqrt(1-(side*.82)**2)*w-.05
      if(i%6)bank.verge(p,r(.10,.26),i%4===0);else bank.spill(p,0,Math.sign(side)||1,r(.35,.95))
   }
   // ---- boulders to both sides of it, and round the yard
   const put=(x:number,n:number,w:number,h:number)=>{
      rock.rest(x,y(x,n),-n,w,h,{yaw:r(0,TAU),moss:r(.5,1),color:[0x938b83,0x8b8490,0x9a9191][Math.floor(r()*3)]})
      for(let k=0;k<4;k++){const a=r(0,TAU),q=at(x+Math.cos(a)*w*1.02,n+Math.sin(a)*w*1.02,-.05);bank.verge(q,r(.13,.34),k===1)}
   }
   for(const [x,n,w,h] of edging().stones)put(x,n,w,h)
   // Some that lie in the grass beyond, half sunk.
   for(let i=0;i<16;i++){const x=r(-18,16),n=r(-17,-5);if(Math.abs(x-pathAt(n).x)>2)put(x,n,r(.35,1.2),r(.3,.8))}
   // ---- the meadow: thick in the yard and about the hedge, thinner under the trees
   const edge=(x:number,n:number)=>{const p=pathAt(n);return Math.abs(x-p.x)-p.half}
   const grass=verge.patch('Meadow behind the start',51733,y,(plant,dice)=>{
      for(let i=0;i<5000;i++){
         const f=dice()**.62,a=dice(0,TAU),x=1.5+Math.cos(a)*f*16.5,n=-4.6+Math.sin(a)*f*13.5
         if(n>5.2+cape(x)||n>1.9&&x>-3.3&&x<3.4)continue
         const shade=noise(x*.41+7,n*.37),near=smooth(12,3,Math.hypot(x-1,n+1.5)),d=edge(x,n)
         // Its blades hang over the rim of the path, which is never a line.
         if(dice()>smooth(-.16,.06,d+.2*(noise(x*2.1,n*1.9)-.5))*(.20+.5*shade+.40*near+.5*smooth(.8,.1,d)))continue
         const flower=dice()<.03+.26*shade*shade
         plant(x,n,dice(.66,1.28)*(.66+.74*shade)*(1.22-.22*near),flower?4+Math.min(4,Math.floor(noise(x*.21+3,n*.27)*5.4)):dice()<.05?9:undefined)
      }
   })
   group.add(bank.draw(u),wood.mesh(material(u,barkPaint+moss),'The tree that came down'),grass)
   return group
}
