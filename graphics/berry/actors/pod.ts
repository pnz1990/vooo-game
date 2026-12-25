import * as T from 'three'
import {tumble} from '../../src/motion/arms'
import {V,TAU,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval,axes} from '../../src/art/loft'
import {blade} from '../../src/art/petals'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Pea} from '../game/seeds'

const wax=0xd3da57,pea=0x83b946,green=0x46854e,leaf=0x175645,ink=0x222638,milk=0xfff4cc
const fine={steps:4,segments:12}

export function pod(u:Fields){
 const roots=new Draft(),centre=new Draft(),husk=new Draft(),r=rng(657311)
 const root=new T.Group()
 const sprout=new T.Group()
 for(let i=0;i<12;i++){
    const a=i*TAU/12
    const x=Math.sin(a),z=Math.cos(a)
    blade(roots,new V(0,.026,0),new V(.56*x,r(.013,.177),.56*z),
       new V(0,r(.073,.221),0),new V(-z*.15,0,x*.15),new T.Color(leaf),new T.Color(i%2?pea:green),
       {rows:6,cols:4,curl:.22,crease:-.29,taper:.61})
 }
 loft(roots,[[-.029,.116,.127],[.241,.111,.136],[.46,.08,.074]],green)
 for(const side of [-1,1]){
    const tendril=[]
    for(let i=0;i<18;i++){
       const t=i/17
       tendril.push(new V(side*(.25+.276*t+.073*Math.sin(11*t)),.107+.208*t+.072*Math.cos(t*11),.026-.116*t))
    }
    piping(roots,tendril,.011,pea,5,1)
 }
 oval(centre,new V(0,.266,.071),.282,.248,.229,pea)
 // Shell halves curl up past the face, then flex open on the wind-up.
 loft(husk,[[.006,.067,.084,.102],[.06,.156,.244,.124],[.171,.144,.283,.197],[.342,.139,.227,.254],
   [.491,.091,.136,.237],[.596,.046,.082,.147],[.647,.031,.036,.075],[.711,0,0,.123,-.044]],green,
   {segments:23,pigment:(c,a,y)=>c.lerp(new T.Color(0xb1ce44),smooth(-.16,.59,y)*(.82+.18*Math.cos(a*4)))})
 piping(husk,[new V(.212,.09,.242),new V(.306,.198,.206),new V(.34,.351,.133),new V(.271,.528,.107),new V(.094,.665,.013)],.013,wax)
 oval(husk,new V(.247,.171,.26),.017,.023,.016,wax,fine)
 oval(husk,new V(.299,.227,.228),.014,.021,.013,wax,fine)
 for(const s of [-1,1]){
    const rotation=new T.Quaternion().setFromAxisAngle(new V(0,0,1),.342*s)
    oval(centre,new V(.102*s,.351,.274),.065,.078,.031,ink,{...fine,rotation})
    oval(centre,new V(.102*s,.347,.283),.056,.063,.029,milk,{...fine,rotation})
    oval(centre,new V(.092*s,.342,.304),.027,.048,.011,ink,fine)
    oval(centre,new V(.092*s-.01,.365,.314),.011,.012,.006,milk,fine)
    piping(centre,[new V(.031*s,.381,.317),new V(.129*s,.428,.279),new V(.18*s,.456,.221)],.018,ink)
 }
 const throat=new V(0,.216,.229)
 loft(centre,[[.011,.101,.09],[.106,.069,.062],[.163,.113,.096],[.191,.111,.101],[.2,.093,.082],[.174,.069,.061],[.103,0,0]],wax,{
    segments:23,rotation:axes(new V(0,0,1)),origin:throat,pigment:(c,_a,_h,t)=>{if(t>.731)c.set(0x302635)}})
 const mat=celPaint(u,'wrap=.17;rim=.234;')
 const half=husk.mesh(mat,'Green shell')
 sprout.add(centre.mesh(mat,'Pea and lips'),half,half.clone())
 sprout.children[2].scale.x=-1
 root.add(roots.mesh(mat,'Tendrils'),sprout)
 return root
}
export class Pods{
 root=new T.Group()
 bodies:T.Group[]=[]
 shots:T.Mesh[]=[]
 constructor(u:Fields,readonly actors:Pea[]){
    const model=pod(u),b=new Draft()
    oval(b,new V(),.119,.119,.119,0xafd940,{segments:13,steps:6})
    oval(b,new V(.039,.059,.084),.025,.018,.022,0xfffdc1,fine)
    const shot=b.mesh(celPaint(u,'add=base*.47;'),'Pea')
    for(const _ of actors){
       const p=model.clone(),q=shot.clone()
       this.root.add(p,q)
       this.bodies.push(p);this.shots.push(q)
    }
 }
 update(t:number,eye:V){
    for(const [i,a] of this.actors.entries()){
       const e=a.source,b=this.bodies[i],o=this.shots[i]
       o.visible=a.alive
       if(o.visible){
          o.position.copy(a.pos)
          o.scale.setScalar(a.reflected?1.436:1)
       }
       const tossed=e.batted
       b.visible=e.hit<(tossed?.587:.394)&&e.p.distanceToSquared(eye)<41*41
       if(!b.visible)continue
       b.position.copy(e.p)
       if(tossed)tumble(b,e)
       else b.rotation.set(0,e.yaw,0,'YXZ')
       const shrink=tossed?1-smooth(.312,.583,e.hit):1-smooth(.093,.394,e.hit)
       const open=a.wind?.33+.67*smooth(.64,.137,a.wind):0
       const spring=a.alive?1-smooth(0,.269,a.age):0
       const rush=1+.087*Math.cos(t*4.16+i*.732)-.166*spring
       b.scale.set(shrink,tossed?shrink:shrink*(1-.66*smooth(0,.119,e.hit)),shrink)
       const face=b.children[1]
       face.position.y=.162+.059*rush
       face.rotation.x=-.027+.291*open-.263*spring
       face.scale.set(1+.183*open,rush+.093*open,1+.33*spring)
       for(const s of [-1,1])face.children[s>0?1:2].rotation.z=-s*(.071+.766*open-.073*spring)
    }
 }
}
