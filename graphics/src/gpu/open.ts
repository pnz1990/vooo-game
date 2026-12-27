/// <reference types="@webgpu/types" />
// Finds the card and opens it. This function stands in every page as text as well (vite.game.ts), before the first module:
// the card is open by the time the game has arrived. So it may use nothing from outside of itself.
export async function open():Promise<GPUDevice|undefined>{
   /** Taken if the card has them. Nothing may depend on one without another way round. */
   const extras=['timestamp-query','float32-filterable','rg11b10ufloat-renderable','bgra8unorm-storage','indirect-first-instance','depth-clip-control','subgroups','shader-f16']
   /** An island is more than what every card has to have. As much of it as this card gives, and up to so much. */
   const room:Record<string,number>={maxBufferSize:2**30,maxStorageBufferBindingSize:2**30,maxStorageBuffersPerShaderStage:10,maxComputeWorkgroupStorageSize:32768,maxVertexBuffers:12,maxInterStageShaderVariables:20}
   const gpu=(globalThis.navigator as Navigator|undefined)?.gpu
   if(!gpu)return
   // A browser that has only just started may say there is no card, and find it a moment later.
   let adapter:GPUAdapter|null=null
   for(let i=0;i<8&&!adapter;i++){
      adapter=await gpu.requestAdapter({powerPreference:'high-performance'})
      if(!adapter)await new Promise(done=>setTimeout(done,40*i))
   }
   if(!adapter)return
   const limits=adapter.limits as unknown as Record<string,number|undefined>,requiredLimits:Record<string,number>={minUniformBufferOffsetAlignment:Math.max(64,limits.minUniformBufferOffsetAlignment??256)}
   for(const name in room){const has=limits[name];if(has!==undefined)requiredLimits[name]=Math.min(room[name],has)}
   return adapter.requestDevice({requiredFeatures:extras.filter(f=>adapter.features.has(f)) as GPUFeatureName[],requiredLimits})
}
