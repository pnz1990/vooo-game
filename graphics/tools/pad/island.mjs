// On an island with a pad whose left stick is lost and that the browser forgets when it sleeps: is he told, can he set it up there and
// then, twice, and reach the camera and the microphone without a mouse? node tools/pad/island.mjs [address]
import {A,B,L,PLUS,X,allow,browser,lean,lights,over,padOff,padOn,serve,shot,tap,wait} from './hands.mjs'
await lights();await padOn('');const base=process.argv[2]??await serve(),{page,errors,words}=await browser('island',{args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']})
const view=()=>page.evaluate(()=>document.querySelector('#hud').dataset.view),say=(n,...a)=>console.log(n,...a),text=async()=>(await page.evaluate(()=>document.querySelector('#screen').innerText)).replace(/\s+/g,' ')
await page.goto(base+'berry/');await page.waitForFunction(()=>/Begin/.test(document.body.innerText),null,{timeout:60000})
await page.evaluate(()=>localStorage.setItem('vooo.pad.test','1'));await wait(500);await tap(A);await wait(900);for(let i=0;i<2;i++){await tap(PLUS);await wait(500)}
// He carries the melodica already, and knows a song.
const slot='vooo.berry.journal.v1';await wait(1500);await page.evaluate(k=>{const j=JSON.parse(localStorage.getItem(k));j.flags=[...new Set([...j.flags,'awake','melodica','tablet'])];window.kept=JSON.stringify(j)},slot)
const kept=await page.evaluate(()=>window.kept);await page.goto(base+'world/');await page.evaluate(([k,v])=>{localStorage.setItem(k,v);sessionStorage.clear()},[slot,kept]);await page.goto(base+'berry/?go');await page.waitForFunction(()=>document.querySelector('#hud')?.dataset.view==='play',null,{timeout:60000});await wait(2500)
await tap(B);await wait(500);say('1 lost stick, first button:',await view(),'|',(await text()).slice(0,330));shot('i1')
await tap(A);await allow();say('2',await view(),'|',(await text()).slice(0,110));await lean(1);await wait(300);shot('i2');await lean();await wait(300);say('3',(await text()).slice(0,130));await tap(A);await wait(500);say('4 back to',await view())
const angle=()=>page.evaluate(()=>document.querySelector('#needle')?.style.transform)
await lean(0,-1);await wait(1300);shot('i3');await lean();await lean(0,0,1,0);await wait(700);await lean();await wait(200);const a=await angle();shot('i4');await tap(L);await wait(700);say('5 looked round',a,'after L',await angle());shot('i5')
await padOff();await wait(700);say('6 asleep:',await view());await padOn('');await tap(A);await wait(700);say('7 awake again:',await view(),(await text()).slice(0,60));
for(let i=0;i<4&&await view()!=='pad';i++){await tap(B);await wait(400)}say('8',await view(),'|',(await text()).slice(0,200));shot('i6')
await tap(A);await allow();await lean(0,1);await wait(300);await lean();await tap(A);await wait(400);say('9',await view());
await tap(PLUS);await wait(400);say('10',await view(),'|',/Controller/.test(await text()));shot('i7');await tap(B);await wait(400)
await tap(X);await wait(800);say('11',await view(),'|',(await text()).slice(0,240));shot('i8');await tap(L);await wait(1500);say('12 microphone',(await text()).slice(-190));shot('i9');await tap(B);await wait(500);await tap(X);await wait(1500);say('13 opened again:',(await text()).slice(-150));await tap(L);await wait(500);say('14 off:',(await text()).slice(-150),'errors',errors);await over()
