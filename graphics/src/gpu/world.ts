import * as T from 'three'
import {card} from './device'
import {cellsOf,clusters,most,packFaces,turn} from './clusters'
import {Behind,hidden} from './behind'
import type {Painter} from './painter'
import type {Sheet} from './programs'

// Everything on an island that stands still, chosen and laid out by the card itself. Script says once what there is; from
// then on it only says from where one looks, and what of it is there at all just now.
//
//   test     every cluster of a mesh and every one of many plants: in the picture, near enough, large enough, and not
//            behind something else (behind.ts)?
//   reduce, top   how many of them come before: that gives everything a place, in the order it always had
//   list, sow     the clusters that are left, one after another; the plants that are left, moved to the front
//   orders   what to draw of each thing
//   spread   the corners of the clusters that are left, into one long list
//
// Cache the bindings and draw order for each view. Encode indirect draws on the pass itself so that the GPU reads
// this pass's orders and indices together. Replaying a bundle on WebKit could pair old orders with new indices.

/** What a picture is looked at from, and what is left out of it. Goes along with the lens, as `userData.view`. */
export interface View{
   /** Above (1) or below (-1) the water, or everything (0). */
   clip:number
   /** Some of the land has got up so many metres: whatever lies that much too low is still looked for. */
   raised:number
   /** Smaller than this, the square of radius over distance, and a thing shows its simple shape. Nought for the sun, who looks at everything from everywhere. */
   threshold:number
   /** The sun, over the whole island: simple shapes will do. */
   wide:boolean
   /** What things wear in this picture, if it is not their own. */
   dress?:(o:T.Mesh)=>T.Material
}
/** What `userData.cells` says: in cells how wide, and how far a corner may stray from where it was built. */
export interface Cells{width:number;margin:number}

const block=64,group=256
interface Thing{
   o:T.Mesh;g:T.BufferGeometry;many:boolean
   /** Nearest and farthest it is shown from, and from where that is measured. */
   from:number;to:number;box?:T.Box3
   /** 0 it has one shape, 1 this is the one for near, 2 the one for far away. */
   shape:0|1|2
   length:number;seat:number;blocks:number;firstBlock:number;id:number
}
interface Seat{
   things:Thing[];matrix:Float64Array;versions:number;count:number;turned:boolean;at:number
   // As exact as three.js has it: rounded to what the card gets, nearly nothing would ever be where it was.
   /** How long it has stood where it is now, if that is not where it was entered. */
   rest:number;last:Float64Array;swaps:number;worn?:T.Material;seen:number;checked:number
   range?:{from:number;shape:Float32Array}
}
type DrawList=(pass:GPURenderPassEncoder)=>void
/** One kind of picture: which things are painted into it, in what, and the orders for that. */
interface Roster{at:number;modes:Uint32Array;sent:boolean;parts:Map<Thing,T.Material>;colour?:DrawList;deep?:DrawList;uses:Map<unknown,GPUBindGroup>;refusals:number}

const common=/*wgsl*/`
struct View{planes:array<vec4f,6>,eye:vec4f,how:vec4f,at:vec4u,was:mat4x4f,veil:vec4f,sizes:array<vec4u,4>}
struct Block{first:u32,count:u32,thing:u32,many:u32}
struct Thing{seat:u32,many:u32,length:u32,block:u32,next:u32,lod:f32,range:f32,base:u32,start:u32}
struct Cluster{mid:vec3f,first:u32,half:vec3f,count:u32}
@group(0) @binding(0) var<uniform> V:View;
`
const eachBlock='@compute @workgroup_size(64) fn main(@builtin(workgroup_id) w:vec3u,@builtin(local_invocation_index) i:u32)'

class Step{
   readonly pipe:GPUComputePipeline
   readonly group:GPUBindGroup
   constructor(readonly label:string,view:GPUBindGroupLayout,stuff:Record<string,[ty:string,buffer:GPUBuffer]>,code:string){
      const {device}=card!,names=Object.keys(stuff)
      const layout=device.createBindGroupLayout({label,entries:names.map((n,binding)=>({binding,visibility:GPUShaderStage.COMPUTE,buffer:{type:stuff[n][0].startsWith('rw ')?'storage' as const:'read-only-storage' as const}}))})
      const head=names.map((n,i)=>{const [ty]=stuff[n],rw=ty.startsWith('rw ');return `@group(1) @binding(${i}) var<storage,${rw?'read_write':'read'}> ${n}:${rw?ty.slice(3):ty};`}).join('\n')
      const module=device.createShaderModule({label,code:common+head+'\n'+code})
      this.pipe=device.createComputePipeline({label,layout:device.createPipelineLayout({bindGroupLayouts:[view,layout]}),compute:{module,entryPoint:'main'}})
      this.group=device.createBindGroup({label,layout,entries:names.map((n,binding)=>({binding,resource:{buffer:stuff[n][1]}}))})
   }
   in(pass:GPUComputePassEncoder){pass.setPipeline(this.pipe);pass.setBindGroup(1,this.group);return pass}
}

const same=(a:ArrayLike<number>,b:ArrayLike<number>)=>{for(let i=0;i<16;i++)if(a[i]!==b[i])return false;return true}
const versionsOf=(g:T.BufferGeometry,o:T.Mesh)=>{
   let n=g.index!.version+g.drawRange.start
   for(const k in g.attributes){const a=g.attributes[k];n+=(a as T.BufferAttribute).version??(a as T.InterleavedBufferAttribute).data.version}
   const m=o as T.InstancedMesh
   if(m.isInstancedMesh)n+=m.instanceMatrix.version+(m.instanceColor?.version??0)
   return n
}

export class World{
   private readonly seats=new Map<T.Object3D,Seat>()
   readonly things:Thing[]=[]
   private readonly rosters=new Map<string,Roster>()
   private roster?:Roster
   private view?:View
   private readonly planes=new Float32Array(72)
   private readonly behind:Behind
   private key=''
   private camera?:T.Camera
   private readonly words=new Uint32Array(this.planes.buffer)
   private readonly steps:Record<'test'|'reduce'|'top'|'list'|'sow'|'orders'|'spread',Step>
   private readonly viewGroup:GPUBindGroup
   private readonly modes:GPUBuffer
   readonly args:GPUBuffer
   private readonly plan:GPUBuffer
   private readonly pool:GPUBuffer
   private readonly places:GPUBuffer
   private readonly parts:GPUBuffer
   private readonly boxes:Float32Array
   private readonly seatGroup:GPUBindGroup
   readonly stage:GPUBuffer
   private readonly blocks:number
   private readonly plain:number
   readonly room:number
   /** For whoever wants to know what it holds. */
   readonly size:{things:number;clusters:number;plants:number;corners:number;bytes:number}

   constructor(private readonly painter:Painter,scene:T.Scene){
      const {device}=card!,plants:Seat[]=[],stills:Seat[]=[]
      this.behind=new Behind(painter)
      scene.traverse(o=>{const s=this.enter(o as T.Mesh);if(s){this.seats.set(o,s);painter.settled.add(o);(s.things[0].many?plants:stills).push(s)}})
      const shapes=[...stills,...plants].flatMap(s=>s.things.map(t=>t.g))
      painter.pages.lay(shapes,plants.flatMap(s=>s.things.map(t=>t.g.index!)));for(const g of shapes)painter.pages.renew(g)
      // Meshes first, then whatever there are many of.
      let faces=0;const cut=stills.map(s=>s.things.map(t=>{const {o,g}=t,c=clusters(g,cellsOf(o),o.matrixWorld);faces+=c.index.length;return {t,c}})).flat()
      const total=cut.reduce((n,{c})=>n+c.boxes.length/8,0),index=new Uint32Array(Math.max(1,faces+total)),box=this.boxes=new Float32Array(Math.max(8,total*8)),number=new Uint32Array(box.buffer)
      const rows:number[]=[];let k=0,words=0
      const lay=(t:Thing,first:number,count:number)=>{
         t.firstBlock=rows.length/4;t.blocks=Math.ceil(count/block)
         for(let i=0;i<count;i+=block)rows.push(first+i,Math.min(block,count-i),this.things.length,+t.many)
         this.things.push(t)
      }
      for(const {t,c} of cut){
         box.set(c.boxes,k*8)
         const n=c.boxes.length/8
         for(let i=0;i<n;i++){
            const j=(k+i)*8,at=words
            words=packFaces(index,at,c.index,number[j+3],number[j+7])
            number[j+3]=at
         }
         const s=this.seats.get(t.o)!;if(t===s.things[0])s.range={from:k,shape:c.own}
         lay(t,k,n);k+=n
      }
      this.plain=rows.length/4
      const many=plants.reduce((n,s)=>n+s.count,0),balls=new Float32Array(Math.max(4,many*4)),seats=new Float32Array(Math.max(20,many*20)),m=new T.Matrix4(),ball=new T.Sphere();let p=0,out=0
      for(const s of plants){
         const o=s.things[0].o as T.InstancedMesh,g=s.things[0].g,from=o.instanceMatrix.array,tint=o.instanceColor?.array
         if(!g.boundingSphere)g.computeBoundingSphere()
         for(let i=0;i<s.count;i++){
            const q=p+i;m.fromArray(from,i*16)
            ball.copy(g.boundingSphere!).applyMatrix4(m).applyMatrix4(o.matrixWorld)
            balls[q*4]=ball.center.x;balls[q*4+1]=ball.center.y;balls[q*4+2]=ball.center.z;balls[q*4+3]=ball.radius
            for(let j=0;j<16;j++)seats[q*20+j]=from[i*16+j]
            for(let j=0;j<3;j++)seats[q*20+16+j]=tint?tint[i*3+j]:1
         }
         for(const t of s.things){t.seat=out;out+=s.count;lay(t,p,s.count)}
         p+=s.count
      }
      this.blocks=rows.length/4
      // One more behind the last: how many there are of everything.
      rows.push(0,0,0,0)
      const {things}=this,facts=new Float32Array(Math.max(1,things.length)*9),fact=new Uint32Array(facts.buffer)
      things.forEach((t,i)=>{
         const {o}=t,b=i*9,{corners:c,list:l}=painter.pages.fixed(t.g),cutoff=o.userData.relativeRadius as number|undefined
         fact[b]=t.seat;fact[b+1]=+t.many;fact[b+2]=t.length;fact[b+3]=t.firstBlock;fact[b+4]=t.firstBlock+t.blocks
         facts[b+5]=cutoff?cutoff*cutoff:0;facts[b+6]=t.many?Math.min(1e9,(o.userData.viewDistance as number|undefined)??1e9):1e9
         fact[b+7]=c?.base??0;fact[b+8]=l?.first??0
      })
      this.room=Math.max(3,Math.min(faces,Math.max(6e6,Math.ceil(faces/2))))
      let bytes=0
      const {STORAGE,COPY_DST,INDIRECT,INDEX,UNIFORM,COPY_SRC}=GPUBufferUsage
      const made=(label:string,size:number,usage=STORAGE)=>{bytes+=size;return device.createBuffer({label,size:Math.max(16,Math.ceil(size/4)*4),usage:usage|COPY_DST})}
      const given=(label:string,data:Float32Array|Uint32Array)=>{const b=made(label,data.byteLength);device.queue.writeBuffer(b,0,data as Float32Array<ArrayBuffer>);return b}
      const groups=Math.ceil((this.blocks+1)/group)
      const face=given('faces',index.subarray(0,Math.max(1,words))),part=this.parts=given('clusters',box),around=given('balls',balls),source=given('seats',seats),rowsOf=given('blocks',Uint32Array.from(rows)),about=given('things',facts)
      const modes=this.modes=made('modes',things.length*4*64),weights=made('weights',(this.blocks+1)*block*4),sums=made('sums',(this.blocks+1+groups+1)*16),list=made('list',Math.max(1,total)*8),pool=this.pool=made('pool',this.room*4,STORAGE|INDEX)
      const seated=made('seated',Math.max(1,out)*64),tinted=made('tinted',Math.max(1,out)*12),args=this.args=made('args',things.length*20,STORAGE|INDIRECT|COPY_SRC),plan=this.plan=made('plan',16,STORAGE|INDIRECT|COPY_SRC)
      this.places=made('places',things.length*256,UNIFORM);this.stage=made('stages',64*8192,UNIFORM)
      this.size={things:things.length,clusters:total,plants:many,corners:faces,bytes}
      const view=device.createBindGroupLayout({label:'view',entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:'uniform',hasDynamicOffset:true}}]})
      this.viewGroup=device.createBindGroup({layout:view,entries:[{binding:0,resource:{buffer:painter.values,size:this.planes.byteLength}}]})
      this.seatGroup=painter.seatsOf(this.places,seated,tinted)
      things.forEach((t,i)=>this.place(t,i));this.next=new Uint32Array(things.length)
      const before=/*wgsl*/`fn before(b:u32)->vec3u{return sums[${this.blocks+1}u+(b>>8u)].xyz+sums[b].xyz;}\n`
      this.steps={
         test:new Step('test',view,{blocks:['array<Block>',rowsOf],things:['array<Thing>',about],modes:['array<u32>',modes],clusters:['array<Cluster>',part],balls:['array<vec4f>',around],weights:['rw array<u32>',weights],sums:['rw array<vec4u>',sums],veil:['array<f32>',this.behind.veil]},/*wgsl*/`
${hidden}var<workgroup> kept:atomic<u32>;var<workgroup> long:atomic<u32>;
fn plant(e:u32,t:Thing,mode:u32)->u32{
 let q=balls[e];let to=q.xyz-V.eye.xyz;let d2=dot(to,to);let r=q.w;let far=t.range*V.eye.w;
 if(V.how.x>0.&&d2>=far*far){return 0u;}
 if(V.how.y*q.y< -r&&V.how.y!=0.){return 0u;}
 for(var k=0u;k<6u;k++){if(dot(V.planes[k].xyz,q.xyz)+V.planes[k].w< -r){return 0u;}}
 if(mode>1u){
  let far_=r*r<select(V.how.x,t.lod,t.lod>0.&&V.how.x>0.)*d2;
  if(far_!=(mode==3u)){return 0u;}
 }
 if(hidden(q.xyz,vec3f(r))){return 0u;}
 return 1u;
}
fn patch_(e:u32)->u32{
 let c=clusters[e];
 if(V.how.y>0.&&c.mid.y+c.half.y<= -.06){return 0u;}
 if(V.how.y<0.&&c.mid.y-c.half.y>=.06){return 0u;}
 for(var k=0u;k<6u;k++){let p=V.planes[k];if(dot(p.xyz,c.mid)+dot(abs(p.xyz),c.half)+p.w<0.){return 0u;}}
 if(hidden(c.mid,c.half)){return 0u;}
 return c.count;
}
${eachBlock}{
 let b=blocks[w.x];var n=0u;
 if(i<b.count){let mode=modes[V.at.x+b.thing];if(mode>0u){if(b.many>0u){n=plant(b.first+i,things[b.thing],mode);}else{n=patch_(b.first+i);}}}
 weights[w.x*64u+i]=n;
 if(n>0u){atomicAdd(&kept,1u);atomicAdd(&long,n);}
 workgroupBarrier();
 if(i==0u){let a=atomicLoad(&kept);if(b.many>0u){sums[w.x]=vec4u(0u,0u,a,0u);}else{sums[w.x]=vec4u(a,atomicLoad(&long),0u,0u);}}
}`),
         reduce:new Step('reduce',view,{sums:['rw array<vec4u>',sums]},/*wgsl*/`
var<workgroup> row:array<vec3u,256>;
@compute @workgroup_size(256) fn main(@builtin(workgroup_id) w:vec3u,@builtin(local_invocation_index) i:u32){
 let b=w.x*256u+i;row[i]=select(vec3u(0u),sums[b].xyz,b<${this.blocks}u);
 workgroupBarrier();
 if(i==0u){var at=vec3u(0u);for(var k=0u;k<256u;k++){let n=row[k];row[k]=at;at+=n;}sums[${this.blocks+1}u+w.x]=vec4u(at,0u);}
 workgroupBarrier();
 if(b<=${this.blocks}u){sums[b]=vec4u(row[i],0u);}
}`),
         top:new Step('top',view,{sums:['rw array<vec4u>',sums]},/*wgsl*/`
var<workgroup> row:array<vec3u,256>;
@compute @workgroup_size(256) fn main(@builtin(local_invocation_index) i:u32){
 let on=i<${groups}u;if(on){row[i]=sums[${this.blocks+1}u+i].xyz;}
 workgroupBarrier();
 if(i==0u){var at=vec3u(0u);for(var k=0u;k<256u;k++){let n=row[k];row[k]=at;at+=n;}}
 workgroupBarrier();
 if(on){sums[${this.blocks+1}u+i]=vec4u(row[i],0u);}
}`),
         list:new Step('list',view,{blocks:['array<Block>',rowsOf],weights:['array<u32>',weights],sums:['array<vec4u>',sums],list:['rw array<vec2u>',list]},/*wgsl*/`
var<workgroup> row:array<vec2u,64>;
${before}${eachBlock}{
 let n=weights[w.x*64u+i];row[i]=vec2u(u32(n>0u),n);
 workgroupBarrier();
 if(i==0u){var at=vec2u(0u);for(var k=0u;k<64u;k++){let m=row[k];row[k]=at;at+=m;}}
 workgroupBarrier();
 if(n>0u){let at=before(w.x).xy+row[i];list[at.x]=vec2u(blocks[w.x].first+i,at.y);}
}`),
         sow:new Step('sow',view,{blocks:['array<Block>',rowsOf],things:['array<Thing>',about],weights:['array<u32>',weights],sums:['array<vec4u>',sums],balls:['array<vec4f>',around],seats:['array<vec4f>',source],seated:['rw array<mat4x4f>',seated],tinted:['rw array<f32>',tinted]},/*wgsl*/`
var<workgroup> row:array<u32,64>;
${before}@compute @workgroup_size(64) fn main(@builtin(workgroup_id) g:vec3u,@builtin(local_invocation_index) i:u32){
 let w=g.x+${this.plain}u;let n=weights[w*64u+i];row[i]=n;
 workgroupBarrier();
 if(i==0u){var at=0u;for(var k=0u;k<64u;k++){let m=row[k];row[k]=at;at+=m;}}
 workgroupBarrier();
 if(n==0u){return;}
 let b=blocks[w];let t=things[b.thing];let e=b.first+i;let to=t.seat+before(w).z-before(t.block).z+row[i];
 // Small plants shrink towards their root before they are gone. Where one stands and what colour it has stay as they are.
 let far=t.range*V.eye.w;let d=balls[e].xyz-V.eye.xyz;let f=select(1.,saturate((far*far-dot(d,d))/(.36*far*far)),V.how.x>0.);let s=f*f*(3.-2.*f);
 // Five rows for each: how it stands, and its colour.
 let m=e*5u;
 seated[to]=mat4x4f(vec4f(row_(m).xyz*s,row_(m).w*s),row_(m+1u)*s,row_(m+2u)*s,row_(m+3u));
 let c=row_(m+4u);tinted[to*3u]=c.x;tinted[to*3u+1u]=c.y;tinted[to*3u+2u]=c.z;
}
fn row_(k:u32)->vec4f{return seats[k];}`),
         orders:new Step('orders',view,{things:['array<Thing>',about],sums:['array<vec4u>',sums],orders:['rw array<u32>',args],plan:['rw array<u32>',plan]},/*wgsl*/`
${before}@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g:vec3u){
 if(g.x==0u){let n=before(${this.blocks}u).x;plan[0]=min(n,1024u);plan[1]=(n+1023u)/1024u;plan[2]=1u;plan[3]=n;}
 if(g.x>=${things.length}u){return;}
 let t=things[g.x];let a=before(t.block);let b=before(t.next);let k=g.x*5u;
 if(t.many>0u){orders[k]=t.length;orders[k+1u]=b.z-a.z;orders[k+2u]=t.start;}
 else{let low=min(a.y,${this.room}u);let n=min(b.y,${this.room}u)-low;orders[k]=n;orders[k+1u]=min(1u,n);orders[k+2u]=low;}
 orders[k+3u]=t.base;orders[k+4u]=0u;
}`),
         spread:new Step('spread',view,{list:['array<vec2u>',list],clusters:['array<Cluster>',part],faces:['array<u32>',face],plan:['array<u32>',plan],pool:['rw array<u32>',pool]},/*wgsl*/`
@compute @workgroup_size(${most}) fn main(@builtin(workgroup_id) w:vec3u,@builtin(local_invocation_index) i:u32){
 let k=w.y*1024u+w.x;if(k>=plan[3]){return;}
 let l=list[k];let c=clusters[l.x];let t=i*3u;let to=l.y+t;
 if(t>=c.count||to+3u>${this.room}u){return;}
 // Each triangle spans two packed words. Odd triangles start in the upper half of the first word.
 let base=faces[c.first];let start=c.first+1u;
 if(base==0xffffffffu){
  pool[to]=faces[start+t];pool[to+1u]=faces[start+t+1u];pool[to+2u]=faces[start+t+2u];return;
 }
 let j=start+(t>>1u);let a=faces[j];let b=faces[j+1u];let odd=(t&1u)!=0u;
 pool[to]=base+select(a&65535u,a>>16u,odd);
 pool[to+1u]=base+select(a>>16u,b&65535u,odd);
 pool[to+2u]=base+select(b&65535u,b>>16u,odd);
}`),
      }
   }
   /** What of an island can be left to the card: whatever is solid, stands still, and has nothing special about it. */
   private enter(o:T.Mesh):Seat|undefined{
      if(!o.isMesh||(o as unknown as T.SkinnedMesh).isSkinnedMesh||Array.isArray(o.material)||o.material.transparent||o.renderOrder||o.userData.loose||o.userData.moves||o.userData.into||o.userData.follow)return
      const g=o.geometry as T.BufferGeometry,{index}=g,many=(o as T.InstancedMesh).isInstancedMesh===true
      if(!index?.count||!g.attributes.position||g.drawRange.start||g.drawRange.count<index.count||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.onAfterRender!==T.Object3D.prototype.onAfterRender)return
      for(const k in g.attributes){const a=g.attributes[k];if((a as T.InterleavedBufferAttribute).isInterleavedBufferAttribute||(a as T.InstancedBufferAttribute).isInstancedBufferAttribute)return}
      if(many?!o.userData.stand:!o.frustumCulled)return
      const count=many?(o as T.InstancedMesh).count:1
      if(!count)return
      o.updateWorldMatrix(true,false)
      const things:Thing[]=[],{distant,viewDistance,viewFrom,viewBox,ranged,levels}=o.userData as {distant?:T.BufferGeometry;viewDistance?:number;viewFrom?:number;viewBox?:T.Box3;ranged?:boolean;levels?:{geometry:T.BufferGeometry;from:number}[]}
      const add=(g:T.BufferGeometry,shape:0|1|2,from=0,to=Infinity,box?:T.Box3)=>things.push({o,g,many,shape,from,to,box,length:g.index!.count,seat:0,blocks:0,firstBlock:0,id:0})
      if(many){add(g,distant?1:0);if(distant)add(distant,2)}
      else{
         if(!g.boundingBox)g.computeBoundingBox()
         const around=()=>g.boundingBox!.clone().applyMatrix4(o.matrixWorld)
         if(levels){const all=[{geometry:g,from:0},...levels],box=around();all.forEach((l,i)=>{if(l.geometry.index!.count)add(l.geometry,0,l.from,all[i+1]?.from??Infinity,box)})}
         else if(ranged&&viewDistance)add(g,0,viewFrom??0,viewDistance,viewBox??around())
         else add(g,0)
      }
      const matrix=Float64Array.from(o.matrixWorld.elements)
      return {things,matrix,last:matrix.slice(),versions:versionsOf(g,o),count,turned:o.matrixWorld.determinant()<0,rest:0,swaps:0,seen:-9,checked:-1,at:this.seats.size}
   }
   private place(t:Thing,i:number){
      const f=new Float32Array(20),u=new Uint32Array(f.buffer);f.set(this.seats.get(t.o)!.matrix);u[16]=t.seat
      card!.device.queue.writeBuffer(this.places,i*256,f)
      t.id=i
   }

   /** Who paints this picture says which kind it is, and from where he looks. */
   begin(view:View,key:string,camera:T.Camera,frustum:T.Frustum){
      let r=this.rosters.get(key)
      if(!r){
         if(this.rosters.size>=64)throw Error('More kinds of pictures than there is room for')
         this.rosters.set(key,r={at:this.rosters.size,modes:new Uint32Array(this.things.length),sent:false,parts:new Map(),uses:new Map(),refusals:0})
      }
      this.roster=r;this.view=view;this.key=key;this.camera=camera
      this.next.fill(0);this.fresh=false;this.eye.setFromMatrixPosition(camera.matrixWorld)
      const {planes,words}=this
      frustum.planes.forEach(({normal:n,constant},i)=>{planes[i*4]=n.x;planes[i*4+1]=n.y;planes[i*4+2]=n.z;planes[i*4+3]=constant+Math.max(0,n.y*view.raised)})
      planes.set([this.eye.x,this.eye.y,this.eye.z,view.clip?.736:1,view.threshold,view.clip,view.raised,0],24)
      words[32]=r.at*this.things.length
   }
   private readonly next:Uint32Array
   private fresh=false
   private readonly eye=new T.Vector3()
   /** Is this thing in good hands? Then nobody else has to see to it in this picture. */
   /** Is it still what was entered, and where it was? It is asked once in a picture, however many passes that has. */
   private stands(o:T.Mesh,s:Seat):boolean{
      const e=o.matrixWorld.elements
      if(!same(s.matrix,e)){
         // It has gone somewhere else. When it has been there for a while it is entered anew.
         if(same(s.last,e))s.rest++;else{s.rest=0;s.last.set(e)}
         if(s.rest<240||!this.move(s))return false
      }
      const g=o.geometry
      if(g!==s.things[0].g||o.userData.loose||versionsOf(g,o)!==s.versions||s.things[0].many&&(o as T.InstancedMesh).count!==s.count)return false
      s.checked=this.painter.moment;return true
   }
   take(o:T.Mesh,m:T.Material):boolean{
      const s=this.seats.get(o)
      if(!s||m.transparent)return false
      if(s.checked!==this.painter.moment&&!this.stands(o,s))return false
      const view=this.view!,r=this.roster!,sun=view.threshold===0,{userData:d}=o
      s.seen=this.painter.pictures
      if(!view.dress){if(s.worn&&s.worn!==m&&++s.swaps>6)return false;s.worn=m}
      if(view.clip&&d.noMirror)return true
      for(const t of s.things){
         let mode=1
         if(t.box&&(t.from>0||t.to<Infinity)){const away=sun?d.levels?view.wide?55:0:t.from:t.box.distanceToPoint(this.eye);if(away<t.from||away>=t.to)continue}
         else if(t.shape){const simple=sun&&d.relativeRadius&&(view.wide||d.plainShade);if(sun){if((t.shape===2)!==Boolean(simple))continue}else mode=t.shape+1}
         this.next[t.id]=mode
         if(r.parts.get(t)!==m){r.parts.set(t,m);this.fresh=true}
      }
      return true
   }
   private move(s:Seat){
      const {o}=s.things[0]
      if(s.things.length>1||s.things[0].many||!s.range)return false
      const {device}=card!,{range}=s
      this.painter.flush()
      const boxes=turn(range.shape,o.matrixWorld),to=this.boxes,{from}=range,pad=cellsOf(o)?.margin??0
      for(let i=0;i<boxes.length/8;i++)for(let j=0;j<8;j++)if(j!==3&&j!==7)to[(from+i)*8+j]=boxes[i*8+j]+(j>3?pad:0)
      device.queue.writeBuffer(this.parts,from*32,to as Float32Array<ArrayBuffer>,from*8,boxes.length)
      s.matrix.set(o.matrixWorld.elements);s.turned=o.matrixWorld.determinant()<0
      s.things.forEach(t=>{if(t.box)t.box.copy(t.g.boundingBox!).applyMatrix4(o.matrixWorld);this.place(t,t.id)})
      for(const r of this.rosters.values())r.colour=undefined
      return true
   }
   /** Where it stood while it was in here, for whoever wants to know how far it has come. */
   /** Where a thing stood in the last picture, if it was among those that stand still. */
   was(o:T.Object3D){const s=this.seats.get(o);return s&&s.seen===this.painter.pictures-1?s.matrix:undefined}
   holds(o:T.Object3D){return this.seats.has(o)}

   /** Before the pass: has everything chosen, and answers whether there is anything to draw. */
   choose(sheet:Sheet,twice:boolean,stage:(to:GPUBuffer,at:number)=>void):boolean{
      const {painter,roster:r,steps,things}=this
      if(!r||!r.parts.size)return false
      let changed=!r.sent
      for(let i=0;i<this.next.length;i++)if(r.modes[i]!==this.next[i]){changed=true;break}
      let sure=r.sent&&!this.view!.raised
      if(changed&&sure)for(const s of this.seats.values())if(s.things.some(t=>r.modes[t.id])&&!s.things.some(t=>this.next[t.id])){sure=false;break}
      this.behind.tell(this.planes,36,this.key,this.camera!,sure)
      if(changed){r.modes.set(this.next);r.sent=true;painter.bring(r.modes,this.modes,r.at*things.length*4)}
      // Update material values even if the draw list is about to change.
      const current=painter.current(r.uses)
      if(this.fresh||!r.colour||r.refusals!==painter.refusals||!current||twice!==Boolean(r.deep))this.record(r,sheet,twice)
      stage(this.stage,r.at*8192)
      const at=[painter.lay(this.planes)]
      const pass=painter.compute('choose')
      pass.setBindGroup(0,this.viewGroup,at)
      steps.test.in(pass).dispatchWorkgroups(this.blocks)
      steps.reduce.in(pass).dispatchWorkgroups(Math.ceil((this.blocks+1)/group))
      steps.top.in(pass).dispatchWorkgroups(1)
      if(this.plain)steps.list.in(pass).dispatchWorkgroups(this.plain)
      if(this.blocks>this.plain)steps.sow.in(pass).dispatchWorkgroups(this.blocks-this.plain)
      steps.orders.in(pass).dispatchWorkgroups(Math.ceil(things.length/64))
      steps.spread.in(pass).dispatchWorkgroupsIndirect(this.plan,0)
      pass.end()
      return true
   }
   private record(r:Roster,sheet:Sheet,twice:boolean){
      const list=[...r.parts].sort(([a,m],[b,n])=>m.id-n.id||a.id-b.id)
      const {painter,seatGroup,args,pool}=this
      r.uses.clear();r.refusals=painter.refusals
      // Resolve every material before asking for the stage group. Some paints add resources to it.
      const parts=list.map(([t,m])=>{
         const p=painter.part(t.o,t.g,m as T.ShaderMaterial,this.seats.get(t.o)!.turned,sheet,twice)
         const format:GPUIndexFormat=t.many&&!p.wide?'uint16':'uint32'
         return {p,id:t.id,seat:[t.id*256],index:t.many?p.index():pool,format}
      })
      const stage=painter.stageGroup(this.stage),offset=[r.at*8192]
      const prepare=(depth:boolean):DrawList=>{
         // Draw solid surfaces before cutouts in the depth pass.
         const order=depth?parts.slice().sort((a,b)=>a.p.use.program.cuts-b.p.use.program.cuts):parts
         const draws=order.filter(({p})=>{
            if(painter.refused.has(p.pipe)||depth&&(!p.deep||painter.refused.has(p.deep)))return false
            r.uses.set(p.use,p.group)
            return true
         })
         const buffers:GPUBuffer[]=[]
         return pass=>{
            let pipe:GPURenderPipeline|undefined,use:unknown,index:GPUBuffer|undefined,calls=0
            buffers.length=0
            pass.setBindGroup(0,stage,offset)
            for(const {p,id,seat,index:i,format} of draws){
               if(!r.modes[id])continue
               const now=depth?p.deep!:p.pipe
               if(now!==pipe)pass.setPipeline(pipe=now)
               if(p.use!==use){use=p.use;pass.setBindGroup(1,p.group,p.at)}
               pass.setBindGroup(2,seatGroup,seat)
               for(let j=0;j<p.buffers.length;j++)if(buffers[j]!==p.buffers[j])pass.setVertexBuffer(j,buffers[j]=p.buffers[j])
               if(i!==index)pass.setIndexBuffer(index=i,format)
               pass.drawIndexedIndirect(args,id*20)
               calls++
            }
            painter.info.render.calls+=calls
         }
      }
      r.colour=prepare(false);r.deep=twice?prepare(true):undefined
   }
   /** What is known now of how far away everything is, for the picture after this one. */
   keep(depth:T.Texture){this.behind.keep(depth,this.key,this.camera!)}
   deepen(pass:GPURenderPassEncoder){this.roster!.deep!(pass)}
   draw(pass:GPURenderPassEncoder){this.roster!.colour!(pass)}
}
