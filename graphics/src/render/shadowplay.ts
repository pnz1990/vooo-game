import * as T from 'three'
import type {Painter} from '../gpu/painter'
import {V} from '../math'
import type {Fields} from './field'

// A fire on the floor, somebody before it, and a wall. What stands near the
// flame is a giant on the wall. The shadow is no picture: the figures are
// looked at from the flame, and wherever it sees one of them the wall is dark.
const layer=30
export interface Lamp{at:V;look:V;fov:number;ink?:readonly [number,number,number];power?:number}
export class ShadowPlay{
   readonly uniforms:Fields
   readonly lens:T.PerspectiveCamera
   private readonly target:T.WebGLRenderTarget
   private readonly black=new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide})
   private readonly before=new T.Color()
   constructor(u:Fields,readonly lamp:Lamp,size=768){
      this.target=new T.WebGLRenderTarget(size,size,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
      this.lens=new T.PerspectiveCamera(lamp.fov,1,.12,60);this.lens.layers.set(layer)
      this.uniforms={playMap:{value:this.target.texture},playView:{value:new T.Matrix4()},playAt:{value:lamp.at.clone()},playInk:{value:new V(...(lamp.ink??[1.5,.70,.23])).multiplyScalar(lamp.power??1)},playOn:{value:1}}
      void u
   }
   /** Whoever stands in the light. */
   cast(...roots:T.Object3D[]){for(const r of roots)r.traverse(o=>{if(o instanceof T.Mesh)o.layers.enable(layer)})}
   /** The light on a wall, with everybody's shadow in it. Goes into a paint of `material`. */
   static readonly glsl=/*glsl*/`
uniform sampler2D playMap;uniform mat4 playView;uniform vec3 playAt,playInk;uniform float playOn;
vec3 firelight(vec3 p,vec3 n){
   vec3 way=playAt-p;float d=length(way);
   float face=sat(dot(n,way/max(.01,d)));
   vec4 q=playView*vec4(p,1.);
   float seen=1.;
   if(q.w>.1){
      vec2 uv=q.xy/q.w*.5+.5;
      vec2 e=abs(uv-.5);
      float in_=smoothstep(.5,.47,max(e.x,e.y));
      // A flame is no point: the edge is soft, and it trembles.
      vec2 s=vec2(.0026,.0021);
      float m=0.;
      for(int i=0;i<5;i++){float a=float(i)*1.257+.4;m+=textureLod(playMap,uv+s*vec2(cos(a),sin(a)),2.2).r;}
      seen=mix(1.,m*.2,in_);
   }
   return playInk*playOn*(.22+.78*face)*mix(.03,1.,seen)/(1.+d*d*.020);
}
`
   render(renderer:Painter,scene:T.Scene,t:number){
      const {lens,lamp,target,uniforms:u}=this,x=.018*Math.sin(t*11.3)+.012*Math.sin(t*17.9+1),y=.022*Math.sin(t*9.1+2)
      u.playOn.value=1+.07*Math.sin(t*7.3)+.05*Math.sin(t*12.1+.6)
      lens.position.copy(lamp.at).add(this.shift.set(x,y,0));lens.lookAt(lamp.look);lens.updateMatrixWorld()
      ;(u.playView.value as T.Matrix4).multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse)
      const old=scene.overrideMaterial,was=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();renderer.getClearColor(this.before)
      scene.overrideMaterial=this.black;renderer.setRenderTarget(target);renderer.setClearColor(0xffffff,1);renderer.clear();renderer.render(scene,lens)
      scene.overrideMaterial=old;renderer.setClearColor(this.before,alpha);renderer.setRenderTarget(was)
   }
   private readonly shift=new V()
   /** Is this point of the wall in the shadow of somebody who stands at p? */
   covers(p:V,point:V,wide=.27,high=1.12){return shaded(this.lamp.at,p,point,wide,high)}
}
const way=new V()
/** Does somebody at p, so wide and so high, stand between a light and a point? */
export function shaded(light:V,p:V,point:V,wide=.27,high=1.12){
   way.subVectors(point,light);const flat=way.x*way.x+way.z*way.z;if(flat<1e-4)return false
   const f=((p.x-light.x)*way.x+(p.z-light.z)*way.z)/flat;if(f<.02||f>.98)return false
   const y=light.y+way.y*f
   return Math.hypot(light.x+way.x*f-p.x,light.z+way.z*f-p.z)<wide&&y>p.y-.06&&y<p.y+high
}
