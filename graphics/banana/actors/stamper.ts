import * as T from 'three'
import {V,TAU,clamp,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Label} from '../stage/tower'
import {flatOn,inkOf,mark} from '../stage/labels'
import type {Stamper} from '../game/stamper'

// A rubber stamp on two short legs. The turned handle is its head, with a
// brass collar for a scarf, and it is proud of the picture on its foot.
const wood=new T.Color(0xb4743a),light=new T.Color(0xd59a55),brass=new T.Color(0xd2a945),rubber=new T.Color(0x5b2d2a)
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1)
const line:[number,number][]=[[.30,.02],[.302,.30],[.32,.335],[.37,.345],[.40,.335],[.405,.36],[.43,.375],[.47,.37],[.50,.33],[.525,.22],[.56,.165],[.62,.145],[.70,.150],[.78,.185],[.88,.245],[.99,.280],[1.10,.270],[1.20,.215],[1.265,.13],[1.29,.05],[1.292,0]]
const radius=(y:number)=>{for(let i=1;i<line.length;i++)if(y<=line[i][0]){const [a,r]=line[i-1],[b,s]=line[i];return mix(r,s,clamp((y-a)/Math.max(.001,b-a)))}return 0}
function trunk(m:Label){
   const b=new Draft(),ink=new T.Color(inkOf[m][0])
   loft(b,line.map(([y,r])=>[y,r,r]),wood,{segments:34,steps:2,pigment:(c,a,y)=>{
      if(y<.372){c.copy(rubber);return}
      if(y<.505){c.copy(ink);return}
      if(y>.545&&y<.60){c.copy(brass);return}
      c.copy(wood).lerp(light,.5+.5*Math.sin(y*46+1.7*Math.sin(a*2)));if(y>1.2)c.lerp(light,smooth(1.2,1.28,y)*.6)
   }})
   // Its picture on the brow, and the same one below, in rubber.
   mark(b,m,flatOn(new V(0,.445,.372),X,Y,Z),.052,0xf6ecd2,0xe0c890)
   mark(b,m,flatOn(new V(0,.305,0),X,Z,new V(0,-1,0)),.24,0x8d463e,0x6a322c)
   return b
}
function face(kind:'calm'|'keen'|'dizzy'){
   const b=new Draft(),on=(x:number,y:number,o=0)=>{const r=radius(y);return new V(x,y,Math.sqrt(Math.max(.001,r*r-x*x))+o)}
   for(const s of [-1,1]){
      const e=on(.095*s,1.0)
      if(kind==='dizzy'){for(const k of [-1,1])piping(b,[e.clone().add(new V(-.04,-.04*k,.004)),e.clone().add(new V(.04,.04*k,.004))],.011,0x3a201a,6,2);continue}
      const big=kind==='keen'?1.16:1
      oval(b,e.clone().add(new V(0,0,-.014)),.056*big,.068*big,.026,0xfff8e8,{segments:16,steps:8});oval(b,e.clone().add(new V(-.008*s,-.004,.012)),.027,.038,.016,0x2c1a18,{segments:12,steps:6});oval(b,e.clone().add(new V(.004,.014,.026)),.009,.011,.005,0xffffff,{segments:6,steps:4})
      if(kind==='calm')oval(b,e.clone().add(new V(0,.032,.002)),.06,.038,.028,0xb4743a,{segments:14,steps:7})
      piping(b,[on(.04*s,1.10+(kind==='keen'?.03:.01),.006),on(.095*s,1.12+(kind==='keen'?.035:.012),.006),on(.15*s,1.095+(kind==='keen'?.02:0),.004)],.011,0x5a3420,6,3)
   }
   oval(b,on(0,.945,.02),.032,.028,.03,0xc98a4a,{segments:12,steps:7})
   if(kind==='keen')oval(b,on(0,.868,-.01),.05,.034,.02,0x4a1f1c,{segments:14,steps:7})
   else if(kind==='calm')piping(b,[on(-.06,.882,.004),on(-.02,.862,.006),on(.03,.862,.006),on(.07,.89,.004)],.0095,0x4a2a1c,6,4)
   else oval(b,on(0,.872,-.006),.028,.022,.014,0x4a1f1c,{segments:10,steps:6})
   for(const s of [-1,1])oval(b,on(.165*s,.93,-.008),.03,.019,.013,0xe58a58,{segments:10,steps:5})
   return b
}
function leg(){
   const b=new Draft()
   piping(b,[new V(0,.02,0),new V(0,-.13,.012),new V(0,-.27,0)],.034,0x8a5a30,8,4)
   loft(b,[[-.325,.055,.085,0,.03],[-.316,.072,.108,0,.03],[-.285,.066,.098,0,.027],[-.25,.042,.046,0,.004],[-.235,.034,.034]],0x5a3420,{segments:16,steps:2})
   return b
}
function arm(s:number){
   const b=new Draft()
   piping(b,[new V(0,0,0),new V(.08*s,-.05,.01),new V(.13*s,-.15,.03),new V(.12*s,-.24,.07)],.025,0x8a5a30,8,5)
   oval(b,new V(.118*s,-.27,.08),.045,.048,.042,0xf6ecd2,{segments:12,steps:7})
   return b
}
interface Body{root:T.Group;tilt:T.Group;faces:Record<'calm'|'keen'|'dizzy',T.Mesh>;legs:T.Group[];arms:T.Group[];stars:T.Group}
export class Stampers{
   readonly root=new T.Group()
   private bodies:Body[]
   constructor(u:Fields,readonly actors:readonly Stamper[]){
      this.root.name='Stamps with feet'
      const paint=celPaint(u,'rim=.20;wrap=.16;spice=.28;'),plain=celPaint(u,'rim=.14;wrap=.2;spice=.2;'),bright=celPaint(u,'diffuseOnly=1.;add=base*.6;')
      const trunks=new Map(([1,2,3] as const).map(k=>[k as Label,trunk(k).geometry()])),faces={calm:face('calm').geometry(),keen:face('keen').geometry(),dizzy:face('dizzy').geometry()},legs=leg().geometry(),arms=[arm(-1).geometry(),arm(1).geometry()]
      const star=new Draft();mark(star,2,flatOn(new V(),X,Y,Z),.075,0xffd34a,0xe0a030);const twinkle=star.geometry()
      const mesh=(g:T.BufferGeometry,m:T.Material,name:string)=>{const o=new T.Mesh(g,m);o.name=name;return o}
      this.bodies=actors.map(a=>{
         const root=new T.Group(),tilt=new T.Group(),stars=new T.Group(),f={calm:mesh(faces.calm,plain,'Stamp face'),keen:mesh(faces.keen,plain,'Stamp stare'),dizzy:mesh(faces.dizzy,plain,'Stamp dizzy')}
         tilt.add(mesh(trunks.get(a.mark)!,paint,'Stamp'),f.calm,f.keen,f.dizzy)
         const ls=[-1,1].map(s=>{const g=new T.Group();g.position.set(.13*s,.325,0);g.add(mesh(legs,paint,'Stamp leg'));tilt.add(g);return g})
         const as=[-1,1].map((s,i)=>{const g=new T.Group();g.position.set(.145*s,.70,.02);g.add(mesh(arms[i],paint,'Stamp arm'));tilt.add(g);return g})
         for(let i=0;i<3;i++){const s=mesh(twinkle,bright,'Star'),g=i/3*TAU;s.position.set(Math.cos(g)*.34,0,Math.sin(g)*.34);stars.add(s)}
         root.add(tilt,stars);root.name='Stamp · '+a.def.id;this.root.add(root)
         return {root,tilt,faces:f,legs:ls,arms:as,stars}
      })
   }
   update(t:number,eye:V,seen:(at:V)=>boolean){
      this.actors.forEach((e,i)=>{
         const {root,tilt,faces,legs,arms,stars}=this.bodies[i]
         root.visible=eye.distanceToSquared(e.p)<60*60&&seen(e.p)
         if(!root.visible)return
         const {low,lying,lift}=e,leap=e.mood==='leap',walk=e.mood==='walk'
         // Squeezed before the jump, stretched in the air, flat when it lands.
         const land=Math.exp(-e.struck*9)*Math.cos(e.struck*26)*Number(e.struck<1),tall=1-.24*low+.14*Number(leap)*Math.sin(Math.min(1,e.clock/.58)*Math.PI)-.26*land-(walk?.10*Math.max(0,1-lift/.05):0)
         root.position.copy(e.p);root.position.y+=lift;root.rotation.set(0,e.yaw,0)
         tilt.scale.set(1/Math.sqrt(tall),tall,1/Math.sqrt(tall))
         tilt.rotation.set((leap?.20:0)-.10*low+lying*1.42,0,.06*Math.sin(e.walked*4.4)*Number(walk)+.07*Math.sin(t*3+i)*Number(e.mood==='proud'))
         tilt.position.y=lying*.30
         const kind=lying>.1?'dizzy':e.mood==='spot'||leap?'keen':'calm'
         for(const k of ['calm','keen','dizzy'] as const)faces[k].visible=k===kind
         const up=leap?1:0
         // In the air it pulls its legs in: the picture goes first.
         legs.forEach((l,k)=>{const s=k?1:-1;l.rotation.set(-.9*up+.35*lying*s*Math.sin(t*9+k)+.3*Math.sin(e.walked*4.4)*s*Number(walk),0,s*.10);l.scale.setScalar(1-.45*up)})
         arms.forEach((l,k)=>{const s=k?1:-1;l.rotation.set(0,0,s*(leap?2.2:e.mood==='proud'?1.5+.3*Math.sin(t*8):low*.7+lying*1.1+.10*Math.sin(t*2.3+k)))})
         stars.visible=lying>.5
         if(stars.visible){stars.position.set(0,.95+.03*Math.sin(t*6),.62);stars.rotation.y=t*4;for(const s of stars.children)s.rotation.y=-t*4}
      })
   }
}
