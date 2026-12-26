// node tools/eye.mjs <island> <folder> '[["name",[x,y,n],[x,y,n],fov],…]' : the island from wherever one likes.
// Each view says where the lens stands, what it looks at and how wide it sees, east, height and north.
// Instead of two places a view may name something and say from how far off to look at it: a place of the island,
// ["lamp","hubLight",[dx,dy,dn],fov], or whichever of the many things of one kind stands nearest to x and n,
// ["fern","Ferns 0",[x,n],[dx,dy,dn],fov].
// LIVE=<address> takes the same views in a game that is already out and lays them beside: left is live, right is new.
// AGE=<seconds> shows it as it looks after so long a game: whatever drifts further and further apart is torn by then.
// HOUR=23 makes it night there, and TORCH=x,y,n puts Vooo with a burning torch in that place. A sixth thing in a view
// is how many seconds to wait before it is taken, for whatever moves.
// STATE=ambientOcclusion:0,shadow:0 sets what the studio can set, to see what one part of a picture comes from.
// DO=<javascript> is done before every picture, with `run`, `island` and `g` in hand: to open somebody's eyes, say.
// Env FLAGS=a,b that he has already been given, HIDE=name|name of what is to be left out, W, H, PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='grape',folder='test-results/eye',list='[]']=process.argv.slice(2),port=+(process.env.PORT||5400+Math.floor(Math.random()*180)),size={width:+(process.env.W??1600),height:+(process.env.H??900)},{LIVE,FLAGS='',HIDE='',AGE='0',HOUR='',TORCH='',STATE='',DO=''}=process.env
mkdirSync(folder,{recursive:true})
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
const take=async address=>{
   const p=await b.newPage({viewport:size}),out=[];p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text().slice(0,160))})
   await p.goto(`${address.replace(/\/$/,'')}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   for(const view of JSON.parse(list.replace(/([[,-])\./g,'$10.')))out.push(await p.evaluate(([[,a,b,c,d,wait=0],flags,hide,age,hour,torch,state,also])=>{
      const {run,g}=island,l=g.camera,still={east:0,north:0,dash:false,soft:false,jump:false,hold:false,interact:false,guard:false,bonk:false,shoot:false},go=n=>{for(let i=0;i<n;i++){run.trail.scene=undefined;run.hero.immune=9;island.move(still,1/60,false)}}
      if(!window.begun){
         window.begun=true;stage.send('begin');for(let i=0;i<12&&stage.hud.screen==='talk';i++)stage.send('skip')
         for(const f of flags.split(',').filter(Boolean))run.journal.flags.add(f)
         run.trail.reset?.();go(200);for(const n of hide.split('|').filter(Boolean))g.scene.traverse(o=>{if(o.name.includes(n))o.visible=false})
      }
      go(12+wait*60);if(also)new Function('run','island','g',also)(run,island,g);if(torch){run.trail.ember=15;run.hero.set(new run.hero.p.constructor(...torch.split(',').map(Number)).setZ(-torch.split(',')[2]),0);go(4)}let eye,look,fov
      let place;try{place=typeof a==='string'&&run.book.get(a)}catch{}
      if(place){look=[place.at.x,place.at.y+.8,place.at.z];eye=[look[0]+b[0],look[1]+b[1],look[2]-b[2]];fov=c}
      else if(typeof a==='string'){
         const from=Object.values(g.visibility).flat(3).find(o=>o?.source&&o.mesh?.name===a)?.source;if(!from)return 'nothing here is called '+a
         let k=0,best=1e9;for(let i=0;i<from.length;i+=16){const q=Math.hypot(from[i+12]-b[0],from[i+14]+b[1]);if(q<best){best=q;k=i}}
         look=[from[k+12],from[k+13]+.3,from[k+14]];eye=[look[0]+c[0],look[1]+c[1],look[2]-c[2]];fov=d
      }else{eye=[a[0],a[1],-a[2]];look=[b[0],b[1],-b[2]];fov=c}
      l.position.set(...eye);l.up.set(0,1,0);l.lookAt(...look);l.fov=fov??50;l.updateProjectionMatrix();l.updateMatrixWorld(true)
      // Mirror and shadows need a few pictures to come after.
      if(hour!=='')g.state.hour=+hour
      for(const o of state.split(',').filter(Boolean)){const [k,v]=o.split(':');g.state[k]=+v}
      for(let i=0;i<8;i++)g.draw(island.clock+age+i/60)
      const q=document.createElement('canvas');q.width=g.canvas.width;q.height=g.canvas.height;q.getContext('2d').drawImage(g.canvas,0,0);return q.toDataURL('image/jpeg',.92)
   },[view,FLAGS,HIDE,+AGE,HOUR,TORCH,STATE,DO]))
   await p.close();return out
}
try{
   const [now,live]=await Promise.all([take(`http://127.0.0.1:${port}`),LIVE&&take(LIVE)]),names=JSON.parse(list.replace(/([[,-])\./g,'$10.')).map(v=>v[0]),sheet=live&&await b.newPage({viewport:{width:size.width*2,height:size.height}})
   for(const [i,url] of now.entries()){
      const file=`${folder}/${names[i]}.jpg`;if(!url.startsWith('data:')){console.log(names[i]+':',url);continue}
      if(live?.[i]?.startsWith('data:')){await sheet.setContent(`<body style="margin:0;display:flex;background:#000">${[live[i],url].map(u=>`<img src="${u}" width="${size.width}">`).join('')}`);await sheet.screenshot({path:file,type:'jpeg',quality:90})}
      else writeFileSync(file,Buffer.from(url.split(',')[1],'base64'))
      console.log(file)
   }
}finally{await b.close();await server.close()}
