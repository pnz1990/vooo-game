// The camera comes back behind him on every island, standing and running, and what does he see then? node tools/pad/centre.mjs
import {chrome} from '../chrome.mjs';import {serve,scratch,wait} from './hands.mjs'
const base=await serve()
await Promise.all(['berry','volcano','cherry','banana','grape','cotton'].map(async name=>{const b=await chrome(),page=await b.newPage({viewport:{width:640,height:360}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+name+'/?qa&native');await page.waitForFunction(()=>window.island,null,{timeout:60000});await wait(600)
 const r=await page.evaluate(()=>{const {run,lens}=island,still={east:0,north:0,dash:false,soft:false,jump:false,hold:false,interact:false,guard:false,bonk:false,shoot:false},off=()=>Math.abs(Math.atan2(Math.sin(lens.angle-Math.PI+run.hero.yaw),Math.cos(lens.angle-Math.PI+run.hero.yaw))),out=[]
  run.trail.scene=undefined;const go=(n,f=0,s=0)=>{for(let i=0;i<n;i++){lens.steer(1/60,f,s);const a=lens.frame;island.move({...still,east:Math.sin(a)*f+Math.cos(a)*s,north:Math.cos(a)*f-Math.sin(a)*s},1/60,false)}}
  go(40);for(const [f,s] of [[0,0],[1,0]]){lens.rotate(2.2,.5);go(3,f,s);const before=off();lens.centre();let most=0,last=lens.angle;for(let i=0;i<42;i++){go(1,f,s);most=Math.max(most,Math.abs(lens.angle-last));last=lens.angle}out.push([before.toFixed(2),off().toFixed(2),'biggest step '+most.toFixed(2)])}island.draw();return out})
 await page.screenshot({path:`${scratch}/c_${name}.png`});console.log(name,JSON.stringify(r),errors);await b.close()}));process.exit(0)
