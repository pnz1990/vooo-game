// node tools/phone.mjs <build> [isles]: a touch viewport on Chromium with baseline WebGPU limits. What does its card have to hold?
//
// Too many buffers, and Safari shows a black picture without a word: on 2026-12-27 an iPhone 17 Pro showed islands with up
// to 5,124 of them and stayed black at 5,732. Since then the corners of all shapes share large pages (src/gpu/pages.ts), and
// no island needs more than a few hundred. This keeps it that way: it fails above MOST things (1000) or ROOM MB (500), on
// any error, and when the picture is black. LIST=20 names the largest. FAIL=hang or FAIL=dark plays a card that has died:
// then the game has to come back twice with a smaller picture, and say what is wrong at the third time. FAIL=deaf loses
// only the question itself: then nothing may happen.
import {limitDevice} from './limits.mjs'
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
import {resolve} from 'node:path'
const [,,build='dist/game',isles='berry,volcano,cherry,banana,grape,cotton']=process.argv,{MOST=1000,ROOM=500,LIST=0,FAIL=''}=process.env,root=await serve(resolve(build)),b=await chrome();let bad=0
for(const name of isles.split(',')){
   const c=await b.newContext({viewport:{width:402,height:760},deviceScaleFactor:3,isMobile:true,hasTouch:true}),p=await c.newPage(),said=new Set();let loads=0
   p.on('load',()=>loads++);p.on('pageerror',e=>said.add(e.message));p.on('console',m=>{if(m.type()==='error')said.add(m.text().slice(0,200))})
   await p.addInitScript(limitDevice)
   await p.addInitScript(fail=>{
      const live=window.live=new Map(),size={rgba16float:8,rgba32float:16,r16float:2,rg8unorm:2,r8unorm:1},D=GPUDevice.prototype
      // The changing index pool and its matching draw arguments must be consumed together on each pass.
      window.worldDraws=0
      for(const P of [GPURenderPassEncoder,GPURenderBundleEncoder]){
         const draw=P.prototype.drawIndexedIndirect
         P.prototype.drawIndexedIndirect=function(buffer,offset){
            if(buffer.label==='args'){
               if(P===GPURenderBundleEncoder)throw Error('world draw recorded in a bundle')
               window.worldDraws++
            }
            return draw.call(this,buffer,offset)
         }
      }
      const texture=D.createTexture;D.createTexture=function(d){const t=texture.call(this,d);live.set(t,[`${t.format} ${t.width}x${t.height}x${t.depthOrArrayLayers} ${d.label??''}`,t.width*t.height*t.depthOrArrayLayers*(size[t.format]??4)*(t.mipLevelCount>1?1.33:1)]);return t}
      const buffer=D.createBuffer;D.createBuffer=function(d){const t=buffer.call(this,d);live.set(t,[`buffer ${d.label??''}`,d.size]);return t}
      for(const P of [GPUTexture,GPUBuffer]){const was=P.prototype.destroy;P.prototype.destroy=function(){live.delete(this);return was.call(this)}}
      if(fail==='hang')GPUBuffer.prototype.mapAsync=GPUQueue.prototype.onSubmittedWorkDone=()=>new Promise(()=>{})
      if(fail==='deaf')GPUBuffer.prototype.mapAsync=()=>new Promise(()=>{})
      if(fail==='dark'){const was=GPUBuffer.prototype.getMappedRange;GPUBuffer.prototype.getMappedRange=function(...a){const r=was.apply(this,a);new Uint8Array(r).fill(0);return r}}
   },FAIL)
   await p.goto(root+name+'/');await p.waitForFunction(()=>window.live?.size>20,null,{timeout:90000})
   if(FAIL){
      for(let i=0;i<(FAIL==='deaf'?14:50);i++){await p.waitForTimeout(3000);if(loads>=3&&await p.evaluate(()=>!!document.getElementById('trouble')).catch(()=>0))break}
      const note=await p.evaluate(()=>[localStorage.getItem('vooo.sharp.v1'),document.getElementById('trouble')?.textContent]);console.log(name,'loads',loads,...note);if(FAIL==='deaf'?loads!==1||note[1]:loads!==3||!note[1])bad++
   }else{
      let was=-1,calm=0;for(let i=0;i<60&&calm<6;i++){await p.waitForTimeout(1000);const n=await p.evaluate(()=>live.size);calm=n===was?calm+1:0;was=n}
      await p.touchscreen.tap(200,600);await p.waitForTimeout(2500)
      const r=await p.evaluate(()=>{const by=new Map();let all=0;for(const [k,n] of live.values()){all+=n;const e=by.get(k)??[0,0];e[0]++;e[1]+=n;by.set(k,e)}return {limited:!!window.asked&&!window.asked[0]?.length,draws:window.worldDraws,all:Math.round(all/1e6),n:live.size,note:document.getElementById('trouble')?.textContent,top:[...by].sort((a,b)=>b[1][1]-a[1][1]).map(([k,[n,s]])=>`   ${(s/1e6).toFixed(1)} MB in ${n} ${k}`)}})
      const shot=(await p.screenshot({type:'png'})).toString('base64'),light=await p.evaluate(async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=new OffscreenCanvas(40,40).getContext('2d');c.drawImage(i,0,0,i.width,i.height*.6,0,0,40,40);const d=c.getImageData(0,0,40,40).data;let n=0;for(let k=0;k<d.length;k+=4)n+=d[k]+d[k+1]+d[k+2];return Math.round(n/4800)},shot)
      const wrong=[!r.limited&&'unrestricted device',!r.draws&&'no world draws',r.n>+MOST&&'too many things',r.all>+ROOM&&'too much room',light<12&&'black',said.size&&[...said].slice(0,2).join(' | '),r.note].filter(Boolean);if(wrong.length)bad++
      console.log(name,`${r.n} things, ${r.all} MB, light ${light}`,wrong.length?'WRONG: '+wrong.join('; '):'well');if(+LIST)console.log(r.top.slice(0,+LIST).join('\n'))
   }
   await c.close()
}
console.log(bad?bad+' went wrong':'all well');process.exit(bad?1:0)
