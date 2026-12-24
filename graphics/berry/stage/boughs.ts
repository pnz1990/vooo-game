import * as T from 'three'
import {V,rng,smooth,mix,TAU,noise} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Crown} from '../../src/art/foliage'
import {sweep,ring,type Turn} from '../../src/art/sweep'
import {piping,petal} from '../../src/cast/form'
import {material} from '../../src/render/surface'
import {celPaint} from '../../src/cast/paint'
import {barkPaint} from '../../src/world/elder'
import {ground} from '../../src/world/land'
import type {Gallery} from '../../src/render/gallery'
import {GardenRock} from '../../src/environment/rocks'
import {woodland,limbs,limbWidth,bole} from './canopy'

// Each walkable bough is a broad living limb with an irregular, nearly
// flat top. Its bark and the end grain are part of the collision mesh.
export function greatBoughs(g:Gallery){
   const {u}=g
   const r=rng(7306234),oak=new T.Group(),rim=new GardenRock(49283)
   oak.name='The singing wood'
   const timber=new Draft(),bark=new Draft(),woodcut=new Draft(),shoots=new Draft(),stems=new Draft()
   const leaves=new Crown(),wishes=new Draft()
   const rootY=ground(bole[0],-bole[1])
   const pole=(h:number)=>new V(bole[0]+.284*Math.sin(h*.537),rootY+h,-bole[1]+.179*Math.cos(.447*h))
   const branch=(nodes:Turn[],sides=13,tint=0x69423b,rib=.091)=>{
      const phase=r(0,TAU)
      sweep(timber,nodes,new T.Color(tint),{sides,divisions:(nodes.length-1)*(sides>=14?5:3),
         offset:r(-2,9),ribs:(a,t)=>1+rib*(Math.cos(7*a+t*4.6)+.64*Math.sin(3*a+phase+t*8.1)+.29*Math.sin(13*a+2.1*t))})
   }
   const tuft=(p:V,h:number,light:number,rose=0)=>{
      const shade=new T.Color(rose,r(.186,.791),.327)
      leaves.add(p,h,shade,r,42,.36,light)
      for(let k=0;k<6;k++){
         const a=k*2.39997
         const tip=p.clone().add(new V(Math.sin(a)*h*.824,r(-.36,.36)*h,Math.cos(a)*h*.743))
         leaves.add(tip,h*r(.313,.639),shade,r,16,.24,light*r(.891,1.11))
      }
   }
   const pendant=(start:V,length:number)=>{
      const a=r(0,TAU),dh=r(.046,.481)
      const at=(f:number)=>start.clone().add(new V(Math.cos(a)*dh*f+.08*Math.sin(a+f*7.1),-length*f,Math.sin(a)*dh*f))
      piping(stems,[at(0),at(.312),at(.68),at(1)],.012,0x446738,4,2)
      const direction=new V(Math.sin(a),0,Math.cos(a))
      for(let i=0;i<length*3.86;i++){
         const p=at(i/(length*3.86))
         petal(shoots,p,p.clone().addScaledVector(direction,(i%2?1:-1)*.186).setY(p.y-r(.124,.264)),
           new V(.024,.066,.046),r()>.3?0x78913b:0xb9c860)
      }
      if(r()<.57){
         const p=at(1)
         for(let i=-1;i<=1;i++)petal(wishes,p,p.clone().add(new V(.087*i,-.263,.07*Math.abs(i))),new V(.056,.01,-.021),i?0xf9cb68:0xfcf6b5)
      }
   }
   // The four limbs wind clockwise around the same bole. Its buttresses
   // rise from below, keeping the jumping lanes and the wind column clear.
   for(const [i,arc] of limbs.entries()){
      const at=(d:number,w=0)=>arc.at(d,w)
      const centre=at(arc.length*.514)
      const stem=pole((centre.y-rootY)*.416)
      const foot=centre.clone().lerp(stem,.31).setY(centre.y-2.08)
      branch([ring(stem,1.23),ring(stem.clone().lerp(foot,.54).add(new V(.233,-.481,.17)),.969),
          ring(foot,.741),ring(centre.clone().setY(centre.y-.886),.414)],22,0x644133)
      for(const side of [-1,1]){
         const other=at(arc.length*(.44+.286*side),.146)
         other.y-=.861
         branch([ring(foot,.533),ring(foot.clone().lerp(other,.652).add(new V(.019,-.243,.02)),.408),ring(other,.316)])
      }
      const k=bark.count,segments=48,rows=36
      for(let j=0;j<=rows;j++){
         const d=j/rows*arc.length,radius=limbWidth(d,i)
         const taper=.71+.29*smooth(0,.733,Math.min(d,arc.length-d))
         const thick=1.03+.387*Math.sin(j/rows*Math.PI)
         for(let a=0;a<=segments;a++){
            const angle=a*TAU/segments,x=Math.sin(angle),y=Math.cos(angle)
            const ridge=.082*Math.cos(9*angle+1.51*d)+.03*Math.cos(17*angle-2.67*d)
            const ripple=1+ridge*(1-smooth(.15,.972,y))
            const side=Math.sign(x)*Math.abs(x)**.829*radius*ripple*taper
            const p=at(d,side)
            p.y+=y>0?-.051*x*x-.396*x**6+.024*Math.sin(3.719*d+angle):-.448+.791*y*thick*ripple
            const green=smooth(.48,.87,y+ridge+.16*Math.sin(d*3.47))
            const crown=new T.Color(0x82a03d).lerp(new T.Color(0xbcb059),.68*smooth(.81,1,y))
            const shade=new T.Color(0x684139).lerp(crown,green)
            bark.point(p,shade,a/segments,d,.84+.144*y,0,i*.231)
         }
      }
      bark.join(k,segments,rows)
      for(const end of [0,rows]){
         const d=end/rows*arc.length,mid=at(d)
         mid.y-=.531
         const base=woodcut.point(mid,new T.Color(0x81543c),0,0)
         const rings=10
         for(let j=1;j<=rings;j++){
            for(let a=0;a<=segments;a++){
               const p=new V().fromArray(bark.p,(k+end*(segments+1)+a)*3)
               const tip=mid.clone().lerp(p,j/rings)
               const shade=new T.Color(j===rings?0x603932:j%2?0xae7a46:0x976143)
               const id=woodcut.point(tip,shade,a/segments,j/rings)
               if(a===0)continue
               if(j===1)woodcut.triangle(base,id-1,id)
               else woodcut.quad(id-segments-2,id-segments-1,id,id-1,end===0)
            }
         }
      }
      // Mossy edges trace each landing. A few new shoots curl out of
      // the underside towards the light with a fan of sprays at the tips.
      for(const side of [-1,1]){
         for(let k=0;k<75;k++){
            const d=r(.122,arc.length-.125)
            const w=limbWidth(d,i)*side*(.71+.29*smooth(0,.733,Math.min(d,arc.length-d)))
            const p=at(d,r(.728,.971)*w)
            p.y-=r(.047,.246)
            rim.verge(p,r(.173,.363),i===1)
            if(r()<.11){
               const edge=at(d,w),dir=at(d,side).sub(at(d))
               edge.y-=.286
               rim.spill(edge,dir.x,dir.z,r(.546,1.63))
            }
         }
         const d=arc.length*r(.26,.67)
         const start=at(d,r(.32,.66)*side),mid=at(d,side*1.624),end=at(d,side*r(2.17,2.91))
         start.y-=.916;mid.y-=1.12;end.y-=.731
         branch([ring(start,.241),ring(mid,.187),ring(end,.078)],10)
         if(side<0)tuft(end,r(.79,1.41),1.04,i===2?.71:.087)
         pendant(end,r(1.163,2.341))
      }
   }
   branch([ring(pole(-1.64),2.578),ring(pole(1.36),1.936),ring(pole(4.42),1.467),ring(pole(9.72),1.38),
     ring(pole(14.28),1.243),ring(pole(17.4),.96),ring(pole(20.87),.782),ring(pole(23.33),.316)],42,0x553b37,.118)
   // Fluted spreading trunks at the two edges of the glade. Broken
   // footholds and canopy fans vary at a different scale to the path.
   const trees=[
     [bole[0],bole[1],25.13,2.057],[79.5,89.52,19.91,1.49],[78.91,97.41,21.53,1.329],
     [81.55,101.927,16.36,.823],[95.741,84.67,23.96,1.74],[99.92,87.599,16.71,.833],
     [103.971,94.18,26.14,2.063],[102.51,103.77,17.812,1.341],[97.798,109.971,18.717,1.284],
     [89.7,111.69,22.79,1.973],[81.72,109.53,15.63,1.011]
   ]
   for(const [k,[x,n,h,w]] of trees.entries()){
      const bottom=ground(x,-n)
      const dir=r(-.66,.91)
      const center=(t:number)=>new V(x+.081*t*h*dir+.391*Math.sin(7.21*t),bottom+t*h,-n+.193*Math.sin(t*11+dir))
      if(k)branch([ring(center(-.14),1.336*w),ring(center(.07),1.13*w),ring(center(.369),.873*w),
         ring(center(.574),.692*w),ring(center(.87),.362*w),ring(center(1),.096*w)],25,0x694139,.126)
      const count=k?9:16
      for(let i=0;i<count;i++){
         const a=i*TAU/count+r(-.171,.174)
         const len=w*r(1.74,3.712)
         const root:Turn[]=[]
         for(const [f,lift,width] of [[.24,1.789,.417],[.456,.734,.319],[.64,.258,.269],[.81,.067,.132],[1,-.154,.052]]){
            const turn=a+.19*Math.sin(f*6+a)
            const q=new V(x+Math.sin(turn)*len*f,0,-n+Math.cos(turn)*len*f)
            const clear=smooth(1.43,3.26,woodland.near(q.x,-q.z).distance)*smooth(1.5,2.37,Math.hypot(q.x-85.57,q.z+87.14))
            q.y=ground(q.x,q.z)+w*((lift+.76)*clear-.76)
            root.push(ring(q,w*width))
         }
         branch(root,10,0x594334,.093)
      }
      for(let j=0;j<(k?7:13);j++){
         const a=2.39992*j+1.833*k
         const span=k?r(3.967,7.233):r(4.1,8.429),y=k?.28+.072*j:.498+.031*j
         const origin=k?center(y):pole(y*h)
         const dy=r(.159,.379)*h
         const joint=(d:number,v:number,twist:number)=>origin.clone().add(new V(span*d*Math.sin(a+twist),v*dy,span*d*Math.cos(a+twist)))
         const end=joint(1,1,.27),elbow=joint(.613,.687,.093),size=w*r(.178,.367)
         const gap=woodland.near(end.x,-end.z).distance
         if(k&&end.y<16.2&&Math.hypot(end.x-bole[0],end.z+bole[1])<8.9)continue
         branch([ring(origin,size),ring(joint(.277,.364,-.136),size*.81),ring(elbow,.557*size),
             ring(joint(.841,.761,.263),size*.359),ring(end,.088)],12,r()>.33?0x674936:0x634037)
         const blossom=k===5||k===8||k===0&&j%5===0
         tuft(end,r(1.44,2.86),r(.69,1.153),blossom?.91:.046)
         for(let fork=0;fork<2;fork++){
            const tip=end.clone().add(new V(r(-1.88,1.88),r(.986,2.97),r(-1.935,2.16)))
            branch([ring(elbow,.146),ring(tip.clone().lerp(elbow,.57).add(new V(.381,-.456,.053)),.098),ring(tip,.047)],7)
            tuft(tip,r(.951,1.91),r(.73,1.26),blossom?.869:.021)
         }
         if(gap>1.86&&end.y>13.61&&noise(end.x,end.z)>.23){
            pendant(end,r(1.984,5.416))
            pendant(end.clone().lerp(elbow,.31),r(1.717,4.914))
         }
      }
      tuft(center(1),r(2.91,3.791),1.11,k===0?.327:.016)
   }
   const groundcover=rim.draw(u)
   oak.add(groundcover,timber.mesh(material(u,barkPaint),'Fluted trunks and limbs'),
     bark.mesh(material(u,barkPaint+`
        float path=smoothstep(.36,.87,n.y);
        base=mix(base,C*(.876+brush(P.xz*.57).x*.79),path*.81);
        rim=.16;`),'Moss-backed branches'),
     woodcut.mesh(material(u,'base*=.81+brush(P.xy*.74).x*.72;'),'Growth rings'))
   const ivy=shoots.mesh(material(u,'thin=.47;rim=.16;'),'New growth')
   const vine=stems.mesh(material(u,'rim=.117;'),'Runners')
   const lamps=wishes.mesh(celPaint(u,'add=base*(.41+.33*sin(t*2.44+P.x));'),'Lantern seeds')
   for(const m of [ivy,vine,lamps]){m.userData.noClip=true;oak.add(m)}
   const model=g.trees?.getObjectByName('Sprays 0')
   if(model instanceof T.Mesh){
      for(let i=1;i<leaves.mask.length;i+=3)leaves.mask[i]=mix(leaves.mask[i],1,.94)
      const canopy=leaves.mesh(model.material,'Vesper leaves')
      canopy.customDepthMaterial=model.customDepthMaterial
      canopy.userData.noClip=true
      oak.add(canopy)
   }
   return oak
}
