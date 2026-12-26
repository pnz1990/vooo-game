// Several pictures on one: node tools/pad/sheet.mjs out.jpg columns width a.png b.png ...
import {plain} from '../chrome.mjs';import {readFileSync} from 'node:fs'
const [,,out,cols,w,...files]=process.argv,b=await plain(),p=await b.newPage({viewport:{width:cols*w,height:200}})
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px)">${files.map(f=>`<img style="width:${w}px" src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('')}`);await p.waitForTimeout(400)
await p.screenshot({path:out,fullPage:true,type:'jpeg',quality:82});await b.close()
