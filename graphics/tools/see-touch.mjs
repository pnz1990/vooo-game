// node tools/see-touch.mjs banana : does what one sees agree with what stops him?
// From every spot he can reach it takes a picture all round from his chest, reads
// how far away the nearest drawn thing is, and walks as far as he can the same
// way. A ghost is drawn and lets him through; a glass wall stops him and is not
// drawn. It knows no names, so nothing can hide behind one.
// Env FLAGS (or ALL=1), DO=<js with run, I and V, before he sets out>, SHARE=0/2, LIMIT seconds, CELL metres, PORT, ROOTED.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='banana',out]=process.argv.slice(2),port=+(process.env.PORT||5400+Math.floor(Math.random()*180)),N=128
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:{width:N,height:N}});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const r=await p.evaluate(async([N,flags,every,share,limit,cell,floodFor,first])=>{
      const {flood}=await import('/tools/flood.ts'),I=window.island,{run,g}=I,S=window.stage,V=run.hero.p.constructor
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      if(every){run.journal.completed=Math.max(...run.book.places.map(o=>o.area??0));for(const o of [...run.book.places,...run.book.items])if(typeof o.id==='string')run.journal.flags.add(o.id)}
      for(const f of flags)run.journal.flags.add(f)
      if(first)new Function('run','I','V',first)(run,I,V)
      const still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
      run.trail.reset?.();for(let i=0;i<20;i++)I.move(still,1/60);I.draw()
      const all=[...run.book.items,...run.book.places].map(o=>o.at.clone()),low=Math.min(...all.map(v=>v.y))-3
      const me=[g.room.group,g.room.hero.node,g.scene.getObjectByName('Pip')].filter(Boolean);g.scene.traverse(o=>{if(/^(Pip\b|Pip’s|Orange buddy|Buddy)/.test(o.name))me.push(o)});const own=[g.room.hero,...(run.enemies??[]).map(e=>e.root)].filter(o=>o?.traverse),inside=(x,y,n)=>all.some(v=>Math.hypot(v.x-x,v.z+n)<.36&&Math.abs(v.y-y)<1)
      const T0=performance.now(),land=flood({scene:g.scene,floor:run.floor,seeds:every?all:[run.hero.p.clone()],skip:/./,low,own,grid:.45,seconds:floodFor}),cells=new Map()
      for(const [x,y,n] of land.places){if(inside(x,y,n))continue;const k=[Math.round(x/cell),Math.round(y/1.6),Math.round(n/cell)].join();if(!cells.has(k))cells.set(k,[x,y,n])}
      const list=[...cells.values()].filter((_,i)=>i%share[1]===share[0]),T=performance.now()
      // ---------------------------------------------------- reading the depth
      const R=lab.renderer,M=g.film.lens,RT=g.raw.constructor,W=g.u.pixel.value.constructor,t=new RT(N,N,{type:1015,depthBuffer:false,generateMipmaps:false,minFilter:1003,magFilter:1003})
      const U={z:{value:null},range:{value:new W()}},mesh=new M.constructor(M.geometry,new M.material.constructor({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 q;uniform sampler2D z;uniform vec2 range;void main(){float d=texture(z,q).r;gl_FragColor=vec4(range.x*range.y/(range.y-d*(range.y-range.x)),0.,0.,1.);}'}));mesh.frustumCulled=false
      const a=new Float32Array(N*N*4),l=g.camera,bins=64,step=.075,long=34,eye=.8,f=Math.tan(47*Math.PI/180)
      // Foes come at him and may be bumped into; they are not walls.
      const foes=[];g.scene.traverse(o=>{if(/^(Strawbite|Strawblaze|Cherry Bomb|Banana Patrol|Cherry Bombs|Moth)\b/.test(o.name))foes.push(o)})
      const aim=(x,y,z,yaw,up)=>{l.position.set(x,y+up,z);l.rotation.set(0,-yaw,0,'YXZ');l.fov=94;l.aspect=1;l.updateProjectionMatrix();l.updateMatrixWorld()}
      // Off the layers they stay away, whatever the picture switches on again.
      for(const o of [...me,...foes])o.traverse(q=>q.layers.disableAll())
      const bare=()=>{g.u.followTarget.value.w=0;if(g.u.stageLow)g.u.stageLow.value.w=0}
      const depth=(px=0,py=0,w=N,h=N,o=a)=>{U.z.value=g.raw.depthTexture;U.range.value.set(l.near,l.far);R.setRenderTarget(t);R.render(mesh,l);R.readRenderTargetPixels(t,px,py,w,h,o);R.setRenderTarget(null)}
      const pos=new V(),last=new V(),F=run.floor
      // How far he gets, how high he is on the way, and what ends it.
      const ways=Array.from({length:bins},()=>({way:0,why:'',ys:new Float32Array(long+1),n:0}))
      const walk=(o,x,y,z,g)=>{
         const s=Math.sin(g),c=-Math.cos(g);pos.set(x,y,z);o.way=0;o.n=0;o.ys[0]=0;o.why='far'
         for(let i=0;i<long;i++){
            last.copy(pos);F.move(pos,s*step,c*step);const u=F.surface(pos.x,pos.z,pos.y+.3)
            if(u<pos.y-.5){o.why='edge';return}
            pos.y=u;F.resolve?.(pos,last)
            const go=(pos.x-x)*s+(pos.z-z)*c
            if(go-o.way<.02){o.why='wall';return}
            if(Math.hypot(pos.x-x-s*go,pos.z-z-c*go)>.3){o.why='slid';return}
            o.way=go;o.ys[++o.n]=pos.y-y
         }
      }
      const any=new Float32Array(bins),band=Array.from({length:bins},()=>new Float32Array(6)),small=new Float32Array(17*17*4)
      const look=(x,y,z)=>{
         any.fill(99);for(const c of band)c.fill(99)
         for(let k=0;k<bins;k++)walk(ways[k],x,y,z,(k+.5)/bins*2*Math.PI)
         for(let k=0;k<4;k++){
            aim(x,y,z,k*Math.PI/2,eye);bare();g.draw(I.clock);depth()
            for(let j=0;j<N;j++)for(let i=0;i<N;i++){
               const d=a[4*(j*N+i)];if(d>12)continue
               const u=((i+.5)/N*2-1)*f,v=((j+.5)/N*2-1)*f,r=Math.hypot(d,u*d),b=((k*Math.PI/2+Math.atan2(u,1))/(2*Math.PI)*bins+bins)%bins|0,o=ways[b],m=Math.min(o.n,r/step|0),h=eye+v*d-o.ys[m]
               if(h>.1&&h<1.36)any[b]=Math.min(any[b],r)
               if(h>.38&&h<1.28){const c=(h-.38)/.15|0;band[b][c]=Math.min(band[b][c],r)}
            }
         }
      }
      // Which of all the drawn things is it? Take half of them away, look again, and so on.
      const known=new Map(),meshes=[]
      const whose=(x,y,z,g_,see,up)=>{
         const key=[Math.round((x+Math.sin(g_)*see)*1.4),Math.round(y),Math.round((z-Math.cos(g_)*see)*1.4)].join();if(known.has(key))return known.get(key)
         aim(x,y,z,g_,up);bare();g.draw(I.clock)
         const c=(N>>1)-8,at=()=>{depth(c,c,17,17,small);let m=99;for(let i=0;i<289;i++){const d=small[4*i];if(d>see-.35)m=Math.min(m,d)}return m},z0=at()
         if(Math.abs(z0-see)>.3){known.set(key,'(gone at a second look)');return known.get(key)}
         meshes.length=0;g.scene.traverseVisible(o=>{if(o.isMesh||o.isPoints||o.isLine)meshes.push(o)})
         let set=[...meshes]
         const again=()=>{R.setRenderTarget(g.raw);R.clear();R.render(g.scene,l);return at()},base=again()
         while(set.length>1){const half=set.slice(0,set.length>>1);const was=half.map(o=>o.material);for(const o of half)o.layers.disableAll();const m=again();for(const o of half)o.layers.enable(0);set=m>base+.08?half:set.slice(set.length>>1)}
         let o=set[0],n=o?.name||o?.type||'?';for(let q=o?.parent;q&&n.length<46;q=q.parent)if(q.name)n+=' < '+q.name
         if(o?.isInstancedMesh)n+=' ×'+o.count
         known.set(key,n);return n
      }
      // And does the real Vooo get there, too?
      const real=(x,y,z,g_)=>{I.locate(new V(x,y+.02,z),g_,.2);run.hero.immune=9;const at=run.hero.p.clone();let most=0;for(let i=0;i<42;i++){run.trail.scene=undefined;I.move({...still,east:Math.sin(g_),north:Math.cos(g_)},1/60,false);const p=run.hero.p;if(p.distanceTo(at)>5)break;most=Math.max(most,(p.x-at.x)*Math.sin(g_)-(p.z-at.z)*Math.cos(g_));if(p.y<at.y-1.2)return [most,'fell']}return [most,'']}
      const ghosts=[],glass=[],tried=new Set();let done=0,wet=0
      for(const [x,y,n] of list){
         if(performance.now()-T>limit)break
         run.trail.scene=undefined;run.spill=undefined;run.down=0;run.journal.hearts=run.journal.maxHearts
         // The rooms round him are drawn, so he has to be there himself.
         I.locate(new V(x,y+.02,-n),0,.25);run.hero.immune=9;I.move(still,1/60,false)
         // Under water in this state of the story: nobody stands here.
         if(run.spill){done++;wet++;continue}
         look(x,y,-n);done++
         const found=[]
         for(let k=0;k<bins;k+=2){
            const g_=(k+1)/bins*2*Math.PI,{way,why}=ways[k],w2=Math.min(way,ways[(k+1)%bins].way)
            let see=99,at=0;for(let c=0;c<4;c++){const m=Math.max(...[0,1,2].flatMap(o=>[band[k][c+o],band[(k+1)%bins][c+o]]));if(m<see){see=m;at=c}}
            if(w2>see+.55&&see<1.9)found.push(['ghost',g_,see,w2,k,.38+.15*(at+1.5)+ways[k].ys[Math.min(ways[k].n,see/step|0)]])
            if(why==='wall'&&way<1.7){let free=99;for(const o of [-4,-3,-2,-1,0,1,2,3,4])free=Math.min(free,any[(k+o+bins)%bins]);if(free>way+.95)found.push(['glass',g_,free,way,k,.8])}
         }
         for(const [what,g_,see,way,k,up] of found){
            const d=what==='ghost'?see:way+.3,cx=x+Math.sin(g_)*d,cn=n+Math.cos(g_)*d,key=what+[Math.round(cx*1.2),Math.round(cn*1.2),Math.round(y)].join();if(tried.has(key))continue
            tried.add(key)
            const [got,end]=real(x,y,-n,g_)
            if(what==='ghost'?got<see+.35:got>way+.5||end)continue
            const row=[+x.toFixed(1),+n.toFixed(1),+y.toFixed(1),+cx.toFixed(2),+cn.toFixed(2),+see.toFixed(2),+(what==='ghost'?got:way).toFixed(2),+g_.toFixed(2)]
            if(what==='ghost')ghosts.push([...row,whose(x,y,-n,g_,see,up)]);else glass.push(row)
         }
      }
      return {ghosts,glass,done,wet,of:list.length,nodes:land.nodes,flood:Math.round((T-T0)/1000),took:Math.round((performance.now()-T)/1000)}
   },[N,(process.env.FLAGS??'').split(',').filter(Boolean),!!process.env.ALL,(process.env.SHARE??'0/1').split('/').map(Number),+(process.env.LIMIT??45)*1000,+(process.env.CELL??1.6),+(process.env.FLOOD??25),process.env.DO])
   const group=l=>{const m=new Map();for(const s of l){const k=[Math.round(s[3]/2),Math.round(s[4]/2),Math.round(s[2]/3)].join();(m.get(k)??m.set(k,[]).get(k)).push(s)}return [...m.values()].sort((a,b)=>b.length-a.length)}
   const G=group(r.ghosts),W=group(r.glass)
   console.log(`${name}: ${r.nodes} places (${r.flood} s), looked round from ${r.done} of ${r.of} spots (${r.wet} under water) in ${r.took} s; ghosts ${G.length}, glass walls ${W.length}`)
   if(out)writeFileSync(out,JSON.stringify({ghosts:G,glass:W}))
   const kinds=new Map();for(const s of r.ghosts){const o=kinds.get(s[8])??kinds.set(s[8],{n:0,at:new Set(),one:s}).get(s[8]);o.n++;o.at.add([Math.round(s[3]/2),Math.round(s[4]/2)].join())}
   for(const [k,o] of [...kinds].sort((a,b)=>b[1].at.size-a[1].at.size).slice(0,+(process.env.KINDS??30)))console.log(String(o.at.size).padStart(4),'places',String(o.n).padStart(5),'rays ',k.slice(0,70).padEnd(70),' e.g.',o.one.slice(0,3).join(' '),'->',o.one.slice(3,5).join(' '),'sees',o.one[5],'walks',o.one[6])
   for(const [t,l] of [['glass',W]])for(const s of l.slice(0,+(process.env.SHOW??14)))console.log(t.padEnd(6),String(s.length).padStart(4),'at',s[0].slice(3,5).join(' '),'y',s[0][2],'from',s[0].slice(0,3).join(' '),'sees',s[0][5],'walks',s[0][6])
}finally{await b.close();await server.close()}
