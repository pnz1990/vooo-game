import * as T from 'three'
import {StorageTexture} from 'three/webgpu'
import {card,pageOf} from '../gpu/device'
import {Sum} from '../gpu/print'
import type {Painter} from '../gpu/painter'
import {Band,windBands} from './spectrum'

// The sea, solved on the card anew for every picture: some twenty thousand small waves added up, how steep the water is,
// and where the light that falls through it gathers on the ground. Nothing of it comes near the script.

function sheet(size:number,name:string){
   const t=new StorageTexture(size,size) as unknown as T.Texture
   t.name=name;t.type=T.HalfFloatType;t.format=T.RGBAFormat
   t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true
   return t
}
class Patch{
   private readonly steps:Sum[]
   private readonly stuff:Record<string,GPUBuffer>
   constructor(private readonly painter:Painter,{size:n,span,significant,gain,parts,omega}:Band,readonly into:T.Texture){
      const {device}=card!,{STORAGE,COPY_DST}=GPUBufferUsage,bits=Math.log2(n),step=span/n
      const buffer=(label:string,data:Float32Array|number)=>{const b=device.createBuffer({label,size:typeof data==='number'?data:data.byteLength,usage:STORAGE|COPY_DST});if(typeof data!=='number')device.queue.writeBuffer(b,0,data as Float32Array<ArrayBuffer>);return b}
      this.stuff={parts:buffer('waves',parts),omega:buffer('speeds',omega),line:buffer('lines',n*n*8),height:buffer('heights',n*n*4),light:buffer('light',n*n*4)}
      // One line of it at a time, in the memory of one group: in the order of mirrored bits, then ever longer pieces.
      const turn=/*wgsl*/`
var<workgroup> row:array<vec2f,${n}>;
fn mirrored(i:u32)->u32{return reverseBits(i)>>${32-bits}u;}
`,stages=/*wgsl*/`
 for(var half=1u;half<${n}u;half*=2u){
  workgroupBarrier();
  let k=i&(half-1u);let a=((i&~(half-1u))<<1u)|k;let b=a+half;
  let q=3.14159265358979*f32(k)/f32(half);let w=vec2f(cos(q),sin(q));let v=row[b];
  let t=vec2f(v.x*w.x-v.y*w.y,v.x*w.y+v.y*w.x);let u=row[a];
  row[a]=u+t;row[b]=u-t;
 }
 workgroupBarrier();
`,main=`@compute @workgroup_size(${n/2}) fn main(@builtin(workgroup_id) g:vec3u,@builtin(local_invocation_index) i:u32)`
      const at=(x:string,y:string)=>`(${y})*${n}u+(${x})`
      this.steps=[
         new Sum(painter,{label:'waves, rows',values:{time:'float'},stuff:{parts:'array<vec4f>',omega:'array<f32>',line:'rw array<vec2f>'},code:/*wgsl*/`${turn}
fn wave(k:u32)->vec2f{let p=omega[k]*U.time;let c=cos(p);let s=sin(p);let h=parts[k];return vec2f(c*h.x+s*h.y,s*h.z+c*h.w);}
${main}{
 for(var j=0u;j<2u;j++){let x=i*2u+j;row[mirrored(x)]=wave(${at('x','g.x')});}${stages}
 for(var j=0u;j<2u;j++){let x=i*2u+j;line[${at('x','g.x')}]=row[x];}
}`}),
         new Sum(painter,{label:'waves, columns',stuff:{line:'array<vec2f>',height:'rw array<f32>'},code:/*wgsl*/`${turn}
${main}{
 for(var j=0u;j<2u;j++){let y=i*2u+j;row[mirrored(y)]=line[${at('g.x','y')}];}${stages}
 for(var j=0u;j<2u;j++){let y=i*2u+j;height[${at('g.x','y')}]=row[y].x*select(${gain},${-gain},((g.x+y)&1u)==1u);}
}`}),
         // A regular grid of sunbeams. How far the water bends one goes with how steep it is and how deep. Where they fall, they
         // share their light among the four points around.
         new Sum(painter,{label:'waves, light',stuff:{height:'array<f32>',light:'rw array<atomic<u32>>'},code:/*wgsl*/`
fn high(x:u32,y:u32)->f32{return height[${at(`x&${n-1}u`,`y&${n-1}u`)}];}
fn fall(x:i32,y:i32,v:f32){atomicAdd(&light[${at(`u32(x)&${n-1}u`,`u32(y)&${n-1}u`)}],u32(v*4096.+.5));}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) g:vec3u){
 let q=vec2f(g.xy)+vec2f(high(g.x+1u,g.y)-high(g.x+${n-1}u,g.y),high(g.x,g.y+1u)-high(g.x,g.y+${n-1}u))*${.132*Math.min(8.4,span*.483)/(step*step)};
 let o=floor(q);let f=q-o;let p=vec2i(o);
 fall(p.x,p.y,(1.-f.x)*(1.-f.y));fall(p.x+1,p.y,f.x*(1.-f.y));fall(p.x,p.y+1,(1.-f.x)*f.y);fall(p.x+1,p.y+1,f.x*f.y);
}`}),
         new Sum(painter,{label:'waves, sheet',stuff:{height:'array<f32>',light:'rw array<atomic<u32>>',sheet:'texture_storage_2d<rgba16float,write>'},code:/*wgsl*/`
fn high(x:u32,y:u32)->f32{return height[${at(`x&${n-1}u`,`y&${n-1}u`)}];}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) g:vec3u){
 let d=vec2f(high(g.x+1u,g.y)-high(g.x+${n-1}u,g.y),high(g.x,g.y+1u)-high(g.x,g.y+${n-1}u));
 let l=f32(atomicExchange(&light[${at('g.x','g.y')}],0u))/4096.;
 textureStore(sheet,g.xy,saturate(vec4f(.5+high(g.x,g.y)*${.395/significant},vec2f(.5)+d*${.674/step},l*.292)));
}`})]
      this.size=n
   }
   private readonly size:number
   update(time:number){
      const {stuff,size:n,into,painter}=this,[rows,columns,light,paint]=this.steps
      rows.set({time}).run([n],stuff);columns.run([n],stuff);light.run([n/8,n/8],stuff);paint.run([n/8,n/8],{...stuff,sheet:pageOf(into)})
      painter.mips(into)
   }
}
export class Waves{
   private readonly bands=windBands()
   readonly swell=sheet(this.bands[0].size,'Wind band 18 m')
   readonly silk=sheet(this.bands[1].size,'Wind band 3.73 m')
   private patches?:Patch[]
   private last=NaN
   private time=0
   update(painter:Painter,time:number){
      this.time=time
      this.patches??=[new Patch(painter,this.bands[0],this.swell),new Patch(painter,this.bands[1],this.silk)]
      if(time===this.last)return
      if(!painter.rehearsing)this.last=time
      for(const p of this.patches)p.update(time)
   }
   below(x:number,y:number,z:number,height:number){
      if(Math.abs(y)>=.51*Math.max(1,height))return y<0
      return y<this.bands[0].height(x,z,this.time)*height
   }
}
