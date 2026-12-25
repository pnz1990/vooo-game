// node tools/jerks.mjs banana : what moves in steps instead of smoothly?
// Stands at every place for a second and follows whatever is in the picture, one
// frame after the other: things that stop and go, and things that leap ahead of
// their own pace. Eyelids do both. Env ALL=1, SHARE=0/2, PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='banana',out]=process.argv.slice(2),port=+(process.env.PORT||5400+Math.floor(Math.random()*180))
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:{width:320,height:220}});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const r=await p.evaluate(async([a,b,all])=>{const {run,g}=island,V=run.hero.p.constructor,o={east:0,north:0,dash:false,soft:false,jump:false,hold:false,interact:false,guard:false,bonk:false,shoot:false}
 if(all){run.journal.completed=Math.max(...run.book.places.map(o=>o.area??0));for(const p of [...run.book.places,...run.book.items])if(typeof p.id==='string')run.journal.flags.add(p.id)}
 const spots=[];for(const p of run.book.places)if(!spots.some(q=>q.distanceTo(p.at)<16))spots.push(p.at.clone())
 const found=new Map(),T0=performance.now();let done=0
 for(const at of spots.filter((_,i)=>i%b===a)){if(performance.now()-T0>38000)break
  const y=run.floor.surface(at.x+.9,at.z,at.y+.8);if(Math.abs(y-at.y)>2)continue
  run.trail.scene=undefined;run.spill=undefined;run.down=0;run.hero.immune=99;island.locate(new V(at.x+.9,y+.02,at.z),1,.2);for(let i=0;i<30;i++)island.move(o,1/60,false)
  if(run.spill)continue;done++
  const tracks=new Map(),lists=new Map(),F=60,skip=new Set();for(const q of g.visibility?.groups??[]){skip.add(q.mesh);skip.add(q.low)}
  for(let f=0;f<F;f++){run.hero.immune=99;island.move(o,1/60,true);
   g.scene.traverseVisible(m=>{if(!(m.isMesh||m.isPoints||m.isLight||m.isBone)||skip.has(m)||/gems/i.test(m.name))return
     const name=(m.name||m.parent?.name||m.parent?.parent?.name||'?')
     if(m.isInstancedMesh){if(!m.count)return;const n=Math.min(m.count,40),ar=m.instanceMatrix.array,now=new Float32Array(ar.subarray(0,n*16)),k=m.uuid+'|'+name,L=lists.get(k)??{old:null,d:[]};lists.set(k,L)
       if(L.old){let worst=0;for(let i=0;i<n;i++){let best=9,bj=-1;for(let j=0;j<L.old.length/16;j++){const q=Math.abs(now[i*16+12]-L.old[j*16+12])+Math.abs(now[i*16+13]-L.old[j*16+13])+Math.abs(now[i*16+14]-L.old[j*16+14]);if(q<best){best=q;bj=j}}
          if(best<.6){let s=best;for(const c of [0,2,5,8])s+=.4*Math.abs(now[i*16+c]-L.old[bj*16+c]);worst=Math.max(worst,s)}}L.d.push(worst)}
       L.old=now;return}
     const ar=m.matrixWorld.elements,k=m.uuid+'|'+name;let t=tracks.get(k);if(!t)tracks.set(k,t=[]);t.push([f,ar[12],ar[13],ar[14],ar[0],ar[2],ar[5],ar[8]])})}
  const judge=(k,d)=>{const mov=d.filter(v=>v>2e-5).length,max=Math.max(...d);if(max<.003||mov<4)return
   let flips=0,was=d[0]>2e-5;for(const v of d){const n=v>2e-5;if(n!==was)flips++;was=n}
   const jumps=d.filter((v,i)=>i>1&&i<d.length-2&&v>.06&&v>6*Math.max(d[i-1],d[i-2],d[i+1],d[i+2])+.02).length
   if(flips>=6||jumps>=1){const n=k.split('|')[1],q=found.get(n)??{n:0,flips:0,jumps:0,max:0,at:''};q.n++;q.flips=Math.max(q.flips,flips);q.jumps=Math.max(q.jumps,jumps);if(max>q.max){q.max=max;q.at=at.toArray().map(v=>v.toFixed(0)).join(' ')}found.set(n,q)}}
  for(const [k,L] of lists)if(L.d.length>=F-1)judge(k,L.d)
  for(const [k,t] of tracks){if(t.length<F)continue
   const d=[];for(let i=1;i<F;i++){let s=0;for(let c=1;c<4;c++)s+=Math.abs(t[i][c]-t[i-1][c]);for(let c=4;c<8;c++)s+=.4*Math.abs(t[i][c]-t[i-1][c]);d.push(s)}
   judge(k,d)}}
 return {done,of:spots.length,found:[...found].sort((x,y)=>y[1].max-x[1].max)}},[...(process.env.SHARE??'0/1').split('/').map(Number),!!process.env.ALL])
   console.log(name,'places',r.done,'of',r.of)
   for(const [n,q] of r.found)console.log(`  ${n}: ${q.n}x, stops and goes ${q.flips}, leaps ${q.jumps}, biggest ${q.max.toFixed(3)} at ${q.at}`)
}finally{await b.close();await server.close()}
