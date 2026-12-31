// Two finished builds, the same moments on every island: does one see any difference?
//    node tools/two-builds.mjs <old dist/game> [new dist/game]
//    HAND=1 node tools/two-builds.mjs <dist/game> <dist/game>    the way Safari and every iPhone get it, against the usual one
//    BOTH_HAND=1 node tools/two-builds.mjs <before> <after>    CPU selection in both builds
//    SERIAL=1 loads one build at a time when the GPU cannot hold both islands.
// Black pictures and a lost card prove nothing, however alike they are: then it ends with NOTHING PROVEN, and 3.
// The title, wide and tall, a walk with a jump, a knock, a treasure held up, whoever talks, and the closing picture.
import {chrome,plain} from './chrome.mjs'
import {serve,scratch} from './pad/hands.mjs'
import {existsSync,readFileSync} from 'node:fs'
import {dirname,join,relative,resolve} from 'node:path'
const [,,was,now='dist/game']=process.argv,roots=[await serve(was),await serve(now)],isles=(process.env.LEVELS??'berry,volcano,cherry,banana,grape,cotton').split(',')
const run=async(root,name,which)=>{
   const b=await chrome(),out={}
   for(const [shape,size] of [['wide',{width:800,height:450}],['tall',{width:390,height:700}]]){
      const page=await b.newPage({viewport:size}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
      await page.goto(root+name+'/?qa&native'+(process.env.BOTH_HAND?'&bare&hand':process.env.HAND?which?'&bare&hand':'&bare':''));await page.waitForFunction(()=>window.island,null,{timeout:60000});await page.waitForTimeout(500)
      const got=await page.evaluate(name=>{
         const g=window.island,{run}=g,shots={},state={},still={east:0,north:0,dash:false,soft:false,jump:false,hold:false,interact:false,guard:false,bonk:false,shoot:false}
         const keep=k=>{g.draw();const c=(g.g.renderer??window.lab.renderer).domElement;shots[k]=c.toDataURL().split(',')[1];state[k]=JSON.stringify([run.hero.p.toArray(),run.hero.v.toArray(),g.g.camera.position.toArray(),g.g.camera.fov,g.g.camera.view?.offsetX,g.clock,run.journal.hearts,run.message,g.g.state.hour])}
         keep('title');g.start(false)
         for(let i=0;i<80;i++)g.move({...still,north:i<50?1:0,jump:i===10||i===30,hold:i<46},1/60,false)
         keep('walk');run.hurt(run.hero.p.clone().setX(run.hero.p.x+1));for(let i=0;i<12;i++)g.move({...still},1/60,false);keep('knock')
         const chest=run.book.places.find(o=>o.kind==='chest');run.trail.prize=chest;run.trail.revealAge=0;g.discovery.begin();for(let i=0;i<70;i++)g.move({...still},1/60,false);keep('prize');for(let i=0;i<400&&run.trail.prize;i++)g.move({...still},1/60,false);keep('after')
         run.checkpointTime=run.t-3;run.showEnd=true;keep('end');run.showEnd=false;if(name!=="berry")g.overlook();keep('again');return {shots,state}},name)
      out[shape]={...got,errors};await page.close()
   }
   await b.close();return out
}
// Everything an island's page asks for, and what that asks for in turn. If all of it is the same, there is nothing to see.
const files=(root,name)=>{const all=new Map(),next=[name+'/index.html'];while(next.length){const f=next.pop();if(all.has(f)||!existsSync(join(root,f)))continue
   const text=readFileSync(join(root,f),'latin1');all.set(f,text);if(/\.(html|js|css)$/.test(f))for(const [,to] of text.matchAll(/["'`(]([\w./-]+\.(?:js|css|svg|png|webmanifest))\b/g))next.push(relative(root,resolve(root,dirname(f),to)),'isles/'+to.split('/').at(-1))}
   return [...all].sort((a,b)=>a[0]<b[0]?-1:1).map(o=>o.join('\n')).join('\n\n')}
const judge=await plain(),page=await judge.newPage();let bad=0,void_=0
// One island at a time, so two browsers: with four of them one lost the card now and then, in the old build as in the new.
const queue=[...isles];await Promise.all([0].map(async()=>{for(let name;(name=queue.shift());){
   if(!process.env.HAND&&files(was,name)===files(now,name)){console.log(name,'the same files');continue}
   const [a,b]=process.env.SERIAL?[await run(roots[0],name,0),await run(roots[1],name,1)]:await Promise.all(roots.map((r,i)=>run(r,name,i))),line=[]
   for(const shape of ['wide','tall'])for(const k in a[shape].shots){
      const d=await page.evaluate(async pair=>{const load=async e=>{const i=new Image();i.src='data:image/png;base64,'+e;await i.decode();const c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);return c.getImageData(0,0,i.width,i.height).data}
         const [x,y]=await Promise.all(pair.map(load));let far=0,n=0,la=0,lb=0;for(let i=0;i<x.length;i+=4){const q=Math.max(Math.abs(x[i]-y[i]),Math.abs(x[i+1]-y[i+1]),Math.abs(x[i+2]-y[i+2]));if(q>6)n++;far=Math.max(far,q);la=Math.max(la,x[i],x[i+1],x[i+2]);lb=Math.max(lb,y[i],y[i+1],y[i+2])}return [far,n,la<24||lb<24]},[a[shape].shots[k],b[shape].shots[k]])
      const black=d.pop(),same=a[shape].state[k]===b[shape].state[k];if(black)void_++;if(!same||d[1]>(process.env.HAND?250:60)){bad++;const {writeFileSync}=await import('node:fs');writeFileSync(`${scratch}/${name}-${shape}-${k}-a.png`,Buffer.from(a[shape].shots[k],'base64'));writeFileSync(`${scratch}/${name}-${shape}-${k}-b.png`,Buffer.from(b[shape].shots[k],'base64'))}
      line.push(`${shape} ${k} ${same?'same':'STATE '+a[shape].state[k]+' / '+b[shape].state[k]} ${d.join('/')}${black?' BLACK':''}`)
   }
   const errors=[a,b].flatMap(o=>[...o.wide.errors,...o.tall.errors]);if(errors.some(e=>/device lost/i.test(e)))void_++
   console.log(name,'errors',errors.length,errors.slice(0,1).join().replace(/\s+/g,' '),'\n   '+line.join('\n   '))
}}))
if(void_){console.log(void_+' black or without a card: NOTHING PROVEN');process.exit(3)}
console.log(bad?bad+' differ':'no difference');process.exit(bad?1:0)
