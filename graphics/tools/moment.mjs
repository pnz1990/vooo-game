// node tools/moment.mjs grape <second,second,...> <folder> : plays the island like tools/play.mjs, stops at those
// seconds of the film, keeps a picture of each in full size, and lists what small, glowing or moving things lie before
// the lens, nearest first. For whatever one sees on a film for an instant and cannot find again. LATER as for the film. PICK=x,y says
// what lies under that dot of the picture instead, from the front to the back. Env W, H, PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),[name,at,out]=process.argv.slice(2),folder=resolve(out),port=+(process.env.PORT||5400+Math.floor(Math.random()*180)),size={width:+(process.env.W??1920),height:+(process.env.H??1080)}
process.chdir(root);mkdirSync(folder,{recursive:true})
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',resolve:{alias:[{find:/^vitest$/,replacement:root+'/tools/expect.ts'}]},server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:size});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const r=await p.evaluate(async([name,stops,later,pick])=>{
      const {play}=await import(`/checks/${name}-play.ts`),{Bot}=await import('/checks/bot.ts'),{V}=await import('/src/math.ts'),I=window.island,{run,g,lens,pip,gait}=I,S=window.stage
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      run.journal.clock+=later
      const bot=new Bot(run),tick=1/120,told_=[];let n=0,spill,down=0
      bot.watch=()=>{
         if((spill&&!run.spill&&!run.down)||(down>0&&run.down<=0)){pip.reset(run);gait.reset(run.hero);lens.recover()}
         spill=run.spill;down=run.down;const {trail}=run
         if(trail.guide){if(lens.mode==='auto'&&!trail.ride)lens.point(trail.guide,trail.aside);pip.show(trail.guide);trail.guide=undefined;if(trail.aside!==undefined)trail.aside=0}
         I.clock+=tick;I.pose(tick);pip.follow(run,lens.angle,I.clock,tick)
         if(++n%2)return
         const {v,pace}=run.hero,a=lens.frame??Math.PI-lens.angle,l=pace>.8?Math.hypot(v.x,v.z)||1:0,e=l?v.x/l:0,q=l?-v.z/l:0
         if(l)lens.steer(1/60,Math.sin(a)*e+Math.cos(a)*q,Math.cos(a)*e-Math.sin(a)*q)
         lens.render(1/60);g.state.hour=I.hour(run.journal.clock)
         if(bot.seconds>stops[0]-.3)I.draw()
         if(bot.seconds>=stops[0]){look();stops.shift();if(!stops.length)throw new Error('there')}
      }
      const look=()=>{
      const c=g.camera,url=g.canvas.toDataURL('image/jpeg',.93),list=[],m=new c.matrixWorld.constructor(),q=new V(),dot=new V()
      c.updateMatrixWorld()
      const seen=(o)=>{for(let s=o;s;s=s.parent)if(!s.visible)return false;return true}
      const told=(o,at,size)=>{
         q.copy(at);const far=q.distanceTo(c.position);dot.copy(at).project(c)
         if(far>9||dot.z>1||Math.abs(dot.x)>1.15||Math.abs(dot.y)>1.15)return
         list.push({far:+far.toFixed(2),what:(o.parent?.name?o.parent.name+' / ':'')+o.name,at:[at.x,at.y,-at.z].map(v=>+v.toFixed(2)).join(', '),dot:[(dot.x*.5+.5)*g.canvas.width,(.5-dot.y*.5)*g.canvas.height].map(Math.round).join(', '),size:+size.toFixed(2)})
      }
      g.scene.traverse(o=>{
         if(!o.isMesh||!seen(o)||/^Meadow/.test(o.name))return
         if(o.isInstancedMesh){if(o.count>400)return;const e=new V();for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);e.setFromMatrixPosition(m);told(o,e.clone(),m.getMaxScaleOnAxis())}}
         else{if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();const s=o.geometry.boundingSphere;if(s.radius<2.2)told(o,s.center.clone().applyMatrix4(o.matrixWorld),s.radius*o.matrixWorld.getMaxScaleOnAxis())}
      })
      list.sort((a,b)=>a.far-b.far)
      if(pick){const [x,y]=pick;list.sort((a,b)=>{const d=o=>{const [u,v]=o.dot.split(', ').map(Number);return Math.hypot(u-x,v-y)};return d(a)-d(b)})}
      told_.push({url,list:list.slice(0,16),seconds:bot.seconds,here:bot.here,eye:[c.position.x,c.position.y,-c.position.z].map(v=>v.toFixed(2)).join(', ')})
      }
      let end='the island ended before that';try{await play({run,bot,island:I,said:()=>{}})}catch(e){end=e.message}
      return {end,told:told_}
   },[name,at.split(',').map(Number),+(process.env.LATER??0),process.env.PICK?.split(',').map(Number)])
   console.log(name+': '+r.end)
   for(const m of r.told){
      writeFileSync(`${folder}/${m.seconds.toFixed(1)}.jpg`,Buffer.from(m.url.split(',')[1],'base64'))
      console.log(`after ${m.seconds.toFixed(1)} s he stands at ${m.here}, the lens at ${m.eye}`)
      for(const o of m.list)console.log(`  ${o.far} m  ${o.what}  at ${o.at}  dot ${o.dot}  size ${o.size}`)
   }
}finally{await b.close();await server.close()}
