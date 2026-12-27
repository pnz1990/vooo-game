import * as T from 'three'

// The corners of everything that keeps its shape lie behind one another in a few large buffers, one for each of their
// values. To draw another thing the card then only has to be told where that begins, not where all its values lie: that
// was half of everything it was told. The pages are written once, while an island is loading, and never again, for Safari
// looks through the corners of a list anew whenever something in it may have changed.
//
// Whoever changes his shape later on, or brings along something of an unusual kind, has buffers of his own (`painter.ts`).

export interface Copy{buffer:GPUBuffer;version:number;used:number;size:number}
/** Where the corners of a shape lie: the first of them, and the buffer of each of their values. */
export interface Corners{readonly by:Readonly<Record<string,Copy>>;readonly base:number;readonly from:readonly Source[];written:boolean}
interface Source{name:string;a:T.BufferAttribute;version:number;copy:Copy}
/** Where the list of a shape lies, in which order its corners make faces. */
export interface List{readonly a:T.BufferAttribute;readonly copy:Copy;readonly first:number;version:number;written:boolean}

/** The numbers of a value as the card is to get them. */
export const numbers=(b:T.BufferAttribute):Float32Array=>b.array instanceof Float32Array?b.array:b.normalized?Float32Array.from({length:b.count*b.itemSize},(_,k)=>b.getComponent(Math.floor(k/b.itemSize),k%b.itemSize)):Float32Array.from(b.array)
/** No page is larger than this. */
const most=1<<25

const plain=(a:T.BufferAttribute|T.InterleavedBufferAttribute):a is T.BufferAttribute=>(a as T.BufferAttribute).isBufferAttribute===true&&!(a as T.InstancedBufferAttribute).isInstancedBufferAttribute&&(a as T.BufferAttribute).usage===T.StaticDrawUsage

export class Pages{
   private readonly corners=new WeakMap<T.BufferGeometry,Corners|null>()
   // Several shapes may have the same corners and only differ in their lists.
   private readonly byPlace=new WeakMap<T.BufferAttribute,Corners>()
   private readonly lists=new WeakMap<T.BufferAttribute,List>()
   constructor(private readonly device:GPUDevice){}

   /** Finds a place for all of these that have none yet. Nothing is written before it is wanted. */
   lay(shapes:Iterable<T.BufferGeometry>,orders:Iterable<T.BufferAttribute>){
      const kinds=new Map<string,{g:T.BufferGeometry;n:number}[]>(),lists:[T.BufferAttribute[],T.BufferAttribute[]]=[[],[]],seen=new Set<T.BufferAttribute>()
      const list=(a:T.BufferAttribute|null)=>{if(a&&a.count&&plain(a)&&!this.lists.has(a)&&!seen.has(a)){seen.add(a);lists[+!(a.array instanceof Uint16Array)].push(a)}}
      for(const a of orders)list(a)
      for(const g of shapes){
         if(this.corners.has(g))continue
         const at=g.attributes.position as T.BufferAttribute|undefined,all=Object.entries(g.attributes)
         if(!at||!at.count||!all.every(([,a])=>plain(a as T.BufferAttribute)&&a.count===at.count)){this.corners.set(g,null);continue}
         const kind=all.map(([n,a])=>n+a.itemSize).sort().join();let l=kinds.get(kind);if(!l)kinds.set(kind,l=[])
         this.corners.set(g,null);l.push({g,n:at.count})
      }
      const {VERTEX,INDEX,COPY_DST}=GPUBufferUsage
      const made=(label:string,size:number,usage:number):Copy=>({buffer:this.device.createBuffer({label,size:Math.ceil(size/4)*4,usage:usage|COPY_DST}),version:0,used:0,size})
      for(const l of kinds.values()){
         const names=Object.entries(l[0].g.attributes).map(([name,a])=>({name,parts:a.itemSize})),room=Math.floor(most/4/Math.max(...names.map(n=>n.parts)))
         for(let i=0;i<l.length;){
            const page:Corners[]=[],from=i;let n=0
            const by:Record<string,Copy>={}
            for(;i<l.length&&(i===from||n+l[i].n<=room);i++){
               const {g}=l[i],at=g.attributes.position as T.BufferAttribute,twin=this.byPlace.get(at)
               if(twin){this.corners.set(g,twin.from.every(s=>g.attributes[s.name]===s.a)&&twin.from.length===names.length?twin:null);continue}
               const c:Corners={by,base:n,from:names.map(({name})=>({name,a:g.attributes[name] as T.BufferAttribute,version:-1,copy:undefined as unknown as Copy})),written:false}
               this.byPlace.set(at,c);this.corners.set(g,c);page.push(c);n+=l[i].n
            }
            if(!n)continue
            for(const {name,parts} of names)by[name]=made('page '+name,n*parts*4,VERTEX)
            for(const c of page)for(const s of c.from)s.copy=by[s.name]
         }
      }
      lists.forEach((l,wide)=>{
         const bytes=wide?4:2,room=most/bytes
         for(let i=0;i<l.length;){
            const page:[T.BufferAttribute,number][]=[],from=i;let n=0
            // Short numbers go in twos, for the card takes four bytes at a time.
            for(;i<l.length&&(i===from||n+l[i].count<=room);i++){page.push([l[i],n]);n+=l[i].count+(l[i].count&1)}
            const copy=made('page list',n*bytes,INDEX)
            for(const [a,first] of page)this.lists.set(a,{a,copy,first,version:-1,written:false})
         }
      })
   }
   /** Where the corners of this shape lie, if they are still what they were. */
   of(g:T.BufferGeometry):Corners|undefined{
      const c=this.corners.get(g);if(!c)return
      const {from}=c
      if(!c.written)this.write(c)
      for(let i=0;i<from.length;i++){const s=from[i],a=g.attributes[s.name];if(a!==s.a||s.a.version!==s.version)return}
      return c
   }
   list(a:T.BufferAttribute):List|undefined{
      const l=this.lists.get(a);if(!l)return
      if(!l.written)this.writeList(l)
      return a.version===l.version?l:undefined
   }
   /** Where a shape lies, whatever has become of it since: for orders that are given once and hold for good. */
   fixed(g:T.BufferGeometry){return {corners:this.corners.get(g)??undefined,list:g.index?this.lists.get(g.index):undefined}}
   /** Writes it once more if it has changed. Only before anything has been drawn with it. */
   renew(g:T.BufferGeometry){
      const {corners:c,list:l}=this.fixed(g)
      if(c&&c.from.some(s=>s.a.version!==s.version))this.write(c)
      if(l&&l.a.version!==l.version)this.writeList(l)
   }
   private write(c:Corners){
      c.written=true
      for(const s of c.from){
         this.device.queue.writeBuffer(s.copy.buffer,c.base*s.a.itemSize*4,numbers(s.a) as Float32Array<ArrayBuffer>,0,s.a.count*s.a.itemSize)
         s.version=s.a.version;s.a.clearUpdateRanges();s.a.onUploadCallback()
      }
   }
   private writeList(l:List){
      l.written=true;l.version=l.a.version
      const {array:a,count}=l.a,even=count+(count&1),whole=a instanceof Uint16Array?count&1?(()=>{const w=new Uint16Array(even);w.set(a.subarray(0,count));return w})():a:Uint32Array.from(a as ArrayLike<number>)
      this.device.queue.writeBuffer(l.copy.buffer,l.first*whole.BYTES_PER_ELEMENT,whole as Uint16Array<ArrayBuffer>,0,a instanceof Uint16Array?even:count)
      l.a.clearUpdateRanges()
   }
}
