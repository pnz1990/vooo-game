import * as T from 'three'
import {V,TAU,smooth} from '../../src/math'
import {loft,oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {panel,petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {material} from '../../src/render/surface'
import {type Fields} from '../../src/render/field'
import {GardenRock} from '../../src/environment/rocks'
import {honey,indigo,wheat,bronze} from '../../src/environment/keepsakes'
import type {Run} from '../game/run'

type Mark='moon'|'sun'
const blue=0x62deff,amber=0xffbc35,slate=0x23404a,green=0x296c6a
const colour=(id:Mark)=>id==='moon'?blue:amber
const face=(a:number,r:number,z=0)=>new V(Math.sin(a)*r,Math.cos(a)*r,z)
function border(b:Draft,centre:V,r:number,w:number,tint:number){
   piping(b,Array.from({length:37},(_,i)=>face(i*TAU/36,r).add(centre)),w,tint,6,1)
}

// One motif appears on the switch, above it in the air, and on the door.
// Build the crescent between two arcs to keep the sky visible through it.
function mark(b:Draft,id:Mark,centre:V,radius:number,paint=colour(id)){
   if(id==='sun'){
      oval(b,centre,.574*radius,.574*radius,.173*radius,paint)
      for(let i=0;i<10;i++){
         const a=TAU*i/10
         petal(b,face(a,.638*radius).add(centre),face(a,(i%2?.943:1.08)*radius).add(centre),
            face(a+TAU*.25,.157*radius),paint,new V(0,0,.041))
      }
   }else{
      const begin=b.count
      for(let j=0;j<=28;j++){
         const d=j/28
         const left=face(.148-4.119*d,.941)
         const right=face(-1.182-2.027*d,1.013)
         const e=face(-1.182,1.013).sub(face(.148,.941))
         const f=face(-3.209,1.013).sub(face(-3.971,.941))
         right.sub(e.lerp(f,d))
         for(let k=0;k<=4;k++){
            const p=left.clone().lerp(right,k/4)
            p.z=.163*Math.sin(k*Math.PI/4)*Math.sin(d*Math.PI)
            p.multiplyScalar(radius).add(centre)
            b.point(p,new T.Color(paint),k/4,d)
         }
      }
      b.join(begin,4,28)
      const gleam=centre.clone().add(new V(radius*.515,.383*radius,0))
      for(let i=0;i<4;i++){
         petal(b,gleam,face(i*TAU/4,(i%2?.27:.384)*radius).add(gleam),
            face((i+1)*TAU/4,.081*radius),wheat)
      }
   }
}
function light(u:Fields){
   const power={value:0}
   const mat=celPaint(u,'add=base*power;spice=.163;rim=.12;',{power})
   mat.fragmentShader='uniform float power;\n'+mat.fragmentShader
   return {power,mat}
}

export function seal(u:Fields,id:Mark){
   const root=new T.Group(),knob=new T.Group()
   const base=new Draft(),cap=new Draft(),inset=new Draft(),glyph=new Draft()
   const tint=colour(id)
   loft(base,[[-.413,.64,.64],[.074,.659,.659],[.114,.609,.609],[.119,.521,.521],[.061,.469,.469]],slate)
   loft(base,[[.021,.662,.662],[.047,.668,.668],[.061,.666,.666]],honey)
   loft(cap,[[.046,.486,.486],[.198,.49,.49],[.214,.432,.432],[.22,0,0]],id==='moon'?0x195675:0xa54c20)
   loft(cap,[[.126,.497,.497],[.159,.497,.497],[.162,.492,.492]],bronze)
   mark(inset,id,new V(),.328,tint)
   border(inset,new V(),.418,.012,tint)
   mark(glyph,id,new V(),.416,tint)
   const top=inset.mesh(celPaint(u,'add=base*.93;'),'Sky inlay')
   top.rotation.x=-TAU/4;top.position.y=.237
   const glow=light(u)
   const icon=glyph.mesh(glow.mat,id==='sun'?'Sun seal':'Moon seal')
   icon.userData.noShade=true;top.userData.noShade=true
   knob.add(cap.mesh(celPaint(u),'Seal cap'),top)
   root.add(base.mesh(celPaint(u),'Carved socket'),knob,icon)
   root.userData.knob=knob
   root.userData.wake=(t:number,eye:V,age:number)=>{
      const fade=smooth(.23,.973,age)
      icon.visible=fade<1
      if(!icon.visible)return
      icon.position.y=1.412+.143*Math.sin(t*2.714)+1.228*smooth(0,1,age)
      icon.rotation.y=Math.atan2(eye.x-root.position.x,eye.z-root.position.z)+.43*Math.sin(1.86*t)
      icon.scale.setScalar(Math.max(.008,1-fade))
      glow.power.value=1.366+Math.sin(t*2.062)*.213+1.463*fade
   }
   return root
}

const centreY=2.673
const arc=(a:number,r:number,z:number)=>face(a,r,z).add(new V(0,centreY,0))
function archBlock(b:Draft,index:number,count:number,tint:number){
   const arcSize=Math.PI/count,a=arcSize*(index-count/2)
   const start=b.count
   const key=index*2+1===count
   const cap=key?2.53:2.297+.068*Math.cos(index*2.5)
   const radius=key?1.509:1.631
   const span=key?.694:.51
   const section=[[radius+.053,-span],[cap-.06,-span],[cap,-span+.06],[cap,span-.06],
      [cap-.06,span],[radius+.053,span],[radius,span-.06],[radius,-span+.06],[radius+.053,-span]]
   for(let j=0;j<=6;j++){
      const angle=a+.0018+(arcSize-.0036)*j/6
      const corner=(j===0||j===6)
      for(const [r,z] of section){
         const v=arc(angle,r+(corner?r>2?-.04:.04:0),z*(corner?.926:1))
         b.point(v,new T.Color(tint).multiplyScalar(corner?.79:1),j/6,z,.891)
      }
   }
   b.join(start,section.length-1,6)
}

const masonry=`
 vec3 chisel=brush(P.xy*.32+.142*P.zy);
 vec3 quartz=texture(randomField,.116*P.xy+.17*P.zy).rgb;
 float wear=smoothstep(.48,.573,.52*quartz.y+.61*quartz.z-.297*chisel.y);
 base*=.731+.579*quartz.x+.366*chisel.x;
 base=mix(base,base*vec3(.531,.742,.372),wear*.556);
 rough=.921;ao=A.x;
`
export function gatehouse(u:Fields){
   const group=new T.Group(),stone=new Draft(),copper=new Draft(),vines=new GardenRock(5241)
   for(const side of [-1,1]){
      const x=1.963*side
      for(let j=0;j<6;j++){
         const h=-.283+j*.491
         const w=j===0||j===5?.967:.677+.026*Math.sin(j*3.851)
         panel(stone,new V(x,h+.23,0),w,.507,1.082,.059,.046,j%2?0xb5a790:0x968d84)
      }
      for(const h of [.057,2.524,2.668]){
         panel(copper,new V(x,h,0),1.012,.083,1.12,.03,.019,h===2.524?indigo:bronze)
      }
      for(let i=0;i<3;i++){
         const h=.479+i*.669
         petal(copper,new V(x,h,.558),new V(x,h+.514,.568),new V(.114,0,0),green)
         for(const s of [-1,1]){
            petal(copper,new V(x,h+.137,.559),new V(x+.226*s,h+.411,.559),
               new V(.074,.031*-s,0),honey)
         }
      }
      for(let j=0;j<13;j++){
         const x=side*vines.r(1.642,2.19)
         const h=centreY+Math.sqrt(5.31-x*x)+vines.r(-.153,.121)
         vines.spill(new V(x,h,.549),0,1,vines.r(.426,1.396))
         vines.verge(new V(x,h,.282),vines.r(.142,.354),true)
      }
   }
   for(let i=0;i<17;i++)archBlock(stone,i,17,[0xb1a18c,0x958a77,0xac9f90,0xbaa88d][i%4])
   for(const r of [1.695,2.179])for(const side of [-1,1]){
      const row=Array.from({length:35},(_,i)=>arc((i/34-.5)*Math.PI,r,.495*side))
      piping(copper,row,.026,honey,7,1)
   }
   for(const side of [-1,1]){
      const berry=new V(.178*side,4.941,.699)
      oval(copper,berry,.198,.257,.144,0xb8472a)
      petal(copper,berry,berry.clone().add(new V(side*.656,.311,-.046)),new V(-.078*side,.196,0),green)
      petal(copper,berry,berry.clone().add(new V(side*.177,.523,-.047)),new V(.193,0,0),0x4e8c54)
      piping(copper,[berry,berry.clone().add(new V(0,.36,-.034))],.041,honey)
   }
   const garland=vines.draw(u)
   const trim=copper.mesh(celPaint(u),'Bronze tracery')
   group.add(stone.mesh(material(u,masonry),'Garden masonry'),trim,garland)
   return group
}

// The panels slide into their own jambs. Their centres continue to
// answer to the matching plate while the player is on the other path.
export function gardenDoor(u:Fields,run:Run){
   const root=gatehouse(u)
   const halves=[-1,1].map(side=>{
      const id=side>0?'sun':'moon'
      const planks=new Draft(),filigree=new Draft(),stars=new Draft()
      const x=side*.824
      for(let i=0;i<6;i++){
         const dx=side*(i+.5)*.277
         const h=centreY+Math.sqrt(1.68**2-(Math.abs(dx)-.114)**2)
         panel(planks,new V(dx,h/2-.12,0),.277,h+.24,.232,.04,.022,[0x1f5155,0x1f605c,0x275760][i%3])
      }
      panel(planks,new V(side*.072,1.98,.099),.119,4.556,.168,.043,.023,bronze)
      for(const h of [.377,2.892])panel(planks,new V(x,h,.146),1.64,.133,.111,.036,.019,bronze)
      for(const s of [-1,1]){
         const curve=[new V(x,.19,.228),new V(x+.394*s,.842,.228),new V(x+.57*s,1.756,.228),new V(x+.243*s,2.684,.228),new V(x,3.319,.228)]
         piping(filigree,curve,.021,honey)
         for(let i=0;i<4;i++){
            const p=curve[i+1]
            petal(filigree,p,p.clone().add(new V(.184*s,-.257,.041)),new V(.081*s,.018,.02),honey)
         }
      }
      const centre=new V(x,1.771,.26)
      oval(filigree,centre,.602,.602,.071,slate)
      border(filigree,centre,.547,.048,bronze)
      mark(stars,id,new V(x,1.771,.364),.391)
      border(stars,new V(x,1.771,.342),.497,.017,colour(id))
      const lamp=light(u),leaf=new T.Group()
      leaf.add(planks.mesh(material(u,'base*=.9+brush(P.xy*vec2(.56,.13)).x*.51;'),'Garden leaves'),
         filigree.mesh(celPaint(u),'Creeping brass'),stars.mesh(lamp.mat,'Inlaid lights'))
      leaf.traverse(v=>{v.userData.noShade=true})
      root.add(leaf)
      return {leaf,id,lamp,side}
   })
   root.rotation.y=Math.PI
   root.userData.move=(t:number,open:number)=>{
      for(const {leaf,id,lamp,side} of halves){
         const lit=run.journal.flags.has(id)
         lamp.power.value=lit?1.406+.318*Math.cos(t*2.971):.072
         leaf.position.x=side*1.698*open
         leaf.visible=open<.999
      }
   }
   return root
}

// At the final arch a brass stave runs uninterrupted across both doors.
// The nine glass seeds follow the contour of the three phrases.
export function musicDoor(u:Fields){
   const root=gatehouse(u)
   const gold=new Draft(),enamel=new Draft(),buds=new Draft()
   for(let k=0;k<9;k++){
      const x=(4-k)*.33
      const y=3.083+[0,.122,.311,0,.122,.311,.382,.25,.311][k]
      oval(buds,new V(x,y,.602),.087,.061,.047,[0x6bffdc,0xffb13e,0xffd777][k%3],{steps:7,segments:11})
      piping(gold,[new V(x+.068,y,.564),new V(x+.068,y+.264,.564)],.014,honey)
   }
   for(let j=0;j<5;j++){
      piping(gold,[new V(-1.711,3.077+j*.091,.537),new V(1.711,3.077+j*.091,.537)],.009,0xc88b4b,5,1)
   }
   for(const side of [-1,1]){
      const y=3.14
      petal(enamel,new V(side*1.671,y,.549),new V(side*1.063,y+.821,.571),new V(.167,.116*side,0),green)
      petal(gold,new V(side*1.724,y,.596),new V(side*.796,y+.707,.571),new V(.071,.081*side,0),honey)
   }
   root.add(enamel.mesh(celPaint(u),'Sprouting arch'),gold.mesh(celPaint(u),'A stave above the gate'))
   const chord=light(u)
   root.add(buds.mesh(chord.mat,'Nine notes'))
   const halves=[-1,1].map(side=>{
      const leaf=new T.Group(),grain=new Draft(),tracer=new Draft()
      for(let k=0;k<7;k++){
         const x=(k+.5)*.235
         const h=centreY+Math.sqrt(1.688**2-(x-.112)**2)
         panel(grain,new V(side*x,h*.5-.107,0),.242,h+.22,.216,.029,.011,
            [0x132f46,0x203e4b,0x174446,0x18474e][k%4])
      }
      panel(grain,new V(side*.049,1.92,.123),.091,4.431,.073,.021,.017,bronze)
      for(const j of [.148,.211,2.77])panel(grain,new V(.823*side,j,.147),1.648,.048,.071,.016,.014,honey)
      for(const d of [.669,.782]){
         const curve=Array.from({length:23},(_,i)=>face((.014+i*3.114/22)*side,d,.202).add(new V(0,1.633,0)))
         piping(tracer,curve,d>.7?.018:.037,d>.7?0xc88b4b:honey,6,1)
      }
      const stem=[new V(side*1.49,.297,.174),new V(side*.97,.731,.198),new V(side*1.208,1.292,.202),
         new V(side*1.303,2.188,.203),new V(side*.417,2.613,.191)]
      piping(tracer,stem,.032,bronze)
      for(let k=0;k<4;k++){
         const v=stem[k+1]
         petal(tracer,v,v.clone().add(new V(side*.292,-.307,.02)),new V(side*.116,.076,0),k%2?honey:0x7fbb72)
         petal(tracer,v,v.clone().add(new V(-side*.063,-.433,.024)),new V(side*.086,.039,0),k%2?0x459364:honey)
      }
      const x=side*.289,y=1.463+.099*side
      oval(tracer,new V(x-.067,y,.228),.163,.123,.074,wheat)
      piping(tracer,[new V(x+.066,y,.226),new V(x+.066,1.995+.091*side,.226)],.034,wheat)
      piping(tracer,[new V(.0,1.983,.226),new V(x+.066,1.995+.091*side,.226)],.066,wheat)
      leaf.add(grain.mesh(material(u,'base*=.886+.49*brush(P.xy*vec2(.629,.138)).x;'),'Painted cedar'),
         tracer.mesh(celPaint(u,'add=.217*base;'),'Golden quavers'))
      leaf.traverse(m=>m.userData.noShade=true)
      root.add(leaf)
      return {side,leaf}
   })
   root.rotation.y=Math.PI
   root.userData.move=(t:number,open:number)=>{
      chord.power.value=.961+Math.cos(t*2.131)*.358+2.782*Math.sin(Math.PI*open)
      for(const {side,leaf} of halves){
         leaf.position.x=side*1.748*open
         leaf.visible=open<.999
      }
   }
   return root
}
