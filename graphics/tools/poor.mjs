// node tools/poor.mjs <build> <out> [isles] [kept features] : a device with baseline WebGPU limits and only the selected optional features.
import {limitDevice} from './limits.mjs'
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
import {writeFileSync} from 'node:fs'
const [,,build,out,isles='berry,volcano,cherry,banana,grape,cotton',keep='']=process.argv,root=await serve(build),b=await chrome()
let bad=0
for(const name of isles.split(',')){const c=await b.newContext({viewport:{width:402,height:760},deviceScaleFactor:2,isMobile:true,hasTouch:true}),p=await c.newPage(),said=new Map();const say=t=>said.set(t.slice(0,420),(said.get(t.slice(0,420))??0)+1);p.on('pageerror',e=>say('PAGE '+e.message));p.on('console',m=>{if(m.type()==='error')say(m.text())})
await p.addInitScript(limitDevice,keep)
await p.goto(root+name+'/?qa&native');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:60000}).catch(()=>say('never opened'))
const u=await p.evaluate(async()=>{const I=window.island,S=window.stage,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false};S.send('begin');for(let i=0;i<40;i++){I.move(still,1/60,true);await new Promise(r=>setTimeout(r,15))}I.draw();return I.g.canvas.toDataURL()}).catch(e=>{say(e.message);return ''})
if(u)writeFileSync(out+'-'+name+'.png',Buffer.from(u.split(',')[1],'base64'))
if(said.size)bad++
console.log(name,said.size?'':'nothing wrong');for(const [t,n] of said)console.log('  ',n+'x',t);await c.close()}
process.exit(bad?1:0)
