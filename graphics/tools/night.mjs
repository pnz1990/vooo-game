// node tools/night.mjs [island …] : can one see where one is going?
// How bright each island is at six hours of the day, through the game's own camera, at a
// dozen of its lanterns, signs and stalls. By eye every night looks right by itself; only next
// to the others does one see that nobody could find the way in it. Three numbers for each hour, out of
// 255: the darkest tenth, the middle and the lightest tenth. At night the middle stays above 60.
// Env PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const isles=process.argv.slice(2).length?process.argv.slice(2):['berry','volcano','cherry','banana','grape'],port=+(process.env.PORT||5600+Math.floor(Math.random()*180))
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   for(const isle of isles){
      const p=await b.newPage({viewport:{width:640,height:360}});p.on('pageerror',e=>console.log('ERR',e.message))
      await p.goto(`http://127.0.0.1:${port}/${isle}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:150000})
      const r=await p.evaluate(async()=>{
         const {run,g}=island,still={east:0,north:0,dash:false,soft:false,jump:false,hold:false,interact:false,guard:false,bonk:false,shoot:false}
         stage.send('begin');for(let i=0;i<14&&stage.hud.screen==='talk';i++)stage.send('skip')
         const all=run.book.places.filter(o=>/lantern|sign|tablet|stall/.test(o.kind)),step=Math.max(1,Math.floor(all.length/12)),spots=all.filter((_,i)=>i%step===0).slice(0,12)
         const c=document.createElement('canvas');c.width=160;c.height=90;const x=c.getContext('2d',{willReadFrequently:true}),out=[]
         for(const hour of [13,18,21,23,2,5]){
            const v=[]
            for(const o of spots){
               island.locate(o.at.clone().add({x:1.6,y:.3,z:1.6}),0);run.hero.immune=99
               for(let i=0;i<12;i++){run.trail.scene=undefined;island.move(still,1/60,false)}
               for(let i=0;i<4;i++){g.state.hour=hour;g.draw(island.clock+i/60)}
               x.drawImage(g.canvas,0,0,160,90)
               const d=x.getImageData(0,0,160,90).data;for(let k=0;k<d.length;k+=4)v.push(.2126*d[k]+.7152*d[k+1]+.0722*d[k+2])
            }
            v.sort((a,b)=>a-b);out.push(`${hour} h ${[.1,.5,.9].map(f=>v[Math.floor(v.length*f)].toFixed(0)).join('/')}`)
         }
         return [spots.length,out]
      })
      console.log(isle.padEnd(8),r[0],'places:',r[1].join('  '));await p.close()
   }
}finally{await b.close();await server.close()}
process.exit(0)
