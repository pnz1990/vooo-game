// node tools/bench.mjs <built game> [file.json] : what does a frame cost, on every island, at the setting everybody plays?
//    node tools/bench.mjs --compare <before.json> <after.json> : the two side by side
//    node tools/bench.mjs --floor <after.json> : against the game before WebGPU (old-game.json, the same card and size). The user
//            wants it 1.35 times as fast for good, on the card and in script: whatever the picture is to gain has to fit in there.
//            Says no as soon as that is lost, or one island has become slower than it was.
// Stands at the start and beside lanterns all over the island, turns slowly with the clock running, and weighs every draw
// call by itself: the card of this machine is shared, so a whole pass is mostly waiting, and only the least of many
// samples of something short is the truth. A call that comes every third frame counts a third. Script time is taken on its
// own, without any of that, while Vooo runs. Knows the game before and after it went to WebGPU. Env:
//    W, H (1920 x 1080), QUALITY=High|Balanced|Light, LEVELS=berry,volcano,..., PLACES how many on each (5), FRAMES (40)
//    HAND=1 uses CPU selection as on Safari. WebGPU draws count renderer commands, including bundled draws.
//    SCALE  points painted for one of the canvas, along a side, if not what the quality says
//    AT='[[x,y,z],…]' stands there instead, AT=grass where the grass is thickest. HIDE=Sward|… does without what is called that
//    DEAR=8 names the dearest things at every place
//    WHOLE=1 weighs whole passes: things of one pass help each other, so this is what a player's card does
//            The pauses of the shared card are taken out of every sample (see rhythm.mjs).
import {chrome} from './chrome.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {serve} from './pad/hands.mjs'
import {rhythmText} from './rhythm.mjs'
const f1=v=>v===undefined?'–':v.toFixed(v<10?2:1),sum=o=>Object.values(o).reduce((a,b)=>a+b,0)
const floor=process.argv[2]==='--floor'
if(floor)process.argv.splice(3,0,resolve(import.meta.dirname,'old-game.json'))
if(floor||process.argv[2]==='--compare'){
   const [a,b]=process.argv.slice(3,5).map(f=>JSON.parse(readFileSync(f,'utf8'))),rows=[['','card ms','','','script ms','','','draws','','triangles k','','starts s','']]
   const all=[[],[],[],[]]
   for(const n of Object.keys(a.isles)){const x=a.isles[n],y=b.isles[n];if(!y)continue
      rows.push([n,f1(x.card),f1(y.card),(x.card/y.card).toFixed(1)+'x',f1(x.script),f1(y.script),(x.script/y.script).toFixed(1)+'x',x.draws.toFixed(0),y.draws.toFixed(0),(x.triangles/1e3).toFixed(0),(y.triangles/1e3).toFixed(0),f1(x.start),f1(y.start)])
      all[0].push(x.card);all[1].push(y.card);all[2].push(x.script);all[3].push(y.script)}
   const mean=l=>l.reduce((p,q)=>p+q,0)/l.length;rows.push(['all',f1(mean(all[0])),f1(mean(all[1])),(mean(all[0])/mean(all[1])).toFixed(1)+'x',f1(mean(all[2])),f1(mean(all[3])),(mean(all[2])/mean(all[3])).toFixed(1)+'x','','','','','',''])
   for(const r of rows)console.log(r.map((c,i)=>i?String(c).padStart(10):String(c).padEnd(9)).join(''))
   if(floor){
      const card=mean(all[0])/mean(all[1]),script=mean(all[2])/mean(all[3]),slow=Object.keys(b.isles).filter(n=>a.isles[n]).filter(n=>b.isles[n].card>a.isles[n].card*1.02||b.isles[n].script>a.isles[n].script*1.02),good=card>=1.35&&script>=1.35&&!slow.length
      console.log(`${good?'above':'BELOW'} the floor of 1.35: card ${card.toFixed(2)}, script ${script.toFixed(2)}, left for the picture ${(mean(all[0])/1.35-mean(all[1])).toFixed(2)} ms${slow.length?', slower than it was: '+slow.join(', '):''}`);process.exit(good?0:1)
   }
   process.exit(0)
}
const {W=1920,H=1080,QUALITY='High',LEVELS='berry,volcano,cherry,banana,grape,cotton',PLACES=5,FRAMES=40,SCALE=0,WHOLE='',DEAR=0,AT='',HIDE=''}=process.env,[,,build='dist/game',file]=process.argv
const hand=process.env.HAND==='1'
const root=await serve(resolve(build)),out={build,hand,size:[+W,+H],quality:QUALITY,isles:{}}
for(const name of LEVELS.split(',')){
   const b=await chrome(['--enable-webgpu-developer-features'])
   try{
      const p=await b.newPage({viewport:{width:+W,height:+H}});p.on('pageerror',e=>console.log(name,'ERR',e.message))
      await p.addInitScript(rhythmText)
      await p.addInitScript(()=>{
         // Every way to draw, with a clock round it when `window.weigh` asks for one.
         const G=WebGL2RenderingContext.prototype,wrap=(host,key,ext)=>{const was=host[key];if(!was)return;host[key]=function(...a){const w=window.weigh;return w?w(ext?window.weighGl:this,()=>was.apply(this,a),key+a.slice(1).filter(v=>typeof v==='number').join()):was.apply(this,a)}}
         for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])wrap(G,k)
         const ask=G.getExtension;G.getExtension=function(n){const e=ask.call(this,n);if(n==='WEBGL_multi_draw'&&e&&!e.weighed){window.weighGl=this;e.weighed=true;for(const k of ['multiDrawElementsWEBGL','multiDrawArraysWEBGL','multiDrawElementsInstancedWEBGL'])wrap(e,k,true)}return e}
      })
      await p.goto(root+name+'/?qa&native&waves'+(hand?'&hand':''));await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
      const start=await p.evaluate(()=>performance.now()/1000)
      await p.waitForTimeout(1500)
      const got=await p.evaluate(async({hand,quality,places,frames,scale,whole,at_,hide})=>{
         const I=window.island,S=window.stage,{run,g}=I,gl=g.renderer.getContext?.(),card=g.renderer.device,V=run.hero.p.constructor,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
         if(hand&&!g.renderer.hands)throw Error('CPU selection was requested but is inactive')
         S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
         S.hud.quality=['Auto','High','Balanced','Light'].indexOf(quality);g.state.scale=scale||(card?{High:1.25,Balanced:1,Light:.67}:{High:1.6,Balanced:1,Light:.75})[quality];g.setQuality?.(quality);g.resize();g.meter.enabled=false
         const lit=run.book.places.filter(o=>o.kind==='lantern'),spots=[run.hero.p.clone()]
         for(let i=0;i<places-1&&lit.length;i++){const {at}=lit[Math.min(lit.length-1,Math.round((i+.5)*lit.length/(places-1)-.5))];for(let k=0;k<8;k++){const a=(3-k)*Math.PI/4,x=at.x+1.15*Math.sin(a),z=at.z-1.15*Math.cos(a),y=run.floor.surface(x,z,at.y+1.2);if(Math.abs(y-at.y)<.8){spots.push(new V(x,y+.02,z));break}}}
         if(at_==='grass'){
            // Where the most squares of grass stand round one: there it costs what it can cost.
            const l=[];g.scene.traverse(o=>{if(o.name.startsWith('Sward ')){const a=o.instanceMatrix.array;for(let i=0;i<o.count;i++)l.push([a[i*16+12],a[i*16+13],a[i*16+14]])}});spots.length=0
            for(let k=0;k<places&&l.length;k++){let best,most=-1;for(let i=0;i<240;i++){const c=l[Math.floor(i*l.length/240)];if(spots.some(s=>Math.hypot(s.x-c[0],s.z-c[2])<20))continue;let n=0;for(let j=k;j<l.length;j+=7)if(Math.hypot(l[j][0]-c[0],l[j][2]-c[2])<13&&Math.abs(l[j][1]-c[1])<4)n++;if(n>most){most=n;best=c}}if(best)spots.push(new V(best[0],best[1]+.8,best[2]))}
         }else if(at_){spots.length=0;for(const p of JSON.parse(at_))spots.push(new V(...p))}
         if(hide)g.scene.traverse(o=>{if(hide.split('|').some(n=>o.name.startsWith(n)))o.layers.mask=0})
         const timer=gl?.getExtension('EXT_disjoint_timer_query_webgl2'),wait=()=>new Promise(r=>setTimeout(r)),one=new Uint8Array(4)
         const live=()=>{run.trail.scene=undefined;run.spill=undefined;run.hero.immune=9;run.journal.hearts=3;run.trail.prize=undefined;run.chat=undefined}
         const {clean,off}=await window.rhythm(),result=[];let lost=0
         for(const at of spots){
            I.locate(at,.6);for(let i=0;i<30;i++){live();I.move(still,1/60,i%10===9)}
            // Script: he runs, the lens follows, and the card gets all the time it wants in between.
            const script=[];for(let i=0;i<90;i++){live();const t0=performance.now();I.move({...still,north:Math.cos(i/28),east:Math.sin(i/28),jump:i%45===20,hold:true},1/60,true);script.push(performance.now()-t0);if(card)await card.queue.onSubmittedWorkDone();else if(i%2)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one);if(i%30===29)await wait()}
            I.locate(at,.6);for(let i=0;i<10;i++){live();I.move(still,1/60,false)}
            // Card.
            const least=new Map(),often=new Map(),pending=[];let seen,calls=0,triangles=0
            const read=()=>{while(pending.length){const o=pending[0];if(!gl.getQueryParameter(o.q,gl.QUERY_RESULT_AVAILABLE))return false;const v=clean(gl.getQueryParameter(o.q,gl.QUERY_RESULT)/1e6);if(v===undefined)lost++;else if(!gl.getParameter(timer.GPU_DISJOINT_EXT))least.set(o.key,Math.min(v,least.get(o.key)??Infinity));gl.deleteQuery(o.q);pending.shift()}return true}
            if(card){
               const most=2048,R=g.renderer,set=card.createQuerySet({type:'timestamp',count:2*most}),solved=card.createBuffer({size:16*most,usage:512|4}),was=R.clock
               for(let i=0;i<frames;i++){
                  live();seen=new Map();I.move(still,1/60,false);I.lens.mode='manual';I.lens.heading=.6+i*.004;R.info.reset()
                  const names=[]
                  R.clock={apart:!whole,writes(what){const t=R.getRenderTarget();what??=whole?t?t.width+'x'+t.height+'|':'screen|':'pass';if(names.length>=most)return;const n=seen.get(what)??0;seen.set(what,n+1);const k=2*names.push(what+'|'+n)-2;return {querySet:set,beginningOfPassWriteIndex:k,endOfPassWriteIndex:k+1}}}
                  I.draw();R.clock=was;calls+=R.info.render.calls;triangles+=R.info.render.triangles
                  const n=names.length,out=card.createBuffer({size:16*n,usage:8|1}),e=card.createCommandEncoder()
                  e.resolveQuerySet(set,0,2*n,solved,0);e.copyBufferToBuffer(solved,0,out,0,16*n);card.queue.submit([e.finish()])
                  await out.mapAsync(1);const t=new BigUint64Array(out.getMappedRange())
                  names.forEach((key,j)=>{const v=clean(Number(t[2*j+1]-t[2*j])/1e6);if(v===undefined)lost++;often.set(key,(often.get(key)??0)+1);if(v>=0)least.set(key,Math.min(v,least.get(key)??Infinity))});out.destroy()
               }
            }else for(let i=0;i<frames;i++){
               live();seen=new Map();I.move(still,1/60,false);I.lens.mode='manual';I.lens.heading=.6+i*.004;g.renderer.info.reset()
               let open;window.weigh=(ctx,draw,what)=>{const v=ctx.getParameter(ctx.VIEWPORT),fb=ctx.getParameter(ctx.FRAMEBUFFER_BINDING);if(whole){if(open?.fb!==fb||open.w!==v[2]){if(open)ctx.endQuery(timer.TIME_ELAPSED_EXT);const base=v[2]+'x'+v[3]+(fb?'|':'|screen'),n=seen.get(base)??0;seen.set(base,n+1);const key=base+'|'+n,q=ctx.createQuery();calls++;often.set(key,(often.get(key)??0)+1);ctx.beginQuery(timer.TIME_ELAPSED_EXT,q);pending.push({q,key});open={fb,w:v[2]}}draw();return}const base=[v[2]+'x'+v[3],fb?'':'screen',what].join('|'),n=(seen.get(base)??0);seen.set(base,n+1);const key=base+'|'+n,q=ctx.createQuery();calls++;often.set(key,(often.get(key)??0)+1);ctx.beginQuery(timer.TIME_ELAPSED_EXT,q);draw();ctx.endQuery(timer.TIME_ELAPSED_EXT);pending.push({q,key})}
               g.draw?.call?I.draw():I.draw();window.weigh=undefined;if(open)gl.endQuery(timer.TIME_ELAPSED_EXT);triangles+=g.renderer.info.render.triangles
               gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one)
               for(let k=0;k<200&&!read();k++)await wait()
            }
            const passes={},card_=Boolean(card),dear=[...least].map(([k,v])=>[v*often.get(k)/frames,k]).sort((a,b)=>b[0]-a[0]).slice(0,12).map(([v,k])=>v.toFixed(3)+' '+k);let sum=0;for(const [key,n] of often){const ms=(least.get(key)??0)*n/frames,where=key.split('|').slice(0,card_?1:2).join(' ').trim();passes[where]=(passes[where]??0)+ms;sum+=ms}
            script.sort((a,b)=>a-b);result.push({at:at.toArray().map(v=>+v.toFixed(1)),card:sum,passes,dear,script:script[45],late:script[81],draws:calls/frames,triangles:triangles/frames})
         }
         return {result,lost,off,sizes:{canvas:[g.canvas.width,g.canvas.height],raw:[g.raw.width,g.raw.height]},heap:performance.memory?.usedJSHeapSize/1e6,memory:{...g.renderer.info.memory},programs:g.renderer.info.programs.length}
      },{hand,quality:QUALITY,places:+PLACES,frames:+FRAMES,scale:+SCALE,whole:Boolean(WHOLE),at_:AT,hide:HIDE})
      const mean=k=>got.result.reduce((s,o)=>s+o[k],0)/got.result.length,passes={};for(const o of got.result)for(const [k,v] of Object.entries(o.passes))passes[k]=(passes[k]??0)+v/got.result.length
      out.isles[name]={start,card:mean('card'),worst:Math.max(...got.result.map(o=>o.card)),script:mean('script'),late:mean('late'),draws:mean('draws'),triangles:mean('triangles'),passes,places:got.result,sizes:got.sizes,heap:got.heap,memory:got.memory,programs:got.programs}
      if(got.lost)console.log(`         ${got.lost} samples thrown away, the card was out of step (pauses of ${got.off.toFixed(1)} ms)`)
      const o=out.isles[name];console.log(`${name.padEnd(8)} card ${f1(o.card)} ms (worst ${f1(o.worst)}), script ${f1(o.script)} ms (one in ten ${f1(o.late)}), ${o.draws.toFixed(0)} draws, ${(o.triangles/1e3).toFixed(0)}k triangles, ready after ${f1(start)} s, heap ${o.heap?.toFixed(0)} MB, shades ${o.sizes.raw.join('x')} for ${o.sizes.canvas.join('x')}`)
      console.log('         '+Object.entries(passes).sort((a,b)=>b[1]-a[1]).slice(0,9).map(([k,v])=>`${k} ${f1(v)}`).join(', '))
      if(process.env.DEAR)for(const q of got.result)console.log('   at '+q.at.join(' ')+': '+q.card.toFixed(2)+' ms\n      '+q.dear.slice(0,+DEAR).join('\n      '))
   }finally{await b.close()}
}
const l=Object.values(out.isles);console.log(`all      card ${f1(l.reduce((s,o)=>s+o.card,0)/l.length)} ms, script ${f1(l.reduce((s,o)=>s+o.script,0)/l.length)} ms`)
if(file)writeFileSync(file,JSON.stringify(out,null,1))
process.exit(0)
