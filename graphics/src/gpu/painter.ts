import * as T from 'three'
import {Hands,type Cut,type Pick} from './hands'
import {byHand,card,onCard,pageOf,viewOf} from './device'
import {memory,type Field,type Memory} from './block'
import {World,type View} from './world'
import {trouble} from './trouble'
import {wake} from '../render/settle'
import {Pages,numbers,type Copy} from './pages'
import {Press,apart,pipeline,stepping,lookOf,wordsOf,type Corner,type Manner,type Map_,type Program,type Shape,type Sheet,type Way} from './programs'

// Draws a scene of three.js on the card. It is asked the way the painter of three.js is asked, so that whoever paints an
// island need not know what is behind it: into which picture, with which lens, what is wiped away before.
//
// Everything of a frame goes into one roll of orders, handed over when the script lets go of the thread or somebody wants
// to know something. Whatever changes from one thing to the next lies in one long strip of memory, written once.

const whole=1<<23
/** Values for one roll of orders, one after another. */
class Strip{
   private readonly bytes:ArrayBuffer
   readonly m:Memory
   readonly buffer:GPUBuffer
   at=0
   constructor(private readonly device:GPUDevice,private readonly step:number,private readonly room=whole){
      this.bytes=new ArrayBuffer(room);this.m=memory(this.bytes)
      this.buffer=device.createBuffer({label:'strip',size:room,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
   }
   take(size:number){
      const o=this.at
      this.at=Math.ceil((o+size)/this.step)*this.step
      if(this.at>this.room)throw Error('More values in one picture than there is room for')
      return o
   }
   get left(){return this.room-this.at}
   send(){if(this.at)this.device.queue.writeBuffer(this.buffer,0,this.bytes,0,Math.ceil(this.at/4)*4);this.at=0}
}

/** Numbers on the card, and which of their versions. */
type Attribute=T.BufferAttribute|T.InterleavedBufferAttribute
const shared=(a:Attribute)=>(a as T.InterleavedBufferAttribute).isInterleavedBufferAttribute

/** One paint on things that come in one way. */
interface Use{
   program:Program;version:number;words:string
   /** Its values as they were written last, in which roll and where. */
   last?:Memory;roll:number;at:number
   own:Field[];textures:(GPUTexture|undefined)[];group?:GPUBindGroup
   pipes:Map<string,GPURenderPipeline>
   /** What has been found out about it for the list of things that is drawn just now, and into which kind of picture. */
   turn:number;sheet:string;fits:boolean;quick:(GPURenderPipeline|undefined)[]
   /** The same values in a place of their own that lasts, for whatever is drawn from a bundle. */
   lasting?:{at:number;last?:Memory;textures:(GPUTexture|undefined)[];group:GPUBindGroup;m:T.ShaderMaterial}
}
interface Item{
   o:T.Mesh;g:T.BufferGeometry;m:T.ShaderMaterial;order:number;group:number;z:number;sheet:Sheet
   pick?:Pick;cut?:Cut;kept:Kept;use:Use;pipe:GPURenderPipeline;deep?:GPURenderPipeline;at:number;seats:GPUBindGroup;count:number;first:number;length:number;index?:Copy;wide:boolean;buffers:Copy[]
   /** What has to be added to every corner of its list, and to where a part of that list begins. */
   base:number;lead:number
}
interface Kept{material:T.Material;version:number;geometry:T.BufferGeometry;marks:string;how:Manner;use:Use;turned:boolean;
   /** Fixed pages and this program's attribute order last as long as the geometry and use. */
   buffers?:Copy[]
   /** Where it stood in the last picture it was followed in, and how its bones lay. */
   seen:number;before?:Float32Array;limbs?:Float32Array}

const others=(o:T.Mesh)=>[o.userData.distant as T.BufferGeometry|undefined,...((o.userData.levels??[]) as {geometry:T.BufferGeometry}[]).map(l=>l.geometry)].filter(x=>x!==undefined)
const eye=new T.Vector3(),frustum=new T.Frustum(),toScreen=new T.Matrix4(),spot=new T.Vector4(),none=T.Object3D.prototype.onBeforeRender,noneAfter=T.Object3D.prototype.onAfterRender
const wrap:Record<number,GPUAddressMode>={[T.RepeatWrapping]:'repeat',[T.ClampToEdgeWrapping]:'clamp-to-edge',[T.MirroredRepeatWrapping]:'mirror-repeat'}
const compare:Record<number,GPUCompareFunction>={[T.LessCompare]:'less',[T.LessEqualCompare]:'less-equal',[T.GreaterCompare]:'greater',[T.GreaterEqualCompare]:'greater-equal',[T.EqualCompare]:'equal',[T.AlwaysCompare]:'always',[T.NeverCompare]:'never',[T.NotEqualCompare]:'not-equal'}

const shapeOf=(o:T.Object3D):Shape=>(o as T.LineSegments).isLineSegments?'line-list':(o as T.Line).isLine?'line-strip':(o as T.Points).isPoints?'point-list':'triangle-list'

/** Too far off, or not to be seen in the mirror. */
const away=(o:T.Mesh,{clip,threshold}:View)=>{
   const {ranged,noMirror,viewBox,viewDistance,viewFrom=0}=o.userData as {ranged?:boolean;noMirror?:boolean;viewBox?:T.Box3;viewDistance:number;viewFrom?:number}
   if(clip&&noMirror)return true
   if(!ranged||(o as T.InstancedMesh).isInstancedMesh)return false
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   const d=threshold?(viewBox??bounds.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld)).distanceToPoint(standing):viewFrom
   return d<viewFrom||threshold>0&&d>=viewDistance
}
/** Can it be told first how far away it is, and what colour it has later? */
const twofold=(p:Program,m:T.Material)=>m.depthTest&&m.depthWrite&&p.cuts<2&&(m.depthFunc===T.LessEqualDepth||m.depthFunc===T.LessDepth)
/** The same picture without its colours. */
export const bare=({depth}:Sheet):Sheet=>({key:'|'+(depth??''),colours:[],depth,canvas:false})
const bounds=new T.Box3(),standing=new T.Vector3()

/** Is it in this scene, and is nothing hidden that it hangs on? */
function shown(o:T.Object3D,scene:T.Object3D){let p:T.Object3D|null=o;for(;p&&p.visible;p=p.parent){if(p===scene)return true;wake(p)}return false}
export class Painter{
   autoClear=true
   readonly device=card!.device
   readonly press:Press
   readonly info={autoReset:true,render:{frame:0,calls:0,triangles:0},memory:{geometries:0,textures:0,get programs(){return 0}},programs:[] as unknown[],reset(){this.render.calls=this.render.triangles=0}}
   private readonly context:GPUCanvasContext
   private target:T.RenderTarget|null=null
   private ink=new T.Color(0,0,0);private inkAlpha=1
   private readonly strip:Strip
   private readonly bones:Strip
   /** Where the card may not choose for itself: who does it, and what they have chosen. */
   private readonly hands=byHand?new Hands():undefined
   private readonly chosen?:Strip
   /** Which roll of orders this is. */
   private roll=1
   private orders?:GPUCommandEncoder
   private pass?:GPURenderPassEncoder
   private passOf?:{target:T.RenderTarget|null;sheet:Sheet}
   private readonly after:(()=>void)[]=[]
   private readonly copies=new WeakMap<object,Copy>()
   readonly pages:Pages
   private readonly kept=new WeakMap<T.Object3D,Kept[]>()
   private readonly uses=new WeakMap<T.Material,Map<string,Use>>()
   private readonly seatGroups=new WeakMap<object,{group:GPUBindGroup;seats:GPUBuffer;tints:GPUBuffer}>()
   private readonly samplers=new Map<string,GPUSampler>()
   private readonly empty:GPUBuffer
   private readonly noSeats:GPUBindGroup
   private readonly nothing:Record<'2d'|'3d'|'depth'|'cube',GPUTexture>
   private common={m:memory(new ArrayBuffer(0)),roll:0,at:0,size:0}
   private commonGroup?:GPUBindGroup
   private readonly skeletons=new WeakMap<T.Skeleton,{roll:number;at:number;bind:T.Matrix4;back:T.Matrix4}[]>()
   /** Told of whatever has to be made while the picture waits for it, and for which thing: a paint, a shape. */
   told?:(what:string,o?:T.Object3D)=>void
   private who?:T.Object3D
   /** Told of every pass, by whoever measures: may put marks of time around it. If it wants everything `apart`, each thing gets a pass of its own. */
   clock?:{writes(what?:string):GPURenderPassTimestampWrites|undefined;apart?:boolean}

   constructor(readonly domElement:HTMLCanvasElement,readonly u:Record<string,T.IUniform>){
      if(!card)throw Error('This game needs a browser with WebGPU')
      const {device}=this
      this.context=domElement.getContext('webgpu') as GPUCanvasContext
      this.context.configure({device,format:card.format,alphaMode:'opaque',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC|GPUTextureUsage.TEXTURE_BINDING})
      this.press=new Press(u);this.pages=new Pages(device)
      const step=device.limits.minUniformBufferOffsetAlignment
      this.strip=new Strip(device,step);this.bones=new Strip(device,64)
      this.empty=device.createBuffer({size:64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX})
      if(byHand)this.chosen=new Strip(device,4,1<<20)
      this.noSeats=this.seatGroup(this.empty,this.empty)
      const blank=(format:GPUTextureFormat,dimension:GPUTextureDimension='2d',layers=1)=>device.createTexture({size:[1,1,layers],format,dimension,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_DST})
      this.nothing={'2d':blank('rgba8unorm'),'3d':device.createTexture({size:[1,1,1],format:'rgba8unorm',dimension:'3d',usage:GPUTextureUsage.TEXTURE_BINDING}),depth:blank('depth24plus'),cube:blank('rgba8unorm','2d',6)}
      const programs=()=>this.press.count
      Object.defineProperty(this.info.memory,'programs',{get:programs});Object.defineProperty(this.info,'programs',{get:()=>({length:programs()})})
   }
   private seatGroup(seats:GPUBuffer,tints:GPUBuffer){
      return this.device.createBindGroup({layout:this.press.drawLayout,entries:[{binding:0,resource:{buffer:this.strip.buffer,size:160}},{binding:1,resource:{buffer:seats}},{binding:2,resource:{buffer:tints}},{binding:3,resource:{buffer:this.bones.buffer}},...(this.chosen?[{binding:4,resource:{buffer:this.chosen.buffer}}]:[])]})
   }

   // The things around it
   setSize(w:number,h:number,style=true){
      this.domElement.width=w;this.domElement.height=h
      if(style){this.domElement.style.width=w+'px';this.domElement.style.height=h+'px'}
   }
   setAnimationLoop(step:((ms:number)=>void)|null){
      const mine=this.beat=step??undefined
      const go=(ms:number)=>{if(this.beat!==mine||!mine)return;requestAnimationFrame(go);mine(ms)}
      if(mine)requestAnimationFrame(go)
   }
   private beat?:(ms:number)=>void
   setRenderTarget(t:T.RenderTarget|null){this.target=t}
   getRenderTarget(){return this.target}
   setClearColor(c:T.ColorRepresentation,alpha=1){this.ink.set(c);this.inkAlpha=alpha}
   getClearColor(into:T.Color){return into.copy(this.ink)}
   getClearAlpha(){return this.inkAlpha}
   initRenderTarget(t:T.RenderTarget){for(const x of t.textures)onCard(x);if(t.depthTexture)onCard(t.depthTexture)}
   /** What is to be done once these orders are on their way. */
   then(f:()=>void){this.after.push(f)}

   // The roll of orders
   encoder(){
      if(!this.orders){this.orders=this.device.createCommandEncoder();queueMicrotask(()=>this.flush())}
      return this.orders
   }
   /** Between two passes. */
   close(){
      if(!this.pass)return
      this.pass.end();this.pass=undefined
      const t=this.passOf!.target;this.passOf=undefined
      if(t)for(const x of t.textures)if(x.generateMipmaps)this.mips(x)
   }
   /** Makes the smaller copies of a picture. */
   mips(t:T.Texture){
      if(this.jobs)return
      this.close();(card!.three.backend as unknown as {textureUtils:{_generateMipmaps(t:GPUTexture,e:GPUCommandEncoder):void}}).textureUtils._generateMipmaps(onCard(t).texture,this.encoder())
   }
   flush(){
      this.moment++
      this.close()
      if(!this.orders)return
      this.strip.send();this.bones.send();this.chosen?.send()
      this.device.queue.submit([this.orders.finish()])
      this.orders=undefined;this.roll++
      for(const f of this.after.splice(0))f()
   }
   clear(){if(!this.jobs)this.open(true)}
   private sheet(t:T.RenderTarget|null):Sheet{
      if(!t)return {key:'canvas',colours:[card!.format],canvas:true}
      const colours=t.textures.map(x=>onCard(x).format),depth=t.depthBuffer?onCard(this.depthOf(t)).format:undefined
      return {key:colours.join()+'|'+(depth??''),colours,depth,canvas:false}
   }
   private depthOf(t:T.RenderTarget){
      return t.depthTexture??=new T.DepthTexture(t.width,t.height,T.UnsignedIntType)
   }
   private open(wipe:boolean,occlusionQuerySet?:GPUQuerySet,what?:string,deep=false){
      const t=this.target
      if(this.pass&&!wipe&&!occlusionQuerySet&&this.passOf!.target===t)return this.pass
      this.close()
      const sheet=this.sheet(t),{r,g,b}=this.ink,clearValue={r,g,b,a:this.inkAlpha},loadOp=wipe?'clear' as const:'load' as const
      const views=t?t.textures.map(pageOf):[this.context.getCurrentTexture().createView()]
      const pass=this.pass=this.encoder().beginRenderPass({
         colorAttachments:views.map(view=>({view,loadOp,storeOp:'store' as const,clearValue})),
         depthStencilAttachment:sheet.depth?{view:pageOf(t!.depthTexture!),depthLoadOp:deep?'load':loadOp,depthStoreOp:'store',depthClearValue:1}:undefined,
         timestampWrites:this.clock?.writes(what),occlusionQuerySet})
      this.passOf={target:t,sheet}
      if(t){const {x,y,z,w}=t.viewport;if(x||y||z!==t.width||w!==t.height)pass.setViewport(x,y,z,w,0,1)}
      return pass
   }
   /** What was painted last, as it stands in the canvas or in a picture of its own: four numbers for every point, from the top. */
   async read(t:T.RenderTarget|null=null,which=0):Promise<{width:number;height:number;data:Uint8Array|Float32Array}>{
      this.close()
      const texture=t?onCard(t.textures[which]).texture:this.context.getCurrentTexture(),{width,height,format}=texture
      const size=format==='rgba16float'?8:format==='rg16float'?4:4,row=Math.ceil(width*size/256)*256,out=this.device.createBuffer({size:row*height,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
      this.encoder().copyTextureToBuffer({texture},{buffer:out,bytesPerRow:row},[width,height]);this.flush()
      await out.mapAsync(GPUMapMode.READ)
      const raw=new Uint8Array(out.getMappedRange()),tight=new Uint8Array(width*height*size)
      for(let y=0;y<height;y++)tight.set(raw.subarray((t?height-1-y:y)*row,(t?height-1-y:y)*row+width*size),y*width*size)
      out.destroy()
      if(size===4&&format!=='rg16float'){if(format.startsWith('bgra'))for(let i=0;i<tight.length;i+=4){const b=tight[i];tight[i]=tight[i+2];tight[i+2]=b}return {width,height,data:tight}}
      return {width,height,data:Float32Array.from(new Uint16Array(tight.buffer),T.DataUtils.fromHalfFloat)}
   }
   copyTextureToTexture(from:T.Texture,to:T.Texture){
      if(this.jobs)return
      const a=onCard(from).texture,b=onCard(to).texture
      this.close();this.encoder().copyTextureToTexture({texture:a},{texture:b},[a.width,a.height])
   }

   // Shapes
   private copy(key:object,array:ArrayLike<number>,version:number,usage:number,ranges?:{start:number;count:number}[]){
      let c=this.copies.get(key)
      const data=(array instanceof Float32Array||array instanceof Uint32Array)?array:usage&GPUBufferUsage.INDEX?(array instanceof Uint16Array?array:Uint32Array.from(array)):Float32Array.from(array),size=Math.max(4,Math.ceil(data.byteLength/4)*4)
      if(!c||c.size<size){
         c?.buffer.destroy();this.told?.(`shape of ${Math.ceil(size/1024)} KB`,this.who)
         // Written, not mapped: mapped buffers take the browser four times as long.
         this.copies.set(key,c={buffer:this.device.createBuffer({size,usage:usage|GPUBufferUsage.COPY_DST}),version,used:0,size})
         this.write(c.buffer,data)
         return c
      }
      if(c.version!==version){
         c.version=version
         if(c.used===this.roll)this.flush()
         if(ranges?.length&&data===array)for(const {start,count} of ranges){
            // Short numbers go in twos, for the card takes four bytes at a time.
            const n=data.BYTES_PER_ELEMENT,odd=n===2?1:0,from=start&~odd,to=(start+count+odd)&~odd
            if(to>data.length){this.write(c.buffer,data);break}
            if(to>from)this.device.queue.writeBuffer(c.buffer,from*n,data as Float32Array<ArrayBuffer>,from,to-from)
         }
         else this.write(c.buffer,data)
      }
      return c
   }
   // The card takes four bytes at a time.
   private write(to:GPUBuffer,data:Float32Array|Uint32Array|Uint16Array){
      const {byteLength:n}=data
      if(n%4===0){this.device.queue.writeBuffer(to,0,data as Float32Array<ArrayBuffer>);return}
      const whole=new Uint8Array(Math.ceil(n/4)*4);whole.set(new Uint8Array(data.buffer,data.byteOffset,n))
      this.device.queue.writeBuffer(to,0,whole)
   }
   private attribute(a:Attribute){
      if(shared(a)){
         // Several things in one row: laid out one by one, once for each of them.
         const i=a as T.InterleavedBufferAttribute,known=this.copies.get(a)
         if(known&&known.version===i.data.version)return known
         const out=new Float32Array(i.count*i.itemSize)
         for(let k=0;k<i.count;k++)for(let c=0;c<i.itemSize;c++)out[k*i.itemSize+c]=i.getComponent(k,c)
         return this.copy(a,out,i.data.version,GPUBufferUsage.VERTEX)
      }
      const b=a as T.BufferAttribute,known=this.copies.get(b)
      if(known&&known.version===b.version)return known
      const plain=numbers(b)
      const c=this.copy(b,plain,b.version,GPUBufferUsage.VERTEX,plain===b.array?b.updateRanges:undefined)
      b.clearUpdateRanges();b.onUploadCallback()
      return c
   }
   private indices(a:T.BufferAttribute){
      const known=this.copies.get(a)
      if(known&&known.version===a.version)return known
      const c=this.copy(a,a.array,a.version,GPUBufferUsage.INDEX,a.updateRanges)
      a.clearUpdateRanges()
      return c
   }
   // All plants that stand still, of every kind, one after another: where they are, and their colour.
   private readonly fields=new WeakMap<T.Object3D,{base:number;count:number;version:number;tint:number;seats:GPUBuffer;tints:GPUBuffer;group:GPUBindGroup}>()
   private plant(all:readonly T.InstancedMesh[]){
      const fresh=all.filter(o=>!this.fields.has(o));if(!fresh.length)return
      const {STORAGE,COPY_DST}=GPUBufferUsage,n=fresh.reduce((n,o)=>n+o.count,0),seats=this.device.createBuffer({label:'plants',size:n*64,usage:STORAGE|COPY_DST}),tints=this.device.createBuffer({label:'plant colours',size:n*12,usage:STORAGE|COPY_DST}),group=this.seatGroup(seats,tints)
      let base=0
      for(const o of fresh){this.fields.set(o,{base,count:o.count,version:-1,tint:-1,seats,tints,group});this.field(o);base+=o.count}
   }
   private field(o:T.InstancedMesh){
      const f=this.fields.get(o),{instanceMatrix:a,instanceColor:b,count}=o
      if(!f||count>f.count){this.fields.delete(o);return this.seats(o)}
      if(f.version!==a.version||f.tint!==(b?.version??-2)){
         this.flush();f.version=a.version;f.tint=b?.version??-2
         this.device.queue.writeBuffer(f.seats,f.base*64,numbers(a) as Float32Array<ArrayBuffer>,0,count*16)
         if(b)this.device.queue.writeBuffer(f.tints,f.base*12,numbers(b) as Float32Array<ArrayBuffer>,0,count*3)
      }
      return f.group
   }
   private seats(o:T.InstancedMesh){
      const a=o.instanceMatrix,b=o.instanceColor
      const s=this.copies.get(a)?.version===a.version?this.copies.get(a)!:this.copy(a,a.array,a.version,GPUBufferUsage.STORAGE,a.updateRanges)
      a.clearUpdateRanges()
      let t:Copy|undefined
      if(b){t=this.copies.get(b)?.version===b.version?this.copies.get(b)!:this.copy(b,b.array,b.version,GPUBufferUsage.STORAGE,b.updateRanges);b.clearUpdateRanges();t.used=this.roll}
      s.used=this.roll
      const tints=t?.buffer??this.empty;let g=this.seatGroups.get(a)
      if(!g||g.seats!==s.buffer||g.tints!==tints)this.seatGroups.set(a,g={group:this.seatGroup(s.buffer,tints),seats:s.buffer,tints})
      return g.group
   }
   private limbs(o:T.SkinnedMesh){
      const {skeleton:s,bindMatrix:bind,bindMatrixInverse:back}=o
      let l=this.skeletons.get(s);if(!l)this.skeletons.set(s,l=[])
      if(!l.some(e=>e.roll===this.roll)){l.length=0;s.update()}
      for(const e of l)if(e.bind.equals(bind)&&e.back.equals(back))return e.at
      const n=s.bones.length,at=this.bones.take(n*64)/4,f=this.bones.m.f,from=s.boneMatrices as Float32Array,m=new T.Matrix4()
      for(let i=0;i<n;i++)m.fromArray(from,i*16).multiply(bind).premultiply(back).toArray(f as unknown as number[],at+i*16)
      l.push({roll:this.roll,at:at/16,bind:bind.clone(),back:back.clone()})
      return at/16
   }

   // Paints
   private use(m:T.ShaderMaterial,g:T.BufferGeometry,how:Manner,marks:string):Use{
      let of=this.uses.get(m);if(!of)this.uses.set(m,of=new Map())
      const kinds=(x:Map_)=>this.kindOf(m,x),key=`${m.version}|${+how.many}${+how.tinted}${+how.boned}|${marks}`
      let u=of.get(key)
      if(u&&!u.program.maps.some((x,i)=>kinds(x)!==u!.program.kinds[i]))return u
      for(const [k,x] of of)if(x.version!==m.version)of.delete(k)
      const words=wordsOf(m,how),corners:Corner[]=Object.entries(g.attributes).map(([name,a])=>({name,parts:a.itemSize,each:Boolean((a as T.InstancedBufferAttribute).isInstancedBufferAttribute||(a as T.InterleavedBufferAttribute).isInterleavedBufferAttribute&&((a as T.InterleavedBufferAttribute).data as unknown as {isInstancedInterleavedBuffer?:boolean}).isInstancedInterleavedBuffer)}))
      const program=this.press.program(m,how,words,corners,kinds)
      of.set(key,u={program,version:m.version,words,roll:0,at:0,own:program.block.fields,textures:[],pipes:new Map(),turn:-1,sheet:'',fits:false,quick:[]})
      if(program.block.size){u.last=memory(new ArrayBuffer(Math.ceil(program.block.size/16)*16))}
      return u
   }
   private write_(m:T.ShaderMaterial,u:Use){
      const {last}=u
      if(!last)return
      if(this.values_(m,u,last)||u.roll!==this.roll){u.at=this.strip.take(last.f.byteLength);this.strip.m.f.set(last.f,u.at/4);u.roll=this.roll}
   }
   private sampler(t:T.Texture|null|undefined,ty:string,loose:boolean){
      const shadow=/Shadow$/.test(ty),near=(f:number|undefined)=>f===T.NearestFilter||f===T.NearestMipmapNearestFilter||f===T.NearestMipmapLinearFilter
      const key=!t?shadow?'s':'n':`${t.wrapS},${t.wrapT},${(t as T.Data3DTexture).wrapR??''},${loose?'':t.minFilter+','+t.magFilter},${t.anisotropy},${shadow?(t as T.DepthTexture).compareFunction:''}`
      let s=this.samplers.get(key)
      if(!s){
         const min=t&&!loose&&!near(t.minFilter)?'linear' as const:'nearest' as const,mag=t&&!loose&&!near(t.magFilter)?'linear' as const:'nearest' as const,mip=t&&!loose&&(t.minFilter===T.LinearMipmapLinearFilter||t.minFilter===T.NearestMipmapLinearFilter)?'linear' as const:'nearest' as const
         const mips=t&&t.minFilter!==T.LinearFilter&&t.minFilter!==T.NearestFilter
         this.samplers.set(key,s=this.device.createSampler({addressModeU:t?wrap[t.wrapS]:undefined,addressModeV:t?wrap[t.wrapT]:undefined,addressModeW:t&&(t as T.Data3DTexture).wrapR?wrap[(t as T.Data3DTexture).wrapR]:undefined,
            minFilter:min,magFilter:mag,mipmapFilter:mip,lodMaxClamp:mips?32:0,maxAnisotropy:min==='linear'&&mag==='linear'&&mip==='linear'?t!.anisotropy:1,compare:shadow?compare[(t as T.DepthTexture)?.compareFunction??T.LessEqualCompare]:undefined}))
      }
      return s
   }
   private paints(m:T.ShaderMaterial,u:Use){
      const {maps}=u.program
      let changed=!u.group
      for(let i=0;i<maps.length;i++){
         const t=m.uniforms?.[maps[i].name]?.value as T.Texture|null|undefined,now=t?onCard(t).texture:undefined
         if(u.textures[i]!==now){u.textures[i]=now;changed=true}
      }
      if(!changed)return
      u.group=this.stuffOf(m,u,this.strip.buffer)
   }
   private stuffOf(m:T.ShaderMaterial,u:Use,values:GPUBuffer){
      const {maps,kinds}=u.program,entries:GPUBindGroupEntry[]=u.last?[{binding:0,resource:{buffer:values,size:u.last.f.byteLength}}]:[]
      maps.forEach(({name,ty},i)=>{
         const t=m.uniforms?.[name]?.value as T.Texture|null|undefined,three=/3D/.test(ty)
         entries.push({binding:i*2+1,resource:t?viewOf(t):/Shadow$/.test(ty)?this.nothing.depth.createView():three?this.nothing['3d'].createView():/Cube/.test(ty)?this.nothing.cube.createView({dimension:'cube'}):this.nothing['2d'].createView()},{binding:i*2+2,resource:this.sampler(t,ty,kinds[i]==='u')})
      })
      return this.device.createBindGroup({layout:u.program.layout,entries})
   }
   /** Paints this card does not take. Whoever wears one is left out: a single one of them in it and the whole picture stays
    * black, for the card throws away everything that was ordered together with it. */
   readonly refused=new WeakSet<object>()
   refusals=0
   private refuse(p:object,name:string,why:string){this.refused.add(p);this.refusals++;trouble(why,name.trim())}
   private make(d:GPURenderPipelineDescriptor,name:string){
      this.device.pushErrorScope('validation')
      const p=this.device.createRenderPipeline(d)
      void this.device.popErrorScope().then(e=>{if(e)this.refuse(p,name,e.message)})
      return p
   }
   /** The same, side by side with others and while something else goes on. It is there in the end, whatever comes of it. */
   private async later(p:Program,key:string,d:GPURenderPipelineDescriptor,name:string){
      let made:GPURenderPipeline
      try{made=await this.device.createRenderPipelineAsync(d)}
      catch(e){made={} as GPURenderPipeline;this.refuse(made,name,(e as Error).message)}
      p.pipelines.set(key,made);p.waiting.delete(key)
   }
   private pipe(u:Use,m:T.ShaderMaterial,turned:boolean,sheet:Sheet,shape:Shape,way:Way=''){
      if(u.sheet!==sheet.key||u.turn!==this.turn){this.fits(u,m);u.quick.fill(undefined);u.sheet=sheet.key}
      const at=(way===''?0:way==='deep'?1:2)*8+(shape==='triangle-list'?0:shape==='line-list'?1:shape==='line-strip'?2:3)*2+ +turned,had=u.quick[at]
      if(had)return had
      const key=way+sheet.key+shape+lookOf(m,turned)
      let p=u.pipes.get(key)??u.program.pipelines.get(key)
      if(!p)this.told?.('paint',this.who)
      if(!p)u.program.pipelines.set(key,p=this.make(pipeline(u.program,m,turned,way==='deep'?bare(sheet):sheet,shape,way),(this.who?.name??'')+' '+way))
      u.pipes.set(key,p)
      return u.quick[at]=p
   }
   /** Every list of things that is drawn has a number. A paint is asked once for all things of a list. */
   private turn=0
   private fits(u:Use,m:T.ShaderMaterial){
      if(u.turn!==this.turn){
         u.turn=this.turn;u.sheet='';u.fits=true
         const {maps,kinds}=u.program
         for(let j=0;j<maps.length;j++)if(this.kindOf(m,maps[j])!==kinds[j]){u.fits=false;break}
      }
      return u.fits
   }
   private known(o:T.Mesh,g:T.BufferGeometry,m:T.ShaderMaterial):Kept{
      let l=this.kept.get(o);if(!l)this.kept.set(o,l=[])
      const many=(o as unknown as T.InstancedMesh).isInstancedMesh===true,tinted=many&&(o as unknown as T.InstancedMesh).instanceColor!=null,boned=(o as unknown as T.SkinnedMesh).isSkinnedMesh===true
      for(let i=0;i<l.length;i++){
         const k=l[i]
         if(k.material===m&&k.geometry===g){
            if(k.version===m.version&&k.how.tinted===tinted&&this.fits(k.use,m))return k
            l.splice(i,1);break
         }
      }
      const marks=Object.entries(g.attributes).map(([n,a])=>n+a.itemSize).join(),how={many,tinted,boned}
      const k:Kept={material:m,version:m.version,geometry:g,marks,how,use:this.use(m,g,how,marks),turned:false,seen:-1}
      l.unshift(k);if(l.length>5)l.pop()
      return k
   }
   private kindOf(m:T.ShaderMaterial,{name,ty}:Map_){
      const t=m.uniforms?.[name]?.value as T.Texture|null|undefined
      if(!t||/Shadow$/.test(ty))return 'f'
      return (t as T.DepthTexture).isDepthTexture||t.type===T.FloatType&&!card!.has('float32-filterable')?'u':'f'
   }

   // A picture
   private readonly solid:Item[]=[]
   private readonly clearThings:Item[]=[]
   private gather(o:T.Object3D,camera:T.Camera,group:number,over:T.Material|null,view:View|undefined,world:World|undefined){
      if(!o.visible)return
      wake(o)
      group=this.visit(o,camera,group,over,view,world)
      const {children}=o
      for(let i=0;i<children.length;i++)this.gather(children[i],camera,group,over,view,world)
   }
   /** One thing, without what hangs on it. The answer is the group its children belong to. */
   private visit(o:T.Object3D,camera:T.Camera,group:number,over:T.Material|null,view:View|undefined,world:World|undefined):number{
      if(o.layers.test(camera.layers)){
         if((o as T.Group).isGroup)group=o.renderOrder
         else if((o as T.Mesh).isMesh||(o as unknown as T.Line).isLine||(o as unknown as T.Points).isPoints){
            const mesh=o as T.Mesh,hands=view&&this.hands,g=hands?hands.shape(mesh):mesh.geometry,own=(view?.dress?view.dress(mesh):mesh.material) as T.Material
            if(world&&!group&&own.visible&&world.take(mesh,own))0
            else if(hands&&own.visible&&hands.many(mesh))for(const pick of hands.pick(mesh as T.InstancedMesh)){
               const m=(over&&own.allowOverride!==false?over:own) as T.ShaderMaterial
               ;(own.transparent?this.clearThings:this.solid).push({o:mesh,g:pick.g,m,order:o.renderOrder,group,z:0,pick} as Item)
            }
            else if((!o.frustumCulled||frustum.intersectsObject(o))&&own.visible&&!(view&&away(mesh,view))){
               const ball=(mesh as unknown as T.InstancedMesh).boundingSphere
               if(ball===undefined){if(!g.boundingSphere)g.computeBoundingSphere();const c=g.boundingSphere!.center;spot.set(c.x,c.y,c.z,1)}
               else{if(ball===null)(mesh as unknown as T.InstancedMesh).computeBoundingSphere();const c=(mesh as unknown as T.InstancedMesh).boundingSphere!.center;spot.set(c.x,c.y,c.z,1)}
               spot.applyMatrix4(o.matrixWorld).applyMatrix4(toScreen)
               const cut=hands?.cut(mesh)
               const m=(over&&own.allowOverride!==false?over:own) as T.ShaderMaterial
               if(!cut||cut.spans.length)(own.transparent?this.clearThings:this.solid).push({o:mesh,g,m,order:o.renderOrder,group,z:spot.z,cut} as Item)
            }
         }
      }
      return group
   }
   /** Everything a thing needs has to be on the card before a pass begins: false if there is nothing of it to be seen. */
   private ready(i:Item){
      const {o,g,m}=i,many=(o as unknown as T.InstancedMesh).isInstancedMesh,index=i.cut?.index??g.index
      this.who=o
      const count=i.pick?i.pick.count:many?(o as unknown as T.InstancedMesh).count:(g as T.InstancedBufferGeometry).isInstancedBufferGeometry?(g as T.InstancedBufferGeometry).instanceCount:1
      const whole=index?index.count:g.attributes.position?.count??0,first=Math.max(0,g.drawRange.start),length=Math.min(whole,g.drawRange.start+g.drawRange.count)-first
      if(!(length>0)||!(count>0))return false
      const k=this.known(o,g,m),{use}=k
      i.kept=k;i.use=use;i.first=first;i.length=length
      let most=Infinity
      const page=this.pages.of(g)
      if(page){
         i.base=page.base
         i.buffers=k.buffers??=use.program.corners.map(c=>page.by[c.name])
      }else{
         i.buffers=[];i.base=0
         for(const c of use.program.corners){
            const a=g.attributes[c.name] as Attribute,copy=this.attribute(a)
            copy.used=this.roll;i.buffers.push(copy)
            if(c.each)most=Math.min(most,a.count)
         }
      }
      i.count=Number.isFinite(count)?Math.min(count,most):most
      if(index){
         const l=this.pages.list(index)
         if(l){i.index=l.copy;i.first+=l.first}else{i.index=this.indices(index);i.index.used=this.roll}
         i.lead=i.first-first;i.wide=!(index.array instanceof Uint16Array)
      }else{i.index=undefined;i.lead=i.base;i.first+=i.base}
      i.seats=i.pick?this.field(o as unknown as T.InstancedMesh):many?this.seats(o as unknown as T.InstancedMesh):this.noSeats
      const turned=o.matrixWorld.determinant()<0,shape=shapeOf(o),early=this.twice&&!m.transparent&&i.order>=0&&i.group>=0&&shape==='triangle-list'&&o.onBeforeRender===none&&twofold(use.program,m)
      i.deep=early?this.pipe(use,m,turned,i.sheet,shape,'deep'):undefined
      i.pipe=this.pipe(use,m,turned,i.sheet,shape,early?'over':'')
      return true
   }
   private lens(camera:T.Camera){
      const {common}=this.press,size=Math.ceil(common.size/16)*16
      if(this.common.size<size){const m=memory(new ArrayBuffer(size));m.f.set(this.common.m.f);this.common={m,roll:0,at:0,size};this.commonGroup=undefined}
      const c=this.common
      let changed=false
      const at=camera.matrixWorld.elements
      for(const f of common.fields){
         const v=f.name==='projectionMatrix'?camera.projectionMatrix:f.name==='viewMatrix'?camera.matrixWorldInverse:f.name==='cameraPosition'?eye.set(at[12],at[13],at[14]):f.name==='isOrthographic'?(camera as T.OrthographicCamera).isOrthographicCamera===true:this.u[f.name]?.value
         if(f.write(v,f.at/4,c.m))changed=true
      }
      if(changed||c.roll!==this.roll){c.at=this.strip.take(size);this.strip.m.f.set(c.m.f,c.at/4);c.roll=this.roll}
      this.commonGroup??=this.device.createBindGroup({layout:this.press.commonLayout,entries:[{binding:0,resource:{buffer:this.strip.buffer,size}}]})
   }
   /** `only`: whoever knows already what can be in the picture saves the way through the whole scene. */
   render(scene:T.Object3D,camera:T.Camera,only?:readonly T.Mesh[]){
      if(scene.matrixWorldAutoUpdate){scene.updateMatrixWorld();this.moment++}
      if(camera.parent===null&&camera.matrixWorldAutoUpdate)camera.updateMatrixWorld()
      const {solid,clearThings}=this,world=scene as T.Scene
      if(world.isScene)world.onBeforeRender(this as never,world,camera,undefined as never,undefined as never,undefined as never)
      toScreen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      frustum.setFromProjectionMatrix(toScreen);standing.setFromMatrixPosition(camera.matrixWorld)
      solid.length=clearThings.length=0;this.turn++
      const view=camera.userData.view as View|undefined,land=view&&world.isScene&&!byHand&&!world.overrideMaterial&&!this.jobs?this.worldOf(world):undefined
      let sheet=this.sheet(this.target)
      land?.begin(view!,`${sheet.key} ${camera.layers.mask} ${view!.clip} ${view!.dress?1:0}`,camera,frustum)
      if(view)this.hands?.begin(view,camera,frustum)
      if(this.hands&&view&&world.isScene&&!this.laid.has(scene)){
         this.laid.add(scene);const list:T.Mesh[]=[]
         scene.traverse(o=>{if((o as T.Mesh).isMesh)list.push(o as T.Mesh)});this.bind(list)
      }
      const over=world.isScene?world.overrideMaterial:null
      if(only){for(const o of only)if(shown(o,scene))this.visit(o,camera,0,over,view,land)}
      else this.gather(scene,camera,0,over,view,land)
      solid.sort((a,b)=>a.group-b.group||a.order-b.order||a.m.id-b.m.id||a.z-b.z||a.o.id-b.o.id)
      clearThings.sort((a,b)=>a.group-b.group||a.order-b.order||b.z-a.z||a.o.id-b.o.id)
      const all=[...solid,...clearThings],followed=this.target!==null&&this.target===this.followed
      // `userData.into`: from this thing on everything goes into another picture, which is wiped first.
      for(const i of all){const {into}=i.o.userData as {into?:T.RenderTarget};if(into)sheet=this.sheet(into);i.sheet=sheet}
      if(this.jobs){for(const i of all){this.order(i.o,i.g,i.m,i.sheet);if(followed&&(i.o as unknown as T.SkinnedMesh).isSkinnedMesh)this.stepper(i.o,this.known(i.o,i.g,i.m).use,i.m,i.sheet.depth!)}return}
      if(this.strip.left<all.length*640+(1<<20))this.flush()
      this.twice=followed
      // First whatever has to be brought to the card. If one of these things was already used in this roll, the roll goes off before it changes.
      const seen=all.filter(i=>this.ready(i))
      if(this.hands&&this.chosen!.left<this.hands.total*4+4096)this.flush()
      this.lens(camera)
      const still=land?.choose(this.sheet(this.target),this.twice,(to,at)=>{this.lens(camera);this.bring(this.common.m.f,to,at)})
      if(this.common.roll!==this.roll)this.lens(camera)
      const twice=this.twice
      if(twice){
         // First how far away everything is that is solid. Then nothing is painted that is behind something else.
         this.close()
         const pass=this.encoder().beginRenderPass({label:'deep',colorAttachments:[],depthStencilAttachment:{view:pageOf(this.depthOf(this.target!)),depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:1},timestampWrites:this.clock?.writes('deep')})
         if(still)land!.deepen(pass)
         this.draw(seen.filter(i=>i.deep),world,camera,pass);pass.end();this.twice=false
         if(still)land!.keep(this.depthOf(this.target!))
         this.between?.()
      }
      this.open(this.autoClear,undefined,undefined,twice)
      this.info.render.frame++
      if(still){
         // Whatever wants to come first does. What stands still is all of the same rank, and comes before what moves.
         let n=0;while(n<seen.length&&!seen[n].m.transparent&&(seen[n].group||seen[n].order)<0)n++
         if(n)this.draw(seen.slice(0,n),world,camera)
         land!.draw(this.open(false))
         this.draw(n?seen.slice(n):seen,world,camera)
      }else this.draw(seen,world,camera)
      this.follow(seen,followed)
      if(world.isScene)world.onAfterRender(this as never,world,camera,undefined as never,undefined as never,undefined as never)
   }
   private twice=false
   /** What wants to know how far away everything is before any of it has its colour. */
   between?:()=>void
   // What stands still
   private readonly worlds=new WeakMap<T.Scene,World>()
   private landed?:World
   /** Whatever stands still in one of them. */
   readonly settled=new WeakSet<T.Object3D>()
   worldOf(scene:T.Scene){
      let w=this.worlds.get(scene)
      if(!w){this.flush();scene.updateMatrixWorld();this.worlds.set(scene,w=new World(this,scene))}
      return this.landed=w
   }
   seatsOf(places:GPUBuffer,seats:GPUBuffer,tints:GPUBuffer){
      return this.device.createBindGroup({layout:this.press.drawLayout,entries:[{binding:0,resource:{buffer:places,size:160}},{binding:1,resource:{buffer:seats}},{binding:2,resource:{buffer:tints}},{binding:3,resource:{buffer:this.bones.buffer}}]})
   }
   stageGroup(buffer:GPUBuffer){return this.device.createBindGroup({layout:this.press.commonLayout,entries:[{binding:0,resource:{buffer,size:8192}}]})}
   /** Brings values to where they last, in line with everything else in this roll. */
   bring(v:Float32Array|Uint32Array,to:GPUBuffer,at:number){
      this.close()
      if(this.strip.left<v.byteLength+65536)this.flush()
      const from=this.strip.take(v.byteLength),{m}=this.strip
      if(v instanceof Uint32Array)m.u.set(v,from/4);else m.f.set(v,from/4)
      this.encoder().copyBufferToBuffer(this.strip.buffer,from,to,at,v.byteLength)
   }
   /** For whoever has orders of his own that need no pass. */
   free(){this.close();return this.encoder()}
   get shown(){return this.context.getCurrentTexture()}
   compute(label:string){this.close();return this.encoder().beginComputePass({label,timestampWrites:this.clock?.writes(label)})}
   private lastingAt=0
   private lasting?:GPUBuffer
   /** One thing for a bundle, with everything that has to be there for it. */
   part(o:T.Mesh,g:T.BufferGeometry,m:T.ShaderMaterial,turned:boolean,sheet:Sheet,twice:boolean){
      this.who=o
      const {use:u}=this.known(o,g,m),{maps}=u.program,deep=twice&&twofold(u.program,m)?this.pipe(u,m,turned,sheet,'triangle-list','deep'):undefined
      const pipe=this.pipe(u,m,turned,sheet,'triangle-list',deep?'over':'')
      this.lasting??=this.device.createBuffer({label:'lasting',size:1<<23,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
      let l=u.lasting
      const textures=maps.map(({name})=>{const t=m.uniforms?.[name]?.value as T.Texture|null|undefined;return t?onCard(t).texture:undefined})
      if(!l||l.textures.some((t,i)=>t!==textures[i])){
         const size=u.last?.f.byteLength??0,step=this.device.limits.minUniformBufferOffsetAlignment
         let at=l?.at
         if(at===undefined){at=this.lastingAt;this.lastingAt=Math.ceil((at+size)/step)*step;if(this.lastingAt>1<<23)throw Error('More paints than there is room for')}
         l=u.lasting={at,last:l?.last,textures,group:this.stuffOf(m,u,this.lasting),m}
      }
      if(u.last){const first=!l.last;l.last??=memory(new ArrayBuffer(u.last.f.byteLength));if(this.values_(m,u,l.last)||first)this.bring(l.last.f,this.lasting,l.at)}
      const {corners,list}=this.pages.fixed(g),buffers=u.program.corners.map(c=>(corners?corners.by[c.name]:this.attribute(g.attributes[c.name] as Attribute)).buffer)
      return {pipe,deep,use:u,group:l.group,at:u.last?[l.at]:[],buffers,index:()=>(list?list.copy:this.indices(g.index!)).buffer,wide:!(g.index!.array instanceof Uint16Array)}
   }
   /** Brings the values of these paints up to date. False if one of them has other stuff now than when it was put into this
    * bundle: another bundle with the same paint may have been the first to notice, so each knows what it has seen itself. */
   current(uses:ReadonlyMap<unknown,GPUBindGroup>){
      for(const [use,group] of uses as ReadonlyMap<Use,GPUBindGroup>){
         const u=use,l=u.lasting!,{m}=l,{maps}=u.program
         if(m.version!==u.version||l.group!==group)return false
         for(let i=0;i<maps.length;i++){const t=m.uniforms?.[maps[i].name]?.value as T.Texture|null|undefined;if((t?onCard(t).texture:undefined)!==l.textures[i])return false}
         if(l.last&&this.values_(m,u,l.last))this.bring(l.last.f,this.lasting!,l.at)
      }
      return true
   }
   private values_(m:T.ShaderMaterial,u:Use,to:Memory){
      let changed=false
      const given=m.uniforms
      if(given)for(const f of u.own){const v=given[f.name];if(v&&f.write(v.value,f.at/4,to))changed=true}
      else for(const f of u.own){const b=m as unknown as T.MeshBasicMaterial;if(f.write(f.name==='diffuse'?b.color:b.opacity,f.at/4,to))changed=true}
      return changed
   }

   // Whatever moves by itself is painted once more over the finished picture, and says how far each of its points has come
   // since the one before. Everything else has only moved because the lens did, and that needs no telling.
   /** The picture whose things are followed. With `userData.follow` that goes for a thing in any picture. */
   followed?:T.RenderTarget
   private readonly movers:Item[]=[]
   pictures=0
   /** Nothing in the scene moves between two passes of one moment. Off it goes to the card, and the next one begins. */
   moment=0
   private stageNow=new Float32Array(apart/4);private stageWas=new Float32Array(apart/4)
   private stepGroup?:GPUBindGroup
   private follow(seen:readonly Item[],whole:boolean){
      const n=this.pictures
      if(whole)this.stageNow.set(this.common.m.f)
      for(const i of seen){
         // Of what is see-through, or painted into another picture, only what asks for it.
         if(!i.o.userData.follow&&(!whole||i.m.transparent))continue
         const {kept:k,o}=i,e=o.matrixWorld.elements
         if((o as unknown as T.SkinnedMesh).isSkinnedMesh){this.movers.push(i);continue}
         const b=k.before
         if(!b||k.seen<n-1){
            // Did it stand still among the others until now?
            const was=this.landed?.was(o)
            if(was){(k.before??=new Float32Array(16)).set(was);k.seen=n-1}
            else if(!b){k.before=Float32Array.from(e);k.seen=n;continue}
         }
         let same=true
         for(let j=0,b=k.before!;j<16;j++)if(Math.abs(b[j]-e[j])>1e-6){same=false;break}
         if(same)k.seen=n
         else this.movers.push(i)
      }
   }
   private stepper(o:T.Mesh,u:Use,m:T.ShaderMaterial,depth:GPUTextureFormat){
      const p=u.program,key=`step ${depth}${m.side}${+(o.matrixWorld.determinant()<0)}${m.polygonOffset?m.polygonOffsetFactor+','+m.polygonOffsetUnits:''}`,there=p.pipelines.get(key)
      if(there)return there
      let w=p.waiting.get(key)
      if(!w)p.waiting.set(key,w=this.later(p,key,stepping(p,m,o.matrixWorld.determinant()<0,depth),o.name+' step'))
      this.jobs?.add(w)
      return undefined
   }
   /** Paints those steps: from where a point stands now to where it stood, both without the shaking of the lens (`now`, `was`).
    * Where nothing has moved by itself there stands `9`. */
   steps(into:T.RenderTarget,now:T.Vector2|T.Vector4,was:T.Vector2|T.Vector4){
      const raw=this.followed!,n=this.pictures++
      if(this.jobs){this.movers.length=0;return}
      if(this.common.size>apart)throw Error('The values of the stage have outgrown their place')
      const {strip,bones,movers}=this
      if(strip.left<movers.length*1024+apart*2+65536)this.flush()
      this.close()
      const at=strip.take(apart*2);strip.m.f.set(this.stageNow,at/4);strip.m.f.set(this.stageWas,(at+apart)/4)
      this.stepGroup??=this.device.createBindGroup({layout:this.press.commonLayout,entries:[{binding:0,resource:{buffer:strip.buffer,size:apart*2}}]})
      const depth=onCard(raw.depthTexture!)
      const pass=this.encoder().beginRenderPass({label:'steps',colorAttachments:[{view:pageOf(into.texture),loadOp:'clear',storeOp:'store',clearValue:[9,9,0,0]}],depthStencilAttachment:{view:pageOf(raw.depthTexture!),depthReadOnly:true},timestampWrites:this.clock?.writes('steps')})
      pass.setBindGroup(0,this.stepGroup,[at])
      for(const i of movers){
         const {o,m,use,kept:k}=i,e=o.matrixWorld.elements,skinned=(o as unknown as T.SkinnedMesh).isSkinnedMesh,fresh=k.seen!==n-1||!k.before,pipe=this.stepper(o,use,m,depth.format)
         let limbs=0,before=0
         if(skinned){
            const count=(o as unknown as T.SkinnedMesh).skeleton.bones.length*16
            limbs=before=this.limbs(o as unknown as T.SkinnedMesh)
            const here=bones.m.f.subarray(limbs*16,limbs*16+count)
            if(!fresh&&k.limbs){before=bones.take(count*4)/64;bones.m.f.set(k.limbs,before*16)}
            ;(k.limbs??=new Float32Array(count)).set(here)
         }
         if(pipe&&!fresh&&!this.refused.has(pipe)){
            this.write_(m,use);this.paints(m,use)
            pass.setPipeline(pipe);pass.setBindGroup(1,use.group!,use.last?[use.at]:[])
            const {f,u,i:whole}=strip.m,a=strip.take(160),w=a/4,b=k.before!
            for(let j=0;j<16;j++){f[w+j]=e[j];f[w+20+j]=b[j]}
            u[w+16]=u[w+36]=0;whole[w+17]=limbs;whole[w+37]=before
            f[w+18]=now.x;f[w+19]=now.y;f[w+38]=was.x;f[w+39]=was.y
            pass.setBindGroup(2,i.seats,[a])
            i.buffers.forEach((c,j)=>pass.setVertexBuffer(j,c.buffer))
            if(i.index){pass.setIndexBuffer(i.index.buffer,i.wide?'uint32':'uint16');pass.drawIndexed(i.length,i.count,i.first,i.base)}
            else pass.draw(i.length,i.count,i.first)
            this.info.render.calls++
         }
         k.before??=new Float32Array(16);k.before.set(e);k.seen=n
      }
      pass.end();movers.length=0
      ;[this.stageNow,this.stageWas]=[this.stageWas,this.stageNow]
   }
   private queries?:GPUQuerySet
   private asking=false
   /** Draws a thing once into each of these parts of the picture, and answers some time later how many of its points were seen there. */
   async count(o:T.Mesh,camera:T.Camera,parts:readonly number[][]){
      const {device}=this,n=parts.length,size=8*n
      if(this.jobs){this.order(o,o.geometry,o.material as T.ShaderMaterial,this.sheet(this.target));return new BigUint64Array(n).fill(1n)}
      if(!this.queries||this.queries.count<n)this.queries=device.createQuerySet({type:'occlusion',count:n})
      const queries=this.queries,solved=device.createBuffer({size,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC}),out=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
      const item={o,g:o.geometry,m:o.material as T.ShaderMaterial,sheet:this.sheet(this.target)} as Item
      this.turn++
      if(!this.ready(item))return new BigUint64Array(n)
      this.close();this.lens(camera)
      const pass=this.open(false,queries);this.asking=true
      parts.forEach(([x,y,w,h],i)=>{pass.setScissorRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));pass.beginOcclusionQuery(i);this.draw([item],o as unknown as T.Scene,camera);pass.endOcclusionQuery()})
      this.asking=false;this.close()
      const e=this.encoder()
      e.resolveQuerySet(queries,0,n,solved,0);e.copyBufferToBuffer(solved,0,out,0,size)
      await new Promise<void>(done=>this.then(done))
      await out.mapAsync(GPUMapMode.READ)
      const counts=new BigUint64Array(out.getMappedRange().slice(0))
      out.destroy();solved.destroy()
      return counts
   }
   private draw(list:Item[],scene:T.Scene,camera:T.Camera,deep?:GPURenderPassEncoder){
      let pass:GPURenderPassEncoder|undefined,pipe:GPURenderPipeline|undefined,use:Use|undefined,buffers:Copy[]=[],index:Copy|undefined,at=-1
      const {render}=this.info,{strip}=this
      for(const i of list){
         const {o,g,m}=i
         if(this.refused.has(i.pipe)||i.deep&&this.refused.has(i.deep))continue
         if(o.onBeforeRender!==none)o.onBeforeRender(this as never,scene,camera,g,m,null as never)
         if(o.userData.into){this.target=o.userData.into as T.RenderTarget;this.open(true)}
         if(this.clock?.apart&&!this.asking&&!deep)this.close()
         const now=deep??this.open(false,undefined,this.clock?.apart?`${this.target?`${this.target.width}x${this.target.height}`:'screen'}|${i.length},${i.count},${i.first} ${o.name}`:undefined)
         if(now!==pass){pass=now;pipe=use=index=undefined;buffers=[];at=-1;pass.setBindGroup(0,this.commonGroup!,[this.common.at])}
         const wanted=deep?i.deep!:i.pipe
         if(pipe!==wanted)pass.setPipeline(pipe=wanted)
         this.write_(m,i.use)
         if(use!==i.use||at!==i.use.at){this.paints(m,i.use);use=i.use;at=use.at;pass.setBindGroup(1,use.group!,use.last?[at]:[])}
         const {f,u,i:n}=strip.m,k=strip.take(80),e=o.matrixWorld.elements,w=k/4
         for(let j=0;j<16;j++)f[w+j]=e[j]
         u[w+16]=i.pick?this.lay_(i.pick,this.fields.get(o)?.base??0):0;n[w+17]=(o as unknown as T.SkinnedMesh).isSkinnedMesh?this.limbs(o as unknown as T.SkinnedMesh):0
         pass.setBindGroup(2,i.seats,[k])
         for(let j=0;j<i.buffers.length;j++)if(buffers[j]!==i.buffers[j])pass.setVertexBuffer(j,(buffers[j]=i.buffers[j]).buffer)
         if(i.index){
            if(index!==i.index)pass.setIndexBuffer((index=i.index).buffer,i.wide?'uint32':'uint16')
            const spans=i.cut?.spans
            if(spans)for(let j=0;j<spans.length;j+=2){pass.drawIndexed(spans[j+1],1,spans[j]+i.lead,i.base);render.calls++;render.triangles+=spans[j+1]/3}
            else{pass.drawIndexed(i.length,i.count,i.first,i.base);render.calls++;render.triangles+=i.length/3*i.count}
         }else{pass.draw(i.length,i.count,i.first);render.calls++;render.triangles+=i.length/3*i.count}
         if(o.onAfterRender!==noneAfter)o.onAfterRender(this as never,scene,camera,g,m,null as never)
      }
   }
   /** Those that were chosen, once in every roll: where they begin. */
   private lay_(p:Pick,base:number){
      if(p.roll===this.roll)return p.at
      const list=this.chosen!,at=list.take(p.count*4)/4
      const {u}=list.m,{picks}=this.hands!;for(let k=0;k<p.count;k++)u[at+k]=picks[p.from+k]+base
      p.at=(at|1<<31)>>>0;p.roll=this.roll;return p.at
   }
   /** For whoever draws by himself in this roll: room for his values, and the buffer they lie in. */
   lay(v:Float32Array){
      if(this.strip.left<v.byteLength+65536)this.flush()
      const at=this.strip.take(v.byteLength);this.strip.m.f.set(v,at/4);return at
   }
   get values(){return this.strip.buffer}
   /** Nothing is drawn just now: whatever has to be there first is put in here. */
   get rehearsing(){return this.jobs}
   // Making a paint takes the card longer than a whole picture. Asked for one by one it holds everything up, asked for
   // all at once they are made side by side.
   private jobs?:Set<Promise<unknown>>
   private order(o:T.Mesh,g:T.BufferGeometry,m:T.ShaderMaterial,sheet:Sheet,jobs=this.jobs!){
      if(!g.attributes.position)return
      const {program:p}=this.known(o,g,m).use,turned=o.matrixWorld.determinant()<0,shape=shapeOf(o)
      for(const way of sheet.depth&&sheet.colours.length&&!m.transparent&&o.renderOrder>=0&&o.onBeforeRender===none&&twofold(p,m)?['deep','over'] as const:[''] as const){
         const key=way+sheet.key+shape+lookOf(m,turned)
         if(p.pipelines.has(key))continue
         let w=p.waiting.get(key)
         if(!w)p.waiting.set(key,w=this.later(p,key,pipeline(p,m,turned,way==='deep'?bare(sheet):sheet,shape,way),o.name+' '+way))
         jobs.add(w)
      }
   }
   /** Goes through a picture without painting it: every paint it would have used is ordered, and all of them are there when this is done. */
   rehearse(draw:()=>void){
      const jobs=this.jobs=new Set()
      try{draw()}finally{this.jobs=undefined}
      return Promise.all(jobs)
   }
   /** Makes ready whatever these things may need in such a picture, whether one sees them or not. All paints they wear, or
    * may change to (`userData.paints`), at once; then their shapes and textures, for so many milliseconds at a time. */
   /** A place in the pages for the shapes of all these, and for what their near and far kinds look like. */
   private bind(list:readonly T.Mesh[]){
      // Of a large mesh in tiles, and of what the World holds, the list as it was is never asked for.
      const lists=list.flatMap(o=>[this.hands?.tiles(o)?.index??(this.settled.has(o)&&!(o as unknown as T.InstancedMesh).isInstancedMesh?undefined:o.geometry.index),...others(o).map(g=>g.index)])
      this.pages.lay(list.flatMap(o=>[o.geometry,...others(o)]),lists.filter(a=>a!=null))
      const {hands}=this;if(hands)this.plant((list as unknown as readonly T.InstancedMesh[]).filter(o=>hands.many(o)&&o.count>0))
   }
   private readonly laid=new WeakSet<T.Object3D>()
   async prepare(list:readonly T.Mesh[],into:T.RenderTarget,slice:()=>number){
      const sheet=this.sheet(into),jobs=new Set<Promise<unknown>>(),paints=(o:T.Mesh)=>new Set([o.material,o.userData.paints??[]].flat() as T.ShaderMaterial[])
      for(const o of list)for(const m of paints(o))if(m.visible)this.order(o,o.geometry,m,sheet,jobs)
      await Promise.all(jobs)
      this.bind(list)
      const bring=(g:T.BufferGeometry)=>{if(!this.pages.of(g))for(const a of Object.values(g.attributes))this.attribute(a as Attribute)},order=(a:T.BufferAttribute)=>{if(!this.pages.list(a))this.indices(a)}
      let t=performance.now()
      for(const o of list){
         const {geometry:g}=o
         // Of what stands still the World has the corners in its own order.
         const cut=this.hands?.tiles(o)
         if(cut)order(cut.index)
         if(g.index&&!cut&&!(this.settled.has(o)&&!(o as unknown as T.InstancedMesh).isInstancedMesh))order(g.index)
         bring(g)
         if(this.hands)for(const x of others(o))if(x.index){order(x.index);bring(x)}
         if((o as unknown as T.InstancedMesh).isInstancedMesh&&!this.settled.has(o)&&!this.fields.has(o))this.seats(o as unknown as T.InstancedMesh)
         for(const m of paints(o))for(const {value} of Object.values(m.uniforms??{}))if((value as T.Texture|null)?.isTexture&&!(value as T.Texture).isRenderTargetTexture)onCard(value as T.Texture)
         if(performance.now()-t<slice())continue
         await new Promise(done=>setTimeout(done));t=performance.now()
      }
   }
   dispose(){this.beat=undefined;this.flush();this.context.unconfigure()}
}
