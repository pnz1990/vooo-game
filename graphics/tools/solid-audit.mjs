// node tools/solid-audit.mjs banana [x0 x1 n0 n1] : what one can see and yet walk through.
// The whole island is flooded from its gems, lanterns, chests and signs. Env RADIUS, SPOTS, FLAGS, GRID, SECONDS.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='banana',...area]=process.argv.slice(2),port=+(process.env.PORT||5391)
const skips={
   all:'afar|reduced|far columns|gem|leaf|leaves|ivy|vine|petal|sky|cloud|light|glow|pip|vooo|scarf|dust|water|lake|sea|foam|cloth|cobweb|grass|tuft|flower|blossom|fern|reed|moss|sprig|spray|bramble|mark|steam|smoke|ember|spark|pigeon|bird|snail|butterfl|bee|peel|heart|star|particle|awning|ribbon|bunting|flag|banner|litter|shadow|decal|clover|frond|foliage|grass'}
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:{width:480,height:270}});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const r=await p.evaluate(async([area,skip,radius,flags,grid,seconds])=>{
      const {flood}=await import('/tools/flood.ts'),I=window.island,{run,g}=I,S=window.stage
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      for(const f of flags)run.journal.flags.add(f)
      if(flags.length)run.journal.completed=5
      run.trail.reset?.();for(let i=0;i<20;i++)I.move({east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false},1/60)
      I.draw()
      const all=[...run.book.items,...run.book.places].map(o=>o.at.clone()),[x0,x1,n0,n1]=area
      const seeds=area.length?all.filter(v=>v.x>x0&&v.x<x1&&-v.z>n0&&-v.z<n1):all
      const t=performance.now(),low=Math.min(...all.map(v=>v.y))-3
      const own=[g.room?.hero,...(run.patrol??run.enemies??[]).map(e=>e.root)].filter(o=>o?.traverse)
      const out=flood({scene:g.scene,floor:run.floor,seeds,skip:new RegExp(skip,'i'),low,own,radius:radius||undefined,grid,seconds:seconds||undefined})
      return {...out,touched:undefined,places:undefined,seeds:seeds.length,seconds:Math.round((performance.now()-t)/1000)}
   },[area.map(Number),process.env.SKIP??skips.all,+(process.env.RADIUS||0),(process.env.FLAGS??'').split(',').filter(Boolean),+(process.env.GRID||.3),+(process.env.SECONDS||0)])
   console.log(`${name}: ${r.seeds} seeds, ${r.nodes} places, ${r.triangles} triangles, ${r.seconds} s`)
   for(const [k,n,l] of r.through)console.log(String(l.length).padStart(4),String(n).padStart(6),k.padEnd(30),l.slice(0,+(process.env.SPOTS||6)).map(s=>s.slice(0,4).join(' ')).join(' | '))
}finally{await b.close();await server.close()}
