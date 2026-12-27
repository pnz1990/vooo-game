import {moving} from '../../src/render/shadow'
import * as T from 'three'
import {V,TAU,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft,oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {petal,piping} from '../../src/cast/form'
import {shed} from '../../src/art/petals'
import {celPaint} from '../../src/cast/paint'
import {lit} from '../../src/render/glow'
import type {Fields} from '../../src/render/field'
import {leaf,type Place} from '../game/places'
import {bark,cliff,turf} from '../../src/render/soils'
import {pillar} from '../stage/crag'
import {hue} from '../stage/turf'
import {Rocks,stone} from '../../src/art/rock'
import {lantern} from '../stage/crafts'

export {lit}
export const silver=0xd3dae2,tin=0x7f8aa0,gilt=0xd9a24b,rose=0xe58a9a,wine=0x9c3a45,cream=0xfff0d8,oak=0x8f6544,umber=0x5d4335
const loop=(n:number,f:(a:number)=>V)=>Array.from({length:n+1},(_,i)=>f(i*TAU/n))
// The island's five-petalled mark, flat on the plane of its two axes.
export function blossom(b:Draft,p:V,x:V,y:V,r:number,c:number,heart=0xffe6a8){
   const out=x.clone().cross(y).normalize()
   for(let i=0;i<5;i++){
      const a=i*TAU/5,d=x.clone().multiplyScalar(Math.sin(a)).addScaledVector(y,Math.cos(a)),s=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y,-Math.sin(a))
      petal(b,p.clone().addScaledVector(d,r*.12),p.clone().addScaledVector(d,r),s.multiplyScalar(r*.31),c,out.clone().multiplyScalar(r*.12))
   }
   oval(b,p.clone().addScaledVector(out,r*.05),r*.17,r*.17,r*.08,heart,{segments:8,steps:3,rotation:new T.Quaternion().setFromUnitVectors(new V(0,0,1),out)})
}

// A silver bell as tall as Vooo. Its middle is the origin, which is also
// what a pebble flies at. The shell swings from a yoke above it.
export function silverBell(u:Fields,o:Place){
   const root=new T.Group(),swing=new T.Group(),shell=new Draft(),trim=new Draft(),glow=new Draft(),heat={value:0},top=.77
   swing.position.y=top
   const at=(y:number)=>new V(0,y-top,0)
   loft(shell,[[-.72,.66,.66],[-.66,.655,.655],[-.52,.53,.53],[-.2,.43,.43],[.2,.37,.37],[.42,.28,.28],[.52,.12,.12],[.55,0,0]],silver,{segments:30,steps:3,origin:at(0),
      pigment:(c,a,y)=>c.multiplyScalar(.86+.1*Math.cos(a*2+y*3)+.12*smooth(-.7,.4,y))})
   loft(shell,[[-.715,.62,.62],[-.6,.5,.5],[-.3,.36,.36]],tin,{segments:24,steps:2,origin:at(0),reverse:true})
   for(const [y,r,w,c] of [[-.7,.67,.04,gilt],[-.5,.525,.02,tin],[-.43,.5,.014,gilt],[.28,.345,.022,tin],[.34,.322,.014,gilt]] as const)
      piping(trim,loop(30,a=>new V(Math.sin(a)*r,y-top,Math.cos(a)*r)),w,c,6,1)
   for(let i=0;i<5;i++){
      const a=i*TAU/5,d=new V(Math.sin(a),0,Math.cos(a)),n=new V(d.x,.22,d.z).normalize(),x=new V(d.z,0,-d.x)
      blossom(glow,d.clone().multiplyScalar(.452).setY(-.06-top),x,n.clone().cross(x).negate(),.17,0xffd3d8,0xfff2c0)
      // Notes engraved between the blossoms.
      const e=a+TAU/10,q=new V(Math.sin(e),0,Math.cos(e))
      piping(trim,[q.clone().multiplyScalar(.5).setY(-.36-top),q.clone().multiplyScalar(.435).setY(-.1-top),q.clone().multiplyScalar(.4).setY(.1-top)],.012,tin,4,3)
   }
   piping(glow,loop(26,a=>new V(Math.sin(a)*.655,-.755-top,Math.cos(a)*.655)),.02,0xffe7b4,5,1)
   piping(shell,[at(-.1),at(-.72)],.035,umber,5,1)
   oval(glow,at(-.8),.13,.14,.13,0xffd38a,{segments:12,steps:6})
   piping(trim,[at(-.92),at(-1.06)],.02,wine,5,1)
   loft(trim,[[-.52,.085,.085],[-.2,.07,.07],[-.03,.04,.04],[0,0,0]],wine,{segments:8,steps:1,origin:at(-1.06)})
   for(let i=0;i<8;i++){const a=i*TAU/8;piping(trim,[at(-1.24).add(new V(Math.sin(a)*.07,0,Math.cos(a)*.07)),at(-1.6).add(new V(Math.sin(a)*.09,0,Math.cos(a)*.09))],.012,0xc85a5c,4,1)}
   piping(trim,loop(12,a=>new V(Math.sin(a)*.12,.64+.12*Math.cos(a)-top,0)),.035,gilt,6,1)
   swing.add(shell.mesh(celPaint(u,'rim=.3;wrap=.12;spice=.02;base*=1.+.07*sin(P.y*9.);'),'Silver shell'),trim.mesh(celPaint(u,'rim=.17;'),'Bell trim'),glow.mesh(lit(u,heat),'Bell light'))
   root.add(moving(swing))
   root.userData.swing=swing;root.userData.heat=heat
   // How it hangs: from a bent pole that leans out over nothing, or on a
   // chain from the rock above.
   const {from,crook}=o.hung!,b=new Draft(),ties=new Draft(),wedges=new Rocks(40),local=(p:V)=>p.clone().sub(o.at)
   if(crook){
      const a=local(from),c=local(crook),d=c.clone().sub(a).setY(0),l=d.length(),h=c.y-a.y
      d.normalize()
      const spot=(out:number,y:number)=>a.clone().addScaledVector(d,out).setY(a.y+y)
      sweep(b,[ring(spot(-.1,-.7),.24),ring(spot(0,.3),.2),ring(spot(.1,h*.45),.165),ring(spot(l*.22,h*.84),.14),ring(spot(l*.6,h*1.08),.115),ring(spot(l*.93,h*1.07),.09),ring(spot(l*1.08,h*1.0),.075),ring(spot(l*1.02,h*.95),.06)],new T.Color(oak),
         {sides:9,divisions:46,cavity:.75,ribs:(g,v)=>1+.1*Math.sin(3*g+v*13)+.05*Math.sin(7*g-v*21)})
      for(const v of [.55,.75,.95])piping(ties,Array.from({length:25},(_,i)=>{const g=i*TAU/8,p=spot(l*.012,h*v*.42);return p.add(new V(Math.cos(g)*.19,i*.012,Math.sin(g)*.19))}),.028,0xd0ad7c,4,1)
      // Two long ribbons, so that the wind shows from afar.
      for(const [k,c1] of [[.5,rose],[.72,cream]] as const){
         const p=spot(l*k,h*mix(.98,1.09,k)),f=ties.count
         for(let i=0;i<=8;i++)for(const s of [0,1])ties.point(p.clone().add(new V(-d.z*i*.02,-i*.17,d.x*i*.02)).addScaledVector(d,s*.16),new T.Color(c1).multiplyScalar(1-.03*i),s,i/8,1,i/8,k)
         ties.join(f,1,8)
      }
      for(let i=0;i<5;i++){const g=i*1.3,p=spot(0,0).add(new V(Math.cos(g)*.36,0,Math.sin(g)*.36));wedges.rest(p.x,a.y,p.z,.27,.17+.05*(i%3),{moss:.3,color:hue,size:16})}
      piping(ties,[spot(l*1.02,h*.95),new V(0,top+.02,0)],.03,0xd0ad7c,5,2)
   }else{
      const a=local(from),n=Math.round(a.y/.2)
      for(let i=0;i<n;i++){
         const p=new V(0,top,0).lerp(a,(i+.5)/n),x=i%2
         piping(ties,loop(10,g=>p.clone().add(new V(x?0:Math.sin(g)*.07,Math.cos(g)*.13,x?Math.sin(g)*.07:0))),.022,0x59525f,5,1)
      }
   }
   if(wedges.count)root.add(wedges.mesh(stone(u),'Bell wedges'))
   root.add(b.mesh(bark(u),'Bell pole'),ties.mesh(celPaint(u,'rim=.13;wrap=.2;',{},'P.xz+=A.y*A.y*vec2(sin(t*2.6+P.y*2.+A.z*9.),cos(t*2.1+P.y*1.6))*(.16+.5*wind);'),'Bell cord'))
   return root
}

// Two leaves of the old tree's own wood. The blossom in the middle is the
// lock, and either half of it wakes with one of the bells.
export function orchardGate(u:Fields){
   const root=new T.Group(),lights=[{value:0},{value:0}],doors:T.Group[]=[],high=3.44,wide=2.06
   for(const s of [-1,1]){
      const door=new T.Group(),wood=new Carpenter(60+s),iron=new Draft(),lock=new Draft(),flower=new Draft(),x=(f:number)=>-s*wide*f
      door.position.set(s*wide,0,0)
      for(let i=0;i<7;i++){
         const a=x((i+.5)/7),h=high-.03*(i%2)
         wood.beam(new V(a,.03,0),new V(a,h,0),wide/7*.965,.15,[0x8a5c40,0x7a5038,0x966747][i%3],0,1)
      }
      for(const h of [.5,2.95]){
         wood.beam(new V(x(.02),h,.1),new V(x(.97),h,.1),.2,.07,umber,0,1)
         piping(iron,[new V(x(0),h,.15),new V(x(.7),h,.16),new V(x(.86),h+.16,.16),new V(x(.8),h+.27,.16)],.045,0x3c3540,6,4)
         piping(iron,[new V(x(.7),h,.16),new V(x(.86),h-.16,.16),new V(x(.8),h-.27,.16)],.04,0x3c3540,6,4)
         for(const f of [.1,.32,.54])oval(iron,new V(x(f),h,.19),.05,.05,.03,gilt,{segments:8,steps:3})
      }
      wood.beam(new V(x(.04),.62,.09),new V(x(.95),2.8,.09),.15,.05,umber,0,1)
      // Half a great blossom on each leaf.
      const mid=new V(x(1),1.72,.16)
      loft(lock,[[-.06,.74,.74],[.03,.74,.74],[.07,.66,.66],[.07,0,0]],0x4c4450,{segments:26,steps:1,origin:mid,rotation:new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2),arc:s<0?[-Math.PI,0]:[0,Math.PI]})
      for(let i=0;i<5;i++){
         const a=(i+.5)*TAU/5,d=new V(Math.sin(a),Math.cos(a),0)
         if(d.x*s<-.05)continue
         const slim=Math.abs(d.x)<.05
         petal(flower,mid.clone().add(new V(slim?s*.03:0,0,.09)).addScaledVector(d,.12),mid.clone().add(new V(slim?s*.05:0,0,.09)).addScaledVector(d,.62),new V(d.y,-d.x,0).multiplyScalar(slim?.09:.19),rose,new V(0,0,.07))
      }
      piping(lock,Array.from({length:16},(_,i)=>{const a=i/15*Math.PI;return mid.clone().add(new V(s*Math.sin(a)*.72,Math.cos(a)*.72,.06))}),.035,gilt,6,1)
      // The little bell that answers its big brother.
      const p=new V(x(.42),1.72,.17)
      loft(lock,[[-.05,.25,.25],[.03,.25,.25],[.05,.2,.2],[.05,0,0]],0x4c4450,{segments:18,steps:1,origin:p,rotation:new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2)})
      loft(flower,[[-.13,.12,.05],[-.08,.105,.05],[.05,.075,.045],[.11,.03,.03],[.13,0,0]],0xe6edf5,{segments:14,steps:2,origin:p.clone().add(new V(0,0,.1))})
      const heat=lights[s<0?0:1]
      door.add(wood.mesh(joinery(u),'Door leaf'),iron.mesh(celPaint(u,'rim=.2;'),'Door iron'),lock.mesh(celPaint(u,'rim=.2;'),'Door lock'),flower.mesh(lit(u,heat,'base*=.42+.58*min(1.,heat);add=C*heat*vec3(1.2,.85,.7);rim=.16;'),'Seal lamp'))
      doors.push(door);root.add(door)
   }
   root.userData.lights=lights
   root.userData.move=(f:number)=>{doors[0].rotation.y=1.72*f;doors[1].rotation.y=-1.72*f}
   return root
}

// Living roots, asleep across the way down. There is light behind them, and
// it breathes.
export function curtain(u:Fields){
   const root=new T.Group(),b=new Draft(),veil=new Draft(),r=rng(8181),tint=new T.Color(0x8a624b)
   for(let i=0;i<11;i++){
      const x=mix(-2.3,2.3,(i+r(-.2,.2))/10),h=3.9*Math.sqrt(Math.max(.05,1-(x/2.9)**2)),w=r(.13,.25),line=[]
      for(let j=0;j<=8;j++){const f=j/8;line.push(ring(new V(x+.34*Math.sin(f*5+i*2)+r(-.05,.05),h*(1-f)-.15,.24*Math.sin(f*7+i*1.7)),w*(1-.35*f)*(1+.5*smooth(.85,1,f))))}
      sweep(b,line,tint,{sides:9,divisions:26,cavity:.6,offset:r(0,3),ribs:(a,v)=>1+.13*Math.sin(3*a+v*11)})
   }
   for(let i=0;i<5;i++){
      const y=.45+i*.66,w=2.45*Math.sqrt(Math.max(.1,1-(y/4.3)**2)),line=[]
      for(let j=0;j<=8;j++){const f=j/8;line.push(ring(new V(mix(-w,w,f),y+.34*Math.sin(f*4+i*2.4),.2*Math.sin(f*9+i)+.1),r(.07,.13)))}
      sweep(b,line,tint,{sides:7,divisions:26,cavity:.55,offset:r(0,3),ribs:(a,v)=>1+.12*Math.sin(3*a+v*13)})
   }
   const c=new T.Color(0xffa98c),first=veil.count
   for(let j=0;j<=6;j++)for(let i=0;i<=8;i++){const f=i/4-1,y=j/6*3.8;veil.point(new V(f*2.5*Math.sqrt(Math.max(.02,1-(y/4)**2)),y-.1,-.45),c,f,j/6)}
   veil.join(first,8,6)
   root.add(b.mesh(bark(u),'Sleeping roots'),veil.mesh(celPaint(u,'float breath=.62+.38*sin(t*.9);vec4 fog=texture(randomField,patchUV*vec2(.21,.16)+vec2(t*.006,t*.011));add=C*(.25+1.5*smoothstep(.3,.75,fog.r)*breath)*(1.-smoothstep(.55,1.05,abs(patchUV.x)));diffuseOnly=.6;'),'Light below'))
   return root
}

// A fallen leaf of the great tree, big enough for one. The stem curls up
// at the back and carries a lamp.
export function leafRaft(u:Fields){
   const root=new T.Group(),b=new Draft(),stem=new Draft(),metal=new Draft(),paper=new Draft(),{long:L,half}=leaf,c=new T.Color()
   const comb=(f:number,v:number)=>{const q=(((v-Math.abs(f)*.42)*5.5)%1+1)%1;return Math.abs(q-.5)*2}
   const spot=(f:number,v:number)=>{
      const edge=Math.abs(f),saw=1+.026*smooth(.8,1,edge)*(((v*15)%1+1)%1-.5),w=half(v)*saw
      // Quilted between the veins, and lifted all round like a saucer.
      const quilt=.032*(1-comb(f,v)**2)*smooth(0,.3,edge)*smooth(1,.7,edge)
      return new V(f*w,-.05+quilt+.02*smooth(.14,0,edge)+.26*edge**3.2+.62*Math.max(0,v)**4.5+.2*Math.max(0,-v)**5+.03*Math.sin(v*17+f*3)*edge**3,v*L-.12*Math.max(0,v)**5)
   }
   const cols=26,rows=60
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const f=Math.sin((i/cols-.5)*Math.PI),v=Math.sin((j/rows-.5)*Math.PI),edge=Math.abs(f)
      const vein=smooth(.8,1,comb(f,v))*smooth(1,.75,edge),rib=smooth(.075,.02,edge)
      c.set(0x7d9a41).lerp(new T.Color(0x9aae50),.55*noise(f*2+4,v*5)).lerp(new T.Color(0xd2cd83),Math.max(.62*vein,.9*rib)).lerp(new T.Color(0xc97a62),.62*smooth(.88,1,Math.max(edge,Math.abs(v)**2)))
      b.point(spot(f,v),c,f,v,mix(.86,1,smooth(0,.8,edge)))
   }
   b.join(0,cols,rows,true)
   const r=rng(271)
   for(let i=0;i<16;i++){
      const p=spot(r(-.8,.8),r(-.8,.74)),a=r(0,TAU),d=new V(Math.sin(a),r(-.1,.2),Math.cos(a)).multiplyScalar(r(.05,.08))
      p.y+=.03
      petal(b,p.clone().sub(d),p.clone().add(d),new V(d.z,0,-d.x).multiplyScalar(.62),r()<.4?0xffe4de:0xf3aab6,new V(0,.02,0))
   }
   sweep(stem,[ring(new V(0,-.02,1.7),.012),ring(new V(0,-.04,.7),.03),ring(new V(0,-.05,-.9),.045),ring(new V(0,.1,-2.0),.05),ring(new V(0,.5,-2.52),.044),ring(new V(0,1.16,-2.66),.037),ring(new V(0,1.7,-2.4),.031),ring(new V(0,1.86,-2.0),.026),ring(new V(0,1.7,-1.72),.021),ring(new V(0,1.57,-1.78),.016)],new T.Color(0xa8644c),{sides:8,divisions:70,ribs:(a,v)=>1+.09*Math.sin(3*a+v*9)})
   lantern(metal,paper,new V(0,1.16,-1.8),.42,.06)
   root.add(b.mesh(celPaint(u,'vec3 g=brush(patchUV*vec2(.6,1.1));base*=.88+.34*g.r;if(!gl_FrontFacing)base=mix(base,dye(vec3(.72,.74,.50)),.4);wrap=.24;rim=.22;add=C*.10*day;'),'Leaf'),stem.mesh(celPaint(u,'rim=.17;'),'Leaf stem'),metal.mesh(celPaint(u),'Leaf lamp'),
      paper.mesh(celPaint(u,'add=C*vec3(1.,.72,.38)*mix(1.75,.5,day);rim=.12;spice=.5;'),'Leaf light'))
   return root
}

// A crumb of an isle: turf on top, a broken point of rock below.
export function islet(grass:Draft,rock:Draft,p:V,w:number,d:number,deep:number,r:ReturnType<typeof rng>,petals=.3){
   const seg=26,rows=5,c=new T.Color(1,1,1),k=grass.count,seed=r(0,9),out=(a:number)=>.95+.12*Math.sin(3*a+seed)+.05*Math.sin(5*a-seed*2)
   const q=new V()
   for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
      const a=(i%seg)*TAU/seg,f=j/rows,s=1-(1-f)**1.2,e=Math.min(w,d)*(1-s),x=Math.cos(a)*w*out(a)*s,z=Math.sin(a)*d*out(a)*s
      grass.point(q.set(p.x+x,p.y-.14*smooth(.34,0,e)**2+.012*Math.sin(x*5+z*3)*smooth(0,.4,e),p.z+z),c,9,e,1,petals*(.4+.9*noise((p.x+x)*.8,(p.z+z)*.8)),0)
   }
   grass.join(k,seg,rows)
   const f0=grass.count,cuts=seg*2
   for(let j=0;j<5;j++)for(let i=0;i<=cuts;i++){
      const g=i%cuts,a=g*TAU/cuts,long=(.2+.24*noise(a*3+seed,2)),o=out(a)*(1+[-.12,.04,.09,.075,.03][j]/w)
      grass.point(q.set(p.x+Math.cos(a)*w*o,p.y+[-.05,.03,-.03,-.12,-.16][j]-long*[0,0,.1,.6,1][j],p.z+Math.sin(a)*d*o),c,9,j<1?.1:-long*[0,.1,.4,.8,1.2][j]-.02,j<2?1:mix(.95,.66,(j-2)/2),0,0)
   }
   grass.join(f0,cuts,4)
   const s=Math.min(w,d)
   pillar(rock,p,p.y-.12,p.y-deep,s*.86,new V(),r,.7,r(),1)
   for(let i=0;i<7;i++){
      const a=i*TAU/7+r(-.2,.2),m=.56
      pillar(rock,p.clone().add(new V(Math.cos(a)*w*m,0,Math.sin(a)*d*m)),p.y-r(.1,.22),p.y-deep*r(.34,.72),s*r(.3,.44),new V(-Math.cos(a)*.18,0,-Math.sin(a)*.18),r,.75,r(),r(.88,1.06))
   }
}
export function islets(u:Fields,list:{at:V;w:number;d:number;deep:number}[]){
   const root=new T.Group(),grass=new Draft(),rock=new Draft(),r=rng(777)
   for(const o of list)islet(grass,rock,o.at,o.w,o.d,o.deep,r)
   root.add(grass.mesh(turf(u),'Islet turf'),rock.mesh(cliff(u),'Islet rock'))
   return root
}

/** One of the five petals on the ground where a wind begins, its notch outwards. `level` says how high the ground is there. */
export function token(b:Draft,x:number,z:number,turn:number,from:number,to:number,wide:number,level=(_x:number,_z:number)=>0){
   const s=Math.sin(turn),c=Math.cos(turn),ink=new T.Color(),pale=new T.Color(0xfff1ea),deep=new T.Color(rose)
   shed(b,(along,across,rise,tone)=>{
      const d=mix(from,to,.5+.5*along),w=across*wide/.57,X=x+s*d+c*w,Z=z+c*d-s*w
      b.point(new V(X,level(X,Z)+.03+rise*.22,Z),ink.copy(pale).lerp(deep,smooth(-1.1,.9,along)*(.72+.28*Math.abs(across)/.57)).multiplyScalar(tone),across,.5+.5*along,.981)
   },true)
}
// Where a petal stream begins: a ring of stones with the island's mark,
// and a slow whirl over it that shows which way it means to go.
export function windwell(u:Fields,asks=false){
   const root=new T.Group(),low=new Rocks(asks?91:90),mark=new Draft(),r=rng(asks?91:90),heat={value:.6}
   for(let i=0;i<11;i++){
      const a=(i+r(-.15,.15))*TAU/11
      low.rest(Math.sin(a)*1.02,0,Math.cos(a)*1.02,r(.17,.25),r(.10,.19),{moss:.4,color:hue,size:14})
   }
   for(let i=0;i<5;i++){
      token(mark,0,0,i*TAU/5,.10,.80,.24)
   }
   root.add(low.mesh(stone(u),'Wind stones'),mark.mesh(lit(u,heat,'base*=mix(vec3(.88,.60,.68),vec3(.94,.80,.84),patchUV.y);add=C*vec3(.62,.26,.33)*heat*(.30+.32*patchUV.y)*(1.+.4*sin(t*2.1));rim=.10;'),'Wind mark'))
   root.userData.heat=heat
   return root
}

