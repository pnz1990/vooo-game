// node tools/poor.mjs <build> <out> [isles] [kept features] : a browser whose card has only what an iPhone has: none of the extras, the least of every limit.
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
import {writeFileSync} from 'node:fs'
const [,,build,out,isles='berry,volcano,cherry,banana,grape,cotton',keep='']=process.argv,root=await serve(build),b=await chrome()
for(const name of isles.split(',')){const c=await b.newContext({viewport:{width:402,height:760},deviceScaleFactor:2,isMobile:true,hasTouch:true}),p=await c.newPage(),said=new Map();const say=t=>said.set(t.slice(0,420),(said.get(t.slice(0,420))??0)+1);p.on('pageerror',e=>say('PAGE '+e.message));p.on('console',m=>{if(m.type()==='error')say(m.text())})
await p.addInitScript(keep=>{const A=GPUAdapter.prototype,was=A.requestDevice,have=new Set(keep.split('+')),f=Object.getOwnPropertyDescriptor(A,'features');Object.defineProperty(A,'features',{get(){return new Set([...f.get.call(this)].filter(x=>have.has(x)))}})
 const least={maxStorageBuffersPerShaderStage:8,maxInterStageShaderVariables:16,maxVertexBuffers:8,maxComputeWorkgroupStorageSize:16384,maxBufferSize:268435456,maxStorageBufferBindingSize:134217728,minUniformBufferOffsetAlignment:256}
 A.requestDevice=function(d){const r={...d.requiredLimits};for(const k in r)if(k in least)r[k]=k.startsWith('min')?least[k]:Math.min(r[k],least[k]);window.asked=[d.requiredFeatures,r];return was.call(this,{...d,requiredLimits:r})}},keep)
await p.goto(root+name+'/?qa&native&hand');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:60000}).catch(()=>say('never opened'))
const u=await p.evaluate(async()=>{const I=window.island,S=window.stage,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false};S.send('begin');for(let i=0;i<40;i++){I.move(still,1/60,true);await new Promise(r=>setTimeout(r,15))}I.draw();return I.g.canvas.toDataURL()}).catch(e=>{say(e.message);return ''})
if(u)writeFileSync(out+'-'+name+'.png',Buffer.from(u.split(',')[1],'base64'))
console.log(name,said.size?'':'nothing wrong');for(const [t,n] of said)console.log('  ',n+'x',t);await c.close()}
process.exit(0)
