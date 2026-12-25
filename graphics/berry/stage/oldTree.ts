import * as T from 'three'
import {V,rng,TAU,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Crown} from '../../src/art/foliage'
import {sweep,ring,type Turn} from '../../src/art/sweep'
import {loft,oval} from '../../src/art/loft'
import {piping,petal} from '../../src/cast/form'
import {material} from '../../src/render/surface'
import {celPaint} from '../../src/cast/paint'
import {barkPaint} from '../../src/world/elder'
import {ground} from '../../src/world/land'
import type {Gallery} from '../../src/render/gallery'
import {woodland} from './canopy'
import {honey,bronze,indigo} from '../../src/environment/keepsakes'

// The enormous tree seen from the wind flower has two trunks, one split
// and regrown. Their roots meet again on the far bank, beyond the light.
export function sentinel(g:Gallery){
  const {u}=g,r=rng(87331),root=new T.Group()
  const wood=new Draft(),crown=new Crown(),creepers=new Draft(),bells=new Draft(),seeds=new Draft()
  root.name='Lantern tree'
  const cx=91.23,cn=83.42,y=ground(cx,-cn)
  const point=(dx:number,h:number,dn:number)=>new V(cx+dx,y+h,-cn-dn)
  const bough=(line:Turn[],sides=14,grain=.101,tone=0x644237)=>{
     const phase=r(0,TAU)
     sweep(wood,line,new T.Color(tone),{sides,divisions:(line.length-1)*(sides>11?5:3),length:.86,offset:r(.41,6.24),
       ribs:(a,t)=>1+grain*(.93*Math.cos(a*5+phase+t*5.21)+.498*Math.cos(9*a+t*5.24)+.188*Math.sin(17*a-t*2))})
  }
  const shapes=[
    [[-.326,-1.63,0,3.91],[0,1,.214,3.35],[1.037,4.7,.802,2.393],[.224,8.44,1.38,2.297],
     [1.282,12.65,1.31,1.691],[-.23,16.26,2.12,1.329],[.484,19,.688,.942],[-.611,21.13,.18,.507],[.81,23.46,-.72,.18]],
    [[.26,2.91,.713,2.043],[-1.03,5.39,-.633,1.843],[-1.315,8.11,-1.933,1.413],
     [-3.74,11.28,-2.16,1.272],[-3.04,14.33,-3.89,.951],[-5.31,17.46,-4.47,.63],[-5.26,20.39,-6.6,.227]]
  ]
  for(const f of shapes)bough(f.map(([a,b,c,w])=>ring(point(a,b,c),w)),42,.118,0x57352e)
  for(let i=0;i<14;i++){
     const a=i*TAU/14+r(-.097,.094)
     const d=r(4.34,9.21),h=r(3.31,6.056)
     const line:Turn[]=[]
     for(const [q,lift,size] of [[.11,h,.97],[.29,h*.422,1.081],[.52,.616,.734],[.78,.136,.396],[1,-.231,.052]]){
        const turn=a+Math.sin(q*5+i)*.16
        const p=point(Math.sin(turn)*d*q,0,Math.cos(turn)*d*q)
        const clearance=Math.min(smooth(1.46,3.382,Math.hypot(p.x-85.83,p.z+79.3)),
           smooth(1.49,3.041,woodland.near(p.x,-p.z).distance))
        p.y=ground(p.x,p.z)+(lift+1.113)*clearance-1.113
        line.push(ring(p,size,size*r(.81,1.29)))
     }
     bough(line,14,.104,0x644334)
  }
  // Long tapering scaffold limbs. Each tier ends in its own uneven
  // umbrella of small shoots instead of a spherical cloud of leaves.
  const leaf=(end:V,size:number,bright:number,pink=0)=>{
     const shade=new T.Color(pink,r(.18,.739),.43)
     crown.add(end,size,shade,r,59,.326,bright)
     for(let i=0;i<8;i++){
        const a=i*2.399963
        const p=end.clone().add(new V(Math.cos(a)*size*.81,r(-.37,.42)*size,Math.sin(a)*size*.869))
        crown.add(p,r(.38,.74)*size,shade,r,27,.183,bright*r(.84,1.116))
     }
  }
  const tendril=(start:V,span:number)=>{
     const drift=r(-.69,.42),p=r(0,TAU)
     const stem=(f:number)=>start.clone().add(new V(drift*f+.157*Math.sin(6.*f+p),-f*span,.186*Math.sin(f*3.17)))
     piping(creepers,[stem(0),stem(.333),stem(.673),stem(1)],r(.013,.033),0x4c5141,5,3)
     for(let i=0;i<span*4;i++){
        const f=i/(span*4)
        if(r()<.267)continue
        const base=stem(f),a=f*26+p
        const tip=base.clone().add(new V(.204*Math.cos(a),-r(.174,.296),.204*Math.sin(a)))
        petal(creepers,base,tip,new V(-.087*Math.sin(a),.04,.087*Math.cos(a)),r()<.3?0x9eae45:0x698342)
     }
     if(r()<.39){
        const end=stem(1)
        loft(bells,[[-.132,.122,.122],[0,.075,.075],[.076,.032,.032]],bronze,{origin:end,segments:9})
        oval(seeds,end.clone().add(new V(0,-.157,0)),.061,.094,.061,honey,{steps:4,segments:7})
     }
  }
  for(let i=0;i<19;i++){
     const a=2.39996*i+r(-.268,.268)
     const small=i%3===1
     const origin=point(...(small?[-3.194,11.85+i*.182,-2.74]:[.49,7.22+i*.636,1.63]) as [number,number,number])
     const offset=(l:number,h:number,d:number)=>origin.clone().add(new V(l*Math.sin(a)+d*Math.cos(a),h,l*Math.cos(a)-d*Math.sin(a)))
     const reach=r(7.94,12.377)-2.819*smooth(12,18,i),rise=r(2.41,5.31),stem=r(.621,1.126)
     const fork=offset(.649*reach,rise*.667,r(-1.39,1.284))
     const end=offset(reach,rise,r(-2.231,2.159))
     bough([ring(origin,stem),ring(offset(.273*reach,rise*.572,-.373),.793*stem),ring(fork,.579*stem),
       ring(fork.clone().lerp(end,.633).add(new V(.174,-.238,.143)),.31*stem),ring(end,.111)],15,.086)
     for(let j=-1;j<=1;j++){
        const tip=end.clone().add(new V(r(-2.12,2.42),r(.73,2.911),r(-2.158,2.21)))
        const foot=j<0?fork:end
        const elbow=tip.clone().lerp(foot,.456).add(new V(r(-.61,.63),0,r(-.673,.529)))
        bough([ring(foot,j<0?.374:.191),ring(elbow,.15),ring(tip,.043)],7,.032)
        leaf(tip,r(1.576,2.771),r(.551,1.04),i===4||i===12?.24:0)
     }
     for(let j=0;j<3;j++){
        const anchor=end.clone().lerp(fork,r(.037,.874))
        tendril(anchor,r(2.43,6.51))
     }
  }
  leaf(point(.34,23.4,-.66),3.91,1.12)
  // Seven small chimes under the great bough mark the end of this path.
  const a=point(-7.816,5.544,.114),b=point(-.013,6.052,-6.952)
  for(const [left,right] of [[a,point(-1.65,8.94,1.14)],[b,point(1.85,9.378,-.166)]]){
     const base=left.clone().setY(ground(left.x,left.z)-.728)
     bough([ring(base,.817),ring(base.clone().lerp(left,.68).add(new V(.17,0,.11)),.519),
        ring(left,.411),ring(left.clone().lerp(right,.53).add(new V(.28,.53,.289)),.554),ring(right,1.09)],17)
  }
  const cord=(f:number)=>a.clone().lerp(b,f).add(new V(0,-.891*Math.sin(f*Math.PI),0))
  piping(bells,[cord(0),cord(.219),cord(.571),cord(.809),cord(1)],.041,0x784735,8,4)
  for(let i=1;i<=7;i++){
     const p=cord(i/8)
     const tip=p.clone().add(new V(0,i===4?-1.431:i%2?-.91:-.641,0))
     piping(bells,[p,tip],.026,honey,6,1)
     loft(bells,[[0,.254,.254],[.095,.246,.246],[.164,.176,.176],[.327,.12,.12],[.429,.026,.026]],
       indigo,{origin:tip,segments:14})
     loft(bells,[[.044,.25,.25],[.067,.259,.259],[.091,.25,.25]],honey,{origin:tip,steps:1,segments:14})
     oval(seeds,tip,.118,.165,.118,0xffcd4c,{segments:12,steps:5})
  }
  root.add(wood.mesh(material(u,barkPaint),'Roots and heartwood'))
  const ivy=creepers.mesh(material(u,'thin=.66;rim=.137;'),'Curtain of creepers')
  const charm=bells.mesh(celPaint(u),'Chimes')
  const light=seeds.mesh(celPaint(u,'add=base*2.1;'),'Firefly bells')
  for(const m of [ivy,charm,light]){m.userData.noClip=true;root.add(m)}
  const model=g.trees?.getObjectByName('Sprays 0')
  if(model instanceof T.Mesh){
     for(let i=1;i<crown.mask.length;i+=3)crown.mask[i]=.923+.057*crown.mask[i]
     const canopy=crown.mesh(model.material,'The crown')
     canopy.customDepthMaterial=model.customDepthMaterial
     canopy.userData.noClip=true
     root.add(canopy)
  }
  return root
}
