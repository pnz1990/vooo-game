// node tools/veil.mjs <built game> [isles] : is anything missing of what the card leaves out because it stands behind something
// else (src/gpu/behind.ts)? Vooo runs, jumps and turns all over the island, once with and once without it, and every fourth
// picture is laid over the other, dot by dot. Says as well how many triangles were left out.
// Env: SAME=1 both times without it, for whoever doubts this tool. PLACES (6), FRAMES at each (96), SHOTS=<folder> for the pictures that differ.
import {writeFileSync,mkdirSync} from 'node:fs'
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
const [,,build='dist/game',isles='berry,volcano,cherry,banana,grape,cotton']=process.argv,{PLACES='6',FRAMES='96',SHOTS}=process.env
const root=await serve(build);let bad=0;if(SHOTS)mkdirSync(SHOTS,{recursive:true})
for(const isle of isles.split(',')){
   const b=await chrome(),pages=[]
   for(const off of [true,Boolean(process.env.SAME)]){
      const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERR',e.message));let said=0;p.on('console',m=>{if(m.type()==='error'&&said++<4)console.log('ERR',m.text().slice(0,300))})
      await p.goto(root+isle+'/?qa&native');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000});await p.waitForTimeout(800)
      await p.evaluate(({off,places})=>{
         const I=window.island,S=window.stage,{run,g}=I,V=run.hero.p.constructor;S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
         g.setQuality?.('High');g.state.scale=1.25;g.resize();I.draw();g.renderer.landed.behind.off=off
         const l=run.book.places.filter(o=>o.kind==='shrine'||o.kind==='checkpoint'||o.kind==='lantern'),from=l.length>=places?l:run.book.places,at=Array.from({length:places},(_,i)=>from[Math.floor(i*from.length/places)].p??from[i].at)
         window.spots=[run.hero.p.clone(),...at].map(p=>new V(p.x,p.y,p.z));window.time=0
         const still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false},live=()=>{run.trail.scene=undefined;run.spill=undefined;run.hero.immune=9;run.journal.hearts=3;run.trail.prize=undefined;run.chat=undefined}
         window.go=async(k,from,n)=>{
            if(!from){I.locate(window.spots[k],.6+k);for(let i=0;i<30;i++){live();I.move(still,1/60,i>20)}}
            for(let i=from;i<from+n;i++){live();I.move({...still,north:Math.cos(i/19),east:Math.sin(i/19),dash:i%60>30,jump:i%45===20,hold:true},1/60,false);if(i%48<16){I.lens.mode='manual';I.lens.heading+=.09}I.draw()}
            const R=g.renderer,out=R.device.createBuffer({size:R.landed.args.size,usage:9}),url=g.canvas.toDataURL();R.flush();const e=R.device.createCommandEncoder();e.copyBufferToBuffer(R.landed.args,0,out,0,out.size);R.device.queue.submit([e.finish()]);await out.mapAsync(1)
            const a=new Uint32Array(out.getMappedRange());let t=0;for(let i=0;i<R.landed.things.length;i++)t+=a[i*5]*a[i*5+1]/3
            return {url,t,at:run.hero.p.toArray().map(v=>+v.toFixed(2)).join(' ')}}
      },{off,places:+PLACES})
      pages.push(p)
   }
   let shots=0,worst=0,where='',differ=0,all=0,left=0
   for(let k=0;k<=+PLACES;k++)for(let i=0;i<+FRAMES;i+=4){
      const [x,y]=await Promise.all(pages.map(p=>p.evaluate(([k,i])=>window.go(k,i,4),[k,i])));shots++;all+=x.t;left+=x.t-y.t
      if(x.at!==y.at){console.log(isle,'he went another way',x.at,'/',y.at);bad++;break}
      // The very first pictures still remember what each page showed while it was loading.
      if(x.url===y.url||!k&&i<8)continue
      const [n,far]=await pages[0].evaluate(async l=>{const [a,b]=await Promise.all(l.map(async u=>{const i=new Image;i.src=u;await i.decode();const c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);return c.getImageData(0,0,i.width,i.height).data}))
         let n=0,far=0;for(let j=0;j<a.length;j+=4){const d=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]));if(d>8)n++;far=Math.max(far,d)}return [n,far]},[x.url,y.url])
      if(n){differ++;if(n>worst){worst=n;where=`place ${k}, picture ${i+4}, ${x.at}, by up to ${far}`;if(SHOTS)[x,y].forEach((o,j)=>writeFileSync(`${SHOTS}/${isle}-${k}-${i+4}-${j?'without':'all'}.png`,Buffer.from(o.url.split(',')[1],'base64')))}}
   }
   if(worst>40)bad++
   console.log(`${isle.padEnd(8)} ${shots} pictures, ${differ} differ${worst?`, at most ${worst} dots (${where})`:''}; left out ${(100*left/all).toFixed(0)} % of ${(all/shots/1e3).toFixed(0)}k triangles`)
   await b.close()
}
console.log(bad?'WRONG: something is missing':'nothing is missing');process.exit(bad?1:0)
