import type {Matrix3,Matrix4,Vector2,Vector3,Vector4,Color} from 'three'
import {element,many,typed} from './glsl'

// How a set of values lies in the memory of the card, and how it gets there.
export type Pen=(value:unknown,at:number,m:Memory)=>boolean
export interface Memory{f:Float32Array;u:Uint32Array;i:Int32Array}
/** `name` is what a paint calls it, `as` the word for it in the shader. */
export interface Field{name:string;as:string;ty:string;at:number;size:number;write:Pen}
export const memory=(buffer:ArrayBuffer):Memory=>({f:new Float32Array(buffer),u:new Uint32Array(buffer),i:new Int32Array(buffer)})

const flat:Record<string,[align:number,size:number]>={float:[4,4],int:[4,4],uint:[4,4],bool:[4,4],vec2:[8,8],ivec2:[8,8],vec3:[16,12],ivec3:[16,12],vec4:[16,16],ivec4:[16,16],mat3:[16,48],mat4:[16,64]}
const row=(ty:string)=>Math.max(16,Math.ceil(flat[ty][1]/16)*16)
export function measure(ty:string):[align:number,size:number]{
   if(!ty.endsWith(']'))return flat[ty]
   return [16,row(element(ty))*Number(many(ty))]
}
/** The type it has inside of a uniform buffer. Rows of small things are spread, one to every four numbers. */
export const bound=(ty:string)=>ty==='bool'?'u32':ty.endsWith(']')&&/^(float|vec2)$/.test(element(ty))?`array<vec4f,${many(ty)}>`:typed(ty)

const put=(a:Float32Array|Uint32Array|Int32Array,at:number,x:number)=>{if(a[at]===x)return false;a[at]=x;return true}
const row_=(...x:number[])=>(at:number,m:Memory)=>{let c=false;for(let i=0;i<x.length;i++)if(m.f[at+i]!==x[i]){m.f[at+i]=x[i];c=true}return c}
const pens:Record<string,Pen>={
   float:(v,at,m)=>{const x=Math.fround(Number(v));if(m.f[at]===x)return false;m.f[at]=x;return true},
   int:(v,at,m)=>put(m.i,at,Number(v)|0),
   uint:(v,at,m)=>put(m.u,at,Number(v)>>>0),
   bool:(v,at,m)=>put(m.u,at,v?1:0),
   vec2:(v,at,{f})=>{const {x,y}=v as Vector2,a=Math.fround(x),b=Math.fround(y);if(f[at]===a&&f[at+1]===b)return false;f[at]=a;f[at+1]=b;return true},
   vec3:(v,at,{f})=>{
      const o=v as Vector3&Color,colour=o.r!==undefined,a=Math.fround(colour?o.r:o.x),b=Math.fround(colour?o.g:o.y),c=Math.fround(colour?o.b:o.z)
      if(f[at]===a&&f[at+1]===b&&f[at+2]===c)return false
      f[at]=a;f[at+1]=b;f[at+2]=c;return true
   },
   vec4:(v,at,{f})=>{
      const {x,y,z,w}=v as Vector4,a=Math.fround(x),b=Math.fround(y),c=Math.fround(z),d=Math.fround(w)
      if(f[at]===a&&f[at+1]===b&&f[at+2]===c&&f[at+3]===d)return false
      f[at]=a;f[at+1]=b;f[at+2]=c;f[at+3]=d;return true
   },
   mat3:(v,at,m)=>{const e=(v as Matrix3).elements;return row_(e[0],e[1],e[2],0,e[3],e[4],e[5],0,e[6],e[7],e[8],0)(at,m)},
   mat4:(v,at,{f})=>{const e=(v as Matrix4).elements;let c=false;for(let i=0;i<16;i++){const x=Math.fround(e[i]);if(f[at+i]!==x){f[at+i]=x;c=true}}return c},
}
/** Takes a value as three.js keeps it. A value that is not there yet stays what it was. */
export function pen(ty:string):Pen{
   if(!ty.endsWith(']')){const p=pens[ty];return (v,at,m)=>v!=null&&p(v,at,m)}
   const of=element(ty),p=pens[of],step=row(of)/4,n=Number(many(ty)),parts=/^(vec|mat)/.test(of)?flat[of][1]/4:1
   return (v,at,m)=>{
      if(v==null)return false
      let c=false
      const list=v as ArrayLike<unknown>
      if(parts>1&&typeof list[0]==='number'){
         const {f}=m,l=v as ArrayLike<number>
         for(let i=0;i<n;i++)for(let k=0;k<parts;k++){const x=Math.fround(l[i*parts+k]??0),o=at+i*step+k;if(f[o]!==x){f[o]=x;c=true}}
         return c
      }
      for(let i=0;i<n&&i<list.length;i++)if(p(list[i],at+i*step,m))c=true
      return c
   }
}

/** Values one after another. A place once given stays: what is added later comes behind. */
export class Block{
   private readonly known=new Map<string,Field>()
   readonly fields:Field[]=[]
   size=0
   place(name:string,ty:string,as=name){
      const key=name+' '+ty
      let f=this.known.get(key)
      if(!f){
         const [align,size]=measure(ty),at=Math.ceil(this.size/align)*align
         this.size=at+size
         this.known.set(key,f={name,as,ty,at,size,write:pen(ty)});this.fields.push(f)
      }
      return f
   }
}
/** What a shader that wants these has to say. Holes are spelled out, so that everything lies where it lies. With `whole`
 * the last one reaches up to there, so that several of them can lie one after another. */
export function struct(name:string,fields:Iterable<Field>,whole=0){
   const list=[...fields].sort((a,b)=>a.at-b.at),out:string[]=[]
   if(!list.length||list[0].at>0)out.push(`@size(${list[0]?.at??(whole||16)}) start_:f32`)
   list.forEach((f,i)=>{const next=list[i+1]?.at??whole;out.push(`${next>f.at+f.size?`@size(${next-f.at}) `:''}${f.as}:${bound(f.ty)}`)})
   return `struct ${name}{${out.join(',')}}`
}
