// node tools/refused.mjs <build> <out> [isles] [// one paint in ten is refused, as another browser might: the picture must stand, only those things missing, and the note must say whyhand] : one paint in ten is refused, as another browser might do. The picture must stand, only those
// things missing, and the note on the page must say why.
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
const [,,build,out,isles='cherry,berry',way='&hand']=process.argv,root=await serve(build),b=await chrome()
for(const name of isles.split(',')){const p=await b.newPage({viewport:{width:402,height:760}});p.on('pageerror',e=>console.log(name,'PAGE',e.message.slice(0,200)))
await p.addInitScript(()=>{let n=0;const D=GPUDevice.prototype;for(const k of ['createRenderPipeline','createRenderPipelineAsync']){const was=D[k];D[k]=function(d){if(d.layout&&d.vertex.buffers?.length&&++n%10===3)d={...d,vertex:{...d.vertex,entryPoint:'nothere'}};return was.call(this,d)}}})
await p.goto(root+name+'/?qa&native'+way);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:60000}).catch(()=>console.log('never opened'))
await p.evaluate(async()=>{const I=window.island,S=window.stage,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false};S.send('begin');for(let i=0;i<40;i++){I.move(still,1/60,true);await new Promise(r=>setTimeout(r,15))}})
await p.screenshot({path:`${out}-${name}.png`});console.log(name,'|',await p.evaluate(()=>document.getElementById('trouble')?.textContent));await p.close()}
process.exit(0)
