import * as T from 'three'
import {V,noise,rng,TAU} from '../../src/math'
import type {Gallery} from '../../src/render/gallery'
import {ground} from '../../src/world/land'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {crest,pennant} from '../../src/world/trail'
import {GardenRock} from '../../src/environment/rocks'
import type {Verge} from '../../src/environment/verge'
import {woodland} from './canopy'
import {cut,reach,fieldTrack,laneWidth,ridgeTrack,ridges,ridgeTop} from './fields'

export const earthY=(x:number,n:number)=>ground(x,-n)

export function fieldBanks(g:Gallery,verge:Verge){
   const u=g.u,r=rng(129456),wood=new Carpenter(392),cloth=new Draft()
   const bank=new GardenRock(71639),ridge=new GardenRock(5585)
   const {rock}=bank
   const group=new T.Group()
   group.name='The strawberry harvest'
   // Blue pennants in pairs mark the flat banks where the irrigation
   // channel is narrow enough to jump. Keep the approaches between them open.
   for(const [x,n,scale] of [[52.39,67.21,1],[55.89,63.59,.837],[57.58,75.54,.931],
      [65.44,65.74,1.045],[69.86,64.08,.83],[69.36,77.483,.96],[80.23,74.46,.84]]){
      const y=earthY(x,n)
      if(y<.4)continue
      const post=new V(x,y-.413,-n)
      const tip=post.clone().add(new V(-.076,2.681*scale,.063))
      wood.beam(post,tip,.055,.054,0x745135,.026,.76)
      const end=tip.clone().add(new V(.56,.014,-.81))
      const start=tip.clone().add(new V(-.109,0,.195))
      wood.beam(start,end,.033,.03,0x613d30)
      wood.lash(tip.clone().setY(tip.y-.054),.061,.012,4)
      const k=cloth.count
      pennant(cloth,tip,1,1.614*scale,r()<.4?0xbd4926:0x216993)
      // Turn each panel across the trail.
      for(let i=k;i<cloth.count;i++){
         const v=3*i,dx=cloth.p[v]-tip.x,dz=cloth.p[v+2]-tip.z
         cloth.p[v]=tip.x+.37*dx+.89*dz
         cloth.p[v+2]=tip.z-.96*dx+.35*dz
      }
   }
   for(const side of [-1,1]){
      for(const [a,b] of ridges){
         for(let x=a+.14;x<b-.12;x+=r(.47,.928)){
            const n=ridgeTrack(x)+side*r(1.861,2.131)
            if(side<0&&Math.abs(n-fieldTrack(x))<2.36)continue
            const top=ridgeTop(x)-r(.113,.683),w=r(.47,.904),toe=Math.max(-.7,earthY(x,n+side*1.161)-1.48)
            const half=Math.max(.62,.517*(top-toe))
            ridge.rock.add(x,top-half,-n,w,half,r(.48,.78),{size:11,moss:.813,cut:.71,tilt:.06,yaw:.271,shape:.43})
            if(r()>.13)for(let k=0;k<5;k++){
               const at=x+r(-.38,.38)
               const p=new V(at,ridgeTop(at)-r(.127,.354),-n-.242*side)
               ridge.spill(p,0,-side,r(.681,1.89))
               ridge.verge(p,r(.156,.364))
            }
         }
         const x=side<0?a:b
         for(let j=-2;j<=2;j++){
            const n=ridgeTrack(x)+j*.539
            const high=ridgeTop(x)-r(.19,.787),low=earthY(x+side*.86,n)-.32
            const h=Math.max(.53,(high-low)*.51)
            ridge.rock.add(x-.164*side,high-h,-n,r(.267,.383),h,r(.46,.78),{size:10,cut:.58,moss:.873,yaw:.711,tilt:.024})
         }
      }
      for(let i=0;i<2;i++){
         for(let n=55.421;n<82.46;n+=r(.274,.547)){
            const gap=Math.abs(n-fieldTrack(reach(n,i)))
            if(gap<1.72)continue
            const rim=reach(n,i)+side*(cut(n,i)+r(-.18,.29))
            const y=earthY(rim+side*.626,n)
            const w=r(.17,.562)
            const top=Math.min(2.88,Math.max(y,.03)+w*r(.24,.719))
            rock.add(rim,(top-.381)*.5,-n,w,(top+.41)*.51,w*r(.97,1.48),{size:10,cut:.617,moss:.997,color:0x908788})
            if(r()<.57){
                const foot=reach(n,i)+side*(cut(n,i)-w)
                rock.add(foot,.026,-n,w*.61,w*r(.341,.839),w*.872,{size:8,moss:.444,color:0x625d63})
            }
         }
      }
   }
   // Break the distant bank into folds, leaving sky between the trees.
   for(let j=0;j<61;j++){
      const x=r(48.8,87.74),n=fieldTrack(x)-r(5.41,10.29)
      if(Math.abs(x-reach(n,0))<3.34||Math.abs(x-reach(n,1))<3.42)continue
      const radius=r(.61,2.17),y=earthY(x,n)-radius*.168
      rock.add(x,y,-n,radius,radius*r(.634,1.674),radius*.941,{size:12,moss:.82})
   }
   // Two short sections of split-rail fence give the lower lane a human scale.
   for(const [a,b,side] of [[43.6,46.188,-1],[48.256,50.65,-1],[57.47,63.028,1],
          [60.112,62.19,-1],[72.62,76.25,-1],[78.64,83.677,-1],[82.63,84.41,1]]){
      let last:V|undefined
      const count=Math.ceil((b-a)/1.468)
      for(let j=0;j<=count;j++){
         const x=a+(b-a)*j/count
         const n=fieldTrack(x)+side*(laneWidth(x)+1.24+r(-.14,.16))
         const p=new V(x,earthY(x,n),-n)
         const post=p.clone().add(new V(r(-.051,.056),r(.658,.884),r(-.059,.064)))
         wood.beam(p.clone().setY(p.y-.27),post,.072,.071,0x805133,.056)
         const rail=post.clone()
         rail.y-=.169
         wood.lash(rail,.081,.01,2.46)
         if(last){
            wood.beam(last,rail,.038,.067,0x945735,.07)
            wood.cord(last.clone().setY(last.y-.19),rail.clone().setY(rail.y-.191),.017,0xb88c57,.08)
         }
         last=rail
      }
   }
   const green=verge.patch('Field margin',93012,earthY,(plant,dice)=>{
      for(let j=0;j<4110;j++){
         const x=dice(41.3,88.71)
         const ridge=j%4===0&&x>47.8&&x<79.4
         const far=j%6===0,side=dice()>.5?1:-1
         const w=ridge?.878:laneWidth(x)
         const d=(dice()**1.81)*(ridge?.71:far?5.479:2.916)
         const band=ridge?ridgeTrack(x):fieldTrack(x)
         const n=band+side*(w+d-.084)
         const shade=noise(x*.877,n*.618)
         if(Math.hypot(x-43.49,n-75.39)<4.631||(!ridge&&Math.abs(n-ridgeTrack(x))<.961))continue
         if(Math.abs(n-fieldTrack(x))<laneWidth(x)-.121||shade<.094||n>79.13&&woodland.near(x,n).distance<1.74)continue
         const blossom=dice()<(.052+.462*shade*shade)
         const kind=blossom?(dice()<.666?4:dice()<.6?7:5):d>.6&&dice()<.114?9:undefined
         plant(x,n,dice(.619,1.391)*(.659+.961*shade),kind)
      }
      for(let i=0;i<651;i++){
         const a=dice(0,TAU),d=dice(.94,4.17)
         const x=85.527+Math.sin(a)*d,n=79.284+Math.cos(a)*d
         if(Math.abs(n-fieldTrack(x))>1.084&&woodland.near(x,n).distance>1.361)plant(x,n,dice(.673,1.251),dice()<.391?4:undefined)
      }
   })
   g.visibility.register(green)
   const flags=cloth.mesh(crest(u),'Blue crossing pennants')
   flags.userData.noClip=true
   group.add(bank.draw(u),ridge.draw(u),green,wood.mesh(joinery(u),'Orchard rails'),flags)
   return group
}
