// node tools/rehearse.mjs [address] : the way a player goes, on a finished site. A minute or two.
// For every island: the ones before it are healed, the world map is open at the last of them, the ship goes on to the
// next one, "Set foot ashore", and the island's title stands there. Then twice straight to its address: Begin, and is
// there land under a sky? Any message in the console, any missing file or a dark picture counts. One after the other:
// several islands drawing at once starve each other. Env PICS=<folder>, ONLY=<regex> some of them.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
const site=(process.argv[2]??'http://127.0.0.1:5191').replace(/\/$/,''),pics=process.env.PICS,isles=['berry','volcano','cherry','banana','grape'];if(pics)mkdirSync(pics,{recursive:true})
const b=await chromium.launch({channel:'chromium',args:['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']})
let c
const open=async()=>{
   c=await b.newContext({viewport:{width:1100,height:620}});const p=await c.newPage(),said=[]
   p.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))said.push(m.text().slice(0,160))});p.on('pageerror',e=>said.push(e.message));p.on('response',r=>{if(r.status()>=400)said.push(r.status()+' '+r.url())});return {p,said}
}
// How bright the picture is on average, and how many of a thousand spots are black.
const light=async(p,name)=>{
   const shot=await p.screenshot({type:'jpeg',quality:85,...(pics?{path:`${pics}/${name}.jpg`}:{})})
   return p.evaluate(async d=>{const i=new Image();i.src='data:image/jpeg;base64,'+d;await i.decode();const c=document.createElement('canvas');c.width=40;c.height=25;const x=c.getContext('2d');x.drawImage(i,0,0,40,25);const q=x.getImageData(0,0,40,25).data;let dark=0,sum=0;for(let k=0;k<q.length;k+=4){const l=(q[k]+q[k+1]+q[k+2])/3;sum+=l;if(l<12)dark++}return {mean:Math.round(sum/1000),dark}},shot.toString('base64'))
}
const voyage=async at=>{
   const {p,said}=await open(),isle=isles[at]
   await p.goto(site+'/world/');await p.evaluate(done=>{localStorage.clear();for(const o of done)localStorage.setItem('vooo.'+o+'.journal.v1',JSON.stringify({version:1,flags:['awake','container','solo','melodica','shield','sword','tablet'],inventory:[],completed:5,hearts:5,capacity:5,gems:30,petals:30,checkpoint:'home',clock:900}))},isles.slice(0,at))
   await p.goto(`${site}/world/?qa&native&map&at=${isles[at-1]}&persist`);await p.waitForFunction(()=>window.atlas&&window.stage)
   await p.evaluate(()=>{for(let i=0;i<60;i++)stage.step(1/30);stage.send('right');for(let i=0;i<260;i++)stage.step(1/30)})
   await p.locator('button:visible',{hasText:/ashore/i}).first().click({timeout:15000})
   for(let i=0;i<60&&!p.url().includes(`/${isle}/`);i++){await p.evaluate(()=>window.stage?.step?.(1/30)).catch(()=>{});await p.waitForTimeout(250)}
   if(!p.url().includes(`/${isle}/`))said.push('the ship never got there: '+p.url());await p.waitForTimeout(8000)
   return {said,...await light(p,isle+'-ashore')}
}
const start=async(isle,k)=>{
   const {p,said}=await open();await p.goto(`${site}/${isle}/`);await p.locator('button:visible',{hasText:/Begin|Start|Continue/i}).first().click({timeout:40000});await p.waitForTimeout(5000)
   return {said,...await light(p,isle+'-begin-'+k)}
}
const all=[...isles.slice(1).map((o,i)=>[`${isles[i]} → ${o}`,()=>voyage(i+1)]),...[1,2].flatMap(k=>isles.map(o=>[`${o}, start ${k}`,()=>start(o,k)]))].filter(q=>new RegExp(process.env.ONLY??'.').test(q[0]));let bad=0
for(const [what,go] of all){
   const r=await go().catch(e=>({said:[e.message.split('\n')[0]],mean:0,dark:0})),wrong=r.said.length||r.dark>300||r.mean<25;await c.close()
   if(wrong)bad++;console.log(`${wrong?'look':'ok  '} ${what.padEnd(18)} light ${r.mean}, black ${r.dark/10} %  ${r.said.slice(0,3).join(' | ')}`)
}
await b.close();console.log(bad?`${bad} of ${all.length} went wrong`:`all ${all.length} went well`);process.exit(bad?1:0)
