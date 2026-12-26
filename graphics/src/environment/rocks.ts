import * as T from 'three'
import {V,rng,smooth} from '../math'
import {Draft} from '../art/mesh'
import {Rocks,stone} from '../art/rock'
import {leaf,outlines} from '../art/petals'
import {tuft,starflower,meadowMaterial} from '../art/meadow'
import type {Fields} from '../render/field'

// A single bank of rock with ivy, grass, flowers and distance fading.
export class GardenRock {
  rock:Rocks
  bloom=new Draft()
  soft=new Draft()
  r:ReturnType<typeof rng>
  constructor(seed=1259,readonly style:{grassDistance?:number;flowerDistance?:number;flowers?:number}={}){this.r=rng(seed);this.rock=new Rocks(seed*41)}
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
        leaf(this.soft,a,tip,fwd.clone().multiplyScalar(h*.293).setY(.136*h),cross,shade,end,outlines.ivy,
          {crease:.16,wind:.117,weight:tint})
     }
  }
  verge(root:V,h:number,pink=false){
    const r=this.r
    tuft(this.soft,root,r,h,8,r(.29,1),false)
    if(r()<(this.style.flowers??.14))starflower(this.bloom,this.soft,root,r,h*1.26,r(.043,.068),pink)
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
    detail(this.soft,'Ivy and fine grass',false,this.style.grassDistance??39)
    detail(this.bloom,'Bluff flowers',true,this.style.flowerDistance??51)
    return g
  }
}
