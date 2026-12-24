import * as T from 'three'
import {V,TAU,rng,smooth} from '../math'
import {loft,oval,axes} from '../art/loft'
import {Draft} from '../art/mesh'
import {Carpenter,joinery} from '../art/joinery'
import {piping,panel,petal} from '../cast/form'
import {celPaint,himself} from '../cast/paint'
import type {Fields} from '../render/field'
import {bronze,honey,wheat,indigo,teal,bark,sigil,tiny} from '../art/filigree'

export {bronze,honey,wheat,indigo,teal,bark,sigil} from '../art/filigree'
export {chest,chestKit} from './chest'

export function shield(u:Fields){
   const b=new Draft()
   // A convex walnut buckler. Its outer profile follows the cup and
   // pointed nut, with a brass rolled rim and a small enamel sprout.
   const profile=(a:number)=>{
      const x=Math.sin(a),y=Math.cos(a)
      return [x*.342*(1+.166*y),y*.399+.043*Math.sin(a)**2-.041*smooth(.71,1,-y)**2]
   }
   const bands=[[.005,.119,bark],[.62,.074,0x9e4c28],[.843,.046,0xaf6235],[.868,.057,honey],[.898,.052,honey],
      [.914,.033,indigo],[.973,.021,indigo],[.989,.024,honey],[1.,.006,bronze],[1,-.021,bronze],[.972,-.036,bark],[.002,.054,0x4a2c24]]
   const r=rng(329)
   for(let j=0;j<bands.length;j++){
      const [w,z,c]=bands[j]
      for(let i=0;i<=64;i++){
         const a=i*TAU/64,[x,y]=profile(a)
         const tint=new T.Color(j<=2&&y>.131+.014*Math.cos(x*47)?0x263d47:c)
         if(j<=2)tint.multiplyScalar(r(.978,1.1))
         b.point(new V(x*w,y*w,z),tint,i/64,j/11,.99)
      }
   }
   b.join(0,64,11,true)
   for(let i=0;i<12;i++){
      const [x,y]=profile(i*TAU/12)
      oval(b,new V(x*.949,y*.949,.027),.013,.013,.012,wheat,tiny)
   }
   for(const side of [-1,1]){
      for(let i=0;i<3;i++){
         const x=side*(.116-i*.032),y=-.076*i
         petal(b,new V(.001,y-.063,.122),new V(x,y+.003,.102),new V(0,.038,.004),honey)
      }
      petal(b,new V(0,.131,.114),new V(side*.169,.225,.074),new V(-side*.019,.043,0),teal)
   }
   piping(b,[new V(0,.095,.121),new V(-.012,.213,.111),new V(.042,.282,.083)],.012,honey)
   oval(b,new V(0,.034,.123),.077,.078,.029,bronze)
   sigil(b,new V(0,.035,.151),.067,wheat)
   // Twin rawhide loops join the back of the shell to the bracer.
   for(const y of [-.097,.097]){
      piping(b,[new V(-.176,y,.021),new V(-.119,y,-.083),new V(-.04,y,-.146),
          new V(.091,y,-.121),new V(.174,y,.028)],.024,0x633623,7,3)
      for(const s of [-1,1])oval(b,new V(.18*s,y,.003),.028,.038,.027,bronze,tiny)
   }
   const shield=b.mesh(celPaint(u,'wrap=.176;rim=.246;'),'Acorn Shield')
   shield.userData.shared='shield'
   shield.visible=false
   return himself(shield)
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
   loft(plinth,[[-.137,.67,.67],[.056,.66,.66],[.079,.631,.631],[.085,.512,.512],[.033,.489,.489]],indigo,{segments:16})
   loft(plinth,[[.016,.667,.667],[.042,.673,.673],[.048,.669,.669]],honey,{segments:16,steps:1})
   loft(cap,[[.039,.49,.49],[.189,.516,.516],[.214,.493,.493],[.221,0,0]],0x985230,{segments:24})
   loft(cap,[[.116,.518,.518],[.176,.525,.525],[.196,.493,.493]],honey,{segments:24})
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
      piping(silk,[hub,tip.clone().lerp(hub,.516).add(new V(.017,-.063,.061)),tip],.019,0xded6bd,5,3)
   }
   for(let i=0;i<16;i++){
     for(let j=1;j<=7;j++){
        const k=j*.14
        const a=hub.clone().lerp(rim[i],k),b=hub.clone().lerp(rim[(i+1)%16],k)
        const mid=a.clone().lerp(b,.51).lerp(hub,.106)
        mid.y-=r(.013,.087)*k
        piping(silk,[a,mid,b],r(.008,.017),0xe1d4cb,4,2)
        if(r()<.16)oval(silk,mid,.028,.048,.029,0xace6da,tiny)
     }
   }
   const shade=celPaint(u,'add=base*.158;')
   group.add(silk.mesh(shade,'Dew on silk'))
   return group
}

export function brazier(u:Fields){
   const group=new T.Group(),pole=new Draft(),flame=new Draft(),r=rng(982)
   loft(pole,[[-.19,.38,.38],[.12,.381,.381],[.167,.312,.312],[.211,.187,.187],[.611,.138,.138],[.71,.271,.271],
     [.846,.371,.371],[.862,.405,.405],[.917,.406,.406],[.942,.316,.316],[.783,.184,.184]],indigo,{segments:16})
   for(const [w,y] of [[.34,.14],[.171,.519],[.412,.88]])loft(pole,[[-.017,w,w],[0,w+.008,w+.008],[.031,w,w]],honey,{segments:16,origin:new V(0,y,0)})
   for(let i=0;i<10;i++){
      const x=r(-.219,.211),z=r(-.217,.211)
      const geo=axes(new V(r(-.346,.346),1,r(-.288,.297)))
      loft(flame,[[0,.062,.061],[.122,.112,.094],[.26,.083,.094],[r(.357,.734),0,0,r(-.071,.091)]],i%3?0xff8e24:0xffdf4e,
         {segments:9,origin:new V(x,.821,z),rotation:geo,pigment:(c,_a,_y,v)=>c.lerp(new T.Color(0xff4931),v*v)})
   }
   const fire=celPaint(u,'add=base*1.857;',{},`
      float f=max(0.,position.y-.85);
      P.x+=.31*f*sin(t*7.51+f*6.47+position.z*9.);
      P.y+=f*.284*sin(t*11.1+position.x*17.);
   `)
   group.add(pole.mesh(celPaint(u),'Brazier'),flame.mesh(fire,'Living fire'))
   return group
}
