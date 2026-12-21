import * as T from 'three'
import {V,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Rocks,stone} from '../../src/art/rock'
import {blade} from '../../src/art/petals'
import {tuft,starflower,meadowMaterial} from '../../src/art/meadow'
import {ground,pathAt} from '../../src/world/land'
import type {Fields} from '../../src/render/field'

// Split caps on the edges of terraces. The very narrow band across the
// actual jump is kept flush so that the take-off remains easy to judge.
export class GardenRock {
  rock:Rocks
  bloom=new Draft()
  soft=new Draft()
  r:ReturnType<typeof rng>
  constructor(seed=1259){this.r=rng(seed);this.rock=new Rocks(seed*41)}
  // Paired leaves on a trail of ivy, spilling over an exposed ledge.
  spill(origin:V,dx:number,dz:number,length:number){
     const r=this.r
     const tint=r(.12,.94)
     const end=new T.Color(0x4d803e).lerp(new T.Color(0xc3bc44),tint),shade=new T.Color(0x244322)
     const fwd=new V(dx,0,dz),side=new V(-dz,0,dx)
     const drift=r(-.264,.264)
     for(let i=0;i<length/.081;i++){
        const v=i*.081/length
        const s=i%2===0?1:-1
        const h=r(.133,.265)*(1-.45*v)
        const a=origin.clone().addScaledVector(fwd,.161*smooth(0,.296,v)+.061*Math.cos(2.36*v))
        a.addScaledVector(side,drift*v+.051*Math.cos(i*.714))
        a.y+=.009-length*v
        const tip=a.clone().addScaledVector(side,r(.48,1.14)*h*s).addScaledVector(fwd,.132*h)
        tip.y-=h*r(.43,.84)
        const cross=side.clone().multiplyScalar(-h*s*.231).setY(-.39*h)
        blade(this.soft,a,tip,fwd.clone().multiplyScalar(h*.293).setY(.136*h),cross,shade,end,
          {crease:.16,wind:.117,weight:tint,rows:3})
     }
  }
  verge(root:V,h:number,pink=false){
    const r=this.r
    tuft(this.soft,root,r,h,8,r(.29,1),false)
    if(r()<.14)starflower(this.bloom,this.soft,root,r,h*1.26,r(.043,.068),pink)
  }
  draw(u:Fields){
    const g=new T.Group()
    if(this.rock.count)g.add(this.rock.mesh(stone(u),'Broken basalt and mica'))
    // Settle fine details into the bank before dropping a whole bed.
    // Colliders always use the original rock, independent of the view.
    const detail=(draft:Draft,name:string,petals:boolean,reach:number)=>{
       if(!draft.count)return
       const m=meadowMaterial(u,petals)
       m.uniforms.bedRange={value:reach}
       m.vertexShader='uniform float bedRange;\n'+m.vertexShader.replace('gl_Position=projectionMatrix',`
          P.y-=.682*smoothstep(bedRange*.79,bedRange,distance(P,cameraPosition));
          gl_Position=projectionMatrix`)
       const bed=draft.mesh(m,name)
       bed.userData.viewDistance=reach
       bed.userData.noShade=!petals
       bed.userData.noClip=true
       g.add(bed)
    }
    detail(this.soft,'Ivy and fine grass',false,39)
    detail(this.bloom,'Bluff flowers',true,51)
    return g
  }
}

export function southernCrags(u:Fields){
 const shelf=new GardenRock(),{r,rock}=shelf
 const road=pathAt(24.79)
 for(let x=3.68;x<26;){
   const width=r(.414,1.19)
   const q=smooth(.68,2.58,Math.abs(x-road.x))
   const y=ground(x,-24.928)
   const rise=Math.max(1.14,y-ground(x,-24.51))
   const d=r(.132,.247)+q*r(.169,.341)
   const top=y-(1-q)*.071+q*r(-.08,.141)
   rock.add(x,top-.647*rise,-24.84,width,rise*.635,d,
     {yaw:r(-.093,.095),moss:r(.433,1),shape:.513,size:14,tilt:r(-.079,.092),color:0x938b83})
   if(q>.22){
      for(let i=0;i<3;i++){
         const a=x+width*r(-.44,.44)
         shelf.spill(new V(a,top-.106,-24.86+d*.811),0,1,r(.213,1.093))
      }
      const x1=x+r(-.29,.29),n=24.61-d
      rock.add(x1,ground(x1,-n),-n,width*.782,r(.174,.441),r(.227,.533),{color:0x928787,moss:.91})
   }
   x+=1.14*width
 }
 for(let i=0;i<180;i++){
   const x=r(4.68,19.51),n=r(24.92,25.52)
   if(Math.abs(x-road.x)<1.19)continue
   shelf.verge(new V(x,ground(x,-n)-.054,-n),r(.096,.332),i%3===1)
 }
 for(let i=0;i<65;i++){
   const n=r(15.4,40.6)
   const x=pathAt(n).x+r(7.28,12.8)
   if(Math.hypot(x-15.7,n-27.4)<3.6)continue
   const h=r(.782,3.31)
   rock.add(x,ground(x,-n)-h*.626,-n,r(.644,1.673),h,r(1.18,2.38),
     {moss:r(.613,1),size:11,tilt:r(-.126,.147),color:0x938c85})
 }
 for(let i=0;i<46;i++){
   const x=r(5.47,14.52),n=r(6.2,11.93)
   if(x<pathAt(n).x+2.13)continue
   const y=ground(x,-n)
   if(i%5===1)rock.add(x,y-.241,-n,r(.34,1.08),r(.32,1.42),r(.34,.847),{moss:.88})
   for(let j=0;j<5;j++){
      const a=x+r(-.611,.61),z=-n+r(-.41,.411)
      shelf.verge(new V(a,ground(a,z)-.043,z),r(.178,.391),true)
   }
 }
 return shelf.draw(u)
}
