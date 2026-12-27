import type * as T from 'three'
import {Vector2,Vector3} from 'three'
import {card,viewOf} from '../src/gpu/device'
import type {Painter} from '../src/gpu/painter'

// What the finished picture shows of him, and how much of it is taken up by something right before the lens. It asks the
// depth of the picture, so it also knows of leaves, which nobody bumps into. The answer has to be there at once: it goes
// into a tiny canvas, three bytes for a distance, and is read from there.
const heights=[1.2,.95,.7,.45,.2],wide=9,high=6,count=heights.length+wide*high,most=256
const code=/*wgsl*/`
struct Given{clip:vec4f,at:array<vec4f,${count}>}
@group(0) @binding(0) var<uniform> U:Given;
@group(0) @binding(1) var depth:texture_depth_2d;
@vertex fn corner(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32((i<<1u)&2u)*2.-1.,f32(i&2u)*2.-1.,0.,1.);}
@fragment fn main(@builtin(position) p:vec4f)->@location(0) vec4f{
   let at=U.at[i32(p.x)].xy;
   if(any(at<vec2f(0.))||any(at>=vec2f(1.))){return vec4f(0.,0.,0.,1.);}
   let z=textureLoad(depth,vec2i(at*vec2f(textureDimensions(depth))),0);
   let v=clamp(U.clip.x*U.clip.y/(U.clip.y-z*(U.clip.y-U.clip.x))/${most}.,0.,.99999);
   return vec4f(floor(v*256.),floor(fract(v*256.)*256.),floor(fract(v*65536.)*256.),255.)/255.;
}`
export class Sight{
   private readonly at=Array.from({length:count},(_,i)=>{const k=i-heights.length;return new Vector2((k%wide+.5)/wide,(Math.floor(k/wide)+.5)/high)})
   private readonly given=new Float32Array(4+4*count)
   private readonly sheet=new OffscreenCanvas(count,1).getContext('webgpu')!
   private readonly pen=new OffscreenCanvas(count,1).getContext('2d',{willReadFrequently:true})!
   private readonly values:GPUBuffer
   private readonly pipe:GPURenderPipeline
   constructor(){
      const {device,format}=card!,module=device.createShaderModule({code})
      this.sheet.configure({device,format,alphaMode:'opaque'})
      this.values=device.createBuffer({size:this.given.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
      this.pipe=device.createRenderPipeline({layout:'auto',vertex:{module},fragment:{module,targets:[{format}]}})
   }
   look({renderer,camera,raw}:{renderer:Painter;camera:T.PerspectiveCamera;raw:T.WebGLRenderTarget},hero:T.Vector3){
      const {device}=card!,{given,at}=this,p=new Vector3(),far=heights.map((h,i)=>{
         p.copy(hero).y+=h;const d=-p.clone().applyMatrix4(camera.matrixWorldInverse).z;p.project(camera);at[i].set(p.x*.5+.5,p.y*.5+.5);return d})
      given.set([camera.near,camera.far]);at.forEach((q,i)=>given.set([q.x,q.y],4+4*i))
      renderer.flush();device.queue.writeBuffer(this.values,0,given)
      const e=device.createCommandEncoder(),pass=e.beginRenderPass({colorAttachments:[{view:this.sheet.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store'}]})
      pass.setPipeline(this.pipe);pass.setBindGroup(0,device.createBindGroup({layout:this.pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.values}},{binding:1,resource:viewOf(raw.depthTexture!)}]}))
      pass.draw(3);pass.end();device.queue.submit([e.finish()])
      this.pen.drawImage(this.sheet.canvas as OffscreenCanvas,0,0)
      const {data}=this.pen.getImageData(0,0,count,1),z=(i:number)=>(data[4*i]/256+data[4*i+1]/65536+data[4*i+2]/16777216)*most;let hidden=0,near=0
      far.forEach((d,i)=>{if(z(i)>0&&z(i)<d-.5)hidden++})
      for(let i=heights.length;i<count;i++)if(z(i)<1.1)near++
      return {hidden:hidden/heights.length,near:near/(wide*high)}
   }
}
