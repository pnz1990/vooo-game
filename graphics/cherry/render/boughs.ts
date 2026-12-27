import * as T from 'three'
import {V,TAU,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {flower} from '../../src/art/petals'
import {ring,sweep} from '../../src/art/sweep'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {lookout,titleView} from '../stage/isles'
import {bark} from '../../src/render/soils'

// A branch of blossom right beside the lens, in the corner of the first
// picture, as a painter would put one there. It belongs to the picture, not
// to the isle: it finds its corner in every shape of window, and it is left
// behind when the journey starts.
export class Boughs{
   readonly root=new T.Group()
   private turn=new T.Quaternion()
   private at=new V()
   constructor(u:Fields){
      const r=rng(2121),wood=new Draft(),b=new Draft(),tint=new T.Color(0x6a4638),up=new V(0,1,0)
      const limbs:[number,number,number,number][][]=[
         [[-.55,-.5,.2,.05],[-.2,-.27,.06,.038],[.1,-.1,0,.026],[.4,.0,-.05,.017],[.7,-.01,-.02,.009],[.92,-.08,.02,.004]],
         [[-.26,-.31,.08,.03],[-.24,.02,0,.02],[-.12,.27,-.05,.012],[-.1,.48,-.04,.004]],
         [[.2,-.07,-.01,.016],[.36,.14,-.06,.01],[.42,.3,-.06,.004]],
         [[.1,-.1,0,.016],[.33,-.24,.05,.01],[.52,-.27,.08,.004]],
         [[-.2,.1,-.02,.012],[.02,.2,-.03,.007],[.13,.32,-.02,.003]]]
      const head=(p:V,way:V,size:number)=>{
         const pale=r()<.45,open=r(.05,.5)
         flower(b,p,way,size,5,pale?0xe58c9c:0xd9728a,pale?0xffece6:0xfcc3c8,open,r(0,TAU))
         // Gold in the heart of it.
         for(let i=0;i<5;i++){const a=i*TAU/5+r(0,1),d=new V(Math.cos(a),0,Math.sin(a)).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,way));petal(b,p.clone().addScaledVector(way,.004),p.clone().addScaledVector(way,size*.32).addScaledVector(d,size*.2),d.cross(way).multiplyScalar(size*.035),0xffd487)}
      }
      for(const [k,limb] of limbs.entries()){
         const line=limb.map(([x,y,z,w])=>ring(new V(x,y,z),w)),curve=new T.CatmullRomCurve3(line.map(o=>o.point),false,'centripetal'),count=[13,8,6,6,5][k]
         sweep(wood,line,tint,{sides:8,divisions:line.length*8,ribs:(a,v)=>1+.14*Math.sin(3*a+v*11)})
         for(let i=0;i<count;i++){
            const f=(k?.2:.12)+(1-(k?.2:.12))*(i+r(.1,.9))/count,node=curve.getPoint(Math.min(1,f)),bunch=f>.93?2:Math.floor(r(2.4,5.6))
            for(let j=0;j<bunch;j++){
               const way=new V(r(-.8,.8),r(-.35,1),r(.1,1.1)).normalize(),size=r(.05,.072),stem=r(.03,.085),p=node.clone().addScaledVector(way,stem)
               piping(b,[node,node.clone().lerp(p,.5).add(new V(0,-.006,0)),p],.0035,0x9a5a52,4,2)
               head(p,way,size)
            }
            if(r()<.7){
               // A bud, or a young leaf that is still the colour of bronze.
               const way=new V(r(-1,1),r(-.2,1),r(-.2,.8)).normalize(),p=node.clone().addScaledVector(way,.05)
               if(r()<.5)oval(b,p,.014,.019,.014,0xe8788c,{segments:8,steps:5})
               else petal(b,node,node.clone().addScaledVector(way,r(.08,.14)),new V(-way.y,way.x,0).multiplyScalar(.022),0xa8694a,new V(0,0,.012))
            }
         }
      }
      // The morning comes through the petals from behind.
      const bloom=celPaint(u,'wrap=.4;rim=.12;spice=0.;float through=pow(sat(dot(normalize(P-cameraPosition),keyLight)),2.);add=base*(.10+.34*through)*day*vec3(1.,.86,.8);softShadow=1.;',{},'P+=vec3(sin(t*1.3+P.y*3.),.5*sin(t*1.7+P.x*2.),0.)*.012*(.4+wind*3.);')
      this.root.add(wood.mesh(bark(u),'Bough'),b.mesh(bloom,'Bough flowers'))
      for(const o of this.root.children){o.userData.noShade=o.userData.noClip=true;o.frustumCulled=false}
      this.root.name='Title boughs'
   }
   // `gone` runs from 0 on the title to 1 when the lens has settled.
   render(aspect:number,gone:number){
      this.root.visible=gone<.98
      if(!this.root.visible)return
      const {yaw,pitch,fov}=titleView(aspect),far=2.75,high=Math.tan(fov*Math.PI/360)*far,wide=high*aspect
      this.turn.setFromEuler(new T.Euler(-pitch,-yaw,0,'YXZ'))
      const size=.86*smooth(.3,1.5,aspect)+.12
      this.at.set(-wide+.13*size-1.1*gone,-high+.27*size-.9*gone,-far+.6*gone).applyQuaternion(this.turn).add(lookout)
      this.root.position.copy(this.at);this.root.quaternion.copy(this.turn);this.root.scale.setScalar(size)
   }
}
