// node tools/try.mjs <island> <folder> <moves.mjs> : does what it is told in the real page, and takes a picture whenever one is
// asked for. moves.mjs exports a list, one step after the other:
//   {name:'dive', at:[x,n,y?], yaw, flags:['lamp'], hour:14, do:'js with run, I, V', order:{east,north,dash,jump,hold,guard,interact},
//    look:[heading,pitch], seconds:1.5, shot:true, eye:[right,up,ahead], wide:40, sheet:6}
// `at` puts him there, `order` is held for `seconds` (jump, interact, bonk and shoot only once), `eye` looks at him from beside
// him instead of through the lens of play, `sheet` lays so many pictures of those seconds on one sheet.
// Env PORT, WIDE=1280, HIGH=720. Prints what he said and where he ended up.
import {createServer} from 'vite'
import {chrome} from './chrome.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {dirname,resolve} from 'node:path'
const [name,folder,moves]=process.argv.slice(2),list=(await import(pathToFileURL(resolve(moves)).href)).default,out=resolve(folder)
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root);mkdirSync(out,{recursive:true})
const {PORT,WIDE='1280',HIGH='720'}=process.env,port=+(PORT||5400+Math.floor(Math.random()*900))
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chrome();let bad=0
try{
   const p=await b.newPage({viewport:{width:+WIDE,height:+HIGH}});p.on('pageerror',e=>{bad++;console.log('ERR',e.message.slice(0,900))});p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/shader|pipeline|WGSL|GPU/i.test(m.text())){bad++;console.log('CON',m.text().slice(0,900))}})
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native&ui`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:180000})
   await p.evaluate(()=>{const S=window.stage,I=window.island;S.send('begin');for(let i=0;i<20&&S.hud.screen!=='play';i++)S.send('skip');I.lens.render(3)})
   for(const [i,m] of list.entries()){
      const r=await p.evaluate(async m=>{
         const I=window.island,S=window.stage,{run,g,lens}=I,V=run.hero.p.constructor,h=run.hero,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
         for(const f of m.flags??[])run.journal.flags.add(f)
         if(m.hour!==undefined)run.journal.clock+=((m.hour-g.state.hour+24)%24)/24*(window.__day??=(()=>{const a=I.hour?.(0)??0,b=I.hour?.(10)??0;return 240/Math.max(.001,(b-a+24)%24)})())
         if(m.at){const [x,n,y]=m.at,v=new V(x,y??run.floor.surface(x,-n,60),-n);h.set(v,m.yaw??h.yaw);h.immune=1;I.align(false)}
         if(m.look){lens.heading=m.look[0];lens.pitch=m.look[1];lens.rest=run.t+9}
         if(m.do)new Function('run','I','V','g','lens','stage',m.do)(run,I,V,g,lens,S)
         const o={...still,...m.order},n=Math.max(1,Math.round((m.seconds??0)*60)),shots=[],keep=m.sheet?Array.from({length:m.sheet},(_,k)=>Math.round((k+1)*n/m.sheet)):[]
         const frame=()=>{I.draw();S.hud.paint(S.ctl);if(m.eye){const c=g.camera,s=Math.sin(h.yaw),k=Math.cos(h.yaw),[a,u,f]=m.eye;c.position.set(h.p.x+k*-a+s*f,h.p.y+u,h.p.z+s*a+k*f);c.lookAt(h.p.x,h.p.y+(m.aim??.75),h.p.z);c.fov=m.wide??38;c.updateProjectionMatrix();c.updateMatrixWorld();const w=g.u.followTarget.value.w;for(let q=0;q<5;q++)g.draw(I.clock);g.u.followTarget.value.w=w}}
         for(let k=1;k<=n;k++){
            I.move(o,1/60,false);o.jump=o.interact=o.bonk=o.shoot=false;run.sounds.length=0
            if(run.trail.prize)I.finishPrize?.()
            if(k%6===0&&!keep.includes(k)&&!m.quick)I.draw()
            if(keep.includes(k)){frame();const c=document.createElement('canvas');c.width=640;c.height=360;c.getContext('2d').drawImage(g.canvas,0,0,640,360);shots.push(c)}
         }
         for(let q=0;q<6;q++)frame()
         let url
         if(shots.length){const c=document.createElement('canvas'),cols=Math.min(3,shots.length);c.width=640*cols;c.height=360*Math.ceil(shots.length/cols);const x=c.getContext('2d');shots.forEach((s,k)=>x.drawImage(s,k%cols*640,Math.floor(k/cols)*360));url=c.toDataURL('image/jpeg',.9)}
         return {url,p:[h.p.x,-h.p.z,h.p.y].map(v=>+v.toFixed(2)),swim:h.swim,sled:+h.sled.toFixed(1),grounded:h.grounded,hearts:run.journal.hearts,say:run.message,screen:S.hud.screen}
      },m)
      const file=`${out}/${String(i+1).padStart(2,'0')}-${m.name??'step'}.${r.url?'jpg':'png'}`
      if(r.url)writeFileSync(file,Buffer.from(r.url.split(',')[1],'base64'));else if(m.shot!==false)await p.screenshot({path:file})
      delete r.url;console.log(m.name??i,JSON.stringify(r))
   }
}finally{await b.close();await server.close()}
process.exit(bad?1:0)
