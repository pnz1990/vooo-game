// node tools/around.mjs <island> <folder> : what does he see when he turns round? The start and every lantern, looking
// north, east, south and west with the camera of the game, four to a row on <folder>/sheet-<n>.jpg.
// Films look the way one goes. A player who has just come back to a lantern looks about, and at the start of level 1
// he then stood before a ruler-straight cliff, a bare lawn and a wall nobody could see.
// Env ALL=1 with every errand done, HOUR, W, H, PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
import {sheet} from './sheet.mjs'
const [name='grape',to='test-results/around']=process.argv.slice(2),folder=resolve(to),root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const {ALL,HOUR='',W='960',H='540',PORT}=process.env,port=+(PORT||5400+Math.floor(Math.random()*180))
mkdirSync(folder,{recursive:true})
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']}),t0=Date.now()
try{
   const p=await b.newPage({viewport:{width:+W,height:+H}});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const places=await p.evaluate(all=>{
      const I=window.island,{run}=I,S=window.stage,V=run.hero.p.constructor;S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      if(all){run.journal.completed=Math.max(...run.book.places.map(o=>o.area??0));for(const o of [...run.book.places,...run.book.items])if(typeof o.id==='string')run.journal.flags.add(o.id)}
      const still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
      const stand=window.stand=(v,a,steps,draw)=>{I.locate(v,a);for(let i=0;i<steps;i++){run.trail.scene=undefined;run.spill=undefined;run.hero.immune=9;I.move(still,1/60,draw)}return run.hero.p}
      const out=[['start',...run.hero.p.toArray()]]
      for(const {id,at} of run.book.places.filter(o=>o.kind==='lantern')){
         // Beside it, wherever there is ground and nothing pushes him away again.
         let spot;for(let k=0;k<8&&!spot;k++){const a=(3-k)*Math.PI/4,x=at.x+1.15*Math.sin(a),z=at.z-1.15*Math.cos(a),y=run.floor.surface(x,z,at.y+1.2);if(Math.abs(y-at.y)>.8)continue;const h=stand(new V(x,y+.02,z),0,40,false);if(h.distanceTo(new V(x,y,z))<.35)spot=h.toArray()}
         out.push([id,...(spot??[])])
      }
      return out
   },!!ALL)
   const pictures=[]
   for(const [i,[id,x,y,z]] of places.entries()){
      if(x===undefined){console.log('no place to stand beside '+id);continue}
      for(const [side,a] of [['north',0],['east',Math.PI/2],['south',Math.PI],['west',-Math.PI/2]]){
         const pic=await p.evaluate(([x,y,z,a,hour])=>{
            const {g}=island;stand(new g.camera.position.constructor(x,y+.02,z),a,50)
            if(hour!==''){g.state.hour=+hour;for(let i=0;i<6;i++)g.draw(island.clock+i/60)}
            return g.canvas.toDataURL('image/jpeg',.88)
         },[x,y,z,a,HOUR])
         const file=`${folder}/${String(i).padStart(2,'0')}-${id}-${side}.jpg`;writeFileSync(file,Buffer.from(pic.split(',')[1],'base64'));pictures.push(file)
      }
   }
   for(let i=0;i<pictures.length;i+=24)await sheet(`${folder}/sheet-${i/24+1}.jpg`,4,560,pictures.slice(i,i+24))
   console.log(`${name}: ${places.length} places, four sides each, on ${Math.ceil(pictures.length/24)} sheets, took ${((Date.now()-t0)/1000).toFixed(0)} s`)
}finally{await b.close();await server.close()}
