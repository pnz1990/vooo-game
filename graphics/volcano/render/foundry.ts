import * as T from 'three'
import {TAU,V,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import type {Run} from '../game/run'
import type {Slab} from '../game/places'
import {hall,organ} from '../stage/mountain'

const iron=0x302840,blue=0x1f5a60,green=0x51877a,copper=0xac5634,brass=0xe39643,gold=0xffcf78
const hot=0xff6813,reed=0x9bffef
type Shape=[number,number][]
const radial=(a:number,d:number,y:number)=>new V(Math.sin(a)*d,y,Math.cos(a)*d)
const rotate=(p:V,a:number,d:number,h:number)=>radial(a,d,h).add(p)

// Every part shares the same pigment and inlay. A hot aperture gets a
// turbulent flame, a reed gets the state of its own key. Both light the
// surrounding masonry through the same lamp atlas as the braziers.
function enamel(u:Fields,voices:V){
   const m=material(u,/* glsl */`
      float near=distance(cameraPosition,P);
      if(near<6.7){
         vec3 toward=followTarget.xyz-cameraPosition;
         float f=dot(P-cameraPosition,toward)/max(.1,dot(toward,toward));
         float clearance=length(P-cameraPosition-toward*f);
         float veil=max(smoothstep(.59,1.2,clearance),smoothstep(.81,.971,f));
         if(rand(gl_FragCoord.xy)>min(smoothstep(.92,1.68,near),veil))discard;
      }
      vec3 fleck=texture(randomField,(P.xz+vec2(.47,.71)*P.y)*.29).rgb;
      vec3 brushwork=brush((P.xz+P.y*vec2(.5,.843))*.15);
      float aged=smoothstep(.38,.71,.5*fleck.g+.31*fleck.b+.27*brushwork.x);
      float isGold=step(.18,C.r)*step(C.b,C.r*.5);
      base=mix(C,C*vec3(.37,.66,.69)+vec3(.009,.031,.023),aged*.54*isGold);
      base*=.618+.31*(fleck.b-.5)+.41*brushwork.y;
      n=normalize(n+.1*(fleck-.5));
      ao=A.x;rough=.97;rim=.21;
      if(A.y>.5){
         float v=A.z<1.5?voice.x:A.z<2.5?voice.y:voice.z;
         if(A.y>1.5){
            float flicker=texture(randomField,P.xz*.18+P.y*.086-t*.099).b;
            float band=sin(P.y*2.7-4.*t+3.*flicker);
            add=vec3(2.28,.27,.006)*(.46+.61*flicker+.17*band);
            add+=vec3(1.85,.86,.13)*smoothstep(.39,.96,.6*flicker+.38*band);
         }else{
            vec3 ink=v<0.?vec3(1.,.405,.056):vec3(.059,.92,.74);
            float cut=smoothstep(4.6,5.83,length(P.xz-vec2(24.,-70.8)));
            float beam=mix(.66,(.054+.235*pow(patchUV.y,2.)),cut);
            add=ink*abs(v)*(.8+.31*fleck.g)*beam;
            base=vec3(.048,.088,.124)*(.5+.41*fleck.b);
         }
      }
   `,{voice:{value:voices}})
   m.fragmentShader='uniform vec3 voice;\n'+m.fragmentShader
   return m
}
function press(b:Draft,p:V,shape:Shape,tint:number,segments=24,lit=0,rank=0){
   loft(b,shape.map(([h,w])=>[h,w,w]),tint,{origin:p,steps:1,segments,
      mask:(_a,_h,t)=>[.77+.23*Math.sin(t*Math.PI),lit,rank]})
}
function band(b:Draft,p:V,h:number,r:number,depth:number,tint:number,segments=24,lit=0,rank=0){
   const q=Math.min(r*.23,depth*.4)
   press(b,p,[[h-depth*.5,r-q],[h-depth*.28,r],[h+depth*.28,r],[h+depth*.5,r-q]],tint,segments,lit,rank)
}
function rim(b:Draft,p:V,y:number,r:number,rivets:number,size:number,tint:number){
   for(let i=0;i<rivets;i++)oval(b,rotate(p,i*TAU/rivets,r,y),size,size,size,tint,{steps:3,segments:6})
}
// Curved, pointed lancets laid on a cylinder. The centre shines through
// two layers of gilded, shaded reveals.
function windowOn(b:Draft,p:V,r:number,a:number,y:number,w:number,h:number,c:number,lit=0,rank=0){
   const k=b.count,ink=new T.Color(c)
   for(const f of [0,.08,.54,.68,.82,1]){
      const width=f>.53?Math.max(.014,Math.cos((f-.53)*3.32)**.8):f===0?.88:1
      for(let i=-2;i<=2;i++)b.point(rotate(p,a+i*width*w*.25/r,r,y+f*h),ink,i*.25+.5,f,1,lit,rank)
   }
   b.join(k,4,5)
}
function gear(b:Draft,r:number,teeth:number){
   const p=new V()
   band(b,p,0,r-.085,.43,iron,teeth*2)
   for(const h of [-.203,.203])band(b,p,h,r-.11,.11,brass,teeth*2)
   for(let i=0;i<teeth;i++){
      const a=i*TAU/teeth,q=TAU/teeth*.265
      loft(b,[[-.186,r-.14,r-.14],[-.129,r+.11,r+.11],[.129,r+.11,r+.11],[.186,r-.14,r-.14]],i%5?copper:brass,
         {segments:3,steps:1,arc:[a-q,a+q]})
      for(const s of [-1,1]){
         const k=b.count,c=new T.Color(0x643039),side=a+s*q
         for(const [y,d] of [[-.186,r-.14],[-.129,r+.11],[.129,r+.11],[.186,r-.14]])b.point(radial(side,d,y),c)
         b.quad(k,k+1,k+2,k+3,s===1)
      }
   }
}
function chimney(b:Draft){
   const p=new V(hall.x,0,-hall.n)
   press(b,p,[[7.96,4.83],[9.44,4.42],[9.52,4.52],[10.6,4.44],[11.94,4.38],[13.74,4.56],[15.23,4.51],[18.45,4.44],[19.66,4.7],[20.24,4.13]],blue,72)
   for(const [y,w] of [[9.71,4.62],[11.14,4.53],[16.29,4.68],[18,4.62],[19.52,4.83]]){
      band(b,p,y,w,.41,iron,72)
      for(const f of [-.19,.19])band(b,p,y+f,w+.047,.123,brass,72)
      rim(b,p,y,w,36,.094,gold)
   }
   for(let i=0;i<12;i++){
      const a=i*TAU/12,bow=a+TAU/24
      windowOn(b,p,4.58,a,11.24,1.98,4.88,brass)
      windowOn(b,p,4.617,a,11.18,1.8,4.68,iron)
      windowOn(b,p,4.64,a,11.41,1.44,4.16,hot,2)
      for(let bar=-1;bar<=1;bar++)piping(b,[rotate(p,a+bar*.102,4.714,11.21),rotate(p,a+bar*.102,4.714,bar===0?15.71:15.04)],.046,iron,6,1)
      const points=[[8.01,5.66],[8.91,5.59],[9.37,5.14],[9.86,4.69],[11.64,4.68],[15.5,4.67],[16.37,4.18]]
      piping(b,points.map(([y,r])=>rotate(p,bow,r,y)),.167,copper,10,3)
      for(const y of [10.17,11.64,15.36])band(b,rotate(p,bow,4.68,0),y,.213,.21,gold,10)
      for(let k=-1;k<=1;k++){
         const f=a+.115*k
         windowOn(b,p,4.66,f,18.24,.39,k? .72:1.03,iron)
         windowOn(b,p,4.674,f,18.29,.226,k?.52:.82,hot,2)
      }
   }
   // A waist of gold and a crown of old enamel just below the jumping lip.
   band(b,p,19.96,4.57,.33,copper,72)
   band(b,p,20.11,4.43,.12,gold,72)
   press(b,p,[[20.04,4.22],[20.24,4.447],[20.38,4.397],[20.6,4.07],[20.631,.005]],iron,72)
   press(b,p,[[20.34,4.414],[20.42,4.384],[20.48,4.333],[20.63,4.115],[20.63,3.95],[20.5,3.91]],brass,72)
   for(const d of [1.54,1.65,2.37,3.48,3.81]){
      press(b,p,[[20.637,d],[20.637,d-.048]],d===1.54||d===3.81?gold:copper,72)
   }
   for(let i=0;i<18;i++){
      const a=i*TAU/18
      const k=b.count,c=new T.Color(i%3===0?brass:green)
      for(const [angle,d] of [[a,3.386],[a+.061,2.68],[a,1.84],[a-.061,2.68]])
         b.point(rotate(p,angle,d,20.641),c)
      b.quad(k,k+1,k+2,k+3)
      const j=b.count
      for(const [angle,d] of [[a,3.074],[a+.029,2.68],[a,2.018],[a-.029,2.68]])
         b.point(rotate(p,angle,d,20.65),new T.Color(iron))
      b.quad(j,j+1,j+2,j+3)
      oval(b,rotate(p,a,3.639,20.63),.072,.043,.072,brass,{steps:3,segments:6})
   }
}

function organPipes(b:Draft){
   const rngPipe=rng(924),p=new V(organ.x,0,-organ.n)
   for(let i=0;i<23;i++){
      const a=1.29+i*.142,rank=i<7?3:i<15?2:1
      const off=Math.abs(i-11),height=22.43+.363*(8-off)+1.69*Math.cos(i*.973)+rngPipe(-.18,.18)
      const r=.362+(i%3===0?.071:0),o=rotate(p,a,6.49,0)
      press(b,o,[[11.72,r*1.12],[15,r*1.06],[18.6,r],[height-.65,r],[height-.32,r*1.1],[height-.125,r*1.4]],i%3===0?copper:i%3===1?blue:green,16)
      press(b,o,[[height-.21,r*1.27],[height-.14,r*1.399],[height,r*1.48],[height+.044,r*1.2],[height-.06,r*.99]],brass,16)
      press(b,o,[[height-.06,r],[height-.45,r*.93],[height-.455,.001]],iron,16)
      for(const y of [15.66,19.35,height-.74]){
         band(b,o,y,r*1.18,.28,iron,16)
         band(b,o,y+.1,r*1.24,.08,gold,16)
      }
      const side=a+Math.PI
      windowOn(b,o,r*1.102,side,16.1,r*1.75,2.91,i%2===0?brass:copper)
      windowOn(b,o,r*1.122,side,16.18,r*1.55,2.76,iron)
      windowOn(b,o,r*1.133,side,16.35,r*(i%2?.74:1.04),2.36,reed,1,rank)
      windowOn(b,o,r*1.114,side,height-1.42,r*1.55,.41,reed,1,rank)
      if(i%2===0){
         const points=[[6.35,16.1],[6.11,15.27],[5.85,15.16],[5.39,15.12],[5.27,14.82],[5.21,12.53]]
         piping(b,points.map(([d,y])=>rotate(p,a,d,y)),.118,copper,9)
         band(b,rotate(p,a,5.22,0),14.12,.19,.27,gold,12)
      }
   }
   for(const h of [15.7,19.35]){
      const arc=Array.from({length:23},(_,i)=>rotate(p,1.29+i*.142,5.992,h))
      piping(b,arc,.072,brass,7)
   }
}
function tunnel(b:Draft){
   // Bent supply pipes wrap the throat of the gallery. Open straight
   // through at head height, including when approached in the other direction.
   for(const x of [17.81,19.56]){
      const at=new V(x,15,-64.6)
      const points=[new V(x,14.9,-66.36),new V(x,17,-66.36)]
      for(let i=0;i<=12;i++){
         const a=Math.PI*i/12
         points.push(at.clone().add(new V(0,2.48+1.76*Math.sin(a),-1.76*Math.cos(a))))
      }
      points.push(new V(x,17,-62.84),new V(x,14.9,-62.84))
      piping(b,points,.198,green,12)
      for(const dx of [-.153,.153])piping(b,points.map(p=>p.clone().add(new V(dx,0,0))),.073,brass,7)
      for(const z of [-66.36,-62.84]){
         const foot=new V(x,15,z)
         band(b,foot,.22,.37,.61,iron,12)
         for(const h of [.55,1.82,2.37])band(b,foot,h,.29,.13,gold,12)
         band(b,foot,2.08,.22,.35,reed,12,1,1)
      }
   }
   for(let i=-1;i<=1;i++){
      const h=18.88-.142*i*i
      piping(b,[new V(15.83,21.05,-64.6+i*.46),new V(16.71,19.53,-64.6+i*.46),new V(17.8,h,-64.6+i*.46),new V(19.63,h,-64.6+i*.46),new V(21.38,19.67,-65.4+i*.46),new V(22.13,23.02,-65.8+i*.46)],.173,i?brass:blue,10,3)
      const o=new V(17.47,h-.17,-64.6+i*.46)
      piping(b,[o,new V(o.x,o.y-.53,o.z)],.04,copper)
      const from=b.count
      oval(b,o.clone().add(new V(0,-.56,0)),.13,.21,.13,reed,{segments:10,steps:5})
      for(let q=from;q<b.count;q++){b.mask[q*3+1]=1;b.mask[q*3+2]=i+2}
   }
}

function piston(s:Slab,m:T.Material){
   const b=new Draft(),p=new V(),r=s.w,rank=s.note!.rank
   press(b,p,[[-7.55,.815],[-1.18,.815],[-.813,1.09],[-.74,r-.27],[-.59,r-.084],[-.11,r-.052]],blue,40)
   band(b,p,-.9,1.082,.32,brass,40)
   for(let k=0;k<8;k++){
      const a=k*TAU/8
      piping(b,[radial(a,.81,-6),radial(a,.81,-1.34),radial(a,1.04,-.776)],.072,copper)
   }
   for(let i=0;i<5;i++)band(b,p,-1.22-i*.96,.948,.164,brass)
   for(let i=0;i<24;i++)windowOn(b,p,r-.05,i*TAU/24,-.59,.221,.38,reed,1,rank)
   press(b,p,[[-.193,r-.17],[-.17,r-.017],[-.085,r],[-.026,r-.05],[0,r-.156],[-.055,r-.21]],brass,48)
   band(b,p,-.576,r,.14,copper,48)
   rim(b,p,-.141,r-.015,24,.044,gold)
   press(b,p,[[-.062,r-.13],[-.018,r-.166],[-.008,r-.29],[-.004,r-.6],[0,.0001]],iron,48)
   press(b,p,[[-.013,r-.236],[.021,r-.27],[.021,r-.35],[0,r-.36]],reed,48,1,rank)
   for(let k=0;k<12;k++){
      const a=k*TAU/12
      const p=radial(a,r-.462,.022),s=radial(a+Math.PI/2,.064,0),o=radial(a,.14,0),c=new T.Color(brass)
      const first=b.count
      for(const q of [o,s,o.clone().negate(),s.clone().negate()])b.point(p.clone().add(q),c)
      b.quad(first,first+1,first+2,first+3)
   }
   for(let k=0;k<rank;k++){
      const d=(k-(rank-1)/2)*.357,c=new T.Color(reed)
      const first=b.count
      for(const [x,z] of [[d,.546],[d+.123,0],[d,-.546],[d-.123,0]])b.point(new V(x,.016,z),c,0,0,1,1,rank)
      b.quad(first,first+1,first+2,first+3)
   }
   const mesh=b.mesh(m,'Tuning key '+rank)
   mesh.position.set(s.x,s.y,-s.n)
   return mesh
}

export class Foundry{
   readonly root=new T.Group()
   private voices=new V()
   private keys:{mesh:T.Mesh;slab:Slab}[]=[]
   private wheels:T.Mesh[]=[]
   constructor(u:Fields,slabs:Slab[]){
      const m=enamel(u,this.voices)
      for(const [name,build] of [['Furnace lantern',chimney],['Twenty-three reeds',organPipes],['Pipe arch',tunnel]] as const){
         const b=new Draft()
         build(b)
         this.root.add(b.mesh(m,name))
      }
      for(const [y,r,n] of [[16.951,4.96,32],[10.588,5.032,38]]){
         const b=new Draft()
         gear(b,r,n)
         const wheel=b.mesh(m,'Counterweight')
         wheel.position.set(hall.x,y,-hall.n)
         this.wheels.push(wheel);this.root.add(wheel)
      }
      for(const slab of slabs)if(slab.note){
         const mesh=piston(slab,m)
         this.root.add(mesh);this.keys.push({slab,mesh})
      }
   }
   draw(run:Run,eye:V,t:number){
      this.root.visible=eye.x> -15&&eye.x<35&&eye.y<33&&eye.z< -37&&eye.z> -82
      if(!this.root.visible)return
      const next=run.trail.nextKey()
      for(const {slab,mesh} of this.keys){
         const i=slab.note!.rank,at=run.trail.opened.get(slab.id)
         const wave=at!==undefined?-.86-Math.exp(-3*Math.max(0,run.t-at))*6:
             next===slab?1.61+.674*Math.cos(t*5):.043
         this.voices.setComponent(i-1,wave)
         mesh.position.y=slab.y
      }
      this.wheels[0].rotation.y=t*.096
      this.wheels[1].rotation.y=-t*.073
   }
}
