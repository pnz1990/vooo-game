// node tools/pops.mjs banana [out.json] : what jumps into the picture, or out of it, while one walks?
// At every gem and every place it draws from one step back, keeps that choice of
// what is drawn, takes the step, and compares it with what is drawn from there.
// `pop` counts dots of the picture whose distance changed by the choice alone;
// `hole` those that the horizon of the hills hides although one can see them.
// WALK=1 goes from gem to gem instead, with the game's own camera, through every
// door on the way, and compares ten times a second.
// With BLOCKS=1 as well it looks for the moments in which something less than a
// metre from the lens fills more than an eighth of the picture. Leaves that bow before the lens are bowed then.
// `block` gives the worst share of the picture and for how long, what it was, and whether the lens could have known
// of it: `solid` is in the plan it is kept out of walls with. Something `unknown` belongs into that plan.
// It also compares what the lens itself makes of it (`src/camera/near.ts`) with the picture: WRONG=20 lists more of
// the places where the two differ, HOP=0 keeps it from stepping past anything, to see what it is good for.
// SNAP=/tmp/x saves the picture before and after the worst of them.
// Env ALL=1, SHARE=0/2, LIMIT seconds, STEP metres, PORT.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='banana',out]=process.argv.slice(2),port=+(process.env.PORT||5400+Math.floor(Math.random()*180)),N=200
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
try{
   const shoot=process.env.SNAP,p=await b.newPage({viewport:shoot?{width:640,height:400}:{width:N,height:N}});p.on('pageerror',e=>console.log('ERR',e.message))
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   if(process.env.HOP)await p.evaluate(v=>{window.HOP=v},+process.env.HOP)
   const r=await p.evaluate(async([N,every,share,limit,step,afoot,shoot,blocks])=>{
      const {blame}=await import('/tools/blame.ts')
      const I=window.island,{run,g}=I,S=window.stage,V=run.hero.p.constructor,R=lab.renderer,M=g.film.lens,RT=g.raw.constructor,W=g.u.pixel.value.constructor,l=g.camera
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip')
      if(every){run.journal.completed=Math.max(...run.book.places.map(o=>o.area??0));for(const o of [...run.book.places,...run.book.items])if(typeof o.id==='string')run.journal.flags.add(o.id)}
      const still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false}
      run.trail.reset?.();for(let i=0;i<20;i++)I.move(still,1/60);I.draw()
      const t=new RT(N,N,{type:1015,depthBuffer:false,generateMipmaps:false,minFilter:1003,magFilter:1003}),U={z:{value:null},range:{value:new W()}}
      const quad=new M.constructor(M.geometry,new M.material.constructor({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 q;uniform sampler2D z;uniform vec2 range;void main(){float d=texture2D(z,q).r*2.-1.;gl_FragColor=vec4(2.*range.x*range.y/(range.y+range.x-d*(range.y-range.x)));}'}));quad.frustumCulled=false
      const bufs=[0,1,2,3].map(()=>new Float32Array(N*N*4)),read=o=>{U.z.value=g.raw.depthTexture;U.range.value.set(l.near,l.far);R.setRenderTarget(t);R.render(quad,l);R.readRenderTargetPixels(t,0,0,N,N,o);R.setRenderTarget(null)}
      const calm=()=>{g.u.followTarget.value.w=0;if(g.u.stageLow)g.u.stageLow.value.w=0}
      const from=(x,y,z,yaw)=>{l.position.set(x,y,z);l.rotation.set(-.12,-yaw,0,'YXZ');l.fov=62;l.aspect=1;l.updateProjectionMatrix();l.updateMatrixWorld()}
      // The same choice, seen from somewhere else.
      const raw=()=>{if(!blocks)calm();R.setRenderTarget(g.raw);R.render(g.scene,l);R.setRenderTarget(null)}
      const differ=(a,b)=>{let n=0,sx=0,sy=0,near=99;for(let i=0;i<N*N;i++){const p=a[4*i],q=b[4*i],m=Math.min(p,q);if(m<90&&Math.abs(p-q)>.05*m+.12){n++;sx+=i%N;sy+=i/N|0;near=Math.min(near,m)}}return {n,x:n?sx/n/N:0,y:n?sy/n/N:0,near}}
      // What is drawn, by name and how much of it.
      const census=()=>{const m=new Map();g.scene.traverseVisible(o=>{if((o.isMesh||o.isPoints)&&l.layers.test(o.layers)){const k=(o.name||o.parent?.name||'?');m.set(k,(m.get(k)??0)+(o.isInstancedMesh?o.count:o.geometry.drawRange.count===Infinity?1:o.geometry.drawRange.count/3|0))}});return m}
      const spots=[...run.book.items,...run.book.places].map(o=>o.at).filter((_,i)=>i%share[1]===share[0]),T=performance.now(),pops=[],holes=[];let done=0
      const names=(c0,c1)=>{const who=[];for(const k of new Set([...c0.keys(),...c1.keys()])){const a=c0.get(k)??0,b=c1.get(k)??0;if(a!==b)who.push([k,b-a,a])}who.sort((a,b)=>(b[2]?0:1)-(a[2]?0:1)||Math.abs(b[1])-Math.abs(a[1]));return who.slice(0,8).map(w=>w[0].slice(0,30)+(w[1]>0?'+':'')+w[1]+'/'+w[2]).join(', ')}
      if(afoot){
         const all=[...run.book.items,...run.book.places].map(o=>o.at),a0=Math.floor(all.length*share[0]/share[1]),end=Math.floor(all.length*(share[0]+1)/share[1]),pose=()=>[l.position.clone(),l.quaternion.clone(),l.fov],put=([a,b,f],more=0)=>{l.position.copy(a);l.quaternion.copy(b);l.fov=f+more;l.aspect=1;l.updateProjectionMatrix();l.updateMatrixWorld()}
         let i=a0,jumps=0,metres=0,prior='',before='',fresh=0,clock=0;const snaps=[],events=[],wrong=[],near=blocks&&I.lens?.near;near?.finish();if(near&&window.HOP===0)I.lens.near={gather(){},fills:()=>0,work(){},finish(){}};const ray=new V();const there=v=>{fresh=5;const u=run.floor.surface(v.x,v.z,v.y+.8),y=u>v.y-6?u:v.y;run.trail.scene=undefined;run.spill=undefined;I.locate(new V(v.x,y+.02,v.z),0,.25);for(let k=0;k<10;k++)I.move(still,1/60,false);jumps++}
         there(all[i++]);I.draw();let old=pose(),stale=0,best=99
         while(performance.now()-T<limit&&i<end){
            const h=run.hero.p,to=all[i],d=Math.hypot(to.x-h.x,to.z-h.z)
            // Put down inside of a gate, or behind a counter? Then on to the next one.
            if((I.lens?.distance??9)<.7){there(all[Math.min(i+1,all.length-1)]);I.draw();old=pose();i+=2;best=99;stale=0;continue}
            if(d<.7||d>34){if(d>34){there(to);I.draw();old=pose()}i++;best=99;stale=0;continue}
            if(d<best-.05){best=d;stale=0}else if(++stale>14){there(to);I.draw();old=pose();i++;best=99;stale=0;continue}
            const e=(to.x-h.x)/d,n=(h.z-to.z)/d,was=h.clone()
            for(let k=0;k<6;k++){run.trail.scene=undefined;run.hero.immune=9;I.move({...still,east:e,north:n,jump:k===0&&stale>4&&stale%5===0,hold:true},1/60,false)}
            if(run.spill){there(to);I.draw();old=pose();continue}
            metres+=was.distanceTo(run.hero.p);done++;clock+=.1;if(fresh>0)fresh--
            I.draw();const shot=shoot?R.domElement.toDataURL('image/jpeg',.8).split(',')[1]:'',now=pose()
            if(now[0].distanceTo(old[0])<1.6){
               let c0=new Map();if(!blocks){put(old,34);calm();g.draw(I.clock);c0=census();put(now);raw();read(bufs[0]);calm();g.draw(I.clock)}if(!blocks)raw();read(bufs[1]);const q=blocks?{n:0}:differ(bufs[0],bufs[1]);if(blocks){
                  let k=0,sx=0,sy=0;for(let i=0;i<N*N;i++)if(bufs[1][4*i]<1.05){k++;sx+=i%N;sy+=i/N|0}
                  if(near&&!fresh){
                     // What the lens thinks of it, beside what the picture shows.
                     near.turn=0;near.gather(l.position,1);const f=near.fills(l.position,l.getWorldDirection(ray)),was=k/N/N
                     if(Math.abs(f-was)>.3)wrong.push([f,was,[h.x,-h.z,h.y].map(v=>v.toFixed(1)).join(' '),blame(g,h,ray)+'; the lens: '+near.names(l.position,ray).slice(0,3).map(([k,v])=>`${k} ${(v*100).toFixed(0)} %`).join(', ')])
                  }
                  if(k>N*N*.12&&!fresh){
                     q.n=k;q.x=sx/k/N;q.y=sy/k/N;q.near=now[0].distanceTo(h)
                     // The covered dot that is nearest to the middle of all of them.
                     let best=1e9,at=0;for(let i=0;i<N*N;i++)if(bufs[1][4*i]<1.05){const d=(i%N-sx/k)**2+((i/N|0)-sy/k)**2;if(d<best){best=d;at=i}}
                     ray.set((at%N+.5)/N*2-1,((at/N|0)+.5)/N*2-1,.5).unproject(l).sub(l.position).normalize()
                     let e=events.at(-1);if(!e||clock-e.till>.25)events.push(e={most:0,since:clock-.1,till:clock})
                     e.till=clock;if(k>e.most){e.most=k;const c=I.lens??{};e.at=[h.x,-h.z,h.y].map(v=>v.toFixed(1)).join(' ');e.eye=[l.position.x,-l.position.z,l.position.y].map(v=>v.toFixed(1)).join(' ');e.by=blame(g,h,ray);e.solid=!!run.floor.rock?.hit?.(l.position,ray,1.4);e.how=[run.hero.grounded?'':'in the air',c.held?.on?'held':'',c.corner?.on?'corner':'',c.sidestep?`round ${c.sidestep.toFixed(2)}`:'',c.clearance?`up ${c.clearance.toFixed(2)}`:'',`boom ${(c.distance??0).toFixed(1)}`].filter(Boolean).join(', ')}
                  }
               }
               if(shoot&&q.n>N*N*.005){snaps.push([prior,shot,h.toArray().map(v=>v.toFixed(1)).join(' '),now[0].toArray().map(v=>v.toFixed(1)).join(' '),q.n,before]);snaps.sort((a,b)=>b[4]-a[4]);snaps.length=Math.min(snaps.length,8)}if(q.n>30&&!blocks)pops.push([q.n,+h.x.toFixed(1),+(-h.z).toFixed(1),+h.y.toFixed(1),0,+q.x.toFixed(2),+q.y.toFixed(2),+q.near.toFixed(1),names(c0,census())])
            }
            old=now;prior=shot;before=h.toArray().map(v=>v.toFixed(1)).join(' ')+' lens '+now[0].toArray().map(v=>v.toFixed(1)).join(' ')
         }
         return {snaps,events,wrong,pops,holes,done:Math.round(metres)+' metres',of:Math.min(i,end)-a0+' of '+(end-a0)+' gems, '+jumps+' leaps,',took:Math.round((performance.now()-T)/1000)}
      }
      for(const at of spots){
         if(performance.now()-T>limit)break
         const y=run.floor.surface(at.x,at.z,at.y+.8);if(!(Math.abs(y-at.y)<3))continue
         run.trail.scene=undefined;run.spill=undefined;run.down=0;run.journal.hearts=run.journal.maxHearts
         I.locate(new V(at.x,y+.02,at.z),0,.25);run.hero.immune=9;I.move(still,1/60,false);if(run.spill)continue
         done++
         const near=spots.filter(o=>o!==at&&o.distanceTo(at)<14).sort((a,b)=>a.distanceToSquared(at)-b.distanceToSquared(at))[0],way=near?Math.atan2(near.x-at.x,at.z-near.z):0
         for(const yaw of [way,way+2.1,way-2.1]){
            const s=Math.sin(yaw),c=-Math.cos(yaw),ex=at.x-s*3,ez=at.z-c*3,ey=y+1.75
            from(ex-s*step,ey,ez-c*step,yaw);calm();g.draw(I.clock);const c0=census()
            from(ex,ey,ez,yaw);raw();read(bufs[0])
            calm();g.draw(I.clock);raw();read(bufs[1]);const c1=census(),d=differ(bufs[0],bufs[1])
            const vis=g.visibility,keep=vis?.horizon
            if(keep){vis.horizon=undefined;calm();g.draw(I.clock);raw();read(bufs[2]);vis.horizon=keep;const h=differ(bufs[1],bufs[2]);if(h.n>12)holes.push([h.n,+at.x.toFixed(1),+(-at.z).toFixed(1),+y.toFixed(1),+yaw.toFixed(2),+h.x.toFixed(2),+h.y.toFixed(2),+h.near.toFixed(1)])}
            if(d.n>12){const who=[];for(const k of new Set([...c0.keys(),...c1.keys()])){const a=c0.get(k)??0,b=c1.get(k)??0;if(a!==b)who.push([k,b-a,a])}who.sort((a,b)=>(b[2]?0:1)-(a[2]?0:1)||Math.abs(b[1])-Math.abs(a[1]));pops.push([d.n,+at.x.toFixed(1),+(-at.z).toFixed(1),+y.toFixed(1),+yaw.toFixed(2),+d.x.toFixed(2),+d.y.toFixed(2),+d.near.toFixed(1),who.slice(0,7).map(w=>w[0].slice(0,30)+(w[1]>0?'+':'')+w[1]+'/'+w[2]).join(', ')])}
         }
      }
      return {pops,holes,done,of:spots.length,took:Math.round((performance.now()-T)/1000)}
   },[N,!!process.env.ALL,(process.env.SHARE??'0/1').split('/').map(Number),+(process.env.LIMIT??40)*1000,+(process.env.STEP??1),!!process.env.WALK,!!shoot,!!process.env.BLOCKS])
   const by=(a,b)=>b[0]-a[0];r.pops.sort(by);r.holes.sort(by);r.events?.sort((a,b)=>b.most*(b.till-b.since)-a.most*(a.till-a.since))
   console.log(`${name}: ${r.done} of ${r.of} ${process.env.WALK?'with the real camera':'places, three ways each'}, ${r.took} s; pops ${r.pops.length} (over 0.5 %: ${r.pops.filter(d=>d[0]>N*N*.005).length}), holes ${r.holes.length}`)
   if(process.env.BLOCKS)console.log(`${r.events.length} times something right before the lens, ${r.events.filter(e=>e.most>N*N*.4).length} times over 40 % of the picture, ${r.events.reduce((t,e)=>t+e.till-e.since,0).toFixed(1)} s in all`)
   if(r.wrong?.length){console.log(`the lens is wrong ${r.wrong.length} times: ${r.wrong.filter(w=>w[0]>w[1]).length} times it sees something that is not there`);for(const w of r.wrong.sort((a,b)=>Math.abs(b[0]-b[1])-Math.abs(a[0]-a[1])).slice(0,+(process.env.WRONG??6)))console.log(`   thinks ${(w[0]*100).toFixed(0)} %, is ${(w[1]*100).toFixed(0)} % at ${w[2]}: ${w[3]}`)}
   for(const e of (r.events??[]).slice(0,+(process.env.SHOW??14)))console.log(`block ${(e.most/N/N*100).toFixed(0)} % for ${(e.till-e.since).toFixed(1)} s at ${e.at}, lens ${e.eye}: ${e.solid?'solid':'unknown'} ${e.by}; ${e.how}`)
   for(const d of r.pops.slice(0,+(process.env.SHOW??14)))console.log('pop ',(d[0]/N/N*100).toFixed(2)+'%','at',d.slice(1,4).join(' '),'yaw',d[4],'in the picture',d[5],d[6],'far',d[7],'::',d[8])
   for(const d of r.holes.slice(0,8))console.log('hole',(d[0]/N/N*100).toFixed(2)+'%','at',d.slice(1,4).join(' '),'yaw',d[4],'in the picture',d[5],d[6],'far',d[7])
   if(shoot)r.snaps.forEach(([a,b,h,c,n,was],i)=>{writeFileSync(`${shoot}_${i}a.png`,Buffer.from(a,'base64'));writeFileSync(`${shoot}_${i}b.png`,Buffer.from(b,'base64'));console.log('snap',i,(n/N/N*100).toFixed(1)+'%','he',h,'lens',c,'before that he',was)})
   if(out)writeFileSync(out,JSON.stringify(r))
}finally{await b.close();await server.close()}
