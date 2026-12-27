import * as T from 'three'
import {V,TAU,clamp,fbm,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {axisAt,bole,boleAt} from '../../cherry/stage/bole'
import {forks,girth,limbs,puffs,spine} from '../../cherry/stage/crown'
import {isles,onCap} from '../../cherry/stage/isles'
import {banana} from '../../banana/stage/emblem'
import {hillAt} from '../../banana/stage/hill'
import {bodies,cellAt,eavesAt,hall,mast,runway,ways,windows} from '../../banana/stage/plan'
import {Smith} from '../../banana/stage/smith'
import {inTower,tower} from '../../banana/stage/tower'
import {chapterOf} from '../../shell/ledger'
import {siteOf,spot,type Site} from './sites'

// The factory looks north over its harbour. On the map it looks at the leaf.
const turned=(o:Site,x:number,y:number,n:number)=>new V(o.x-(x-o.mid[0])*o.s,(y-o.from)*o.h+o.lift,o.z+(n-o.mid[1])*o.s)

// How much of its song an island has. Without it the colours are asleep.
export type Song={value:number}
const asleep=/*glsl*/`{float grey=luma(base);base=mix(mix(vec3(grey),vec3(.55,.62,.80)*grey*1.5,.6),base,mix(.34,1.,song));}`
const paint=(u:Fields,song:Song,body:string,extra:Fields={})=>{
   const m=material(u,body+asleep,{song,...extra})
   m.fragmentShader='uniform float song;\n'+Object.keys(extra).map(k=>`uniform float ${k};\n`).join('')+m.fragmentShader
   return m
}
// The relief carries its own colours. The brush goes over them at the size
// of the model, not of the island.
const land=/*glsl*/`
   vec3 g=brush(P.xz*.62+P.y*vec2(.31,.17));
   vec4 grit=texture(randomField,P.xz*.71+P.y*.23);
   float steep=1.-smoothstep(.34,.64,n.y);
   base=mix(base,dye(mix(vec3(.45,.40,.42),vec3(.73,.62,.52),grit.r+.4*(g.r-.4))),steep*(1.-.7*A.y)*.86);
   base*=.80+.34*g.r+.20*grit.b;
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*.24);
   rim=.2;
   add=vec3(2.3,.52,.05)*A.y*(.55+.45*sin(t*.9+grit.r*9.+P.x*2.))*(.6+.8*grit.g);
`
function terrain(o:Site,u:Fields,song:Song,ink:(c:T.Color,x:number,n:number,y:number)=>number){
   const g=o.ground!,{west,east,south,north}=g.r,b=new Draft(),c=new T.Color(),k=150
   for(let j=0;j<=k;j++)for(let i=0;i<=k;i++){
      const x=mix(west,east,i/k),n=mix(south,north,j/k),y=g.at(x,n)
      const around=(g.at(x+3,n)+g.at(x-3,n)+g.at(x,n+3)+g.at(x,n-3))/4
      const hot=ink(c,x,n,y),p=spot(o,x,y,n)
      // The bed falls away fast, so that nobody sees where the table ends.
      if(y<0)p.y*=1+.045*y*y
      b.point(p,c,i/k,j/k,clamp(.88-.07*(around-y),.42,1),hot)
   }
   b.join(0,k,k)
   return b.mesh(paint(u,song,land),o.name+' ground')
}
const hex=(c:number)=>new T.Color(c)
const meadow=[hex(0x9db55a),hex(0x6f9a4c),hex(0x4d7f4a)],sand=hex(0xe9cf98),way=hex(0xf2d7a6),deep=hex(0x3f8f8c)

// Leaves and blossom, in rounds. All of a grove is one mesh.
const crown=/*glsl*/`
   vec4 leaf=texture(randomField,vec2(P.x+P.z*.7,P.y+P.z*.6)*2.3);
   vec4 small=texture(randomField,vec2(P.x-P.z*.6,P.y*1.2+P.z*.4)*5.1);
   vec3 g=brush(P.xz*1.4+P.y);
   float tuft=smoothstep(.43,.60,leaf.r*.6+small.g*.5);
   base*=.78+.15*tuft+.13*small.r+.18*g.r+.12*smoothstep(-.2,.9,n.y);
   n=normalize(n+(leaf.rgb-.5)*.7+(small.gbr-.5)*.5);
   thin=.42;rim=.46;rough=.9;
`
function berry(u:Fields,song:Song){
   const o=siteOf('berry'),g=o.ground!,root=new T.Group()
   root.add(terrain(o,u,song,(c,x,n,y)=>{
      const v=fbm(x*.05,n*.05,3)*.7+.5
      c.copy(meadow[0]).lerp(meadow[1],smooth(.25,.7,v)).lerp(meadow[2],smooth(9,24,y)*.6)
      c.lerp(sand,smooth(2.4,.7,y)).lerp(way,smooth(.25,.6,g.share(1,x,n)))
      if(y<.5)c.lerp(deep,smooth(.4,-3.4,y))
      return 0
   }))
   const wood=new Draft(),leaves=new Draft(),r=rng(4117),kept:[number,number][]=[]
   const near=(x:number,n:number,d:number)=>kept.some(q=>Math.hypot(q[0]-x,q[1]-n)<d)||o.lamps.some(l=>Math.hypot(l[2]-x,l[4]-n)<4.6)
   for(let i=0;i<5200&&kept.length<330;i++){
      const x=mix(g.r.west,g.r.east,r()),n=mix(g.r.south,g.r.north,r()),y=g.at(x,n)
      if(y<1.7||g.share(1,x,n)>.02||fbm(x*.034+9,n*.034,2)<-.12||near(x,n,2.9))continue
      if(Math.abs(g.at(x+2,n)-y)+Math.abs(g.at(x,n+2)-y)>2.6)continue
      kept.push([x,n])
      const tall=r(.30,.52),p=spot(o,x,y,n),blossom=r()<.16,lean=new V(r(-.05,.05),0,r(-.05,.05))
      const tint=blossom?hex(r()<.5?0xe8877c:0xf0a88c):hex([0x5f8f48,0x78a24d,0x497c49,0x95ad55][Math.floor(r()*4)])
      sweep(wood,[ring(p.clone().setY(p.y-.05),.035),ring(p.clone().addScaledVector(lean,.6).setY(p.y+tall*.5),.022)],hex(0x7a5a43),{sides:5,divisions:2})
      for(let k=0;k<3;k++){
         const a=k*2.2+r(0,TAU),q=p.clone().add(lean).add(new V(Math.cos(a)*tall*.24*Number(k>0),tall*(k?.62:.86),Math.sin(a)*tall*.24*Number(k>0)))
         oval(leaves,q,tall*(k?.36:.43),tall*(k?.3:.36),tall*(k?.36:.43),tint,{segments:9,steps:5,pigment:(c,_,y)=>c.multiplyScalar(.80+.30*smooth(-.1,.14,y)),
            deform:v=>v.multiplyScalar(1+.16*noise(v.x*9+i,v.z*9+v.y*7))})
      }
   }
   root.add(wood.mesh(paint(u,song,crown),'Berry trunks'),leaves.mesh(paint(u,song,crown),'Berry groves'))
   return root
}
const ash=[hex(0x6b4450),hex(0x9a5a4e),hex(0xc88462)],ivy=[hex(0x6f8d49),hex(0xa3ab56)],ember=hex(0xffa24a)
function volcano(u:Fields,song:Song){
   const o=siteOf('volcano'),g=o.ground!,root=new T.Group()
   const garden=(n:number)=>smooth(4,-6,n)
   root.add(terrain(o,u,song,(c,x,n,y)=>{
      const v=fbm(x*.06,n*.06,3)*.7+.5,green=garden(n)*smooth(2,6,y),hot=smooth(.3,.75,g.share(3,x,n))*smooth(-1,1.5,y)
      c.copy(ash[0]).lerp(ash[1],smooth(2,20,y+6*v)).lerp(ash[2],smooth(16,46,y)*.8+.2*v)
      c.lerp(ivy[0].clone().lerp(ivy[1],v),green)
      c.lerp(hex(0xffcf8a),smooth(.25,.6,g.share(1,x,n))*.9).lerp(ember,hot)
      if(y<.8)c.lerp(hex(0x45566b),smooth(.8,-3,y))
      return hot
   }))
   // Strawberry clumps in the gardens, and a few brave ones up the slope.
   const leaves=new Draft(),fruit=new Draft(),r=rng(883)
   let made=0
   for(let i=0;i<5200&&made<150;i++){
      const x=mix(g.r.west,g.r.east,r()),n=mix(g.r.south,g.r.north,Math.pow(r(),1.6)),y=g.at(x,n)
      if(y<4||g.share(1,x,n)>.02||g.share(3,x,n)>.01||r()>.12+garden(n)||Math.abs(g.at(x+2,n)-y)+Math.abs(g.at(x,n+2)-y)>3.4)continue
      if(o.lamps.some(l=>Math.hypot(l[2]-x,l[4]-n)<4.6))continue
      made++
      const p=spot(o,x,y,n),tall=r(.17,.34)
      for(let k=0;k<3;k++){
         const a=r(0,TAU),q=p.clone().add(new V(Math.cos(a)*tall*.5,tall*r(.3,.6),Math.sin(a)*tall*.5))
         oval(leaves,q,tall*.56,tall*.42,tall*.56,hex(r()<.5?0x5f8a45:0x7ba04c),{segments:8,steps:4,deform:v=>v.multiplyScalar(1+.18*noise(v.x*9+i,v.z*9))})
         if(r()<.62)oval(fruit,q.clone().add(new V(Math.sin(a)*tall*.38,tall*.26,Math.abs(Math.cos(a))*tall*.42)),tall*.17,tall*.21,tall*.17,0xd8353c,{segments:7,steps:4})
      }
   }
   root.add(leaves.mesh(paint(u,song,crown),'Strawberry leaves'),fruit.mesh(paint(u,song,'rim=.4;base*=.9+.3*texture(randomField,P.xy*3.).r;'),'Strawberries'))
   return root
}
const rock=/*glsl*/`
   vec3 g=brush(vec2(P.x+P.z*.6,P.y*1.7)*.62);
   vec4 grit=texture(randomField,vec2(P.x-P.z*.5,P.y*.6)*.83);
   base*=.70+.38*g.r+.30*grit.r;
   n=normalize(n+(grit.rgb-.5)*.4);
   rim=.3;
`
function cherry(u:Fields,song:Song){
   const o=siteOf('cherry'),root=new T.Group(),turf=new Draft(),stone=new Draft(),wood=new Draft(),flower=new Draft(),c=new T.Color(),q:[number,number]=[0,0]
   for(const s of isles){
      if(s.far||s.id==='first')continue
      const big=s.w>20,cols=big?72:40,start=turf.count
      const cap=(f:number,a:number,y:number)=>{onCap(s,a,f,q);return spot(o,q[0],y,q[1])}
      // Turf on top, a lip that hangs over a little, and the torn rock below.
      const rows=5
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         const f=1.03*j/rows,a=i/cols*TAU,p=cap(f,a,s.y+s.lump*2.6*fbm(f*2.4*Math.cos(a)+s.seed,f*2.4*Math.sin(a),2)*(1-f*f)-1.3*smooth(.93,1.03,f))
         c.set(0x9aa552).lerp(hex(0xc3bd6c),.5+.5*noise(p.x*2,p.z*2)).lerp(hex(0xf0b3b8),.62*smooth(.12,.5,fbm(p.x*.8+4,p.z*.8,2)))
         turf.point(p,c,f,a,mix(.92,1,1-f))
      }
      turf.join(start,cols,rows,true)
      const first=stone.count,deep=8
      for(let j=0;j<=deep;j++)for(let i=0;i<=cols;i++){
         const f=j/deep,a=i/cols*TAU,rough=1+.26*fbm(3*Math.cos(a)+s.seed,3*Math.sin(a)+f*4,3)*smooth(0,.3,f)
         const p=cap(Math.max(.02,(1-f**1.35)*rough*mix(1,.94,smooth(.06,.14,f))),a,s.y-.35-s.tail*1.14*f*(1+.24*noise(a*2.4+s.seed,2)))
         c.set(0xb99a94).lerp(hex(0x7d6a86),smooth(.1,.95,f)).lerp(hex(0xd9bcaa),.4*smooth(.2,.5,noise(a*4,f*9+s.seed)-.3))
         stone.point(p,c,f,a,mix(.72,1,smooth(0,.24,f)))
      }
      stone.join(first,cols,deep)
   }
   // The great tree is the great tree: the same bole, boughs and blossom.
   const bark=hex(0x8a5d4c),rows=14,cols=30
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const y=mix(bole.foot-1,bole.fork+2,j/rows),a=i/cols*TAU,r=boleAt(a,y),[x,n]=axisAt(y)
      c.copy(bark).multiplyScalar(.8+.4*noise(a*7,y*.09))
      wood.point(spot(o,x+Math.cos(a)*r,y,n+Math.sin(a)*r),c,j/rows,a,.9)
   }
   wood.join(0,cols,rows,true)
   for(const l of [...limbs,...forks.filter((_,i)=>i%2===0)]){
      const curve=spine(l)
      sweep(wood,Array.from({length:6},(_,i)=>{const p=curve.getPoint(i/5);return ring(spot(o,p.x,p.y,-p.z),girth(l,i/5)*o.s)}),bark,{sides:6,divisions:8})
   }
   const pink=[hex(0xf6a6b8),hex(0xffc9c8),hex(0xec86a0)]
   const puff=(p:V,r:number,h:number,seed:number,light=1)=>oval(flower,p,r,h,r,pink[Math.abs(Math.round(seed))%3],{segments:11,steps:7,
      pigment:(k,a,y)=>k.lerp(pink[(Math.abs(Math.round(seed))+1)%3],.5+.5*Math.sin(a*2+y/h*3+seed)).multiplyScalar(light*(.78+.30*smooth(-h*.8,h*.7,y))),deform:v=>v.multiplyScalar(1+.20*fbm(v.x/r*2.6+seed,v.z/r*2.6+v.y/r*2,2))})
   const dice=rng(71)
   puffs().forEach((p,i)=>{
      const c=spot(o,p.at.x,p.at.y,-p.at.z),w=p.r*o.s,h=p.h*o.s,light=clamp(p.light,.86,1.1)
      puff(c,w*.93,h*.93,i*3.1,light*.95)
      // Smaller heads all round it, or it would be a ball.
      for(let k=0;k<9;k++){
         const a=k*2.4+i,e=dice(-.45,1),q=Math.sqrt(1-e*e),s=dice(.34,.52)
         puff(c.clone().add(new V(Math.cos(a)*q*w*.76,e*h*.74,Math.sin(a)*q*w*.76)),w*s,h*s*1.1,i*3+k,light*dice(.94,1.08))
      }
   })
   // A small one or two on every isle that is big enough.
   const r=rng(505)
   for(const s of isles)if(!s.far&&s.id!=='heart'&&s.id!=='first'&&s.w>6)for(let k=0;k<(s.w>12?3:2);k++){
      onCap(s,r(0,TAU),r(.35,.72),q)
      const p=spot(o,q[0],s.y,q[1]),tall=r(.42,.72)
      if(o.lamps.some(l=>Math.hypot(l[2]-q[0],l[4]-q[1])<4))continue
      sweep(wood,[ring(p.clone().setY(p.y-.04),.05),ring(p.clone().add(new V(r(-.08,.08),tall*.7,0)),.03)],bark,{sides:5,divisions:3})
      for(let i=0;i<3;i++)puff(p.clone().add(new V(r(-.2,.2),tall*r(.8,1.05),r(-.2,.2))),tall*.42,tall*.28,k*7+i)
   }
   root.add(turf.mesh(paint(u,song,land),'Isle turf'),stone.mesh(paint(u,song,rock),'Isle rock'),wood.mesh(paint(u,song,rock),'Great tree'),flower.mesh(paint(u,song,crown),'Great crown'))
   return root
}
const wall=/*glsl*/`
   vec3 g=brush(vec2(P.x+P.z*.8,P.y*1.4)*.9);
   vec4 grit=texture(randomField,vec2(P.x+P.z*.7,P.y*.8)*1.6);
   float row=smoothstep(.30,.5,abs(fract(P.y*7.)-.5));
   base*=.74+.30*g.r+.26*grit.r-.09*row*step(abs(n.y),.5);
   n=normalize(n+(grit.rgb-.5)*.16);
   ao=A.x;rim=.22;rough=.95;
`
// The factory stands with its back to the banana hills. The little sea lies
// where the harbour is, so the model is turned round: what the leaf sees
// first is the quay, the ship and the crane.
function factory(u:Fields,song:Song){
   const o=siteOf('banana'),root=new T.Group(),land_=new Draft(),b=new Smith(5),s=new Smith(6),leaves=new Draft(),c=new T.Color(),k=90
   const lie=(x:number,n:number)=>mix(-9,Math.max(-9,hillAt(x,n)),smooth(1.04,.80,Math.hypot((x-52)/104,(n+20)/78)+.05*noise(x*.05,n*.05)))
   for(let j=0;j<=k;j++)for(let i=0;i<=k;i++){
      const x=mix(-62,166,i/k),n=mix(-104,74,j/k),y=lie(x,n),v=.5+.5*noise(x*.06,n*.06)
      c.copy(meadow[0]).lerp(meadow[1],v).lerp(hex(0xc9b266),.5*smooth(18,46,y)).lerp(sand,smooth(3,.8,y));if(y<.4)c.lerp(deep,smooth(.4,-3,y))
      const p=turned(o,x,y,n);if(y<0)p.y*=1+.05*y*y
      land_.point(p,c,i/k,j/k,.96,0)
   }
   land_.join(0,k,k)
   // Everything big enough to be seen from up here is where it is.
   const put=(d:Smith,x0:number,x1:number,n0:number,n1:number,y0:number,y1:number,tone:number)=>{const e=turned(o,(x0+x1)/2,(y0+y1)/2,(n0+n1)/2);d.solid(e,new V(1,0,0),new V(0,1,0),new V(0,0,1),(x1-x0)/2*o.s,(y1-y0)/2*o.h,(n1-n0)/2*o.s,tone,{skip:'b',foot:.82})}
   put(b,hall.x0,hall.x1,-hall.n,hall.n,0,hall.eaves,0xa85a3c)
   for(const w of windows){const f=(h0:number,h1:number,half:number,tone:number)=>put(s,w.x-half,w.x+half,hall.n-.5,hall.n+.7,h0,h1,tone);f(w.y0,w.y1,w.half,0xf3d9a0);f(w.y1,w.y1+1.7,w.half*.7,0xf3d9a0);for(const e of [-1,0,1])put(s,w.x+e*1.9-.18,w.x+e*1.9+.18,hall.n,hall.n+1.1,w.y0,w.y1+.6,0x5c4a42);put(b,w.x+6.1,w.x+7.9,hall.n,hall.n+1.4,0,46,0x9a5036)}
   for(const side of [-1,1]){const q=[turned(o,-3,45.6,side*32),turned(o,115,45.6,side*32),turned(o,115,56.4,0),turned(o,-3,56.4,0)],f=s.count;for(const p of q)s.point(p,hex(0x7f8f88),p.x,p.z,1,0,0);s.quad(f,f+1,f+2,f+3,side>0)}
   for(const x of [hall.x0,hall.x1]){const f=b.count;for(const p of [turned(o,x,46,-30),turned(o,x,46,30),turned(o,x,56,0)])b.point(p,hex(0xa85a3c),p.z,p.y,1,0,0);b.triangle(f,f+1,f+2)}
   put(s,3,109,-3,3,55,57.6,0xf0e2bd)
   for(const t of bodies)if(t.y1<40&&t.y1>12&&t.n1>31&&(t.x1-t.x0)*(t.n1-t.n0)>40)put(t.look==='brick'?b:s,t.x0,t.x1,t.n0,t.n1,Math.max(0,t.y0),t.y1,t.look==='brick'?0xa85a3c:t.look==='steel'?0x6b6158:t.look==='plank'?0xb08450:0xdcc7a0)
   for(const w of ways)if(w.from.z< -31&&w.look!=='none'&&w.from.y<50)s.beam(turned(o,w.from.x,w.from.y,-w.from.z),turned(o,w.to.x,w.to.y,-w.to.z),w.half*2*o.s,.05,w.look==='plank'?0xb08450:0x6b5a4a)
   for(const x of runway.x){s.beam(turned(o,x,runway.y,runway.n[0]),turned(o,x,runway.y,runway.n[3]),.07,.08,0xd9a03c);for(const n of runway.n)s.beam(turned(o,x,21,n),turned(o,x,runway.y,n),.05,.05,0x6b5a4a)}
   s.beam(turned(o,runway.x[0],runway.y+.8,60),turned(o,runway.x[1],runway.y+.8,60),.1,.1,0xd9a03c)
   for(const [i,j,tone] of [[0,1,0x3f8f8c],[3,1,0xd9a03c],[5,3,0xc0482f],[2,4,0x6f9a4c]] as const){const e=cellAt(i,j);put(s,e.x-1.6,e.x+1.6,e.n-1.6,e.n+1.6,21,24,tone)}
   for(const [x,n,top] of [[18,-46,82],[84,-50,90],[106,-46,78]] as const){put(b,x-6,x+6,n-6,n+6,0,24,0x9a5036);b.drum(turned(o,x,23,n),turned(o,x,top,n),.42,0xa85a3c,{sides:14,top:.27});b.drum(turned(o,x,top-4,n),turned(o,x,top-1,n),.34,0xe0c391,{sides:14})}
   banana(leaves,(x,n,y)=>turned(o,x,y,n),o.s)
   // The sorting tower, with its clock towards the harbour.
   {
      const {x0,x1,n0,n1,wall:W,top}=tower,cx=tower.x,cn=tower.n,a=x0-W,e=x1+W,c0=n0-W,c1=n1+W,pin=(x:number,n:number,r:number,y0:number,y1:number,tone:number,t=r)=>s.drum(turned(o,x,y0,n),turned(o,x,y1,n),r*o.s,tone,{sides:12,top:t*o.s})
      put(b,a,e,c0,c1,6,top,0xa85a3c)
      for(const y of [52,62.9,79.4,95])put(s,a-.7,e+.7,c0-.7,c1+.7,y-.6,y+.6,0xdcc7a0)
      for(const u of [-12,-4,4,12])for(const [y0,y1] of [[53.6,59],[64.6,74.2]] as const)put(s,cx+u-2.2,cx+u+2.2,c1-.4,c1+.5,y0,y1+1,0xf3d9a0)
      for(const u of [-16.6,-8,0,8,16.6])put(b,cx+u-.8,cx+u+.8,c1,c1+1,40,78.6,0x9a5036)
      s.drum(turned(o,cx,87.6,c1-.4),turned(o,cx,87.6,c1+.7),.68,0xc9973a,{sides:28});s.drum(turned(o,cx,87.6,c1),turned(o,cx,87.6,c1+1),.59,0xfff0cf,{sides:28})
      for(const [g,l,w] of [[2*Math.PI/3,4.2,.05],[Math.PI*22/18,2.9,.07]] as const)s.beam(turned(o,cx,87.6,c1+1.3),turned(o,cx-Math.sin(g)*l,87.6+Math.cos(g)*l,c1+1.3),w,.03,0x4a2f22)
      put(s,cx-6.6,cx+6.6,c1,c1+1.8,79.8,80.8,0xdcc7a0)
      for(const x of [a,e])for(const n of [c0,c1]){pin(x,n,1.9,8,96,0xa85a3c,1.7);pin(x,n,2.4,96,102.6,0x5b9685,.2)}
      // A roof bent like a bell, of copper gone green.
      const ringAt=(f:number)=>{const r=(e-a)/2*1.12*Math.pow(1-f,1.2)+.5,y=95.6+(tower.peak+1-95.6)*Math.pow(f,.92);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>turned(o,cx+p*r,y,cn+q*r))}
      for(let j=0;j<7;j++){const p=ringAt(j/7),q=ringAt((j+1)/7);for(let i=0;i<4;i++){const k=(i+1)%4,f=s.count;for(const [v,t] of [[p[i],0],[p[k],0],[q[k],1],[q[i],1]] as const)s.point(v,hex((i+j)%2?0x5b9685:0x4f8a7c),i,j+t,1,0,0);s.quad(f,f+1,f+2,f+3,true)}}
      pin(cx,cn,.5,109,117,0x5b9685,.15)
      put(s,48,52,-46,-30,40.4,41,0xb08450)
   }
   // The Sunday Banana, at anchor.
   {const hull=(f:number,w:number,y0:number,y1:number,tone:number)=>put(s,mast.x-w,mast.x+w,62+f*17-3.6,62+f*17+3.6,y0,y1,tone);for(const [f,w] of [[-.8,2.6],[-.4,4],[0,4.4],[.4,4],[.8,2.4]] as const){hull(f,w,0,4.6,0x2f6b72);hull(f,w+.3,4.6,5.6,0xe6d3a4)}put(s,mast.x-2.6,mast.x+2.6,50,55,5,9.6,0xf0e2bd)}
   s.beam(turned(o,mast.x,4,mast.n),turned(o,mast.x,mast.y+4,mast.n),.05,.05,0x8a6238);put(s,mast.x-1.4,mast.x+1.4,mast.n-1.4,mast.n+1.4,mast.y-.6,mast.y+.7,0x8a6238)
   // Banana plants up the hill.
   const r=rng(2071)
   for(let i=0,made=0;i<2600&&made<150;i++){
      const x=mix(-56,160,r()),n=mix(-98,24,r()),y=lie(x,n)
      if(y<7||x>-14&&x<126&&n>-60)continue
      made++;const p=turned(o,x,y,n),tall=r(.30,.52)
      for(let e=0;e<4;e++){const a=e*1.57+r(0,.7),q=p.clone().add(new V(Math.cos(a)*tall*.42,tall*.72,Math.sin(a)*tall*.42));oval(leaves,q,tall*.52,tall*.14,tall*.26,hex([0x7d9f42,0x9db552,0x5f8a3c][Math.floor(r()*3)]),{segments:7,steps:4,deform:v=>{const h=v.x*Math.cos(a)+v.z*Math.sin(a);v.y-=.7*h*Math.max(0,h)/tall}})}
   }
   root.add(land_.mesh(paint(u,song,land),'Factory hills'),b.mesh(paint(u,song,wall),'Factory brick'),s.mesh(paint(u,song,wall),'Factory iron'),leaves.mesh(paint(u,song,crown),'Banana plants'))
   return root
}
// The jungle: a ring of violet wood round a lake, and in the lake the hill.
// As long as nobody may land there, it stands in scaffolding.
const violet=[hex(0x8d62c4),hex(0xa47bd6),hex(0x7450ad),hex(0xc09be4)]
function jungle(u:Fields,song:Song){
   const o=siteOf('grape'),g=o.ground!,root=new T.Group(),plum=hex(0x6f6684),floor_=hex(0x4e6a3c)
   root.add(terrain(o,u,song,(c,x,n,y)=>{
      const v=fbm(x*.05,n*.05,3)*.7+.5
      c.copy(meadow[0]).lerp(meadow[1],smooth(.25,.7,v)).lerp(floor_,.6*smooth(3,8,y))
      c.lerp(plum,smooth(.3,.7,g.share(5,x,n))*smooth(.4,.75,1-v)).lerp(sand,smooth(1.4,.4,y)*Number(Math.hypot(x,n)>90)).lerp(way,smooth(.25,.6,g.share(1,x,n)))
      if(y<.3)c.lerp(deep,smooth(.3,-3,y))
      return 0
   }))
   const wood=new Draft(),leaves=new Draft(),stone_=new Draft(),r=rng(5521),kept:[number,number][]=[]
   for(let i=0;i<9000&&kept.length<430;i++){
      const a=r(0,TAU),d=Math.sqrt(r())*108,x=Math.sin(a)*d,n=Math.cos(a)*d,y=g.at(x,n),far=y>7
      if(y<(far?7:1.2)||d<48||g.share(1,x,n)>.02||!far&&r()>.05||kept.some(q=>Math.hypot(q[0]-x,q[1]-n)<(far?5.1:8)))continue
      // The front row stays low, or nobody would see the lake.
      const front=smooth(-40,-96,n)*smooth(60,20,Math.abs(x))
      if(front>.5&&r()<.55)continue
      kept.push([x,n])
      const p=spot(o,x,y,n),tall=r(.62,.98)*mix(1,.62,front),tint=r()<.2?hex(0x93a852):violet[Math.floor(r()*4)]
      sweep(wood,[ring(p.clone().setY(p.y-.1),.055),ring(p.clone().setY(p.y+tall*.8),.03)],hex(0x5f4a55),{sides:5,divisions:2})
      for(let k=0;k<4;k++){
         const b=k*2.1+r(0,TAU),q=p.clone().add(new V(Math.cos(b)*tall*.26*Number(k>0),tall*(k?.80:1.02),Math.sin(b)*tall*.26*Number(k>0)))
         oval(leaves,q,tall*(k?.32:.40),tall*(k?.24:.30),tall*(k?.32:.40),tint,{segments:9,steps:5,pigment:(c,_,y)=>c.multiplyScalar(.80+.32*smooth(-.1,.14,y)),deform:v=>v.multiplyScalar(1+.16*noise(v.x*9+i,v.z*9+v.y*7))})
      }
   }
   // The temple, storey on storey, and the leaning stones on either side of it.
   const step=(half:number,y0:number,y1:number,deep_=half)=>{const c=spot(o,0,(y0+y1)/2,-.4);const w=half*o.s,h=(y1-y0)*o.h/2,d=deep_*o.s;for(const [nx,ny,nz] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]] as const){const a=ny?new V(1,0,0):new V(nz,0,-nx),b=ny?new V(0,0,-1):new V(0,1,0),f=stone_.count,m=c.clone().add(new V(nx*w,ny*h,nz*d)),aw=ny?w:Math.abs(nx)?d:w,bw=ny?d:h
      for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]] as const)stone_.point(m.clone().addScaledVector(a,s*aw).addScaledVector(b,t*bw),hex(0x958ba6),s,t,t<0&&!ny?.7:1,0,0,new V(nx,ny,nz));stone_.quad(f,f+1,f+2,f+3)}}
   step(6.4,12.6,17);step(4.6,17,19.6);step(2.9,19.6,22);step(1.6,22,23)
   for(const [x,h] of [[-20,1.7],[-16.6,2.7],[-13,3.6],[-10,2.8],[10.4,2.9],[14,3.6],[17.6,2.7],[20.6,1.7]] as const){const p=spot(o,x,g.at(x,.4)-.4,.4);loft(stone_,[[0,.075,.035],[h*.10,.085,.034],[h*.20,.045,.02],[h*.235,0,0]],0x857c92,{origin:p,segments:8,steps:2})}
   {const p=spot(o,0,23,-.4);sweep(wood,[ring(p,.05),ring(p.clone().setY(p.y+.5),.03)],hex(0x5f4a55),{sides:6,divisions:3});for(let k=0;k<5;k++)oval(leaves,p.clone().add(new V(Math.cos(k*1.3)*.24*Number(k>0),.62+.1*Number(!k),Math.sin(k*1.3)*.24*Number(k>0))),.27,.20,.27,violet[k%4],{segments:10,steps:6})}
   root.add(wood.mesh(paint(u,song,crown),'Jungle trunks'),leaves.mesh(paint(u,song,crown),'Violet wood'),stone_.mesh(paint(u,song,wall),'Little temple'))
   if(chapterOf('grape').building)root.add(scaffold(u,o))
   return root
}
function scaffold(u:Fields,o:Site){
   const b=new Draft(),root=new T.Group(),pole=(a:V,c:V,w=.022,tone=0xc99a5a)=>sweep(b,[ring(a,w),ring(c,w)],hex(tone),{sides:5,divisions:1}),at=(x:number,y:number,n:number)=>spot(o,x,y,n)
   const board=(a:V,c:V,deep_:V,tone:number,thick=.028)=>{const f=b.count,up_=new V(0,thick,0);for(const s of [0,1])for(const p of [a,c,c.clone().add(deep_),a.clone().add(deep_)])b.point(p.clone().addScaledVector(up_,s),hex(tone),0,0,1,0,0);b.quad(f+4,f+5,f+6,f+7);b.quad(f,f+3,f+2,f+1);for(let i=0;i<4;i++)b.quad(f+i,f+(i+1)%4,f+4+(i+1)%4,f+4+i)}
   // Round the temple, three decks high.
   for(const x of [-8.4,-2.8,2.8,8.4])for(const n of [-8.6,-11])pole(at(x,9,n),at(x,24,n))
   for(const y of [12.6,17,21.4]){pole(at(-9.4,y,-8.6),at(9.4,y,-8.6));pole(at(-9.4,y,-11),at(9.4,y,-11));board(at(-9.4,y+.2,-11.2),at(9.4,y+.2,-11.2),new V(0,0,-.24),0xe0b878)}
   pole(at(-8.4,12.6,-11),at(-2.8,17,-11),.016);pole(at(2.8,17,-11),at(8.4,21.4,-11),.016);pole(at(2.8,12.6,-11),at(-2.8,17,-11),.016)
   // A crane beside the hill, with a block on its rope.
   const foot=at(27,0,-14),top=at(27,31,-14),jib=at(5,34.5,-13)
   for(const [x,n] of [[-1.2,-1.2],[1.2,-1.2],[1.2,1.2],[-1.2,1.2]] as const)pole(at(27+x,-1,-14+n),at(27+x*.4,31,-14+n*.4),.024,0xb98048)
   pole(foot,top,.02,0xb98048);pole(top,jib,.035,0xb98048);pole(top,at(33,33,-14),.03,0xb98048);pole(at(33,33,-14),jib,.010,0x5a4636);pole(jib,at(5,25.6,-13),.010,0x5a4636)
   const q=at(5,24.6,-13);board(q.clone().add(new V(-.16,-.12,.12)),q.clone().add(new V(.16,-.12,.12)),new V(0,0,-.24),0x958ba6,.22)
   // And at the landing a board that says so, striped like all such boards.
   const p=at(-8,1.2,-52);for(const e of [-1,1])pole(p.clone().add(new V(e*.62,-.3,0)),p.clone().add(new V(e*.62,.92,0)),.034,0x8a6238)
   for(let i=0;i<8;i++){const x=-.72+i*.18,f=b.count;for(const [s,t] of [[0,0],[1,0],[1.35,1],[.35,1]] as const)b.point(p.clone().add(new V(Math.min(.74,x+s*.18),.46+t*.36,.05)),hex(i%2?0xf6c64a:0x3a2c3a),0,0,1,0,0);b.quad(f,f+1,f+2,f+3)}
   root.add(b.mesh(celPaint(u),'Under construction'))
   return root
}
// The caverns from outside: a block of pastel rock, as if somebody had put it down there. A light comes out of it, high up
// in front, and out of a hole in the roof that has the shape of the moon.
const layers=[hex(0xc99ab0),hex(0xe6b9c2),hex(0xb79cc9),hex(0xf0cfc4)]
function caverns(u:Fields,song:Song){
   const o=siteOf('cotton'),root=new T.Group(),b=new Draft(),c=new T.Color(),k=170,W=112,N=76,at=(x:number,n:number)=>{const r=15,a=Math.abs(x)-84+r,d=Math.abs(n)-54+r;return Math.hypot(Math.max(a,0),Math.max(d,0))+Math.min(Math.max(a,d),0)-r}
   const crescent=(x:number,n:number)=>Math.min(17-Math.hypot(x-10,n+8),Math.hypot(x-18,n+4)-14)
   const high=(x:number,n:number)=>{const e=at(x,n)+7*(noise(x*.06+3,n*.06)-.5)+2.4*(noise(x*.21,n*.21)-.5),up_=1-smooth(-2.6,1.2,e),mid_=1-smooth(4,8.5,e);return mix(mix(-8,6.5,1-smooth(9,17,e)),mix(6.5+3*mid_,24+2.6*noise(x*.09,n*.09)+1.4*noise(x*.3,n*.3),up_),mid_)}
   for(let j=0;j<=k;j++)for(let i=0;i<=k;i++){
      const x=mix(-W,W,i/k),n=mix(-N,N,j/k),y=high(x,n),p=spot(o,x,y,n),v=fbm(x*.05,n*.05,3)*.7+.5,bright=smooth(-1.2,.6,crescent(x,n))*Number(y>20)
      c.copy(layers[0]).lerp(layers[1],smooth(.3,.7,v)).lerp(layers[2],smooth(.45,.75,1-v)*.7)
      if(y>20)c.lerp(hex(0xf3b9d0),.75*smooth(.35,.6,noise(x*.08,n*.08+9))).lerp(hex(0xa9d8c4),.6*smooth(.55,.7,noise(x*.07+20,n*.07)))
      c.lerp(sand,smooth(6.8,2,y));if(y<.3)c.lerp(deep,smooth(.3,-3,y))
      if(bright)c.lerp(hex(0xffe2b0),bright)
      if(y<0)p.y*=1+.045*y*y
      b.point(p,c,i/k,j/k,.9,bright*.42)
   }
   b.join(0,k,k);root.add(b.mesh(paint(u,song,land),'Pastel cliffs'))
   // The way in, half way up: round above, and wider below.
   const door=new Draft(),glow_=hex(0xffd59a),z=-spot(o,0,0,-54.6).z,P=(x:number,y:number)=>new V(o.x+x,y,-z+.10),ring_=(cx:number,cy:number,r:number)=>{const f=door.count;door.point(P(cx,cy),glow_,0,0,1,1,0,new V(0,0,1));for(let i=0;i<=30;i++){const a=i/30*TAU;door.point(P(cx+Math.cos(a)*r,cy+Math.sin(a)*r),glow_,0,0,1,1,0,new V(0,0,1));if(i)door.triangle(f,f+i,f+i+1)}}
   ring_(0,1.86,.33);{const f=door.count;for(const [x,y] of [[-.15,1.68],[-.30,.98],[.30,.98],[.15,1.68]] as const)door.point(P(x,y),glow_,0,0,1,1,0,new V(0,0,1));door.quad(f,f+1,f+2,f+3)}
   const shine=celPaint(u,'add=C*mix(1.1,.35,day)*(.94+.06*sin(t*1.7));rim=0.;');shine.side=T.DoubleSide;root.add(door.mesh(shine,'Light of the way in'))
   const frame_=new Draft();{const line=[...Array.from({length:25},(_,i)=>{const a=-.95+i/24*(TAU-1.24)+0;return P(Math.cos(a)*.37,1.86+Math.sin(a)*.37)})];sweep(frame_,line.map(p=>ring(p,.05)),hex(0x8f6f96),{sides:7,divisions:48});for(const s of [-1,1])sweep(frame_,[ring(P(s*.19,1.58),.05),ring(P(s*.35,.94),.05)],hex(0x8f6f96),{sides:7,divisions:3})}
   // What grows on its roof and round its foot.
   const wool=new Draft(),stem=new Draft(),r=rng(6611),kept:[number,number][]=[],inks=[0xf6b2cc,0xffd6e0,0xc9b2ec,0xb2e2cf]
   for(let i=0;i<4000&&kept.length<96;i++){
      const x=r(-96,96),n=r(-68,68),y=high(x,n);if(y<3||y>9&&y<23||crescent(x,n)>-6||y<20&&(n>-40||Math.abs(x)<14)||kept.some(q=>Math.hypot(q[0]-x,q[1]-n)<10))continue
      kept.push([x,n]);const p=spot(o,x,y,n),tall=r(.38,.66),ink_=hex(inks[Math.floor(noise(x*.04+2,n*.04)*3.99)]);sweep(stem,[ring(p.clone().setY(p.y-.1),.035),ring(p.clone().setY(p.y+tall*.7),.024)],hex(0xd8709a),{sides:6,divisions:2})
      for(let q=0;q<4;q++){const a=q*2.1+i;oval(wool,p.clone().add(new V(Math.cos(a)*tall*.30*Number(q>0),tall*(q?.86:1.1),Math.sin(a)*tall*.30*Number(q>0))),tall*(q?.34:.44),tall*(q?.28:.36),tall*(q?.34:.44),ink_,{segments:11,steps:7,pigment:(c,_a,y)=>c.multiplyScalar(.82+.30*smooth(-.1,.14,y)),deform:v=>v.multiplyScalar(1+.16*noise(v.x*9+i,v.z*9+v.y*7))})}
   }
   const gems=new Draft(),shades_=[0xf2a0bf,0xa98be0,0x7ed0c2,0xeeb35e,0x86b2e8]
   for(const [i,[x,n,s]] of ([[-84,-50,1.2],[82,-48,1.0],[-58,-57,.7],[60,-58,.9],[-28,-59,.6],[27,-60,.75],[-70,30,.9],[66,34,1.1],[-34,6,.7],[44,-20,.6],[-52,-26,.8],[92,-6,.8],[-94,4,.9]] as const).entries())for(let q=0;q<4;q++){
      const p=spot(o,x+3*Math.cos(q*2.2)*Number(q>0),high(x,n)-.8,n+3*Math.sin(q*2.2)*Number(q>0)),l=s*(q?.55:1),d=new V(Math.cos(q*2.2)*.4*Number(q>0),1,-Math.sin(q*2.2)*.4*Number(q>0)).normalize(),h=hex(shades_[(i+q%2)%5])
      sweep(gems,[ring(p,.11*s+.03),ring(p.clone().addScaledVector(d,l*.72),.10*s+.03),ring(p.clone().addScaledVector(d,l),.012)],h,{sides:6,divisions:2})}
   root.add(wool.mesh(paint(u,song,crown),'Floss'),stem.mesh(paint(u,song,crown),'Sticks'),gems.mesh(paint(u,song,'base*=.8+.4*texture(randomField,P.xz*1.3+P.y).r;add=C*mix(.55,.16,day);thin=.4;rim=.4;'),'Crystals'),frame_.mesh(paint(u,song,'rim=.2;'),'Frame of the way in'))
   if(chapterOf('cotton').building)root.add(notice(u,spot(o,-34,6.2,-66)))
   return root
}
/** The board that says so, striped like all such boards. */
function notice(u:Fields,p:V){
   const b=new Draft(),root=new T.Group();for(const e of [-1,1])sweep(b,[ring(p.clone().add(new V(e*.62,-.5,0)),.034),ring(p.clone().add(new V(e*.62,.92,0)),.034)],hex(0x8a6238),{sides:7,divisions:1})
   for(let i=0;i<8;i++){const x=-.72+i*.18,f=b.count;for(const [s,t] of [[0,0],[1,0],[1.35,1],[.35,1]] as const)b.point(p.clone().add(new V(Math.min(.74,x+s*.18),.46+t*.36,.05)),hex(i%2?0xf6c64a:0x3a2c3a),0,0,1,0,0);b.quad(f,f+1,f+2,f+3)}
   root.add(b.mesh(celPaint(u),'Under construction'));return root
}
export const build={berry,volcano,cherry,banana:factory,grape:jungle,cotton:caverns}

// A lantern as tall as a hill, so that one sees from afar whether it burns.
export function lamps(o:Site,u:Fields,heats:{value:number}[]){
   const root=new T.Group()
   for(const [i,l] of o.lamps.entries()){
      let [,,x,y,n]=l
      if(o.name==='cherry'){
         // What hangs inside the tree or under its roots shows through as a
         // window in the bark, on the side the leaf comes from.
         const h=Math.hypot(x,n)
         if(y<43&&h<30){const f=-1.2+.5*x/20;[x,n]=onCap(isles.find(s=>s.id==='heart')!,f,.93);y=43-(43-y)*.9}
         else if(y<97&&h<13){const a=-1.57+x*.12,[ax,an]=axisAt(y),d=boleAt(a,y)+1;x=ax+Math.cos(a)*d;n=an+Math.sin(a)*d}
      }
      // What burns in the tower is shown on the side with the clock, and what
      // burns in the hall on its roof.
      if(o.name==='banana'&&inTower(x,n,y)){n=tower.n1+tower.wall+1.4;x=tower.x+(x-tower.x)*.8}else
      if(o.name==='banana'&&Math.abs(n)<hall.n)y=eavesAt(n)+.3
      const at=o.name==='banana'?turned(o,x,y,n):spot(o,x,o.ground?Math.max(y,o.ground.at(x,n)):y,n),b=new Draft(),lit=new Draft(),heat={value:0}
      sweep(b,[ring(at.clone().setY(at.y-.06),.034),ring(at.clone().setY(at.y+.34),.022)],hex(0x5c4a4a),{sides:6,divisions:2})
      oval(b,at.clone().setY(at.y+.50),.10,.03,.10,0x5c4a4a,{segments:8,steps:4})
      oval(lit,at.clone().setY(at.y+.41),.095,.105,.095,0xffd58a,{segments:10,steps:7})
      const m=celPaint(u,'base=mix(dye(vec3(.42,.47,.55)),C,sat(heat));add=C*vec3(1.4,.82,.34)*heat*(1.+.12*sin(t*3.+P.x*9.));rim=.2;',{heat})
      m.fragmentShader='uniform float heat;\n'+m.fragmentShader
      heats[i]=heat
      root.add(b.mesh(celPaint(u),'Little lamp'),lit.mesh(m,'Little light'))
   }
   return root
}
