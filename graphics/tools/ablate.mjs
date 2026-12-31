// node tools/ablate.mjs <build> <islands> <variant,...> [frames] : what does a part of a paint cost?
// Replaces functions in the finished text of every paint, in the page, without a build, and weighs each pass by name.
// `base` is the game as it is; `a+b` does both. Add a line to `all` for whatever you want to know about: name the
// function and what it is to answer instead. Two runs of `base` differ by .02 ms. `hits` says how many texts were changed:
// with 0 nothing was tried. SCALE=.12 paints a tiny picture, and what is left is the price of the corners.
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
import {rhythmText} from './rhythm.mjs'
const [,,build,isles='berry,grape',list='base',frames='120']=process.argv,scale=+(process.env.SCALE??0),root=await serve(build),table={}
for(const name of isles.split(','))for(const v of list.split(',')){const b=await chrome(['--enable-webgpu-developer-features']),p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text().slice(0,300))})
await p.addInitScript(rhythmText);await p.addInitScript(v=>{window.hit=0
 const cut=(t,n,to)=>{const i=t.indexOf('fn '+n+'(');if(i<0)return t;const j=t.indexOf('{',i);let d=0,k=j;for(;k<t.length;k++){if(t[k]==='{')d++;if(t[k]==='}'&&--d===0)break}window.hit++;return t.slice(0,j)+'{'+to+'}'+t.slice(k+1)}
 const all={base:t=>t,
  pcf1:t=>cut(t,'pcf','return textureSampleCompareLevel(slab,slab_s,p.xy,p.z);'),
  pcf0:t=>cut(t,'pcf','return 1.;'),shade0:t=>cut(t,'shadeAt','return 1.;'),leaf0:t=>cut(t,'underLeaf','return 1.;'),
  near0:t=>cut(t,'nearby',window.nearTo),
  cav:t=>cut(t,'shadeCavities','return 1.;'),rim:t=>cut(t,'backlight','return vec3f(0.);'),}
 const o=GPUDevice.prototype.createShaderModule;GPUDevice.prototype.createShaderModule=function(d){return o.call(this,{...d,code:v.split('+').reduce((t,k)=>all[k](t),d.code)})}
 for(const k of ['beginRenderPass','beginComputePass']){const was=GPUCommandEncoder.prototype[k];GPUCommandEncoder.prototype[k]=function(d){if(d?.timestampWrites&&window.names){const i=d.timestampWrites.beginningOfPassWriteIndex/2;window.names[i]=(d.label||(k==='beginRenderPass'?(d.colorAttachments?.[0]?.loadOp+' '+(d.depthStencilAttachment?.depthLoadOp??'')):'sum'))+'@'+window.names[i]}return was.call(this,d)}}
 window.nearTo='skyLeft=1.;sunLeft=1.;neighbourGlow=vec3f(0.);'
},v)
await p.goto(root+name+'/?qa&waves');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:60000})
const r=await p.evaluate(async({frames,scale})=>{const I=window.island,S=window.stage,{run,g}=I,R=g.renderer,card=R.device,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
 S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip');if(scale){g.state.scale=scale;g.resize()}g.meter.enabled=false
 const live=()=>{run.trail.scene=undefined;run.spill=undefined;run.hero.immune=9;run.trail.prize=undefined;run.chat=undefined},lit=run.book.places.filter(o=>o.kind==='lantern'),spots=[run.hero.p.clone(),lit[lit.length>>1].at.clone()],out={}
 spots[1].x+=1.2;const most=256,set=card.createQuerySet({type:'timestamp',count:2*most}),solved=card.createBuffer({size:16*most,usage:512|4})
 for(const at of spots){if(at!==spots[0])I.locate(at,.6);for(let i=0;i<40;i++){live();I.move(still,1/60,i%8===7)}
 const {clean}=await window.rhythm(),least=new Map(),often=new Map()
 for(let i=0;i<frames;i++){live();I.move(still,1/60,false);I.lens.mode='manual';I.lens.heading=.6+i*.004;const names=window.names=[],seen={}
  const was=R.clock;R.clock={writes(){const t=R.getRenderTarget(),w=(t?t.width+'x'+t.height:'screen'),n=seen[w]=(seen[w]??0)+1;const k=2*names.push(w+'|'+n)-2;return {querySet:set,beginningOfPassWriteIndex:k,endOfPassWriteIndex:k+1}}}
  I.draw();R.clock=was;const n=names.length,o=card.createBuffer({size:16*n,usage:9}),e=card.createCommandEncoder();e.resolveQuerySet(set,0,2*n,solved,0);e.copyBufferToBuffer(solved,0,o,0,16*n);card.queue.submit([e.finish()]);await o.mapAsync(1);const t=new BigUint64Array(o.getMappedRange());names.forEach((k,j)=>{const v=clean(Number(t[2*j+1]-t[2*j])/1e6);if(v>=0)least.set(k,Math.min(v,least.get(k)??9e9));often.set(k,(often.get(k)??0)+1)});o.destroy()}
 for(const [k,v] of least){const w=k.includes('2400')||k.includes('screen')?k.replace('2400x1350',''):k.replace(/\|.*/,'');out[w]=(out[w]??0)+v*often.get(k)/frames/spots.length}}
 return {hit:window.hit,out}},{frames:+frames,scale})
const sum=Object.values(r.out).reduce((a,b)=>a+b,0);console.log(name.padEnd(8),v.padEnd(12),'all',sum.toFixed(2),'| big',Object.entries(r.out).filter(([k])=>k.includes('@|')).reduce((a,[,v])=>a+v,0).toFixed(2),'hits',r.hit,' ',Object.entries(r.out).sort((a,b)=>b[1]-a[1]).slice(0,18).map(([k,v])=>k+' '+v.toFixed(2)).join(', '));await b.close()}
process.exit(0)
