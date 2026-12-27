// From the old shader language (GLSL ES 3.00) to the new one (WGSL). It knows the type of every expression, because the
// new language is strict where the old one is not: no `c?a:b`, no `v.xy=`, no two functions of one name, no parameter
// that may be changed, a scalar where a vector is asked for only by hand. What needs no change is passed on as it is
// written, comments and all, so that the same code can carry over a source file once and for all.

export interface Token{t:'num'|'id'|'op'|'dir'|'hole'|'end';s:string;pre:string}
export interface Macro{params?:string[];body:Token[]}

const scan=/((?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*)(?:(#[^\n]*)|(\u0001\d+\u0002)|(0[xX][0-9a-fA-F]+[uU]?|(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[uUfF]?)|([A-Za-z_]\w*)|(<<=|>>=|\+\+|--|<=|>=|==|!=|&&|\|\||\^\^|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|[-()[\]{}.,;:?=+*/%<>!~&|^])|$)/y

/** `keep`: with all blanks and comments. Without, only as much as keeps two words apart. */
export function tokens(text:string,keep=false):Token[]{
   const out:Token[]=[];scan.lastIndex=0
   for(;;){
      const from=scan.lastIndex,m=scan.exec(text)
      if(!m)throw Error('What is this? '+text.slice(from,from+60))
      const pre=keep?m[1]:m[1].includes('\n')?'\n':m[1]?' ':''
      if(m[2]!==undefined)out.push({t:'dir',s:keep?m[2]:m[2].replace(/\/\/.*|\/\*.*?\*\//g,'').trim(),pre})
      else if(m[3])out.push({t:'hole',s:m[3],pre})
      else if(m[4])out.push({t:'num',s:m[4],pre})
      else if(m[5])out.push({t:'id',s:m[5],pre})
      else if(m[6])out.push({t:'op',s:m[6],pre})
      else{out.push({t:'end',s:'',pre});return out}
   }
}

function expand(list:Token[],macros:Map<string,Macro>,hidden:ReadonlySet<string>=new Set()):Token[]{
   const out:Token[]=[]
   for(let i=0;i<list.length;i++){
      const k=list[i],m=k.t==='id'&&!hidden.has(k.s)?macros.get(k.s):undefined
      if(!m||m.params&&list[i+1]?.s!=='('){out.push(k);continue}
      let body=m.body
      if(m.params){
         const args:Token[][]=[[]];let depth=0,j=i+1
         for(;;j++){
            const q=list[j];if(!q)throw Error('An open bracket after '+k.s)
            if(q.s==='('&&depth++===0)continue
            if(q.s===')'&&--depth===0)break
            if(q.s===','&&depth===1)args.push([]);else args.at(-1)!.push(q)
         }
         const ready=args.map(a=>expand(a,macros,hidden))
         body=body.flatMap(b=>{const at=b.t==='id'?m.params!.indexOf(b.s):-1;return at<0?[b]:ready[at].map((x,n)=>n?x:{...x,pre:b.pre})})
         i=j
      }
      out.push(...expand(body,macros,new Set([...hidden,k.s])).map((x,n)=>n?x:{...x,pre:k.pre}))
   }
   return out
}

/** Does what the lines with # say, and puts in what they stand for. */
export function preprocess(text:string,given:Record<string,string|number|boolean>={}):Token[]{
   const macros=new Map<string,Macro>(),out:Token[]=[];let pending:Token[]=[]
   for(const [k,v] of Object.entries(given))if(v!==false)macros.set(k,{body:tokens(v===true?'1':String(v)).slice(0,-1)})
   const flush=()=>{for(const x of expand(pending,macros))out.push(x);pending=[]}
   const holds=(s:string)=>{
      const asked=s.replace(/defined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g,(_,a,b)=>macros.has(a??b)?'1':'0')
      const plain=expand(tokens(asked).slice(0,-1),macros).map(k=>k.t==='id'?'0':k.s).join(' ')
      return !!new Function('return ('+plain+')')()
   }
   // Of every open #if: whether it is read now, and whether one of its parts was read already.
   const open:{on:boolean;done:boolean;above:boolean}[]=[];let on=true
   for(const k of tokens(text)){
      if(k.t!=='dir'){if(on&&k.t!=='end')pending.push(k);continue}
      const m=/^#\s*(\w*)\s*([\s\S]*)$/.exec(k.s)!,word=m[1],rest=m[2].trim(),top=open.at(-1)
      if(word==='ifdef'||word==='ifndef'||word==='if'){
         flush()
         const is:boolean=on&&(word==='if'?holds(rest):macros.has(rest.split(/\s/)[0])===(word==='ifdef'))
         open.push({on:is,done:is,above:on});on=is
      }else if(word==='elif'){flush();top!.on=top!.above&&!top!.done&&holds(rest);top!.done||=top!.on;on=top!.on}
      else if(word==='else'){flush();top!.on=top!.above&&!top!.done;top!.done=true;on=top!.on}
      else if(word==='endif'){flush();on=open.pop()!.above}
      else if(on&&word==='define'){
         flush();const d=/^(\w+)(\(([^)]*)\))?\s*([\s\S]*)$/.exec(rest)!
         macros.set(d[1],{params:d[2]?d[3].split(',').map(s=>s.trim()):undefined,body:tokens(d[4]).slice(0,-1)})
      }else if(on&&word==='undef'){flush();macros.delete(rest)}
   }
   flush();out.push({t:'end',s:'',pre:'\n'})
   return out
}

export interface Sym{
   name:string;ty:string;kind:'uniform'|'in'|'out'|'global'|'const'|'local'|'param'|'builtin'
   /** Something is put into it after it was made. */
   assigned?:boolean;by?:'out'|'inout';as?:string;flat?:boolean
   /** Which of several pictures it is painted into. */
   slot?:number
   node?:Node
}
export interface Fn{name:string;as:string;ret:string;params:Sym[];body?:Node;node?:Node;uses:Set<Sym|Fn>}
export interface Node{k:string;a:number;b:number;ty:string;[more:string]:any}

const scalars=new Set(['float','int','uint','bool'])
const plain=new Set([...scalars,'void','vec2','vec3','vec4','ivec2','ivec3','ivec4','uvec2','uvec3','uvec4','bvec2','bvec3','bvec4','mat2','mat3','mat4','sampler2D','sampler3D','sampler2DShadow','samplerCube','isampler2D','usampler2D'])
const qualifiers=new Set(['const','uniform','in','out','inout','attribute','varying','flat','smooth','centroid','highp','mediump','lowp','invariant'])
/** Words of the new language that nobody may use for his own things. */
const taken=new Set(('alias break case const const_assert continue continuing default diagnostic discard else enable false fn for if let loop override requires return struct switch true var while '+
   'NULL Self abstract active alignas alignof as asm async attribute auto await become cast catch class coherent common compile concept constexpr crate debugger decltype delete demote do enum explicit export extends extern external fallthrough filter final finally friend from get goto groupshared highp impl implements import inline instanceof interface layout lowp macro match mediump meta mod module move mut mutable namespace new nil noexcept noinline non_coherent null nullptr of operator package pass patch precise precision premerge priv protected pub public readonly ref regardless register require resource restrict self set shared sizeof smooth snorm static std subroutine super target template this throw trait try type typedef typename union unless unorm unsafe use using varying virtual volatile where with writeonly yield '+
   'array atomic bool f16 f32 i32 u32 ptr sampler vec2 vec3 vec4 mat2x2 mat3x3 mat4x4 texture_2d position_').split(' '))
const size=(t:string)=>scalars.has(t)?1:/^[biu]?vec([234])$/.test(t)?+t.at(-1)!:0
const base=(t:string)=>scalars.has(t)?t:t.startsWith('ivec')?'int':t.startsWith('uvec')?'uint':t.startsWith('bvec')?'bool':'float'
const make=(b:string,n:number)=>n===1?b:({float:'vec',int:'ivec',uint:'uvec',bool:'bvec'} as Record<string,string>)[b]+n
const matrix=(t:string)=>/^mat[234]$/.test(t)?+t[3]:0
const isArray=(t:string)=>t.endsWith(']')
export const element=(t:string)=>t.slice(0,t.lastIndexOf('['))
export const many=(t:string)=>t.slice(t.lastIndexOf('[')+1,-1)
export const sampler=(t:string)=>/^[iu]?sampler/.test(t)

/** The same type in the new language. */
export function typed(t:string):string{
   if(isArray(t))return `array<${typed(element(t))},${many(t)}>`
   const n=size(t),m=matrix(t);if(m)return `mat${m}x${m}f`
   const b=base(t)
   if(n===1)return ({float:'f32',int:'i32',uint:'u32',bool:'bool'} as Record<string,string>)[b]
   if(n)return b==='bool'?`vec${n}<bool>`:`vec${n}${({float:'f',int:'i',uint:'u'} as Record<string,string>)[b]}`
   return ({sampler2D:'texture_2d<f32>',sampler3D:'texture_3d<f32>',sampler2DShadow:'texture_depth_2d',samplerCube:'texture_cube<f32>',isampler2D:'texture_2d<i32>',usampler2D:'texture_2d<u32>'} as Record<string,string>)[t]??t
}

const same=new Set('abs sign floor ceil fract round roundEven trunc sqrt exp exp2 log log2 sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh normalize radians degrees dFdx dFdy fwidth inversesqrt pow mod min max clamp mix reflect refract faceforward transpose inverse matrixCompMult'.split(' '))
const relations:Record<string,string>={lessThan:'<',lessThanEqual:'<=',greaterThan:'>',greaterThanEqual:'>=',equal:'==',notEqual:'!='}
const lookups=new Set(['texture','texture2D','texture2DLodEXT','textureLod','textureGrad','texelFetch','textureProj','texture3D'])
const power:Record<string,number>={'*':10,'/':10,'%':10,'+':9,'-':9,'<<':8,'>>':8,'<':7,'>':7,'<=':7,'>=':7,'==':6,'!=':6,'&':5,'^':4,'|':3,'&&':2,'^^':1.5,'||':1}
const setters=new Set(['=','+=','-=','*=','/=','%=','&=','|=','^=','<<=','>>='])

export class Unit{
   private at=0
   readonly top:Node[]=[]
   readonly globals=new Map<string,Sym>()
   readonly functions=new Map<string,Fn[]>()
   readonly structs=new Map<string,{node:Node;fields:Map<string,string>}>()
   private scopes:Map<string,Sym>[]=[]
   private users=new Set<Sym|Fn>()

   readonly list:Token[]
   /** Where names come from that are not made here. */
   readonly known?:Unit
   constructor(list:Token[],known?:Unit){this.list=list;this.known=known}

   // ---- reading

   private get now(){return this.list[this.at]}
   private is(s:string){return this.list[this.at].s===s&&this.list[this.at].t!=='hole'}
   private take(s?:string){
      const k=this.list[this.at]
      if(s!==undefined&&k.s!==s)throw Error(`"${s}" is missing before: ${this.list.slice(Math.max(0,this.at-12),this.at).map(x=>x.pre+x.s).join('')} >>> ${this.list.slice(this.at,this.at+12).map(x=>x.pre+x.s).join('')}`)
      this.at++;return k
   }
   private node(k:string,a:number,ty:string,more:object={}):Node{return {k,a,b:this.at,ty,...more}}
   private isType(s:string):boolean{return plain.has(s)||this.structs.has(s)||!!this.known?.isType(s)}
   private find(name:string):Sym|undefined{
      for(let i=this.scopes.length-1;i>=0;i--){const s=this.scopes[i].get(name);if(s)return s}
      return this.globals.get(name)??this.known?.find(name)
   }
   private overloads(name:string):Fn[]{return [...(this.functions.get(name)??[]),...(this.known?.overloads(name)??[])]}
   private fields(ty:string):Map<string,string>|undefined{return this.structs.get(ty)?.fields??this.known?.fields(ty)}
   private safe(name:string){return taken.has(name)||name.startsWith('__')||name==='_'?name.replace(/^_+/,'')+'_':name}
   private name_(s:Sym){
      if(this.scopes.length)this.scopes.at(-1)!.set(s.name,s);else this.globals.set(s.name,s)
      const as=this.safe(s.name);if(as!==s.name)s.as=as
      return s
   }

   /** A whole program, or a piece of one that stands before main(). */
   read(){while(this.now.t!=='end')this.top.push(this.outer());return this}
   /** Lines that stand inside of a function where these names are known. */
   lines(names:Record<string,string>={}){
      this.users=new Set()
      this.scopes=[new Map(),new Map()];for(const [name,ty] of Object.entries(names))this.scopes[0].set(name,{name,ty,kind:'local',assigned:true})
      while(this.now.t!=='end')this.top.push(this.statement())
      return this
   }

   private outer():Node{
      const a=this.at,k=this.now
      if(k.t==='dir'){this.at++;return this.node('dir',a,'void')}
      if(k.t==='hole'){this.at++;if(this.is(';'))this.at++;return this.node('hole',a,'void')}
      if(k.s===';'){this.at++;return this.node('nothing',a,'void')}
      if(k.s==='precision'||k.s==='invariant'&&this.list[this.at+2].s===';'){while(!this.is(';'))this.at++;this.at++;return this.node('nothing',a,'void')}
      if(k.s==='struct')return this.struct()
      const how=new Set<string>();let slot=0
      while(qualifiers.has(this.now.s)||this.is('layout')){
         if(this.is('layout')){while(!this.is(')')){if(this.now.t==='num')slot=+this.now.s;this.at++}this.at++}else how.add(this.take().s)
      }
      const ty=this.type(),name=this.now
      if(this.list[this.at+1].s==='(')return this.fn(a,ty)
      void name
      const kind:Sym['kind']=how.has('uniform')?'uniform':how.has('attribute')||how.has('in')?'in':how.has('out')||how.has('varying')?'out':how.has('const')?'const':'global'
      this.users=new Set()
      const items=this.items(ty,kind,how.has('flat'))
      this.take(';')
      const n=this.node('outer',a,'void',{items,how,uses:this.users})
      for(const i of items){i.sym.node=n;if(kind==='out')i.sym.slot=slot}
      return n
   }
   private struct():Node{
      const a=this.at;this.take('struct');const name=this.take().s,fields=new Map<string,string>();this.take('{')
      while(!this.is('}')){
         while(qualifiers.has(this.now.s))this.at++
         const ty=this.type()
         for(;;){const f=this.take().s;fields.set(f,ty+this.dims());if(!this.is(','))break;this.at++}
         this.take(';')
      }
      this.take('}');this.take(';')
      const n=this.node('struct',a,name,{fields});this.structs.set(name,{node:n,fields});return n
   }
   private type(){
      const k=this.take();if(!this.isType(k.s))throw Error('Not a type: '+k.s+' in '+this.list.slice(Math.max(0,this.at-8),this.at+8).map(x=>x.s).join(' '))
      return k.s+this.dims()
   }
   private dims(){
      let s='';while(this.is('[')){this.at++;let n='';while(!this.is(']'))n+=this.take().s;this.at++;s+=`[${n}]`}
      return s
   }
   private items(ty:string,kind:Sym['kind'],flat=false):{sym:Sym;at:number;init?:Node}[]{
      const out:{sym:Sym;at:number;init?:Node}[]=[]
      for(;;){
         const at=this.at,name=this.take().s,full=ty+this.dims()
         let init:Node|undefined;if(this.is('=')){this.at++;init=this.assign()}
         out.push({sym:this.name_({name,ty:full.endsWith('[]')&&init?init.ty:full,kind,flat}),at,init})
         if(!this.is(','))return out
         this.at++
      }
   }
   private fn(a:number,ret:string):Node{
      const name=this.take().s,params:Sym[]=[];this.take('(')
      this.scopes=[new Map()]
      while(!this.is(')')){
         let by:Sym['by'];while(qualifiers.has(this.now.s)){const q=this.take().s;if(q==='out'||q==='inout')by=q}
         if(this.is('void')){this.at++;break}
         const ty=this.type(),n=this.now.t==='id'?this.take().s:'_'+params.length
         params.push(this.name_({name:n,ty:ty+this.dims(),kind:'param',by}))
         if(this.is(','))this.at++
      }
      this.take(')')
      const all=this.functions.get(name)??[],shape=params.map(p=>p.ty).join(),had=all.find(f=>f.params.map(p=>p.ty).join()===shape)
      const f:Fn=had??{name,as:'',ret,params,uses:new Set()}
      if(!had){
         const twins=this.overloads(name).length;f.as=this.safe(name)+(twins?'_'+params.map(p=>p.ty.replace(/^sampler/,'s').replace('float','f').replace('int','i').replace('vec','v').replace('mat','m').replace(/\W/g,'')).join('_'):'')
         all.push(f);this.functions.set(name,all)
      }
      if(this.is(';')){this.at++;this.scopes=[];return this.node('nothing',a,'void')}
      f.params=params;this.users=f.uses
      const body=this.block(false);this.scopes=[]
      f.body=body
      return f.node=this.node('fn',a,'void',{fn:f,body})
   }
   private block(own=true):Node{
      const a=this.at;this.take('{');if(own)this.scopes.push(new Map())
      const list:Node[]=[];while(!this.is('}'))list.push(this.statement())
      this.at++;if(own)this.scopes.pop()
      return this.node('block',a,'void',{list})
   }
   private startsDecl(){
      const k=this.now;if(k.t!=='id')return false
      if(k.s==='const'||k.s==='highp'||k.s==='mediump'||k.s==='lowp')return true
      return this.isType(k.s)&&this.list[this.at+1].s!=='('&&this.list[this.at+1].s!=='.'&&!(this.list[this.at+1].s==='['&&this.arrayMade())
   }
   private arrayMade(){let i=this.at+1;while(this.list[i].s!==']')i++;return this.list[i+1].s==='('}
   private decl():Node{
      const a=this.at;let fixed=false;while(qualifiers.has(this.now.s))if(this.take().s==='const')fixed=true
      const items=this.items(this.type(),fixed?'const':'local');return this.node('decl',a,'void',{items,fixed})
   }
   private statement():Node{
      const a=this.at,k=this.now
      if(k.t==='dir'){this.at++;return this.node('dir',a,'void')}
      if(k.t==='hole'&&!/^([-+*/%.?=<>&|]|\[)/.test(this.list[this.at+1].s)){this.at++;if(this.is(';'))this.at++;return this.node('hole',a,'void')}
      if(this.is('{'))return this.block()
      if(this.is(';')){this.at++;return this.node('nothing',a,'void')}
      if(k.t==='id')switch(k.s){
         case 'if':{
            this.at++;this.take('(');const c=this.expression();this.take(')')
            const yes=this.inner();let no:Node|undefined
            if(this.is('else')){this.at++;no=this.inner()}
            return this.node('if',a,'void',{c,yes,no})
         }
         case 'for':{
            this.at++;this.take('(');this.scopes.push(new Map())
            const init=this.is(';')?undefined:this.startsDecl()?this.decl():this.expression();this.take(';')
            const c=this.is(';')?undefined:this.expression();this.take(';')
            const step=this.is(')')?undefined:this.expression();this.take(')')
            const body=this.inner();this.scopes.pop()
            return this.node('for',a,'void',{init,c,step,body})
         }
         case 'while':{this.at++;this.take('(');const c=this.expression();this.take(')');const body=this.inner();return this.node('while',a,'void',{c,body})}
         case 'do':{this.at++;const body=this.inner();this.take('while');this.take('(');const c=this.expression();this.take(')');this.take(';');return this.node('do',a,'void',{c,body})}
         case 'return':{this.at++;const e=this.is(';')?undefined:this.expression();this.take(';');return this.node('return',a,'void',{e})}
         case 'discard':case 'break':case 'continue':this.at++;this.take(';');return this.node('word',a,'void')
      }
      if(this.startsDecl()){const d=this.decl();this.take(';');return this.node('line',a,'void',{d})}
      const e=this.expression();this.take(';');return this.node('line',a,'void',{e})
   }
   private inner():Node{this.scopes.push(new Map());const s=this.statement();this.scopes.pop();return s}

   private expression():Node{
      const a=this.at,first=this.assign();if(!this.is(','))return first
      const list=[first];while(this.is(',')){this.at++;list.push(this.assign())}
      return this.node('comma',a,list.at(-1)!.ty,{list})
   }
   private assign():Node{
      const a=this.at,l=this.cond()
      if(this.now.t!=='op'||!setters.has(this.now.s))return l
      const op=this.take().s,r=this.assign();this.mark(l)
      return this.node('assign',a,l.ty,{op,l,r})
   }
   private mark(l:Node){let n=l;while(n.k==='member'||n.k==='index'||n.k==='paren')n=n.o;if(n.k==='id'&&n.sym)n.sym.assigned=true}
   private cond():Node{
      const a=this.at,c=this.binary(0);if(!this.is('?'))return c
      this.at++;const yes=this.assign();this.take(':');const no=this.assign()
      return this.node('cond',a,yes.ty,{c,yes,no})
   }
   private binary(least:number):Node{
      const a=this.at;let l=this.unary()
      for(;;){
         const op=this.now.t==='op'?this.now.s:'',p=power[op];if(p===undefined||p<=least)return l
         this.at++;const r=this.binary(p)
         l=this.node('binary',a,this.mixed(op,l.ty,r.ty),{op,l,r})
      }
   }
   private mixed(op:string,l:string,r:string):string{
      if(power[op]===7||power[op]===6||power[op]<=2)return 'bool'
      const ml=matrix(l),mr=matrix(r)
      if(ml&&mr)return l
      if(ml)return size(r)>1?r:l
      if(mr)return size(l)>1?l:r
      return size(l)>=size(r)?l:r
   }
   private unary():Node{
      const a=this.at,k=this.now
      if(k.t==='op'&&/^([-+!~]|\+\+|--)$/.test(k.s)){this.at++;const o=this.unary();if(k.s.length===2)this.mark(o);return this.node('unary',a,o.ty,{op:k.s,o})}
      let n=this.primary()
      for(;;){
         if(this.is('[')){this.at++;const i=this.expression();this.take(']');n=this.node('index',a,isArray(n.ty)?element(n.ty):matrix(n.ty)?make('float',matrix(n.ty)):base(n.ty),{o:n,i})}
         else if(this.is('.')){
            this.at++;const name=this.take().s
            if(name==='length'&&this.is('(')){this.at++;this.take(')');n=this.node('count',a,'int',{o:n});continue}
            const f=this.fields(n.ty);if(f&&!f.has(name))throw Error(`${n.ty} has no ${name}`)
            n=this.node('member',a,f?f.get(name)!:make(base(n.ty),name.length),{o:n,name,field:!!f})
         }else if(this.is('++')||this.is('--')){const op=this.take().s;this.mark(n);n=this.node('post',a,n.ty,{op,o:n})}
         else return n
      }
   }
   private primary():Node{
      const a=this.at,k=this.take()
      if(k.t==='hole')return this.node('hole',a,'float')
      if(k.t==='num')return this.node('num',a,/[uU]$/.test(k.s)?'uint':/^0[xX]/.test(k.s)||/^\d+$/.test(k.s)?'int':'float')
      if(k.s==='('){const e=this.expression();this.take(')');return this.node('paren',a,e.ty,{o:e})}
      if(k.t!=='id')throw Error('An expression cannot begin with "'+k.s+'": '+this.list.slice(Math.max(0,this.at-14),this.at+8).map(x=>x.pre+x.s).join(''))
      if(k.s==='true'||k.s==='false')return this.node('num',a,'bool')
      if(this.isType(k.s)&&(this.is('(')||this.is('['))){
         let ty=k.s+this.dims();const args=this.args();if(ty.endsWith('[]'))ty=`${element(ty)}[${args.length}]`
         return this.node('make',a,ty,{args})
      }
      if(this.is('('))return this.call(a,k.s)
      const sym=this.find(k.s);if(!sym)throw Error(`Nobody knows ${k.s}: ${this.list.slice(Math.max(0,this.at-12),this.at+6).map(x=>x.pre+x.s).join('')}`)
      if(!this.scopes.some(s=>s.get(k.s)===sym))this.users.add(sym)
      return this.node('id',a,sym.ty,{sym})
   }
   private args(){this.take('(');const list:Node[]=[];while(!this.is(')')){list.push(this.assign());if(this.is(','))this.at++}this.at++;return list}
   private call(a:number,name:string):Node{
      const args=this.args(),own=this.overloads(name)
      if(own.length){
         const f=own.find(f=>f.params.length===args.length&&f.params.every((p,i)=>p.ty===args[i].ty))
         if(!f)throw Error(`No ${name}(${args.map(x=>x.ty).join()}), only ${own.map(f=>'('+f.params.map(p=>p.ty).join()+')').join(' ')}`)
         f.params.forEach((p,i)=>{if(p.by)this.mark(args[i])});this.users.add(f)
         return this.node('call',a,f.ret,{f,args,name})
      }
      return this.node('built',a,this.given(name,args),{name,args})
   }
   private given(name:string,args:Node[]):string{
      const t=args[0]?.ty??'void'
      if(name==='step')return size(args[1].ty)>1?args[1].ty:t
      if(name==='smoothstep')return size(args[2].ty)>1?args[2].ty:t
      if(same.has(name))return t
      if(name==='length'||name==='distance'||name==='dot'||name==='determinant')return 'float'
      if(name==='cross')return 'vec3'
      if(name in relations)return make('bool',size(t))
      if(name==='any'||name==='all'||name==='isnan'||name==='isinf')return 'bool'
      if(name==='not')return t
      if(lookups.has(name))return t==='sampler2DShadow'?'float':t==='isampler2D'?'ivec4':t==='usampler2D'?'uvec4':'vec4'
      if(name==='textureSize')return t==='sampler3D'?'ivec3':'ivec2'
      if(name==='floatBitsToUint')return make('uint',size(t))
      if(name==='floatBitsToInt')return make('int',size(t))
      if(name==='uintBitsToFloat'||name==='intBitsToFloat')return make('float',size(t))
      if(name==='outerProduct')return 'mat'+size(t)
      if(name==='packHalf2x16')return 'uint'
      if(name==='unpackHalf2x16')return 'vec2'
      throw Error(`Nobody knows ${name}(${args.map(x=>x.ty).join()})`)
   }

   // ---- writing

   vertex=false
   /** Where a value from outside is kept. */
   place:(s:Sym)=>string=s=>s.as??s.name
   helpers=new Set<string>()
   private temp=0
   private early:string[]=[]

   private text(i:number){return this.list[i].s}
   /** All that stands between a and b, with the parts in it in the new language. */
   private src(a:number,b:number,parts:readonly {a:number;b:number;s:string}[]){
      let out='',i=a,p=0
      while(i<b){
         const q=parts[p],pre=i===a?'':this.list[i].pre
         if(q&&q.a===i){out+=pre+q.s;i=q.b;p++}else{out+=pre+this.text(i);i++}
      }
      return out
   }
   private part(n:Node,s=this.e(n)){return {a:n.a,b:n.b,s}}
   private pre(i:number){return this.list[i].pre}
   private name(s:Sym):string{
      // A yes or no from outside comes as a number.
      if(s.kind==='uniform')return s.ty==='bool'?`(${this.place(s)}!=0u)`:this.place(s)
      if(s.kind==='param'&&s.by)return `(*${s.as??s.name})`
      return s.as??s.name
   }
   private paren(s:string,n:Node){return n.k==='binary'||n.k==='cond'||n.k==='unary'||n.k==='assign'?`(${s})`:s}
   /** Wide enough for a vector, where the old language let a plain number pass. */
   private wide(n:Node,ty:string){const s=this.e(n);return size(ty)>1&&size(n.ty)===1?`${typed(ty)}(${s})`:s}

   e(n:Node):string{
      switch(n.k){
         case 'hole':return this.text(n.a)
         case 'num':return this.text(n.a).replace(/[fF]$/,m=>/^0[xX]/.test(this.text(n.a))?m:'').replace('U','u')
         case 'id':return this.name(n.sym)
         case 'paren':return this.src(n.a,n.b,[this.part(n.o)])
         case 'member':{
            if(n.field)return this.src(n.a,n.b,[this.part(n.o)])
            if(size(n.o.ty)===1)return n.name.length===1?this.e(n.o):`${typed(n.ty)}(${this.e(n.o)})`
            const o=this.e(n.o),name=n.name.replace(/[stpq]/g,(c:string)=>'xyzw'['stpq'.indexOf(c)])
            return (n.o.k==='binary'||n.o.k==='unary'?`(${o})`:o)+'.'+name
         }
         case 'count':return many(n.o.ty)
         case 'index':{
            const s=this.src(n.a,n.b,[this.part(n.o),this.part(n.i)])
            // In a block of uniforms every element of a list begins at a multiple of sixteen bytes.
            if(n.o.k==='id'&&n.o.sym.kind==='uniform'&&(n.ty==='float'||n.ty==='vec2'))return s+(n.ty==='float'?'.x':'.xy')
            return s
         }
         case 'unary':{
            if(n.op==='+')return this.e(n.o)
            if(n.op.length===2)return this.e(n.o)+n.op
            const o=this.e(n.o);return n.op+(this.pre(n.o.a)&&/^[-+]/.test(o)?' ':'')+(n.o.k==='binary'||n.o.k==='cond'||/^[-+]/.test(o)&&!this.pre(n.o.a)?`(${o})`:o)
         }
         case 'post':return this.e(n.o)+n.op
         case 'binary':return this.two(n)
         case 'cond':return this.either(n)
         case 'make':return this.made(n)
         case 'call':return this.own(n)
         case 'built':return this.built(n)
         case 'assign':throw Error('An assignment in the midst of an expression: '+this.src(n.a,n.b,[]))
         case 'comma':throw Error('A comma in the midst of an expression: '+this.src(n.a,n.b,[]))
      }
      throw Error('What to do with '+n.k)
   }
   private two(n:Node):string{
      const op:string=n.op,l:Node=n.l,r:Node=n.r
      const side=(c:Node)=>{
         const s=this.e(c);if(c.k==='cond')return s
         if(c.k!=='binary')return s
         const p=power[op],q=power[c.op],odd=(x:number)=>x>=3&&x<=5||x===8
         return p<=2&&q<=2&&op!==c.op||odd(p)&&(q!==p||p===8)||odd(q)&&p>5||(p===7||p===6)&&(q===7||q===6)?`(${s})`:s
      }
      const at=l.b
      if(op==='/'&&matrix(l.ty)&&size(r.ty)===1)return `${side(l)}*(1./${this.paren(this.e(r),r)})`
      if((op==='=='||op==='!=')&&size(l.ty)>1)return `${op==='=='?'all':'any'}(${side(l)}${op}${side(r)})`
      if(op==='^^')return `(${this.e(l)})!=(${this.e(r)})`
      let right=side(r);if((op==='<<'||op==='>>')&&r.ty==='int'&&r.k!=='num')right=`u32(${this.e(r)})`
      const gap=this.pre(r.a)||(/^-/.test(right)&&op==='-'?' ':'')
      return side(l)+this.pre(at)+op+gap+right
   }
   private either(n:Node):string{
      const {c,yes,no}=n as unknown as {c:Node;yes:Node;no:Node}
      if(!size(n.ty)){
         // Matrices and structures cannot be chosen from: that takes a line of its own before this one.
         const t='way'+this.temp++
         this.early.push(`var ${t}: ${typed(n.ty)};if(${this.e(c)}){${t}=${this.e(yes)};}else{${t}=${this.e(no)};}`)
         return t
      }
      // The first two must be of one kind to the letter: a bare number is, any other mixture never was allowed.
      return `select(${this.e(no)},${this.e(yes)},${this.e(c)})`
   }
   private made(n:Node):string{
      const args:Node[]=n.args,ty:string=n.ty,m=matrix(ty),w=typed(ty)
      if(isArray(ty)||!plain.has(ty))return `${w}(${args.map(a=>this.e(a)).join(',')})`
      if(m){
         const o=args[0],k=matrix(o.ty)
         if(k===m)return this.paren(this.e(o),o)
         if(k>m){const s=this.paren(this.e(o),o);return `${w}(${Array.from({length:m},(_,i)=>`${s}[${i}].${'xyzw'.slice(0,m)}`).join(',')})`}
         if(k)throw Error('A matrix out of a smaller one: '+this.src(n.a,n.b,[]))
         if(args.length===1&&size(o.ty)===1){const s=this.e(o);return `${w}(${Array.from({length:m*m},(_,i)=>i%(m+1)?'0.':s).join(',')})`}
         if(args.length===1&&m===2){const s=this.paren(this.e(o),o);return `${w}(${s}.xy,${s}.zw)`}
         return `${w}(${args.map(a=>this.number(a)).join(',')})`
      }
      const n_=size(ty)
      if(args.length===1){
         const a=args[0],k=size(a.ty)
         if(n_===1)return a.ty===ty?this.paren(this.e(a),a):k>1?`${w}(${this.paren(this.e(a),a)}.x)`:`${w}(${this.e(a)})`
         if(k>n_){const s=this.paren(this.e(a),a)+'.'+'xyzw'.slice(0,n_);return base(a.ty)===base(ty)?s:`${w}(${s})`}
         if(k===n_&&a.ty===ty)return this.paren(this.e(a),a)
         return `${w}(${k===1?this.number(a,base(ty)):this.e(a)})`
      }
      return `${w}(${this.joined(args,a=>this.number(a,base(ty)),n)})`
   }
   private joined(args:Node[],f:(a:Node)=>string,n:Node){let s='';args.forEach((a,i)=>{s+=(i?',':'')+(i?this.pre(a.a):'')+f(a)});void n;return s}
   /** Whole numbers among broken ones: only those written out by hand fit in anywhere. */
   private number(a:Node,b='float'){
      const s=this.e(a);if(base(a.ty)===b||a.k==='num'&&a.ty==='int')return s
      return `${typed(make(b,size(a.ty)))}(${s})`
   }
   private lent(a:Node):string{let n=a;while(n.k==='paren')n=n.o;return n.k==='id'&&n.sym.kind==='param'&&n.sym.by?n.sym.as??n.sym.name:'&'+this.e(n)}
   private own(n:Node):string{
      const f:Fn=n.f,args:Node[]=n.args
      const s=args.map((a,i)=>{
         const p=f.params[i];if(sampler(p.ty)){const t=this.e(a);return `${t},${t}_s`}
         return p.by?this.lent(a):this.e(a)
      })
      return `${f.as}(${s.map((x,i)=>(i?','+this.pre(args[i].a):'')+x).join('')})`
   }
   private built(n:Node):string{
      const name:string=n.name,args:Node[]=n.args,s=(i:number)=>this.e(args[i]),t=args[0]?.ty
      const as=(w:string)=>`${w}(${this.joined(args,a=>this.e(a),n)})`
      if(name in relations){const l=this.paren(s(0),args[0]),r=this.paren(s(1),args[1]);return `(${l}${relations[name]}${r})`}
      if(lookups.has(name)||name==='textureSize')return this.look(name,args)
      switch(name){
         case 'min':case 'max':case 'clamp':case 'step':case 'smoothstep':case 'pow':
            return `${name}(${args.map((a,i)=>(i?','+this.pre(a.a):'')+this.wide(a,n.ty)).join('')})`
         case 'mix':
            if(base(args[2].ty)==='bool')return `select(${s(0)},${s(1)},${s(2)})`
            return `mix(${this.wide(args[0],n.ty)},${this.pre(args[1].a)}${this.wide(args[1],n.ty)},${this.pre(args[2].a)}${s(2)})`
         case 'mod':{const k=size(t);this.helpers.add('mod'+k);return `mod${k}(${s(0)},${this.wide(args[1],t)})`}
         case 'atan':return as(args.length===2?'atan2':'atan')
         case 'inversesqrt':return as('inverseSqrt')
         case 'dFdx':return as('dpdx')
         case 'dFdy':return as('dpdy')
         case 'faceforward':return as('faceForward')
         case 'roundEven':return as('round')
         case 'not':return '!'+this.paren(s(0),args[0])
         case 'isnan':{const x=this.paren(s(0),args[0]);return `(${x}!=${x})`}
         case 'isinf':return `(abs(${s(0)})>3.4e38)`
         case 'floatBitsToUint':case 'floatBitsToInt':case 'uintBitsToFloat':case 'intBitsToFloat':return `bitcast<${typed(n.ty)}>(${s(0)})`
         case 'packHalf2x16':return as('pack2x16float')
         case 'unpackHalf2x16':return as('unpack2x16float')
         case 'matrixCompMult':throw Error('matrixCompMult is not there')
         case 'inverse':this.helpers.add('inverse'+matrix(t));return as('inverse'+matrix(t))
      }
      return as(name)
   }
   private look(name:string,args:Node[]):string{
      const m=this.e(args[0]),ty=args[0].ty,rest=args.slice(1).map(a=>this.e(a))
      if(name==='textureSize')return `vec${ty==='sampler3D'?3:2}i(textureDimensions(${m},${rest[0]??'0'}))`
      if(name==='texelFetch')return `textureLoad(${m},${rest.join(',')})`
      if(ty==='sampler2DShadow'){const p=this.paren(rest[0],args[1]);return `textureSampleCompareLevel(${m},${m}_s,${p}.xy,${p}.z)`}
      if(name==='textureGrad')return `textureSampleGrad(${m},${m}_s,${rest.join(',')})`
      if(name==='textureLod'||name==='texture2DLodEXT')return `textureSampleLevel(${m},${m}_s,${rest.join(',')})`
      if(this.vertex)return `textureSampleLevel(${m},${m}_s,${rest[0]},0.)`
      return rest.length>1?`textureSampleBias(${m},${m}_s,${rest.join(',')})`:`textureSample(${m},${m}_s,${rest[0]})`
   }

   /** One statement, with the lines before it that it could not do without. */
   private line(n:Node):string{
      const kept=this.early;this.early=[]
      const s=this.st(n),before=this.early.join('');this.early=kept
      return before+s
   }
   private braces(n:Node):string{const s=this.line(n);return n.k==='block'?s:`{${s}}`}
   private st(n:Node):string{
      switch(n.k){
         case 'dir':case 'hole':return this.src(n.a,n.b,[])
         case 'nothing':return ''
         case 'block':{
            const l=n.list as Node[],end=l.findIndex(s=>s.k==='return')
            // What stands behind the way out is never done, and the browser says so every time.
            if(end>=0&&end<l.length-1&&!l.slice(end).some(s=>s.k==='dir'||s.k==='hole'))return `{${l.slice(0,end+1).map(s=>this.line(s)).join('\n')}}`
            return this.src(n.a,n.b,l.map(s=>this.part(s,this.line(s))))
         }
         case 'word':return this.src(n.a,n.b,[])
         case 'return':return n.e?`return ${this.e(n.e)};`:'return;'
         case 'line':return n.d?this.vars(n.d)+';':this.act(n.e)+';'
         case 'if':{
            const no:Node|undefined=n.no
            return `if(${this.e(n.c)})${this.braces(n.yes)}`+(no?`else${no.k==='if'&&!this.risky(no)?' '+this.st(no):this.braces(no)}`:'')
         }
         case 'for':{
            const init=n.init?n.init.k==='decl'?this.vars(n.init,true):this.act(n.init):'',step=n.step?this.act(n.step):''
            if(init.includes(';')||step.includes(';')){
               // Two counters in one loop: one of them goes before it, and what both do goes to its end.
               const parts=init.split(';')
               return `{${parts.join(';')};loop{if(!(${n.c?this.e(n.c):'true'})){break;}${this.braces(n.body)}continuing{${step};}}}`
            }
            return `for(${init};${n.c?this.e(n.c):''};${step})${this.braces(n.body)}`
         }
         case 'while':return `while(${this.e(n.c)})${this.braces(n.body)}`
         case 'do':return `loop{${this.braces(n.body)}if(!(${this.e(n.c)})){break;}}`
      }
      throw Error('What to do with '+n.k)
   }
   private risky(n:Node){const kept=this.early,temp=this.temp;this.early=[];this.e(n.c);const yes=this.early.length>0;this.early=kept;this.temp=temp;return yes}
   private vars(n:Node,loop=false):string{
      let s='';const items=n.items as {sym:Sym;at:number;init?:Node}[]
      items.forEach((i,k)=>{
         const {sym,init}=i,word=loop||sym.assigned||!init||isArray(sym.ty)?'var':'let',gap=k?this.pre(i.at):''
         s+=(k?';'+gap:'')+`${word} ${sym.as??sym.name}`
         if(init)s+=this.pre(i.at+1)+'='+this.pre(init.a)+this.e(init);else s+=`: ${typed(sym.ty)}`
      })
      return s
   }
   private act(n:Node):string{
      if(n.k==='comma')return (n.list as Node[]).map(x=>this.act(x)).join(';')
      if(n.k==='paren')return this.act(n.o)
      if(n.k==='post')return this.e(n)
      if(n.k==='unary'&&n.op.length===2)return this.e(n.o)+n.op
      if(n.k==='call')return this.e(n)
      if(n.k!=='assign')return `_=${this.e(n)}`
      const l:Node=n.l,r:Node=n.r,op:string=n.op
      if(r.k==='assign')return this.act(r)+';'+this.set(l,op,this.e(r.l),r)
      // Whoever chooses a matrix or a structure does it in a line of his own.
      if(r.k==='cond'&&!size(r.ty))return `if(${this.e(r.c)}){${this.set(l,op,this.e(r.yes),r.yes)};}else{${this.set(l,op,this.e(r.no),r.no)};}`
      return this.set(l,op,this.e(r),r)
   }
   private set(l:Node,op:string,value:string,r:Node):string{
      const gap=this.pre(r.a)
      if(op!=='='&&size(l.ty)===1&&base(l.ty)==='float'&&matrix(r.ty))throw Error('A matrix into a number')
      if(l.k==='member'&&!l.field&&l.name.length>1){
         const o=this.e(l.o),n=size(l.o.ty),names=l.name.replace(/[rstpgba]/g,(c:string)=>({r:'x',g:'y',b:'z',a:'w',s:'x',t:'y',p:'z',q:'w'} as Record<string,string>)[c]) as string
         const w=typed(l.o.ty),bin=op==='='?value:`${o}.${names}${op.slice(0,-1)}${this.paren(value,r)}`
         const whole='xyzw'.slice(0,n)
         if(names===whole)return `${o}=${bin}`
         const wideValue=size(r.ty)===1&&op==='='?`${typed(l.ty)}(${bin})`:bin
         if(whole.startsWith(names))return `${o}=${w}(${wideValue},${o}.${whole.slice(names.length)})`
         if(whole.endsWith(names))return `${o}=${w}(${o}.${whole.slice(0,n-names.length)},${wideValue})`
         const t='part'+this.temp++
         this.early.push(`let ${t}=${wideValue};`)
         return `${o}=${w}(${[...whole].map(c=>names.includes(c)?`${t}.${'xyzw'[names.indexOf(c)]}`:`${o}.${c}`).join(',')})`
      }
      if(op!=='='&&op!=='+='&&op!=='-='&&matrix(l.ty)&&matrix(r.ty)){const o=this.e(l);return `${o}=${o}${op.slice(0,-1)}${this.paren(value,r)}`}
      if(op==='*='&&matrix(r.ty)){const o=this.e(l);return `${o}=${o}*${this.paren(value,r)}`}
      if(op==='/='&&matrix(l.ty)){const o=this.e(l);return `${o}=${o}*(1./${this.paren(value,r)})`}
      if((op==='<<='||op==='>>=')&&r.ty==='int'&&r.k!=='num')value=`u32(${value})`
      const spread=op==='='&&size(l.ty)>1&&size(r.ty)===1?`${typed(l.ty)}(${value})`:value
      return `${this.e(l)}${this.pre(l.b)}${op}${gap}${spread}`
   }

   fnText(f:Fn):string{
      this.temp=0
      const changed=f.params.filter(p=>p.assigned&&!p.by)
      const params=f.params.map(p=>{
         const n=p.as??p.name
         return sampler(p.ty)?`${n}:${typed(p.ty)},${n}_s:${p.ty==='sampler2DShadow'?'sampler_comparison':'sampler'}`:p.by?`${n}:ptr<function,${typed(p.ty)}>`:`${changed.includes(p)?n+'_in':n}:${typed(p.ty)}`
      }).join(',')
      const body=this.st(f.body!),inits=changed.map(p=>`var ${p.as??p.name}=${p.as??p.name}_in;`).join('')
      return `fn ${f.as}(${params})${f.ret==='void'?'':`->${typed(f.ret)}`}${inits?'{'+inits+body.slice(1):body}`
   }
   outerText(n:Node):string{
      switch(n.k){
         case 'dir':case 'hole':return this.src(n.a,n.b,[])
         case 'nothing':return ''
         case 'struct':return `struct ${n.ty}{${[...(n.fields as Map<string,string>)].map(([k,t])=>`${k}:${typed(t)}`).join(',')}}`
         case 'fn':return this.fnText(n.fn)
         case 'outer':return (n.items as {sym:Sym;init?:Node}[]).filter(i=>i.sym.kind==='const'||i.sym.kind==='global').map(i=>this.global(i.sym)).join('\n')
      }
      throw Error('What to do with '+n.k)
   }
   global(s:Sym):string{
      const i=(s.node!.items as {sym:Sym;init?:Node}[]).find(i=>i.sym===s)!,name=s.as??s.name
      if(s.kind==='const')return `const ${name}: ${typed(s.ty)}=${this.e(i.init!)};`
      return `var<private> ${name}: ${typed(s.ty)}${i.init?'='+this.e(i.init):''};`
   }

   /** All that `main` cannot do without, in the order it was written. */
   reach(from='main'){
      const seen=new Set<Sym|Fn>(),structs=new Set<string>(),need=(ty:string)=>{
         const n=isArray(ty)?element(ty):ty,s=this.structs.get(n);if(!s||structs.has(n))return
         for(const f of s.fields.values())need(f);structs.add(n)
      }
      const walk=(x:Sym|Fn)=>{
         if(seen.has(x))return;seen.add(x)
         if('params' in x){for(const u of x.uses)walk(u);need(x.ret);for(const p of x.params)need(p.ty);if(x.body)this.each(x.body,n=>{if(n.k==='decl')for(const i of n.items)need(i.sym.ty)})}
         else{need(x.ty);for(const u of (x.node?.uses as Set<Sym|Fn>|undefined)??[])walk(u)}
      }
      const main=this.functions.get(from)?.[0];if(!main)throw Error('There is no '+from+'()')
      walk(main);return {seen,structs}
   }
   private each(n:Node,f:(n:Node)=>void){
      f(n);for(const v of Object.values(n)){
         if(Array.isArray(v)){for(const x of v)if(x&&typeof x==='object'&&'k' in x)this.each(x as Node,f)}
         else if(v&&typeof v==='object'&&'k' in v&&'a' in v)this.each(v as Node,f)
      }
   }
}

/** What the new language has no word for. */
export const helpers:Record<string,string>={
   mod1:'fn mod1(x:f32,y:f32)->f32{return x-y*floor(x/y);}',
   mod2:'fn mod2(x:vec2f,y:vec2f)->vec2f{return x-y*floor(x/y);}',
   mod3:'fn mod3(x:vec3f,y:vec3f)->vec3f{return x-y*floor(x/y);}',
   mod4:'fn mod4(x:vec4f,y:vec4f)->vec4f{return x-y*floor(x/y);}',
   inverse2:'fn inverse2(m:mat2x2f)->mat2x2f{return mat2x2f(m[1][1],-m[0][1],-m[1][0],m[0][0])*(1./determinant(m));}',
   inverse3:'fn inverse3(m:mat3x3f)->mat3x3f{let a=cross(m[1],m[2]);let b=cross(m[2],m[0]);let c=cross(m[0],m[1]);return transpose(mat3x3f(a,b,c))*(1./dot(m[0],a));}'
}

export interface Program{
   /** Functions, constants and variables. `main` is called by whoever makes an entry point around it. */
   text:string
   uniforms:Sym[]
   /** Textures, by name. Each has a sampler with the same name and `_s`. */
   maps:Sym[]
   ins:Sym[]
   outs:Sym[]
   builtins:Set<string>
   main:string
}
const gl:Record<string,string>={gl_Position:'vec4',gl_PointSize:'float',gl_FragCoord:'vec4',gl_FrontFacing:'bool',gl_FragColor:'vec4',gl_FragDepth:'float',gl_VertexID:'int',gl_InstanceID:'int',gl_PointCoord:'vec2'}

/** One stage of a program. `place` says where a value from outside is to be found, or nothing if it is a texture. */
export function translate(text:string,vertex:boolean,defines:Record<string,string|number|boolean>,place:(s:Sym)=>string):Program{
   const u=new Unit(preprocess(text,defines));u.vertex=vertex;u.place=s=>sampler(s.ty)?s.name:place(s)
   for(const [name,ty] of Object.entries(gl))u.globals.set(name,{name,ty,kind:'builtin'})
   u.read()
   const {seen,structs}=u.reach(),out:string[]=[],uniforms:Sym[]=[],maps:Sym[]=[],ins:Sym[]=[],outs:Sym[]=[],builtins=new Set<string>()
   for(const name of structs)out.push(u.outerText(u.structs.get(name)!.node))
   for(const s of u.globals.values()){
      if(!seen.has(s))continue
      if(s.kind==='uniform')(sampler(s.ty)?maps:uniforms).push(s)
      else if(s.kind==='in')ins.push(s)
      else if(s.kind==='out')outs.push(s)
      else if(s.kind==='builtin'){builtins.add(s.name);out.push(`var<private> ${s.name}: ${typed(s.ty)};`)}
      else out.push(u.global(s))
      if(s.kind==='in'||s.kind==='out')out.push(`var<private> ${s.as??s.name}: ${typed(s.ty)};`)
   }
   for(const all of u.functions.values())for(const f of all)if(seen.has(f)&&f.body){if(f.name==='main')f.as='main_';out.push(u.fnText(f))}
   return {text:[...[...u.helpers].map(h=>helpers[h]),...out].join('\n'),uniforms,maps,ins,outs,builtins,main:'main_'}
}
