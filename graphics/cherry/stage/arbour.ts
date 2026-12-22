import * as T from 'three'
import {TAU,V,mix,noise,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {tuft} from '../../src/art/meadow'
import {ring,sweep} from '../../src/art/sweep'
import {loft,oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {STILL,type Shades} from '../../src/render/shadow'
import {globals,type Fields} from '../../src/render/field'
import {Bloom,blossoms,type Puff} from '../render/blossom'
import {blossom,leaf} from './awakening'
import {cloth,glowing,lantern} from './crafts'
import {shy} from '../render/shy'
import {hide,limbs} from './elder'
import {aloft,drum,hedge} from './heartwood'

// The deck in the crown. Here the island danced once a year, round the place
// where the tree breathes out, and nobody has taken the lanterns down.
type Dice=ReturnType<typeof rng>
const oak=0x9d7450,pale=0xb99266,grey=0x9c8468,dark=0x6a4a38,rope=0xc9a878,red=0xb0493d
const at=(x:number,n:number,h=0)=>new V(aloft.x+x,aloft.y+h,-(aloft.n+n))
interface Kit{wood:Carpenter;metal:Draft;paper:Draft;cords:Draft;cloth:Draft;leaf:Draft;bloom:Draft;paint:Draft;r:Dice}

function deck(k:Kit){
   const {wood,r}=k,step=.42,count=Math.floor(aloft.d*2/step),y=aloft.y
   for(let i=0;i<count;i++){
      const n=-aloft.d+(i+.5)*step,c=Math.sqrt(Math.max(0,(aloft.hole+.04)**2-n*n)),parts=c>0?[[-aloft.w-.1*r(),-c],[c,aloft.w+.1*r()]]:[[-aloft.w-.15*r(),aloft.w+.15*r()]]
      for(const [a,b] of parts)if(b-a>.1)wood.beam(at(a,n,-.05),at(b,n,-.05-.015*r()),.05,step*.482,[oak,pale,grey][i%3],0,1)
   }
   for(const x of [-aloft.w+.3,-aloft.hole-.35,aloft.hole+.35,aloft.w-.3])wood.beam(at(x,-aloft.d-.2,-.2),at(x,aloft.d+.2,-.2),.11,.13,dark,0,1)
   // The dancers' flower: eight petals laid round the hole, worn by feet.
   const c=new T.Color(),inner=new T.Color(0xc79a78),outer=new T.Color(0xa9525f),b=k.paint,p=new V()
   for(let i=0;i<8;i++){
      const a0=(i+.5)*TAU/8,cols=14,rows=5,first=b.count,edge=(f:number)=>2.44+1.02*Math.max(0,1-Math.abs(f)**2.7)**.55-.13*Math.exp(-((f/.13)**2)),line:V[]=[]
      for(let j=0;j<=rows;j++)for(let e=0;e<=cols;e++){
         const f=e/cols*2-1,g=j/rows,a=a0+f*(TAU/16-.022),q=mix(2.27,edge(f),g),worn=noise(a*7+g*2,q*3)
         c.copy(inner).lerp(outer,smooth(.12,.8,g)).lerp(new T.Color(oak),.75*smooth(.42,.7,worn))
         b.point(p.copy(at(Math.sin(a)*q,Math.cos(a)*q,.012+.010*(1-f*f))),c,a*q*.9,q*1.4,mix(.92,1,1-Math.abs(f)),0,0,up)
         if(j===rows)line.push(p.clone().add(new V(0,.004,0)))
      }
      b.join(first,cols,rows,true)
      piping(k.cords,line,.018,0xc08e4c,5,1)
   }
   // A curb of rope round the hole.
   for(const [h,w] of [[.03,.05],[.10,.04]])piping(k.cords,Array.from({length:41},(_,i)=>{const a=i*TAU/40;return at(Math.sin(a)*(aloft.hole+.06),Math.cos(a)*(aloft.hole+.06),h+.008*Math.sin(i*2.1))}),w,rope,6,1)
   for(const s of [-1,1]){
      const line=[-6,-3.9,-1.3,1.3,3.9,6].map(n=>at(s*(aloft.w-.12),n))
      for(const q of line){wood.beam(q.clone().setY(y-.2),q.clone().setY(y+1),.06,.06,oak,.3);wood.lash(q.clone().setY(y+.82),.065,.014,3)}
      for(let i=1;i<line.length;i++)for(const h of [.42,.86])piping(k.cords,[line[i-1].clone().setY(y+h),line[i-1].clone().lerp(line[i],.5).setY(y+h-.10),line[i].clone().setY(y+h)],.024,rope,6,6)
   }
   for(const x of [-aloft.w+.12,-1.9,1.9,aloft.w-.12]){const q=at(x,aloft.d-.1);wood.beam(q.clone().setY(y-.2),q.clone().setY(y+1),.06,.06,oak,.3)}
   for(const h of [.42,.86])piping(k.cords,[-1,-.5,0,.5,1].map(f=>at(f*(aloft.w-.12),aloft.d-.1,h-.06*Math.abs(Math.sin(f*Math.PI)))),.024,rope,6,6)
   // Petals that have come down since the last dance. They lie in drifts.
   const tones=[0xf6cfd0,0xeeb3bb,0xf9e2da,0xe79aa8]
   for(let i=0;i<900;i++){
      const x=r(-aloft.w,aloft.w),n=r(-aloft.d,aloft.d),q=Math.hypot(x,n)
      if(q<aloft.hole+.14||noise(x*.8+9,n*.7)<mix(.60,.30,smooth(2.2,3.5,Math.abs(x))))continue
      const a=r(0,TAU),l=r(.035,.062),o=at(x,n,.016+.03*r()+(q<3.4?.014:0)),d=new V(Math.sin(a)*l,r(-.004,.012),Math.cos(a)*l),s=new V(d.z,0,-d.x).multiplyScalar(.52),f=b.count
      c.setHex(tones[i%4])
      for(const v of [o.clone().sub(d),o.clone().add(s),o.clone().add(d),o.clone().sub(s)])b.point(v,c,0,0,1,1,0,up)
      b.quad(f,f+1,f+2,f+3)
   }
}
// Two boughs that have been led over the way out, year after year.
export const archway=[-1,1].map(s=>({s,line:([[2.95,-.9,.24],[2.86,.7,.21],[2.62,2.1,.175],[1.84,3.32,.14],[.62,3.86,.115],[-.62,3.98,.09],[-1.7,3.62,.055],[-2.2,3.1,.02]] as const).map(([x,h,q],i)=>[s*x+.05*Math.sin(i*2.4+s),-aloft.d-.12+.13*Math.sin(i*1.9+s*1.4),h,q] as const)}))
function arch(k:Kit,stem:Draft){
   const {r}=k
   for(const {s,line} of archway){
      const nodes=line.map(([x,n,h,q])=>ring(at(x,n,h),q)),first=stem.count
      sweep(stem,nodes,new T.Color(1,1,1),{sides:12,divisions:46,ribs:(a,v)=>1+.11*Math.sin(3*a+v*16+s)+.05*Math.sin(7*a-v*23)})
      for(let i=first;i<stem.count;i++){const a=stem.uv[2*i]*TAU;stem.uv[2*i]=a*.2;stem.mask[3*i]=mix(.62,1,.5+.5*Math.sin(3*a+s));stem.mask[3*i+1]=.6;stem.mask[3*i+2]=.2+.1*s}
      for(let i=1;i<nodes.length-1;i++)for(let j=0;j<4;j++){
         const p=nodes[i].point.clone().lerp(nodes[i+1].point,r()),d=new V(r(-1,1),r(-.1,1.2),r(-1,1)).normalize(),l=r(.2,.5),tip=p.clone().addScaledVector(d,l)
         sweep(k.cords,[ring(p,.026),ring(p.clone().addScaledVector(d,l*.6).add(new V(0,-.03,0)),.016),ring(tip,.007)],new T.Color(0x6d5144),{sides:5,divisions:4})
         spray(k,p,d,l,Math.round(r(5,10)),.095)
      }
   }
   lantern(k.metal,k.paper,at(0,-aloft.d-.1,3.06),.52,.34,.4)
}
function spray(k:Kit,p:V,d:V,long:number,n:number,size:number){
   const {r}=k,o=new V()
   for(let j=0;j<n;j++){const f=r(.3,1.08);o.set(r(-1,1),r(-.7,1),r(-1,1)).normalize().addScaledVector(d,.6).normalize();blossom(k.bloom,p.clone().addScaledVector(d,long*f).addScaledVector(o,size*.9),o.clone(),size*r(.75,1.15),r,0)}
   for(let j=0;j<2;j++)leaf(k.bloom,p.clone().addScaledVector(d,long*r(.5,1)),d,new V(r(-1,1),r(-.3,.7),r(-1,1)).normalize(),size*1.6,r,0)
}
// Lanterns and folded paper on cords, from bough to bough.
function garlands(k:Kit){
   const {wood,r}=k,inks=[0xf3e4c8,0xd9806f,0xf0c9c4,0x8fb0b4,0xf3e4c8,0xe6bf72]
   const hang=(a:V,c:V,sag:number)=>{
      const long=a.distanceTo(c),pt=(f:number)=>a.clone().lerp(c,f).add(new V(0,-sag*4*f*(1-f),0)),n=Math.round(long/.46),way=c.clone().sub(a).setY(0).normalize(),out=new V(way.z,0,-way.x)
      piping(k.cords,Array.from({length:25},(_,i)=>pt(i/24)),.017,rope,5,1)
      for(let i=1;i<n;i++){
         const p=pt(i/n)
         if(i%5===3){lantern(k.metal,k.paper,p.clone().add(new V(0,-.46,0)),r(.30,.38),.12,r(0,1));continue}
         // A strip of paper, folded twice on its way down.
         const c0=new T.Color(inks[Math.floor(r(0,5.99))]),w=.085,first=k.cloth.count,line:[number,number][]=[[0,0],[.03,-.15],[-.03,-.17],[.035,-.33],[-.02,-.35],[.045,-.52]]
         line.forEach(([x,y],j)=>{for(const s of [-1,1])k.cloth.point(p.clone().addScaledVector(way,s*w*(1-.08*j)+x).add(new V(0,y,0)),c0.clone().multiplyScalar(j%2?.88:1.05),s,j/5,1,.34*(j/5)**1.4,i*.13,out)})
         for(let j=0;j<line.length-1;j++)k.cloth.quad(first+2*j,first+2*j+1,first+2*j+3,first+2*j+2)
      }
   }
   const L=at(-7.7,2.8,5.7),R=at(8.1,2,5.7),NW=at(-3.5,5.95,2.9),NE=at(3.5,5.95,2.9),SW=at(-2.62,-6.2,2.2),SE=at(2.62,-6.2,2.2)
   for(const p of [NW,NE]){wood.beam(p.clone().setY(aloft.y-.3),p.clone().add(new V(0,.16,0)),.085,.085,oak,.3,.86);wood.lash(p.clone().add(new V(0,-.1,0)),.085,.016,4)}
   hang(SW,L,.7);hang(SE,R,.7);hang(L,NW,.55);hang(R,NE,.55);hang(NW,NE,.5)
   hang(at(-9.6,4.2,8.6),at(9.7,3,8.4),1.5);hang(at(-8.6,3.6,7.2),at(1.6,-13.6,4.9),1.3)
}
// The way on: a gangway, and rungs along the back of the lowest bough.
const byway=new T.CatmullRomCurve3(limbs[4].map(([x,y,n])=>new V(x,y,-n)),false,'centripetal')
function road(k:Kit){
   const {wood,r}=k,back=(f:number)=>{const p=byway.getPoint(f),way=byway.getTangent(f),l=limbs[4],e=f*(l.length-1),i=Math.min(l.length-2,Math.floor(e)),q=mix(l[i][3],l[i+1][3],e-i),side=new V(-way.z,0,way.x).normalize(),n=new V().crossVectors(side,way).normalize();if(n.y<0)n.negate();return {p:p.addScaledVector(n,q*1.02),side,way}}
   // Down from the deck to where the bough is broad enough to stand on.
   const start=at(0,-aloft.d-.05,-.05),foot=back(.335).p,steps=13
   for(let i=0;i<=steps;i++){const p=start.clone().lerp(foot,i/steps);p.y-=.5*Math.sin(i/steps*Math.PI);wood.beam(p.clone().add(new V(-.95-.08*r(),0,0)),p.clone().add(new V(.95+.08*r(),.02,0)),.045,.21,[oak,pale,grey][i%3],0,1)}
   for(const s of [-1,1])for(const h of [-.09,.82])piping(k.cords,Array.from({length:9},(_,i)=>{const p=start.clone().lerp(foot,i/8);p.y+=h-(h<0?.5:.62)*Math.sin(i/8*Math.PI);p.x+=s*.93;return p}),.034,rope,6,1)
   for(const s of [-1,1])for(const p of [start,foot]){const q=p.clone().add(new V(s*.93,-.3,0));wood.beam(q,q.clone().add(new V(0,1.3,0)),.07,.07,oak,.3,.9)}
   for(let i=0;i<22;i++){
      const f=.345+i*.0215,{p,side}=back(f),w=mix(.92,.55,i/22)
      wood.beam(p.clone().addScaledVector(side,-w),p.clone().addScaledVector(side,w),.05,.075,[pale,oak,grey][i%3],r(0,.4),1)
      if(i%4===2){
         const s=i%8===2?-1:1,q=p.clone().addScaledVector(side,s*(w+.28)),top=q.clone().add(new V(0,1.65,0)),arm=top.clone().addScaledVector(side,-s*.42).add(new V(0,.05,0))
         wood.beam(q.clone().add(new V(0,-.4,0)),top,.055,.055,oak,.3,.8);wood.beam(top.clone().add(new V(0,-.05,0)).addScaledVector(side,s*.08),arm,.035,.035,oak,0,.8)
         lantern(k.metal,k.paper,arm.clone().add(new V(0,-.42,0)),.36,.10,i)
      }
      for(const s of [-1,1])if(r()<.7)tuft(k.leaf,p.clone().addScaledVector(side,s*(w+r(.1,.7))).add(new V(0,-.16,0)),r,r(.16,.34),6,r(.1,.5),false)
   }
}
// Buds on strings where the way is still shut.
export function buds(u:Fields){
   const root=new T.Group(),b=new Draft(),cords=new Draft(),r=rng(3303),green=new T.Color(0x8fa264),pink=new T.Color(0xd9778b)
   const roof=(x:number)=>3.86*Math.sqrt(Math.max(.05,1-Math.abs(x/3.05)**2.6))
   for(let i=0;i<12;i++){
      const x=mix(-2.35,2.35,(i+.5+r(-.16,.16))/12),z=r(-.16,.16),h=roof(x)-.08,low=r(.18,.62),n=Math.round((h-low)/.30),sway=(y:number)=>smooth(h,low,y)
      const first=cords.count
      piping(cords,Array.from({length:9},(_,j)=>{const y=mix(h,low,j/8);return new V(x+.03*Math.sin(j*2+i),y,z+.03*Math.cos(j*1.7+i))}),.011,0x7f8f58,4,1)
      for(let q=first;q<cords.count;q++){cords.mask[3*q+1]=sway(cords.p[3*q+1]);cords.mask[3*q+2]=i*.7}
      for(let j=0;j<=n;j++){
         const last=j===n,y=mix(h-.25,low,j/n),s=last?r(.15,.18):r(.062,.098),a=j*2.4+i,p=new V(x+(last?0:Math.sin(a)*s*.8),y,z+(last?0:Math.cos(a)*s*.8)),k0=b.count
         // A bud: a fat drop with the green still round its neck.
         loft(b,[[0,.02,.02],[-.22*s,.42*s,.42*s],[-.75*s,.66*s,.66*s],[-1.35*s,.50*s,.50*s],[-1.85*s,.16*s,.16*s],[-2.02*s,0,0]],0xffffff,{segments:10,steps:2,origin:p,pigment:(t,an,_y,f)=>t.copy(green).lerp(pink,smooth(.24+.10*Math.sin(an*5),.42+.10*Math.sin(an*5),f)).multiplyScalar(.86+.32*f)})
         for(let q=k0;q<b.count;q++){b.mask[3*q]=1;b.mask[3*q+1]=sway(y);b.mask[3*q+2]=i*.7}
      }
   }
   const swing='float hang=A.y*(.35+wind);P+=vec3(sin(t*1.25+A.z*3.),0.,cos(t*1.05+A.z*2.1))*.085*hang;'
   root.add(b.mesh(celPaint(u,shy+'rim=.22;wrap=.34;spice=.4;add=base*vec3(.42,.17,.13)*(.55+.45*sin(t*1.1+A.z*2.+P.y*1.4))*mix(1.,.6,day);',{},swing),'Buds on strings'),cords.mesh(celPaint(u,shy+'rim=.12;',{},swing),'Bud strings'))
   for(const m of root.children)m.userData.noClip=m.userData.noShade=true
   return root
}
// The drum that kept the time. One, two, three.
function kettle(k:Kit){
   const {wood}=k,p=new V(drum.x,aloft.y+.86,-drum.n),face=new V(aloft.x-.4-drum.x,.10,-(aloft.n-2.4)+drum.n).normalize(),q=new T.Quaternion().setFromUnitVectors(up,face),o={origin:p,rotation:q,segments:28,steps:2}
   loft(k.paint,[[-.42,.40,.40],[-.40,.44,.44],[-.2,.535,.535],[0,.565,.565],[.2,.535,.535],[.40,.44,.44],[.42,.40,.40]],red,{...o,pigment:(c,a,y)=>c.multiplyScalar(.92+.10*Math.sin(a*14)+.25*y)})
   for(const s of [-1,1]){
      loft(k.paint,[[s*.425,.43,.43],[s*.445,.40,.40],[s*.447,0,0]],0xdcc7a4,{...o,steps:1,reverse:s<0})
      // A crest of five petals, and a dark ring where the sticks have fallen.
      const spot=(a:number,l:number,h=.452)=>new V(Math.sin(a)*l,s*h,Math.cos(a)*l).applyQuaternion(q).add(p),flat=face.clone().multiplyScalar(s),c=new T.Color()
      for(let i=0;i<5;i++){
         const a=i*TAU/5,first=k.paint.count,edge:[number,number][]=[[-.10,.05],[-.42,.17],[-.50,.25],[-.34,.315],[-.10,.325],[0,.295],[.10,.325],[.34,.315],[.50,.25],[.42,.17],[.10,.05]]
         k.paint.point(spot(a,.2),c.set(0xb9606c),0,0,1,0,0,flat)
         for(const [t,l] of edge)k.paint.point(spot(a+t,l),c.set(0xc06a76),t,l,1,0,0,flat)
         for(let j=1;j<edge.length;j++)if(s>0)k.paint.triangle(first,first+j,first+j+1);else k.paint.triangle(first,first+j+1,first+j)
      }
      piping(k.cords,Array.from({length:29},(_,i)=>new V(Math.sin(i*TAU/28)*.452,s*.40,Math.cos(i*TAU/28)*.452).applyQuaternion(q).add(p)),.034,0xd8b36a,6,1)
      for(let i=0;i<18;i++){const a=i*TAU/18;oval(k.metal,new V(Math.sin(a)*.462,s*.335,Math.cos(a)*.462).applyQuaternion(q).add(p),.024,.024,.024,0xe0bd72,{segments:6,steps:2})}
   }
   const side=new V().crossVectors(up,face).normalize(),foot=(s:number,f:number,h:number)=>new V(p.x,aloft.y+h,p.z).addScaledVector(side,s).addScaledVector(face.clone().setY(0).normalize(),f)
   for(const f of [-.30,.30])for(const s of [-1,1])wood.beam(foot(s*.62,f,0),foot(-s*.30,f,.62),.05,.06,dark,0,1)
   for(const s of [-1,1])wood.beam(foot(s*.52,-.42,.12),foot(s*.52,.42,.12),.045,.05,dark,0,1)
   // The sticks still lie on it.
   for(const s of [-1,1])wood.beam(foot(s*.05-.1,-.34,1.455+.01*s),foot(s*.16+.05,.36,1.45),.022,.022,pale,0,1)
}
// What has grown round it all since: a hedge with one gap, to the south.
function thicket(k:Kit,flowers:Bloom,mass:Draft){
   const {r}=k,amid=at(0,0)
   for(let i=1;i<hedge.length;i++){
      const a=new V(hedge[i-1][0],aloft.y,-hedge[i-1][1]),b=new V(hedge[i][0],aloft.y,-hedge[i][1]),long=a.distanceTo(b),steps=Math.max(1,Math.round(long/.6)),way=b.clone().sub(a).normalize(),out=new V(way.z,0,-way.x);if(out.dot(a.clone().sub(amid))<0)out.negate()
      for(let j=0;j<steps;j++){
         const p=a.clone().lerp(b,(j+.5)/steps),grown=noise(p.x*.45+3,p.z*.4),tall=mix(.35,1.55,smooth(.25,.75,grown))
         for(let h=0;h<=tall;h+=.55){
            const s=r(.46,.74)*(1-.18*h),o:Puff={at:p.clone().addScaledVector(out,.52+.16*h+r(-.06,.16)).add(new V(0,.12+h+r(-.1,.1),0)),r:s,h:s*.82,light:mix(.62,1.12,Math.min(1,(h+.2)/1.4)),hue:r(-.1,.12)}
            flowers.core(mass,o,.8,.8);flowers.add(o,17,.30,-.8)
         }
         // Whole flowers on the side one stands close to.
         for(let e=0;e<5;e++){const d=out.clone().multiplyScalar(-1).add(new V(r(-.6,.6),r(-.1,1),r(-.6,.6))).normalize();blossom(k.bloom,p.clone().addScaledVector(out,r(.0,.22)).add(new V(r(-.3,.3),.1+tall*r()**.8,r(-.3,.3))),d,r(.07,.115),r,0)}
         if(j%2)for(let e=0;e<3;e++)tuft(k.leaf,p.clone().add(new V(r(-.2,.2),-.02,r(-.2,.2))),r,r(.14,.30),5,r(.1,.5),false)
      }
   }
}
// Day that falls through the well, and turns with the dust in it.
function daylight(u:Fields){
   const b=new Draft(),c=new T.Color(),p=new V(),r=rng(404)
   const cone=(x:number,n:number,wide:number,low:number,power:number,lean:number)=>{
      const seg=20,rows=8,first=b.count,top=135
      for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
         const a=i/seg*TAU,f=j/rows,q=wide*mix(1,1.5,f),y=mix(top,aloft.y+low,f)
         b.point(p.set(aloft.x+x+Math.cos(a)*q-lean*f*4,y,-(aloft.n+n)+Math.sin(a)*q+lean*f*3),c,i/seg*4,f,power,x,n,new V(Math.cos(a),0,Math.sin(a)))
      }
      b.join(first,seg,rows)
   }
   cone(0,0,3.1,-.2,.62,0)
   for(let i=0;i<9;i++){const a=i*2.39996,q=3.6*Math.sqrt((i+.5)/9);cone(Math.cos(a)*q,Math.sin(a)*q,r(.28,.72),r(-.2,2),r(.7,1.25),r(-.3,.7))}
   const m=b.mesh(new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.BackSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,vertexShader:globals+`
      attribute vec3 mask;varying vec3 P,side,q;varying float seed;
      void main(){P=position;side=normal;q=vec3(uv,mask.x);seed=mask.y*3.+mask.z;
         float near_=smoothstep(62.,38.,distance(cameraPosition,vec3(${aloft.x.toFixed(2)},${(aloft.y+6).toFixed(1)},${(-aloft.n).toFixed(1)})))*smoothstep(91.,95.,cameraPosition.y);
         q.z*=near_;gl_Position=near_<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:globals+`
      varying vec3 P,side,q;varying float seed;
      void main(){
         float thick=abs(dot(normalize(side),normalize(cameraPosition-P)));
         vec4 a=texture(randomField,vec2(q.x*.31+seed,q.y*.34-t*.005)),b=texture(randomField,vec2(q.x*1.1+t*.003+seed,q.y*.2));
         float ray=.45+.9*smoothstep(.36,.7,a.g*.6+b.r*.5),body=pow(thick,1.7)*ray*smoothstep(0.,.12,q.y)*mix(1.,.30,smoothstep(.2,1.,q.y))*smoothstep(1.,.93,q.y);
         gl_FragColor=vec4(lightColour()*vec3(1.,.91,.84)*body*q.z*mix(.10,.27,day)*smoothstep(.8,5.,distance(cameraPosition,P)),1.);
      }`}),'Light through the crown')
   m.renderOrder=32;m.frustumCulled=false;m.userData.noShade=m.userData.noClip=true
   return m
}
export function arbour(u:Fields,shades?:Shades){
   const root=new T.Group(),r=rng(9120),k:Kit={wood:new Carpenter(5177,8),metal:new Draft(),paper:new Draft(),cords:new Draft(),cloth:new Draft(),leaf:new Draft(),bloom:new Draft(),paint:new Draft(),r},stem=new Draft(),flowers=new Bloom(r),mass=new Draft()
   root.name='Arbour'
   deck(k);arch(k,stem);garlands(k);road(k);kettle(k);thicket(k,flowers,mass)
   const paint=blossoms(u,1)
   const kept=new T.Group(),loose=new T.Group()
   kept.add(k.wood.mesh(joinery(u),'Arbour timber'),stem.mesh(hide(u),'Arbour boughs'),mass.mesh(paint.colour,'Hedge'))
   loose.add(k.paint.mesh(celPaint(u,'vec4 dust=texture(randomField,patchUV*vec2(.35,.09));base*=.86+.28*dust.g;rim=.08;wrap=.2;'),'Inlay and drum'),k.metal.mesh(celPaint(u,shy+'rim=.18;'),'Arbour metal'),k.paper.mesh(glowing(u),'Arbour lanterns'),k.cords.mesh(celPaint(u,shy+'rim=.14;wrap=.2;'),'Arbour cords'),k.cloth.mesh(cloth(u),'Paper strips'),
      k.leaf.mesh(celPaint(u,shy+'rim=.2;wrap=.34;spice=.2;add=base*.10*day;',{},'P.xz+=A.y*vec2(sin(t*1.7+P.x*1.3),cos(t*1.4+P.z*1.1))*(.4+1.4*wind);'),'Arbour grass'),
      k.bloom.mesh(celPaint(u,shy+'ao=1.;wrap=.42;spice=.3;rim=.2;add=base*vec3(.20,.12,.095)*mix(.5,1.,day);'),'Arbour flowers'),flowers.mesh(paint.colour,'Hedge flowers'),daylight(u))
   for(const m of [...loose.children,kept.children[2]])m.userData.noClip=true
   for(const m of loose.children)m.userData.noShade=true
   // From outside the crown hides it.
   for(const m of [...loose.children,...kept.children])m.userData.viewDistance=36
   root.add(kept,loose)
   shades?.register(kept,STILL)
   return root
}
