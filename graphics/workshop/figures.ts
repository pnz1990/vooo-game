import {Group} from 'three'
import {TAU,V,smooth,mix} from '../src/math'
import {loft,oval} from '../src/art/loft'
import {Draft} from '../src/art/mesh'
import {petal,piping} from '../src/cast/form'
import {celPaint} from '../src/cast/paint'
import {bronze,honey,indigo,sigil,teal,wheat,pressurePlate} from '../src/environment/keepsakes'
import {heartContainer} from '../src/environment/treasure'
import {Smith} from '../src/environment/smith'
import type {Fields} from '../src/render/field'
import type {Seaside} from '../src/level/stage'
import {tower} from './tower'
import {type Trial} from './trial'

const rim=(b:Draft,y:number,r:number,t:number,c:number)=>piping(b,
   Array.from({length:33},(_,i)=>new V(Math.sin(i*TAU/32)*r,y,Math.cos(i*TAU/32)*r)),t,c,7,1)

// One silhouette, from the flared rim up to the tufts. The ivory inlay
// around each eye is painted directly into the turning of the bell.
function fledgling(u:Fields){
   const body=new Draft(),eyes=new Draft(),beak=new Draft(),root=new Group()
   const ivory=0xffdd9e,brown=0x572937,red=0xb6442a
   loft(body,[[.014,.43,.42],[.065,.58,.54],[.14,.542,.495],[.27,.442,.41],[.52,.412,.394],
      [.79,.53,.482],[1.09,.565,.516],[1.279,.491,.452],[1.436,.331,.32],[1.53,0,0]],indigo,
      {segments:64,steps:6,pigment:(c,a,y)=>{
         const front=Math.cos(a),side=Math.abs(Math.sin(a))
         const mask=Math.hypot((side-.453)*2.11,(y-1.03)*2.91)
         const bib=y<.74&&side<.73-.48*(.75-y)
         if(y<.165)c.setHex(bronze)
         else if(y<.33)c.setHex(0x257576)
         else if(y<.68)c.setHex(bib&&front>0?0xc57842:0x2d6363)
         else if(front>0&&mask<1.031)c.setHex(mask<.96?ivory:0x884534)
      }})
   for(const [y,r,col] of [[.073,.564,honey],[.17,.509,0xf0a43e],[.32,.437,0x62c6ab],[.638,.477,red],[.666,.485,honey]])rim(body,y,r,.029,col)
   oval(body,new V(0,.592,.47),.09,.098,.071,0xe8bd63)
   sigil(body,new V(0,.595,.542),.074,teal)
   const wings=[-1,1].map(side=>{
      const wing=new Draft()
      for(let i=0;i<5;i++){
         const tip=new V(side*(.26+.234*i*.57),.09-i*.126,-.226+i*.132)
         petal(wing,new V(),tip,new V(.085*side,.149,.047),i%2===0?0x278986:0x217571,new V(.09*side,.081,.095))
         petal(wing,tip.clone().multiplyScalar(.38),tip.clone().add(new V(.014*side,.008,.038)),new V(.061*side,.086,.036),0xf1ba69)
      }
      const o=wing.mesh(celPaint(u),'Tipped feathers')
      o.position.set(side*.381,.677,0);root.add(o)
      // Eye positions are local to the face's blinking pivot.
      oval(eyes,new V(side*.231,0,.453),.104,.136,.081,brown)
      oval(eyes,new V(side*.231,.012,.479),.076,.104,.074,0x241b32)
      oval(eyes,new V(side*.231-.019,.06,.547),.026,.033,.014,0xfff6d2)
      oval(eyes,new V(side*.24,-.059,.541),.024,.012,.009,honey)
      oval(beak,new V(side*.322,.899,.405),.068,.028,.035,0xe7825d)
      for(let i=0;i<3;i++){
         const tip=new V(side*(.619-i*.081),1.585+i*.053,.08-i*.085)
         petal(beak,new V(.111*side,1.25,.08),tip,new V(.079*side,-.116,-.04),i===1?honey:teal,new V(.12*side,.041,.086))
      }
      return o
   })
   loft(beak,[[.771,.002,.016,0,.617],[.86,.087,.105,0,.567],[.911,.098,.091,0,.547],[.94,0,.013,0,.497]],0xffa640,{segments:22})
   for(let i=0;i<7;i++){
      const a=TAU*i/7
      petal(beak,new V(0,1.503,0),new V(.311*Math.sin(a),1.524,.311*Math.cos(a)),
         new V(.087*Math.cos(a),0,-.087*Math.sin(a)),i%2?0xfcc254:0xffe19a,new V(0,.072,0))
   }
   const blink=eyes.mesh(celPaint(u),'Amber eyes')
   blink.position.y=1.051
   root.add(body.mesh(celPaint(u),'The bell keeper'),beak.mesh(celPaint(u),'Tufts and beak'),blink)
   return {root,wings,blink}
}

function keeper(g:Seaside,r:Trial){
   const {u}=g,{root,blink,wings}=fledgling(u)
   const j=r.jan,ring=new Smith()
   ring.lathe(0,0,[[.941,.02],[.957,.031],[.969,.02]],0xff944d,72)
   ring.lathe(0,0,[[.98,.02],[1,.044],[1.012,.02]],wheat,72)
   const wave=ring.mesh(celPaint(u,'add=base*1.59;'),'Jump the ring')
   const heart=heartContainer(u)
   g.add(root,true);g.add(heart,true)
   g.scene.add(wave)
   return (t:number)=>{
      const {f,phase,p}=j,h=r.hero.p
      const bow=phase==='bow'?smooth(0,.101,f)*smooth(1,.89,f):0
      const wind=phase==='wind'?smooth(0,.88,f):0
      const recoil=phase==='recoil'?Math.sin(f*Math.PI)*Math.exp(-3.1*f)*3:0
      const inFlight=phase==='ring'?smooth(0,.22,f)*smooth(1,.78,f):0
      const breath=.023*Math.sin(t*3.91)
      const flap=.157*Math.sin(t*4.03)+wind*.541+inFlight*(.49+.38*Math.sin(24*t))
      const tilt=.091*Math.sin(2.78*t)+.267*bow-.276*recoil
      const stage=j.awake?smooth(0,.829,j.age)*(phase==='friend'?1:0):0
      root.position.copy(p)
      root.position.y+=.127+breath+.469*inFlight-.081*bow+.73*recoil
      root.rotation.set(tilt,Math.atan2(h.x-p.x,h.z-p.z),.063*Math.cos(2*t),'YXZ')
      const height=1+breath-.558*bow-.16*wind+.32*inFlight-.32*recoil
      root.scale.set(1.132-height*.118,height,1.132-height*.118)
      blink.scale.y=.06+.94*smooth(.008,.08,Math.abs(Math.sin(t*.87)))*smooth(.97,.47,bow)
      wings[0].rotation.z=-flap-.19*stage;wings[1].rotation.z=flap+.19*stage
      wave.visible=phase==='ring'
      wave.position.copy(p)
      wave.scale.set(j.radius,1.7,j.radius)
      heart.visible=phase==='friend'&&(!r.done||r.t-j.picked<.65)
      if(heart.visible){
         const rise=r.done?smooth(0,.65,r.t-j.picked):0
         heart.position.copy(j.gift);heart.position.y+=1+.112*Math.sin(t*3.21)+rise*1.13
         heart.rotation.y=t*1.87
         heart.scale.setScalar((1-rise)*smooth(0,.37,j.age))
      }
   }
}

function bells(g:Seaside,r:Trial){
   const {u}=g,mat=celPaint(u),gold=celPaint(u,'add=base*1.21;')
   const chimes=r.posts.map((p,i)=>{
      const stand=new Draft(),body=new Draft(),open=new Draft(),base=new Group()
      loft(stand,[[-.21,.356,.356],[.045,.417,.417],[.137,.381,.381],[.185,.231,.231],[.24,.188,.188],[.667,.12,.12],[.831,.266,.266]],indigo,{segments:12})
      for(const [y,k] of [[.126,.396],[.241,.19],[.727,.215]])rim(stand,y,k,.022,honey)
      for(let j=0;j<5;j++){
         const a=TAU*j/5
         petal(stand,new V(0,.439,0),new V(.498*Math.sin(a),.846,.498*Math.cos(a)),new V(.178*Math.cos(a),0,-.178*Math.sin(a)),teal,new V(0,-.194,0))
      }
      loft(body,[[0,.42,.42],[.049,.441,.441],[.142,.351,.351],[.523,.279,.279],[.649,.197,.197],[.72,.011,.011]],[0xd77846,0x399989,0x8c6783][i],{segments:32})
      rim(body,.057,.431,.033,honey);rim(body,.564,.267,.022,wheat)
      oval(body,new V(0,.731,0),.09,.09,.09,bronze)
      for(let a=0;a<10;a++)oval(open,new V(.329*Math.sin(TAU*a/10),.283,.329*Math.cos(TAU*a/10)),.034,.064,.034,wheat)
      const head=new Group(),lights=open.mesh(gold,'Petals')
      head.add(body.mesh(mat,'Chime'),lights)
      head.position.y=.85
      base.add(stand.mesh(mat,'Orchard bell'),head);base.position.copy(p)
      g.add(base,true)
      return {head,lights}
   })
   return (t:number)=>chimes.forEach(({head,lights},i)=>{
      const age=r.t-r.rung[i],next=r.target===r.posts[i]
      lights.visible=next||r.order.progress>i
      head.rotation.z=.59*Math.sin(age*19)*Math.exp(-age*3.5)
      head.position.y=next?.956+.041*Math.sin(t*4.6):.84
   })
}

export function decorate(g:Seaside,r:Trial){
   const {u}=g,plate=pressurePlate(u),marker=new Draft()
   plate.position.copy(r.plate)
   plate.scale.y=.53
   g.add(plate,true)
   loft(marker,[[-.2,0,0],[0,.126,.126],[.179,0,0]],0xffd063,{segments:5,steps:1})
   for(const s of [-1,1])petal(marker,new V(0,.01,0),new V(s*.212,.089,0),new V(.013,.055,0),wheat)
   const firefly=marker.mesh(celPaint(u,'add=base*1.84;'),'Next step')
   g.scene.add(firefly)
   const moveDeck=tower(g,r),swing=bells(g,r),sing=keeper(g,r)
   return (t:number)=>{
      const when=r.trail.opened.get('sun')
      plate.userData.knob.position.y=when===undefined?0:-.14*smooth(0,.24,r.t-when)
      const goal=r.target
      firefly.visible=!!goal&&goal!==r.jan.p&&goal!==r.jan.gift
      if(goal&&firefly.visible){
         firefly.position.copy(goal)
         firefly.position.y+=(goal===r.plate?.62:r.ready?.41+r.lift.y1-goal.y:2.15)+.11*Math.cos(t*4)
         firefly.scale.setScalar(mix(1,2.28,smooth(3,21,g.camera.position.distanceTo(goal))))
         firefly.rotation.y=.51*Math.sin(2.4*t)
      }
      moveDeck(t);swing(t);sing(t)
   }
}
