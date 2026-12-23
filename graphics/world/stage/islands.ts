import * as T from 'three'
import {V,TAU,clamp,fbm,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {axisAt,bole,boleAt} from '../../cherry/stage/bole'
import {forks,girth,limbs,puffs,spine} from '../../cherry/stage/crown'
import {isles,onCap} from '../../cherry/stage/isles'
import {siteOf,spot,type Site} from './sites'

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
export const build={berry,volcano,cherry}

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
      const at=spot(o,x,o.ground?Math.max(y,o.ground.at(x,n)):y,n),b=new Draft(),lit=new Draft(),heat={value:0}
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
