// Does the browser still know the pad after it has slept, and after the browser was closed? node tools/pad/forget.mjs
import {A,allow,browser,lights,over,padOff,padOn,serve,tap,wait} from './hands.mjs'
await lights();const base=await serve()
for(const serial of ['','98:b6:e9:00:00:01']){
   await padOn(serial);let o=await browser('forget');const go=async()=>{await o.page.goto(base+'world/');await o.page.waitForSelector('.voyageLetter',{timeout:40000});await wait(900)},n=()=>o.page.evaluate(async()=>(await navigator.hid.getDevices()).length)
   await go();await tap(A);await tap(A);await allow();const first=await n();await padOff();await padOn(serial);const slept=await n();await o.ctx.close();o=await browser('forget',{fresh:false});await go();console.log(serial?'with a serial number':'without one','- allowed',first,'after sleep',slept,'after closing the browser',await n());await o.ctx.close()}
await over()
