// node tools/apple.mjs <build> [isles] : every shader of the game through Safari's own compiler, the way an iPhone gets them.
// One paint that Safari refuses and the whole picture is black there, and no iPhone stands beside this machine. The compiler
// is WebKit's `wgslc`; it is looked for in WGSLC, or in ~/.cache/vooo/wgslc (the program, and `lib` beside it). Without it
// this says so and lets everything pass. To build it: a sparse checkout of WebKit (Source/WTF, Source/bmalloc, Source/cmake,
// Source/WebGPU/WGSL), a Source/CMakeLists.txt that only adds bmalloc, WTF and WebGPU/WGSL, an empty Tools/CMakeLists.txt,
// WebKit::JavaScriptCore replaced by WebKit::WTF in WGSL/CMakeLists.txt, clang 20 or later, ICU; then
//    cmake -G Ninja -DPORT=JSCOnly -DUSE_SYSTEM_MALLOC=ON -DDEVELOPER_MODE=OFF … && ninja wgslc
import {execFile} from 'node:child_process'
import {existsSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
const [,,build='dist/game',isles='berry,volcano,cherry,banana,grape,cotton']=process.argv,bin=process.env.WGSLC??join(homedir(),'.cache/vooo/wgslc/wgslc')
if(!existsSync(bin)){console.log('no compiler of Safari on this machine: nothing was looked at');process.exit(0)}
const root=await serve(build),b=await chrome(),all=new Map()
for(const name of isles.split(',')){
   const p=await b.newPage({viewport:{width:402,height:760}})
   await p.addInitScript(()=>{window.codes=[];const D=GPUDevice.prototype,was=D.createShaderModule;D.createShaderModule=function(d){window.codes.push([d.label??'',d.code]);return was.call(this,d)}})
   await p.goto(root+name+'/?qa&native&hand');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:90000})
   const codes=await p.evaluate(async()=>{const I=window.island,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false};window.stage.send('begin');for(let i=0;i<30;i++){I.move(still,1/60,true);await new Promise(r=>setTimeout(r))}return window.codes})
   for(const [l,c] of codes)(all.get(c)??all.set(c,{l,isles:new Set}).get(c)).isles.add(name)
   await p.close()
}
await b.close()
const room=mkdtempSync(join(tmpdir(),'apple-')),list=[...all],bad=new Map();let at=0
await Promise.all([0,1,2,3,4,5].map(async()=>{while(at<list.length){
   const i=at++,[code,{l,isles}]=list[i],f=join(room,i+'.wgsl');writeFileSync(f,code)
   await new Promise(done=>execFile(bin,['--dump-generated-code',f],{maxBuffer:1<<28,timeout:60000,env:{...process.env,LD_LIBRARY_PATH:join(dirname(bin),'lib')}},(e,out,err)=>{
      if(e){const why=(err+(out.length<2000?out:'')||e.message).replaceAll(f,'').replace(/\s+/g,' ').slice(0,300);(bad.get(why)??bad.set(why,[]).get(why)).push(`${l} (${[...isles].join(', ')})`)}done()}))
}}))
rmSync(room,{recursive:true,force:true})
const n=[...bad.values()].flat().length;console.log(`${list.length} shaders, ${n} refused`);for(const [why,l] of bad)console.log(l.length+' x',why,'\n    ',l.slice(0,5).join(' | '))
process.exit(n?1:0)
