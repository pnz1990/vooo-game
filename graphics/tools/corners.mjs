// node tools/corners.mjs grape : what is meant to be round and shows its corners?
// A curved thing is painted with normals that turn from corner to corner, but its outline goes straight. Over an edge
// L long whose normals turn by the angle a, the outline is L·a/8 beside the curve: a wheel of 16 sides and 1.3 m is
// out by 25 mm, and from three metres one sees 3 mm. Lists what is worst, by name, with a place to look at (tools/eye.mjs).
// Env LIMIT=mm (8), DEG=least turn (11), REACH=metres from the places of the book (9), ALL=1 also ground, rock and leaves,
// ONLY=part of a name, MANY=lines, PORT. PICS=folder photographs the worst spot of every kind from two sides, by day.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='grape']=process.argv.slice(2),port=+(process.env.PORT||5400+Math.floor(Math.random()*180))
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const p=await b.newPage({viewport:{width:320,height:220}});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const r=await p.evaluate(([limit,reach,all,least,only])=>{
      const {run,g}=island,V=run.hero.p.constructor,M=g.scene.matrixWorld.constructor,spots=[...run.book.places,...run.book.items].map(o=>o.at).filter(Boolean),near=p=>{let d=1e9;for(const s of spots)d=Math.min(d,Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z));return d}
      const wild=/^(ground|shore|meadow|rich meadow|on the hill|undergrowth|cliff|rock|boulder|lawn|terrain|far |giant|crown|canopy|leaf|leaves|fern|bush|petal|cloud|water|lake|sea)/i,done=new Map(),found=new Map(),v=new V(),m4=new M(),part=only&&new RegExp(only,'i')
      g.scene.updateMatrixWorld(true);const book=new Map(Object.values(g.visibility).flat(3).filter(o=>o?.source&&o.mesh).map(o=>[o.mesh,o.source]))
      const measure=geo=>{
         if(done.has(geo))return done.get(geo)
         const P=geo.attributes.position,N=geo.attributes.normal,I=geo.index,out=[];done.set(geo,out);if(!P||!N||P.count>400000)return out
         const n=I?I.count:P.count,at=i=>I?I.getX(i):i,seen=new Set(),e=new V()
         for(let t=0;t+2<n;t+=3){
            const i=[at(t),at(t+1),at(t+2)]
            for(let k=0;k<3;k++){
               const a=Math.min(i[k],i[(k+1)%3]),b=Math.max(i[k],i[(k+1)%3]),id=a*P.count+b;if(a===b||seen.has(id))continue;seen.add(id)
               e.set(P.getX(b)-P.getX(a),P.getY(b)-P.getY(a),P.getZ(b)-P.getZ(a));const L=e.length();if(L<.02)continue;e.divideScalar(L)
               const turn=Math.abs(N.getX(b)*e.x+N.getY(b)*e.y+N.getZ(b)*e.z-N.getX(a)*e.x-N.getY(a)*e.y-N.getZ(a)*e.z);if(turn<least||turn>1.25)continue
               out.push([L*turn/8,turn*57.3,a,L])}
         }
         return out
      }
      // What stands in a hidden group belongs to another scene.
      g.scene.traverseVisible(m=>{
         if(!m.isMesh||m.material?.visible===false)return;const label=m.name||m.parent?.name||m.parent?.parent?.name||'?';if(part?!part.test(label):!all&&wild.test(label))return
         const bad=measure(m.geometry);if(!bad.length)return
         // Of the many of one kind only those in the picture stand in the mesh. All of them are in the book it is filled from.
         const all_=m.isInstancedMesh&&book.get(m),many=all_?Math.min(all_.length/16,300):m.isInstancedMesh?Math.min(m.count,300):1
         for(let i=0;i<many;i++){
            if(m.isInstancedMesh){if(all_)m4.fromArray(all_,i*16);else m.getMatrixAt(i,m4);m4.premultiply(m.matrixWorld)}else m4.copy(m.matrixWorld)
            const s=m4.getMaxScaleOnAxis();if(!(s>.01&&s<50))continue
            for(const [err,deg,k,L] of bad){const mm=err*s*1000;if(mm<limit)continue;v.fromBufferAttribute(m.geometry.attributes.position,k).applyMatrix4(m4);const q=found.get(label)??{n:0,mm:0,deg:0,at:'',len:0};if(q.n>4000)continue
               if(near(v)>reach)continue
               q.n++;q.len+=L*s;if(mm>q.mm){q.mm=mm;q.deg=deg;q.at=[v.x,v.y,-v.z].map(c=>c.toFixed(1)).join(' ');q.p=v.toArray();q.n_=new V().fromBufferAttribute(m.geometry.attributes.normal,k).transformDirection(m4).toArray()}found.set(label,q)}
         }
      })
      return [...found].sort((a,b)=>b[1].mm*Math.sqrt(b[1].n)-a[1].mm*Math.sqrt(a[1].n))
   },[+(process.env.LIMIT??8),+(process.env.REACH??9),!!process.env.ALL,+(process.env.DEG??11)/57.3,process.env.ONLY??''])
   console.log(name+':',r.length,'kinds of things show corners')
   const many=r.slice(0,+(process.env.MANY??40))
   for(const [n,q] of many)console.log(`  ${String(q.mm.toFixed(0)).padStart(4)} mm  ${q.deg.toFixed(0).padStart(3)}°  ${String(q.n).padStart(5)} edges  ${n.slice(0,44).padEnd(44)} e.g. ${q.at}`)
   if(process.env.PICS){
      mkdirSync(process.env.PICS,{recursive:true});await p.setViewportSize({width:640,height:400})
      for(let i=0;i<many.length;i+=12){
         const url=await p.evaluate(list=>{
            const {run,g}=island,l=g.camera,V=run.hero.p.constructor,still={east:0,north:0,dash:false,soft:false,jump:false,hold:false,interact:false,guard:false,bonk:false,shoot:false},c=document.createElement('canvas'),x=c.getContext('2d')
            if(!window.begun){window.begun=1;stage.send('begin');for(let i=0;i<12&&stage.hud.screen==='talk';i++)stage.send('skip');for(let i=0;i<120;i++){run.trail.scene=undefined;run.hero.immune=9;island.move(still,1/60,false)}}
            c.width=1920;c.height=300*Math.ceil(list.length/2);x.font='20px sans-serif'
            for(const [i,[name,q]] of list.entries())for(const s of [0,1]){
               const p=new V(...q.p),n=new V(...q.n_),far=Math.min(9,Math.max(1.7,q.mm*.035)),side=new V(-n.z,0,n.x);if(side.lengthSq()<.01)side.set(1,0,0);side.normalize().multiplyScalar(s?1:-1)
               l.position.copy(p).addScaledVector(n,far*.55).addScaledVector(side,far*.75);l.position.y+=far*.22;l.up.set(0,1,0);l.lookAt(p);l.fov=48;l.updateProjectionMatrix();l.updateMatrixWorld(true)
               for(let k=0;k<4;k++)g.draw(island.clock+k/60)
               const X=(i%2)*960+s*480,Y=Math.floor(i/2)*300;x.drawImage(g.canvas,X,Y,480,300);if(!s){x.fillStyle='#0008';x.fillRect(X,Y,330,26);x.fillStyle='#fff';x.fillText(name.slice(0,26)+' '+q.mm.toFixed(0)+' mm',X+6,Y+20)}
            }
            return c.toDataURL('image/jpeg',.9)
         },many.slice(i,i+12))
         const file=`${process.env.PICS}/${String(i/12+1).padStart(2,'0')}.jpg`;writeFileSync(file,Buffer.from(url.split(',')[1],'base64'));console.log(file)
      }
   }
}finally{await b.close();await server.close()}
