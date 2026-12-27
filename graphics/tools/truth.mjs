// node tools/truth.mjs <build> [settings.mjs]: how far is what one sees from the truth?
//
// The truth is the same moment painted 64 times over, each time from a part of a point further on, and laid together: no
// steps on any edge, no grain, no blur. Everything else stands as it stood in the film, shadows and reflections too.
// Weighed is what a film shows after it has run for a while: standing still, turning, and running, four pictures of each,
// at a few places of every island. Three numbers, in steps of 255, each the less the better:
//    off      by how much a point is wrong, all in all
//    edge     the same, only where there is something to see: the tenth part of the picture with the most detail
//    shimmer  by how much that mistake changes from one picture to the next: what crawls and flickers on the way
// The glow round bright things is left out: how wide it is, is a matter of taste.
//
// The truth is kept in SET and used again; delete that folder when a paint or a light has changed. A game from before the
// WebGPU painter can be weighed as well, once a new build has painted the truth: PLAIN=1 node tools/truth.mjs <old build>.
// `settings` is a list of [{name,scale,state:{…},eye:{…},vector:{tune:[…]}}]: `state` goes into the state of the stage, `eye`
// into its afterimage, `vector` into the vectors there. Env LEVELS, PLACES (2), W, H (1920 x 1080), JOBS (3), EACH=1 for one line
// per island, KEEP=<folder> for the last picture of every film.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import http from 'node:http'
import {join,resolve} from 'node:path'
import {chrome} from './chrome.mjs'
import {scratch,serve} from './pad/hands.mjs'
const {W=1920,H=1080,LEVELS='berry,volcano,cherry,banana,grape',PLACES=2,JOBS=3,EACH,KEEP,PLAIN,SET=join(scratch,'truth')}=process.env,[,,build,list]=process.argv
const names=LEVELS.split(','),settings=list?(await import(resolve(list))).default:[{name:PLAIN?'as it was':'as it is'}],root=await serve(resolve(build)),size={width:+W,height:+H},ways=['still','turn','run'],few=4
mkdirSync(SET,{recursive:true});if(KEEP)mkdirSync(KEEP,{recursive:true})
const files=await new Promise(done=>{const s=http.createServer((q,a)=>{a.writeHead(200,{'access-control-allow-origin':'*','content-type':'image/png'});a.end(readFileSync(join(SET,decodeURIComponent(q.url))))}).listen(0,()=>done(`http://localhost:${s.address().port}/`))})

async function open(b,name){
   const p=await b.newPage({viewport:size}),said=new Set(),say=t=>{if(!said.has(t)&&said.size<6){said.add(t);console.log(name,t)}}
   p.on('pageerror',e=>say('ERR '+e.message));p.on('console',m=>{if(m.type()==='error')say('ERR '+m.text().replace(/\s+/g,' ').slice(0,260))})
   await p.goto(root+name+'/?qa&native');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000});await p.waitForTimeout(500)
   await p.evaluate(({places,W,H})=>{
      const I=window.island,S=window.stage,{run,g}=I,V=run.hero.p.constructor,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false},rest=()=>new Promise(r=>setTimeout(r,60))
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      // The best setting, out of the menu: how large it paints belongs to it.
      S.hud.quality=0;history.replaceState(null,'','?qa');S.send('pause');S.send('quality');S.send('back');for(let i=0;i<3&&S.hud.screen!=='play';i++)S.send('back')
      g.state.glow=0
      const lit=run.book.places.filter(o=>o.kind==='lantern'),spots=[]
      for(let i=0;i<places;i++){const {at}=lit[Math.min(lit.length-1,Math.round((i+.5)*lit.length/places-.5))];for(let k=0;k<8;k++){const a=(3-k)*Math.PI/4,x=at.x+1.15*Math.sin(a),z=at.z-1.15*Math.cos(a),y=run.floor.surface(x,z,at.y+1.2);if(Math.abs(y-at.y)<.8){spots.push(new V(x,y+.02,z));break}}}
      const live=()=>{run.trail.scene=undefined;run.spill=undefined;run.hero.immune=9;run.journal.hearts=3;run.trail.prize=undefined;run.chat=undefined}
      const step=way=>{live();if(way==='turn')I.lens.heading+=.0075;I.move(way==='run'?{...still,north:1,hold:true}:still,way==='still'?0:1/60,true)}
      // The same steps every time, whoever watches. `see` is asked for the last four pictures of every film.
      window.film=async see=>{for(const way of ['still','turn','run'])for(let i=0;i<spots.length;i++){
         live();I.locate(spots[i],.6);for(let k=0;k<40;k++){live();I.move(still,1/60,false)}I.lens.mode='manual'
         for(let k=0;k<44;k++){step(way);if(k%8===3)await rest()}
         for(let k=0;k<4;k++){step(way);await see(way,i,k,g.camera.position.toArray().concat(I.clock).map(v=>+v.toFixed(4)).join());await rest()}
      }}
      const flat=new OffscreenCanvas(W,H).getContext('2d',{willReadFrequently:true})
      // As it comes to the screen: whatever does not fit is fitted by the browser.
      window.picture=()=>{flat.drawImage(g.canvas,0,0,W,H);return flat.getImageData(0,0,W,H).data}
      window.spots=spots.length
   },{places:+PLACES,W:+W,H:+H})
   return p
}
const paint=p=>p.evaluate(async({W,H})=>{
   const {g,clock}=window.island,I=window.island,A=g.afterimage,{device:dev}=g.renderer,out={moments:{},pictures:{}},side=8
   g.state.scale=1;if('aa' in g.state)g.state.aa=0;g.resize()
   const sums=dev.createBuffer({size:W*H*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),back=dev.createBuffer({size:W*H*16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
   const add=dev.createComputePipeline({layout:'auto',compute:{module:dev.createShaderModule({code:`@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var<storage,read_write> s:array<vec4f>;
      @compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) i:vec3u){if(i.x>=${W}u||i.y>=${H}u){return;}let k=i.y*${W}u+i.x;s[k]+=vec4f(pow(textureLoad(t,i.xy,0).rgb,vec3f(2.2)),1.);}`}),entryPoint:'main'}})
   await window.film(async(way,i,k,where)=>{
      const own={shake:A.shake,resolve:A.resolve,draw:g.shades.draw},clear=dev.createCommandEncoder();clear.clearBuffer(sums);dev.queue.submit([clear.finish()])
      A.resolve=(camera,colour)=>{camera.projectionMatrix.copy(clean);camera.projectionMatrixInverse.copy(cleanBack);g.u.finer.value=0;return colour};g.shades.draw=()=>{}
      let n=0;const clean=g.camera.projectionMatrix.clone(),cleanBack=g.camera.projectionMatrixInverse.clone()
      A.shake=(camera,w,h)=>{const e=camera.projectionMatrix.elements;clean.copy(camera.projectionMatrix);cleanBack.copy(camera.projectionMatrixInverse);e[8]-=2*((n%side+.5)/side-.5)/w;e[9]-=2*((Math.floor(n/side)+.5)/side-.5)/h;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();g.u.frame.value=n;g.u.finer.value=-2}
      for(;n<side*side;n++){
         g.draw(I.clock)
         const t=g.canvas.getContext('webgpu').getCurrentTexture(),e=dev.createCommandEncoder(),c=e.beginComputePass();c.setPipeline(add);c.setBindGroup(0,dev.createBindGroup({layout:add.getBindGroupLayout(0),entries:[{binding:0,resource:t.createView()},{binding:1,resource:{buffer:sums}}]}));c.dispatchWorkgroups(Math.ceil(W/8),Math.ceil(H/8));c.end();dev.queue.submit([e.finish()])
      }
      Object.assign(A,{shake:own.shake,resolve:own.resolve});g.shades.draw=own.draw
      const e=dev.createCommandEncoder();e.copyBufferToBuffer(sums,0,back,0,W*H*16);dev.queue.submit([e.finish()]);await back.mapAsync(GPUMapMode.READ)
      const s=new Float32Array(back.getMappedRange()),q=new OffscreenCanvas(W,H),t=q.getContext('2d'),d=t.createImageData(W,H)
      for(let i=0;i<W*H;i++){for(let c=0;c<3;c++)d.data[4*i+c]=Math.round(255*(s[4*i+c]/s[4*i+3])**(1/2.2));d.data[4*i+3]=255}
      back.unmap();t.putImageData(d,0,0);const u=new Uint8Array(await(await q.convertToBlob({type:'image/png'})).arrayBuffer());let b='';for(let i=0;i<u.length;i+=32768)b+=String.fromCharCode(...u.subarray(i,i+32768))
      out.moments[way+i+k]=where;out.pictures[`${way}-${i}-${k}`]=btoa(b)
   })
   return out
},{W:+W,H:+H})
const weigh=(p,name,v,moments)=>p.evaluate(async({v,files,name,moments,W,H,keep})=>{
   const {g}=window.island,A=g.afterimage,out={},other=[],shots={},{spots}=window
   for(const [k,x] of Object.entries(v.vector??{}))A[k].fromArray(x)
   Object.assign(A??{},v.eye);Object.assign(g.state,v.state);if(v.scale){g.state.scale=v.scale;g.resize()}
   const load=async f=>{const i=await createImageBitmap(await(await fetch(files+f)).blob()),c=new OffscreenCanvas(W,H).getContext('2d');c.drawImage(i,0,0);return c.getImageData(0,0,W,H).data}
   let before
   await window.film(async(way,i,k,where)=>{
      const P=window.picture(),o=out[way]??={off:0,edge:0,shimmer:0};if(where!==moments[way+i+k])other.push(way+i+k)
      const T=await load(`${name}-${way}-${i}-${k}.png`),wrong=new Float32Array(W*H),a=new Float32Array(W*H),hist=new Uint32Array(1024),busy=new Uint16Array(W*H);let s=0
      for(let n=0,j=0;n<W*H;n++,j+=4){const x=P[j]-T[j],y=P[j+1]-T[j+1],z=P[j+2]-T[j+2];s+=(x*x+y*y+z*z)/3;wrong[n]=.2126*x+.7152*y+.0722*z;a[n]=.2126*T[j]+.7152*T[j+1]+.0722*T[j+2]}
      o.off+=Math.sqrt(s/W/H)/4/spots
      for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const n=y*W+x,b=Math.min(1023,Math.abs(a[n+1]-a[n-1])+Math.abs(a[n+W]-a[n-W])|0);busy[n]=b;hist[b]++}
      let left=W*H*.1,from=1023;while(from>0&&left>hist[from])left-=hist[from--]
      let q=0,m=0;for(let n=0;n<W*H;n++)if(busy[n]>=from){q+=wrong[n]**2;m++}
      o.edge+=Math.sqrt(q/m)/4/spots
      if(k){let z=0;for(let n=0;n<W*H;n++)z+=(wrong[n]-before[n])**2;o.shimmer+=Math.sqrt(z/W/H)/3/spots}
      before=wrong
      if(keep&&k===3){const c=new OffscreenCanvas(W,H);c.getContext('2d').putImageData(new ImageData(P,W,H),0,0);const u=new Uint8Array(await(await c.convertToBlob()).arrayBuffer());let b='';for(let i=0;i<u.length;i+=32768)b+=String.fromCharCode(...u.subarray(i,i+32768));shots[`${way}-${i}`]=btoa(b)}
   })
   return {out,other,shots,raw:[g.raw?.width??g.canvas.width,g.canvas.width]}
},{v,files,name,moments,W:+W,H:+H,keep:Boolean(KEEP)})

const known=n=>join(SET,n+'.json'),key=`${W}x${H}x${PLACES}`,jobs=[],res={}
for(const n of names)if(!existsSync(known(n))||JSON.parse(readFileSync(known(n),'utf8')).key!==key)jobs.push({n})
if(jobs.length&&PLAIN){console.log('There is no truth yet for',jobs.map(j=>j.n).join(', ')+': let a new build paint it first.');process.exit(1)}
const each=async(all,f)=>{const list=[...all];await Promise.all(Array.from({length:Math.min(+JOBS,list.length)},async()=>{const b=await chrome();for(let j;(j=list.shift());)await f(b,j);await b.close()}))}
await each(jobs,async(b,{n})=>{
   const p=await open(b,n),{moments,pictures}=await paint(p);for(const [k,x] of Object.entries(pictures))writeFileSync(join(SET,`${n}-${k}.png`),Buffer.from(x,'base64'))
   writeFileSync(known(n),JSON.stringify({key,moments}));await p.close();console.log(n,'the truth is painted')
})
await each(names.flatMap(n=>settings.map(v=>({n,v}))),async(b,{n,v})=>{
   const p=await open(b,n),{moments}=JSON.parse(readFileSync(known(n),'utf8')),got=await weigh(p,n,v,moments)
   if(got.other.length)console.log(n,v.name,'other moments than the truth:',got.other.slice(0,3).join())
   ;(res[v.name]??={})[n]=got.out;res[v.name].raw=got.raw
   for(const [k,x] of Object.entries(got.shots))writeFileSync(join(KEEP,`${n}-${v.name.replace(/\W+/g,'_')}-${k}.png`),Buffer.from(x,'base64'))
   await p.close()
})
const f=x=>x.toFixed(2).padStart(6),kinds=['off','edge','shimmer'],line=(name,of)=>console.log(name.padEnd(30),ways.map(w=>kinds.map(k=>f(of(w,k))).join('')).join('   '))
console.log(''.padEnd(30),ways.map(w=>(w+': off  edge  shim').padStart(18)).join('   '))
for(const v of settings){
   line(`${v.name} (${res[v.name].raw.join(' of ')})`.slice(0,30),(w,k)=>names.reduce((s,n)=>s+res[v.name][n][w][k],0)/names.length)
   if(EACH)for(const n of names)line('   '+n,(w,k)=>res[v.name][n][w][k])
}
process.exit(0)
