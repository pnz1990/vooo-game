import * as T from 'three'
import {V,smooth,rng,TAU,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep,timber} from '../../src/art/sweep'
import {loft,oval} from '../../src/art/loft'
import {flower,blade} from '../../src/art/petals'
import {piping,petal} from '../../src/cast/form'
import {material} from '../../src/render/surface'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {honey,wheat,bronze,sigil} from '../../src/environment/keepsakes'
import {strawberryFruit} from '../../src/environment/berries'
import type {Run} from '../game/run'

const moss=0x729137,celadon=0x2c6861
const small={segments:12,steps:5}

// A trio of young strawberry plants, the children Jan has been guarding.
// Each turns up towards the light at its own speed. Two tiny glints break
// the shadow under the leading leaves when they're awake.
function sapling(u:Fields,index:number){
   const body=new Draft(),face=new Draft(),eyes=new Draft(),lid=new Draft()
   const tip=index===1?0xb2d653:index===0?0xf19b3d:0xff8078
   const green=new T.Color(0x4e892e)
   const peach=new T.Color(tip),apple=new T.Color(0xfbf1a9)
   const centre=new V(0,.281,0)
   loft(body,[[-.131,.068,.062],[.031,.113,.108],[.109,.175,.137],
      [.256,.214,.199],[.411,.18,.173],[.476,.081,.097],[.48,.038,.067]],tip,
      {segments:24,steps:3,flatten:.926,pigment:(c,a,h)=>{
         c.copy(green).lerp(peach,smooth(-.071,.246,h)).lerp(apple,smooth(.406,.482,h)*.437)
         c.multiplyScalar(.973+.069*Math.cos(5*a))
      }})
   const sprig=new V(0,.459,0)
   sweep(body,[ring(sprig,.047),ring(new V(.027,.547,0),.036),ring(new V(-.014,.651,-.013),.027)],green,{sides:9})
   for(const side of [-1,1]){
      const stem=new V(-.006,.574,0)
      const end=new V(side*.316,.613+.048*side,-.049)
      blade(body,stem,end,new V(.026,.134,.018),new V(.017,.071,.127),green,new T.Color(0xbbe349),{cols:4,rows:8,crease:.234})
      const base=new V(side*.116,.081,0)
      petal(body,base,base.clone().add(new V(side*.28,.216,.049)),new V(-side*.053,.087,.116),moss)
      const eye=centre.clone().add(new V(.088*side,.023,.183))
      oval(eyes,eye,.027,.046,.017,0x422631,small)
      oval(eyes,eye.clone().add(new V(.004,.019,.016)),.009,.013,.007,0xfff8d6,small)
      piping(lid,[new V(.061*side,.309,.197),new V(.084*side,.293,.191),new V(.116*side,.302,.166)],.009,0x59292d,6)
      oval(face,new V(.134*side,.241,.163),.041,.021,.015,0xff704e,small)
   }
   piping(face,[new V(-.033,.255,.202),new V(0,.238,.203),new V(.034,.255,.201)],.009,0x57252f,6)
   if(index===1){
      const spot=new V(-.019,.694,.046)
      flower(body,spot,new V(.043,.363,.93).normalize(),.118,6,0xffb64e,0xffffde,.217,1.41)
      oval(body,spot.clone().add(new V(.007,.011,.023)),.049,.048,.038,0xfcb225,small)
   }
   const plant=new T.Group()
   const surface=celPaint(u,'rim=.207;spice=.471;wrap=.181;')
   const expression=celPaint(u,'diffuseOnly=.874;')
   const open=eyes.mesh(expression,'A friendly glance'),sleep=lid.mesh(expression,'Sleeping eyes')
   plant.add(body.mesh(surface,'Little sprout'),face.mesh(expression,'Rosy cheeks'),open,sleep)
   plant.traverse(o=>{o.userData.noClip=true;o.userData.noShade=true})
   const turn=index-1
   plant.position.set(turn*.499,index===1?.639:.571,index===1?.011:.119)
   const sway=(t:number,wake:number,home:number)=>{
      const scale=(index===1?1.178:.917)*(.841+.159*wake)
      const hello=home>0?Math.sin(home*7.89)*Math.exp(-.94*home):0
      const g=Math.sin(t*2.789+index*2.171)
      plant.rotation.set(.891*(1-wake)+.091*g-.446*hello,-turn*.283,.129*turn+.091*g+.27*hello)
      plant.scale.set(scale,scale*(1+.036*g+.211*hello),scale)
      sleep.visible=wake<.771||(t+index*.392)%4.697<.137
      open.visible=!sleep.visible
   }
   return {plant,sway}
}

// Shallow planter, bronze hoops and a living trellis. The open arch
// keeps the lake and Bramble's shore framed behind the final save.
function trellis(u:Fields){
   const root=new T.Group()
   const bowl=new Draft(),iron=new Draft(),green=new Draft(),timberwork=new Draft(),fruit=new Draft()
   const r=rng(32078)
   loft(bowl,[[-.556,1.123,.724],[.089,1.126,.776],[.136,1.063,.728],[.162,.911,.652],[.209,.878,.611],
      [.446,.982,.682],[.492,1.041,.716],[.562,1.023,.678],[.593,.94,.637],[.592,.01,.016]],celadon,
      {segments:48,steps:3,flatten:.833,pigment:(c,_,y)=>{
         if(y<.184)c.set(0x9b9274)
         if(y>.575)c.set(0x405827)
         c.multiplyScalar(.709+.291*smooth(.151,.437,y))
      }})
   for(const [y,d] of [[.206,.898],[.433,.988],[.528,1.048]]){
      loft(iron,[[y-.023,d,d*.684],[y,d+.012,d*.695],[y+.024,d,d*.684]],y<.4?bronze:honey,{segments:40,flatten:.833})
   }
   const badge=new V(0,.332,.687)
   oval(iron,badge,.163,.161,.056,bronze)
   sigil(iron,badge.clone().addScaledVector(new V(0,0,1),.059),.139,wheat)
   for(const side of [-1,1]){
      const swing=(a:number,radius:number,z:number)=>new V(side*Math.sin(a)*radius,1.688+Math.cos(a)*radius,z)
      const wood=[]
      for(let k=0;k<=14;k++)wood.push(ring(swing(2.793-.178*k,1.377+.044*Math.cos(k*1.27),-.26),.174-.0086*k))
      sweep(timberwork,wood,new T.Color(0x65412a),{sides:12,divisions:40,ribs:(a,q)=>1+.045*Math.cos(7*a+4*q)})
      const cord=[]
      for(let i=0;i<=88;i++){
         const angle=.123+2.417*i/88
         const p=swing(angle,1.176-.076*Math.cos(angle*11),-.169)
         cord.push(p)
      }
      piping(iron,cord,.021,honey,7,1)
      for(let k=0;k<46;k++){
         const a=r(.393,2.416)
         const f=k%2?1:-1
         const origin=swing(a,1.386,r(-.314,-.139))
         const tip=swing(a+r(-.313,.064),1.337+f*r(.196,.49),r(-.416,.086))
         const mid=new V(.054*side,.081,.066)
         const width=new V(r(-.121,.121),r(-.092,.076),r(.041,.161))
         blade(green,origin,tip,mid,width,new T.Color(0x275635),new T.Color(k%4?0x8bb342:0xbac653),{rows:5,cols:3,crease:.193})
         if(k%4===0){
            const bud=swing(a,r(1.227,1.481),-.016)
            flower(green,bud,new V(r(-.323,.471),r(-.291,.491),.79).normalize(),r(.119,.174),5,0xffcc6c,k%3?0xfffce2:0xff90a4,.201,k)
         }
      }
      for(let k=0;k<5;k++)strawberryFruit(fruit,swing(.762+k*.327,1.336,r(.013,.081)),up,r(.123,.188))
      for(let k=0;k<6;k++){
         const initial=new V(side*(.079+k*.143),.546,.316)
         const end=initial.clone().add(new V(side*.122,.293-.077*k,.317))
         petal(green,initial,end,new V(.117,.047,.023),k%3?moss:0xb3c451)
      }
   }
   const ironwork=iron.mesh(celPaint(u,'add=.098*base;'),'Gilt nursery')
   const flowers=green.mesh(material(u,'thin=.318;rim=.221;'),'A flowering arch')
   const crop=fruit.mesh(celPaint(u,'spice=.79;wrap=.161;rim=.207;'),'The first berries')
   ironwork.userData.noClip=flowers.userData.noClip=crop.userData.noClip=true
   root.add(bowl.mesh(material(u,'base*=.996+.38*brush(P.xy*.75).r;'),'Celadon basin'),
      timberwork.mesh(material(u,timber),'Cradle of the sprouts'),ironwork,flowers,crop)
   return root
}

export function nursery(u:Fields,run:Run){
   const group=trellis(u)
   group.rotation.y=Math.PI
   const buds=[0,1,2].map(i=>sapling(u,i))
   for(const {plant} of buds)group.add(plant)
   const fire=new Draft(),frame=new Draft()
   const band=(y:number,w:number)=>[y,w,w] as [number,number,number]
   const wire=new V(0,3.211,-.256)
   piping(frame,[wire,new V(0,2.593,-.256)],.024,bronze)
   for(const side of [-1,1]){
      piping(frame,[new V(.382*side,2.921,-.241),wire],.042,honey)
      petal(frame,new V(0,3.061,-.23),new V(.399*side,3.427,-.211),new V(.061*side,-.123,0),celadon)
   }
   const top=new V(0,0,-.216)
   loft(frame,[band(1.844,.023),band(1.931,.221),band(2.023,.201),band(2.056,.167)],bronze,{origin:top})
   loft(frame,[band(2.466,.32),band(2.517,.304),band(2.68,.112),band(2.701,.061)],celadon,{origin:top})
   loft(fire,[band(1.99,.14),band(2.177,.238),band(2.392,.231),band(2.49,.167)],0xffc364,{origin:top})
   for(let k=0;k<6;k++){
      const angle=k*TAU/6
      const path=[[2.011,.159],[2.166,.24],[2.373,.246],[2.495,.22]].map(([y,r])=>
         top.clone().add(new V(r*Math.sin(angle),y,r*Math.cos(angle))))
      piping(frame,path,.013,honey,6,2)
   }
   const shine={value:0}
   const glow=celPaint(u,'add=shine*base;rim=.138;',{shine})
   glow.fragmentShader='uniform float shine;\n'+glow.fragmentShader
   const window=fire.mesh(glow,'The last lantern')
   window.userData.noShade=window.userData.noClip=true
   group.add(window,frame.mesh(celPaint(u),'Brass cage'))
   group.userData.greet=(t:number)=>{
      const {journal,jan}=run
      const saved=journal.flags.has('home')
      const age=run.t-jan.bloom
      const arrived=run.t-run.checkpointTime
      shine.value=saved?2.69+.561*Math.sin(t*2.75):journal.flags.has('container')?.978+.792*Math.cos(t*4.4):.07
      for(const [i,b] of buds.entries())b.sway(t,jan.awake?smooth(1.168,1.861,age-.127*i):0,saved?arrived:0)
   }
   return group
}
