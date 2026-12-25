import * as T from 'three'
import {V,rng,noise,TAU} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {blade} from '../../src/art/petals'
import {ground} from '../../src/world/land'
import {meadowMaterial} from '../../src/art/meadow'
import {celPaint} from '../../src/cast/paint'
import {oval,loft} from '../../src/art/loft'
import {material} from '../../src/render/surface'
import {piping} from '../../src/cast/form'
import type {Gallery} from '../../src/render/gallery'
import {woodland,woodWidth,toGround,limbs} from './canopy'
import {GardenRock} from '../../src/environment/rocks'
import {sigil,honey,bronze,indigo} from '../../src/environment/keepsakes'
import type {Verge} from '../../src/environment/verge'

// A curled rachis with paired leaflets. Every frond is built once, then
// instanced in groups alongside the shallow roots that collect rainwater.
function brake(){
   const b=new Draft(),r=rng(41258)
   const dark=new T.Color(0x193e33),green=new T.Color(0x749641),light=new T.Color(0xc1c556)
   for(let j=0;j<8;j++){
      const a=2.39996*j,h=r(.336,.721),span=r(.31,.74),sun=r(.21,.87)
      const axis=new V(Math.sin(a),0,Math.cos(a)),side=new V(-axis.z,0,axis.x)
      function spine(t:number){
         const q=axis.clone().multiplyScalar(span*t*(.41+.72*t))
         q.y=h*(1.97*t-1.364*t*t)-.047
         return q
      }
      const tint=green.clone().lerp(light,sun)
      const base=b.count
      for(let i=0;i<=8;i++){
         const t=i/8,p=spine(t)
         for(const s of [-1,1]){
            b.point(p.clone().addScaledVector(side,s*.013*(1-t*.78)),green,s,t,.74,t*.031,.22)
         }
      }
      b.join(base,1,8)
      for(let k=0;k<8;k++)for(const sign of [-1,1]){
         const f=.137+.103*k+.032*sign,root=spine(f),width=.13*Math.sin(Math.PI*f)**.619
         const tip=spine(f+.13).addScaledVector(side,width*sign)
         tip.y+=.053*(1-f)
         const col=green.clone().lerp(tint,.37+.59*f)
         blade(b,root,tip,new V(0,.021,0),axis.clone().multiplyScalar(.031),dark,col,
            {rows:2,cols:1,weight:sun,wind:.057})
      }
   }
   return b.geometry()
}
const height=(x:number,n:number)=>ground(x,-n)
const at=(s:number,d=0)=>toGround(woodland.at(s,d),ground)
function meadow(g:Gallery,verge:Verge){
   const r=rng(82692)
   const patch=verge.patch('Bluebells',28712,height,(plant,dice)=>{
      for(let j=0;j<4264;j++){
         const s=dice(3.05,52.58),sign=dice()<.5?1:-1
         const offset=dice()**1.83*5.71
         const p=woodland.at(s,(woodWidth(s)-.164+offset)*sign)
         const light=noise(p.x*.553,p.z*.519)
         const weight=noise(p.x*1.43+91,p.z*1.37)
         if(light<.174&&weight<.61)continue
         if(woodland.near(p.x,-p.z).distance<woodWidth(s)-.241)continue
         if(Math.hypot(p.x-85.57,p.z+87.141)<.944)continue
         const hue=light>.659?8:weight>.539?7:4
         const bloom=dice()<.057+.533*light*light+.17*weight
         const scale=dice(.793,1.49)*(.661+.439*weight+.41*light)
         plant(p.x,-p.z,scale,bloom?hue:offset>1.173&&dice()<.134?9:undefined)
      }
      for(const [s,side] of [[9.67,-1],[13.04,1],[20.44,-1],[23.75,1],[29,-1],[36.6,1],[42.46,1],[46.683,-1],[50.37,1]]){
         for(let j=0;j<45;j++){
            const p=woodland.at(s+dice(-.89,.96),side*(woodWidth(s)+dice(-.013,1.317)))
            plant(p.x,-p.z,dice(.741,1.437),dice()>.33?8:4)
         }
      }
   })
   const positions:T.Matrix4[]=[],o=new T.Object3D()
   for(let j=0;j<146;j++){
      const s=r(5.31,52),side=r()>.5?-1:1
      const p=at(s,side*(woodWidth(s)+r(.353,4.14)))
      if(p.y<1||woodland.near(p.x,-p.z).distance<1.6)continue
      o.position.copy(p);o.rotation.set(r(-.21,.21),r(0,TAU),r(-.27,.27))
      o.scale.setScalar(r(.69,1.44));o.updateMatrix()
      positions.push(o.matrix.clone())
   }
   const fern=new T.InstancedMesh(brake(),meadowMaterial(g.u),positions.length)
   positions.forEach((m,i)=>fern.setMatrixAt(i,m))
   fern.name='Rain ferns'
   fern.userData.noShade=true
   fern.userData.viewDistance=47
   patch.add(fern)
   g.visibility.register(patch)
   return patch
}

export function glade(g:Gallery,verge:Verge){
   const {u}=g,forest=new T.Group(),r=rng(7102)
   const bank=new GardenRock(61071),masonry=new Draft(),lacquer=new Draft(),lamps=new Draft(),petals=new Draft()
   const bright=new T.Color(0xd7b880),cool=new T.Color(0xffe4d3)
   forest.name='Wood of small bells'
   forest.add(meadow(g,verge))
   for(let j=0;j<158;j++){
      const s=r(7.81,51.967),sign=r()>.493?-1:1
      const radius=r(.186,1.081)
      const p=at(s,(woodWidth(s)+.43+radius+r(.0,3.829))*sign)
      if(woodland.near(p.x,-p.z).distance<1.71+radius||p.y<1.32)continue
      if(Math.hypot(p.x-85.57,p.z+87.14)<radius+1.832||p.distanceTo(at(42.646,1.39))<radius+1.237)continue
      const h=radius*r(.48,1.369)
      bank.rock.add(p.x,p.y-h*.28,p.z,radius,h,radius*.917,{size:9,color:0x697870,cut:.781,moss:.932})
      for(let k=0;k<6;k++){
         const a=r(0,TAU),q=p.clone().add(new V(.462*radius*Math.sin(a),h*.596,.504*radius*Math.cos(a)))
         bank.verge(q,r(.111,.382))
      }
   }
   // Loose petals and gold leaves caught between the roots.
   for(let j=0;j<949;j++){
      const s=r(3.1,52.316)
      const p=at(s,r(-2.41,2.41)),shade=noise(p.x*.713,p.z*.682)
      if(shade<.281||shade<.577&&r()<.731)continue
      const a=r(0,TAU),size=r(.021,.077),key=petals.count
      const colour=r()<.42?bright:cool
      for(const [x,z] of [[-1,0],[0,.531],[1.1,0],[0,-.531]]){
         const i=p.x+size*(Math.sin(a)*x-Math.cos(a)*z),k=p.z+size*(Math.cos(a)*x+Math.sin(a)*z)
         petals.point(new V(i,ground(i,k)+.023+size*z*.259,k),colour,x,z)
      }
      petals.quad(key,key+1,key+2,key+3)
   }
   const litter=petals.mesh(material(u,'thin=.18; rim=.16;'),'Fallen petals')
   litter.userData.noShade=litter.userData.noClip=true
   forest.add(litter)
   const granite=0x667581
   // Broken wayside harps. Pairs of corbelled piers carry suspended
   // bronze bells above the trail. A few capitals have fallen off.
   const column=(p:V,tall:number,width:number,broken=false)=>{
      const origin=p.clone()
      const form=(h:number,a:number,b:number,c:number)=>{
         const section=Math.min(.14,width*.24)
         loft(masonry,[[h,a*.91,a*.91],[h+section,a,a],[h+c-section,b,b],[h+c,b*.91,b*.91]],granite,
            {origin,flatten:.636,steps:2,segments:15,pigment:(col,angle,y)=>{
               col.multiplyScalar(.831+.127*Math.sin(y*6+angle*3)+.111*Math.sin(y+angle*7))
            }})
      }
      form(-.61,width*1.67,width*1.41,.986)
      form(.364,width*1.492,width*1.616,.318)
      form(.661,width,width*.874,tall-.711)
      if(!broken)form(tall-.137,width*1.286,width*1.579,.461)
      for(const h of [.557,.817,tall-.318]){
         loft(lacquer,[[h,width*1.081,width*1.081],[h+.084,width*1.081,width*1.081]],h<.65?indigo:bronze,
          {origin,flatten:.667,steps:1,segments:15})
      }
      for(let j=0;j<19;j++){
         const a=r(0,TAU),side=r(.201,1.08)*width
         const top=p.clone().add(new V(side*Math.cos(a),tall+(broken?-.084:.278),side*Math.sin(a)))
         bank.verge(top,r(.141,.379))
         if(j%3===1)bank.spill(top,Math.cos(a),Math.sin(a),r(.727,1.832))
      }
   }
   for(const [s,left,right] of [[18.941,4.63,4.99],[37.451,4.95,4.66]]){
      const a=at(s,-2.716),b=at(s,2.729)
      column(a,left,.458);column(b,right,.413)
      const cord=(t:number)=>{
         const p=a.clone().lerp(b,t)
         p.y+=left+(right-left)*t-.789*Math.sin(Math.PI*t)
         return p
      }
      piping(lacquer,Array.from({length:9},(_,i)=>cord(i/8)),.042,0x774826,7,2)
      for(let j=1;j<8;j++){
         const q=cord(j/8),h=q.clone().setY(q.y-(j===4?.88:.47+.173*(j%2)))
         piping(lacquer,[q,h],.016,bronze,6,1)
         loft(lacquer,[[.043,.147,.147],[.136,.124,.124],[.267,.069,.069],[.291,0,0]],indigo,{origin:h,segments:12})
         loft(lacquer,[[.023,.162,.162],[.076,.159,.159]],honey,{origin:h,segments:12,steps:1})
         oval(lamps,h,.079,.11,.079,0xfddb68,{segments:10,steps:5})
      }
   }
   for(const [s,side,h] of [[12.972,-1,2.238],[24.34,1,1.232],[25.73,1,2.47],[31.61,-1,2.541],
      [42.636,1,1.938],[44.7,1,2.631],[47.511,1,1.363]]){
      column(at(s,side*3.197),h,.411,true)
   }
   // Seed cradle. The five-petal seal echoes the one at Hollow Hill.
   const nest=limbs[3].at(limbs[3].length-.313)
   for(let j=0;j<12;j++){
      const a=j*TAU/12,delta=new V(Math.sin(a),0,Math.cos(a))
      const low=nest.clone().addScaledVector(delta,.213)
      const tip=low.clone().addScaledVector(delta,.34)
      tip.y+=.21+.16*(j%2)
      piping(lacquer,[low,low.clone().addScaledVector(delta,.251).setY(low.y+.093),tip],.035,j%2?honey:indigo,6)
      sigil(lamps,tip,.084,0xffdf77,a)
   }
   forest.add(bank.draw(u),masonry.mesh(material(u,`
      vec3 grain=brush(P.xz*.39+P.y*.42);
      vec3 chip=texture(randomField,P.xy*.213+P.z*.341).rgb;
      float moss=smoothstep(.39,.73,chip.g*.734+grain.r*.54+.27*n.y);
      base=mix(C*(.83+grain.b*.7+chip.r*.48),vec3(.14,.185,.061),moss);
      rim=.117;rough=.97;`),'Old granite piers'))
   for(const m of [lacquer.mesh(celPaint(u,'rim=.22;'),'Garlands'),lamps.mesh(celPaint(u,'add=base*1.46;'),'Bell lights')]){
      m.userData.noClip=true
      forest.add(m)
   }
   return forest
}
