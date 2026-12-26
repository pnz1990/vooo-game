// node tools/shelf.mjs <island> <folder> : one of everything, from near. It takes each thing of an island that has a name
// of its own, looks for a side from which it can be seen freely, with the sun behind one's shoulder, and lays the pictures
// on sheets with their names. A film shows places, and one looks at him; this shows whether each thing bears a closer look.
// Env MATCH=<regular expression> for some of them, COPIES=3 of each, HOUR=14, FLAGS (or ALL=1), DO=<js with run, I and V,
// before it looks around>, SIZE=440 dots wide, COLUMNS=6, ROWS=6, PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const {MATCH='',COPIES='1',HOUR='14',FLAGS='',ALL,DO='',SIZE='440',COLUMNS='6',ROWS='6',PORT}=process.env,[name='grape',folder='test-results/shelf']=process.argv.slice(2),port=+(PORT||5400+Math.floor(Math.random()*180)),w=+SIZE,h=Math.round(w*.75),cols=+COLUMNS,rows=+ROWS
mkdirSync(folder,{recursive:true})
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:{width:w*2,height:h*2}});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const views=await p.evaluate(async([match,copies,hour,flags,every,first])=>{
      const [{flood},{shelf}]=await Promise.all([import('/tools/flood.ts'),import('/tools/shelf.ts')]),I=window.island,{run,g}=I,S=window.stage,V=run.hero.p.constructor
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      if(every){run.journal.completed=Math.max(...run.book.places.map(o=>o.area??0));for(const o of [...run.book.places,...run.book.items])if(typeof o.id==='string')run.journal.flags.add(o.id)}
      for(const f of flags)run.journal.flags.add(f)
      if(first)new Function('run','I','V',first)(run,I,V)
      const still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
      run.trail.reset?.();for(let i=0;i<30||i<900&&I.lens?.opening>0;i++)I.move(still,1/60,false);I.draw();g.state.hour=hour;for(let i=0;i<4;i++)g.draw(I.clock+i/60)
      const all=[...run.book.items,...run.book.places].map(o=>o.at.clone()),low=Math.min(...all.map(v=>v.y))-3,own=[g.room.hero,...(run.enemies??[]).map(e=>e.root)].filter(o=>o?.traverse)
      const land=flood({scene:g.scene,floor:run.floor,seeds:every?all:[run.hero.p.clone()],skip:/./,low,own,grid:.45,seconds:16})
      return shelf({scene:g.scene,visibility:g.visibility,places:land.places,sun:g.u.keyLight.value,own:[g.room.hero,g.room.group].filter(o=>o?.traverse),match:match?new RegExp(match,'i'):undefined,copies})
   },[MATCH,+COPIES,+HOUR,FLAGS.split(',').filter(Boolean),!!ALL,DO])
   console.log(`${views.length} things`)
   for(let s=0;s*cols*rows<views.length;s++){
      const part=views.slice(s*cols*rows,(s+1)*cols*rows)
      const url=await p.evaluate(([list,w,h,cols])=>{
         const {g}=island,l=g.camera,c=document.createElement('canvas');c.width=w*cols;c.height=h*Math.ceil(list.length/cols);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.font='600 17px sans-serif'
         g.u.followTarget.value.w=0
         list.forEach((v,i)=>{
            l.position.set(...v.eye);l.up.set(0,1,0);l.lookAt(...v.look);l.fov=v.wide;l.updateProjectionMatrix();l.updateMatrixWorld(true)
            for(let k=0;k<7;k++)g.draw(island.clock+k/60)
            const X=i%cols*w,Y=Math.floor(i/cols)*h,name=v.name+(v.many>1?' ×'+v.many:'')+(v.free<.7?' (hidden)':'');x.drawImage(g.canvas,0,0,g.canvas.width,g.canvas.height,X,Y,w-3,h-3)
            x.lineWidth=4;x.strokeStyle='#0009';x.strokeText(name,X+8,Y+h-12);x.fillStyle='#fff';x.fillText(name,X+8,Y+h-12)
         })
         return c.toDataURL('image/jpeg',.9)
      },[part,w,h,cols])
      const file=`${folder}/shelf-${s+1}.jpg`;writeFileSync(file,Buffer.from(url.split(',')[1],'base64'));console.log(file,part.map(v=>`${v.name} [${v.eye.map((q,i)=>+(i===2?-q:q).toFixed(1))}]→[${v.look.map((q,i)=>+(i===2?-q:q).toFixed(1))}]`).join(' | '))
   }
}finally{await b.close();await server.close()}
