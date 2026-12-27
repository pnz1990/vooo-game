import * as T from 'three'
import {V,TAU,rng,smooth} from '../math'
import {loft,oval,axes} from '../art/loft'
import {Draft} from '../art/mesh'
import {Carpenter,joinery} from '../art/joinery'
import {blade} from '../art/petals'
import {piping,panel} from '../cast/form'
import {celPaint,himself} from '../cast/paint'
import type {Fields} from '../render/field'
import {bronze,honey,wheat,indigo,teal,bark,sigil,tiny} from '../art/filigree'

export {bronze,honey,wheat,indigo,teal,bark,sigil} from '../art/filigree'
export {chest,chestKit} from './chest'

// The display shield and the one on his arm use the very same shell. Only
// transforms/visibility are animated. Separate scenes keep separate lights.
const shields=new WeakMap<Fields,T.Mesh>()
export function shield(u:Fields){
   const cached=shields.get(u)
   if(cached)return cached.clone()
   const b=new Draft()
   const profile=(a:number)=>{
      const x=Math.sin(a),y=Math.cos(a)
      return [x*.342*(1+.166*y),y*.399+.043*Math.sin(a)**2-.041*smooth(.71,1,-y)**2]
   }
   const stud={segments:7,steps:3}
   const bands=[[0,.119,0xaa572d],[.49,.088,0xb86634],[.835,.047,0x9f4e2a],
      [.856,.052,bronze],[.876,.061,wheat],[.9,.053,honey],[.918,.033,indigo],
      [.968,.026,indigo],[.986,.029,honey],[1,.006,bronze],[1,-.021,bronze],
      [.969,-.036,bark],[.943,-.031,0x542c23],[0,.054,0x642e20]]
   const sides=48
   for(let j=0;j<bands.length;j++){
      const [w,z,c]=bands[j],grain=j<=2?1:j>=12?-1:0
      for(let i=0;i<=sides;i++){
         const [x,y]=profile(i*TAU/sides)
         b.point(new V(x*w,y*w,z),new T.Color(c),x*w,y*w,.99,grain)
      }
   }
   b.join(0,sides,bands.length-1,true)
   for(let i=0;i<12;i++){
      const [x,y]=profile(i*TAU/12)
      oval(b,new V(x*.945,y*.945,.029),.012,.012,.011,wheat,stud)
   }
   // Press each leaf onto the curve of the wood. Keeping relief shallow
   // prevents a bright gap under the emblem when Vooo turns sideways.
   const relief=(x:number,y:number,h=0)=>new V(x,y,.129-.084*Math.hypot(x/.342,y/.399)+h)
   for(const s of [-1,1]){
      for(let j=0;j<3;j++){
         const x=s*(.152-.035*j),y=-.093-.076*j
         blade(b,relief(s*.002,y-.05,.002),relief(x,y+.035),new V(s*.018,-.013,.01),
            new V(-s*.016,.026,0),new T.Color(0xb36531),new T.Color(wheat),{rows:5,crease:.27*s})
      }
      blade(b,relief(s*.003,.126,.005),relief(s*.182,.227,.007),new V(s*.025,.03,.006),
         new V(-s*.022,.051,0),new T.Color(0x0b7567),new T.Color(0x78ddb3),{rows:7,crease:.26*s})
      piping(b,[relief(s*.014,.135,.012),relief(s*.054,.18,.017),relief(s*.108,.217,.025),relief(s*.165,.229,.012)],.0045,0xb4ea9f,4,2)
   }
   piping(b,[relief(0,-.297),relief(0,-.16,.002),relief(0,.02),relief(-.014,.205),relief(.041,.289)],.009,honey,5,3)
   loft(b,[[-.016,.084,.084],[.004,.09,.09],[.012,.082,.082],[.018,.072,.072],[.018,0,0]],honey,
      {origin:new V(0,.015,.124),rotation:axes(new V(0,0,1)),segments:18,steps:1,
       pigment:(c,_a,y)=>{if(y>.013)c.set(indigo);else if(y<.006)c.set(bronze)}})
   sigil(b,new V(0,.015,.145),.068,wheat)
   oval(b,new V(0,.015,.156),.016,.016,.013,teal,stud)
   for(const y of [-.097,.097]){
      piping(b,[new V(-.176,y,.021),new V(-.119,y,-.083),new V(-.04,y,-.146),
          new V(.091,y,-.121),new V(.174,y,.028)],.024,0x633623,7,3)
      for(const s of [-1,1])oval(b,new V(.18*s,y,.003),.028,.038,.027,bronze,stud)
   }

   const mat=celPaint(u,`
      rim=.161;wrap=.173;
      if(abs(A.y)>.5){
         vec2 p=patchUV;
         vec2 wav=texture(randomField,p*vec2(.78,.39)).rg-.5;
         vec2 cut=vec2(p.x*4.,p.y*.75)+wav*.18;
         float grain=texture(randomField,cut).g;
         float fine=1.-smoothstep(.002,.009+fwidth(p.x),abs(fract((p.x+.051)*9.7)-.5)*.103);
         base*=.7+.58*grain+.32*wav.r-.19*fine;
         if(A.y>0.){
            float aa=max(fwidth(p.y),.0012);
            float arc=p.y-.052-.44*p.x*p.x;
            float join=arc+.012*cos(p.x*64.);
            float tile=cos(p.x*64.)*sin(arc*71.);
            vec3 cap=vec3(.023,.087,.114)*(.98+.19*tile+.31*wav.g);
            base=mix(base,cap,smoothstep(-aa,aa,join));
            float trim=1.-smoothstep(.002,.006+aa,abs(join));
            base=mix(base,vec3(.96,.48,.13),trim*(1.-smoothstep(.005,.03,aa)));
         }
      }
   `)
   const model=b.mesh(mat,'Acorn Shield')
   model.userData.shared='shield'
   model.visible=false
   shields.set(u,himself(model))
   return model.clone()
}

// Wooden stakes lift away along the grooves, leaving the arches in place.
export function portcullis(u:Fields,wide=2.51,height=3.89){
  const root=new T.Group(),wood=new Carpenter(7861),trim=new Draft()
  const rail=height*.58
  for(let i=-6;i<=6;i++){
     const x=i*wide/6
     wood.beam(new V(x,.139,0),new V(x,height+.413,0),.073,.077,0x61382d,.05,.871)
     loft(trim,[[-.146,0,0],[.153,.102,.103],[.178,.082,.082],[.232,.091,.091]],bronze,
        {segments:6,steps:1,origin:new V(x,0,0)})
  }
  for(const y of [.53,rail]){
     panel(trim,new V(0,y,.013),wide*2+.12,.148,.227,.039,.017,indigo)
     panel(trim,new V(0,y+.054,.129),wide*2+.131,.022,.026,.01,.004,bronze)
     for(let i=-6;i<=6;i++)oval(trim,new V(i*wide/6,y,.129),.034,.034,.021,honey,tiny)
  }
  oval(trim,new V(0,rail,.146),.421,.421,.074,bronze)
  oval(trim,new V(0,rail,.187),.377,.377,.074,indigo)
  sigil(trim,new V(0,rail,.27),.336,wheat)
  root.add(wood.mesh(joinery(u),'Spindles'),trim.mesh(celPaint(u),'Seal and teeth'))
  return root
}

export function pressurePlate(u:Fields){
   const group=new T.Group(),plinth=new Draft(),cap=new Draft(),seal=new Draft()
   loft(plinth,[[-.137,.67,.67],[.056,.66,.66],[.079,.631,.631],[.085,.512,.512],[.033,.489,.489]],indigo,{segments:52})
   loft(plinth,[[.016,.667,.667],[.042,.673,.673],[.048,.669,.669]],honey,{segments:52,steps:1})
   loft(cap,[[.039,.49,.49],[.189,.516,.516],[.214,.493,.493],[.221,0,0]],0x985230,{segments:48})
   loft(cap,[[.116,.518,.518],[.176,.525,.525],[.196,.493,.493]],honey,{segments:48})
   sigil(seal,new V(0,0,0),.391,wheat)
   const glyph=seal.mesh(celPaint(u,'add=base*.44;'),'Sun inlay')
   glyph.rotation.x=-Math.PI/2;glyph.position.y=.229
   const knob=new T.Group()
   knob.add(cap.mesh(celPaint(u),'Plate'),glyph)
   group.add(plinth.mesh(celPaint(u),'Seat'),knob)
   group.userData.knob=knob
   return group
}

export function web(u:Fields){
   const group=new T.Group(),silk=new Draft(),r=rng(5771)
   const hub=new V(-.427,1.594,0)
   const rim:V[]=[]
   for(let i=0;i<16;i++){
      const a=TAU*(i+.598)/16
      const x=Math.sin(a),y=Math.cos(a)
      const w=(x<0?2.12:2.973)/Math.abs(x),h=(y<0?1.767:2.372)/Math.abs(y)
      const q=Math.min(w,h)
      const tip=hub.clone().add(new V(x*q,q*y,r(-.06,.094)))
      rim.push(tip)
      piping(silk,[hub,tip.clone().lerp(hub,.516).add(new V(.017,-.063,.061)),tip],.019,0xded6bd,5,4)
   }
   for(let i=0;i<16;i++){
     for(let j=1;j<=7;j++){
        const k=j*.14
        const a=hub.clone().lerp(rim[i],k),b=hub.clone().lerp(rim[(i+1)%16],k)
        const mid=a.clone().lerp(b,.51).lerp(hub,.106)
        mid.y-=r(.013,.087)*k
        piping(silk,[a,mid,b],r(.008,.017),0xe1d4cb,4,4)
        if(r()<.16)oval(silk,mid,.028,.048,.029,0xace6da,tiny)
     }
   }
   const shade=celPaint(u,'add=base*.158;')
   group.add(silk.mesh(shade,'Dew on silk'))
   return group
}

export function brazier(u:Fields){
   const group=new T.Group(),pole=new Draft()
   loft(pole,[[-.19,.38,.38],[.12,.381,.381],[.167,.312,.312],[.211,.187,.187],[.611,.138,.138],[.71,.271,.271],
     [.846,.371,.371],[.862,.405,.405],[.917,.406,.406],[.942,.316,.316],[.783,.184,.184]],indigo,{segments:52})
   for(const [w,y] of [[.34,.14],[.171,.519],[.412,.88]])loft(pole,[[-.017,w,w],[0,w+.008,w+.008],[.031,w,w]],honey,{segments:16,origin:new V(0,y,0)})
   group.add(pole.mesh(celPaint(u),'Brazier'))
   return group
}
