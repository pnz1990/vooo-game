import * as T from 'three'
import {V,TAU,clamp,mix,noise,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft,oval} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {STILL,type Shades} from '../../src/render/shadow'
import {cliff,turf} from '../../src/render/soils'
import {blossom,islet} from '../render/props'
import {sheer,shy} from '../../src/render/shy'
import {glowing,lantern,roof,stoneLantern} from './crafts'
import {cap} from './isles'
import {highLanterns} from './lamps'
import {bed as straws,belfry,bells,byCrane,chime,forecourt,lanternPoles,roost,threshold,upon,walls} from './terraces'

// What stands about on the King's Terraces: the bed of the great crane, what
// is left of the bell house, and the red gate before the court.
type Dice=ReturnType<typeof rng>
const vermilion=0xb8503f,rust=0x8f3f36,oak=0x8f6544,umber=0x5d4335,slate=0x4f6076,ridgeInk=0x6d7d92,gilt=0xc98a3f,granite=0xb3a8a4,rope=0xc9a878,cream=0xe2cbb0
const at=(x:number,n:number,y:number)=>new V(x,y,-n)

// ------------------------------------------------------------- the bell house
// Along a wall in metres, out of the yard, and up.
const yard=at(chime.x,chime.n,0)
export const ruin=walls.map(({a,b,thick})=>{
   const p=at(a[0],a[1],0),q=at(b[0],b[1],0),d=q.clone().sub(p),long=d.length()
   d.normalize()
   const out=new V(-d.z,0,d.x)
   if(out.dot(yard.clone().sub(p))>0)out.negate()
   return {p,d,out,long,half:thick/2,on:(s:number,o:number,h:number)=>p.clone().addScaledVector(d,s).addScaledVector(out,o).setY(belfry.y+h)}
})
// How much of it is still standing. It is whole at the corner.
const line=(k:[number,number][],s:number)=>{let i=1;while(i<k.length-1&&k[i][0]<s)i++;const [a,b]=[k[i-1],k[i]];return mix(a[1],b[1],clamp((s-a[0])/(b[0]-a[0])))}
const heights:[number,number][][]=[[[0,2.9],[.9,3.1],[1.3,3.9],[2.5,4.1],[3,3.7],[3.7,4.4],[5,4.7],[5.4,5.4],[6.4,5.6],[8.41,5.8]],[[0,5.8],[2,5.6],[2.5,5],[4,5.1],[4.5,4.4],[6,4.3],[6.6,3.7],[8.2,3.9],[8.8,3.3],[10.34,2.9]]]
export const crest=(i:number,s:number)=>line(heights[i],s)+.10*Math.sin(s*9.1+i)+.06*Math.sin(s*23+2*i)
// What shoulders and pebbles meet.
export function bellBodies(){
   const root=new T.Group(),b=new Draft(),c=new T.Color(1,1,1)
   ruin.forEach((w,i)=>{
      const n=20,k=b.count
      for(let j=0;j<=n;j++){const s=mix(-.1,w.long+.1,j/n),h=crest(i,clamp(s,0,w.long));for(const [o,y] of [[-1,-.8],[-1,h],[1,h],[1,-.8]])b.point(w.on(s,o*(w.half+.04),y),c)}
      for(let j=0;j<n;j++)for(let q=0;q<3;q++){const e=k+4*j+q;b.quad(e,e+1,e+5,e+4)}
      for(const e of [k,k+4*n])b.quad(e,e+1,e+2,e+3)
   })
   const m=new T.Mesh(b.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide}))
   m.name='Bell house';root.add(m)
   root.updateMatrixWorld(true)
   return root
}
interface Kit{wood:Carpenter;stone:Carpenter;plaster:Draft;tiles:Draft;trim:Draft;cords:Draft;metal:Draft;paper:Draft;straw:Draft;bloom:Draft;r:Dice}
function bellHouse(k:Kit){
   const {wood,stone,plaster,r}=k,c=new T.Color()
   ruin.forEach((w,i)=>{
      const on=w.on,cols=Math.round(w.long/.16),rows=16
      // Two faces of plaster, and rubble between them where it has broken.
      for(const face of [-1,1]){
         const first=plaster.count
         for(let j=0;j<=rows;j++)for(let q=0;q<=cols;q++){
            const s=w.long*q/cols,h=mix(.35,crest(i,s)-.06*(1+face),j/rows),worn=smooth(.86,1,j/rows)
            c.setHex(cream).multiplyScalar(mix(.80,1.02,noise(s*.7+i*9,h*.6)))
            plaster.point(on(s,face*(w.half-.05*worn+.035*(noise(s*2.3,h*2+face*5+i)-.5)),h),c,s,h,mix(1,.72,worn)*smooth(.1,.9,h)*.4+.6,j/rows,i*.37+face*.11)
         }
         plaster.join(first,cols,rows,(face>0)===(w.d.clone().cross(up).dot(w.out)>0))
      }
      for(let s=.05;s<w.long;s+=r(.15,.24)){
         const h=crest(i,s),b=r(.09,.15),t=r(.055,.09)
         for(const o of [-.17,.02,.19])if(r()<.86)stone.beam(on(s-b,o*r(.8,1.1),h-.07+r(-.05,.06)),on(s+b,o*r(.8,1.1),h-.05+r(-.05,.08)),t,.085,[0xb98a72,0xa67862,0xc79c80][Math.floor(r(0,3))],r(-.2,.2),1)
      }
      // The footing, two courses of granite.
      for(const [h,step,o] of [[.17,1.05,.10],[.47,.86,.055]] as const)for(let s=(h>.3?-.25:0);s<w.long-.1;s+=step){
         const a=Math.max(-.12,s+.02),b=Math.min(w.long+.12,s+step-.02)
         for(const f of [-1,1])stone.beam(on(a,f*(w.half-.06+o),h-.08),on(b,f*(w.half-.06+o),h-.08),.155,.16,granite,r(-.03,.03),1)
      }
      // Posts, and rails where there is something left to hold up.
      const bays=i?4:3
      for(let q=0;q<=bays;q++){
         const s=w.long*q/bays
         if(i&&!q)continue
         const h=crest(i,s),whole=h>5.2
         wood.beam(on(s,0,-.3),on(s+(whole?0:r(-.06,.10)),whole?0:r(-.04,.04),whole?6.5:h+r(.25,.8)),.165,w.half+.085,vermilion,0,whole?1:.93)
         if(q===bays)break
         for(const y of [.78,2.9,5.15]){
            const e=w.long*(q+1)/bays,high=Math.min(crest(i,s+.3),crest(i,e-.3),crest(i,(s+e)/2))
            if(high<y+.15)continue
            wood.beam(on(s+.1,0,y),on(e-.1,0,y),.085,w.half+.06,y>5?rust:vermilion,0,1)
         }
      }
   })
   cornice(k)
   // Beams that came down lie in the grass by the end of the wall.
   const g=(x:number,n:number,h:number)=>upon(belfry,x,n,h)
   wood.beam(g(88.5,24.4,.12),g(88.7,21.4,.16),.13,.13,vermilion,.3,.96);wood.beam(g(87.4,23.4,.36),g(88.9,22.3,.14),.10,.10,rust,.7,.9)
   for(const [x,n,q] of [[88,25.3,.4],[87.3,25.7,2],[79.6,16.4,1.1],[88.9,20.6,.2]] as const)stone.beam(g(x-.24*Math.cos(q),n-.24*Math.sin(q),.10),g(x+.24*Math.cos(q),n+.24*Math.sin(q),.13),.16,.17,granite,r(0,1),1)
}
// The one corner of the roof that is still up there. Its tiles have begun to
// slide, and a cherry twig has moved in.
function cornice(k:Kit){
   const {wood,tiles,trim,r}=k,[north,west]=ruin,c=new T.Color(),corner=west.p.clone().setY(belfry.y+6.45)
   const sides=[{d:north.d.clone().negate(),o:north.out,long:4.3},{d:west.d,o:west.out,long:3.6}]
   const rise=1.15,run=1.75
   for(const [i,{d,o,long}] of sides.entries()){
      // From the hip to where it broke off: a column of tiles after another.
      const lie=(s:number,f:number,h:number)=>{const x=corner.clone().addScaledVector(d,s).addScaledVector(o,mix(run*.62,-run*.38,f));return x.setY(corner.y-.32+rise*Math.max(0,f)**.86-.5*Math.max(0,-f)+.26*(1-f)**2*smooth(.9,-1.75,s)+h)}
      const pitch=.27
      for(let s=-run*.62;s<long;s+=pitch){
         const hip=(f:number)=>-mix(run*.62,-run*.38,f),from=smooth(long-1.3,long,s)*r(.1,.7),upto=1-smooth(long-.5,long+.2,s)*.3,first=tiles.count,n=7
         for(let j=0;j<=n;j++)for(let q=0;q<=4;q++){
            const f=mix(from,upto,j/n),a=q/4,x=Math.max(s+a*pitch,hip(f)),lap=.03*(1-(f*7)%1)
            c.setHex(slate).multiplyScalar((q===2?1.2:q%2?.96:.72)*mix(.8,1.12,noise(s*3.1+i*7,Math.floor(f*7))))
            tiles.point(lie(x,f,.075*Math.sin(a*Math.PI)+lap),c,a,f,.8,0,s)
         }
         tiles.join(first,4,n,i===1)
         if(Math.round(s/pitch)%2===0&&s>.1)wood.beam(lie(s,-.06,-.12),lie(s,.98,-.12),.05,.06,umber,0,1)
      }
      wood.beam(corner.clone().addScaledVector(d,-.7).addScaledVector(o,.02).add(new V(0,-.12,0)),corner.clone().addScaledVector(d,long*.92).addScaledVector(o,.02).add(new V(0,-.12,0)),.13,.13,vermilion,0,1)
   }
   const [p,q]=[sides[0],sides[1]],hipAt=(f:number)=>corner.clone().addScaledVector(p.o,mix(run*.62,-run*.38,f)).addScaledVector(q.o,mix(run*.62,-run*.38,f)).setY(corner.y-.32+rise*f**.86+.26*(1-f)**2+.09)
   piping(trim,Array.from({length:8},(_,j)=>hipAt(j/7)),.085,ridgeInk,6,2)
   oval(trim,hipAt(0).add(new V(0,.05,0)),.13,.13,.13,ridgeInk,{segments:10,steps:6})
   // A little wind bell hangs from the tip.
   const e=hipAt(0);piping(k.metal,[e,e.clone().add(new V(0,-.42,0))],.012,gilt,4,1)
   loft(k.metal,[[-.16,.10,.10],[-.10,.085,.085],[.02,.06,.06],[.07,0,0]],gilt,{segments:10,steps:1,origin:e.clone().add(new V(0,-.46,0))})
}
// Three pipes under a roof of their own. They are lit from elsewhere.
export const chimeFrame={wide:.92,tall:2.72,hang:2.34}
function chimeStand(k:Kit){
   const {wood}=k,g=(x:number,h:number,z=0)=>new V(chime.x+x,chime.y+h,-chime.n+z),{wide:w,tall}=chimeFrame
   for(const s of [-1,1]){
      wood.beam(g(s*w,-.4),g(s*w*.97,tall),.075,.085,vermilion,0,.95)
      k.stone.beam(g(s*w,-.2),g(s*w,.14),.17,.17,granite,.4,.9)
      wood.beam(g(s*w,tall-.52),g(s*(w-.34),tall-.06),.04,.05,rust,0,1)
   }
   wood.beam(g(-w-.34,tall-.05),g(w+.34,tall-.05),.075,.085,vermilion,0,1);wood.beam(g(-w,tall-.44),g(w,tall-.44),.045,.05,rust,0,1)
   for(const x of [-.46,.46])wood.beam(g(x,tall+.02,-.42),g(x,tall+.02,.42),.04,.05,umber,0,1)
   roof(k.tiles,k.trim,g(0,tall+.06),1.36,.62,.46,0)
}
// ------------------------------------------------------------ the crane's bed
function bed(k:Kit){
   const {straw,r}=k,c=new T.Color(),tones=[0xc7a468,0xb08c55,0xd9bf84,0x9c7a4b,0xe3cb93],{long,wide}=straws
   const spot=(a:number,q:number,h:number)=>{const p=byCrane(Math.cos(a)*long*q-.12,Math.sin(a)*wide*q);return p.setY(cap(roost,p.x,-p.z)+h)}
   const cols=64,rows=12,first=straw.count
   // The wall of it, thick as an arm is long, over a floor of trodden straw.
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const a=i*TAU/cols,b=mix(-.25,Math.PI,j/rows),lump=.82+.36*noise(Math.cos(a)*3+5,Math.sin(a)*3+j*.2),q=1.02+.17*Math.cos(b),h=Math.max(.10*(j/rows),.46*Math.sin(b)*lump)-.02
      c.setHex(tones[1]).multiplyScalar(mix(.62,1,Math.sin(Math.max(0,b)))*mix(.8,1.1,noise(a*22,j*2.1)))
      straw.point(spot(a,j===rows?.8:q,h),c,a*9,j/rows,mix(.7,1,Math.sin(Math.max(0,b))),0,.5)
   }
   straw.join(first,cols,rows,true)
   const f0=straw.count
   for(let j=0;j<=3;j++)for(let i=0;i<=32;i++){const a=i*TAU/32,q=.84*(1-j/3);c.setHex(tones[3]).multiplyScalar(mix(.75,1,noise(i*1.7,j*3)));straw.point(spot(a,q,.09+.03*noise(i,j*5)),c,a*9,j/3,.7,0,.5)}
   straw.join(f0,32,3,true)
   for(let i=0;i<940;i++){
      const a=r(0,TAU),b=r(-.1,2.5),q=1.02+.18*Math.cos(b),h=.46*Math.sin(b),p=spot(a,q,Math.max(.02,h)*r(.85,1.12)),e=spot(a+.05,q,Math.max(.02,h)).sub(spot(a-.05,q,Math.max(.02,h))).normalize()
      const out=spot(a,1.4,0).sub(spot(a,.6,0)).setY(0).normalize(),d=e.multiplyScalar(r()<.5?1:-1).addScaledVector(out,r(-.5,.6)).add(new V(0,r(-.16,.34),0)).normalize(),l=r(.30,.72),w=r(.011,.021),side=new V().crossVectors(d,up).normalize().lerp(up,r(0,.8)).normalize(),n=straw.count,bow=r(.02,.10)
      c.setHex(tones[Math.floor(r(0,5))]).multiplyScalar(r(.82,1.1))
      for(let j=0;j<=3;j++){const f=j/3,m=p.clone().addScaledVector(d,(f-.4)*l).add(new V(0,bow*Math.sin(f*Math.PI)+.02,0)),t=w*(1-.75*f*f);for(const s of [-1,1])straw.point(m.clone().addScaledVector(side,s*t),c,s,f,1,0,r(0,.4))}
      for(let j=0;j<3;j++)straw.quad(n+2*j,n+2*j+1,n+2*j+3,n+2*j+2)
   }
   // Down of her own, and petals that have blown in.
   for(let i=0;i<46;i++){
      const a=r(0,TAU),p=spot(a,r(.86,1.26),r(.10,.50)),d=new V(r(-1,1),r(-.1,.4),r(-1,1)).normalize().multiplyScalar(r(.06,.12)),white=i%3===0
      petal(k.bloom,p.clone().sub(d),p.clone().add(d.multiplyScalar(white?1.9:1)),new V(d.z,.02,-d.x).multiplyScalar(white?.34:.62),white?0xe6ddd6:r()<.4?0xffe0da:0xf0a3b0,new V(0,.03,0))
   }
}
// ---------------------------------------------------------------- the red gate
// Before the way up to the court, with a rope across for luck.
function redGate(k:Kit){
   const {wood,stone,trim,cords}=k,y=cap(forecourt,threshold.x,threshold.n),g=(x:number,h:number,z=0)=>new V(threshold.x+x,y+h,-threshold.n+z)
   for(const s of [-1,1]){
      wood.beam(g(s*2.52,-.6),g(s*2.30,4.5),.21,.21,vermilion,0,.94)
      stone.beam(g(s*2.53,-.3),g(s*2.50,.30),.36,.36,granite,.2,.9)
      wood.beam(g(s*2.92,-.5,.0),g(s*2.42,1.7,0),.09,.12,rust,0,.95)
   }
   wood.beam(g(-2.86,3.62),g(2.86,3.62),.13,.16,vermilion,0,1)
   wood.beam(g(0,3.7),g(0,4.42),.12,.10,vermilion,0,1)
   // The top beam bends up at its ends and wears black.
   const lift=(x:number)=>.05*x*x*Math.abs(x)*.42
   for(const [h,half,ink] of [[4.50,.15,vermilion],[4.74,.12,0x3c3540]] as const){const n=10;for(let i=0;i<n;i++){const a=mix(-3.35,3.35,i/n),b=mix(-3.35,3.35,(i+1)/n);wood.beam(g(a,h+lift(a)),g(b+.03,h+lift(b)),half,half*1.45,ink,0,1)}}
   for(const s of [-1,1])oval(trim,g(s*3.4,4.74+lift(3.4)),.10,.15,.20,gilt,{segments:10,steps:6})
   const sag=(x:number)=>3.18-.34*(1-(x/2.3)**2),strand=(q:number)=>Array.from({length:41},(_,i)=>{const x=mix(-2.34,2.34,i/40),a=i*.95+q*Math.PI;return g(x,sag(x)+.055*Math.sin(a),.24+.055*Math.cos(a))})
   for(const q of [0,1])piping(cords,strand(q),.062,q?0xd6bd8c:rope,6,1)
   for(let i=0;i<6;i++){
      const x=-1.75+i*.7,p=g(x,sag(x)-.06,.25),first=cords.count
      ;[[0,0],[.05,-.17],[-.05,-.20],[.06,-.40],[-.04,-.43],[.07,-.66]].forEach(([a,b],j)=>{for(const s of [-1,1])cords.point(p.clone().add(new V(a+s*.10*(1-.06*j),b,0)),new T.Color(i%2?0xf3e4c8:0xf0c2c0),s,j/5,1,.05+j/5,i*.3)})
      for(let j=0;j<5;j++)cords.quad(first+2*j,first+2*j+1,first+2*j+3,first+2*j+2)
   }
   for(const {x,n,turn:q} of lanternPoles){
      const p=upon(forecourt,x,n),d=new V(Math.sin(q),0,Math.cos(q))
      wood.beam(p.clone().add(new V(0,-.4,0)),p.clone().add(new V(0,2.9,0)),.10,.10,oak,0,.86)
      wood.beam(p.clone().addScaledVector(d,-.25).add(new V(0,2.66,0)),p.clone().addScaledVector(d,.95).add(new V(0,2.8,0)),.065,.075,oak)
      wood.lash(p.clone().add(new V(0,2.62,0)),.09,.018,3.4)
      lantern(k.metal,k.paper,p.clone().addScaledVector(d,.72).add(new V(0,2.02,0)),.66,.24,q)
   }
}
// A garland of blossom that has climbed the broken wall.
function garland(k:Kit){
   const {r}=k
   ruin.forEach((w,i)=>{
      for(let j=0;j<(i?92:70);j++){
         const s=w.long*Math.sqrt(r(0,1))*(i?1:1),q=i?w.long-s:s,h=crest(i,q)-Math.abs(r(-1,1))**1.7*r(.3,2.2),face=r()<.6?-1:1,o=w.out.clone().multiplyScalar(face),p=w.on(q,face*(w.half+.05),Math.max(.6,h)),x=w.d.clone().applyAxisAngle(o,r(0,TAU))
         const tilt=o.clone().add(new V(r(-.5,.5),r(0,.8),r(-.5,.5))).normalize(),a=x.addScaledVector(tilt,-x.dot(tilt)).normalize()
         blossom(k.bloom,p,a,new V().crossVectors(tilt,a),r(.075,.14),[0xf6b9c0,0xffdcd6,0xe98fa0][Math.floor(r(0,3))])
      }
   })
}
const plasterPaint=/*glsl*/`
   vec3 g=brush(P.xy*.23+P.z*.31),h=brush(P.zy*.62+P.x*.47);
   float worn=texture(randomField,patchUV*vec2(.031,.043)+A.z).g+.36*smoothstep(.70,1.,A.y)+.10*(texture(randomField,patchUV*vec2(.17,.21)+A.z).r-.5);
   float off=smoothstep(.665,.68,worn+.04*(h.g-.5));
   base*=.86+.26*g.r+.08*h.r;
   // Rain has drawn grey streaks down from every beam.
   float streak=texture(randomField,vec2(patchUV.x*.31,patchUV.y*.022)+A.z*.7).b;
   base=mix(base,base*dye(vec3(.83,.79,.84)),.45*smoothstep(.42,.86,streak));
   vec2 q=abs(fract(patchUV*vec2(5.4,5.)+.16*sin(patchUV.yx*vec2(2.3,1.7)))-.5);
   float lath=smoothstep(.17,.09,min(q.x,q.y));
   vec3 clay=mix(dye(vec3(.62,.475,.40)),dye(vec3(.755,.62,.47)),lath)*(.82+.3*h.r);
   base=mix(base,clay,off);
   // A lit edge where the plaster has broken away.
   base*=1.+.20*smoothstep(.635,.665,worn+.04*(h.g-.5))*(1.-off);
   ao*=mix(1.,.80,off*(1.-lath));
   float moss=smoothstep(.55,.8,texture(randomField,P.xz*.21+P.y*.13).r+.34*smoothstep(.9,.2,patchUV.y));
   base=mix(base,dye(vec3(.44,.47,.30))*(.8+.4*g.r),moss*.6);
   wrap=.14;rim=.15;`
export function ballroom(u:Fields,shades?:Shades){
   const root=new T.Group(),dice=rng(5501),k:Kit={wood:new Carpenter(9107,8),stone:new Carpenter(9108,8),plaster:new Draft(),tiles:new Draft(),trim:new Draft(),cords:new Draft(),metal:new Draft(),paper:new Draft(),straw:new Draft(),bloom:new Draft(),r:dice}
   root.name='King’s Terraces'
   bellHouse(k);chimeStand(k);bed(k);redGate(k);garland(k)
   // Every bell has a stone of its own to hang from.
   const grass=new Draft(),rock=new Draft()
   for(const o of highLanterns)stoneLantern(rock,k.paper,o)
   for(const o of bells)islet(grass,rock,o.from.clone().add(new V(0,.85+.30*o.size,0)),.80+.52*o.size,.72+.48*o.size,1+.65*o.size,dice)
   root.add(k.wood.mesh(joinery(u,sheer),'Terrace timber'),grass.mesh(turf(u),'Bell stones'),rock.mesh(cliff(u),'Rock of the bell stones'),k.stone.mesh(celPaint(u,sheer+'vec3 g=brush(P.xz*.9+P.y*.7),h=brush(P.xy*.21+P.z*.33);base*=.72+.42*g.r+.16*h.b;base=mix(base,dye(vec3(.47,.50,.32))*(.7+.5*g.g),.7*smoothstep(.50,.78,h.g+.30*n.y)*step(.5,1.-A.z));rim=.15;wrap=.12;'),'Terrace stone'),k.plaster.mesh(celPaint(u,sheer+plasterPaint),'Bell house plaster'),
      k.tiles.mesh(celPaint(u,sheer+'vec3 stroke=brush(P.xz*.3+P.y*.2);base*=.86+.5*stroke.r;rim=.2;'),'Terrace tiles'),k.trim.mesh(celPaint(u,sheer+'rim=.2;'),'Terrace trim'),
      k.metal.mesh(celPaint(u,shy+'rim=.18;'),'Terrace metal'),k.paper.mesh(glowing(u),'Terrace lanterns'),
      k.straw.mesh(celPaint(u,'vec3 g=brush(P.xz*1.7+P.y*2.3),h=brush(patchUV*vec2(3.1,.4));base*=mix(1.,.66+.7*g.r,step(.45,A.z))*(.9+.2*h.g);wrap=.24;rim=.16;add=base*.07*day;'),'Bed of straw'),
      k.cords.mesh(celPaint(u,shy+'rim=.13;wrap=.24;add=base*.08*day;',{},'P+=vec3(sin(t*2.3+A.z*9.+A.y*3.),0.,cos(t*1.9+A.z*7.+A.y*2.))*A.y*A.y*(.08+.24*wind);'),'Terrace ropes'),
      k.bloom.mesh(celPaint(u,shy+'wrap=.42;rim=.18;add=base*vec3(.16,.10,.09)*mix(.4,1.,day);'),'Terrace blossoms'))
   for(const m of root.children as T.Mesh[]){m.userData.viewDistance=170;if(['Terrace metal','Terrace lanterns','Terrace ropes','Terrace blossoms'].includes(m.name))m.userData.noShade=true}
   shades?.register(root,STILL)
   return root
}
