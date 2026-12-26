import * as T from 'three'
import {V,TAU,clamp,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {strawberry} from '../../src/cast/fruit'
import {tumble} from '../../src/motion/arms'
import type {Blaze} from '../game/runner'
import {dangerRadius,type Trio} from '../game/trio'
import {ring} from '../stage/mountain'

// A crown of fire leans away from the direction of travel. 'burn' is how
// hard it is blowing and 'back' how far it streams behind.
export function mane(u:Fields){
   const b=new Draft(),burn={value:.6},back={value:.1},white=new T.Color(0xffef9a),hot=new T.Color(0xff8a1e),red=new T.Color(0xe32c0c)
   for(let i=0;i<9;i++){
      const a=i*TAU/8,out=i<8?.15:0,h=i<8?.3+.09*(i%3):.52
      loft(b,[[-.03,0,0],[.03,.072,.072],[.13,.082,.08],[.23,.05,.05],[h,0,0]],0xff9a2a,{origin:new V(Math.sin(a)*out,.58,Math.cos(a)*out),segments:8,steps:2,
         pigment:(c,_a,y)=>{c.copy(white).lerp(hot,smooth(0,.14,y)).lerp(red,smooth(.14,.44,y))}})
   }
   const mat=celPaint(u,'add=base*(1.15+.55*burn);rim=0.;diffuseOnly=.5;',{burn,back},`
      vec3 q=position;
      float f=max(0.,q.y-.6);
      float flick=sin(t*13.+q.x*21.+q.z*9.)*.5+.5*sin(t*19.+q.z*26.);
      vec3 local=q;
      local.y=.58+f*(.45+.95*burn)*(1.+.13*flick)-back*f*.55;
      local.z-=f*back*2.3;
      local.x+=f*.3*flick*(.4+burn);
      local.xz*=1.-.12*back;
      P=(modelMatrix*vec4(local,1.)).xyz;`)
   mat.vertexShader='uniform float burn,back;\n'+mat.vertexShader
   mat.fragmentShader='uniform float burn;\n'+mat.fragmentShader
   const mesh=b.mesh(mat,'Mane of fire')
   mesh.userData.noShade=true;mesh.frustumCulled=false
   return {mesh,burn,back}
}
function shoe(u:Fields,tint=0x5a1c1c){
   const b=new Draft()
   loft(b,[[0,.02,.036,0,.03],[.006,.068,.096,0,.026],[.03,.076,.1,0,.026],[.062,.066,.08,0,.02],[.1,.044,.046],[.2,.034,.034],[.24,.012,.016]],tint,{segments:15})
   piping(b,Array.from({length:15},(_,i)=>new V(Math.sin(i*TAU/14)*.071,.03,Math.cos(i*TAU/14)*.098+.026)),.011,0xffc45d,5,1)
   return b.mesh(celPaint(u),'Running shoe')
}
interface Body {root:T.Group;fruit:T.Group;feet:T.Mesh[];fire:ReturnType<typeof mane>}
function body(u:Fields,plant:T.Group,foot:T.Mesh,size=1):Body{
   const root=new T.Group(),fruit=new T.Group(),fire=mane(u),feet=[foot.clone(),foot.clone()]
   fruit.add(plant,fire.mesh)
   fruit.scale.setScalar(size)
   root.add(fruit,...feet)
   return {root,fruit,feet,fire}
}
function stride(b:Body,phase:number,lean:number,squash:number,size=1){
   const beat=Math.sin(phase),lift=Math.abs(Math.cos(phase))
   b.fruit.position.set(0,(.075*lift*(1-squash)+.05)*size,0)
   b.fruit.rotation.set(lean,.07*beat,.08*beat)
   const wide=size*(1+.42*squash)
   b.fruit.scale.set(wide,size*(1+.07*lift-.66*squash),wide)
   b.feet.forEach((f,i)=>{
      const s=i?1:-1
      f.position.set(.12*s*size,.1*Math.max(0,s*beat)*size,.17*s*Math.cos(phase)*size)
      f.rotation.set(.6*s*beat,s*.16,0)
      f.scale.setScalar(size)
   })
}

export class Blazes{
   readonly root=new T.Group()
   private bodies:Body[]
   constructor(u:Fields,readonly actors:Blaze[]){
      const {plant}=strawberry(u),foot=shoe(u)
      this.bodies=actors.map(a=>{
         const b=body(u,plant.clone(),foot)
         b.root.name='Strawblaze · '+a.def.id
         this.root.add(b.root)
         return b
      })
   }
   update(t:number,eye:V){
      this.actors.forEach((e,i)=>{
         const b=this.bodies[i],age=e.hit,tossed=e.batted
         b.root.visible=age<(tossed?.587:.41)&&eye.distanceToSquared(e.p)<62*62
         if(!b.root.visible)return
         b.root.position.copy(e.p)
         if(tossed)tumble(b.root,e)
         else b.root.rotation.set(0,e.yaw,0,'YXZ')
         const mode=e.mood,flat=tossed?0:smooth(0,.096,age)
         const puff=mode==='dizzy'?.1+.07*Math.sin(t*15):0
         stride(b,e.phase*4.2,mode==='charge'?.42:mode==='brace'?-.24+.04*Math.sin(t*50):mode==='dizzy'?.16:.08,flat+puff)
         b.root.scale.setScalar(1-smooth(tossed?.319:.166,tossed?.582:.41,age))
         b.fire.burn.value=mode==='charge'?1.45:mode==='brace'?1.1+.3*Math.sin(t*28):mode==='dizzy'?.04:.55
         b.fire.back.value=mode==='charge'?1.15:mode==='stroll'?.24:0
      })
   }
}

const bands=[0xffc23d,0x4fd0c4,0xf27bb2]
export class Triplets{
   readonly root=new T.Group()
   private bodies:Body[]
   private moods:ReturnType<typeof strawberry>['mood'][]=[]
   private danger:T.Mesh
   private wave:T.Mesh
   private seeds:T.Mesh[]
   private heart:T.Object3D
   private light={value:0}
   private aim={value:0}
   constructor(u:Fields,readonly trio:Trio){
      this.root.name='The Strawberry Triplets'
      this.bodies=trio.runners.map((_,i)=>{
         const {plant,mood}=strawberry(u)
         this.moods.push(mood)
         const b=body(u,plant,shoe(u,0x33272e),1.42),band=new Draft()
         // The only way to tell them apart, and they insist on it.
         piping(band,Array.from({length:37},(_,k)=>new V(Math.sin(k*TAU/36)*.303,.535,Math.cos(k*TAU/36)*.268)),.03,bands[i],7,1)
         for(const s of [-1,1])piping(band,[new V(.02*s,.535,-.27),new V(.09*s,.49,-.37),new V(.13*s,.4,-.45)],.022,bands[i],6,5)
         b.fruit.add(band.mesh(celPaint(u,'spice=.4;'),'Headband'))
         this.root.add(b.root)
         return b
      })
      const disc=new Draft(),c=new T.Color(0xff7a24)
      disc.point(new V(),c,0,0)
      for(let i=0;i<=72;i++)disc.point(new V(Math.sin(i*TAU/72),0,Math.cos(i*TAU/72)),c,1,i/72)
      for(let i=0;i<72;i++)disc.triangle(0,i+1,i+2)
      const flat=(paint:string,extra:Fields)=>new T.ShaderMaterial({uniforms:{...u,...extra},transparent:true,depthWrite:false,side:T.DoubleSide,
         vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
         fragmentShader:'uniform float t,aim,light;varying vec2 q;void main(){float r=length(q);'+paint+'}'})
      this.danger=disc.mesh(flat(`
         float edge=smoothstep(.9,.95,r)*smoothstep(1.,.975,r);
         float fill=(1.-smoothstep(aim-.03,aim,r))*.34;
         float dash=step(.35,fract(atan(q.x,q.y)*3.8197+t*.7))*smoothstep(.8,.82,r)*smoothstep(.88,.86,r);
         gl_FragColor=vec4(mix(vec3(1.5,.5,.09),vec3(1.7,1.1,.4),edge),max(max(edge,dash*.7),fill)*light);`,{aim:this.aim,light:this.light}),'Landing mark')
      this.wave=disc.mesh(flat(`
         float a=smoothstep(.84,.97,r)*smoothstep(1.,.985,r);
         gl_FragColor=vec4(vec3(1.9,.95,.28),a);`,{aim:this.aim,light:this.light}),'Shockwave')
      for(const m of [this.danger,this.wave]){m.renderOrder=29;m.userData.noShade=true;m.frustumCulled=false}
      const seed=new Draft();oval(seed,new V(),.11,.15,.11,0xffd45c,{segments:11,steps:5})
      const mat=celPaint(u,'add=base*.9;')
      this.seeds=trio.seeds.map(()=>{const m=seed.mesh(mat,'Hot seed');m.userData.noShade=true;this.root.add(m);return m})
      this.heart=new T.Group()
      const h=heartContainer(u);this.heart.add(h)
      this.heart.position.copy(trio.gift)
      this.root.add(this.danger,this.wave,this.heart)
   }
   pose(t:number){
      const {trio}=this,{phase,f}=trio
      trio.runners.forEach((m,i)=>{
         const b=this.bodies[i],lit=i===trio.lit,calm=trio.awake&&phase!=='settle'
         b.root.position.copy(m.p);b.root.rotation.y=m.yaw
         const talk=calm?.05*Math.abs(Math.sin(t*(trio.story&&i===trio.sentence%3?7:2.1)+i)):0
         let lean=calm?0:.2,squash=0
         if(lit&&phase==='warn'){lean=-.3+.05*Math.sin(t*47);squash=.16*smooth(0,.7,f)}
         if(lit&&phase==='leap')lean=.55*Math.cos(f*Math.PI)
         if(lit&&phase==='bow'){lean=.2+.05*Math.sin(t*8);squash=.2*Math.exp(-trio.age*5)+.09+.06*Math.sin(t*9)}
         if(lit&&phase==='recall')squash=.62*Math.exp(-trio.age*4)
         stride(b,calm?0:m.stride*1.35+i,lean,squash-talk,1.42)
         const glow=trio.glow(t)
         b.fire.burn.value=calm?.3+.08*Math.sin(t*3+i):lit?mix(.6,1.35,glow):.02
         b.fire.back.value=calm?0:lit&&(phase==='bow'||phase==='warn')?0:.7
         b.fire.mesh.visible=lit||calm
         const mood=this.moods[i],still=trio.awake?smooth(0,1.6,trio.r.t-trio.bloom):0
         mood.relief.value=still
         mood.cry.value=trio.story&&trio.saying%.24<.12&&i===trio.sentence%3?.7:0
      })
      const mark=phase==='warn'||phase==='leap'
      this.danger.visible=mark
      if(mark){
         this.danger.position.copy(trio.target).setY(ring.y+.07)
         this.danger.scale.setScalar(dangerRadius)
         this.light.value=phase==='warn'?smooth(0,.12,f):1
         this.aim.value=phase==='warn'?f*.5:.5+.5*f
      }
      const age=trio.r.t-trio.wave
      this.wave.visible=age>0&&age<1.05
      if(this.wave.visible){
         this.wave.position.copy(trio.target).setY(ring.y+.14)
         this.wave.scale.setScalar(.6+5.2*age)
      }
      trio.seeds.forEach((s,i)=>{
         const m=this.seeds[i]
         m.visible=s.alive
         m.position.copy(s.p);m.rotation.set(t*9,t*5,0)
         m.scale.setScalar(clamp(s.age*9,.2,1)*(s.back?1.25:1))
      })
      const j=trio.r.journal
      this.heart.visible=j.flags.has('memory')&&!j.flags.has('container')
      this.heart.rotation.y=t*.8
      this.heart.position.y=trio.gift.y+.75+.09*Math.sin(t*2.1)
   }
}
export function heartContainer(u:Fields){
   const b=new Draft(),shape=(k:number,s:number)=>{
      const a=k*TAU/40
      return new V(s*.021*16*Math.sin(a)**3,s*.021*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)),0)
   }
   piping(b,Array.from({length:41},(_,i)=>shape(i,1.16)),.045,0xffc45d,8,1)
   for(let k=0;k<6;k++){
      const s=1-k/6
      for(const z of [-1,1])for(let i=0;i<=40;i++)b.point(shape(i,s).setZ(z*.16*Math.sqrt(1-s*s)),new T.Color(0xff3f52).lerp(new T.Color(0xffa08c),k/6))
   }
   for(const side of [0,1])for(let k=0;k<5;k++){
      const base=b.count-6*82+k*82+side*41
      for(let i=0;i<40;i++)b.quad(base+i,base+i+1,base+82+i+1,base+82+i)
   }
   return b.mesh(celPaint(u,'add=C*(.42+.12*sin(t*3.));'),'Heart Container')
}
