// node tools/draft.mjs <folder> : pictures of the draft in workshop/ from every place where the way bends,
// and whatever the page complained about. A few seconds, with no build: for looking at a plan while it changes.
// Env DRAFT names another folder than workshop, W and H the size.
import {createServer} from 'vite'
import {mkdirSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {chrome} from './chrome.mjs'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),[folder='test-results/draft']=process.argv.slice(2),draft=process.env.DRAFT??'workshop'
mkdirSync(folder,{recursive:true});process.chdir(root)
const start=performance.now(),server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port:0,strictPort:false}})
await server.listen()
const b=await chrome(),p=await b.newPage({viewport:{width:+(process.env.W??1280),height:+(process.env.H??720)}}),wrong=[]
p.on('pageerror',e=>wrong.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load'))wrong.push(m.text())})
p.on('response',r=>{if(r.status()>399&&!r.url().endsWith('/favicon.ico'))wrong.push(r.status()+' '+r.url())})
await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/${draft}/?qa&native`)
await p.waitForFunction(()=>window.workshop,null,{timeout:120000}).catch(()=>wrong.push('It never opened'))
let count=0
if(!wrong.length)for(const [i,[x,n,y]] of (await p.evaluate(()=>window.island.run.map.path)).entries()){
   await p.evaluate(async([x,n,y])=>{
      const {island:I,workshop:w}=window,{run}=I
      const at=run.floor.place([x,n]);at.y=Math.max(at.y,y+.1);run.hero.set(at,run.hero.yaw);run.enemies.forEach(e=>{e.hit=9});I.align()
      const still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
      for(let k=0;k<40;k++){I.move(still,1/60);if(k%10===9){w.redraw();await new Promise(r=>setTimeout(r,15))}}
   },[x,n,y])
   await p.screenshot({path:`${folder}/${String(i).padStart(2,'0')}.png`});count++
}
console.log(`${draft}: ${count} pictures in ${((performance.now()-start)/1e3).toFixed(0)} s`+(wrong.length?'\n'+[...new Set(wrong)].slice(0,8).join('\n'):', no complaints'))
await b.close();await server.close();process.exit(wrong.length?1:0)
