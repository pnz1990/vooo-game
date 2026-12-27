import * as T from 'three'
import {byHand,card} from './device'
import {Block,struct,type Field} from './block'
import {translate,typed,type Program as Stage,type Sym} from './glsl'

// From the text of a paint to something the card can run. A paint is written as if it were alone: what of its values the
// whole stage shares, how it gets at its corners and into which picture it goes is added here.

/** What is at hand in every paint without having been asked for. */
const every='uniform mat4 modelMatrix,modelViewMatrix,projectionMatrix,viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\n'
const corners=every+`attribute vec3 position,normal;attribute vec2 uv;
#ifdef USE_COLOR
attribute vec3 color;
#endif
#ifdef USE_INSTANCING
attribute mat4 instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
attribute vec3 instanceColor;
#endif
#ifdef USE_SKINNING
attribute vec4 skinIndex,skinWeight;uniform mat4 boneMatrices[2];
mat4 skinning(){return skinWeight.x*boneMatrices[int(skinIndex.x)]+skinWeight.y*boneMatrices[int(skinIndex.y)]+skinWeight.z*boneMatrices[int(skinIndex.z)]+skinWeight.w*boneMatrices[int(skinIndex.w)];}
#endif
`
/** The plain paints of three.js: one colour, or nothing at all but how far away it is. */
const plainCorners=`varying vec3 tone;
void main(){
 vec3 at=position;tone=vec3(1.);
 #ifdef USE_COLOR
 tone=color;
 #endif
 #ifdef USE_SKINNING
 at=(skinning()*vec4(at,1.)).xyz;
 #endif
 #ifdef USE_INSTANCING
 at=(instanceMatrix*vec4(at,1.)).xyz;
 #endif
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(at,1.);
}`,plainInk='uniform vec3 diffuse;uniform float opacity;varying vec3 tone;void main(){gl_FragColor=vec4(diffuse*tone,opacity);}'

/** How a mesh comes: many at once, with colours of their own, with bones. */
export interface Manner{many:boolean;tinted:boolean;boned:boolean}
/** What the corners of a shape bring along: how many numbers of each, and whether they belong to a corner or to one of many. */
export type Corner={name:string;parts:number;each:boolean}
export interface Map_{name:string;ty:string}

/** Has it holes even when nobody looks into the mirror (1), or does it say itself how far away it is (2)? */
type Cuts=0|1|2
interface Text{vertex:Stage;fragment:Stage;maps:Map_[];discards:boolean;cuts:Cuts}

const special=new Set(['modelMatrix','modelViewMatrix','normalMatrix','boneMatrices'])
export const lensFields=['projectionMatrix','viewMatrix','cameraPosition','isOrthographic'] as const
const lens=new Set<string>(lensFields)
const texts=new Map<string,Text>()
let numbers=0
const ids=new Map<string,number>()
const idOf=(s:string)=>{let i=ids.get(s);if(i===undefined)ids.set(s,i=ids.size);return i}
/** The words of a paint, as a number: two paints with the same ones run the same program. */
export function wordsOf(m:T.Material&Partial<T.ShaderMaterial>,how:Manner){
   const d=m.defines
   return `${idOf(m.vertexShader??'')}.${idOf(m.fragmentShader??'')}.${d&&Object.keys(d).length?idOf(JSON.stringify(d)):''}.${+how.many}${+how.tinted}${+how.boned}${+m.vertexColors}${+m.transparent}`
}
function read(m:T.Material&Partial<T.ShaderMaterial>,how:Manner,key:string){
   let t=texts.get(key)
   if(t)return t
   const defines:Record<string,string|number|boolean>={...m.defines,texture2D:'texture'}
   if(how.many)defines.USE_INSTANCING=1
   if(how.tinted)defines.USE_INSTANCING_COLOR=1
   if(how.boned)defines.USE_SKINNING=1
   if(m.vertexColors)defines.USE_COLOR=1
   // What one sees through knows nothing of its neighbours.
   if(m.transparent)defines.CLEAR=1
   const place=(s:Sym)=>'given_'+(s.as??s.name),own=(m as T.ShaderMaterial).isShaderMaterial
   const vertex=translate(corners+(own?m.vertexShader:plainCorners),true,{...defines,attribute:'in',varying:'out'},place)
   const fragment=translate(every+(own?m.fragmentShader:plainInk),false,{...defines,varying:'in'},place)
   const maps=new Map<string,string>()
   for(const s of [...vertex.maps,...fragment.maps])maps.set(s.name,s.ty)
   texts.set(key,t={vertex,fragment,maps:[...maps].map(([name,ty])=>({name,ty})),discards:/\bdiscard\b/.test(fragment.text)||fragment.builtins.has('gl_FragDepth'),
      cuts:fragment.builtins.has('gl_FragDepth')?2:/\bdiscard\b/.test((own?m.fragmentShader??'':'').replace(/if\s*\(isMirror[*>][^;{}]*\)\s*discard;/g,''))?1:0})
   return t
}

/** Where the bracket that opens at `i` is closed. */
const shut=(t:string,i:number)=>{for(let n=0;i<t.length;i++)if(t[i]==='{')n++;else if(t[i]==='}'&&!--n)return i;return t.length}
/** What a paint with holes has to run when only its shape is wanted: up to its last hole, and nothing of light and colour.
 * Its text, or the whole of it where a hole is cut somewhere else than in `main`. */
export function holes(text:string){
   const fns=new Map<string,{from:number;to:number;body:string}>()
   for(const m of text.matchAll(/^\s*fn (\w+)\(/gm)){const from=m.index,to=shut(text,text.indexOf('{',from))+1;fns.set(m[1],{from,to,body:text.slice(from,to)})}
   const main=fns.get('main_');if(!main)return text
   for(const [name,f] of fns)if(name!=='main_'&&/\bdiscard\b/.test(f.body))return text
   const {body}=main,start=body.indexOf('{')+1;let end=start
   for(let i=start,from=start;i<body.length-1;i++){
      if(body[i]==='{')i=shut(body,i);else if(body[i]!==';')continue
      if(/^\s*else\b/.test(body.slice(i+1)))continue
      if(/\bdiscard\b/.test(body.slice(from,i+1)))end=i+1
      from=i+1
   }
   main.body=body.slice(0,end)+'\n}'
   // Of everything else only what it still asks for.
   const kept=new Set<string>(),ask=(name:string)=>{if(kept.has(name))return;kept.add(name);for(const [w] of fns.get(name)!.body.matchAll(/\b\w+(?=\()/g))if(fns.has(w))ask(w)}
   ask('main_')
   let out='',at=0
   for(const [name,f] of [...fns].sort((a,b)=>a[1].from-b[1].from)){out+=text.slice(at,f.from);if(kept.has(name))out+=f.body.startsWith('\n')?f.body:'\n'+f.body;at=f.to}
   return out+text.slice(at)
}

const drawOf='struct Draw{model:mat4x4f,first:u32,bones:i32,shift:vec2f}\n',drawText=drawOf+'@group(2) @binding(0) var<uniform> draw_v:Draw;'
const manyText='@group(2) @binding(1) var<storage,read> seats_v:array<mat4x4f>;\n@group(2) @binding(2) var<storage,read> tints_v:array<f32>;\n@group(2) @binding(3) var<storage,read> bones_v:array<mat4x4f>;'+(byHand?`
// Script has chosen some of many: the highest bit of \`first\` says so. Then there is a list of who they are, and above
// that, in eight bits, how much is left of each: small plants shrink before they are gone.
@group(2) @binding(4) var<storage,read> picks_v:array<u32>;
fn seat_(i:u32)->u32{if((draw_v.first>>31u)==1u){return picks_v[(draw_v.first&0x7fffffffu)+i];}return (draw_v.first+i)|0xff000000u;}
fn place_(i:u32)->mat4x4f{let w=seat_(i);let m=seats_v[w&0xffffffu];let s=f32(w>>24u)/255.;return mat4x4f(m[0]*s,m[1]*s,m[2]*s,m[3]);}`:'')
const quiet='diagnostic(off,derivative_uniformity);\n'
const viewDim=(ty:string):GPUTextureViewDimension=>/3D/.test(ty)?'3d':/Cube/.test(ty)?'cube':/Array/.test(ty)?'2d-array':'2d'

/** How far apart the values of a stage lie, where those of two pictures lie one after another. */
export const apart=8192

/** One stage is drawn with one of these: it knows what all of its paints share. */
export class Press{
   /** The values that belong to the stage and to the lens. */
   readonly common=new Block()
   readonly device=card!.device
   readonly commonLayout:GPUBindGroupLayout
   readonly drawLayout:GPUBindGroupLayout
   private readonly made=new Map<string,Program>()
   private readonly modules=new Map<string,GPUShaderModule>()
   constructor(readonly shared:Record<string,T.IUniform>){
      const {device}=this,both=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,corner=GPUShaderStage.VERTEX
      for(const n of lensFields)this.common.place(n,n==='cameraPosition'?'vec3':n==='isOrthographic'?'bool':'mat4')
      this.commonLayout=device.createBindGroupLayout({label:'stage',entries:[{binding:0,visibility:both,buffer:{type:'uniform',hasDynamicOffset:true}}]})
      this.drawLayout=device.createBindGroupLayout({label:'draw',entries:[{binding:0,visibility:both,buffer:{type:'uniform',hasDynamicOffset:true}},...(byHand?[1,2,3,4]:[1,2,3]).map(binding=>({binding,visibility:corner,buffer:{type:'read-only-storage' as const}}))]})
   }
   /** `kinds` has a letter for every texture: `f` if the card may mix its points, `u` if not. */
   program(m:T.Material&Partial<T.ShaderMaterial>,how:Manner,words:string,corners:readonly Corner[],kinds:(t:Map_)=>string){
      const text=read(m,how,words),given=m.uniforms??{}
      // What a paint shares with the stage it holds in the very same box.
      let mine='';const names=new Set<string>()
      for(const s of [...text.vertex.uniforms,...text.fragment.uniforms])if(!names.has(s.name)&&!special.has(s.name)&&!lens.has(s.name)){names.add(s.name);if(given[s.name]===undefined||given[s.name]!==this.shared[s.name])mine+=s.name+' '}
      const has=text.vertex.ins.map(s=>{const c=corners.find(c=>c.name===s.name);return c?`${c.name}${c.parts}${c.each?'e':''}`:'-'}).join()
      const kind=text.maps.map(kinds).join(''),key=`${words}|${mine}|${has}|${kind}`
      let p=this.made.get(key)
      if(!p)this.made.set(key,p=new Program(this,text,new Set(mine.split(' ')),corners,kind))
      return p
   }
   get count(){return this.made.size}
   /** Half of all paints have their corners in common with another: the card reads every text once. */
   module(code:string){let m=this.modules.get(code);if(!m)this.modules.set(code,m=this.device.createShaderModule({code}));return m}
}

export class Program{
   readonly id=numbers++
   /** Its own values. */
   readonly block=new Block()
   readonly maps:Map_[]
   readonly layout:GPUBindGroupLayout
   readonly corners:Corner[]=[]
   readonly discards:boolean
   readonly cuts:Cuts
   private readonly words:[vertex:string,fragment:string,holes:string]
   private readonly steps:()=>[vertex:string,fragment:string]
   readonly pipelineLayout:GPUPipelineLayout
   readonly pipelines=new Map<string,GPURenderPipeline>()
   readonly waiting=new Map<string,Promise<unknown>>()
   constructor(private readonly press:Press,text:Text,mine:Set<string>,corners:readonly Corner[],readonly kinds:string){
      const {device,common}=press,{vertex:v,fragment:f}=text
      this.maps=text.maps;this.discards=text.discards;this.cuts=text.cuts
      const theirs=new Map<string,Field>()
      for(const s of [...v.uniforms,...f.uniforms]){
         if(special.has(s.name)||theirs.has(s.name))continue
         if(mine.has(s.name))this.block.place(s.name,s.ty,s.as??s.name)
         else theirs.set(s.name,common.place(s.name,s.ty,s.as??s.name))
      }
      if(v.uniforms.some(s=>s.name==='modelViewMatrix'||s.name==='normalMatrix'))theirs.set('viewMatrix',common.place('viewMatrix','mat4'))
      const own=new Map(this.block.fields.map(x=>[x.as,x])),dressed=(t:string)=>t.replace(/\bgiven_boneMatrices\[/g,'bones_v[draw_v.bones+').replace(/\bgiven_(\w+)/g,(_,n:string)=>
         n==='modelMatrix'?'draw_v.model':special.has(n)?n+'_':(own.has(n)?'own_v.':'stage_v.')+n)
      const head=[struct('Stage',theirs.values()),'@group(0) @binding(0) var<uniform> stage_v:Stage;',...own.size?[struct('Own',own.values()),'@group(1) @binding(0) var<uniform> own_v:Own;']:[],
         ...this.maps.map(({name,ty},i)=>`@group(1) @binding(${i*2+1}) var ${name}:${typed(ty)};@group(1) @binding(${i*2+2}) var ${name}_s:${/Shadow$/.test(ty)?'sampler_comparison':'sampler'};`)].join('\n')
      const both=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,inCorner=new Set(v.maps.map(s=>s.name)),inPoint=new Set(f.maps.map(s=>s.name))
      this.layout=device.createBindGroupLayout({entries:[...own.size?[{binding:0,visibility:both,buffer:{type:'uniform' as const,hasDynamicOffset:true}}]:[],
         ...this.maps.flatMap(({name,ty},i)=>{
            const compare=/Shadow$/.test(ty),visibility=(inCorner.has(name)?GPUShaderStage.VERTEX:0)|(inPoint.has(name)?GPUShaderStage.FRAGMENT:0),loose=kinds[i]==='u'
            return [{binding:i*2+1,visibility,texture:{sampleType:compare?'depth' as const:loose?'unfilterable-float' as const:'float' as const,viewDimension:viewDim(ty)}},
               {binding:i*2+2,visibility,sampler:{type:compare?'comparison' as const:loose?'non-filtering' as const:'filtering' as const}}]
         })]})
      this.pipelineLayout=device.createPipelineLayout({bindGroupLayouts:[press.commonLayout,this.layout,press.drawLayout]})
      // The corners. Whatever a shape does not bring along is nought, as it always was.
      const slots:string[]=[],fill:string[]=[]
      for(const s of v.ins){
         const as=s.as??s.name
         if(s.name==='instanceMatrix'){fill.push(byHand?`${as}=place_(iid_);`:`${as}=seats_v[draw_v.first+iid_];`);continue}
         if(s.name==='instanceColor'){fill.push(`{let k=3u*(${byHand?'(seat_(iid_)&0xffffffu)':'(draw_v.first+iid_)'});${as}=vec3f(tints_v[k],tints_v[k+1u],tints_v[k+2u]);}`);continue}
         const c=corners.find(c=>c.name===s.name)
         if(!c){if(s.ty==='vec4')fill.push(`${as}=vec4f(0.,0.,0.,1.);`);continue}
         slots.push(`@location(${this.corners.length}) in_${as}:${typed(s.ty)}`);fill.push(`${as}=in_${as};`);this.corners.push(c)
      }
      const vText=dressed(v.text),needs=(n:string)=>vText.includes(n+'_'),turning=needs('modelViewMatrix')||needs('normalMatrix')
      const turned='modelViewMatrix_=stage_v.viewMatrix*draw_v.model;{let a=modelViewMatrix_[0].xyz;let b=modelViewMatrix_[1].xyz;let c=modelViewMatrix_[2].xyz;let x=cross(b,c);let y=cross(c,a);let z=cross(a,b);let d=1./dot(a,x);normalMatrix_=mat3x3f(x*d,y*d,z*d);}'
      const given=[...slots,'@builtin(vertex_index) vid_:u32','@builtin(instance_index) iid_:u32'].join(','),numbered=`${v.builtins.has('gl_VertexID')?'gl_VertexID=i32(vid_);':''}${v.builtins.has('gl_InstanceID')?'gl_InstanceID=i32(iid_);':''}`
      const ways=v.outs.map(s=>s.name).sort(),way=(s:Sym)=>`@location(${ways.indexOf(s.name)}) ${/^(int|uint|ivec|uvec)/.test(s.ty)||s.flat?'@interpolate(flat) ':''}`
      const V=`${quiet}override flip_:f32=-1.;\n${head}\n${drawText}\n${manyText}
${turning?'var<private> modelViewMatrix_:mat4x4f;var<private> normalMatrix_:mat3x3f;':''}
${vText}
struct Out{@invariant @builtin(position) place_:vec4f,${v.outs.map(s=>`${way(s)}${s.as??s.name}:${typed(s.ty)}`).join(',')}}
@vertex fn main(${given})->Out{
${fill.join('')}${numbered}
${turning?turned:''}
main_();var o:Out;
// A picture on the card begins with its first row, and nothing is nearer than nought.
o.place_=vec4f(gl_Position.x,gl_Position.y*flip_,(gl_Position.z+gl_Position.w)*.5,gl_Position.w);
${v.outs.map(s=>`o.${s.as??s.name}=${s.as??s.name};`).join('')}return o;}`
      const fText=dressed(f.text),outs=[...f.builtins.has('gl_FragColor')?[{slot:0,as:'gl_FragColor',ty:'vec4'}]:[],...f.outs.map(s=>({slot:s.slot??0,as:s.as??s.name,ty:s.ty}))],deep=f.builtins.has('gl_FragDepth')
      const cut=this.cuts===1?holes(fText):'',entry=`@fragment fn main(${['@builtin(position) at_:vec4f','@builtin(front_facing) front_:bool',...f.ins.filter(s=>ways.includes(s.name)).map(s=>`${way(s)}in_${s.as??s.name}:${typed(s.ty)}`)].join(',')})`
      const come=`${f.ins.filter(s=>ways.includes(s.name)).map(s=>`${s.as??s.name}=in_${s.as??s.name};`).join('')}${f.builtins.has('gl_FragCoord')?'gl_FragCoord=at_;':''}${f.builtins.has('gl_FrontFacing')?'gl_FrontFacing=front_;':''}`
      const ink=outs.length||deep,F=`${quiet}${head}\n${fText.includes('draw_v')?drawText:''}\n${fText}
${ink?`struct Ink{${[...outs.map(o=>`@location(${o.slot}) ${o.as}:${typed(o.ty)}`),...deep?['@builtin(frag_depth) deep_:f32']:[]].join(',')}}`:''}
${entry}${ink?'->Ink':''}{
${come}
main_();${ink?`var o:Ink;${outs.map(o=>`o.${o.as}=${o.as};`).join('')}${deep?'o.deep_=gl_FragDepth;':''}return o;`:''}}`
      this.words=[V,F,cut&&`${quiet}${head}\n${cut.includes('draw_v')?drawText:''}\n${cut}\n${entry}{\n${come}\nmain_();}`]
      // The same corners twice, once with what was true one picture ago: how far each has come on the screen.
      this.steps=()=>{
         const both_=(t:string)=>t.replace(/\b(stage|draw)_v\./g,'$1_v[turn_].')
         return [`${quiet}override flip_:f32=-1.;\nvar<private> turn_:u32;\n${head.replace(/^struct Stage\{.*$/m,()=>struct('Stage',theirs.values(),apart)).replace('stage_v:Stage;',`stage_v:array<Stage,2>;`)}
${drawOf}@group(2) @binding(0) var<uniform> draw_v:array<Draw,2>;
${both_(manyText)}
${turning?'var<private> modelViewMatrix_:mat4x4f;var<private> normalMatrix_:mat3x3f;':''}
${both_(vText)}
struct Out{@invariant @builtin(position) place_:vec4f,@location(0) now_:vec4f,@location(1) was_:vec4f}
fn stand_(turn:u32)->vec4f{turn_=turn;${turning?both_(turned):''}main_();return gl_Position;}
@vertex fn main(${given})->Out{
turn_=0u;${both_(fill.join(''))}${numbered}
let was=stand_(1u);let now=stand_(0u);
return Out(vec4f(now.x,now.y*flip_,(now.z+now.w)*.5,now.w),now,was);}`,`${drawOf}@group(2) @binding(0) var<uniform> draw_v:array<Draw,2>;
@fragment fn main(@location(0) now:vec4f,@location(1) was:vec4f)->@location(0) vec2f{return (was.xy/max(was.w,.001)-draw_v[1].shift)-(now.xy/now.w-draw_v[0].shift);}`]
      }
   }
   /** What this paint runs when it only has to say how far its corners have come. */
   get step(){const [v,f]=this.steps();return {vertex:this.press.module(v),fragment:this.press.module(f)}}
   get vertex(){return this.press.module(this.words[0])}
   get fragment(){return this.press.module(this.words[1])}
   /** Only its holes, for the pass that asks how far away everything is. */
   get outline(){return this.press.module(this.words[2]||this.words[1])}
   /** For whoever wants to see what became of it. */
   describe(){return {id:this.id,maps:this.maps,own:this.block.fields.map(f=>f.name),corners:this.corners}}
}

const factor:Record<number,GPUBlendFactor>={[T.ZeroFactor]:'zero',[T.OneFactor]:'one',[T.SrcColorFactor]:'src',[T.OneMinusSrcColorFactor]:'one-minus-src',[T.SrcAlphaFactor]:'src-alpha',[T.OneMinusSrcAlphaFactor]:'one-minus-src-alpha',
   [T.DstAlphaFactor]:'dst-alpha',[T.OneMinusDstAlphaFactor]:'one-minus-dst-alpha',[T.DstColorFactor]:'dst',[T.OneMinusDstColorFactor]:'one-minus-dst',[T.SrcAlphaSaturateFactor]:'src-alpha-saturated'}
const sum:Record<number,GPUBlendOperation>={[T.AddEquation]:'add',[T.SubtractEquation]:'subtract',[T.ReverseSubtractEquation]:'reverse-subtract',[T.MinEquation]:'min',[T.MaxEquation]:'max'}
const mix=(srcFactor:GPUBlendFactor,dstFactor:GPUBlendFactor,a:GPUBlendFactor=srcFactor,b:GPUBlendFactor=dstFactor):GPUBlendState=>({color:{srcFactor,dstFactor,operation:'add'},alpha:{srcFactor:a,dstFactor:b,operation:'add'}})
function blendOf(m:T.Material):GPUBlendState|undefined{
   if(m.blending===T.NoBlending)return
   if(m.blending===T.CustomBlending){
      const eq=sum[m.blendEquation]??'add',s=factor[m.blendSrc],d=factor[m.blendDst]
      return {color:{srcFactor:s,dstFactor:d,operation:eq},alpha:{srcFactor:m.blendSrcAlpha==null?s:factor[m.blendSrcAlpha],dstFactor:m.blendDstAlpha==null?d:factor[m.blendDstAlpha],operation:m.blendEquationAlpha==null?eq:sum[m.blendEquationAlpha]}}
   }
   if(m.blending===T.AdditiveBlending)return m.premultipliedAlpha?mix('one','one'):mix('src-alpha','one','one','one')
   // An opaque paint writes what it says, whatever stands in its fourth number.
   if(!m.transparent)return
   return m.premultipliedAlpha?mix('one','one-minus-src-alpha'):mix('src-alpha','one-minus-src-alpha','one','one-minus-src-alpha')
}
const nearer:Record<number,GPUCompareFunction>={[T.NeverDepth]:'never',[T.AlwaysDepth]:'always',[T.LessDepth]:'less',[T.LessEqualDepth]:'less-equal',[T.EqualDepth]:'equal',[T.GreaterEqualDepth]:'greater-equal',[T.GreaterDepth]:'greater',[T.NotEqualDepth]:'not-equal'}

/** What a paint asks of the card besides its program, as one word. */
export function lookOf(m:T.Material,turned:boolean){
   const b=m.blending
   return `${m.side}${+turned}${b}${+m.transparent}${+m.premultipliedAlpha}${+m.depthTest}${+m.depthWrite}${m.depthFunc}${+m.colorWrite}${m.polygonOffset?`o${m.polygonOffsetFactor},${m.polygonOffsetUnits}`:''}${b===T.CustomBlending?`c${m.blendSrc},${m.blendDst},${m.blendEquation},${m.blendSrcAlpha},${m.blendDstAlpha},${m.blendEquationAlpha}`:''}`
}
/** Where it goes: the pictures and the depth of a pass, and whether that is the canvas itself. */
export interface Sheet{key:string;colours:GPUTextureFormat[];depth?:GPUTextureFormat;canvas:boolean}
export type Shape='triangle-list'|'line-list'|'line-strip'|'point-list'
const laid=(p:Program):GPUVertexBufferLayout[]=>p.corners.map((c,i)=>({arrayStride:c.parts*4,stepMode:c.each?'instance' as const:'vertex' as const,attributes:[{shaderLocation:i,offset:0,format:c.parts===1?'float32' as const:`float32x${c.parts}` as GPUVertexFormat}]}))

/** What it is painted for: all at once, only for how far away it is, or over that and where nothing is nearer. */
export type Way=''|'deep'|'over'
export function pipeline(p:Program,m:T.Material,turned:boolean,sheet:Sheet,shape:Shape,way:Way=''):GPURenderPipelineDescriptor{
   // Pictures are painted upside down, so that they begin where a texture begins. What went round one way then goes round the other.
   const flipped=(m.side===T.BackSide)!==turned!==!sheet.canvas,blend=blendOf(m)
   const blind=way==='deep'||!sheet.colours.length&&!!sheet.depth
   const targets=sheet.colours.map(format=>({format,blend,writeMask:m.colorWrite?15:0}))
   return {
      layout:p.pipelineLayout,
      vertex:{module:p.vertex,entryPoint:'main',constants:{flip_:sheet.canvas?1:-1},buffers:laid(p)},
      fragment:blind&&!p.cuts?undefined:{module:blind?p.outline:p.fragment,entryPoint:'main',targets},
      primitive:{topology:shape,cullMode:m.side===T.DoubleSide?'none':'back',frontFace:flipped?'cw':'ccw'},
      depthStencil:sheet.depth?{format:sheet.depth,depthCompare:way==='over'?'equal':m.depthTest?nearer[m.depthFunc]:'always',depthWriteEnabled:way!=='over'&&m.depthTest&&m.depthWrite,...m.polygonOffset?{depthBias:m.polygonOffsetUnits,depthBiasSlopeScale:m.polygonOffsetFactor}:{}}:undefined,
   }
}
/** The same thing once more over the finished picture, for the steps of its points. */
export function stepping(p:Program,m:T.Material,turned:boolean,depth:GPUTextureFormat):GPURenderPipelineDescriptor{
   const {vertex,fragment}=p.step
   return {
      label:'step',layout:p.pipelineLayout,vertex:{module:vertex,entryPoint:'main',constants:{flip_:-1},buffers:laid(p)},fragment:{module:fragment,entryPoint:'main',targets:[{format:'rg16float'}]},
      primitive:{topology:'triangle-list',cullMode:m.side===T.DoubleSide?'none':'back',frontFace:(m.side===T.BackSide)===turned?'cw':'ccw'},
      depthStencil:{format:depth,depthCompare:'less-equal',depthWriteEnabled:false,// Two programs never round quite alike.
         depthBias:-120+(m.polygonOffset?m.polygonOffsetUnits:0),depthBiasSlopeScale:-2+(m.polygonOffset?m.polygonOffsetFactor:0)},
   }
}
