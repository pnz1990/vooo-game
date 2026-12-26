// node tools/stroll.mjs <island> <folder> : photographs from anywhere. It finds every place he can stand on, throws a
// dice for the place, for where he looks, how steeply and for the hour, lets him walk some steps and takes the picture
// the player would see. A film only shows the way one knows; nobody has composed these.
// Env MANY=24, SEED=1, FLAGS (or ALL=1) as in see-touch, DO=<js with run, I and V, before he sets out>, HOUR, W, H, PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const {MANY='24',SEED='1',FLAGS='',ALL,DO='',HOUR='',W='1280',H='720',PORT}=process.env,[name='grape',folder='test-results/stroll']=process.argv.slice(2),port=+(PORT||5400+Math.floor(Math.random()*180))
mkdirSync(folder,{recursive:true})
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:{width:+W,height:+H}});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const list=await p.evaluate(async([many,seed,flags,every,first])=>{
      const {flood}=await import('/tools/flood.ts'),I=window.island,{run,g}=I,S=window.stage,V=run.hero.p.constructor
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      if(every){run.journal.completed=Math.max(...run.book.places.map(o=>o.area??0));for(const o of [...run.book.places,...run.book.items])if(typeof o.id==='string')run.journal.flags.add(o.id)}
      for(const f of flags)run.journal.flags.add(f)
      if(first)new Function('run','I','V',first)(run,I,V)
      const still=window.still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
      run.trail.reset?.();for(let i=0;i<20;i++)I.move(still,1/60,false)
      const all=[...run.book.items,...run.book.places].map(o=>o.at.clone()),low=Math.min(...all.map(v=>v.y))-3
      const land=flood({scene:g.scene,floor:run.floor,seeds:every?all:[run.hero.p.clone()],skip:/./,low,own:[g.room.hero,...(run.enemies??[]).map(e=>e.root)].filter(o=>o?.traverse),grid:.45,seconds:16})
      // One place for each square of three metres, or a wide meadow would take all the pictures.
      const cells=new Map();for(const [x,y,n] of land.places){const k=[Math.round(x/3),Math.round(y/3),Math.round(n/3)].join();if(!cells.has(k))cells.set(k,[x,y,n])}
      let s=seed*7919+13;const dice=window.dice=()=>{s=Math.imul(s^s>>>15,s|1);s^=s+Math.imul(s^s>>>7,s|61);return ((s^s>>>14)>>>0)/4294967296},places=[...cells.values()],out=[]
      for(let i=0;i<many;i++)out.push([...places[Math.floor(dice()*places.length)],dice()*2*Math.PI,.02+.5*dice()**1.6,dice()*24])
      return {places:places.length,out}
   },[+MANY,+SEED,FLAGS.split(',').filter(Boolean),!!ALL,DO])
   console.log(`${list.places} places to stand in`)
   for(const [i,[x,y,n,yaw,pitch,hour]] of list.out.entries()){
      const r=await p.evaluate(([x,y,n,yaw,pitch,hour])=>{
         const {run,g}=island,V=run.hero.p.constructor,go=(k,o)=>{for(let i=0;i<k;i++){run.trail.scene=undefined;run.hero.immune=9;if(stage.hud.screen==='talk')stage.send('skip');island.move(o,1/60,false)}}
         const still=window.still;island.locate(new V(x,y,-n),yaw,pitch);go(40,still);go(24,{...still,north:Math.cos(yaw),east:Math.sin(yaw)});go(6,still)
         g.state.hour=hour;for(let i=0;i<6;i++)g.draw(island.clock+i/60)
         const c=document.createElement('canvas');c.width=innerWidth;c.height=innerHeight;c.getContext('2d').drawImage(g.canvas,0,0,g.canvas.width,g.canvas.height,0,0,c.width,c.height)
         const h=run.hero.p,e=g.camera.position,q=v=>+v.toFixed(1)
         return [c.toDataURL('image/jpeg',.9),[q(h.x),q(h.y),q(-h.z)],[q(e.x),q(e.y),q(-e.z)]]
      },[x,y,n,yaw,pitch,HOUR?+HOUR:hour])
      const id=String(i).padStart(2,'0');writeFileSync(`${folder}/s-${id}.jpg`,Buffer.from(r[0].split(',')[1],'base64'))
      console.log(id,'he',r[1].join(' '),' lens',r[2].join(' '),' hour',(HOUR?+HOUR:hour).toFixed(1))
   }
}finally{await b.close();await server.close()}
