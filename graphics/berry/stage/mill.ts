import * as T from 'three'
import {V,TAU,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft,oval} from '../../src/art/loft'
import {piping,petal} from '../../src/cast/form'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'

const beam=0x754532,brass=0xe3a253,spruce=0x294b54
const lime=`
 vec3 scratch=brush((P.xy+P.zy*vec2(.74,.1))*vec2(.31,.58));
 vec3 q=texture(randomField,P.xz*.341+.17*P.xy).rgb;
 base*=.837+.34*q.x+.26*scratch.z;
 float seam=smoothstep(.082,.19,A.y);
 base*=mix(.73,1.,seam);
 ao*=A.x;rough=.96;rim=.13;
`
const sailcloth=`
 float dist=abs(fract(patchUV.y*6.)-.5);
 float stripe=step(.462,dist);
 vec3 touch=brush(patchUV*vec2(.76,2.9));
 base*=1.+.24*touch.x-stripe*.146;
 float bands=min(patchUV.y,1.-patchUV.y);
 vec3 trim=dye(vec3(.164,.381,.437));
 vec3 gold=dye(vec3(.973,.575,.189));
 vec3 rose=dye(vec3(.737,.248,.138));
 float hem=min(patchUV.x,1.-patchUV.x);
 base=mix(base,trim,1.-smoothstep(.031,.041,hem));
 base=mix(base,gold,1.-smoothstep(.024,.032,bands));
 base=mix(base,rose,1.-smoothstep(.031,.039,abs(patchUV.y-.878)));
 float chevron=abs(patchUV.y-.766-.087*abs(patchUV.x-.5));
 base=mix(base,gold,1.-smoothstep(.012,.022,chevron));
 thin=.58;rim=.24;rough=1.;
`

// Late harvest. A flared plaster body, overhanging shingle courses and
// four bowed canvas sails lashed to the tips of a dark cedar cross.
export function mill(u:Fields){
   const group=new T.Group(),rotor=new T.Group()
   const wood=new Carpenter(564),plaster=new Draft(),glass=new Draft(),tiles=new Draft()
   const r=rng(32351)
   loft(plaster,[[-1.423,1.926,1.926],[.21,1.794,1.794],[.39,1.613,1.613],
      [1.473,1.469,1.469],[2.96,1.222,1.222],[4.483,1.094,1.094],[5.918,1.14,1.14]],
      0xf1d5a0,{segments:49,steps:5,deform:(p,a,y)=>{
         p.x+=.022*Math.cos(4*a+3*y)
         p.z+=.026*Math.sin(5*a+.54*y)
      },mask:(_,y)=>[y<.47?.56:.99,1,0]})
   for(let j=0;j<4;j++)for(let k=0;k<16;k++){
      const a=(k+j*.47)*TAU/16,i=j*.279,h=i-.32
      const radius=1.89-.097*j
      loft(plaster,[[h,radius-.061,radius-.061],[h+.033,radius,radius],
         [h+.237,radius-.01,radius-.01],[h+.272,radius-.09,radius-.09]],r()<.34?0x86706a:0xa18972,
         {segments:5,steps:1,arc:[a,a+.386],mask:(_,__,t)=>[1,4*t*(1-t),0]})
   }
   function point(a:number,y:number,radius:number){return new V(Math.sin(a)*radius,y,Math.cos(a)*radius)}
   for(const [y,w,d,tint] of [[.767,1.611,.103,beam],[3.143,1.392,.109,spruce],[3.36,1.282,.045,brass],
      [5.116,1.298,.106,beam],[5.731,1.322,.166,beam],[5.886,1.732,.105,spruce]]){
      loft(wood,[[y-d,w-.089,w-.089],[y-d*.793,w,w],[y+d*.841,w,w],[y+d,w-.119,w-.119]],tint,{steps:1})
   }
   for(let k=0;k<12;k++){
      const a=(k+.5)*TAU/12
      wood.beam(point(a,.68,1.596),point(a,3.136,1.247),.062,.076,beam)
      wood.beam(point(a,3.136,1.234),point(a,5.76,1.171),.081,.091,beam)
      wood.beam(point(a,5.012,1.14),point(a,5.869,1.786),.068,.071,beam)
      if(k%2===0)wood.beam(point(a,3.353,1.23),point(a+TAU/12,4.087,1.153),.052,.052,beam)
   }
   for(let i=0;i<8;i++){
      const a=(i%4)*TAU/4+(i<4?.34:0),y=i<4?2.174:4.414
      const radius=i<4?1.443:1.175
      const frame=(x:number,dy:number,z:number)=>point(a,y+dy,radius+z-.1*dy).add(point(a+TAU*.25,0,x))
      const points=[frame(-.243,-.384,0),frame(-.243,.183,0),frame(-.166,.362,0),
         frame(0,.421,0),frame(.166,.362,0),frame(.243,.183,0),frame(.243,-.384,0)]
      const centre=glass.point(frame(0,.014,0),new T.Color(0xffc269))
      for(let j=0;j<points.length;j++){
         const first=glass.point(points[j],new T.Color(0xff9b35))
         glass.point(points[(j+1)%points.length],new T.Color(0xffa445))
         glass.triangle(centre,first,first+1)
      }
      piping(wood,points,.063,spruce,7,3)
      wood.beam(frame(-.33,-.394,.027),frame(.33,-.395,.026),.056,.081,beam)
      wood.beam(frame(0,-.378,.023),frame(0,.425,.018),.021,.027,beam)
      wood.beam(frame(-.248,.067,.019),frame(.249,.067,.019),.018,.024,beam)
   }
   for(let j=0;j<8;j++){
      const h=5.873+.307*j,w=1.893-1.684*(1-(1-j/8)**1.57)
      const upper=1.891-1.676*(1-(1-(j+1)/8)**1.57)
      loft(tiles,[[h-.088,w-.219,w-.219],[h-.073,w,w],[h+.026,w,w],[h+.354,upper-.124,upper-.124]],
         j%3?0xca5036:0xb44132,{steps:2,segments:64,deform:(p,a)=>{
            p.y+=.041*Math.sin(a*4+j*.431)+.031*Math.cos(a*17+j*2.762)
         },pigment:(c,a,_,t)=>c.multiplyScalar((t<.18?.67:1.064)+.061*Math.floor(1.5*Math.sin(12*a+j)))})
   }
   loft(wood,[[8.112,.341,.341],[8.357,.176,.176],[8.493,.221,.221],[8.699,.077,.077],[9.33,.026,.027]],brass)
   oval(wood,new V(0,8.692,0),.194,.181,.194,brass)
   petal(wood,new V(0,9.016,0),new V(1.062,9.45,0),new V(0,.224,0),spruce,new V(.059,.16,.06))
   petal(wood,new V(0,9.016,0),new V(-.563,9.629,0),new V(.162,.127,0),brass)
   wood.beam(new V(0,5.483,.989),new V(0,5.483,2.271),.241,.216,beam)
   group.add(plaster.mesh(material(u,lime),'Buttered limewash'),wood.mesh(joinery(u),'Oak and painted shutters'),
      tiles.mesh(material(u,'base*=.98+brush(patchUV*3.).x*.47;rough=.931;'),'Scalloped tiles'),
      glass.mesh(material(u,'add=base*(1.4-day);'),'Honey windows'))
   const spar=new Carpenter(7913),canvas=new Draft()
   for(let k=0;k<4;k++){
      const a=k*TAU/4,c=Math.cos(a),s=Math.sin(a)
      const pt=(i:number,j:number,z:number)=>new V(c*i+s*j,c*j-s*i,z)
      const fabric=(x:number,y:number)=>{
         const w=.686+.449*y
         return pt(x*w-.021,1.046+y*3.41+.107*x,.102+.166*x+.127*Math.sin(x*Math.PI)*Math.sin(y*Math.PI))
      }
      spar.beam(pt(0,.02,-.05),pt(0,4.813,-.041),.086,.093,beam,0,.498)
      const first=canvas.count
      for(let j=0;j<=18;j++)for(let i=0;i<=6;i++){
         canvas.point(fabric(i/6,j/18),new T.Color(0xffe5a4),i/6,j/18)
      }
      canvas.join(first,6,18)
      for(let j=0;j<7;j++){
         const y=j/6,a=fabric(0,y),b=fabric(1,y)
         a.z-=.132;b.z-=.103
         spar.beam(a,b,.031,.035,j%6?beam:spruce)
      }
      spar.cord(fabric(1,0),fabric(1,1),.021,0xb88b55,0)
      spar.cord(pt(0,4.778,-.026),fabric(1,1),.017,0x98532a,.037)
      spar.cord(pt(0,.292,-.026),fabric(1,0),.019,0x98532a,.014)
   }
   oval(spar,new V(0,0,.101),.414,.414,.186,spruce)
   oval(spar,new V(0,0,.219),.279,.279,.113,brass)
   rotor.add(canvas.mesh(material(u,sailcloth),'Sun-dyed sails'),spar.mesh(joinery(u),'The mill cross'))
   rotor.position.set(0,5.483,2.201)
   group.position.set(31.362,26.163,-142.871)
   group.scale.setScalar(.869)
   group.rotation.y=.742
   return {group,rotor}
}
