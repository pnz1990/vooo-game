/// <reference types="@webgpu/types" />
import {WebGPURenderer} from 'three/webgpu'
import type * as T from 'three'

// The card, asked for once and before anything else. It is opened here and not by three.js, because whoever draws the
// islands and three.js have to share one. Checks run without a browser: there is no card, and nobody draws.
export interface Card{
   device:GPUDevice
   /** What the canvas likes best on this machine. */
   format:GPUTextureFormat
   /** Knows every texture and canvas of the game, and runs what is written as nodes. */
   three:WebGPURenderer
   has(feature:string):boolean
}
/** Taken if the card has them. Nothing may depend on one without another way round. */
const extras=['timestamp-query','float32-filterable','rg11b10ufloat-renderable','bgra8unorm-storage','indirect-first-instance','depth-clip-control','subgroups','shader-f16'] as const
/** An island is more than what every card has to have. As much of it as this card gives, and up to so much. */
const room={maxBufferSize:2**30,maxStorageBufferBindingSize:2**30,maxStorageBuffersPerShaderStage:10,maxComputeWorkgroupStorageSize:32768,maxVertexBuffers:12,maxInterStageShaderVariables:20} as const

async function open():Promise<Card|undefined>{
   const gpu=(globalThis.navigator as Navigator|undefined)?.gpu
   if(!gpu)return
   // A browser that has only just started may say there is no card, and find it a moment later.
   let adapter:GPUAdapter|null=null
   for(let i=0;i<8&&!adapter;i++){
      adapter=await gpu.requestAdapter({powerPreference:'high-performance'})
      if(!adapter)await new Promise(done=>setTimeout(done,40*i))
   }
   if(!adapter)return
   const {limits,features}=adapter,requiredLimits:Record<string,number>={minUniformBufferOffsetAlignment:Math.max(64,limits.minUniformBufferOffsetAlignment)}
   for(const [name,most] of Object.entries(room)){const has=limits[name as keyof typeof room];if(has!==undefined)requiredLimits[name]=Math.min(most,has)}
   const device=await adapter.requestDevice({requiredFeatures:extras.filter(f=>features.has(f)) as GPUFeatureName[],requiredLimits})
   const three=new WebGPURenderer({device,antialias:false} as ConstructorParameters<typeof WebGPURenderer>[0])
   await three.init()
   device.onuncapturederror=e=>console.error('The card refused: '+e.error.message)
   return {device,three,format:gpu.getPreferredCanvasFormat(),has:f=>device.features.has(f)}
}
export const card=await open()

interface Known{texture:GPUTexture;format:GPUTextureFormat}
const whole=new WeakMap<GPUTexture,GPUTextureView>(),first=new WeakMap<GPUTexture,GPUTextureView>()
/** A texture of three.js on the card, as it is by now. */
export function onCard(t:T.Texture):Known{
   const {three}=card!
   three.initTexture(t)
   return (three.backend as unknown as {get(o:object):Known}).get(t)
}
/** All of it, for whoever looks something up. */
export function viewOf(t:T.Texture){
   const {texture}=onCard(t)
   let view=whole.get(texture)
   if(!view)whole.set(texture,view=texture.createView())
   return view
}
/** Its finest level alone, for whoever paints into it. */
export function pageOf(t:T.Texture){
   const {texture}=onCard(t)
   let view=first.get(texture)
   if(!view)first.set(texture,view=texture.createView({mipLevelCount:1}))
   return view
}
