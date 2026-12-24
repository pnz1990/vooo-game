import * as T from 'three'
import {V,TAU} from '../math'
import {Draft} from '../art/mesh'
import {loft,oval,axes} from '../art/loft'
import {bronze,honey,wheat,indigo,teal,sigil} from '../art/filigree'
import {piping,panel} from '../cast/form'
import {celPaint} from '../cast/paint'
import type {Fields} from '../render/field'

const seam=0x101f32,velvet=0x7d2136,fold=0x431428,edge=0xffd071,cedar=0xa2512e
const rivet={segments:7,steps:3},hingeY=.407
// Closed, chamfered rectangular mouldings, with the hollow returned edge on
// the inside. The fourth and fifth values are paint and occlusion.
type Section=[number,number,number,number,number?]
function rim(b:Draft,profile:Section[],wood=false){
   const k=b.count
   for(const [y,x,z,paint,occlusion] of profile){
      const c=new T.Color(paint),q=Math.min(.035,x,z)
      for(const [u,v] of [[q-x,z],[x-q,z],[x,z-q],[x,q-z],[x-q,-z],[q-x,-z],[-x,q-z],[-x,z-q]]){
         b.point(new V(u,y,v),c,u+v,2*y,occlusion,Number(wood))
      }
   }
   for(let j=0;j<profile.length-1;j++)for(let i=0;i<8;i++){
      const a=k+j*8+i,b1=k+j*8+(i+1)%8
      b.quad(a,b1,b1+8,a+8)
   }
}

function casework(b:Draft){
   // Set the velvet cushion down inside the box. Shade into the four seams.
   rim(b,[[.034,0,0,seam],[.034,.44,.31,seam],[.062,.475,.338,indigo],[.069,.481,.344,bronze],
      [.088,.481,.344,honey],[.094,.476,.338,indigo],[.114,.46,.322,indigo],
      [.119,.44,.312,seam],[.148,.378,.237,fold,.57],[.156,.306,.17,velvet,.79],
      [.172,.22,.113,0xa83841],[.175,0,0,0xb54445]])
   for(let i=0;i<3;i++){
      const y=.103+.083*i
      rim(b,[[y,.443,.298,0x502121,.61],[y+.01,.454,.31,cedar,.78],
         [y+.069,.454,.31,i===1?0x944529:cedar],[y+.078,.45,.306,0xbf6937],[y+.083,.443,.298,0x70351e,.83]],true)
   }
   rim(b,[[.333,.45,.307,seam],[.345,.476,.331,indigo],[.359,.48,.338,indigo],
      [.367,.485,.343,bronze],[.383,.485,.343,edge],[.39,.48,.338,bronze],
      [hingeY,.472,.328,indigo],[hingeY,.407,.261,indigo],[hingeY-.006,.395,.253,edge],
      [.373,.387,.245,0xd58d42],[.363,.382,.24,0xab4746],[.307,.373,.232,velvet,.83],
      [.19,.377,.239,0x611e32,.62],[.142,.379,.238,fold,.48]])
   for(const s of [-1,1]){
      const x=.346*s
      for(const dir of [-1,1]){
         const z=.314*dir
         loft(b,[[-.02,.046,.054],[.015,.061,.07],[.054,.073,.078],[.067,.066,.068]],bronze,
            {segments:8,steps:1,flatten:.46,origin:new V(x,.008,.254*dir),pigment:(c,_a,y)=>c.multiplyScalar(y>.017?1.1:.58)})
         panel(b,new V(x,.22,z),.127,.278,.035,.018,.007,bronze,1)
         panel(b,new V(x,.22,.329*dir),.095,.265,.026,.014,.006,indigo,1)
         for(const y of [.143,.224,.304])oval(b,new V(x,y,.339*dir),.017,.017,.013,honey,rivet)
      }
      // Cast hinge barrel on the back. Short handgrips on the ends.
      const horizontal=axes(new V(1,0,0))
      loft(b,[[-.085,0,0],[-.08,.032,.032],[.08,.032,.032],[.085,0,0]],bronze,
         {origin:new V(x,hingeY,-.337),segments:8,steps:1,rotation:horizontal})
      for(const z of [-.106,.106])oval(b,new V(s*.456,.267,z),.019,.04,.04,bronze,rivet)
      piping(b,[new V(s*.457,.264,-.106),new V(s*.493,.189,-.08),new V(s*.495,.175,0),
         new V(s*.493,.189,.08),new V(s*.457,.264,.106)],.014,honey,6,2)
   }
}

// A stave of the barrel lid. End caps and the inner vault are separate
// surfaces, so there is never a solid plane between the lid and its lining.
function vault(b:Draft){
   const point=(x:number,a:number,r:number)=>new V(x,.81*r*Math.sin(a),r*Math.cos(a))
   const steps=18
   for(let i=0;i<9;i++){
      const first=b.count
      for(const [t,r,paint] of [[0,.311,0x64271a],[.09,.317,0xc07842],[.6,.32,i%2?0xa55330:0xae6036],[.92,.316,0x984b2a],[1,.311,0x64271a]]){
         const a=(i+t)*Math.PI/9
         for(const x of [-.451,.451])b.point(point(x,a,r),new T.Color(paint),x,.68*a,.98,1)
      }
      b.join(first,1,4)
   }
   function strip(bands:number[][],inside=false){
      const k=b.count
      for(let j=0;j<=steps;j++){
         const a=j*Math.PI/steps
         for(const [x,r,hue,ao] of bands)b.point(point(x,a,r),new T.Color(hue),x,a,ao)
      }
      b.join(k,bands.length-1,steps,inside)
   }
   strip([[-.42,.278,fold,.42],[-.363,.27,velvet,.68],[-.319,.269,0xb9473e],
      [-.301,.269,0xf6be69],[-.293,.266,velvet],[-.184,.26,0xaa3447],
      [0,.267,0x8f2c40],[.184,.26,0xaa3447],[.293,.266,velvet],[.301,.269,0xf6be69],
      [.319,.269,0xb9473e],[.363,.27,velvet,.68],[.42,.278,fold,.42]],true)
   for(const s of [-1,1]){
      const x=.346*s
      strip([[x-.068,.314,bronze],[x-.057,.344,honey],[x-.045,.344,edge],[x-.041,.336,indigo],
         [x+.041,.336,indigo],[x+.045,.344,edge],[x+.057,.344,honey],[x+.068,.314,bronze]])
      strip([[s*.427,.315,bronze],[s*.44,.331,honey],[s*.465,.322,bronze],[s*.47,.293,indigo],
         [s*.462,.283,indigo],[s*.46,.273,cedar],[s*.46,.001,0x853a24],[s*.401,.001,fold],[s*.401,.281,velvet]],s<0)
      for(let i=1;i<6;i++)oval(b,point(x,i*Math.PI/6,.338),.018,.018,.018,honey,rivet)
   }
   rim(b,[[.026,.445,.29,seam],[.033,.466,.326,indigo],[.026,.482,.34,bronze],
      [.005,.482,.34,honey],[0,.469,.33,indigo],[0,.412,.275,indigo],[.008,.401,.266,edge],[.034,.4,.264,bronze]])
   panel(b,new V(0,-.031,.356),.225,.249,.048,.072,.014,honey,3)
   panel(b,new V(0,-.03,.381),.186,.208,.027,.063,.007,indigo,3)
   sigil(b,new V(0,-.019,.397),.084,wheat)
   oval(b,new V(0,-.019,.413),.019,.019,.008,teal,rivet)
}

// The same blossom as on the clasp is embroidered on the curved inner
// lining. Keep the embroidery on the fabric as the lid swings open.
function embroidery(b:Draft){
   function stitch(x:number,z:number){
      return new V(x,.81*Math.sqrt(.254**2-z*z),z)
   }
   const ring=b.count
   for(let j=0;j<=32;j++)for(const [r,c] of [[.172,0xc78448],[.18,edge],[.186,0x934033]]){
      const a=j*TAU/32
      b.point(stitch(Math.cos(a)*r,Math.sin(a)*r),new T.Color(c))
   }
   b.join(ring,2,32)
   for(let i=0;i<5;i++){
      const a=i*TAU/5,k=b.count
      for(let j=0;j<=5;j++)for(const s of [-1,0,1]){
         const y=.014+.13*j/5,x=s*.039*Math.sin(Math.PI*j/5)
         b.point(stitch(y*Math.sin(a)+x*Math.cos(a),y*Math.cos(a)-x*Math.sin(a)),new T.Color(s>0?0xe58743:edge))
      }
      b.join(k,2,5)
   }
   oval(b,stitch(0,0),.029,.013,.029,teal,rivet)
   for(const s of [-1,1])for(let j=-2;j<=2;j++){
      const z=j*.074,c=new T.Color(honey)
      const p=b.count
      for(const [u,v] of [[0,.024],[.013,0],[0,-.024],[-.013,0]])b.point(stitch(.238*s+u,z+v),c)
      b.quad(p,p+1,p+2,p+3)
   }
}

function glints(u:Fields){
   const halo=new Draft()
   for(let i=0;i<3;i++){
      const x=[-.218,.035,.237][i],h=[.829,.94,.797][i],k=halo.count
      for(let j=0;j<8;j++){
         const a=j*TAU/8,r=j%2?.012:i===1?.082:.063
         halo.point(new V(x+r*Math.sin(a),h+r*1.46*Math.cos(a),0),new T.Color(wheat))
      }
      halo.point(new V(x,h,0),new T.Color(0xfffdde))
      for(let j=0;j<8;j++)halo.triangle(k+j,k+(j+1)%8,k+8)
   }
   const m=halo.mesh(celPaint(u,'add=base*.95;'),'Treasure light')
   m.userData.noShade=true
   return m
}

export function chestKit(u:Fields){
   const lower=new Draft(),upper=new Draft()
   casework(lower);vault(upper);embroidery(upper)
   const finish=celPaint(u,`
      if(A.y>.5){
         vec2 uv=patchUV*vec2(.62,2.8);
         vec3 gouge=texture(randomField,uv*.24).rgb;
         float stripe=texture(randomField,uv+gouge.rg*.083).g;
         base*=.56+.68*stripe+.22*gouge.g;
         n=normalize(n+(gouge-.5)*.09);
      }
      rim=.139;wrap=.103;
   `)
   const box=lower.mesh(finish,'Chest and fittings')
   const lid=upper.mesh(finish,'Cedar lid')
   lid.position.z=.337
   const gleam=glints(u)
   return ()=>{
      const root=new T.Group(),hinge=new T.Group(),spark=gleam.clone()
      hinge.add(lid.clone())
      hinge.position.set(0,hingeY,-.337)
      root.add(box.clone(),hinge,spark)
      root.userData.lid=hinge
      root.userData.gleam=spark
      return root
   }
}
export function chest(u:Fields){return chestKit(u)()}
