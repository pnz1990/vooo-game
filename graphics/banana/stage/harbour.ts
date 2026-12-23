import * as T from 'three'
import {V,TAU,clamp,fbm,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {globals,type Fields} from '../../src/render/field'
import {penumbra} from '../../src/render/shadow'
import {material} from '../../src/render/surface'
import type {Paints} from '../render/paints'
import {Smith,at,brass,brick,dark,iron,ink,plank,steel,stone} from './smith'
import {banana,emblem} from './emblem'
import {eavesAt,mast} from './plan'

// What lies round the factory: the sea, a coast in the haze, the banana hill
// it was built against, its chimneys, and the ship that has been waiting for
// a cargo for a very long time.
const seaPaint=/*glsl*/`
   varying vec3 P;
   void main(){
      vec2 w=P.xz;
      float d=distance(cameraPosition,P),far=smoothstep(30.,420.,d);
      vec2 flow=vec2(.013,.007)*t;
      vec4 a=texture(randomField,w*.021+flow),b=texture(randomField,w*.0071-flow*.6),c=texture(randomField,w*vec2(.085,.13)+flow*2.1+a.gb*.05);
      vec3 v=normalize(P-cameraPosition),n=normalize(vec3((a.g-.5)*.9+(c.g-.5)*.7,1.7+3.*far,(a.b-.5)*.9+(c.b-.5)*.7));
      float fres=pow(1.-sat(-dot(v,n)),4.);
      vec3 r=reflect(v,n);r.y=abs(r.y);
      vec3 deep=mix(vec3(.018,.036,.075),mix(vec3(.035,.165,.205),vec3(.085,.12,.19),gold),day),shoal=mix(vec3(.03,.05,.09),mix(vec3(.10,.33,.32),vec3(.21,.22,.24),gold),day);
      // Shallow over the ledge the quay stands on.
      float ledge=1.-smoothstep(4.,22.,max(max(-6.-w.x,w.x-104.),max(-84.-w.y,w.y+30.))+9.*(b.r-.5));
      vec3 body=mix(deep,shoal,sat(.75*ledge+.5*(b.g-.42)));
      body*=.86+.5*(a.r-.5)*(1.-.6*far)+.3*smoothstep(.55,.62,c.r)*(1.-far);
      vec3 sky=horizonTint(normalize(vec3(r.x,r.y*.35,r.z)));
      float shade=shadeAt(P,vec3(0.,1.,0.));
      vec3 colour=mix(body*(.62+.5*shade),sky*.92,sat(.10+.80*fres));
      float glint=pow(sat(dot(r,normalize(sun+vec3(0.,.04,0.)))),mix(90.,320.,far));
      colour+=lightColour()*glint*mix(1.5,.7,far)*shade*smoothstep(.40,.60,c.r+.2*far);
      // Foam where the walls and piers stand in it.
      vec2 e=max(vec2(2.-w.x,w.x-44.),vec2(-42.-w.y,w.y+30.));
      float wall=max(e.x,e.y),yard_=max(max(8.-w.x,w.x-30.),max(-80.-w.y,w.y+46.));
      float edge=min(abs(max(wall,0.))+step(wall,0.)*9.,abs(max(yard_,0.))+step(yard_,0.)*9.);
      float foam=smoothstep(.52,.60,c.g+.30*exp(-edge*.9)-.06+.05*sin(t*.9+a.r*9.))*exp(-edge*.55);
      colour=mix(colour,mix(vec3(.12,.14,.22),vec3(.86,.90,.86),day),foam*.75);
      gl_FragColor=vec4(air(colour,P),0.);
   }`
const landPaint=/*glsl*/`
   vec4 slow=texture(randomField,P.xz*.011),quick=texture(randomField,P.xz*.071),fine=texture(randomField,P.xz*.43);
   vec3 stroke=brush(P.xz*.09+slow.gb*.1)*detail;
   float steep=1.-smoothstep(.52,.80,n.y+.2*(quick.g-.5)),tone=sat(.5+1.5*(slow.r-.5)+.9*(quick.g-.5)+.8*stroke.x);
   vec3 grass=mix(vec3(.17,.255,.115),vec3(.50,.52,.19),tone);
   vec4 run=texture(randomField,vec2(P.x*.07+P.z*.05,P.y*.031));
   vec3 cliff=mix(vec3(.30,.245,.235),vec3(.60,.50,.415),sat(run.r*1.2+.4*stroke.x-.1+.2*fine.g));
   base=dye(mix(grass,cliff,steep));
   base=mix(base,dye(vec3(.24,.24,.22)),smoothstep(2.4,.2,P.y+quick.r*1.4)*.7);
   n=normalize(n+vec3(quick.g-.5,0.,quick.b-.5)*.35*detail+vec3(fine.g-.5,0.,fine.b-.5)*.2*detail);
   ao=A.x;rough=.95;rim=.12;
`
// How high the ground is. The hall has been cut into the foot of the hill.
export function hillAt(x:number,n:number){
   const away=Math.max(0,-14-x,x-128),south=Math.max(0,-n-34)
   const shore=smooth(46,16,n+.25*Math.max(0,-x-40)),out=smooth(190,150,Math.hypot(x+10,n+60)*.72)
   const rise=smooth(0,46,away)*24*(x<56?1:.45)+smooth(2,64,south)*46+7*fbm(x*.018,n*.018)+2.4*fbm(x*.06,n*.06)
   const flat=smooth(2,16,Math.max(away*1.4,south))
   return mix(-6,mix(9.4,9.4+rise,flat),shore*out)-(n>22&&x>-14&&x<128?20*smooth(22,32,n):0)
}
function land(){
   const d=new Draft(),nx=92,nz=74,x0=-190,x1=210,n0=-230,n1=66,c=new T.Color(1,1,1),p=new V()
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=mix(x0,x1,i/nx),n=mix(n0,n1,j/nz);d.point(p.set(x,hillAt(x,n),-n),c,x,n)}
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const mx=mix(x0,x1,(i+.5)/nx),mn=mix(n0,n1,(j+.5)/nz)
      if(mx>2&&mx<110&&Math.abs(mn)<26||hillAt(mx,mn)<-4)continue
      const a=j*(nx+1)+i;d.quad(a,a+1,a+nx+2,a+nx+1)
   }
   return d
}
// Headlands out in the haze, and one with a lighthouse on it.
function coast(){
   const d=new Draft(),r=rng(77),c=new T.Color(1,1,1),p=new V()
   const heap=(x:number,n:number,w:number,l:number,h:number,seed:number)=>{
      const a=26,b=9,first=d.count
      for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){
         const g=i/a*TAU,f=j/b,q=1-f,s=Math.pow(q,.42)*(1+.22*fbm(Math.cos(g)*2+seed,Math.sin(g)*2+f*1.4))
         p.set(x+Math.cos(g)*w*s,-2+h*(1-Math.pow(q,1.7))*(1+.3*fbm(Math.cos(g)*1.7+seed*3,Math.sin(g)*1.7)*f)+2*Math.min(1,f*9),-n+Math.sin(g)*l*s);d.point(p,c,i,j)
      }
      d.join(first,a,b,true)
   }
   heap(-190,250,90,60,46,3);heap(-90,430,70,44,30,8);heap(170,520,150,50,54,14);heap(330,300,90,80,62,21);heap(40,640,60,30,22,30);heap(250,130,34,26,26,41);heap(-300,60,80,100,58,52)
   for(let i=0;i<7;i++){const g=r(-1.1,1.2),q=r(150,330);heap(56+Math.sin(g)*q,Math.cos(g)*q+20,r(4,10),r(4,9),r(8,24),60+i)}
   return d
}
export class Harbour{
   readonly root=new T.Group()
   readonly ship=new T.Group()
   readonly stacks=[[30,-46,82],[60,-50,90],[90,-46,78]] as const
   constructor(u:Fields,paint:Paints){
      const disc=new T.CircleGeometry(1780,72);disc.rotateX(-Math.PI/2)
      const sea=new T.Mesh(disc,new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',fragmentShader:globals+penumbra+seaPaint}))
      sea.position.set(56,0,-40);sea.name='Harbour water';sea.userData.noShade=true
      const ground=material(u,landPaint)
      const hill=land().mesh(ground,'Banana hill'),far=coast().mesh(ground,'Coast');far.userData.noShade=true
      this.root.add(sea,hill,far)
      this.chimneys(paint);this.freighter(paint);this.grove(u)
   }
   private chimneys(paint:Paints){
      const b=new Smith(61),s=new Smith(62)
      for(const [x,n,top] of this.stacks){
         b.box(x-5,x+5,n-5,n+5,0,24,brick,{skip:'b'})
         const ring:[number,number][]=[[3.9,24],[3.75,34],[3.3,52],[2.9,top-6],[2.8,top-4]];b.lathe(x,n,[...ring,[3.3,top-3.4],[3.3,top-1.6],[2.9,top-1.2],[2.9,top],[2.2,top],[2.1,top-3]],brick,20)
         for(let i=0;i<8;i++){const y=28+i*(top-36)/7,r=mix(3.85,2.85,(y-24)/(top-28));s.lathe(x,n,[[r,y-.16],[r+.12,y-.14],[r+.12,y+.14],[r,y+.16]],iron,20)}
         s.ladder(at(x+.2,n+4.4,24),at(x+.2,n+3.2,top-3),new V(1,0,0))
      }
      // Sheds round about, so the hall does not stand alone.
      for(const [x0,x1,n0,n1,h] of [[-34,-8,-28,-6,26],[-30,-12,6,24,20],[118,142,-26,-4,24],[122,150,2,22,19]] as const){
         b.box(x0,x1,n0,n1,2,h,brick,{skip:'b'});const m=(n0+n1)/2,q=at(x0-.8,m,h+5.4),e=at(x1+.8,m,h+5.4)
         for(const n of [n0-1,n1+1]){const k=s.count,t=ink(0x5f6a66);for(const p of [at(x0-.8,n,h-.4),at(x1+.8,n,h-.4),e,q])s.point(p,t,p.x,p.y,1,0,0);s.quad(k,k+1,k+2,k+3)}
         for(const x of [x0,x1]){const k=b.count,t=ink(brick);for(const p of [at(x,n0,h),at(x,n1,h),at(x,m,h+5)])b.point(p,t,p.z,p.y,1,0,0);b.triangle(k,k+1,k+2)}
      }
      // Two trestles on the roof, and what they carry.
      {const {x,n,y}=emblem;for(const k of [-7.4,0,7.4]){const foot=eavesAt(n)+.5,lift=y+(k?3.5:.1);for(const e of [-2.6,2.6]){s.beam(at(x+k,n+e,eavesAt(n+e)-.2),at(x+k,n+e*.34,lift),.34,.34,iron);s.beam(at(x+k-1.5,n+e,eavesAt(n+e)-.2),at(x+k,n+e*.34,lift),.2,.2,iron)}s.beam(at(x+k,n-2.2,foot+.9),at(x+k,n+2.2,foot+.9),.24,.24,iron)}
      s.beam(at(x-7.4,n,y-.1),at(x+7.4,n,y-.1),.3,.3,iron);const fruit=new Draft();banana(fruit);this.root.add(fruit.mesh(paint.iron,'The banana on the roof'))}
      this.root.add(b.mesh(paint.brick,'Chimneys'),s.mesh(paint.iron,'Chimney iron'))
   }
   // A steamer with one tall mast. x across, z along, the bow to the north.
   private freighter(paint:Paints){
      const hull=new Smith(71),wood=new Smith(72),s=new Smith(73),g=this.ship,L=34,rows=26,sides=12
      const beam=(f:number)=>4.7*Math.pow(clamp(1-Math.pow(Math.abs(f*2-.9),2.6)*(f>.45?.92:.42)),.62),deckY=(f:number)=>4.6+2.7*Math.pow(Math.abs(f*2-.86),2.4)*(f>.43?1:.55)
      const z=(f:number)=>-(f-.5)*L,p=new V()
      for(const side of [-1,1]){
         const first=hull.count
         for(let j=0;j<=rows;j++)for(let i=0;i<=sides;i++){
            const f=j/rows,k=i/sides,w=beam(f),y=mix(-2.4,deckY(f)+.8,k),flare=Math.pow(k,.45)*(f>.7?mix(1,.72+.34*k,(f-.7)/.3):1)
            hull.point(p.set(side*w*flare,y,z(f)-(f>.8?(k-.5)*3*(f-.8)/.2:0)),ink(y<.7?0x7d3a2c:y<deckY(f)-.4?0x2f5157:0xdcc79b),f*L,y,.7+.3*k,0,0)
         }
         hull.join(first,sides,rows,side<0)
      }
      const first=wood.count
      for(let j=0;j<=rows;j++)for(const side of [-1,1]){const f=j/rows;wood.point(p.set(side*beam(f)*.99,deckY(f)-.1,z(f)),ink(0xa9824f),side*beam(f),f*L,1,5,L/2)}
      for(let j=0;j<rows;j++)wood.quad(first+2*j,first+2*j+1,first+2*j+3,first+2*j+2)
      const box=(d:Smith,x:number,y:number,k:number,w:number,h:number,l:number,c:number)=>d.solid(new V(x,y+h/2,k),new V(1,0,0),new V(0,1,0),new V(0,0,1),w/2,h/2,l/2,c)
      // Wheelhouse, funnel, hatches, and the first bananas anybody has seen.
      box(wood,0,4.6,9.6,5.6,2.6,5,0xcdb98d);box(wood,0,7.2,9,4.4,2.2,3.4,0x8c5f3a);box(wood,0,9.4,9,5,.2,4.1,0x3b5a55)
      for(const x of [-1.5,-.5,.5,1.5])box(s,x,7.9,7.25,.7,.9,.08,0x1d2a2e)
      s.lathe(0,-12.4,[[.95,6.8],[.95,12.4],[1.08,12.5],[1.08,12.9],[.8,12.9]],0xd4a03a,16);s.lathe(0,-12.4,[[.97,10.6],[.98,11.6]],0x6b3a2c,16)
      box(wood,0,4.4,1,4.6,.7,4.4,plank);box(wood,0,4.5,-6.4,4,.7,3.8,plank)
      const r=rng(5)
      for(let i=0;i<20;i++){const c=new V(r(-1.7,1.7),5.35+r(0,.3),-6.4+r(-1.5,1.5));for(let k=0;k<5;k++){const a=k*.42-.84,t=r(0,TAU);s.tube([c.clone(),c.clone().add(new V(Math.cos(t+a)*.22,.18,Math.sin(t+a)*.22)),c.clone().add(new V(Math.cos(t+a)*.42,.10,Math.sin(t+a)*.42))],.065,0xe9b52c,{turn:.1,sides:5,caps:true})}}
      // The mast stands where the plan says it does.
      const foot=new V(0,4.4,mast.n-62-.6),top=mast.y+3.2
      wood.drum(foot.clone().setX(0),foot.clone().setY(top),.3,0x8a6238,{sides:12,top:.17});for(const [y,w] of [[19.4,5.2],[12.6,6.6]] as const)wood.drum(new V(-w,y,foot.z),new V(w,y,foot.z),.13,0x8a6238,{sides:8})
      for(const [y,w] of [[19.4,5],[12.6,6.4]] as const)hull.tube([-1,-.5,0,.5,1].map(k=>new V(k*w,y-.22-.1*(1-k*k),foot.z+.12)),.34,0xe3d3ab,{turn:.6,sides:8,caps:true})
      const n=mast.y
      wood.lathe(0,-foot.z,[[.4,n-.9],[.95,n-.35],[1.05,n]],0x7a5230,14);wood.lathe(0,-foot.z,[[1.05,n-.02],[0,n]],0xa9824f,14);wood.lathe(0,-foot.z,[[1.12,n],[1.18,n+.62],[1.10,n+.62],[1.04,n]],0x7a5230,14)
      for(const [x,k] of [[-4.4,4],[4.4,4],[-4.4,-4],[4.4,-4],[0,-15.4],[0,8.4]] as const)s.tube([new V(x,x?5.4:7.6,foot.z+k*(x?.8:1)),new V(x*.05,n-1,foot.z)],.035,dark,{sides:4})
      s.tube([new V(0,top,foot.z),new V(0,top+.9,foot.z)],.03,brass,{sides:4});const f=hull.count;for(const [y,k] of [[top+.85,0],[top+.62,1.5],[top+.3,0]] as const)hull.point(p.set(0,y,foot.z+k),ink(0xd9a834),0,0);hull.triangle(f,f+1,f+2)
      g.add(hull.mesh(paint.board,'Hull'),wood.mesh(paint.board,'Ship timber'),s.mesh(paint.iron,'Rigging'))
      g.position.set(mast.x,0,-62);g.name='The Sunday Banana'
      this.root.add(g)
      void stone;void steel
   }
   // Banana plants: a stem of wrapped leaves, seven great blades that bend
   // under their own weight, torn along the ribs by the wind.
   private grove(u:Fields){
      const d=new Draft(),r=rng(12),p=new V(),green=new T.Color(0x5f8a35),pale=new T.Color(0xb7b64e),c=new T.Color()
      const stem=d.count
      for(let j=0;j<=4;j++)for(let i=0;i<=7;i++){const g=i/7*TAU,f=j/4,w=mix(.26,.13,f);d.point(p.set(Math.cos(g)*w,f*2.7,Math.sin(g)*w),c.set(0x8b8a48).lerp(green,f),i,f,.6+.4*f,0,0)}
      d.join(stem,7,4,true)
      for(let k=0;k<8;k++){
         const g=k/8*TAU+r(-.2,.2),long=r(2.4,3.2),high=r(.9,1.7),side=new V(-Math.sin(g),0,Math.cos(g)),out=new V(Math.cos(g),0,Math.sin(g)),first=d.count,n=7
         for(let j=0;j<=n;j++)for(const s of [-1,0,1]){const f=j/n,w=.52*Math.pow(Math.sin(Math.PI*Math.pow(f*.93+.05,.72)),.8);p.set(0,2.6,0).addScaledVector(out,long*(f-.18*f*f)).addScaledVector(side,s*w).setY(2.6+high*Math.sin(f*2.2)-1.35*f*f*f-(s?w*.34:0));d.point(p,c.copy(green).lerp(pale,s?.12+.5*f:.75),s,f,.62+.38*f,f,0)}
         d.join(first,2,n)
      }
      const geo=d.geometry(),mat=material(u,`thin=.8;rim=.3;base*=.72+.6*texture(randomField,P.xz*.3+P.y*.2).g;ao=A.x;n=normalize(n+vec3(0.,.5,0.));`)
      mat.vertexShader=mat.vertexShader.replace('P=(modelMatrix','transformed+=vec3(sin(t*.9+transformed.x),0.,cos(t*.8+transformed.z))*.06*mask.y*mask.y*(1.+wind);\n   P=(modelMatrix')
      const spots:[number,number][]=[]
      for(let i=0;i<2600&&spots.length<340;i++){const x=r(-150,190),n=r(-150,30),y=hillAt(x,n);if(y<9||x>-16&&x<128&&n>-36||fbm(x*.03+9,n*.03)<-.06)continue;const e=Math.hypot(hillAt(x+1,n)-y,hillAt(x,n+1)-y);if(e<.75)spots.push([x,n])}
      const m=new T.InstancedMesh(geo,mat,spots.length),o=new T.Object3D()
      spots.forEach(([x,n],i)=>{const s=r(1.1,1.9);o.position.set(x,hillAt(x,n)-.15,-n);o.rotation.set(0,r(0,TAU),0);o.scale.set(s,s*r(.9,1.25),s);o.updateMatrix();m.setMatrixAt(i,o.matrix)})
      m.name='Banana plants';m.userData.viewDistance=360;m.userData.noShade=true
      this.root.add(m)
   }
}
