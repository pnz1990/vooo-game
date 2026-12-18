import type {Visibility} from './visibility'
import * as T from 'three'
import {V} from '../math'
import type {Fields} from './field'

export const STILL=1, LIVE=2

class Cascade {
 camera:T.OrthographicCamera
 target:T.WebGLRenderTarget
 transform=new T.Matrix4()
 focus=new V(Infinity,Infinity,Infinity)
 light=new V()
 constructor(readonly size:number,readonly width:number,layer:number){
   const r=width/2
   this.camera=new T.OrthographicCamera(-r,r,r,-r,.16,width*2+110)
   this.camera.layers.set(layer)
   this.target=new T.WebGLRenderTarget(size,size,{depthBuffer:true,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
   const tex=this.target.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType)
   tex.minFilter=tex.magFilter=T.LinearFilter
   tex.compareFunction=T.LessEqualCompare
 }
 update(dir:V,focus:V,staticShadow:boolean){
   if(staticShadow&&this.light.distanceToSquared(dir)<1e-7&&this.focus.distanceToSquared(focus)<.01)return false
   const c=this.camera
   this.focus.copy(focus)
   this.light.copy(dir)
   c.position.copy(focus).addScaledVector(dir,this.width+55)
   c.lookAt(focus)
   c.updateMatrixWorld()
   c.updateProjectionMatrix()
   const step=this.size/2
   this.transform.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
   // Snap the projected world origin to a texel centre. Reduces shimmer when following Vooo.
   for(let i=0;i<2;i++){
     const value=this.transform.elements[12+i]*step
     this.transform.elements[12+i]+= (Math.round(value)-value)/step
   }
   c.projectionMatrix.multiplyMatrices(this.transform,c.matrixWorld)
   c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
   return true
 }
}

export class Shades{
 wide=new Cascade(2048,219,STILL)
 near=new Cascade(1536,33,STILL)
 sunlit=new Cascade(1536,14,STILL)
 through=new V()
 actors=new Cascade(1024,4.5,LIVE)
 mid=new V(7,9,-85)
 dynamic=false
 materials=new Map<T.Mesh,T.Material|T.Material[]>()
 opaque=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 private hasMotion=false
 constructor(readonly u:Fields){
   for(const [name,c] of [['wide',this.wide],['nearby',this.near],['glancing',this.sunlit],['actors',this.actors]]as const){
     u[name+'View']={value:c.transform}
     u[name+'Map']={value:c.target.depthTexture}
   }
   u.actorShade={value:0}
   u.actorsMap.value=this.near.target.depthTexture
 }
 register(parent:T.Object3D,layer=STILL) {
   parent.traverse(o=>{
     if(o instanceof T.Mesh && o.userData.noShade!==true)o.layers.enable(layer)
   })
   if(layer===LIVE){this.hasMotion=true;this.u.actorShade.value=1;this.u.actorsMap.value=this.actors.target.depthTexture}
   this.dirty()
 }
 dirty(){
   this.sunlit.focus.x=this.near.focus.x=this.wide.focus.x=Infinity
 }
 draw(renderer:T.WebGLRenderer,scene:T.Scene,focus:V,visibility:Visibility){
   const key=this.u.keyLight.value
   const w=this.wide.update(key,this.mid,!this.dynamic)
   const cached=!this.dynamic
   const n=this.near.update(key,cached&&this.near.focus.distanceToSquared(focus)<22?this.near.focus:focus,cached)
   this.through.copy(this.u.sun.value)
   this.through.y=Math.max(.111,this.through.y)
   const s=this.sunlit.update(this.through.normalize(),cached&&this.sunlit.focus.distanceToSquared(focus)<5?this.sunlit.focus:focus,cached)
   const a=this.hasMotion&&this.u.actorShade.value>.5&&this.actors.update(key,focus,false)
   if(!w&&!n&&!s&&!a)return
   scene.traverse(o=>{
     if(!(o instanceof T.Mesh)||!(o.layers.isEnabled(STILL)||o.layers.isEnabled(LIVE)))return
     this.materials.set(o,o.material);o.material=o.customDepthMaterial||this.opaque
   })
   for(const [enabled,c] of [[w,this.wide],[n,this.near],[s,this.sunlit],[a,this.actors]] as const){
     if(!enabled)continue
     if(c!==this.actors)visibility.select(c.camera)
     renderer.setRenderTarget(c.target)
     renderer.render(scene,c.camera)
   }
   for(const [m,mat] of this.materials)m.material=mat
   this.materials.clear()
   renderer.setRenderTarget(null)
 }
}

export const penumbra=/*glsl*/`
uniform highp sampler2DShadow wideMap,nearbyMap,actorsMap,glancingMap;
uniform mat4 wideView,nearbyView,actorsView,glancingView;
uniform float actorShade;
float pcf(highp sampler2DShadow slab,vec3 p, float s){
 float f=texture(slab,p)*2.;
 f+=texture(slab,p+vec3(-s*.37,s*.96,0.));
 f+=texture(slab,p+vec3(s*.97,s*.22,0.));
 f+=texture(slab,p+vec3(s*.19,-s*.89,0.));
 f+=texture(slab,p+vec3(-s*.93,-s*.31,0.));
 return f*(1./6.);
}
// Keep the low visible sun separate from the high key used to shape
// clouds, cliffs and crowns. This light reaches under overhanging limbs.
float underLeaf(vec3 p,vec3 n){
 vec3 co=(glancingView*vec4(p+n*.0091+sun*.008,1.)).xyz*.5+.5;
 float coverage=smoothstep(.01,.121,.5-max(abs(co.x-.5),abs(co.y-.5)));
 return mix(1.,pcf(glancingMap,co,.989/1536.),coverage*shadow);
}
float shadeAt(vec3 p,vec3 n){
  if(shadow<.001)return 1.;
  vec3 co=(wideView*vec4(p+n*.105+keyLight*.066,1.)).xyz*.5+.5;
  vec3 ci=(nearbyView*vec4(p+n*.016+keyLight*.016,1.)).xyz*.5+.5;
  float farCoverage=smoothstep(0.,.057,.5-max(abs(co.x-.5),abs(co.y-.5)));
  float nearCoverage=smoothstep(.01,.12,.5-max(abs(ci.x-.5),abs(ci.y-.5)));
  float v=1.;
  if(farCoverage>.001 && nearCoverage<.999)v=mix(1.,pcf(wideMap,co,1.04/2048.),farCoverage);
  if(nearCoverage>.001)v=mix(v,pcf(nearbyMap,ci,1.27/1536.),nearCoverage);
  if(actorShade>.5){
    vec3 ch=(actorsView*vec4(p+n*.0037+keyLight*.0048,1.)).xyz*.5+.5;
    float m=smoothstep(.01,.15,.5-max(abs(ch.x-.5),abs(ch.y-.5)));
    if(m>.0)v=min(v,mix(1.,pcf(actorsMap,ch,1.17/1024.),m));
  }
  return mix(1.,v,sat(shadow));
}
`
