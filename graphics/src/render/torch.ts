import * as T from 'three'
import {V,TAU,rng,smooth} from '../math'
import {Draft} from '../art/mesh'
import {loft,oval} from '../art/loft'
import {piping,petal} from '../cast/form'
import {bronze,indigo,honey} from '../environment/keepsakes'
import {celPaint,himself} from '../cast/paint'
import type {Fields} from './field'

// Fire one can carry: the bound hazel stick, the flame on it, and the sparks
// that rise from it. Every island that has a flame to carry uses these.
// The wrist is the origin. The brazier's dark metal and golden acorn
// cup recur on the traveller’s little bound hazel torch.
export function taper(u:Fields){
   const shaft=new Draft()
   loft(shaft,[[-.171,0,0],[-.151,.023,.023],[-.112,.019,.019],[.091,.019,.019],[.271,.027,.027],
      [.316,.042,.042],[.354,.031,.031]],0x6a3422,{segments:10})
   const wrap=Array.from({length:61},(_,i)=>new V(.019*Math.cos(.836*i),-.108+.0034*i,.019*Math.sin(.836*i)))
   piping(shaft,wrap,.006,0x9c5a36,5,1)
   for(const h of [-.123,.122,.253]){
      loft(shaft,[[h-.009,.026,.026],[h,.031,.031],[h+.014,.026,.026]],bronze,{segments:9})
   }
   loft(shaft,[[.272,.029,.029],[.299,.046,.046],[.333,.081,.081],[.358,.085,.085],[.363,.071,.071],
      [.319,0,0]],indigo,{segments:14})
   loft(shaft,[[.344,.085,.085],[.351,.091,.091],[.364,.087,.087]],honey,{segments:14})
   for(let i=0;i<6;i++){
      const a=i*TAU/6,s=Math.sin(a),c=Math.cos(a)
      petal(shaft,new V(s*.038,.286,c*.038),new V(s*.093,.381,c*.093),new V(c*.021,0,-s*.021),bronze,
         new V(s*.014,0,c*.014))
      oval(shaft,new V(s*.048,.388,c*.048),.027,.058,.026,0xb15525,{steps:2,segments:6})
   }
   return himself(shaft.mesh(celPaint(u,'rim=.264;wrap=.081;'),'The hill’s ember • bound hazel'))
}

/** `fine` is for a flame as big as he is. */
export function ember(u:Fields,fine=false){
  const d=new Draft()
  const white=new T.Color(0xffef90),red=new T.Color(0xf45d17)
  for(let i=0;i<4;i++){
     const a=i*TAU/3,x=i?.056*Math.sin(a):0,z=i?.056*Math.cos(a):0
     const height=i?.122+.034*i:.278
     loft(d,[[-.086,0,0],[-.061,.041,.046],[.023,.056,.055],[.114,.035,.032,.015],[height,0,0,-.028]],0xffb625,{
       origin:new V(x,0,z),steps:fine?5:2,segments:fine?18:8,pigment:(c,_a,y)=>c.copy(white).lerp(red,smooth(-.018,.178,y))})
  }
  const fire=d.mesh(celPaint(u,'add=base*1.89;',{},`
     float f=max(0.,position.y);
     P.x+=f*.33*sin(t*6.7+position.z*8.+f*13.);
     P.y+=f*.22*sin(9.2*t+position.x*8.);
  `),'Hearth spark')
  fire.userData.noShade=true
  return fire
}

export function embers(u:Fields,fine=false){
  const motes=new Draft(),r=rng(7314)
  for(let i=0;i<23;i++){
     const s=r(.004,.022)
     const p=new V(r(-.076,.076),r(0,.781),r(-.064,.064))
     oval(motes,p,s*(fine?.44:.64),s*(fine?1.25:1.72),s*(fine?.6:1),i%2?0xffd051:0xff8241,{steps:fine?6:3,segments:fine?10:5,mask:()=>[1,p.y,0]})
  }
  const glow=motes.mesh(celPaint(u,'add=base*2.23;',{},`
    // Every spark keeps its own time, or the ones that start over are torn in two.
    float k=fract(t*.963+mask.y);
    P.y+=k*.78-mask.y;
    P.x+=k*.124*sin(k*5.31+position.x*12.);
    P.z+=k*.111*cos(k*4.+position.z*26.);
    C*=1.-smoothstep(.51,1.,k);
  `),'Lifting sparks')
  // What has burnt out adds nothing. It used to hang there as a speck of soot.
  const paint=glow.material as T.Material;paint.transparent=true;paint.depthWrite=false;paint.blending=T.AdditiveBlending
  glow.userData.noShade=true
  return glow
}
