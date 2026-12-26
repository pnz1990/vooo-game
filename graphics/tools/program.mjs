// A check is a program: itself and all it reaches. `keyOf` bundles it, with whatever it never calls left out, and gives
// back the hash of that. The same program has the same result, in whichever work tree and on whichever branch it lies.
//
// No shader is ever compiled in a check, so their text does not count, unless the check or one of its helpers speaks of
// them. A check that reads files says which, in a line of its own: `// reads: world/stage/relief.ts berry/game`. One that
// reads some without saying so has no key.
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {join,relative,resolve} from 'node:path'

const require=createRequire(resolve(import.meta.dirname,'../package.json')),at=(name,from,to)=>import(require.resolve(name).replace(from,to))
const {rolldown}=await at('rolldown',/index\.cjs$/,'index.mjs'),{parseAst}=await at('rolldown/parseAst',/\.cjs$/,'.mjs')
export const list=dir=>readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1).flatMap(e=>e.isDirectory()?list(join(dir,e.name)):[join(dir,e.name)])

const glsl=/\bvec[234]\(|\bgl_\w+|\b(uniform|varying|attribute|in|out) +(float|int|bool|vec[234]|mat[234]|sampler\w+) |\bsmoothstep\(/
// The same source with every piece of shader taken out. What stands in ${} stays: that is script.
export function unshaded(code){
   if(!glsl.test(code))return code
   const cuts=[],visit=n=>{
      if(!n||typeof n!=='object')return
      if(Array.isArray(n)){for(const o of n)visit(o);return}
      if(n.type==='TemplateLiteral'&&glsl.test(n.quasis.map(q=>q.value.raw).join(' ')))for(const q of n.quasis)cuts.push([code.indexOf(q.value.raw,q.start),q.value.raw.length])
      if(n.type==='Literal'&&typeof n.value==='string'&&glsl.test(n.value))cuts.push([n.start+1,n.end-n.start-2])
      for(const k in n)if(k!=='type'&&k!=='start'&&k!=='end')visit(n[k])
   }
   visit(parseAst(code,{lang:'ts'}).body)
   let out='',done=0
   for(const [i,l] of cuts.sort((a,b)=>a[0]-b[0]))if(i>=done){out+=code.slice(done,i);done=i+l}
   return out+code.slice(done)
}
const known=new Map(),dull={name:'unshaded',transform(code,id){
   if(id.includes('node_modules')||!id.endsWith('.ts'))return null
   if(!known.has(id))known.set(id,unshaded(code))
   return {code:known.get(id),map:null}
}}
const speaks=/(vertex|fragment)Shader|glsl/i,helpers=(file,seen=new Set())=>{
   if(seen.has(file)||!existsSync(file))return seen
   seen.add(file);for(const [,to] of readFileSync(file,'utf8').matchAll(/(?:from|import\() ?'(\.\/[^']+)'/g))helpers(join(file,'..',to+'.ts'),seen)
   return seen
}
export const aboutShaders=file=>[...helpers(file)].some(f=>speaks.test(readFileSync(f,'utf8')))
// Bundles say where each module lay. That is no part of the program.
const place=/^\/\/(#(end)?region\b)?.*\.(ts|js|mjs|cjs|css|json)$|^\/\/#endregion$/gm
export async function keyOf(root,file){
   // What every one of them stands on: the runner, its settings, and this way of counting.
   const h=createHash('sha256').update(['5',process.version.split('.')[0],JSON.parse(readFileSync(require.resolve('vitest/package.json'),'utf8')).version,readFileSync(join(root,'vite.config.ts'),'utf8')].join('\n'))
   const whole=join(root,file),b=await rolldown({input:whole,cwd:root,platform:'node',external:[/^vitest/,/^node:/],logLevel:'silent',moduleTypes:{'.css':'empty'},plugins:aboutShaders(whole)?[]:[dull]})
   const {output}=await b.generate({format:'esm',comments:false,entryFileNames:'[name].js',chunkFileNames:'[name].js'}),said=/^\/\/ reads: (.+)$/m.exec(readFileSync(whole,'utf8'))
   await b.close()
   if(!said&&output.some(c=>c.imports?.some(i=>/^node:(fs|child_process)/.test(i))))return undefined
   for(const c of output)h.update(c.fileName).update((c.code??String(c.source)).replace(place,''))
   for(const p of said?said[1].trim().split(/\s+/):[]){
      const o=join(root,p);if(!existsSync(o)){h.update(p+' is not there');continue}
      for(const f of statSync(o).isDirectory()?list(o):[o])h.update(relative(root,f)).update(readFileSync(f))
   }
   return h.digest('hex').slice(0,24)
}
