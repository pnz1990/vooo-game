// The page on the little sea, where a pad is seen to before the journey, and the way on from there. node tools/pad/title.mjs [address]
import {A,B,allow,browser,lean,lights,over,padOn,serve,shot,tap,wait} from './hands.mjs'
await lights();await padOn();const base=process.argv[2]??await serve(),{page,errors,words}=await browser('title')
await page.goto(base);await page.waitForSelector('.voyageLetter',{timeout:40000});await wait(1200);await tap(A);await wait(500);console.log('1',(await words()).slice(0,150));shot('t1');await tap(A);await allow();await lean(1);await wait(300);shot('t2');await lean();await wait(300);console.log('2',(await words()).slice(0,110));await tap(A);await wait(700);console.log('3',(await words()).slice(0,60));await tap(A)
await page.waitForURL(/berry/,{timeout:20000});await page.waitForFunction(()=>/Skip/.test(document.querySelector('#screen')?.innerText??''),null,{timeout:40000});await wait(800);for(let i=0;i<2;i++){await tap(9);await wait(500)}await lean(0,-1);await wait(1200);await tap(B);shot('t3');await lean()
console.log('4',page.url().replace(base,''),await page.evaluate(()=>document.querySelector('#hud').dataset.view),'errors',errors);await over()
