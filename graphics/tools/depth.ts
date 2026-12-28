import * as T from 'three'
import type {Painter} from '../src/gpu/painter'
import type {Lake} from '../src/render/lake'

// How far away whatever was drawn last is, in metres, for every point of a square of n by n: the first four numbers are the
// point at the lower left. Tools look with this, the game does not.
interface Eye{raw:T.WebGLRenderTarget;camera:T.PerspectiveCamera;scene:T.Scene;lake?:Lake}
export function depths(R:Painter,{raw,camera}:Eye,n:number){
   const into=new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
   const uniforms={z:{value:null as T.Texture|null},range:{value:new T.Vector2()}}
   const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'varying vec2 q;uniform sampler2D z;uniform vec2 range;void main(){float d=texture2D(z,q).r*2.-1.;gl_FragColor=vec4(2.*range.x*range.y/(range.y+range.x-d*(range.y-range.x)));}'}));quad.frustumCulled=false
   return async(o:Float32Array)=>{
      uniforms.z.value=raw.depthTexture;uniforms.range.value.set(camera.near,camera.far)
      R.setRenderTarget(into);R.render(quad,camera);R.setRenderTarget(null)
      const {data}=await R.read(into);o.set(data);return o
   }
}
/** Paints the scene once more as it stands, without choosing anew what is in it. What one can see through goes into another
 * picture, as in the game, because it wants to know how far away the solid things are. */
export function again(R:Painter,{raw,camera,scene,lake}:Eye){
   if(lake)lake.draw(R,scene,camera,raw);else{R.setRenderTarget(raw);R.render(scene,camera)}
   R.setRenderTarget(null)
}
