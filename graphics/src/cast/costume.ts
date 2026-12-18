import * as T from 'three'
import {Draft} from '../art/mesh'
import {loft,oval,axes,type Lathe} from '../art/loft'
import {sweep,ring} from '../art/sweep'
import {V,smooth} from '../math'
import {petal,piping} from './form'
import {celPaint,weave,softSkin} from './paint'
import type {Fields} from '../render/field'
import type {Rig,Limb} from './rig'

const tawny=0x804a29,russet=0x9e6036,espresso=0x492d23,sole=0x30241f,hide=0x72412a
const button=0xecaf58,coal=0x433732,trouser=0x5a483a,coffee=0x684535,skin=0xf7b87e
export const coat=0x2c6388,silk=0xf6dc9a,cream=0xe8cba1,indigo=0x193e64,hem=0xd8ab62
function shifted(x:number,rings:Lathe[]):Lathe[]{
 return rings.map(([y,w,d,dx=0,z])=>[y,w,d,x+dx,z])
}
function crumple(t:V,a:number,y:number,f:number){
  const move=Math.sin(a*6.0+f)+.73*Math.cos(a*3.-y*27.)+.45*Math.sin(a*13.-4*f)
  t.z+=.00184*move*Math.cos(a)
  t.x+=.00192*move*Math.sin(a)
  t.y+=.00364*Math.cos(a*2.+.94)+.00089*Math.sin(a*6.)
}

function leg(rig:Rig,limb:Limb,mat:T.Material,skinMat:T.Material){
  const {sign,hip,knee,ankle}=limb,x=sign*.081
  const b=new Draft(),boots=new Draft(),calf=new Draft()
  loft(calf,shifted(x,[
    [.096,.029,.028],[.157,.041,.038],[.196,.046,.045,sign*.001,-.006],
    [.238,.049,.051,sign*.002,-.007],[.276,.044,.043,0,-.004],
    [.309,.043,.042,0,.003],[.327,.044,.046,0,.005],[.351,.045,.043,0,.001],
    [.406,.051,.051],[.473,.057,.053]
  ]),skin,{segments:24,steps:3,pigment:(c,_,y)=>c.multiplyScalar(1.-.22*smooth(.342,.397,y)-.08*smooth(.248,.206,y))})
  rig.skin(calf,skinMat,(sign<0?'Right':'Left')+' knee and calf',(_,y)=>[knee,hip,smooth(.282,.358,y)])
  // Bloused linen shorts and a pair of doubled-back hems.
  loft(b,shifted(x,[
    [.351,.061,.063],[.383,.059,.063,0,.003],[.409,.065,.07,0,-.001],
    [.433,.064,.068,0,-.004],[.477,.059,.064,-sign*.003],[.533,.065,.077,-sign*.017],
    [.606,.063,.074,-sign*.023],[.645,.049,.067,-sign*.014]
  ]),trouser,{segments:26,steps:2,deform:crumple})
  loft(b,shifted(x,[[.345,.05,.059],[.347,.065,.066],[.352,.067,.067],[.386,.06,.07],[.39,.061,.064]]),coal,
    {segments:24,steps:2,deform:crumple,pigment:(c,_,y)=>c.multiplyScalar(y>.386?1.46:1)})
  const breakPoint=b.count
  // Soft boot shafts. The ankle creases bend into the instep.
  loft(b,shifted(x,[[.052,.056,.059],[.083,.057,.062],[.105,.055,.057],
     [.114,.058,.06],[.122,.054,.056],[.156,.055,.057],[.197,.058,.059],[.205,.053,.058]]),tawny,{segments:24,steps:2,deform:crumple})
  const turn=(v:V,a:number,y:number)=>{v.y+=sign*.009*Math.sin(a)+.004*Math.cos(a+.54)+.003*Math.sin(a*3+.96+y)}
  loft(b,shifted(x,[
    [.149,.053,.053],[.151,.066,.064],[.158,.068,.067],[.207,.071,.069],
    [.22,.074,.072],[.225,.071,.069],[.224,.064,.062],[.209,.054,.054]
  ]),0x4a3731,{segments:24,steps:2,deform:turn,
      pigment:(c,_,y,t)=>c.multiplyScalar(t>.77?.54:y>.215?1.23:1)})
  loft(b,shifted(x,[[.143,.06,.062],[.146,.063,.066],[.158,.066,.067],[.162,.061,.064]]),coffee,
      {deform:(p,a)=>{p.y+=.011*Math.cos(a*2+sign)}})
  const hinge=new V(x+sign*.063,.167,.016)
  oval(b,hinge,.007,.013,.014,button,{steps:6,segments:12})
  const through=(p:V,a:number,y:number)=>{p.y+=.004*Math.sin(a*2.1+y);p.x+=sign*.005*p.z}
  loft(b,shifted(x,[[.103,.054,.061],[.108,.06,.065],[.136,.059,.06],[.142,.053,.057]]),espresso,
     {segments:24,deform:through})
  rig.skin(b,mat,(sign<0?'Right':'Left')+' shorts and gaiter',(_,y,__,i)=>
    i<breakPoint?[hip,rig.root,smooth(.49,.61,y)*.87]:[ankle,knee,smooth(.073,.144,y)])
  const shoe=(rings:Lathe[],colour:number)=>{
    loft(boots,shifted(x,rings),colour,{flatten:.79,steps:2,segments:32,
     deform:(v,a,y)=>{
       v.x+=sign*.009*smooth(.047,.142,v.z)
       // Narrow the heel and raise only the toe end of the sole.
       v.x=x+(v.x-x)*(.81+.189*smooth(-.034,.057,v.z))
       v.y+=.0071*smooth(.096,.147,v.z)+.003*Math.sin(a)*smooth(.022,.069,y)
     }})
  }
  shoe([[.001,0,0,0,.041],[.001,.054,.097,0,.041],[.004,.063,.1,0,.041],[.019,.065,.104,0,.041],[.026,.061,.101,0,.041]],sole)
  shoe([[.019,.064,.104,0,.041],[.023,.066,.105,0,.041],[.029,.063,.103,0,.041],[.032,.06,.101,0,.041]],0xab7449)
  shoe([[.025,.061,.101,0,.041],[.034,.064,.103,0,.041],[.053,.062,.102,0,.042],
    [.071,.058,.094,0,.037],[.079,.055,.077,0,.022],[.094,.055,.061,0,.007],[.11,.051,.053]],tawny)
  shoe([[.036,.057,.033,0,.112],[.05,.059,.033,0,.112],[.069,.051,.034,0,.106],[.075,.037,.023,0,.1]],0x87512e)
  for(const s of [-1,1]){
    const points=[]
    for(let j=0;j<=6;j++){
      const a=j/6
      points.push(new V(x+.057*s*Math.sin(a*Math.PI/2)+.007*sign,.073-.032*a*a,.105-a*.028))
    }
    piping(boots,points,.00193,0xb77e4f,4,1)
  }
  rig.skin(boots,mat,(sign<0?'Right':'Left')+' boot',()=>[ankle])
}

function arm(rig:Rig,limb:Limb,mat:T.Material,skinMat:T.Material){
 const {sign,shoulder,elbow,hand}=limb,x=sign*.139
 const skinB=new Draft(),b=new Draft()
 loft(skinB,shifted(x,[
   [.538,.022,.026],[.577,.029,.032],[.63,.034,.036],[.696,.041,.042,sign*.002,.002],
   [.714,.041,.042],[.733,.039,.042,0,-.002],[.752,.04,.043],[.786,.043,.045],
   [.858,.05,.051],[.919,.049,.044]
 ]),skin,{steps:2,segments:22,pigment:(c,_,y)=>c.multiplyScalar(1.-.21*smooth(.742,.783,y))})
 rig.skin(skinB,skinMat,(sign<0?'Right':'Left')+' arm',(_,y)=>[elbow,shoulder,smooth(.699,.757,y)])
 const cuff=(v:V,a:number,y:number)=>{
   crumple(v,a,y,(y-.732)/.20)
   v.y+=.0081*Math.sin(a)*sign
 }
 loft(b,shifted(x,[
   [.736,.053,.054],[.742,.071,.076],[.754,.072,.077],[.782,.068,.074],[.825,.06,.07],
   [.865,.065,.073,-sign*.004],[.903,.068,.077,-sign*.011],
   [.938,.057,.068,-sign*.016],[.964,.026,.042,-sign*.033],[.969,0,0,-sign*.051]
 ]),coat,{steps:3,segments:32,deform:cuff,pigment:(c,a,y)=>c.multiplyScalar(.93+.08*Math.cos(a*5.2)+.12*smooth(.781,.86,y))})
 loft(b,shifted(x,[[.74,.073,.078],[.743,.074,.079],[.758,.073,.079],[.763,.07,.074]]),0x2c5479,{segments:32,deform:cuff})
 loft(b,shifted(x,[[.748,.074,.079],[.752,.075,.081],[.756,.074,.079]]),hem,{segments:32,deform:cuff})
 // Small embroidered petal crest on the outside of each shoulder.
 const badge=new V(x+sign*.062,.801,0)
 for(const f of [-1,0,1]){
   const end=badge.clone().add(new V(-sign*.004,.051-.016*Math.abs(f),.034*f))
   petal(b,badge,end,new V(0,-f*.006,.008),silk,new V(.003*sign,0,0))
 }
 rig.skin(b,mat,(sign<0?'Right':'Left')+' sleeve',(_,y)=>[shoulder,rig.chest,.33*smooth(.89,.971,y)])
 const glove=new Draft()
 loft(glove,shifted(x,[
    [.543,.031,.037],[.573,.037,.039],[.589,.039,.041],[.632,.042,.044],
    [.669,.047,.048],[.674,.043,.042]
 ]),russet,{deform:crumple})
 const trim=(y:number)=>loft(glove,shifted(x,[[y-.006,.043,.045],[y-.006,.047,.047],[y+.006,.047,.047],[y+.008,.043,.045]]),espresso,
   {deform:(p,a)=>{p.x=x+(p.x-x)*(y<.617?.96:1.096);p.y+=.003*Math.sin(a)}})
 trim(.661);trim(.596)
 for(let j=0;j<3;j++){
    oval(glove,new V(x+sign*.041,.612+j*.017,-.009),.0046,.0046,.0046,j===1?button:espresso,{segments:9,steps:5})
 }
 rig.skin(glove,mat,'Leather bracer',(_,y)=>[hand,elbow,smooth(.55,.592,y)])
 const palm=new Draft()
 loft(palm,shifted(x,[
    [.498,.011,.021],[.506,.029,.038],[.526,.032,.042],[.553,.029,.036],[.572,.031,.033],[.583,.029,.031]
 ]),hide,{segments:20,steps:2,flatten:.872})
 loft(palm,shifted(x,[[.551,.029,.037],[.56,.032,.038],[.577,.031,.036],[.58,.031,.035]]),espresso)
 const corner=new V(x-sign*.013,.549,.021)
 const thumb=new V(x-sign*.026,.523,.047)
 sweep(palm,[ring(corner,.0186),ring(thumb,.0159),ring(thumb.clone().add(new V(.004*sign,-.012,-.002)),.012)],new T.Color(espresso),{sides:12,divisions:5})
 oval(palm,thumb.clone().add(new V(.004*sign,-.014,-.002)),.012,.016,.012,skin,{segments:12,steps:7,rotation:axes(new V(-.28*sign,.97,-.09))})
 for(let i=0;i<4;i++){
    const f=(i-1.5)/1.5,len=.039-.009*Math.abs(f)-.003*f
    const p=new V(x+sign*.012,.53,.027*f)
    const middle=new V(x+sign*.011,.52-len*.45,.029*f+.002)
    const curl=new V(x-.007*sign,.521-len,.025*f+.003)
    const tip=new V(x-.019*sign,.53-len,.026*f+.003)
    sweep(palm,[ring(p,.0116),ring(middle,.011),ring(curl,.0103),ring(tip,.0078)],new T.Color(skin),{sides:9,divisions:8})
    oval(palm,tip,.008,.008,.008,skin,{segments:8,steps:5})
    sweep(palm,[ring(p,.0124),ring(middle,.0117)],new T.Color(espresso),{sides:9})
 }
 rig.skin(palm,mat,'Fingerless glove',()=>[hand])
}

export function limbs(rig:Rig,u:Fields){
 const mat=celPaint(u,weave),skinPaint=celPaint(u,softSkin)
 for(const side of rig.limbs){
   leg(rig,side,mat,skinPaint)
   arm(rig,side,mat,skinPaint)
 }
}
