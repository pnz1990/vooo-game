import {trouble} from './trouble'
import type * as T from 'three'
import {card,viewOf} from './device'
import {Block,memory,struct,type Memory} from './block'
import type {Painter} from './painter'

// Passes written in the card's own language: over the whole of a picture (`Print`), or arithmetic for many things at once
// (`Sum`). One says what values and what stuff it wants, and gets them by name: values as `U.name`, stuff as `name`.
// Pictures lie as they always have here: the first row is the lowest one of the screen.

export type Stuff=T.Texture|GPUTexture|GPUTextureView|GPUSampler|GPUBuffer
export interface Wants{
   label:string
   /** Values, by name, in the words of `block.ts`: float, vec4, mat4[3], ... */
   values?:Record<string,string>
   /** Everything else, by name, in the words of WGSL: `texture_2d<f32>`, `sampler`, `array<u32>`. `rw ` before an array
    * that is written to, `loose ` before a texture that is only looked at point by point. */
   stuff?:Record<string,string>
   code:string
}
const texture=/^texture_(storage_)?(depth_)?(multisampled_)?(1d|2d_array|2d|cube_array|cube|3d)(?:<([^>]+)>)?$/
function entry(binding:number,ty:string,visibility:number):GPUBindGroupLayoutEntry{
   if(ty==='sampler')return {binding,visibility,sampler:{type:'filtering'}}
   if(ty==='sampler_comparison')return {binding,visibility,sampler:{type:'comparison'}}
   const loose=ty.startsWith('loose '),t=texture.exec(loose?ty.slice(6):ty)
   if(!t)return {binding,visibility,buffer:{type:ty.startsWith('rw ')?'storage':'read-only-storage'}}
   const viewDimension=t[4].replace('_','-') as GPUTextureViewDimension
   if(t[1]){const [format,access]=t[5].split(',').map(s=>s.trim());return {binding,visibility,storageTexture:{format:format as GPUTextureFormat,access:access==='write'?'write-only':access==='read'?'read-only':'read-write',viewDimension}}}
   return {binding,visibility,texture:{sampleType:t[2]?'depth':/^u/.test(t[5])?'uint':/^i/.test(t[5])?'sint':loose||t[3]?'unfilterable-float':'float',viewDimension,multisampled:Boolean(t[3])}}
}
const declared=(name:string,ty:string,binding:number)=>{
   const plain=ty.replace(/^(rw|loose) /,''),array=!/^(texture|sampler)/.test(plain)
   return `@group(0) @binding(${binding}) var${array?ty.startsWith('rw ')?'<storage,read_write>':'<storage,read>':''} ${name}:${plain};`
}
const isThree=(x:Stuff):x is T.Texture=>(x as T.Texture).isTexture===true
const resource=(x:Stuff):GPUBindingResource=>isThree(x)?viewOf(x):x instanceof GPUTexture?x.createView():x instanceof GPUBuffer?{buffer:x}:x

/** What both have in common: values, stuff, and that they are made ready while something else goes on. */
abstract class Ask{
   readonly block=new Block()
   private readonly m:Memory
   private readonly names:string[]
   private readonly size:number
   protected readonly layout:GPUBindGroupLayout
   protected readonly pipelineLayout:GPUPipelineLayout
   protected readonly head:string
   private readonly groups:{of:unknown[];group:GPUBindGroup}[]=[]
   constructor(protected readonly painter:Painter,readonly wants:Wants,visibility:number){
      const {device}=card!,{values={},stuff={},label}=wants
      for(const [n,ty] of Object.entries(values))this.block.place(n,ty)
      this.size=Math.ceil(this.block.size/16)*16;this.m=memory(new ArrayBuffer(this.size))
      this.names=Object.keys(stuff)
      this.layout=device.createBindGroupLayout({label,entries:[...this.size?[{binding:0,visibility,buffer:{type:'uniform' as const,hasDynamicOffset:true}}]:[],...this.names.map((n,i)=>entry(i+1,stuff[n],visibility))]})
      this.pipelineLayout=device.createPipelineLayout({label,bindGroupLayouts:[this.layout]})
      this.head='diagnostic(off,derivative_uniformity);\n'+(this.size?struct('Given',this.block.fields)+'\n@group(0) @binding(0) var<uniform> U:Given;\n':'')+this.names.map((n,i)=>declared(n,stuff[n],i+1)).join('\n')+'\n'
   }
   set(values:Record<string,unknown>){for(const f of this.block.fields)if(f.name in values)f.write(values[f.name],f.at/4,this.m);return this}
   /** Before the pass begins: finding room may send off what is there. */
   protected lay(){return this.size?[this.painter.lay(this.m.f)]:[]}
   protected bind(pass:GPURenderPassEncoder|GPUComputePassEncoder,stuff:Record<string,Stuff>,at:number[]){
      const {groups,names,painter,size}=this,now=names.map(n=>{const x=stuff[n];if(!x)throw Error(`${this.wants.label} wants ${n}`);return isThree(x)?viewOf(x):x})
      let g=groups.find(g=>g.of.every((x,i)=>x===now[i]))
      if(!g){
         if(groups.length>11)groups.shift()
         groups.push(g={of:now,group:card!.device.createBindGroup({layout:this.layout,entries:[...size?[{binding:0,resource:{buffer:painter.values,size}}]:[],...now.map((x,i)=>({binding:i+1,resource:resource(x)}))]})})
      }
      pass.setBindGroup(0,g.group,at)
   }
}

/** Over the whole of a picture. `code` has a `main(@builtin(position) at:vec4f)`. */
export class Print extends Ask{
   private pipe?:GPURenderPipeline
   private refused=false
   private readonly plan:GPURenderPipelineDescriptor
   private readonly coming:Promise<unknown>
   constructor(painter:Painter,wants:Wants&{into:GPUTextureFormat[];blend?:GPUBlendState;depth?:GPUTextureFormat}){
      super(painter,wants,GPUShaderStage.FRAGMENT)
      const {device}=card!,module=device.createShaderModule({label:wants.label,code:this.head+`@vertex fn corner_(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32((i<<1u)&2u)*2.-1.,f32(i&2u)*2.-1.,0.,1.);}\n`+wants.code})
      this.plan={label:wants.label,layout:this.pipelineLayout,vertex:{module,entryPoint:'corner_'},fragment:{module,entryPoint:'main',targets:wants.into.map(format=>({format,blend:wants.blend}))},
         depthStencil:wants.depth&&{format:wants.depth,depthCompare:'always',depthWriteEnabled:true}}
      this.coming=device.createRenderPipelineAsync(this.plan).then(p=>{this.pipe=p},e=>{this.refused=true;trouble((e as Error).message,wants.label)})
   }
   draw(into:readonly GPUTextureView[],stuff:Record<string,Stuff>,{keep=false,part,depth}:{keep?:boolean;part?:readonly [number,number,number,number];depth?:GPUTextureView}={}){
      const {painter}=this
      if(painter.rehearsing){painter.rehearsing.add(this.coming);return}
      if(this.refused)return
      this.pipe??=card!.device.createRenderPipeline(this.plan)
      painter.close()
      const at=this.lay(),pass=painter.encoder().beginRenderPass({label:this.wants.label,colorAttachments:into.map(view=>({view,loadOp:keep?'load' as const:'clear' as const,storeOp:'store' as const,clearValue:[0,0,0,0]})),depthStencilAttachment:depth&&{view:depth,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:1},timestampWrites:painter.clock?.writes()})
      if(part)pass.setScissorRect(...part)
      pass.setPipeline(this.pipe);this.bind(pass,stuff,at);pass.draw(3);pass.end()
      painter.info.render.calls++
   }
}

/** Arithmetic. `code` has a `@compute @workgroup_size(...) fn main(...)`. */
export class Sum extends Ask{
   private pipe?:GPUComputePipeline
   private refused=false
   private readonly plan:GPUComputePipelineDescriptor
   private readonly coming:Promise<unknown>
   constructor(painter:Painter,wants:Wants&{constants?:Record<string,number>}){
      super(painter,wants,GPUShaderStage.COMPUTE)
      const {device}=card!,module=device.createShaderModule({label:wants.label,code:this.head+wants.code})
      this.plan={label:wants.label,layout:this.pipelineLayout,compute:{module,entryPoint:'main',constants:wants.constants}}
      this.coming=device.createComputePipelineAsync(this.plan).then(p=>{this.pipe=p},e=>{this.refused=true;trouble((e as Error).message,wants.label)})
   }
   /** `groups` of them in each direction, or as many as stand in a buffer at this place. */
   run(groups:readonly [number,number?,number?]|{buffer:GPUBuffer;at:number},stuff:Record<string,Stuff>){
      const {painter}=this
      if(painter.rehearsing){painter.rehearsing.add(this.coming);return}
      if(this.refused)return
      this.pipe??=card!.device.createComputePipeline(this.plan)
      painter.close()
      const at=this.lay(),pass=painter.encoder().beginComputePass({label:this.wants.label,timestampWrites:painter.clock?.writes()})
      pass.setPipeline(this.pipe);this.bind(pass,stuff,at)
      if('buffer' in groups)pass.dispatchWorkgroupsIndirect(groups.buffer,groups.at);else pass.dispatchWorkgroups(groups[0],groups[1]??1,groups[2]??1)
      pass.end()
   }
}
