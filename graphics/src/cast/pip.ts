import * as T from 'three'
import {V,smooth,clamp} from '../math'
import {Draft} from '../art/mesh'
import {oval,loft,axes} from '../art/loft'
import {celPaint} from './paint'
import {down,fur,plumule,leaf,garnish} from './down'
import type {Fields} from '../render/field'

const pearl=0xffedce,biscuit=0xffe0b5

// Painted over the head itself so the eyes hug the cheek as Pip turns.
const seedFace=fur+/*glsl*/`
   if(A.z>.21){
   float a=(patchUV.x-.5)*6.2831853;
   float y=A.y;
   float x=abs(a);
   float pink=exp(-sq((x-.883)*3.7)-sq((y-.079)*37.));
   base=mix(base,dye(vec3(1.,.498,.371)),.477*pink);
   float fleck=length(vec2((x-.966)*.116,y-.079));
   base=mix(base,dye(vec3(.954,.632,.335)),1.-smoothstep(.001,.004,fleck));
   vec2 q=vec2((x-.745)*.132,y-.127);
   float aa=max(.00021,.52*length(fwidth(q)));
   float height=.0263*openEye;
   float dy=q.y+.014*(1.-openEye)-.0024*q.x/.018;
   float curve=.003*sq(q.x/.017);
   float r=length(vec2(q.x,dy*.677));
   vec2 socket=vec2(q.x,(dy+curve*(1.-openEye))*.018/max(.00163,height));
   float eye=(1.-smoothstep(.0184-aa,.0199+aa,length(socket)));
   vec3 seed=mix(vec3(.082,.051,.086),vec3(.238,.176,.202),sat(-q.y*51.));
   seed+=vec3(.0,.136,.172)*smoothstep(.007,.016,r)*sat(-q.y*53.);
   float iris=1.-smoothstep(.0033,.0057+aa,length(q-vec2(sign(a)*-.003,.011)));
   float pin=1.-smoothstep(.001,.0024+aa,length(q-vec2(.006,-.008)));
   seed=mix(seed,vec3(1.,.98,.896),sat(iris+pin*.7));
   vec3 eyeColour=dye(seed);
   float nose=length(vec2(a*.112,(y-.089+.0011*cos(26.*a))*1.41));
   float snout=1.-smoothstep(.0029,.0042+aa,nose);
   float smile=1.-smoothstep(.00069,.00121+aa,abs(y-.078-.0034*sq(a*9.77)));
   smile*=1.-smoothstep(.094,.123,x);
   float mark=sat(smile+snout);
   base=mix(base,dye(vec3(.526,.283,.239)),mark);
   base=mix(base,eyeColour,eye);
   add=mix(add*(1.-mark),eyeColour*.447,eye);
   rim*=1.-eye;
   spice*=1.-eye;
   diffuseOnly=eye;
   }
`

function round(u:Fields,openEye:T.IUniform){
 const b=new Draft()
 loft(b,[
    [.0,.011,.02,0,.014],[.004,.047,.049,0,.011],[.019,.081,.083,0,.015],
    [.047,.117,.116,0,.015],[.077,.135,.135,0,.007],[.107,.141,.14,0,.007],
    [.137,.139,.136,0,.004],[.173,.127,.129,0,.0],[.206,.102,.108,0,-.014],
    [.225,.073,.078,0,-.016],[.238,.029,.041,0,-.021],[.241,0,0,0,-.022]
 ],pearl,{segments:104,steps:4,flatten:.93,deform:(p,a,y)=>{
    p.z+=.005*Math.exp(-((y-.081)**2)*1160-a*a*9.1)
    p.z-=.001*Math.exp(-((y-.138)**2)*896-(Math.abs(a)-.69)**2*21.9)
    p.y+=.004*Math.sin(a*3)*smooth(.212,.237,y)
 },mask:(a,y)=>[.84+.16*smooth(.008,.081,y),y,Math.cos(a)]})
 const material=celPaint(u,seedFace,{openEye})
 material.fragmentShader='uniform float openEye;\n'+material.fragmentShader
 return b.mesh(material,'Pip · listening')
}
function seated(u:Fields){
 const body=new Draft(),legs=new Draft(),downy=new Draft()
 loft(body,[[.003,.039,.064],[.026,.077,.088],[.069,.096,.107],[.112,.091,.096],
   [.168,.079,.081],[.204,.062,.06],[.227,.042,.048],[.252,0,0]],pearl,
   {segments:54,steps:4,deform:(p,a,y)=>{p.z+=.038*smooth(.027,.192,y)-.024+.006*Math.cos(4*a)},
    mask:(a,y)=>[.624+.306*smooth(.213,.164,y)-.16*smooth(.082,.026,y)+.07*Math.cos(a),0,0]})
 for(const side of [-1,1]){
    oval(legs,new V(side*.076,.057,-.012),.057,.059,.066,biscuit,
      {rotation:axes(new V(side*.022,.096,.044)),segments:32,steps:20})
    loft(legs,[[.0,.022,.027,side*.084,-.007],[.006,.031,.049,side*.081,.005],
      [.019,.033,.051,side*.082,.011],[.034,.028,.048,side*.081,.007],[.043,0,0,side*.08,-.002]],pearl,{segments:24})
    // Tiny fingers over the front of the cashew-shaped chest.
    loft(body,[
      [.062,.002,.002,side*.041,.083],[.074,.02,.023,side*.041,.086],[.104,.022,.026,side*.054,.073],
      [.143,.021,.024,side*.069,.049],[.176,.021,.022,side*.062,.032],[.189,0,0,side*.047,.023]
    ],biscuit,{segments:23,steps:3})
    for(let i=0;i<3;i++){
       const s=side
       plumule(downy,new V(.034*s,.205,-.007),new V(.069*s,.192-i*.012,-.027),new V((.091-i*.004)*s,.16-i*.016,-.054),.016,.008,.021,pearl)
    }
 }
 const chest=body.mesh(celPaint(u,fur),'Cream bib')
 const feet=legs.mesh(celPaint(u,fur),'Paws')
 const fluff=downy.mesh(celPaint(u,down),'Ruff')
 const fan=new Draft()
 for(const s of [-1,1,0]){
    plumule(fan,new V(s*.009,.192,-.006),new V(s*.057,.085,-.182),new V(s*.025,.017,-.091),.045,.034,1.64,0xffe9be,s===0?.571:.632,.197)
 }
 const tail=fan.mesh(celPaint(u,down),'Blue seed tail')
 return {chest,feet,fluff,tail}
}

function crest(u:Fields){
 const b=new Draft()
 for(const side of [-1,1]){
    const p=new V(.078*side,.208,-.021)
    plumule(b,p,new V(.136*side,.254,-.079),new V(.143*side,.242,-.148),.027,.015,1.42*side,0xffdb90,.57)
 }
 plumule(b,new V(0,.207,-.004),new V(0,.326,-.073),new V(-.023,.299,-.204),.035,.018,-.59,0xfff4d8,.76)
 plumule(b,new V(-.019,.221,-.029),new V(-.042,.29,-.092),new V(-.07,.277,-.192),.019,.014,.26,pearl,.784)
 return b.mesh(celPaint(u,down),'Crown feathers')
}

export class Pip {
 node=new T.Group()
 head=new T.Group()
 chest=new T.Group()
 wings:T.Mesh[]=[]
 tip:T.Mesh
 openEye={value:1}
 feet:T.Mesh
 constructor(readonly u:Fields){
   this.node.name='Pip'
   this.tip=crest(u)
   this.head.add(round(u,this.openEye),this.tip,garnish(u))
   for(const side of [-1,1]){
      const wing=leaf(u,side)
      this.head.add(wing)
      this.wings.push(wing)
   }
   const {chest,feet,fluff,tail}=seated(u)
   this.feet=feet
   this.chest.add(chest,fluff,tail,this.head)
   this.node.add(this.chest,feet)
 }
 animate(t:number,flight=0,turn=0){
    const breathing=Math.sin(t*2.88),flutter=Math.sin(t*3.08+.4)
    const now=(t+.247)%6.581
    this.openEye.value=smooth(.021,.136,Math.min(Math.abs(now-3.81),Math.abs(now-.611)))
    const listen=smooth(.056,.449,Math.sin(.881*t-2.3))
    this.head.position.set(0,.203,.016)
    this.chest.scale.set(1-.014*breathing,1+.021*breathing,1)
    this.head.rotation.set(-.053+.034*breathing-.1*listen,.074*Math.sin(t*.871)-.061*listen+turn,.081*listen)
    this.tip.rotation.x=.027*Math.sin(3*t+.2)
    this.feet.rotation.x=.41*flight
    for(let i=0;i<this.wings.length;i++){
       const s=i===0?-1:1
       const wing=this.wings[i]
       const phase=.04*Math.sin(t*3.16+s*1.33)
       const twitch=Math.exp(-42*((t%4.9)-3.16)**2)*.362
       const high=clamp(flight)
       wing.rotation.set(.02+.036*flutter+twitch+phase+.32*high*Math.cos(18.2*t),
          -s*(-.104+.06*flutter+1.24*high),s*(.07+.083*flutter)+.062*this.u.wind.value*Math.sin(t*2.74))
    }
 }
}
