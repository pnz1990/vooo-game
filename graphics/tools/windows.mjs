// node tools/windows.mjs <game build> : opens the title page and every island as a player finds them, and makes the window
// smaller and larger while the game runs. Does the card complain, or is a picture black? A part of tools/gate.sh.
// Every picture the game paints into gets a new size then: whoever still holds the old one paints nothing at all.
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
const root=await serve(process.argv[2]);let bad=0
for(const name of ['world','berry','volcano','cherry','banana','grape','cotton']){const b=await chrome(),p=await b.newPage({viewport:{width:1280,height:720}}),said=[];p.on('pageerror',e=>said.push('ERR '+e.message.slice(0,200)));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')said.push(m.text().slice(0,160))})
 await p.goto(root+name+'/'+(name==='world'?'':'?go'));await p.waitForTimeout(name==='world'?9000:16000);const sizes=[]
 for(const [width,height] of [[1280,720],[900,700],[1500,800]]){await p.setViewportSize({width,height});await p.waitForTimeout(1500);const shot=(await p.screenshot()).toString('base64')
  sizes.push(await p.evaluate(async d=>{const i=new Image;i.src='data:image/png;base64,'+d;await i.decode();const c=document.createElement('canvas');c.width=64;c.height=36;const x=c.getContext('2d');x.drawImage(i,0,0,64,36);const a=x.getImageData(0,0,64,36).data;let n=0,dark=0;for(let j=0;j<a.length;j+=4){const l=a[j]+a[j+1]+a[j+2];n+=l/3;if(l<12)dark++}return `${(n/2304).toFixed(0)}/${(dark/23.04).toFixed(0)}%`},shot))}
 if(said.length||sizes.some(s=>+s.split('/')[1].slice(0,-1)>60))bad++
 console.log(name,'light/black per size:',sizes.join('  '),said.length?`${said.length} complaints: ${said[0]}`:'no complaints');await b.close()}
console.log(bad?bad+' went wrong':'all well');process.exit(bad?1:0)
