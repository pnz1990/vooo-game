// node tools/solid-bake.mjs banana [x0 x1 n0 n1] > part.json : bodies for all that stands still and can be
// walked through. Walks, adds them to the floor of the page, and walks again. Env ROUNDS, GRID, RADIUS, SKIP.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {names} from './solid-names.mjs'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='banana',...area]=process.argv.slice(2),port=+(process.env.PORT||5391)
const skip=/^\s+all:'(.*)'\}/m.exec(readFileSync('tools/solid-audit.mjs','utf8'))[1]+(process.env.SKIP?'|'+process.env.SKIP:'')
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:{width:480,height:270}});p.on('pageerror',e=>console.error('ERR',e.message));p.on('console',m=>{if(m.text().startsWith('bake'))console.error(m.text())})
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const r=await p.evaluate(async([area,skip,radius,grid,rounds,flags,leave,only])=>{
      const measured=n=>!(leave&&new RegExp(leave).test(n)||only&&!new RegExp(only).test(n))
      const {flood}=await import('/tools/flood.ts'),{poses,partOf,shapesOf}=await import('/tools/bodies.ts'),{bodiesOf}=await import('/src/gameplay/bodies.ts'),I=window.island,{run,g}=I,S=window.stage
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      const still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
      const go=n=>{for(let i=0;i<n;i++)I.move(still,1/60);I.draw()}
      // What ever moves is seen by looking twice, with other deeds done.
      go(20);const before=poses(g.scene)
      const had=[...run.journal.flags];for(const f of flags)run.journal.flags.add(f);go(97);const after=poses(g.scene)
      for(const f of flags)if(!had.includes(f))run.journal.flags.delete(f)
      go(5)
      const moved=k=>{const a=before.get(k),b=after.get(k);return !a||!b||a.some((v,i)=>Math.abs(v-b[i])>.004)}
      const all=[...run.book.items,...run.book.places].map(o=>o.at.clone()),[x0,x1,n0,n1]=area
      const seeds=area.length?all.filter(v=>v.x>=x0&&v.x<x1&&-v.z>=n0&&-v.z<n1):all
      const low=Math.min(...all.map(v=>v.y))-3,own=[g.room?.hero,...(run.patrol??run.enemies??[]).map(e=>e.root)].filter(o=>o?.traverse)
      const out={},moves={},left={},seen=new Set()
      for(let k=0;k<rounds;k++){
         const made=[],t0=performance.now(),f=flood({scene:g.scene,floor:run.floor,seeds,skip:new RegExp(skip,'i'),low,own,radius:radius||undefined,grid})
         let fresh=0,rest=0,hidden=0
         // What is hidden from there is not in the way: the island does not draw a
         // house from outside while he is in it.
         const shown=new Map(),spots=new Map()
         f.touched=f.touched.filter(t=>measured(t.name))
         for(const t of f.touched){const q=t.spot.map(v=>Math.round(v)).join();if(!spots.has(q))spots.set(q,[]);spots.get(q).push(t)}
         for(const l of spots.values()){
            for(let k=0;k<4;k++){
               I.locate(run.hero.p.clone().fromArray(l[0].spot),k*Math.PI/2,.2);I.draw()
               for(const t of l){let ok=t.mesh.layers.isEnabled(0);for(let o=t.mesh;o;o=o.parent)if(!o.visible)ok=false;shown.set(t,(shown.get(t)??0)+(ok?1:0))}
            }
         }
         // And of a tree only that is needed which he can get to.
         const columns=new Map()
         for(const [x,y,n] of f.places){const q=Math.floor(x)+','+Math.floor(n);if(!columns.has(q))columns.set(q,new Set());columns.get(q).add(Math.round(y*2)/2)}
         const near=s=>{
            const [x0,x1,n0,n1,y0,y1]=s.length===7?s.slice(1):[s[1]-s[3],s[1]+s[3],s[2]-s[3],s[2]+s[3],s[4],s[5]],e=.03
            // Something on the plan holds there already.
            if(run.floor.boxes?.at)for(const b of run.floor.boxes.at((x0+x1)/2,(n0+n1)/2))if(!b.when&&!b.unless&&x0>b.x0-e&&x1<b.x1+e&&n0>b.n0-e&&n1<b.n1+e&&y0>b.y0-e&&y1<b.y1+e)return false
            for(let i=Math.floor(x0-.7);i<=Math.floor(x1+.7);i++)for(let j=Math.floor(n0-.7);j<=Math.floor(n1+.7);j++)for(const y of columns.get(i+','+j)??[])if(y1>y+(run.floor.box?.05:.3)&&y0<y+4.1)return true
            return false
         }
         for(const t of f.touched){
            const key=t.mesh.uuid+':'+t.copy
            if(!(shown.get(t)>1)){hidden+=t.count;continue}
            if(moved(key)){const o=moves[t.name]??=[0,0];o[0]+=t.count;if(t.count>o[1]){o[1]=t.count;o[2]=t.spot.map((v,i)=>+(i===2?-v:v).toFixed(1)).join(' ')};continue}
            const id=key+':'+partOf(t)
            if(seen.has(id)){rest+=t.count;if(k){(left[t.name]??=[]).push([t.count,...t.spot.map((v,i)=>+(i===2?-v:v).toFixed(2))])};continue}
            seen.add(id);fresh++
            const shapes=shapesOf(t).filter(near)
            if(shapes.length>60)console.log('bake many',t.name,shapes.length,t.spot.map(v=>v.toFixed(1)).join())
            for(const s of shapes){
               (out[t.name]??=[]).push(s);made.push(s.slice(1))
            }
         }
         // The factory has a plan, the other islands ask a mesh.
         if(run.floor.box)for(const s of made)if(s.length===6)run.floor.box({look:'none',x0:s[0],x1:s[1],n0:s[2],n1:s[3],y0:s[4],y1:s[5],thin:true});else run.floor.add({x:s[0],n:s[1],r:s[2],y0:s[3],y1:s[4],thin:true})
         else if(made.length)run.floor.rock.add(bodiesOf(made))
         console.log('bake',area.join(),'round',k,Math.round((performance.now()-t0)/1000)+' s','still','places',f.nodes,'touched',f.touched.length,'new parts',fresh,'still through',rest,'hidden',hidden)
         if(!fresh)break
      }
      return {out,moves,left}
   },[area.map(Number),skip,+(process.env.RADIUS||0),+(process.env.GRID||.3),+(process.env.ROUNDS||4),(process.env.FLAGS??'').split(',').filter(Boolean),names[name]?.leave?.source,names[name]?.only?.source])
   writeFileSync(process.env.OUT??'/dev/stdout',JSON.stringify(r))
   for(const [k,l] of Object.entries(r.out))console.error('bake',k,l.length)
   console.error('bake moving',Object.entries(r.moves).map(([k,o])=>k+' '+o[0]+' ('+o[2]+')').join(' | '));for(const [k,l] of Object.entries(r.left))console.error('bake left',k,l.reduce((a,b)=>a+b[0],0),l.sort((a,b)=>b[0]-a[0]).slice(0,5).map(o=>o.join(' ')).join(' | '))
}finally{await b.close();await server.close()}
