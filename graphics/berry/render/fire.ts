import * as T from 'three'
import { V,clamp,rng,smooth,TAU } from '../../src/math'
import { Draft } from '../../src/art/mesh'
import { loft,oval } from '../../src/art/loft'
import {piping,petal} from '../../src/cast/form'
import {socket} from '../../src/motion/arms'
import {bronze,indigo,honey} from '../../src/environment/keepsakes'
import { celPaint ,himself} from '../../src/cast/paint'
import type { Fields } from '../../src/render/field'
import type { Gallery } from '../../src/render/gallery'
import type { Run } from '../game/run'
import { sconces } from '../stage/hollow'

// The wrist is the origin. The brazier's dark metal and golden acorn
// cup recur on the traveller’s little bound hazel torch.
function taper(u:Fields){
   const shaft=new Draft()
   loft(shaft,[[-.171,0,0],[-.151,.023,.023],[-.112,.019,.019],[.091,.019,.019],[.271,.027,.027],
      [.316,.042,.042],[.354,.031,.031]],0x6a3422,{segments:10})
   const wrap=Array.from({length:61},(_,i)=>new V(.019*Math.cos(.836*i),-.108+.0034*i,.019*Math.sin(.836*i)))
   piping(shaft,wrap,.006,0x9c5a36,5,1)
   for(const h of [-.123,.122,.253]){
      loft(shaft,[[h-.009,.026,.026],[h,.031,.031],[h+.014,.026,.026]],bronze,{segments:9})
   }
   loft(shaft,[[.272,.029,.029],[.299,.046,.046],[.333,.081,.081],[.358,.085,.085],[.363,.071,.071],
      [.319,0,0]],indigo,{segments:14})
   loft(shaft,[[.344,.085,.085],[.351,.091,.091],[.364,.087,.087]],honey,{segments:14})
   for(let i=0;i<6;i++){
      const a=i*TAU/6,s=Math.sin(a),c=Math.cos(a)
      petal(shaft,new V(s*.038,.286,c*.038),new V(s*.093,.381,c*.093),new V(c*.021,0,-s*.021),bronze,
         new V(s*.014,0,c*.014))
      oval(shaft,new V(s*.048,.388,c*.048),.027,.058,.026,0xb15525,{steps:2,segments:6})
   }
   return himself(shaft.mesh(celPaint(u,'rim=.264;wrap=.081;'),'The hill’s ember • bound hazel'))
}

function ember(u:Fields){
  const d=new Draft()
  const white=new T.Color(0xffef90),red=new T.Color(0xf45d17)
  for(let i=0;i<4;i++){
     const a=i*TAU/3,x=i?.056*Math.sin(a):0,z=i?.056*Math.cos(a):0
     const height=i?.122+.034*i:.278
     loft(d,[[-.086,0,0],[-.061,.041,.046],[.023,.056,.055],[.114,.035,.032,.015],[height,0,0,-.028]],0xffb625,{
       origin:new V(x,0,z),steps:2,segments:8,pigment:(c,_a,y)=>c.copy(white).lerp(red,smooth(-.018,.178,y))})
  }
  const fire=d.mesh(celPaint(u,'add=base*1.89;',{},`
     float f=max(0.,position.y);
     P.x+=f*.33*sin(t*6.7+position.z*8.+f*13.);
     P.y+=f*.22*sin(9.2*t+position.x*8.);
  `),'Hearth spark')
  fire.userData.noShade=true
  return fire
}

function embers(u:Fields){
  const motes=new Draft(),r=rng(7314)
  for(let i=0;i<23;i++){
     const s=r(.004,.022)
     const p=new V(r(-.076,.076),r(0,.781),r(-.064,.064))
     oval(motes,p,s*.64,s*1.72,s,i%2?0xffd051:0xff8241,{steps:3,segments:5})
  }
  const glow=motes.mesh(celPaint(u,'add=base*2.23;',{},`
    float k=fract(t*.963+position.y);
    P.y+=k*.78-position.y;
    P.x+=k*.124*sin(k*5.31+position.x*12.);
    P.z+=k*.111*cos(k*4.+position.z*26.);
    C*=1.-smoothstep(.51,1.,k);
  `),'Lifting sparks')
  glow.userData.noShade=true
  return glow
}

export class Fire {
   private lamps:T.Vector4[]=[]
   private ink:T.Vector4[]=[]
   private wick:T.Vector4
   private vault:T.Vector4
   private brazier:T.Vector4
   private flame:T.Mesh
   private shaft:T.Mesh
   private particles:T.Mesh
   private marker=new V()
   constructor(readonly g:Gallery,readonly run:Run){
      const register=(v:V,power:number,reach:number,red:number,green:number,blue:number)=>{
         const point=new T.Vector4(v.x,v.y,v.z,power)
         this.lamps.push(point)
         this.ink.push(new T.Vector4(red,green,blue,1/(reach*reach)))
         return point
      }
      for(const [i,p] of sconces.entries()){
         if(i>=3)register(p,2.64,4.38,.34,.828,1)
         else register(p,3.59,4.55,1,.434,.149)
      }
      const fire=run.book.get('fire').at.clone()
      fire.y+=1.17
      this.brazier=register(fire,4.28,4.19,1,.276,.031)
      const star=run.book.items.find(p=>p.id==='seed1')!
      this.vault=register(star.at,2.23,3.75,1,.717,.156)
      this.wick=register(new V(),0,3.19,1,.313,.033)
      this.shaft=taper(g.u)
      g.room.hero.node.add(this.shaft)
      this.shaft.visible=false
      g.shades.register(this.shaft,2)
      this.flame=ember(g.u)
      this.particles=embers(g.u)
      g.scene.add(this.flame,this.particles)
      this.flame.visible=this.particles.visible=false
      const fixed=embers(g.u)
      fixed.position.copy(fire)
      fixed.scale.setScalar(1.34)
      fixed.visible=false
      g.scene.add(fixed)
      this.firefly=fixed
      const bank={localLamp:{value:this.lamps},localInk:{value:this.ink},
         bankMin:{value:new V(19.6,-.8,-65.61)},bankMax:{value:new V(40.5,8.43,-41.5)}}
      // One uniform bank shared by architecture, terrain and characters.
      g.scene.traverse(node=>{
          if(!(node instanceof T.Mesh))return
          const m=node.material
          if(!(m instanceof T.ShaderMaterial)||!m.fragmentShader.includes('=paintedLight('))return
          m.defines.LOCAL_LAMPS=this.lamps.length
          Object.assign(m.uniforms,bank)
      })
   }
   private firefly:T.Mesh
   animate(t:number){
      const {run,shaft,flame,particles,wick,marker}=this
      this.firefly.visible=true
      const wave=Math.sin(7*t)+.541*Math.sin(10.6*t+1.9)
      this.brazier.w=4.91+.578*wave
      this.vault.w=run.journal.inventory.has('seed1')?0:3.23+.58*Math.cos(2.58*t)
      const hot=run.trail.prize?0:clamp(run.trail.ember*1.4)
      wick.w=(1.98+.123*wave)*hot
      shaft.visible=flame.visible=particles.visible=hot>0
      if(!hot)return
      const h=run.hero
      socket(this.g.room.hero.rig,0,shaft.position)
      const sway=.063*Math.sin(h.footsteps*3.81)*smooth(.3,4,h.pace)
      shaft.rotation.set(.176-.026*h.pace+.016*wave+sway,0,.239+.024*wave+clamp(h.spin*.016,-.12,.12),'YXZ')
      shaft.scale.setScalar(.59+.41*hot)
      shaft.localToWorld(marker.set(0,.421+.009*wave,0))
      flame.position.copy(marker);particles.position.copy(marker)
      flame.scale.setScalar(.821*hot);particles.scale.setScalar(.761*hot)
      wick.set(marker.x,marker.y,marker.z,wick.w)
   }
}
