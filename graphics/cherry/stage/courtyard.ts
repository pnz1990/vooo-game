import * as T from 'three'
import {V,TAU,mix,noise,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft,oval} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {STILL,type Shades} from '../../src/render/shadow'
import {blossom} from '../render/props'
import {sheer,shy} from '../../src/render/shy'
import {brinkLights,ball,fences,fenceTop,paling,throne} from './court'
import {glowing,lantern} from './crafts'
import {cap} from './isles'
import {court,forecourt} from './terraces'

// What stands about on the king's court and never moves: a chair for somebody
// far bigger than he is, a cord round the brink with a lantern here and there,
// and the red fence on both sides of the gate.
const vermilion=0xb8503f,rust=0x8f3f36,oak=0x8f6544,umber=0x5d4335,gilt=0xd09a45,cord=0xd6b27c,rose=0xc9626c,wine=0x8c2f3c,cream=0xeedcc0,granite=0xb9aca4
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
interface Kit{wood:Carpenter;stone:Carpenter;trim:Draft;metal:Draft;paper:Draft;cloth:Draft;cords:Draft;bloom:Draft}

// Its seat is as high as a table, and nobody has ever sat in it.
function chair(k:Kit){
   const {wood,stone,trim,cloth,bloom}=k,o=at(throne.x,throne.n,throne.y),z=new V(ball.x-throne.x,0,-(ball.n-throne.n)).normalize(),x=new V(z.z,0,-z.x),q=new T.Quaternion().setFromUnitVectors(new V(0,0,1),z)
   const g=(a:number,h:number,b=0)=>o.clone().addScaledVector(x,a).addScaledVector(z,b).setY(o.y+h),beam=(a:V,b:V,w:number,d:number,c:number,taper=1)=>wood.beam(a,b,w,d,c,0,taper)
   // Two steps of stone, worn at the front.
   for(const [h,w,d,s] of [[.16,1.14,1.02,-.35],[.33,.97,.86,.10]] as const)for(let i=0;i<3;i++){const e=(i-1)*w*2/3;stone.beam(g(e,s,-.04),g(e,h,-.04),w/3-.012,d,granite,0,.985)}
   const base=.33,sit=1.30
   for(const s of [-1,1]){
      // Front posts with a ball of brass on top, and the back ones, which lean.
      beam(g(s*.72,base-.1,.56),g(s*.72,2.02,.56),.095,.095,vermilion)
      beam(g(s*.72,base-.1,-.54),g(s*.78,3.38,-.70),.105,.105,vermilion,.92)
      oval(trim,g(s*.72,2.14,.56),.135,.15,.135,gilt,{segments:14,steps:8})
      loft(trim,[[-.03,.12,.12],[.02,.15,.15],[.05,.12,.12]],gilt,{origin:g(s*.72,1.99,.56),segments:14,steps:1})
      oval(trim,g(s*.785,3.50,-.705),.115,.14,.115,gilt,{segments:14,steps:8})
      // The arms sweep down from the back and end in a curl.
      const arm=[g(s*.75,2.20,-.60),g(s*.76,2.02,-.30),g(s*.75,1.96,.10),g(s*.74,2.00,.52)]
      for(let i=0;i<3;i++)beam(arm[i],arm[i+1],.075,.10,vermilion)
      beam(g(s*.72,1.68,-.5),g(s*.72,1.68,.5),.045,.05,rust)
      for(const b of [-.26,0,.26])beam(g(s*.72,sit,b),g(s*.735,1.98,b),.035,.035,rust)
      // Aprons with a wave cut into them.
      beam(g(s*.72,.62,-.5),g(s*.72,.62,.5),.05,.07,rust)
   }
   for(const b of [.56,-.54]){beam(g(-.72,.62,b),g(.72,.62,b),.07,.05,rust);beam(g(-.72,1.12,b),g(.72,1.12,b),.10,.06,vermilion)}
   for(const s of [-1,1])beam(g(s*.72,1.12,-.5),g(s*.72,1.12,.5),.06,.10,vermilion)
   for(let i=0;i<5;i++){const e=(i-2)*.28;beam(g(e,1.2,-.6),g(e,1.2,.62),.135,.055,i%2?0x9a6b46:oak)}
   // A cushion of rose velvet with a cord round it and a tassel on each corner.
   loft(cloth,[[1.24,.40,.36],[1.27,.60,.53],[1.33,.68,.60],[1.40,.665,.585],[1.45,.56,.49],[1.475,.30,.26],[1.462,0,0]],rose,{origin:o.clone(),rotation:q,segments:40,steps:2,flatten:.52,mask:(_a,y)=>[y<1.28?.7:1,0,0],pigment:(c,a,y)=>c.multiplyScalar(mix(.84,1.12,smooth(1.26,1.44,y))*(1+.05*Math.cos(a*8)))})
   const round=(w:number,d:number,h:number)=>Array.from({length:41},(_,i)=>{const a=i*TAU/40,e=(v:number)=>Math.sign(v)*Math.abs(v)**.52;return g(e(Math.sin(a))*w,h,e(Math.cos(a))*d)})
   piping(trim,round(.695,.612,1.345),.022,gilt,6,1)
   for(const s of [-1,1])for(const b of [-.55,.57]){const p=g(s*.62,1.33,b);loft(cloth,[[-.27,.045,.045],[-.10,.036,.036],[-.05,.042,.042],[0,.012,.012]],gilt,{origin:p.clone().add(new V(x.x*s*.05,0,x.z*s*.05)),segments:8,steps:1})}
   // The back: a frame that ends in a bow, silk in it, and his sign in brass.
   const lean=(h:number)=>-.60-.10*(h-1.4)/2,bow=(e:number)=>3.20+.30*(1-(e/.78)**2)
   for(let i=0;i<8;i++){const a=-.78+i*.195,b=a+.2;beam(g(a,bow(a),lean(3.2)),g(b,bow(b),lean(3.2)),.085,.10,vermilion)}
   beam(g(-.74,1.62,lean(1.62)),g(.74,1.62,lean(1.62)),.07,.07,vermilion)
   {const n=10,first=cloth.count,c=new T.Color()
      for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
         const e=mix(-.70,.70,i/n),h=mix(1.66,bow(e)-.06,j/n),puff=.075*Math.sin(Math.PI*i/n)*Math.sin(Math.PI*j/n)
         c.setHex(rose).multiplyScalar(mix(.80,1.10,noise(i*.6,j*.6))*(1-.2*Math.max(0,Math.abs(i/n-.5)*2-.8)))
         cloth.point(g(e,h,lean(h)+.05+puff),c,e,h,.95,0,0)
      }
      cloth.join(first,n,n)
      const back=cloth.count
      for(const [e,h] of [[-.72,1.6],[.72,1.6],[.72,3.24],[-.72,3.24]] as const)cloth.point(g(e,h,lean(h)-.05),c.setHex(wine),e,h,.8,0,0)
      cloth.quad(back+1,back,back+3,back+2)
   }
   // Buttons in a lozenge, and in the middle two cherries on one stem.
   for(let i=0;i<4;i++)for(let j=0;j<5;j++){const e=(i-1.5)*.36+(j%2?.18:0),h=1.84+j*.31;if(Math.abs(e)>.64||Math.hypot(e/.42,(h-2.44)/.52)<1)continue;oval(trim,g(e,h,lean(h)+.10+.05*Math.cos(e*1.8)),.024,.024,.016,gilt,{segments:8,steps:4})}
   const m=(a:number,h:number,d=0)=>g(a,2.42+h,lean(2.42)+.17+d)
   piping(trim,Array.from({length:41},(_,i)=>{const a=i*TAU/40;return m(Math.sin(a)*.40,Math.cos(a)*.50,-.02)}),.026,gilt,6,1)
   piping(trim,Array.from({length:41},(_,i)=>{const a=i*TAU/40;return m(Math.sin(a)*.35,Math.cos(a)*.445,-.02)}),.010,gilt,5,1)
   for(const s of [-1,1]){
      oval(trim,m(s*.155,-.16),.135,.135,.075,0xb93345,{segments:16,steps:10,rotation:q})
      oval(trim,m(s*.155-.045,-.10,.062),.030,.036,.014,0xf4a7a4,{segments:8,steps:4,rotation:q})
      piping(trim,[m(s*.150,-.05,.02),m(s*.13,.10,.02),m(s*.05,.25,.02),m(0,.30,.02)],.016,0x7f8f3c,6,5)
   }
   petal(trim,m(0,.29,.03),m(.24,.36,.05),x.clone().multiplyScalar(-.02).add(new V(0,.075,0)),0x8fa24a,z.clone().multiplyScalar(.02))
   // A crown over it all, carved out of the bow.
   for(let i=0;i<5;i++){const e=(i-2)*.15,h=bow(e)+.07,l=[.20,.27,.36,.27,.20][i],p=g(e,h,lean(3.3));petal(trim,p,p.clone().add(new V(x.x*(i-2)*.03,l,x.z*(i-2)*.03)),x.clone().multiplyScalar(.075),gilt,z.clone().multiplyScalar(.02));oval(trim,p.clone().add(new V(x.x*(i-2)*.03,l+.02,x.z*(i-2)*.03)),.030,.030,.030,i===2?0xb93345:gilt,{segments:9,steps:5})}
   // Blossoms have grown up one side of it.
   const r=rng(2207)
   for(let i=0;i<26;i++){const h=.4+2.9*Math.sqrt(i/26),side=-1,p=g(side*(.80+.05*Math.sin(i*2.3)),h,-.55-.10*h/3+r(-.10,.16)),d=x.clone().multiplyScalar(side).add(new V(r(-.4,.4),r(.1,.7),r(-.4,.4))).normalize(),a=new V().crossVectors(up,d).normalize();blossom(bloom,p,a,new V().crossVectors(d,a),r(.07,.13),[0xf6b9c0,0xffdcd6,0xe98fa0][i%3])}
}
// A cord on low red posts. A tassel hangs wherever it is tied.
function cordon(k:Kit){
   const {wood,trim,cords,cloth}=k,r=rng(1207)
   for(const line of paling){
      const steps=Math.max(1,Math.round((line.length-1)/2)),marks=Array.from({length:steps+1},(_,i)=>Math.round(i*(line.length-1)/steps)),posts=marks.map(i=>{const [x,n]=line[i];return at(x,n,cap(court,x,n))})
      posts.forEach((p,i)=>{
         const end=i===0||i===posts.length-1,h=end?1.12:.98
         wood.beam(p.clone().setY(p.y-.35),p.clone().add(new V(r(-.02,.02),h,r(-.02,.02))),end?.085:.066,end?.085:.066,end?vermilion:rust,r(0,1),.9)
         oval(trim,p.clone().setY(p.y+h+.05),end?.085:.066,end?.095:.072,end?.085:.066,gilt,{segments:12,steps:7})
         piping(cords,Array.from({length:19},(_,j)=>new V(Math.sin(j*.8)*.088,.76+j*.0085,Math.cos(j*.8)*.088).add(p)),.020,cord,5,1)
         loft(cloth,[[-.30,.045,.045],[-.09,.034,.034],[-.05,.042,.042],[0,.010,.010]],i%2?rose:cream,{origin:p.clone().add(new V((ball.x-p.x)*.012,.76,(-ball.n-p.z)*.012)),segments:8,steps:1})
      })
      for(let i=0;i+1<posts.length;i++){
         const a=posts[i],b=posts[i+1],l=a.distanceTo(b),drop=.055*l
         for(const s of [0,1])piping(cords,Array.from({length:22},(_,j)=>{const f=j/21,w=j*.9+s*Math.PI;return a.clone().lerp(b,f).add(new V(Math.sin(w)*.017,.82-4*drop*f*(1-f)+Math.cos(w)*.017,Math.cos(w)*.012))}),.021,s?cord:0xc08b62,5,1)
      }
   }
}
// Round the brink: a bent pole each, with a lantern that hangs over the floor.
function brink(k:Kit){
   const {wood,trim,metal,paper}=k
   for(const [i,o] of brinkLights.entries()){
      const p=at(o.x,o.n,o.y),d=new V(ball.x-o.x,0,-(ball.n-o.n)).normalize(),q=(out:number,h:number)=>p.clone().addScaledVector(d,out).add(new V(0,h,0))
      wood.beam(q(0,-.4),q(.03,1.35),.062,.062,oak,0,.95)
      for(const [a,b] of [[[.03,1.30],[.05,1.92]],[[.05,1.88],[.17,2.24]],[[.17,2.21],[.42,2.34]],[[.40,2.34],[.68,2.27]]] as const)wood.beam(q(a[0],a[1]),q(b[0],b[1]),.048,.048,umber,0,.94)
      wood.lash(q(.03,1.26),.075,.015,3)
      oval(trim,q(.70,2.26),.05,.05,.05,gilt,{segments:9,steps:5})
      lantern(metal,paper,q(.61,1.70),.60,.10,i*.7)
   }
}
// The red fence on both sides of the gate: two rails, posts, and a lattice.
function wings(k:Kit){
   const {wood,trim}=k
   for(const [a,b] of fences){
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]),on=(f:number,h:number)=>{const x=mix(a[0],b[0],f),n=mix(a[1],b[1],f),y=cap(forecourt,x,n);return at(x,n,(Number.isFinite(y)?y:forecourt.y)+h)},many=Math.max(2,Math.round(l/.24))
      for(const f of [0,.5,1]){wood.beam(on(f,-.4),on(f,fenceTop+.04),.082,.082,vermilion,0,1);oval(trim,on(f,fenceTop+.12),.085,.085,.085,gilt,{segments:12,steps:7})}
      wood.beam(on(0,fenceTop-.12),on(1,fenceTop-.12),.05,.06,vermilion,0,1);wood.beam(on(0,.30),on(1,.30),.045,.055,vermilion,0,1)
      for(let i=1;i<many;i++)wood.beam(on(i/many,.28),on(i/many,fenceTop-.14),.022,.022,rust,0,1)
      wood.beam(on(0,.68),on(1,.68),.022,.03,rust,0,1)
   }
}
export function courtyard(u:Fields,shades?:Shades){
   const root=new T.Group(),k:Kit={wood:new Carpenter(6107,8),stone:new Carpenter(6108,8),trim:new Draft(),metal:new Draft(),paper:new Draft(),cloth:new Draft(),cords:new Draft(),bloom:new Draft()}
   root.name='King’s court'
   chair(k);cordon(k);brink(k);wings(k)
   // A shoe of brass, in which the parasol stands.
   loft(k.trim,[[-.05,.50,.50],[.035,.49,.49],[.05,.44,.44],[.06,.35,.35],[.15,.30,.30],[.20,.27,.27],[.19,.21,.21],[-.02,.20,.20]],gilt,{origin:at(ball.x,ball.n,ball.y),segments:32,steps:2,deform:(p,a,y)=>{const e=1+.03*Math.cos(a*10)*smooth(.13,.02,y);p.x*=e;p.z*=e}})
   root.add(k.wood.mesh(joinery(u,sheer),'Court timber'),k.stone.mesh(celPaint(u,sheer+'vec3 g=brush(P.xz*.9+P.y*.7),h=brush(P.xy*.21+P.z*.33);base*=.76+.40*g.r+.16*h.b;base=mix(base,dye(vec3(.47,.50,.32))*(.7+.5*g.g),smoothstep(.55,.85,h.r+.3*n.y)*.55);rim=.15;'),'Court stone'),
      k.trim.mesh(celPaint(u,sheer+'vec3 g=brush(P.xy*.8+P.z*.6);base*=.88+.28*g.r;rim=.2;wrap=.10;'),'Court brass'),k.metal.mesh(celPaint(u,shy+'rim=.18;'),'Court lantern metal'),k.paper.mesh(glowing(u),'Court lanterns'),
      k.cloth.mesh(celPaint(u,sheer+'vec3 g=brush(P.xy*.7+P.z*.5);base*=.88+.26*g.r+.10*g.g;wrap=.16;rim=.22;spice=.2;'),'Court cloth'),
      k.cords.mesh(celPaint(u,shy+'rim=.13;wrap=.2;'),'Court cords'),
      k.bloom.mesh(celPaint(u,shy+'wrap=.42;rim=.18;add=base*vec3(.16,.10,.09)*mix(.4,1.,day);'),'Court blossoms'))
   for(const m of root.children as T.Mesh[]){m.userData.viewDistance=170;if(['Court lantern metal','Court lanterns','Court cords','Court blossoms'].includes(m.name))m.userData.noShade=true}
   shades?.register(root,STILL)
   return root
}
