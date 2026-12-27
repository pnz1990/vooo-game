// node tools/standing.mjs <build> <isle> out.jpg x,y,z@heading … : Vooo stands there, on High, as a player sees it. One picture for each.
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
import {resolve} from 'node:path'
const [,,build,isle,out,...views]=process.argv,root=await serve(resolve(build)),b=await chrome(),p=await b.newPage({viewport:{width:1600,height:900}})
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text().slice(0,200))})
await p.goto(root+isle+'/?qa&native');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000});await p.waitForTimeout(1000)
for(const [i,v] of views.entries()){const [at,h]=v.split('@');await p.evaluate(async([at,h])=>{const I=window.island,S=window.stage,{run,g}=I,V=run.hero.p.constructor,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
 S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip');g.setQuality?.('High');g.state.scale=1.25;g.resize();const [x,y,z]=at.split(',').map(Number)
 I.locate(new V(x,run.floor.surface(x,z,y+2),z),h);for(let i=0;i<50;i++){run.hero.immune=9;run.trail.scene=undefined;run.chat=undefined;I.move(still,1/60,i>30)}await g.renderer.device.queue.onSubmittedWorkDone()},[at,+h||0]);await p.screenshot({path:out.replace('.jpg',`-${i}.jpg`),type:'jpeg',quality:92})}
await b.close();process.exit(0)
