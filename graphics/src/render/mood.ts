import * as T from 'three'
import {V,mix} from '../math'
import type {Fields} from './field'
import {bakeLamps,type Lamp} from './lamps'

// The light of an island, as three pages of a paint box: full day, the golden
// hours, and night. Once a frame the hour mixes them into what the shaders
// read (MOOD in field.ts), so an island needs no light of its own in there.
type Ink=readonly [r:number,g:number,b:number]
export interface Tone{
   /** The sun or the moon, as light. */
   key:Ink
   /** The open sky, on what faces up, and the ground, on what faces down. */
   sky:Ink;ground:Ink
   /** The air towards the sun and away from it, and the top of the sky, as one
    * would mix them on paper. */
   near:Ink;far:Ink;zenith:Ink
   /** What the sun adds to the air in front of it. */
   glow:Ink
}
export interface Palette{
   day:Tone;gold:Tone;night:Tone
   /** Per metre: everywhere, more towards the sun, more low down, and how fast
    * that thins out with height. */
   air:readonly [everywhere:number,sunward:number,low:number,thin:number]
}
/** A room without a sky, with a page of its own. */
export interface Den{tone:Tone;air:Palette['air'];
   /** What is left of the day in there. */
   day:number}
export interface LampBox{x:number;y:number;z:number;w:number;h:number;d:number;cell:number}
const inner=new V(),thick=new T.Vector4()
const names=['key','sky','ground','near','far','zenith','glow'] as const
export class Mood{
   readonly uniforms:Fields
   /** The four flames next to the eye: where, and how strong. */
   readonly fires=Array.from({length:4},()=>new T.Vector4())
   /** What he carries at his belt, and how bright it is. Only seen by paints with the word LANTERN. */
   readonly lamp=new T.Vector4()
   /** How far he is inside of `den`. Nobody sees both at once, so the whole
    * picture changes its light on the way through the door, as eyes do. */
   within=0
   den?:Den
   /** Words of its own for every paint that wears this light, as LID (see roof.ts). */
   words:Record<string,number>={}
   constructor(readonly u:Fields,readonly palette:Palette,box:LampBox,lamps:readonly Lamp[]){
      const {x,y,z,w,h,d,cell}=box
      this.uniforms={moodAir:{value:new T.Vector4(...palette.air)},
         lampVolume:{value:bakeLamps({x,y,z,w:Math.ceil(w/cell),h:Math.ceil(h/cell),d:Math.ceil(d/cell),cell},lamps,{falloff:2.4,range:7.5})},
         lampMin:{value:new V(x,y,z)},lampSpan:{value:new V(Math.ceil(w/cell)*cell,Math.ceil(h/cell)*cell,Math.ceil(d/cell)*cell)}}
      this.uniforms.moodFires={value:this.fires}
      this.uniforms.moodLamp={value:this.lamp}
      for(const k of names)this.uniforms['mood'+k[0].toUpperCase()+k.slice(1)]={value:new V()}
      this.mix()
   }
   mix(){
      const {u,palette:{day,gold,night,air},den}=this,w=den?this.within:0,d=u.day.value as number,g=u.gold.value as number
      for(const k of names){
         const v=this.uniforms['mood'+k[0].toUpperCase()+k.slice(1)].value as V
         const c=(i:number)=>night[k][i]+(day[k][i]+(gold[k][i]-day[k][i])*g-night[k][i])*d
         v.set(c(0),c(1),c(2))
         if(w){const [r,g_,b]=den!.tone[k];v.lerp(inner.set(r,g_,b),w)}
      }
      const a=this.uniforms.moodAir.value as T.Vector4;a.set(...air)
      if(w){a.lerp(thick.set(...den!.air),w);u.day.value=mix(d,den!.day,w);u.gold.value=g*(1-w)}
   }
   /** Every paint on the scene that has to do with light or distance. Call it
    * again for whatever joins later. */
   dress(...roots:(T.Object3D|T.Material)[]){
      const put=(m:T.Material)=>{
         if(!(m instanceof T.ShaderMaterial)||m.defines?.MOOD!==undefined||!/paintedLight\(|horizonTint\(|air\(|lightColour\(/.test(m.fragmentShader))return
         m.defines={...m.defines,MOOD:1,...this.words}
         Object.assign(m.uniforms,this.uniforms)
         m.needsUpdate=true
      }
      for(const r of roots){
         if(r instanceof T.Material){put(r);continue}
         r.traverse(o=>{if(o instanceof T.Mesh)for(const m of (o.userData.paints??[o.material].flat()) as T.Material[])put(m)})
      }
   }
}
