import * as T from 'three'
import {Draft} from '../art/mesh'
import {Carpenter,joinery} from '../art/joinery'
import {loft,oval} from '../art/loft'
import {sweep,ring} from '../art/sweep'
import {blade} from '../art/petals'
import {V,up,rng,TAU,clamp,noise} from '../math'
import {material} from '../render/surface'
import type {Fields} from '../render/field'
import {obstructions} from './basin'

const lime=/*glsl*/`
   vec3 d=brush(P.xy*.34+P.z*vec2(.216,.039));
   vec4 washLayer=texture(randomField,P.xy*.242+P.z*.21);
   float worn=smoothstep(.396,.641,d.x+washLayer.g-.219);
   vec3 stain=C*vec3(.773,.849,.89);
   base=mix(C,stain,worn)*(.845+.31*washLayer.r+d.y*.36);
   float line=smoothstep(.54,.65,washLayer.b*.72+d.z*.72+.1);
   base*=1.-.121*line;
   n=normalize(n+(washLayer.gbr-.5)*.218*detail);
   ao=A.x;rim=.13;rough=1.;
`
const thatch=/*glsl*/`
   vec2 q=patchUV;
   q.x*=3.14;
   vec3 fibers=texture(randomField,q*vec2(2.764,.53)).rgb;
   vec3 broad=texture(randomField,q*vec2(.48,.24)).rgb;
   vec3 cuts=texture(daubs,q.yx*vec2(.94,1.96)).rgb-.39;
   float ridge=abs(fract(q.x*19.12+.17*fibers.r)-.535);
   float plait=mix(.76,1.08,smoothstep(.03,.21,ridge));
   float lichen=smoothstep(.48,.661,.51*broad.r+.273*cuts.g+.38*fibers.g+.24*A.z);
   vec3 reeds=C*plait*(.61+.78*fibers.g+.29*cuts.r);
   base=mix(reeds,vec3(.133,.207,.041)*(.71+cuts.r),lichen);
   rim=.096;rough=.96;thin=.141;
`
const southwest=-.817
export const lodgeOrigin=new V(44.29,3.543,-75.94)
const toWorld=(v:V)=>v.clone().applyAxisAngle(up,southwest).add(lodgeOrigin)

// Three point arches and stepped voussoirs use a continuous section. Each
// reveal can have its own depth so the light really enters the recess.
export function archRing(b:Draft,center:V,width:number,leg:number,height:number,thickness:number,depth:number,colour:number,segments=34,interior=false){
 const c=new T.Color(colour),start=b.count
 const offset=(i:number,r:number,z:number)=>{
   const a=clamp((i-1)/(segments-2))*Math.PI
   return new V(-(width+r)*Math.cos(a),i===0||i===segments?0:leg+Math.sin(a)*(height+r),z).add(center)
 }
 for(let i=0;i<=segments;i++){
   for(const [k,d,l] of [[0,-depth,.62],[0,-.041,.84],[.024,.013,.981],[thickness-.019,.016,1.21],[thickness,-.022,.97],[thickness,-depth,.74],[0,-depth,.57]]){
     const p=offset(i,k,d)
     b.point(p,c.clone().multiplyScalar(l),k,i/segments,interior?.8:.958)
   }
 }
 b.join(start,6,segments)
}
function archFill(b:Draft,center:V,w:number,h:number,leg:number,colour:number,segments=28){
 const c=new T.Color(colour),start=b.count
 for(let j=0;j<=segments;j++){
   const a=Math.PI*j/segments,x=-w*Math.cos(a)
   b.point(new V(x,0,0).add(center),c,j/segments,0,.791)
   b.point(new V(x,leg+h*Math.sin(a),0).add(center),c,j/segments,1,.817)
 }
 b.join(start,1,segments,true)
}
function canopy(b:Draft,wood:Carpenter,moss:Draft){
 const n=218,rows=12,rand=rng(671)
 const s=(x:number)=>x/Math.pow(.28+.72*x*x,.39)
 const roof=(a:number,v:number)=>{
    const warp=1+.027*Math.sin(8*a+.377)+.031*Math.cos(5*a)+.017*Math.cos(13*a-v*2)
    const scale=(1-.512*v)*warp
    const throat=Math.exp(-10*(1.-Math.cos(a+.116)))
    const left=4.39*scale*s(Math.sin(a))
    const front=3.93*scale*s(Math.cos(a))
    const y=3.024+1.173*(1.-(1.-v)**1.61)+.638*throat*(1.-v)+.054*Math.sin(a*9.+.06)+.037*Math.cos(a*5-v)
    return new V(.36+left,y,front-.209)
 }
 const start=b.count
 for(let i=0;i<=n;i++){
    const a=i/n*TAU+Math.PI
    const ripe=.62*noise(Math.sin(a)*4.314,Math.cos(a)*5.233)
    const tint=new T.Color(0xb19a67).multiplyScalar(rand(.837,1.187))
    for(let j=0;j<=rows;j++){
       const t=j/rows,p=roof(a,t)
       b.point(p,tint,i/n,t,.75+.25*t,0,ripe)
    }
    if(i%6===0){
       const p=roof(a,0),q=roof(a,.863)
       p.y-=.148;q.y-=.19
       wood.beam(p,q,.092,.073,0x775538)
    }
 }
 b.join(start,rows,n,true)
 const edge=b.count
 for(let i=0;i<=n;i++){
    for(let j=0;j<3;j++){
       const p=roof(TAU*i/n+Math.PI,j===2?1:0)
       p.y-=j===0?0:.137
       b.point(p,new T.Color(j===0?0x9e7040:0x694d38),i/n,1-j/2,.71-.21*j)
    }
 }
 b.join(edge,2,n)
 // Layer the reed ends over a continuous, slightly sagging roof.
 const seam=Array.from({length:1025},(_,i)=>roof(i/1024*TAU,0))
 let distance=0,prior=seam[0]
 const cumulative=seam.map(v=>{distance+=v.distanceTo(prior);prior=v;return distance})
 let k=1
 const pieces=464
 for(let j=0;j<pieces;j++){
    const target=distance*j/pieces
    while(k<1024&&cumulative[k]<target)k++
    const a=TAU*(k-1+(target-cumulative[k-1])/(cumulative[k]-cumulative[k-1]))/1024+.0015*Math.sin(5.467*j)
    const p=roof(a,0),v=roof(a,.328)
    const end=p.clone().lerp(v,-rand(.013,.144))
    end.y-=.052
    const mid=p.clone().lerp(v,.48)
    mid.y+=.024
    sweep(b,[ring(end,.043),ring(mid,.051),ring(v,.026)],new T.Color(0xb6925f).multiplyScalar(rand(.761,1.273)),{sides:5,divisions:3})
 }
 const base=new T.Color(0x3b5824)
 const tips=new T.Color(0x93a62e)
 for(const [a0,length] of [[-.48,.93],[-.38,.82],[-.22,.35],[.45,.32],[.51,.74],[.59,.42],[.91,.57],[1.14,.96],[1.23,.76],[2.16,.42],[2.4,.758],[3.87,1.286],[5.42,.37]]){
   for(let j=0;j<8;j++){
     const a=a0+rand(-.098,.074),p=roof(a,0)
     const vine=[],v=new V(),l=rand(.32,1.04)*length
     p.y+=.057
     for(let k=0;k<=10;k++){
        const t=k/10
        v.copy(p).add(new V(.099*Math.sin(k*.381+a)+.053*t,.051*Math.sin(k*.5)-t*l,.05+.07*Math.cos(k*.42-a)))
        vine.push(ring(v.clone(),.016*(1.-t*.82)))
        for(const side of [-1,1]){
           const tip=v.clone().add(new V(side*rand(.041,.143),rand(-.145,.066),rand(-.112,.116)))
           const width=rand(.039,.081)*(1-t*.53)
           blade(moss,v,tip,new V(0,.032,0),new V(width*.4,width*.73,width),base,tips,{rows:3,cols:1,taper:.637})
        }
     }
     sweep(moss,vine,base,{sides:4})
   }
 }
 for(let j=0;j<127;j++){
    const a=TAU*j/127,v=rand(.081,.89)
    const p=roof(a,v)
    if(noise(p.x*1.35,p.z*1.219)<.58||(p.z<1.89&&Math.abs(p.x)<1.16))continue
    p.y+=.036
    for(let k=0;k<5;k++){
       const tip=p.clone().add(new V(rand(-.151,.163),rand(.091,.286),rand(-.173,.196)))
       blade(moss,p,tip,new V(0,.062,0),new V(rand(-.046,.043),0,rand(-.036,.031)),base,tips,{rows:3,cols:1,taper:-1})
    }
 }
}

export function lodge(u:Fields){
 const origin=lodgeOrigin
 const group=new T.Group()
 const stone=new Draft(),roof=new Draft(),moss=new Draft(),wood=new Carpenter(194152)
 const light=new Draft(),brass=new Draft(),shade=new Draft()
 const limewash=0xe4c695,terracotta=0xb57648
 const r=rng(4656)
 const block=(x:number,z:number,bottom:number,top:number,w:number,d:number,color:number)=>{
    const clip=Math.min(.069,(top-bottom)*.123)
    loft(stone,[[bottom,w,d],[top-clip,w,d],[top,w-.026,d-.026],[top,0,0]],color,
       {origin:new V(x,0,z),flatten:.23,segments:24,steps:1,mask:(_,__,t)=>[.67+.32*t,0,0]})
 }
 // The house straddles the broken end of a shelf. Keep the foundation deep.
 block(.29,-.28,-3.9,.51,4.065,3.67,0xa48a6e)
 block(.29,-.28,.41,.596,4.108,3.71,0xccad8c)
 for(let k=0;k<4;k++){
   block(-.078,3.381+(3-k)*.292,-.68,.122+k*.139,1.733-k*.003,.42,0xc5aa8f)
 }
 // Lower hall. A set-back vestibule catches the sunset behind the high arch.
 block(.26,-.88,.571,3.664,3.61,2.39,limewash)
 for(const side of [-1,1]){
   const x=side*2.488
   block(x,2.21,.481,1.367,.531,.968,0xb09673)
   block(x,2.21,1.341,3.263,.466,.863,limewash)
   block(x,2.21,1.38,1.49,.541,.922,terracotta)
   block(x,2.21,2.83,3.27,.55,.953,0xc59867)
   wood.beam(new V(x,2.96,3.1),new V(x,3.159,3.81),.131,.105,0x5d3826)
   wood.beam(new V(x,2.697,3.21),new V(x,3.13,3.57),.063,.061,0x795636)
   const postX=side*1.332
   wood.beam(new V(postX,.581,1.597),new V(postX,3.48,1.597),.079,.078,0x734329)
   archFill(shade,new V(postX,.856,1.54),.341,.313,.798,0x403735)
   archRing(wood,new V(postX,.856,1.581),.321,.784,.304,.102,.077,0x78513e)
   for(let k=0;k<4;k++){
      const angle=-.591+k*.376
      const window=new V(.264+side*3.65,.993,angle*2.291-1.121)
      const glass=window.clone()
      glass.x-=side*.023
      block(window.x,window.z,.93,2.72,.092,.392,0x765741)
      wood.beam(window,window.clone().addScaledVector(up,1.64),.088,.082,0x4e3322)
      const frame=glass.clone();frame.x+=side*.113
      oval(light,frame.clone().addScaledVector(up,.864),.069,.489,.257,0xffb453,{steps:6,segments:10,flatten:.593})
      for(let j=0;j<3;j++){
        const p=frame.clone().addScaledVector(up,.541+j*.311)
        wood.beam(p.clone().add(new V(side*.081,0,-.29)),p.clone().add(new V(side*.081,0,.29)),.024,.021,0x3e3532)
      }
   }
   for(const d of [2.331,3.046]){
      const p=new V(side*1.748,.563,d)
      wood.beam(p,p.clone().addScaledVector(up,.821),.132,.127,0x734a30)
      block(p.x,p.z,1.335,1.425,.179,.181,0xffcb7e)
   }
   wood.beam(new V(side*1.778,1.245,2.281),new V(side*1.778,1.245,3.19),.073,.073,0xa87536)
 }
 archRing(stone,new V(0,.51,3.216),1.936,1.04,1.808,.406,1.789,limewash)
 archRing(stone,new V(0,.56,3.253),1.913,1.03,1.79,.126,.091,0xcb9a67)
 for(let j=0;j<11;j++){
    const a=(j+1)*Math.PI/12
    const p=new V(2.145*Math.cos(a),1.557+2.067*Math.sin(a),3.237)
    const q=new V(2.31*Math.cos(a),1.557+2.219*Math.sin(a),3.217)
    wood.beam(p,q,.026,.02,0x83502e)
 }
 // The door has a lit fanlight and a metal leaf on the centre stile.
 const entrance=new V(-.014,.583,1.693)
 archFill(shade,entrance,.786,.776,1.453,0x41281f)
 archRing(wood,entrance.clone().add(new V(0,0,.085)),.747,1.441,.764,.137,.21,0x593628)
 for(let j=-4;j<=4;j++){
    const x=j*.154
    const y=2.146-.244*x*x
    wood.beam(new V(x,.61,1.71),new V(x,y,1.71),.077,.037,j%2===0?0x985b30:0x885333)
 }
 for(let j=0;j<2;j++)wood.beam(new V(-.72,1.063+j*.717,1.761),new V(.72,1.063+j*.717,1.761),.041,.032,0x4c362b)
 archFill(light,new V(0,2.057,1.747),.671,.614,.013,0xffc053)
 for(let j=0;j<5;j++){
    const a=(j+1)*Math.PI/6
    wood.beam(new V(.0,2.08,1.789),new V(.671*Math.cos(a),2.077+.632*Math.sin(a),1.789),.021,.021,0x5b321e)
 }
 oval(brass,new V(.49,1.54,1.791),.069,.069,.068,0xc48d39)
 // Bell room, cowl and finial.
 loft(stone,[[3.757,2.21,1.948],[4.38,1.994,1.848],[5.374,1.812,1.62],[5.741,1.492,1.38],[5.898,.774,.796],[5.921,0,0]],
     limewash,{origin:new V(.281,0,-.37),segments:48,steps:3,flatten:.729})
 const bellMouth=new V(.112,4.216,1.517)
 archFill(shade,bellMouth,.889,.758,.688,0x403234)
 archRing(stone,bellMouth.clone().add(new V(0,0,.11)),.882,.68,.754,.156,.436,0xdebb88)
 wood.beam(new V(-.867,4.21,1.541),new V(1.103,4.21,1.541),.08,.165,0x6d4429)
 sweep(brass,[ring(new V(.116,4.89,1.61),.269),ring(new V(.116,5.015,1.61),.196),ring(new V(.116,5.316,1.61),.137),ring(new V(.116,5.387,1.61),.024)],new T.Color(0xd79842),{sides:18})
 oval(brass,new V(.116,4.824,1.603),.073,.119,.073,0x673f24)
 wood.cord(new V(.116,5.377,1.61),new V(.116,5.728,1.61),.018,0x37251b,0)
 const spire=new V(.28,5.922,-.389)
 wood.beam(spire,spire.clone().addScaledVector(up,.732),.023,.021,0x73472a)
 oval(brass,spire,.131,.137,.119,0xc89746)
 canopy(roof,wood,moss)
 for(const side of [-1,1]){
   const p=new V(side*2.44,2.211,3.393)
   wood.beam(p.clone().addScaledVector(up,.321),p.clone().add(new V(0,.367,-.593)),.044,.044,0x785634)
   oval(light,p,.103,.193,.103,0xffbb4e)
   for(const v of [-1,1])oval(brass,p.clone().addScaledVector(up,.162*v),.148,.061,.148,0x875023)
   timberLight(wood,light,brass,new V(side*2.212,.014,4.344))
 }
 for(let k=0;k<5;k++){
    const x=r(-1.73,1.61)
    const z=r(-2.175,-1.423)
    const p=new V(x,4.02,z)
    wood.beam(p,p.clone().addScaledVector(up,.528),.094,.079,0x875839)
    oval(brass,p.clone().addScaledVector(up,.533),.15,.104,.15,0xcc8a42)
 }
 // A wind chime beneath the springing of the roof and a downlight
 // over the threshold draw a single warm point at the distant scale.
 const lamp=new V(0,2.669,2.614)
 wood.cord(lamp,new V(0,3.646,2.614),.018,0x483629,0)
 oval(light,lamp,.178,.227,.178,0xffc14e,{steps:6,segments:8})
 for(const v of [-1,1])oval(brass,lamp.clone().addScaledVector(up,.176*v),.204,.098,.204,0xba763a,{steps:4,segments:8})
 const torchPos=toWorld(new V(.0,2.14,2.922))
 const plaster=material(u,lime,{lodgeLamp:{value:torchPos}})
 plaster.fragmentShader='uniform vec3 lodgeLamp;\n'+plaster.fragmentShader.replace('colour=wash(base,n,P,ao,rough,thin,rim)+add;',`
   colour=wash(base,n,P,ao,rough,thin,rim)+add;
   vec3 source=lodgeLamp-P;
   float fire=sat(dot(n,normalize(source)))+.206;
   colour+=base*vec3(1.,.283,.053)*fire*(.44+1.06*(1.-day))/(.39+dot(source,source));
 `)
 const emissive=material(u,'add=C*(2.11+.079*sin(t*4.6)+.59*(1.-day));base=vec3(.051);')
 group.add(stone.mesh(plaster,'Ochre plaster'),roof.mesh(material(u,thatch),'Reed thatch'),wood.mesh(joinery(u),'Cedar joinery'),
  shade.mesh(material(u,'ao=.47;rough=1.;'),'Window recesses'),brass.mesh(material(u,'rim=.36;rough=.954;'),'Bell and hardware'),
  light.mesh(emissive,'Porch lights'),moss.mesh(material(u,'thin=.398;rough=.92;'),'Hanging gardens'))
 group.name='Listening house'
 group.position.copy(origin)
 group.rotation.y=southwest
 const center=toWorld(new V(.267,0,-.681))
 obstructions.push({meshed:true,x:center.x,z:center.z,top:center.y+4.6,bottom:center.y-1.12,radius:3.46})
 return group
}

function timberLight(wood:Carpenter,light:Draft,brass:Draft,p:V){
 wood.beam(p,p.clone().addScaledVector(up,1.246),.068,.074,0x70452d)
 const center=p.clone().addScaledVector(up,1.341)
 oval(light,center,.094,.17,.094,0xffbe57,{segments:8,steps:5})
 oval(brass,center.clone().addScaledVector(up,.15),.17,.083,.17,0x77482a,{segments:8,steps:5})
}
