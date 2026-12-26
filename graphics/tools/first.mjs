// node tools/first.mjs <island> : what is prepared only while one plays?
// Everything is meant to be ready when the title is up. Whatever is painted, handed
// over or thought out for the first time later on holds the picture up for a moment,
// on Windows for a long one. This plays the whole island (checks/<island>-play.ts)
// with the picture on, and says when a new program, shape or texture turns up, what
// it is for, and which pictures took the script longest.
// Env EVERY how many sixtieths between two pictures, SLOW milliseconds of script from which one counts, PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='grape']=process.argv.slice(2),port=+(process.env.PORT||5400+Math.floor(Math.random()*180))
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',resolve:{alias:[{find:/^vitest$/,replacement:root+'/tools/expect.ts'}]},server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const r=await p.evaluate(async([name,every,slow])=>{
      const {play}=await import(`/checks/${name}-play.ts`),{Bot}=await import('/checks/bot.ts'),I=window.island,{run,g,lens,pip,gait}=I,S=window.stage,{renderer}=g,{info}=renderer
      // As the page does it: one real picture, everything else behind the title, and then he steps ashore.
      I.draw();const t0=performance.now();await g.warm?.(()=>true);const warmed=performance.now()-t0
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      const bot=new Bot(run),tick=1/120,gl=renderer.getContext(),dot=new Uint8Array(4),news=[],times=[]
      // Who asks for a program is told by the thing that is being drawn when it is made.
      let who=[],n=0,spill,down=0
      const known=new WeakSet();g.scene.traverse(o=>{if(o.geometry)known.add(o.geometry)})
      const old=renderer.renderBufferDirect.bind(renderer),named=o=>[o.name,o.parent?.name,o.parent?.parent?.name].filter(Boolean).join(' < ')||o.type
      renderer.renderBufferDirect=(c,s,o,m,q,k)=>{
         const had=info.programs.length,pictures=info.memory.textures;old(c,s,o,m,q,k);const what=[]
         if(info.programs.length>had)what.push('PROGRAM');if(info.memory.textures>pictures)what.push('texture');if(!known.has(o)){known.add(o);what.push('shape of '+(o.attributes.position?.count??0))}
         if(what.length)who.push([what.join('+'),named(q),c===g.camera?'':'for a shadow or a mirror'])
      }
      const picture=()=>{
         who=[];const t=performance.now();I.draw();const ms=performance.now()-t;gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,dot);times.push(ms)
         if((who.length||ms>slow)&&news.length<600)news.push({s:bot.seconds,at:bot.here,ms,who,scene:run.trail.scene?.id})
      }
      for(let i=0;i<20;i++)picture()
      const start={programs:info.programs.length,...info.memory},early=news.splice(0);times.length=0
      bot.watch=()=>{
         if((spill&&!run.spill&&!run.down)||(down>0&&run.down<=0)){pip.reset(run);gait.reset(run.hero);lens.recover()}
         spill=run.spill;down=run.down
         const {trail}=run;if(trail.guide){if(lens.mode==='auto'&&!trail.ride)lens.point(trail.guide,trail.aside);pip.show(trail.guide);trail.guide=undefined;if(trail.aside!==undefined)trail.aside=0}
         I.clock+=tick;I.pose(tick);pip.follow(run,lens.angle,I.clock,tick);if(++n%2)return
         const {v,pace}=run.hero,a=lens.frame??Math.PI-lens.angle,l=pace>.8?Math.hypot(v.x,v.z)||1:0,e=l?v.x/l:0,q=l?-v.z/l:0;if(l)lens.steer(1/60,Math.sin(a)*e+Math.cos(a)*q,Math.cos(a)*e-Math.sin(a)*q)
         lens.render(1/60);g.state.hour=I.hour(run.journal.clock);if(n/2%every===0)picture()
      }
      let end='played to the end';try{await play({run,bot,island:I,said:()=>{}})}catch(e){end='STOPPED '+e.message}
      times.sort((a,b)=>a-b);return {end,warmed,early,start,after:{programs:info.programs.length,...info.memory},news,many:times.length,at:[.5,.95,.99,1].map(f=>times[Math.floor((times.length-1)*f)])}
   },[name,+(process.env.EVERY??3),+(process.env.SLOW??14)])
   const line=o=>`  ${o.s.toFixed(1).padStart(6)} s ${o.ms.toFixed(0).padStart(4)} ms at ${o.at}${o.scene?' ('+o.scene+')':''}  ${o.who.slice(0,6).map(w=>w.filter(Boolean).join(' · ')).join('  |  ')}${o.who.length>6?`  and ${o.who.length-6} more`:''}`
   console.log(`${name}: ${r.end}; prepared in ${(r.warmed/1000).toFixed(1)} s; ${r.start.programs} programs, ${r.start.geometries} shapes, ${r.start.textures} textures at the start, ${r.after.programs}, ${r.after.geometries}, ${r.after.textures} at the end`)
   console.log(`${r.many} pictures; script for one: half of them under ${r.at[0].toFixed(1)} ms, 95 % under ${r.at[1].toFixed(1)}, 99 % under ${r.at[2].toFixed(1)}, the longest ${r.at[3].toFixed(1)}`)
   if(r.early.length)console.log('in the first pictures:\n'+r.early.map(line).join('\n'))
   console.log(r.news.length+' pictures with something new or slow:\n'+r.news.map(line).join('\n'))
}finally{await b.close();await server.close()}
process.exit(0)
