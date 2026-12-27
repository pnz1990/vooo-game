import * as T from 'three'
import {card,pageOf} from './device'
import type {Painter} from './painter'

// What stands behind a hill need not be worked out. As soon as it is known how far away everything in a picture is, the
// farthest of every eight by eight dots is kept, then of every 32, 128 and 512. In the next picture `world.ts` lays the box
// of each cluster and each plant over that, seen as it was then, and leaves out what was behind everything there.
//
// It must never be seen. So whatever stood partly outside the picture counts as seen, and a box is taken larger by as much
// as something a stride away can have moved aside since. When a thing has gone away, land has got up or the lens is
// suddenly elsewhere, one picture is painted without it.

const levels=4,room=1<<18
const code=/*wgsl*/`
struct Level{low:vec4u,to:vec4u}
@group(0) @binding(0) var<uniform> L:Level;
@group(0) @binding(1) var<storage,read_write> veil:array<f32>;
@group(0) @binding(2) var depth:texture_depth_2d;
@group(0) @binding(3) var near_:sampler;
@compute @workgroup_size(8,8) fn first(@builtin(global_invocation_id) g:vec3u){
 if(any(g.xy>=L.to.yz)){return;}
 var far=0.;
 for(var j=0u;j<4u;j++){for(var i=0u;i<4u;i++){let v=textureGather(depth,near_,(vec2f(g.xy*8u+vec2u(i,j)*2u)+1.)/vec2f(L.low.yz));far=max(far,max(max(v.x,v.y),max(v.z,v.w)));}}
 veil[L.to.x+g.y*L.to.y+g.x]=far;
}
@compute @workgroup_size(8,8) fn next(@builtin(global_invocation_id) g:vec3u){
 if(any(g.xy>=L.to.yz)){return;}
 var far=0.;
 for(var j=0u;j<4u;j++){for(var i=0u;i<4u;i++){let q=min(g.xy*4u+vec2u(i,j),L.low.yz-1u);far=max(far,veil[L.low.x+q.y*L.low.y+q.x]);}}
 veil[L.to.x+g.y*L.to.y+g.x]=far;
}`
/** For whoever asks: needs `V.was`, `V.veil` and `V.sizes`, and `veil`. */
export const hidden=/*wgsl*/`
fn hidden(mid:vec3f,half:vec3f)->bool{
 if(V.veil.w==0.){return false;}
 var lo=vec2f(1e9);var hi=vec2f(-1e9);var z=1.;
 for(var k=0u;k<8u;k++){
  let c=V.was*vec4f(mid+half*(vec3f(vec3u(k,k>>1u,k>>2u)&vec3u(1u))*2.-1.),1.);
  if(c.w<.4){return false;}
  let p=c.xy/c.w;lo=min(lo,p);hi=max(hi,p);z=min(z,.5+.5*c.z/c.w);
 }
 // In dots, from the bottom as in every canvas of ours, and a little larger all round.
 let a=(.5+.5*lo)*V.veil.xy-V.veil.z;let b=(.5+.5*hi)*V.veil.xy+V.veil.z;
 if(any(a<vec2f(0.))||any(b>=V.veil.xy)){return false;}
 let long=max(b.x-a.x,b.y-a.y);var l=0u;var s=8.;
 while(long>s*3.&&l<3u){l++;s*=4.;}
 if(long>s*3.){return false;}
 let v=V.sizes[l];let low=vec2u(a/s);let to=min(vec2u(b/s),v.yz-1u);
 for(var y=low.y;y<=to.y;y++){for(var x=low.x;x<=to.x;x++){if(veil[v.x+y*v.y+x]>=z){return false;}}}
 return true;
}
`
export class Behind{
   readonly veil:GPUBuffer
   /** For `tools/veil.mjs`, who proves that one sees no difference. */
   off=false
   private readonly first:GPUComputePipeline
   private readonly next:GPUComputePipeline
   private readonly values:GPUBuffer
   private readonly layout:GPUBindGroupLayout
   private readonly soft:GPUSampler
   private groups:GPUBindGroup[]=[]
   private depth?:GPUTextureView
   private wide=0
   private high=0
   private readonly sizes=new Uint32Array(levels*4)
   private readonly was=new T.Matrix4()
   private readonly stood=new T.Vector3()
   private readonly here=new T.Vector3()
   private focal=1
   private whose=''
   private turn=-9
   constructor(private readonly painter:Painter){
      const {device}=card!,{STORAGE,UNIFORM,COPY_DST}=GPUBufferUsage,visibility=GPUShaderStage.COMPUTE
      this.veil=device.createBuffer({label:'veil',size:room*4,usage:STORAGE});this.values=device.createBuffer({label:'veil, sizes',size:levels*256,usage:UNIFORM|COPY_DST})
      this.layout=device.createBindGroupLayout({label:'veil',entries:[{binding:0,visibility,buffer:{type:'uniform'}},{binding:1,visibility,buffer:{type:'storage'}},{binding:2,visibility,texture:{sampleType:'depth'}},{binding:3,visibility,sampler:{type:'non-filtering'}}]})
      const module=device.createShaderModule({label:'veil',code}),layout=device.createPipelineLayout({bindGroupLayouts:[this.layout]}),pipe=(entryPoint:string)=>device.createComputePipeline({label:'veil',layout,compute:{module,entryPoint}})
      this.first=pipe('first');this.next=pipe('next');this.soft=device.createSampler()
   }
   /** What the chooser gets to know: 16 numbers of how it was seen, 4 of how to look, 16 of where the levels lie. */
   tell(to:Float32Array,at:number,whose:string,camera:T.Camera,sure:boolean){
      const here=this.here.setFromMatrixPosition(camera.matrixWorld),gone=here.distanceTo(this.stood)
      const on=!this.off&&sure&&whose===this.whose&&this.turn===this.painter.pictures-1&&gone<1.5
      to[at+19]=on?1:0
      if(!on)return
      to.set(this.was.elements,at);to[at+16]=this.wide;to[at+17]=this.high;to[at+18]=6+gone*this.focal/1.5
      new Uint32Array(to.buffer,to.byteOffset+(at+20)*4,16).set(this.sizes)
   }
   /** As soon as it is known how far away everything is. */
   keep(depth:T.Texture,whose:string,camera:T.Camera){
      const {device}=card!,image=depth.image as {width:number;height:number},view=pageOf(depth) as GPUTextureView
      if(view!==this.depth||image.width!==this.wide||image.height!==this.high){
         this.depth=view;this.wide=image.width;this.high=image.height
         let at=0,w=this.wide,h=this.high,before=[0,w,h,0];const v=new Uint32Array(levels*64)
         for(let l=0;l<levels;l++){const by=l?4:8;w=Math.ceil(w/by);h=Math.ceil(h/by);const now=[at,w,h,0];v.set(before,l*64);v.set(now,l*64+4);this.sizes.set(now,l*4);before=now;at+=w*h}
         if(at>room)throw Error('A picture too large to look behind')
         device.queue.writeBuffer(this.values,0,v)
         this.groups=Array.from({length:levels},(_,l)=>device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.values,offset:l*256,size:32}},{binding:1,resource:{buffer:this.veil}},{binding:2,resource:view},{binding:3,resource:this.soft}]}))
      }
      const pass=this.painter.compute('veil')
      for(let l=0;l<levels;l++){
         pass.setPipeline(l?this.next:this.first);pass.setBindGroup(0,this.groups[l])
         pass.dispatchWorkgroups(Math.ceil(this.sizes[l*4+1]/8),Math.ceil(this.sizes[l*4+2]/8))
      }
      pass.end()
      this.was.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);this.stood.setFromMatrixPosition(camera.matrixWorld)
      this.focal=camera.projectionMatrix.elements[5]*this.high/2;this.whose=whose;this.turn=this.painter.pictures
   }
}
