// Installed before the game opens its device. Keep the browser's actual adapter and constrain the request.
export function limitDevice(keep=''){
   const adapter=GPUAdapter.prototype,request=adapter.requestDevice,features=Object.getOwnPropertyDescriptor(adapter,'features')
   const allowed=new Set(keep.split('+'))
   Object.defineProperty(adapter,'features',{get(){return new Set([...features.get.call(this)].filter(f=>allowed.has(f)))}})
   const limits={maxStorageBuffersPerShaderStage:8,maxInterStageShaderVariables:16,maxVertexBuffers:8,maxComputeWorkgroupStorageSize:16384,maxBufferSize:268435456,maxStorageBufferBindingSize:134217728,minUniformBufferOffsetAlignment:256}
   adapter.requestDevice=function(options={}){
      const requiredLimits={...options.requiredLimits}
      for(const k in requiredLimits)if(k in limits)requiredLimits[k]=k.startsWith('min')?limits[k]:Math.min(requiredLimits[k],limits[k])
      window.asked=[options.requiredFeatures,requiredLimits]
      return request.call(this,{...options,requiredLimits})
   }
}
