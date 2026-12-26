// node tools/play.mjs grape <folder> : the whole island in one go, in the page, before the real lens.
// The bot of checks/ plays what checks/<island>-play.ts tells it, and every few
// seconds a picture is kept: a film of all there is, to be looked at sheet by
// sheet. On the way it writes down where the lens leapt, and where it
// stood too close to him or could not see him for longer than a moment, with a
// picture of each.
// `covered` is something before the lens that takes up a third of the picture, in a
// scene as well. FROM and TO, in seconds, keep pictures of that stretch only.
// Env EVERY seconds between two pictures, W, H, PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='grape',folder='test-results/play']=process.argv.slice(2),port=+(process.env.PORT||5400+Math.floor(Math.random()*180)),size={width:+(process.env.W??1280),height:+(process.env.H??720)}
mkdirSync(folder,{recursive:true})
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',resolve:{alias:[{find:/^vitest$/,replacement:root+'/tools/expect.ts'}]},server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:size});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('· '))console.log(m.text().slice(0,400))})
   await p.exposeFunction('keepPicture',(file,data)=>writeFileSync(folder+'/'+file+'.jpg',Buffer.from(data.split(',')[1],'base64')))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const r=await p.evaluate(async([name,every,from,to])=>{
      const {play}=await import(`/checks/${name}-play.ts`),{Bot}=await import('/checks/bot.ts'),{V}=await import('/src/math.ts'),I=window.island,{run,g,lens,pip,gait}=I,S=window.stage
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      const bot=new Bot(run),tick=1/120,small=document.createElement('canvas'),pen=small.getContext('2d'),kept=[],notes=[],last=new V(),chest=new V(),way=new V(),turned=g.camera.quaternion.clone(),still=g.camera.quaternion.clone()
      small.width=640;small.height=Math.round(640*g.canvas.height/g.canvas.width)
      const keep=file=>{I.draw();pen.drawImage(g.canvas,0,0,small.width,small.height);kept.push([file,small.toDataURL('image/jpeg',.82)])}
      let near=0,tight=0,swings=0,n=0,cut=60,quiet=0,spill,down=0,frames=0,shots=0
      const note=(what,more='')=>{notes.push(`${what} at ${bot.here} after ${bot.seconds.toFixed(0)} s ${more}`);if(quiet<bot.seconds&&shots<90){quiet=bot.seconds+.8;shots++;keep((what==='leap'?'leap-':'note-')+String(shots).padStart(2,'0')+(what==='leap'?'-b':'-'+what))}}
      // A moment is no fault. What lasts is one: from .4 s on it is written down.
      const spells={hidden:{t:0,most:0},close:{t:0,most:0},covered:{t:0,most:0}},spell=(what,on,much,long=.4)=>{
         const o=spells[what]
         if(on){o.t+=1/60;if(much>=o.most){o.most=much;o.at=bot.here}if(o.t>=long&&!o.kept){o.kept=true;shots++;keep('note-'+String(shots).padStart(2,'0')+'-'+what)}}
         else{if(o.t>=long)notes.push(`${what} at ${o.at} until ${bot.seconds.toFixed(0)} s, for ${o.t.toFixed(1)} s, picture ${shots}`);o.t=o.most=0;o.kept=false}
      }
      last.copy(g.camera.position)
      bot.watch=()=>{
         // What the page does between two steps, besides the rules.
         if((spill&&!run.spill&&!run.down)||(down>0&&run.down<=0)){pip.reset(run);gait.reset(run.hero);lens.recover();cut=30}
         spill=run.spill;down=run.down
         const {trail}=run
         if(trail.guide){if(lens.mode==='auto'&&!trail.ride)lens.point(trail.guide,trail.aside);pip.show(trail.guide);trail.guide=undefined;if(trail.aside!==undefined)trail.aside=0}
         I.clock+=tick;I.pose(tick);pip.follow(run,lens.angle,I.clock,tick)
         if(++n%2)return
         const {v,pace}=run.hero,a=lens.frame??Math.PI-lens.angle,l=pace>.8?Math.hypot(v.x,v.z)||1:0,e=l?v.x/l:0,q=l?-v.z/l:0
         if(l)lens.steer(1/60,Math.sin(a)*e+Math.cos(a)*q,Math.cos(a)*e-Math.sin(a)*q)
         lens.render(1/60);g.state.hour=I.hour(run.journal.clock);frames++
         const at=g.camera.position
         // Something right before the lens, over a third of the picture?
         if(n%4===0){
            let hits=0;const h=Math.tan(g.camera.fov*Math.PI/360);g.camera.updateMatrixWorld()
            for(let i=0;i<15;i++){way.set((i%5-2)*.42*h*g.camera.aspect,(Math.floor(i/5)-1)*.66*h,-1);const l=way.length();way.normalize().applyQuaternion(g.camera.quaternion);if(run.floor.matter?.arm(at,way,.75*l)<.75*l-.01)hits++}
            for(let k=0;k<2;k++)spell('covered',hits>=5,hits,.2)
         }
         if(trail.scene){cut=45;last.copy(at);turned.copy(g.camera.quaternion)}
         else{
            chest.copy(run.hero.p).y+=.9;const d=at.distanceTo(chest)
            if(cut>0)cut--
            else{
               // Every cut is kept as it was before and after it: a wise one shows more.
               const jump=at.distanceTo(last);if(d<2)near++;if(d<1.35)tight++;if(turned.angleTo(g.camera.quaternion)>.3)swings++
               if(jump>1.1&&d<9){
                  if(quiet<bot.seconds){still.copy(g.camera.quaternion);way.copy(at);at.copy(last);g.camera.quaternion.copy(turned);g.camera.updateMatrixWorld();keep('leap-'+String(shots+1).padStart(2,'0')+'-a');at.copy(way);g.camera.quaternion.copy(still);g.camera.updateMatrixWorld()}
                  note('leap',`${jump.toFixed(1)} m, from ${last.distanceTo(chest).toFixed(1)} to ${d.toFixed(1)} away, round ${(lens.sidestep??0).toFixed(2)} up ${(lens.clearance??0).toFixed(2)}`)
               }
               // Head and belly behind something: then there is nothing of him to be seen.
               let seen=!run.floor.matter
               for(const up of [1.15,.55])if(!seen){chest.copy(run.hero.p).y+=up;const far=at.distanceTo(chest);way.subVectors(chest,at).normalize();seen=run.floor.matter.arm(at,way,far-.3)>far-.45}
               spell('hidden',!seen,1);spell('close',d<1.1,2-d)
            }
            last.copy(at);turned.copy(g.camera.quaternion)
         }
         // The mirror and the shadows want a few pictures in a row.
         if(bot.seconds<from||bot.seconds>to)return
         const k=n%(2*Math.round(every*60));if(k===0)keep(String(kept.filter(o=>/^\d/.test(o[0])).length).padStart(3,'0'));else if(k>every*120-20)I.draw()
      }
      let end='played to the end'
      try{await play({run,bot,island:I,said:s=>console.log('· '+s)})}catch(e){end='STOPPED '+e.message}
      for(const [f,d] of kept)await window.keepPicture(f,d)
      return {end,seconds:bot.seconds,frames,falls:run.falls,hearts:run.journal.hearts+'/'+run.journal.maxHearts,pictures:kept.length,notes,near:near/60,tight:tight/60,swings}
   },[name,+(process.env.EVERY??5),+(process.env.FROM??0),+(process.env.TO??1e9)])
   const kinds={};for(const s of r.notes)kinds[s.split(' ')[0]]=(kinds[s.split(' ')[0]]??0)+1
   console.log(`${name}: ${r.end}; ${(r.seconds/60).toFixed(1)} minutes, ${r.frames} frames, ${r.falls} falls, hearts ${r.hearts}, ${r.pictures} pictures; ${JSON.stringify(kinds)}; nearer than 2 m for ${r.near.toFixed(1)} s, than 1.35 m for ${r.tight.toFixed(1)} s, sudden turns ${r.swings}`)
   const seen=[];for(const s of r.notes){const [,w,x,n_]=s.match(/^(\w+) at (-?[\d.]+), (-?[\d.]+)/)??[];if(seen.some(q=>q[0]===w&&Math.hypot(q[1]-x,q[2]-n_)<2))continue;seen.push([w,+x,+n_]);if(seen.length<60)console.log('  '+s)}
   writeFileSync(folder+'/notes.txt',r.notes.join('\n'))
}finally{await b.close();await server.close()}
