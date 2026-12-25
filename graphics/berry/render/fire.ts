import * as T from 'three'
import {V,clamp,smooth} from '../../src/math'
import {socket} from '../../src/motion/arms'
import {ember,embers,taper} from '../../src/render/torch'
import type { Gallery } from '../../src/render/gallery'
import type { Run } from '../game/run'
import { sconces } from '../stage/hollow'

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
