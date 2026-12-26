// node tools/lens.mjs banana : how steady is the camera, on a walk from gem to gem over the whole island?
// Counts how long the lens stands right behind his head, how long it cannot see
// him, and how often it cuts or turns at once. Nothing is drawn, so an hour of
// walking takes a minute. OLD=<file> uses that file in place of
// src/camera/follow.ts: run it with and without, and compare.
// Env LIMIT seconds, SHOW how many of the worst places, SNAP=<prefix> for a
// picture of each, PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='grape']=process.argv.slice(2),port=+(process.env.PORT||5400+Math.floor(Math.random()*180)),old=process.env.OLD&&readFileSync(process.env.OLD,'utf8')
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null},
   plugins:old?[{name:'old-lens',enforce:'pre',load:id=>id.split('?')[0].endsWith('/src/camera/follow.ts')?old:null}]:[]});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:{width:640,height:360}});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const r=await p.evaluate(([limit,show,snap])=>{
      const I=window.island,{run,g}=I,S=window.stage,V=run.hero.p.constructor,l=g.camera,T=performance.now()
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      run.journal.completed=Math.max(...run.book.places.map(o=>o.area??0));for(const o of [...run.book.places,...run.book.items])if(typeof o.id==='string')run.journal.flags.add(o.id)
      const still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
      run.trail.reset?.();for(let i=0;i<20;i++)I.move(still,1/60)
      I.lens.near?.finish()
      const all=[...run.book.items,...run.book.places].map(o=>o.at),out={metres:0,seconds:0,behind:0,close:0,hidden:0,cuts:0,turns:0,longest:0,steps:0,stride:0,worst:[]},chest=new V(),way=new V(),last=new V(),was=l.quaternion.clone()
      const there=v=>{const u=run.floor.surface(v.x,v.z,v.y+.8),y=u>v.y-6?u:v.y;run.trail.scene=undefined;run.spill=undefined;I.locate(new V(v.x,y+.02,v.z),0,.25);for(let k=0;k<20;k++)I.move(still,1/60,false);cut=20}
      let stepped=-9,cut=20,i=0,best=99,stale=0,unseen=0
      there(all[i++])
      while(performance.now()-T<limit&&i<all.length){
         const h=run.hero.p,to=all[i],d=Math.hypot(to.x-h.x,to.z-h.z)
         if(d<.7||d>34){if(d>34)there(to);i++;best=99;stale=0;continue}
         if(d<best-.05){best=d;stale=0}else if(++stale>14){there(to);i++;best=99;stale=0;continue}
         const e=(to.x-h.x)/d,n=(h.z-to.z)/d,from=h.clone()
         for(let k=0;k<6;k++){
            run.trail.scene=undefined;run.hero.immune=9;I.move({...still,east:e,north:n,jump:k===0&&stale>4&&stale%5===0,hold:true},1/60,false)
            if(run.spill)break
            const at=l.position;chest.copy(h).y+=.9
            const far=at.distanceTo(chest),leap=at.distanceTo(last),turn=was.angleTo(l.quaternion)
            if(leap>12)cut=20;if(cut>0)cut--
            else{
               out.seconds+=1/60;if(far<2)out.close+=1/60;if(far<1.35)out.behind+=1/60;if(leap>1.1)out.cuts++;if(I.lens.past>stepped){stepped=I.lens.past;out.steps++;out.stride+=leap}if(turn>.3)out.turns++
               let seen=!run.floor.rock?.hit
               for(const up of [1.15,.55])if(!seen){chest.copy(h).y+=up;const f=at.distanceTo(chest);way.subVectors(chest,at).normalize();const x=run.floor.rock.hit(at,way,f-.3);seen=!x||x.distance>f-.45}
               if(seen)unseen=0;else{unseen+=1/60;out.hidden+=1/60;out.longest=Math.max(out.longest,unseen)}
               const bad=(seen?0:unseen)+Math.max(0,1.35-far)+(leap>1.1?leap*.2:0)
               if(bad>.4)out.worst.push([+bad.toFixed(2),h.x.toFixed(1),(-h.z).toFixed(1),h.y.toFixed(1),seen?far<1.35?'behind his head':'cut of '+leap.toFixed(1)+' m':'unseen',[h.toArray(),run.hero.yaw,at.toArray(),l.quaternion.toArray(),l.fov]])
            }
            last.copy(at);was.copy(l.quaternion)
         }
         if(run.spill){there(to);continue}
         out.metres+=from.distanceTo(h)
      }
      const keep=[];for(const o of out.worst.sort((a,b)=>b[0]-a[0]))if(!keep.some(q=>Math.hypot(q[1]-o[1],q[2]-o[2])<3))keep.push(o)
      keep.length=Math.min(keep.length,show)
      const pictures=[];if(snap)for(const [,,,,,[h,yaw,at,q,fov]] of keep){run.spill=run.trail.scene=undefined;run.hero.set(new V(...h),yaw);I.gait.reset(run.hero);I.pose(1/60);I.pip.reset(run);l.position.set(...at);l.quaternion.set(...q);l.fov=fov;l.updateProjectionMatrix();l.updateMatrixWorld();for(let k=0;k<9;k++){g.u.followTarget.value.w=0;g.draw(I.clock)}pictures.push(lab.renderer.domElement.toDataURL('image/jpeg',.85))}
      return {...out,pictures,worst:keep.map(o=>o.slice(0,5)),of:i+' of '+all.length,took:(performance.now()-T)/1000}
   },[+(process.env.LIMIT??60)*1000,+(process.env.SHOW??6),!!process.env.SNAP])
   const per=v=>(v/r.seconds*600).toFixed(1)
   console.log(`${name}${old?' (old lens)':''}: ${Math.round(r.metres)} m, ${(r.seconds/60).toFixed(1)} min, ${r.of} places, took ${r.took.toFixed(0)} s. In ten minutes: behind his head ${per(r.behind)} s, nearer than 2 m ${per(r.close)} s, unseen ${per(r.hidden)} s (longest ${r.longest.toFixed(1)}), cuts ${per(r.cuts)}, sudden turns ${per(r.turns)}, steps past something ${per(r.steps)} of ${(r.stride/Math.max(1,r.steps)).toFixed(1)} m`)
   for(const o of r.worst)console.log('  ',o[0],'at',o.slice(1,4).join(' '),o[4])
   r.pictures.forEach((d,i)=>writeFileSync(`${process.env.SNAP}${i}.jpg`,Buffer.from(d.split(',')[1],'base64')))
}finally{await b.close();await server.close()}
