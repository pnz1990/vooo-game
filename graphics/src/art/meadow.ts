import * as T from 'three'
import {type Fields} from '../render/field'
import {material} from '../render/surface'
import {lean,shy} from '../render/shy'
import {Draft} from './mesh'
import {V,TAU,clamp,mix,noise,rng,smooth,up} from '../math'
import {blade,flower} from './petals'
import {ring,sweep} from './sweep'

type Dice=ReturnType<typeof rng>

// A gust crosses all blades on the slope. Bend is proportional to the
// square of the distance to the root. Petals move together with the stem.
export const bend=/*glsl*/`
   float front=dot(P.xz,vec2(1.8,.58))-t*3.26;
   float group=.32*sin(front*.36)+.4*cos(front)+.18*sin(front*1.79);
   float flutter=sin(front*2.03+P.z*7.28+t*1.4);
   float a=wind*A.y*(.13+.38*group+.092*flutter);
   P.xz-=vec2(a,.33*a);
   P.y-=a*(.057+abs(a)*1.4);
`
export function meadowMaterial(u:Fields,petals=false){
 const paint=petals?/*glsl*/`
   float cup=sat(patchUV.y);
   base=mix(C*vec3(.95,.818,.678),C,.43+.57*cup);
   ao=.67+.32*cup;
   thin=.22;
   if(C.g>.49)base=base*.85+vec3(.06);
   calm=1.;
   rim=.38;
   rough=.93;
 `:/*glsl*/`
   float blade=sat(patchUV.y),midrib=1.-smoothstep(.02,.12,abs(patchUV.x));
   float edge=smoothstep(.79,1.,abs(patchUV.x));
   float soft=smoothstep(.39,.93,blade);
   float vein=smoothstep(.37,.67,blade)*midrib;
   float open=mix(.67,1.,blade);
   float shadowStripe=smoothstep(-.02,.04,patchUV.x)*.082;
   vec3 tip=mix(vec3(.454,.638,.244),vec3(.786,.677,.235),gold);
   base=C*(.927+vein*.136+shadowStripe+edge*.138);
   base=mix(base,dye(tip),soft*A.z*.264);
   ao=clamp(open*A.x,.19,1.);
   n=normalize(n+vec3(.0,.83,.0));
   thin=mix(.19,.71,blade)*(.78+.34*A.z);
   rim=.24;
   rough=.99;
   float back=sat(dot(normalize(P-cameraPosition),keyLight));
   float highlight=edge*.54+.39*soft;
   add=day*transmission*back*back*shadeAt(P,n)*(.18+.45*A.z)*highlight*blade*vec3(1.,.641,.135);
 `
 // A low chase camera can pass through a bed of flowers. They lean aside.
 const m=material(u,`
   ${shy}
   ${paint}
 `)
 m.fragmentShader=m.fragmentShader.replace('air(colour,P),0.', 'air(colour,P),1.')
 if(!petals)m.fragmentShader=m.fragmentShader.replace('vec3 colour=wash(base,n,P,ao,rough,thin,rim)+add;',`
    float sunwardBlade=dot(n,keyLight);
    nearby();sheer(1.);
    float wShade=shadeAt(P+keyLight*.032,normalize(n+vec3(0.,.82,0.)))*sunLeft;
    float high=smoothstep(.31,.84,blade);
    float tipLight=smoothstep(.06,.17,sunwardBlade+.12*A.z);
    vec3 amb=ambientSky()*(.42+.31*n.y)*indirect;
    vec3 warm=lightColour();
    #ifndef LID
    vec4 around=lattice(P,vec3(0.,1.,0.));amb=amb*mix(1.,mix(.34,1.08,around.a),latticeTune.y)+around.rgb*warm*latticeTune.x*.8*indirect;
    #endif
    vec3 fill=vec3(.071,.157,.036)*day*indirect;
    float transmissionGlow=transmission*(.22+.85*back)*smoothstep(.1,.65,blade);
    float directional=.28+.42*tipLight+.31*sat(sunwardBlade)+.742*transmissionGlow;
    float gap=mix(.072,1.,wShade);
    vec3 colour=base*(mix(1.,ao*skyLeft,ambientOcclusion)*(amb+fill+warm*directional*gap)+neighbourGlow);
    colour+=add*(.49+.71*high);
    colour*=mix(.61,1.02,high)*vec3(.941,1.033,.862);
    float pigmentMask=texture(randomField,P.xz*.39).r;
    colour*=mix(.49,1.22,smoothstep(.18,.79,pigmentMask+.1*A.z+.07*gold));
    colour=mix(colour,vec3(dot(colour,vec3(.25,.58,.17))),.086*(1.-gold));
 `)
 m.vertexShader=m.vertexShader.replace('gl_Position=projectionMatrix',bend+'gl_Position=projectionMatrix')
 return lean(m)
}

// A tuft opens in a fan from a common crown. Blade length, lean and roll
// depend on position in the fan rather than an independent random draw.
// `rows` is how often a blade can bend: twice will do from a few steps away.
export function tuft(b:Draft,root:V,r:Dice,h:number,amount:number,sun:number,rich:boolean,roll=0,rows=rich?4:2){
 const tilt=r(-.216,.257)*h,turn=r(0,TAU)
 const cool=noise(root.x*.97,root.z*.75)
 const base=new T.Color(0x1c4319).lerp(new T.Color(0x4b5112),sun)
 const c=new T.Color(0x477b33).lerp(new T.Color(0xc2bf3d),sun)
 c.lerp(new T.Color(0x67975d),cool*.216)
 const wide=h*r(.036,.063)
 for(let j=0;j<amount;j++){
   const spread=Math.sqrt((j+.5)/amount)
   const a=turn+j*2.399963+r(-.32,.32)
   const x=Math.cos(a),z=Math.sin(a),side=a+roll+r(-1.12,1.12)
   const reach=spread*r(.155,.943)
   const height=h*(1.16-.49*spread*spread)*r(.64,1.28)
   const off=spread*h*.197
   const p=new V(root.x+x*off,root.y,root.z+z*off)
   const tip=new V(p.x+height*x*reach-tilt,p.y+height,p.z+height*z*reach)
   const width=wide*r(.42,1.38)
   const lift=new V(-x*.085*height,height*(.041+spread*.286),-z*.085*height)
   const end=c.clone().multiplyScalar(r(.79,1.34))
   if(r()<.108*sun)end.lerp(new T.Color(0xffdb66),r(.28,.79))
   blade(b,p,tip,lift,new V(-Math.sin(side)*width,width*r(-.35,.35),Math.cos(side)*width),
     base,end,{rows,cols:rich&&j%3===0?2:1,taper:-.828,crease:.31,wind:height,weight:sun})
 }
}

export function starflower(b:Draft,stems:Draft,root:V,r:Dice,h:number,size:number,pink:boolean,detail=true){
  const side=r(0,TAU)
  const tilt=new V(Math.cos(side)*h*r(.07,.41),h,Math.sin(side)*h*r(.12,.47))
  const stem=new V().copy(root).add(tilt)
  const waist=root.clone().lerp(stem,.57).add(new V(tilt.x*.31,0,-tilt.z*.28))
  const turn=r(0,TAU)
  const normal=new V(r(-.563,.45),r(.692,1),r(-.186,.48)).normalize()
  const age=r(.66,1.33)
  const head=stem.clone().addScaledVector(normal,-size*.032)
  const stemGreen=new T.Color(0x557636)
  const thickness=.048*size
  sweep(stems,[ring(root,thickness*1.34),ring(waist,thickness),ring(head,thickness*.55)],
    stemGreen,{sides:detail?5:3,divisions:detail?5:2,bend:h})
  if(detail)for(let j=0;j<3;j++){
    const a=turn+j*2.47,k=r(.5,1.08),reach=size*k
    const d=new V(reach*Math.cos(a),reach*.4,reach*Math.sin(a))
    const p=root.clone().lerp(waist,j*.35+.15)
    blade(stems,p,p.clone().add(d),new V(0,reach*.3,0),new V(-d.z,0,d.x).multiplyScalar(.24),stemGreen,new T.Color(0x87a248),{rows:3,wind:h*.51})
  }
  const beginning=b.count
  const tint=pink?(r()<.56?0xfca3c5:0xeec1ed):(r()<.72?0xfff9ee:0xfff0cc)
  flower(b,head,normal,size,Math.floor(r(6,9)),pink?0xd45d87:0xffc26b,tint,.055*age,turn)
  const axis=head.clone().addScaledVector(normal,size*.12)
  const button=new T.Color(r()<.6?0xff9928:0xffb237)
  sweep(b,[ring(head,size*.32),ring(axis,size*.264),ring(axis.clone().addScaledVector(normal,size*.107),size*.127)],button,{sides:detail?9:5,bend:0})
  if(detail){
    const cross=new V().crossVectors(normal,new V(1,0,0)).normalize()
    const other=new V().crossVectors(normal,cross)
    for(let j=0;j<7;j++){
      const a=(j+.184)*TAU/7
      const p=axis.clone().addScaledVector(cross,size*.181*Math.cos(a)).addScaledVector(other,size*.181*Math.sin(a))
      sweep(b,[ring(p,size*.065),ring(p.clone().addScaledVector(normal,size*r(.073,.131)),size*.043)],new T.Color(0xffdb64),{sides:3})
    }
  }
  for(let j=beginning;j<b.count;j++)b.mask[j*3+1]=h
}

export function plantColour(x:number,z:number){
 const hue=noise(x*1.36+71,z*.75)
 const heat=.5+.36*Math.sin(1.87*x+2.65*z+3.12*hue)
 const tone=noise(x*3.51,z*2.97)
 return clamp(mix(.134,1.3,smooth(.17,.83,hue*.33+.34*tone+.33*heat)))
}
export function plantOrigin(x:number,z:number,y:number,settle=.026){return new V(x,y,z).addScaledVector(up,-settle)}
