// node tools/truth.mjs <build before> <build after> [folder] : how far is what one sees from the truth, before and after?
// The truth is the same moment painted 64 times over, each time from a part of a point further on, and laid together: no
// steps on any edge, no grain, no blur. Then the picture as it stands on the screen (the browser's own scaling included),
// for both builds: standing still, turning, and running. Three numbers, each the less the better, in steps of 255:
//    off      by how much a point is wrong, all in all
//    edge     the same, only where there is something to see: the tenth part of the picture with the most detail
//    shimmer  by how much that mistake changes from one picture to the next: what crawls and flickers on the way
// The glow round bright things is left out: how wide it is, is a matter of taste. The truth and the pictures before are kept in
// the folder and used again. Env LEVELS, PLACES (3), W, H (1920 x 1080), QUALITY, KEEP=1 to keep the pictures after as well.
// With - for the second build it only paints the truth.
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {serve,scratch} from './pad/hands.mjs'
const {W=1920,H=1080,QUALITY='High',LEVELS='berry,volcano,cherry,banana,grape',PLACES=3,KEEP}=process.env,[,,was,now,out=scratch]=process.argv
const roots=[await serve(resolve(was)),now==='-'?'':await serve(resolve(now))],size={width:+W,height:+H},few=4
mkdirSync(out,{recursive:true})
const judge=await(await chromium.launch({channel:'chromium'})).newPage()
await judge.evaluate(()=>{
   const load=async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);return c.getImageData(0,0,i.width,i.height)}
   const grey=d=>{const g=new Float32Array(d.length/4);for(let i=0;i<g.length;i++)g[i]=.2126*d[4*i]+.7152*d[4*i+1]+.0722*d[4*i+2];return g}
   window.compare=async(truths,pictures)=>{
      const n=truths.length;let off=0,edge=0,shimmer=0,before
      for(let k=0;k<n;k++){
         const T=await load(truths[k]),P=await load(pictures[k]),a=grey(T.data),b=grey(P.data),w=T.width,h=T.height,wrong=new Float32Array(a.length),busy=new Float32Array(a.length);let s=0
         for(let i=0;i<a.length;i++){let e=0;for(let c=0;c<3;c++)e+=(T.data[4*i+c]-P.data[4*i+c])**2;s+=e/3;wrong[i]=b[i]-a[i]}
         off+=Math.sqrt(s/a.length)/n
         for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;busy[i]=Math.abs(a[i+1]-a[i-1])+Math.abs(a[i+w]-a[i-w])}
         const hist=new Uint32Array(1024);for(const v of busy)hist[Math.min(1023,v|0)]++;let left=a.length*.1,at=1023;while(at>0&&left>hist[at])left-=hist[at--]
         let q=0,m=0;for(let i=0;i<a.length;i++)if(busy[i]>=at){q+=wrong[i]**2;m++}edge+=Math.sqrt(q/m)/n
         if(before){let z=0;for(let i=0;i<a.length;i++)z+=(wrong[i]-before[i])**2;shimmer+=Math.sqrt(z/a.length)/(n-1)}
         before=wrong
      }
      return {off,edge,shimmer}
   }
})
const open=async(root,name)=>{
   const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:size})
   p.on('pageerror',e=>console.log(name,'ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(name,'ERR',m.text().slice(0,300))})
   await p.goto(root+name+'/?qa&native');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000});await p.waitForTimeout(800)
   await p.evaluate(({quality,places})=>{
      const I=window.island,S=window.stage,{run,g}=I,V=run.hero.p.constructor,still=window.still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      // The setting itself decides how large it paints: that is part of what is being weighed.
      S.hud.quality=['Auto','High','Balanced','Light'].indexOf(quality)-1;history.replaceState(null,'','?qa');const k=S.hud.screen;S.send('pause');S.send('quality');S.send('back');for(let i=0;i<3&&S.hud.screen!=='play';i++)S.send('back')
      g.state.glow=0;g.canvas.style.zIndex=99999;g.canvas.style.position='fixed';g.canvas.style.inset=0
      for(const e of document.body.querySelectorAll('*'))if(e!==g.canvas&&!e.contains(g.canvas))e.style.visibility='hidden'
      const lit=run.book.places.filter(o=>o.kind==='lantern');window.spots=[]
      for(let i=0;i<places;i++){const {at}=lit[Math.min(lit.length-1,Math.round((i+.5)*lit.length/places-.5))];for(let k=0;k<8;k++){const a=(3-k)*Math.PI/4,x=at.x+1.15*Math.sin(a),z=at.z-1.15*Math.cos(a),y=run.floor.surface(x,z,at.y+1.2);if(Math.abs(y-at.y)<.8){window.spots.push(new V(x,y+.02,z));break}}}
      const live=()=>{run.trail.scene=undefined;run.spill=undefined;run.hero.immune=9;run.journal.hearts=3;run.trail.prize=undefined;run.chat=undefined}
      window.place=i=>{live();I.locate(window.spots[i],.6);for(let i=0;i<40;i++){live();I.move(still,1/60,false)}I.lens.mode='manual'}
      // One step of a way: every picture of it is painted, as in play.
      window.step=(way,k)=>{live();if(way==='turn')I.lens.heading+=.0075;I.move(way==='run'?{...still,north:1,hold:true}:still,way==='still'?0:1/60,true)}
      window.truth=side=>{
         const c=g.camera,gl=g.renderer.getContext(),{scale,aa}=g.state,[w,h]=[innerWidth,innerHeight];g.state.scale=2;g.state.aa=0;g.resize();c.updateProjectionMatrix()
         const W=g.canvas.width,H=g.canvas.height,sum=new Float32Array(w*h*3),px=new Uint8Array(W*H*4),line=Float32Array.from({length:256},(_,i)=>(i/255)**2.2)
         for(let k=0;k<side*side;k++){
            c.setViewOffset(W,H,(k%side+.5)/side-.5,(Math.floor(k/side)+.5)/side-.5,W,H);g.draw(I.clock)
            gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px)
            for(let y=0;y<H;y++){const to=(h-1-(y>>1))*w;for(let x=0;x<W;x++){const i=4*(y*W+x),j=3*(to+(x>>1));sum[j]+=line[px[i]];sum[j+1]+=line[px[i+1]];sum[j+2]+=line[px[i+2]]}}
         }
         c.clearViewOffset();g.state.scale=scale;g.state.aa=aa;g.resize();c.updateProjectionMatrix()
         const q=new OffscreenCanvas(w,h),t=q.getContext('2d'),d=t.createImageData(w,h),n=4*side*side;for(let i=0;i<w*h;i++){for(let c=0;c<3;c++)d.data[4*i+c]=Math.round(255*(sum[3*i+c]/n)**(1/2.2));d.data[4*i+3]=255}
         t.putImageData(d,0,0);return q.convertToBlob({type:'image/png'}).then(b=>b.arrayBuffer()).then(b=>{let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)})
      }
   },{quality:QUALITY,places:+PLACES})
   return {b,p}
}
const seen=async p=>(await p.screenshot({type:'png'})).toString('base64'),ways=['still','turn','run'],file=(name,way,i,k,what)=>`${out}/${name}-${way}-${i}-${k}-${what}.png`
const read=f=>readFileSync(f).toString('base64'),write=(f,b)=>writeFileSync(f,Buffer.from(b,'base64'))
// Walks one island in one of the builds and hands over every picture that counts.
async function walk(root,name,keep){
   const {b,p}=await open(root,name),spots=await p.evaluate(()=>window.spots.length)
   for(const way of ways)for(let i=0;i<spots;i++){
      await p.evaluate(({i,way})=>{window.place(i);for(let k=0;k<44;k++)window.step(way,k)},{i,way})
      for(let k=0;k<few;k++){await p.evaluate(way=>window.step(way),way);await keep(p,way,i,k,await p.evaluate(()=>window.island.g.camera.position.toArray().concat(window.island.clock).map(v=>+v.toFixed(4)).join()))}
   }
   await b.close();return spots
}
const totals={},moments=`${out}/moments.json`,at=existsSync(moments)?JSON.parse(readFileSync(moments,'utf8')):{},queue=LEVELS.split(',')
// The build before never changes, and neither does the truth: painted once, kept in the folder.
await Promise.all([0,1].map(async()=>{for(let name;(name=queue.shift());){
   if(at[name]?.size===`${W}x${H}x${PLACES}x${QUALITY}`)continue
   const o={size:`${W}x${H}x${PLACES}x${QUALITY}`}
   o.spots=await walk(roots[0],name,async(p,way,i,k,where)=>{write(file(name,way,i,k,'was'),await seen(p));o[way+i+k]=where;write(file(name,way,i,k,'truth'),await p.evaluate(n=>window.truth(n),4))})
   at[name]=o;writeFileSync(moments,JSON.stringify(at));console.log(name,'the truth is painted')
}}))
if(now==='-')process.exit(0)
for(const name of LEVELS.split(',')){
   const pictures={},o=at[name];await walk(roots[1],name,async(p,way,i,k,where)=>{if(o[way+i+k]!==where)console.log(name,way,i,k,'not the same moment:',o[way+i+k],'/',where);const b=await seen(p);(pictures[way+i]??=[]).push(b);if(KEEP&&k===few-1)write(file(name,way,i,k,'now'),b)})
   for(const way of ways){
      const t=totals[name+' '+way]={n:0,x:{off:0,edge:0,shimmer:0},y:{off:0,edge:0,shimmer:0}}
      for(let i=0;i<o.spots;i++){
         const truths=[0,1,2,3].map(k=>read(file(name,way,i,k,'truth'))),was=[0,1,2,3].map(k=>read(file(name,way,i,k,'was')))
         const [x,y]=await Promise.all([was,pictures[way+i]].map(l=>judge.evaluate(([t,p])=>window.compare(t,p),[truths,l])))
         t.n++;for(const k of ['off','edge','shimmer']){t.x[k]+=x[k];t.y[k]+=y[k]}
      }
      const f=k=>`${k} ${(t.x[k]/t.n).toFixed(2)} -> ${(t.y[k]/t.n).toFixed(2)} (${(t.x[k]/Math.max(.001,t.y[k])).toFixed(1)}x)`;console.log(`${name.padEnd(8)} ${way.padEnd(6)}`,['off','edge','shimmer'].map(f).join('   '))
   }
}
const all={};for(const [k,t] of Object.entries(totals)){const way=k.split(' ')[1],o=all[way]??={n:0,x:{off:0,edge:0,shimmer:0},y:{off:0,edge:0,shimmer:0}};o.n+=t.n;for(const q of ['off','edge','shimmer']){o.x[q]+=t.x[q];o.y[q]+=t.y[q]}}
for(const [way,t] of Object.entries(all))console.log(`all      ${way.padEnd(6)}`,['off','edge','shimmer'].map(k=>`${k} ${(t.x[k]/t.n).toFixed(2)} -> ${(t.y[k]/t.n).toFixed(2)} (${(t.x[k]/Math.max(.001,t.y[k])).toFixed(1)}x)`).join('   '))
process.exit(0)
