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

export function ember(u:Fields){
  const d=new Draft()
  const white=new T.Color(0xffef90),red=new T.Color(0xf45d17)
  for(let i=0;i<4;i++){
     const a=i*TAU/3,x=i?.056*Math.sin(a):0,z=i?.056*Math.cos(a):0
     const height=i?.122+.034*i:.278
     loft(d,[[-.086,0,0],[-.061,.041,.046],[.023,.056,.055],[.114,.035,.032,.015],[height,0,0,-.028]],0xffb625,{
       origin:new V(x,0,z),steps:5,segments:18,pigment:(c,_a,y)=>c.copy(white).lerp(red,smooth(-.018,.178,y))})
  }
  const fire=d.mesh(celPaint(u,'add=base*1.89;',{},`
     float f=max(0.,position.y);
     P.x+=f*.33*sin(t*6.7+position.z*8.+f*13.);
     P.y+=f*.22*sin(9.2*t+position.x*8.);
  `),'Hearth spark')
  fire.userData.noShade=true
  return fire
}

/** Every spark leaves the flame on its own, sways, cools down and gets smaller until there is nothing left of it.
 * The mesh only knows how one of them looks: where it is by now the card works out. */
export function embers(u:Fields){
  const motes=new Draft(),r=rng(7314),p=new V(),ink=new T.Color(1,1,1),rows=5,cols=8
  for(let i=0;i<26;i++){
     const a=r(0,TAU),far=.085*Math.sqrt(r()),x=Math.sin(a)*far,z=Math.cos(a)*far,own=(i+r(0,.8))/26,quick=r(),size=.0042+.0075*r()*r(),first=motes.count
     for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){const e=Math.PI*j/rows,g=TAU*(k%cols)/cols;motes.point(p.set(Math.sin(e)*Math.sin(g),-Math.cos(e),Math.sin(e)*Math.cos(g)),ink,x,z,quick,own,size)}
     motes.join(first,cols,rows)
  }
  const glow=motes.mesh(celPaint(u,'ao=1.;rim=0.;add=base*1.7;',{},`
    float k_=fract(t*(.42+.34*mask.x)+mask.y),new_=smoothstep(0.,.07,k_);
    vec3 at_=vec3(uv.x*(1.-.6*k_),.03+k_*(.52+.55*mask.x),uv.y*(1.-.6*k_));
    at_.xz+=.075*k_*vec2(sin(t*2.3+mask.y*41.+k_*7.),cos(t*1.9+mask.y*33.+k_*6.));
    // Fast ones are drawn out, and as they slow down they get round.
    vec3 p_=position*mask.z*new_*(1.-k_*k_);p_.y*=1.+1.5*(1.-k_);
    vec4 q_=vec4(at_+p_,1.);
    #ifdef USE_INSTANCING
    q_=instanceMatrix*q_;
    #endif
    P=(modelMatrix*q_).xyz;
    C=mix(vec3(1.,.70,.21),vec3(1.,.22,.06),smoothstep(.03,.6,k_))*(1.-smoothstep(.7,1.,k_));
  `),'Lifting sparks')
  // What has burnt out adds nothing. It used to hang there as a speck of soot.
  const paint=glow.material as T.Material;paint.transparent=true;paint.depthWrite=false;paint.blending=T.AdditiveBlending
  glow.userData.noShade=true;glow.frustumCulled=false
  return glow
}
