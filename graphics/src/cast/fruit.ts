import * as T from 'three'
import {tumble} from '../motion/arms'
import { Draft } from '../art/mesh'
import { loft } from '../art/loft'
import { sweep,ring } from '../art/sweep'
import { blade } from '../art/petals'
import { V,TAU,rng,smooth } from '../math'
import { celPaint } from '../cast/paint'
import type { Fields } from '../render/field'
import type {Patrol,PatrolPath} from '../gameplay/enemies'

const freckles=/*glsl*/`
   rim=.236;spice=.533;wrap=.118;
   vec2 p=vec2(atan(A.y,A.z),A.x);
   float height=p.y;
   ao=.83+.17*smoothstep(.047,.307,height);
   // Rows of seeds sit in small hollows. Stagger adjacent rows.
   float row=floor(p.y*8.734);
   float count=13.+floor(6.*sin(3.14159*sat(p.y)));
   vec2 uv=vec2(p.x*count/6.283185+row*.5,height*8.734);
   vec2 berry=fract(uv)-.5;
   float turn=.236*sin(floor(uv.x)+row*1.417);
   float lengthwise=berry.y;
   berry.x=berry.x+turn*berry.y;
   berry.y*=.79;
   float pit=length(berry*vec2(1.29+lengthwise*.631,1.));
   float aa=min(.067,.69*fwidth(pit));
   float spot=1.-smoothstep(.121-aa,.128+aa,pit);
   float shade=1.-smoothstep(.113,.206+aa,pit);
   float face=(1.-smoothstep(.767,1.16,abs(p.x)))*smoothstep(.233,.451,height)*(1.-smoothstep(.724,.836,height));
   float peel=(1.-face)*smoothstep(.066,.174,height)*(1.-smoothstep(.888,.97,height));
   base*=1.-.58*shade*peel;
   base=mix(base,dye(vec3(1.,.693,.186)),spot*peel);
   add=vec3(.056,.007,.003)*ao;
`
const expression=/*glsl*/`
   if(A.z>.37){
      float x=abs(p.x),y=p.y;
      float dx=(x-.419)/.283;
      float dy=(y-.595)/.119;
      float mad=1.-relief;
      float frown=mad*.522-relief*.2;
      float cut=dy-dx*frown-.53;
      float eye=length(vec2(dx,dy));
      float a=min(.23,.759*fwidth(eye));
      float sclera=max(eye-1.,cut);
      vec3 ink=dye(vec3(.145,.052,.093));
      vec3 white=dye(vec3(1.,.947,.79));
      float iris=length(vec2((dx+.158)*2.04,(dy+.168)*1.677));
      vec3 amber=mix(ink,dye(vec3(.584,.23,.076)),smoothstep(.439,1.,iris));
      vec3 paint=mix(amber,white,smoothstep(.856-a,1.+a,iris));
      float shine=length(vec2(dx+.186+sign(p.x)*.14,dy-.067));
      paint=mix(paint,vec3(1.),1.-smoothstep(.104,.249,shine));
      float line=1.-smoothstep(.02,.113+a,sclera);
      float browY=.709+.059*dx*frown-.013*dx*dx;
      float brow=abs(y-browY)*39.4+pow(abs(dx*.882),6.);
      line=max(line,1.-smoothstep(.77,1.14,brow));
      vec3 tint=mix(ink,paint,1.-smoothstep(-.123-a,-.052+a,sclera));
      float bow=p.x/.297;
      float lip=.401+(.022-.032*bow*bow)*(1.-2.*relief);
      float shut=length(vec2(max(0.,abs(bow)-.911)*.12,y-lip));
      float mouth=1.-smoothstep(.012,.021+cry*.072,shut);
      tint=mix(tint,ink,mouth);
      line=max(mouth,line);
      base=mix(base,tint,line);add=mix(add,tint*.09,line);
      diffuseOnly=line*.964;
   }
`

export function strawberry(u:Fields,withFace=true){
  const body=new Draft(),crown=new Draft()
  const low=new T.Color(0x982139),high=new T.Color(0xf54b32)
  loft(body,[[.064,.001,.001],[.084,.083,.073],[.147,.174,.15],[.224,.237,.209],[.322,.285,.25],
      [.431,.314,.276],[.501,.306,.268],[.562,.276,.24],[.609,.19,.179],[.621,.092,.095],[.61,0,0]],
     0xdc3335,{segments:54,steps:3,flatten:.941,deform:(p,a,y,t)=>{
       const rib=.0041*Math.cos(a*5+t*3.4)+.002*Math.cos(a*9+y)
       p.x+=Math.sin(a)*rib;p.z+=Math.cos(a)*rib
       p.y+=.014*Math.sin(3*a)*smooth(.489,.61,y)
     },pigment:(c,a,y)=>{
       c.copy(low).lerp(high,smooth(.069,.531,y)*(.947+.051*Math.cos(4*a)))
       c.multiplyScalar(1-.21*smooth(.551,.614,y))
     },mask:(a,y)=>[(y-.064)/.556,Math.sin(a),Math.cos(a)]})
  const r=rng(11432)
  for(let j=0;j<12;j++){
      const a=j*TAU/7+.236+(j>6?.31:0),outer=j<7
      const reach=outer?r(.266,.36):r(.103,.212)
      const tip=new V(Math.sin(a)*reach,outer?r(.491,.572):r(.656,.721),Math.cos(a)*reach)
      const side=new V(Math.cos(a),0,-Math.sin(a)).multiplyScalar(reach*.363)
      blade(crown,new V(0,.623,0),tip,new V(0,outer?.084:.056,0),side,
          new T.Color(0x32442a),new T.Color(outer?0x77a63c:0x98b744),{rows:9,cols:4,taper:.74,crease:.166,curl:.06})
  }
  sweep(crown,[ring(new V(0,.606,0),.04),ring(new V(.019,.673,-.011),.023),ring(new V(.056,.73,-.023),.017)],new T.Color(0x789538),{sides:9,divisions:6})
  const mood={relief:{value:.0},cry:{value:0}}
  const fruit=celPaint(u,freckles+(withFace?expression:''),mood)
  fruit.fragmentShader='uniform float relief,cry;\n'+fruit.fragmentShader
  const leaves=celPaint(u,'rim=.211;wrap=.14;')
  const plant=new T.Group()
  plant.add(body.mesh(fruit,'Seeded flesh'),crown.mesh(leaves,'Calyx'))
  return {plant,mood}
}

function toes(u:Fields){
 const b=new Draft()
 loft(b,[[0,.017,.034,0,.029],[.004,.063,.084,0,.023],[.021,.072,.087,0,.024],[.056,.068,.078,0,.02],
    [.086,.048,.049,0,.004],[.127,.04,.039],[.167,.052,.047],[.209,.015,.026]],0x912138,
    {segments:17,flatten:.832,pigment:(c,_a,y)=>c.multiplyScalar(.56+.61*smooth(.014,.057,y))})
 return b.mesh(celPaint(u),'Stout little boot')
}

export class Bites {
  root=new T.Group()
  creatures:T.Group[]=[]
  constructor(u:Fields,readonly actors:readonly Patrol<PatrolPath&{id:string}>[]){
    const {plant}=strawberry(u),foot=toes(u)
    for(const enemy of actors){
       const body=new T.Group()
       body.name='Strawbite · '+enemy.def.id
       body.add(plant.clone(),foot.clone(),foot.clone())
       this.creatures.push(body)
       this.root.add(body)
    }
  }
  update(time:number,eye:V){
     for(let i=0;i<this.actors.length;i++){
        const e=this.actors[i],body=this.creatures[i],p=e.p
        const age=e.hit
        const tossed=e.batted
        body.visible=age<(tossed?.587:.41)&&eye.distanceToSquared(p)<62*62
        if(!body.visible)continue
        const angle=4.18*e.phase+.16*Math.sin(1.23*time)
        const beat=Math.sin(angle)
        const offset=Math.abs(Math.cos(angle))
        body.position.copy(p)
        if(tossed)tumble(body,e)
        else body.rotation.set(0,e.yaw,0,'YXZ')
        const [f,left,right]=body.children
        const flatten=tossed?.29*smooth(.146,0,age):smooth(0,.096,age)
        const shrink=tossed?1-smooth(.319,.582,age):1-smooth(.166,.41,age)
        body.scale.setScalar(shrink)
        f.position.set(0,.062*offset*(1-flatten)+.027,0)
        f.rotation.set(.096+.046*Math.sin(angle*2+.713),.083*beat,.091*beat)
        const width=1+.47*flatten+.041*(1-offset)
        f.scale.set(width,.923+.11*offset-.821*flatten,width)
        for(let j=0;j<2;j++){
           const foot=j?right:left,s=j?1:-1
           foot.position.set(.113*s,.082*Math.max(0,s*beat),.086*s*Math.cos(angle))
           foot.rotation.set(.36*s*beat,s*.238,-s*.141)
           foot.scale.y=1-.71*flatten
        }
     }
  }
}
