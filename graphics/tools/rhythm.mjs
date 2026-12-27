// The card of this machine is shared. It works for us for 2 ms and then lets others in for 6.4, again and again, so a pass
// that takes 2.5 ms is measured as 8.9. As long as it keeps that rhythm the pauses can be taken out of every sample: what
// lies between two of them is known, so each length says for itself how many pauses are in it.
//    node tools/rhythm.mjs : what the rhythm is right now
import {fileURLToPath} from 'node:url'
/** Runs in the page. `clean(ms)` is the time without pauses, or undefined if the card broke its rhythm. */
export async function rhythm(){
   const card=await (await navigator.gpu.requestAdapter()).requestDevice({requiredFeatures:['timestamp-query']}),n=700
   const set=card.createQuerySet({type:'timestamp',count:2*n}),raw=card.createBuffer({size:16*n,usage:512|4}),out=card.createBuffer({size:16*n,usage:9}),work=card.createBuffer({size:2**18,usage:128})
   const pipe=card.createComputePipeline({layout:'auto',compute:{module:card.createShaderModule({code:'@group(0) @binding(0) var<storage,read_write> b:array<f32>;@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g:vec3u){var x=b[g.x%65536];for(var i=0;i<400;i++){x=fract(sin(x+f32(i))*43.7);}b[g.x%65536]=x;}'})}})
   const group=card.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:work}}]}),e=card.createCommandEncoder()
   for(let i=0;i<n;i++){const p=e.beginComputePass({timestampWrites:{querySet:set,beginningOfPassWriteIndex:2*i,endOfPassWriteIndex:2*i+1}});p.setPipeline(pipe);p.setBindGroup(0,group);p.dispatchWorkgroups(1024);p.end()}
   e.resolveQuerySet(set,0,2*n,raw,0);e.copyBufferToBuffer(raw,0,out,0,16*n);card.queue.submit([e.finish()]);await out.mapAsync(1)
   const t=[...new BigUint64Array(out.getMappedRange())].map(v=>Number(v)/1e6),on=[],off=[];let from=t[0]
   // A pause may fall between two of them or into the middle of one.
   for(let i=1;i<2*n;i++)if(t[i]-t[i-1]>1){on.push(t[i-1]-from);off.push(t[i]-t[i-1]);from=t[i]}
   card.destroy()
   const mid=l=>l.sort((a,b)=>a-b)[l.length>>1]
   if(on.length<3)return {on:Infinity,off:0,clean:v=>v}
   const work_=mid(on),rest=mid(off),round=work_+rest
   return {on:work_,off:rest,clean(v){const k=Math.round(v/round);return Math.abs(v-k*round)<work_*1.12?v-k*rest:k?undefined:v<work_*1.12?v:undefined}}
}
/** For the text of a page: `await page.addInitScript(rhythmText)`, then `const {clean}=await window.rhythm()`. */
export const rhythmText='window.rhythm='+rhythm
if(process.argv[1]===fileURLToPath(import.meta.url)){
   const {chrome}=await import('./chrome.mjs'),b=await chrome(['--enable-webgpu-developer-features']),p=await b.newPage()
   await p.goto('chrome://version');for(let i=0;i<3;i++)console.log(await p.evaluate(`(${rhythm})().then(r=>r.off?'works '+r.on.toFixed(2)+' ms, pauses '+r.off.toFixed(2)+' ms':'never pauses')`).catch(e=>e.message))
   process.exit(0)
}
