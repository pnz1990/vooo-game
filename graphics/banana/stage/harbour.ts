import * as T from 'three'
import {V,TAU,clamp,fbm,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import type {Fields} from '../../src/render/field'
import {material} from '../../src/render/surface'
import type {Paints} from '../../src/render/factory'
import {Smith,at,brass,brick,dark,iron,ink,plank,steel,stone} from './smith'
import {quoins} from '../../src/environment/decks'
import {voussoirs} from '../../src/environment/walls'
import {brambles,seated} from '../../src/environment/shrubs'
import {stand,type Instance} from '../../src/environment/instances'
import {leaves} from '../../src/art/foliage'
import {ranges} from '../../src/world/ranges'
import {hillAt} from './hill'
import {mast} from './plan'
import {tower} from './tower'

// What lies round the factory: the sea, a coast in the haze, the banana hill
// it was built against, its chimneys, and the ship that has been waiting for
// a cargo for a very long time.
const landPaint=/*glsl*/`
   vec4 slow=texture(randomField,P.xz*.011),quick=texture(randomField,P.xz*.071),fine=texture(randomField,P.xz*.43);
   vec3 stroke=brush(P.xz*.09+slow.gb*.1)*detail;
   float steep=1.-smoothstep(.52,.80,n.y+.2*(quick.g-.5));
   // The meadow of the first island, seen from further away.
   vec2 plane=P.xz+vec2(.449,.286)*P.y;
   vec4 paint=texture(randomField,plane*.089+vec2(.475,.21)),pattern=texture(randomField,plane*.021);
   // From across the yard its strokes run together, and what is left are broad
   // sweeps of light and shade.
   float off=smoothstep(26.,120.,length(P-cameraPosition));
   vec4 broad=texture(randomField,plane*.0083+vec2(.31,.67));
   vec3 grass=turf(mix(paint,vec4(.5),.72*off),mix(pattern,broad,.62*off),brush(plane*vec2(.214,.291)+.074*(pattern.gb-.5))*detail*mix(1.,.30,off),-.10+.16*(n.y-.72)*off);
   vec4 run=texture(randomField,vec2(P.x*.07+P.z*.05,P.y*.031));
   // Buttresses stand in the rock, with dark clefts between them, and ledges
   // run round it. What is far away has the large ones only.
   vec2 foot_=P.xz+vec2(.16,-.12)*P.y+(slow.gb-.5)*9.;
   float nearby=smoothstep(150.,40.,length(P-cameraPosition)),e=1.3;
   #define RIB(q) (1.-abs(2.*texture(randomField,(q)*.021).r-1.)+nearby*.42*(1.-abs(2.*texture(randomField,(q)*.083).g-1.)))
   float rib=RIB(foot_),ledge=texture(randomField,vec2(P.y*.043+slow.r*.35,slow.g*.4+P.x*.002)).g;
   vec2 lean=vec2(RIB(foot_+vec2(e,0.)),RIB(foot_+vec2(0.,e)))-rib;
   n=normalize(n+steep*vec3(-lean.x*2.6,(ledge-.5)*.9,-lean.y*2.6));
   float cleft=smoothstep(.42,.86,rib);
   vec3 cliff=mix(vec3(.262,.218,.248),vec3(.66,.545,.44),sat(run.r*.7+.4*stroke.x-.16+.2*fine.g+.34*cleft+.5*(ledge-.5)));
   cliff=mix(cliff,vec3(.33,.36,.19),.55*smoothstep(.54,.72,ledge+.25*(quick.r-.5))*cleft);
   base=dye(mix(grass,cliff,steep));
   base=mix(base,dye(vec3(.24,.24,.22)),smoothstep(2.4,.2,P.y+quick.r*1.4)*.7);
   // Under water it is sand, with ripples in it and weed in the hollows.
   float under=smoothstep(.5,-.7,P.y+quick.r*.8),weed=smoothstep(.53,.68,quick.b*.6+slow.g*.4+.12*fine.r);
   vec3 sand_=vec3(.72,.62,.40)*(.80+.34*quick.g+.16*sin(dot(P.xz,vec2(.9,2.3))+7.*quick.r+4.*slow.b));
   base=mix(base,mix(sand_,vec3(.10,.20,.11)*(.6+.9*fine.g),weed*.85),under);
   n=normalize(n+vec3(quick.g-.5,0.,quick.b-.5)*.35*detail+vec3(fine.g-.5,0.,fine.b-.5)*.2*detail);
   ao=A.x*mix(1.,.62+.38*cleft,steep);rough=.95;rim=.12;
`
function land(){
   const d=new Draft(),nx=96,nz=92,c=new T.Color(1,1,1),p=new V(),{x0,x1,n0,n1,wall:W}=tower
   // The tower has been let into the slope: the grid meets its walls halfway.
   const lines=(a:number,b:number,k:number,...at:number[])=>{const l=Array.from({length:k+1},(_,i)=>mix(a,b,i/k));for(const v of at){let m=0;l.forEach((o,i)=>{if(Math.abs(o-v)<Math.abs(l[m]-v))m=i});l[m]=v}return l}
   const xs=lines(-190,230,nx,x0-W/2,x1+W/2,-14,128),ns=lines(-230,136,nz,n0-W/2,n1+W/2,32.3)
   // The harbour is shallow by the quay and falls away where the ships lie.
   const yard=(x:number,n:number)=>n>31&&x>-15&&x<129
   const bed=(x:number,n:number)=>{const h=yard(x,n)?-2.7-.9*fbm(x*.05,n*.05)-4.5*smooth(40,78,n):hillAt(x,n),edge=Math.max(smooth(84,132,n),smooth(-118,-186,x),smooth(158,226,x));return h<0?h-24*edge:h}
   for(const n of ns)for(const x of xs)d.point(p.set(x,bed(x,n),-n),c,x,n)
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const mx=(xs[i]+xs[i+1])/2,mn=(ns[j]+ns[j+1])/2
      if(mx>2&&mx<110&&Math.abs(mn)<26||mx>x0-W&&mx<x1+W&&mn>n0-W&&mn<n1+W||!yard(mx,mn)&&hillAt(mx,mn)<-14)continue
      const a=j*(nx+1)+i;d.quad(a,a+1,a+nx+2,a+nx+1)
   }
   return d
}
// The mountains of the main land on the horizon. In the north, where the ships
// come from, the sea is open.
const teeth=[[-180,.09],[-160,.15],[-141,.08],[-122,.19],[-108,.10],[-94,.17],[-80,.07],[-66,.14],[-52,.20],[-41,.11],[-30,.13],[-20,.05],[-12,-.03],[2,-.06],[14,-.03],[24,.06],[35,.15],[44,.09],[58,.21],[70,.10],[84,.13],[99,.05],[116,.16],[131,.09],[150,.18],[166,.07],[180,.09]]
// Headlands out in the haze, and one with a lighthouse on it.
function coast(){
   const d=new Draft(),r=rng(77),c=new T.Color(1,1,1),woods:V[]=[],shrubs:V[]=[]
   // Before the foot of a rock the ground is shallow for a few steps, and there
   // the sea turns green and breaks. Two rows of points, from the deep to the foot.
   const shelf=(a:number,foot:(g:number)=>V,x:number,n:number,wide:number)=>{
      for(const [out,y] of [[1,-9],[.42,-1.9]] as const)for(let i=0;i<=a;i++){
         const g=i/a*TAU,o=foot(g),X=o.x-x,Z=o.z+n,l=Math.hypot(X,Z),k=1+wide*out*(.75+.5*Math.abs(fbm(X*.06+x,Z*.06)))/l
         d.point(new V(x+X*k,y,-n+Z*k),c,i,y)
      }
   }
   // A cliff out of the sea, here high and there down to a beach, and on it green
   // hills. They are made from noise on the map and not round the circle: all
   // spokes meet at the same height.
   const heap=(x:number,n:number,w:number,l:number,h:number,seed:number)=>{
      const big=w>20,a=big?176:34,b=big?26:11,first=d.count
      const spot=(g:number,f:number)=>{
         const cos=Math.cos(g),sin=Math.sin(g),edge=1+.30*fbm(cos*1.3+seed,sin*1.3)+.10*fbm(cos*4+seed,sin*4)-(big?.17:.26)*Math.abs(fbm(cos*6+seed,sin*6,3))*(1-.6*f)-(big?.085:0)*Math.abs(fbm(cos*19+seed,sin*19,2))*(1-f),wall=clamp(.36+.62*fbm(cos*1.6+seed*2.3,sin*1.6),.05,.62)
         const up=clamp(f/.26,0,1),in_=clamp((f-.26)/.74,0,1),s=(1-.13*up-.87*Math.pow(in_,.86))*edge,X=cos*w*s,Z=sin*l*s,k=2.4/Math.max(w,l)
         const ledge=.10*Math.sin(up*9+3*fbm(cos*3+seed,sin*3))*up*(1-up)*4,dome=Math.pow(Math.sin(Math.min(1,in_*1.04)*Math.PI/2),1.15)
         const hills=.72+.62*fbm(X*k+seed,Z*k)+.24*Math.abs(fbm(X*k*2.6+seed,Z*k*2.6+9))
         return new V(x+X,-.75+.75*Math.min(1,up*4)+h*(wall*(Math.pow(up,1.25)+ledge)+(1-wall*.5)*dome*hills),-n+Z)
      }
      shelf(a,g=>spot(g,0),x,n,big?5+w*.07:4)
      for(let j=0;j<=b;j++)for(let i=0;i<=a;i++)d.point(spot(i/a*TAU,j/b),c,i,j)
      d.join(first,a,b+2,true)
      // What grows there tells how large it is and how far away.
      if(big)for(let i=0;i<w*5;i++){
         const g=r(0,TAU),f=r(.31,.97),o=spot(g,f),e=spot(g,f+.02),run=Math.hypot(e.x-o.x,e.z-o.z)
         if(o.y>4&&Math.abs(e.y-o.y)<run*.85&&fbm(o.x*.045+seed,o.z*.045)>-.04)woods.push(o)
      }
   }
   heap(-190,250,90,60,46,3);heap(-90,430,70,44,30,8);heap(170,520,150,50,54,14);heap(330,300,90,80,62,21);heap(40,640,60,30,22,30);heap(250,130,37,27,21,23);heap(-300,60,80,100,58,52)
   // What the waves have left of a headland: pillars that stand together, worn
   // thin at the foot, cleft from top to bottom, and with a piece of the old
   // meadow on their heads.
   const pillar=(x:number,n:number,w:number,h:number,seed:number)=>{
      const a=72,first=d.count,lean=new V(fbm(seed,3)*w*.7,0,fbm(3,seed)*w*.7)
      const rows:[number,number][]=[[1.06,-.03],[.97,.03],[.90,.075],[.93,.14],[.97,.24],[.93,.36],[.95,.45],[.89,.56],[.91,.66],[.86,.76],[.88,.83],[.84,.88],[.74,.925],[.56,.955],[.30,.98],[0,.985]]
      const spot=(g:number,j:number)=>{
         const [s,k]=rows[j],cos=Math.cos(g),sin=Math.sin(g),wall=1-smooth(.86,.97,k)
         const cleft=Math.abs(fbm(cos*2.1+seed,sin*2.1+k*.35,3)),rib=Math.abs(fbm(cos*6.3+seed,sin*6.3+k*.8,2)),step=.05*fbm(cos*2+k*9,sin*2+seed)
         const e=s*(1+.26*fbm(cos*1.1+seed*3,sin*1.1)+wall*(step-.34*cleft-.15*rib+.10)),up=h*k*(1+.10*fbm(cos*1.4+seed,sin*1.4)*smooth(.3,.9,k))
         return new V(x+cos*w*e+lean.x*k,j?up:-.75,-n+sin*w*e*.86+lean.z*k)
      }
      shelf(a,g=>spot(g,0),x,n,4.5)
      for(let j=0;j<rows.length;j++)for(let i=0;i<=a;i++)d.point(spot(i/a*TAU,j),c,i,j)
      d.join(first,a,rows.length+1,true)
      const heads=Math.round(w*w*.075);for(let i=0;i<heads;i++){const g=r(0,TAU),j=12+Math.floor(r(0,3.99));shrubs.push(spot(g,j));if(w>6.5&&i<w*.5)woods.push(spot(g+.7,13+Math.floor(r(0,2.99))))}
   }
   for(const [i,[g,q,w,h]] of ([[-1.02,205,9,21],[-.46,262,12,30],[-.12,178,7.5,17],[.30,236,10,25],[.74,196,8.5,23],[1.12,268,11,27]] as const).entries()){
      const x=56+Math.sin(g)*q,n=Math.cos(g)*q+20
      pillar(x,n,w,h,60+i*7)
      for(let k=0;k<1+i%2;k++){const t=r(0,TAU),l=w*r(1.75,2.3);pillar(x+Math.cos(t)*l,n+Math.sin(t)*l,w*r(.42,.6),h*r(.34,.66),130+i*9+k*4)}
   }
   return {land:d,woods,shrubs}
}
export class Harbour{
   readonly root=new T.Group()
   readonly ship=new T.Group()
   readonly stacks=[[18,-46,82],[84,-50,90],[106,-46,78]] as const
   constructor(u:Fields,paint:Paints){
      const ground=material(u,landPaint)
      const hill=land().mesh(ground,'Banana hill'),{land:out,woods,shrubs}=coast(),far=out.mesh(ground,'Coast');far.userData.noShade=true
      this.root.add(hill,far,ranges(u,{teeth,calm:a=>clamp(Math.abs(a+.02)*6-.5,0,1),layers:[{away:905,tall:1,level:.93,lift:.002},{away:640,tall:.62,level:.70,lift:-.016}]}))
      this.chimneys(paint);this.freighter(paint);this.grove(u,woods,shrubs)
   }
   private chimneys(paint:Paints){
      const b=new Smith(61),s=new Smith(62),w=new Smith(63)
      for(const [x,n,top] of this.stacks){
         // Eight sides below, with a skirt of stone, and round above.
         b.lathe(x,n,[[5.9,0],[5.9,8],[5.7,8.6],[5.7,21.6]],brick,8);s.lathe(x,n,[[5.74,21.4],[6.2,21.9],[6.2,22.7],[5.3,23.6],[4.4,24.4],[3.95,24.6]],stone,8);s.lathe(x,n,[[5.94,7.6],[6.2,7.9],[6.2,8.4],[5.74,8.9]],stone,8)
         const ring:[number,number][]=[[3.9,24],[3.75,34],[3.3,52],[2.9,top-6],[2.8,top-4]];b.lathe(x,n,[...ring,[3.3,top-3.4],[3.3,top-1.6],[2.9,top-1.2],[2.9,top],[2.2,top],[2.1,top-3]],brick,20)
         for(let i=0;i<8;i++){const y=28+i*(top-36)/7,r=mix(3.85,2.85,(y-24)/(top-28));s.lathe(x,n,[[r,y-.16],[r+.12,y-.14],[r+.12,y+.14],[r,y+.16]],iron,20)}
         s.ladder(at(x+.2,n+4.4,24),at(x+.2,n+3.2,top-3),new V(1,0,0))
      }
      // Sheds round about, so the hall does not stand alone.
      for(const [x0,x1,n0,n1,h] of [[-34,-8,-28,-6,26],[-30,-12,6,24,20],[118,142,-26,-4,24],[122,150,2,22,19]] as const){
         b.box(x0,x1,n0,n1,2,h,brick,{skip:'b'});for(const [sx,sn] of [[1,1],[1,-1],[-1,1],[-1,-1]] as const)quoins(w,sx>0?x1:x0,sn>0?n1:n0,Math.max(4,h-13),h,sx,sn,[0xc9b792,0xbda883,0xb79f7c],{size:.9,every:.9,out:.14})
         w.box(x0-.2,x1+.2,n0-.2,n1+.2,h-.45,h+.1,0xc4ab80,{soft:.14});for(const n of [n0-.03,n1+.03])for(let i=0;i<4;i++){const x=x0+(x1-x0)*(i+.5)/4,q=(x1-x0)*.07;w.box(x-q-.25,x+q+.25,n-.14,n+.14,h-6.6,h-6.1,stone,{soft:.1});voussoirs(w,at(x,n,h-3.2),new V(1,0,0),new V(0,0,n<0===(n===n0-.03)?1:-1),q,q*.8,[0xc9b792,0xbda883],{many:7,thick:.4,deep:.3});s.box(x-q,x+q,n-.05,n+.05,h-6.1,h-3.1,0x1c262b)}
const m=(n0+n1)/2,q=at(x0-.8,m,h+5.4),e=at(x1+.8,m,h+5.4)
         for(const n of [n0-1,n1+1]){const k=s.count,t=ink(0x5f6a66);for(const p of [at(x0-.8,n,h-.4),at(x1+.8,n,h-.4),e,q])s.point(p,t,p.x,p.y,1,0,0);s.quad(k,k+1,k+2,k+3)}
         for(const x of [x0,x1]){const k=b.count,t=ink(brick);for(const p of [at(x,n0,h),at(x,n1,h),at(x,m,h+5)])b.point(p,t,p.z,p.y,1,0,0);b.triangle(k,k+1,k+2)}
      }
      this.root.add(b.mesh(paint.brick,'Chimneys'),s.mesh(paint.iron,'Chimney iron'),w.mesh(paint.slab,'Chimney stone'))
   }
   // A steamer with one tall mast. x across, z along, the bow to the north.
   private freighter(paint:Paints){
      const hull=new Smith(71),wood=new Smith(72),s=new Smith(73),g=this.ship,L=34,steps=[0,.004,.014,.03,.052,.082,.12,...Array.from({length:24},(_,i)=>.12+.88*(i+1)/24)],rows=steps.length-1,sides=12
      // Round behind, as if one had cut a barrel in half.
      const stern=(f:number)=>f<.12?Math.sqrt(1-(1-f/.12)**2):1
      const beam=(f:number)=>stern(f)*4.7*Math.pow(clamp(1-Math.pow(Math.abs(f*2-.9),2.6)*(f>.45?.92:.42)),.62),deckY=(f:number)=>4.6+2.7*Math.pow(Math.abs(f*2-.86),2.4)*(f>.43?1:.55)
      const z=(f:number)=>-(f-.5)*L,p=new V()
      for(const side of [-1,1]){
         const first=hull.count
         for(let j=0;j<=rows;j++)for(let i=0;i<=sides;i++){
            const f=steps[j],k=i/sides,w=beam(f),y=mix(-2.4,deckY(f)+.8,k),flare=Math.pow(k,f<.2?mix(.95,.45,f/.2):.45)*(f>.7?mix(1,.72+.34*k,(f-.7)/.3):1)
            hull.point(p.set(side*w*flare,y,z(f)-(f>.8?(k-.5)*3*(f-.8)/.2:0)+(f<.12?(k-.6)*2.6*(1-f/.12):0)),ink(y<.7?0x8f3f2c:y<deckY(f)-.4?0x2f6468:0xe6d2a4),f*L,y,.7+.3*k,0,0)
         }
         hull.join(first,sides,rows,side<0)
      }
      const first=wood.count
      for(let j=0;j<=rows;j++)for(const side of [-1,1]){const f=steps[j];wood.point(p.set(side*beam(f)*.99,deckY(f)-.1,z(f)+(f<.12?.8*(1-f/.12):0)),ink(0xa9824f),side*beam(f),f*L,1,5,L/2)}
      for(let j=0;j<rows;j++)wood.quad(first+2*j,first+2*j+1,first+2*j+3,first+2*j+2)
      // A rail along the top of the hull, a rubbing strake below it, and round
      // windows, each with a ring of brass.
      for(const side of [-1,1]){
         const edge=(up_:number,out:number)=>steps.filter((_,i)=>i%2===0||i>rows-3).map(f=>new V(side*(beam(f)*(f>.7?mix(1,1.06,(f-.7)/.3):1)+out),deckY(f)+up_,z(f)-(f>.8?1.5*(f-.8)/.2:0)+(f<.12?1.04*(1-f/.12):0)))
         wood.tube(edge(.84,-.02),.10,0x9a6a3c,{turn:.6,sides:7,steps:2});wood.tube(edge(-.38,.03),.085,0xcaa56a,{turn:.6,sides:6,steps:2})
         for(let i=0;i<7;i++){const f=.18+i*.095,w=beam(f),k=(deckY(f)-1.15+2.4)/(deckY(f)+.8+2.4),x=side*w*Math.pow(k,.45),q=new V(x-side*.04,deckY(f)-1.15,z(f)),o=new V(side,-.12,0).normalize();s.drum(q,q.clone().addScaledVector(o,.12),.30,brass,{sides:16});s.drum(q,q.clone().addScaledVector(o,.14),.21,0x18262b,{sides:14})}
      }
      const box=(d:Smith,x:number,y:number,k:number,w:number,h:number,l:number,c:number)=>d.solid(new V(x,y+h/2,k),new V(1,0,0),new V(0,1,0),new V(0,0,1),w/2,h/2,l/2,c)
      // Wheelhouse, funnel, hatches, and the first bananas anybody has seen.
      box(wood,0,4.6,9.6,5.6,2.6,5,0xcdb98d);box(wood,0,7.2,9,4.4,2.2,3.4,0x8c5f3a);box(wood,0,9.4,9,5,.2,4.1,0x3b5a55)
      for(const x of [-1.5,-.5,.5,1.5])box(s,x,7.9,7.25,.7,.9,.08,0x1d2a2e)
      s.lathe(0,-12.4,[[.95,6.8],[.95,12.4],[1.08,12.5],[1.08,12.9],[.8,12.9]],0xd4a03a,16);s.lathe(0,-12.4,[[.97,10.6],[.98,11.6]],0x6b3a2c,16)
      box(wood,0,4.4,1,4.6,.7,4.4,plank);box(wood,0,4.5,-6.4,4,.7,3.8,plank)
      const r=rng(5)
      for(let i=0;i<20;i++){const c=new V(r(-1.7,1.7),5.35+r(0,.3),-6.4+r(-1.5,1.5));for(let k=0;k<5;k++){const a=k*.42-.84,t=r(0,TAU);s.tube([c.clone(),c.clone().add(new V(Math.cos(t+a)*.22,.18,Math.sin(t+a)*.22)),c.clone().add(new V(Math.cos(t+a)*.42,.10,Math.sin(t+a)*.42))],.065,0xe9b52c,{turn:.1,sides:5,caps:true})}}
      // The mast stands where the plan says it does.
      g.position.set(mast.x,0,-62)
      const foot=new V(0,4.4,-mast.n-g.position.z),top=mast.y+3.2
      wood.drum(foot.clone().setX(0),foot.clone().setY(top),.3,0x8a6238,{sides:12,top:.17});for(const [y,w] of [[19.4,5.2],[12.6,6.6]] as const)wood.drum(new V(-w,y,foot.z),new V(w,y,foot.z),.13,0x8a6238,{sides:8})
      for(const [y,w] of [[19.4,5],[12.6,6.4]] as const)hull.tube([-1,-.5,0,.5,1].map(k=>new V(k*w,y-.22-.1*(1-k*k),foot.z+.12)),.34,0xe3d3ab,{turn:.6,sides:8,caps:true})
      const n=mast.y
      wood.lathe(0,-foot.z,[[.4,n-.9],[.95,n-.35],[1.05,n]],0x7a5230,14);wood.lathe(0,-foot.z,[[1.05,n-.02],[0,n]],0xa9824f,14);wood.lathe(0,-foot.z,[[1.12,n],[1.18,n+.62],[1.10,n+.62],[1.04,n]],0x7a5230,14)
      for(const [x,k] of [[-4.4,4],[4.4,4],[-4.4,-4],[4.4,-4],[0,-15.4],[0,8.4]] as const)s.tube([new V(x,x?5.4:7.6,foot.z+k*(x?.8:1)),new V(x*.05,n-1,foot.z)],.035,dark,{sides:4})
      s.tube([new V(0,top,foot.z),new V(0,top+.9,foot.z)],.03,brass,{sides:4});const f=hull.count;for(const [y,k] of [[top+.85,0],[top+.62,1.5],[top+.3,0]] as const)hull.point(p.set(0,y,foot.z+k),ink(0xd9a834),0,0);hull.triangle(f,f+1,f+2)
      g.add(hull.mesh(paint.board,'Hull'),wood.mesh(paint.board,'Ship timber'),s.mesh(paint.iron,'Rigging'))
      g.name='The Sunday Banana'
      this.root.add(g)
      void stone;void steel
   }
   // Banana plants: a stem of wrapped leaves, great blades that bend under their
   // own weight, torn along the ribs by the wind, and a bunch in the middle.
   private grove(u:Fields,woods:readonly V[],shrubs:readonly V[]){
      const r0=rng(12)
      const plant=(blades:number,n:number,across:number,sides:number,fruit:boolean)=>{
         const d=new Draft(),r=rng(12),p=new V(),green=new T.Color(0x4f8433),pale=new T.Color(0x9fb14a),c=new T.Color(),stem=d.count
         for(let j=0;j<=4;j++)for(let i=0;i<=sides;i++){const g=i/sides*TAU,f=j/4,w=mix(.27,.12,Math.pow(f,.7));d.point(p.set(Math.cos(g)*w,f*2.75,Math.sin(g)*w),c.set(0x93804c).lerp(green,f*.85),i,f,.6+.4*f,0,0)}
         d.join(stem,sides,4,true)
         for(let k=0;k<blades;k++){
            // The young ones stand up, the old ones hang.
            const old=((k*5)%blades)/(blades-1),g=k*2.4+r(-.2,.2),long=mix(2.3,3.1,old)*r(.94,1.06),high=mix(2.15,.55,old),sag=mix(.55,2.0,old),side=new V(-Math.sin(g),0,Math.cos(g)),out=new V(Math.cos(g),0,Math.sin(g)),first=d.count
            for(let j=0;j<=n;j++)for(let q=0;q<=across;q++){
               const f=j/n,s=q/across*2-1,w=.56*Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(f*.94+.03,.74))),.72)
               const reach=long*(f-.24*old*f*f),y=2.6+high*Math.sin(f*2.1)-sag*f*f*f
               p.set(0,0,0).addScaledVector(out,reach).addScaledVector(side,s*w).setY(y-Math.abs(s)*w*mix(.20,.62,old*f))
               d.point(p,c.copy(green).lerp(pale,.10+.42*f*old+.10*(k%3)),s,f,.60+.40*f,f,1)
            }
            d.join(first,across,n)
         }
         if(fruit){
            // It hangs from a bent stalk, with the purple bud at the end.
            const g=.9,out=new V(Math.cos(g),0,Math.sin(g)),knot=(f:number)=>new V(0,2.75-1.25*f*f,0).addScaledVector(out,.95*Math.sin(f*1.5))
            sweep(d,[ring(knot(0),.05),ring(knot(.5),.045),ring(knot(1),.035),ring(knot(1).add(new V(0,-.30,0)),.03)],new T.Color(0x7c8a3e),{sides:5,divisions:5})
            sweep(d,[ring(knot(.52),.08),ring(knot(.66),.27),ring(knot(.84),.30),ring(knot(1),.20)],new T.Color(0xe2b93a),{sides:7,divisions:5})
            sweep(d,[ring(knot(1).add(new V(0,-.26,0)),.03),ring(knot(1).add(new V(0,-.40,0)),.12),ring(knot(1).add(new V(0,-.62,0)),.02)],new T.Color(0x7a2f4c),{sides:6,divisions:4})
         }
         return d.geometry()
      }
      const geo=plant(9,9,4,8,true),far=plant(7,4,2,5,false),mat=material(u,`
         vec4 a=texture(randomField,P.xz*.3+P.y*.2);
         if(A.z>.5){
            // A pale rib down the middle, folds that run out from it, and tears.
            float s=abs(patchUV.x),f=patchUV.y,run=f*17.-s*2.6,k=floor(run),dice=fract(sin(k*12.9+step(0.,patchUV.x)*7.7+floor(P.x*.21)*3.1)*437.5),cut=abs(fract(run)-.5);
            float far_=smoothstep(110.,45.,distance(cameraPosition,P));
            if(far_>0.&&dice>.42&&f>.12&&f<.95&&s>mix(.25,.75,fract(dice*5.3))&&cut>.5-.17*far_*(s-.1))discard;
            base*=.84+.24*sin(run*6.28)*.35*far_+.30*(a.g-.3);
            base=mix(base,vec3(.62,.66,.30),(1.-smoothstep(.03,.11,s))*.75);
            base=mix(base,vec3(.50,.36,.14),smoothstep(.80,1.,s)*smoothstep(.45,.62,a.b)*.7);
            thin=.85;
         }else base*=.78+.5*a.g;
         rim=.3;ao=A.x;n=normalize(n+vec3(0.,.5,0.));`)
      mat.vertexShader=mat.vertexShader.replace('P=(modelMatrix','transformed+=vec3(sin(t*.9+transformed.x),0.,cos(t*.8+transformed.z))*.06*mask.y*mask.y*(1.+wind);\n   P=(modelMatrix')
      const r=r0
      const spots:[number,number][]=[]
      for(let i=0;i<2600&&spots.length<340;i++){const x=r(-150,190),n=r(-150,30),y=hillAt(x,n);if(y<9||x>-16&&x<128&&n>-36||x>28&&x<72&&n>-84||fbm(x*.03+9,n*.03)<-.06||Math.hypot(x-139,n-4.5)<27||x>110&&x<122&&Math.abs(n-4.5)<9)continue;const e=Math.hypot(hillAt(x+1,n)-y,hillAt(x,n+1)-y);if(e<.75)spots.push([x,n])}
      const m=new T.InstancedMesh(geo,mat,spots.length),o=new T.Object3D()
      spots.forEach(([x,n],i)=>{const s=r(1.1,1.9);o.position.set(x,hillAt(x,n)-.15,-n);o.rotation.set(0,r(0,TAU),0);o.scale.set(s,s*r(.9,1.25),s);o.updateMatrix();m.setMatrixAt(i,o.matrix)})
      m.name='Banana plants';m.userData.viewDistance=360;m.userData.distant=far;m.userData.relativeRadius=.055;m.userData.noShade=true
      this.root.add(m)
      // On the islands out there only their heads are seen, in thick clumps.
      const w=new T.InstancedMesh(far,mat,woods.length)
      woods.forEach((p,i)=>{const s=r(1.15,2.3);o.position.copy(p);o.position.y-=.6;o.rotation.set(0,r(0,TAU),0);o.scale.set(s*1.25,s*r(.7,1.05),s*1.25);o.updateMatrix();w.setMatrixAt(i,o.matrix)})
      w.name='Woods on the coast';w.userData.noShade=true
      this.root.add(w)
      // Between the stems, and wherever the hill breaks off, grows what grows
      // on every other island too.
      const b=rng(4177),kinds=brambles(b),sets:Instance[][]=kinds.map(()=>[]),paint=leaves(u)
      const bush=(x:number,n:number,wide:number,bloom=.05)=>{
         const y=hillAt(x,n);if(y<9||x>-17&&x<129&&n>-37||x>26&&x<74&&n>-86||Math.hypot(x-139,n-4.5)<28||x>108&&x<124&&Math.abs(n-4.5)<10)return
         sets[Math.floor(b(0,2.99))].push(seated(b,x,y-.1,-n,wide,bloom))
      }
      for(const [x,n] of spots)for(let i=0;i<2;i++){const g=b(0,TAU),l=b(1.2,4.6);bush(x+Math.cos(g)*l,n+Math.sin(g)*l,b(.9,2.3))}
      for(let i=0;i<2100;i++){const x=b(-150,190),n=b(-150,30);if(fbm(x*.055+4,n*.055)>-.02)bush(x,n,b(1,3.1),.10)}
      for(const p of shrubs)sets[Math.floor(b(0,2.99))].push(seated(b,p.x,p.y-.2,p.z,b(1.1,2.2),.12))
      for(const [i,list] of sets.entries()){const m=stand(this.root,'Brambles '+i,kinds[i],paint.colour,list,420);m.customDepthMaterial=paint.cutout;m.userData.noShade=true}
   }
}
