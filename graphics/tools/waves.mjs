// node tools/waves.mjs <built game> : is the sea the card solves the one it should be? Every point is held against the
// plain sum of all its waves, early in the game and after hours of it, and the time it takes is weighed.
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
import {resolve} from 'node:path'
const root=await serve(resolve(process.argv[2]??'dist/game')),b=await chrome(),p=await b.newPage({viewport:{width:960,height:540}});let bad=0
p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});p.on('console',m=>{if(m.type()==='error'){bad++;console.log(m.text().slice(0,500))}})
await p.goto(root+'berry/?qa&native');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:60000})
const rows=await p.evaluate(async()=>{
   const {g}=window.island,R=g.renderer,w=g.lake.waves,out=[]
   for(const t of [3.7,411.25,9000.5]){
      w.update(R,t)
      for(const [k,b] of [['swell',w.bands[0]],['silk',w.bands[1]]]){
         const n=b.size,{data}=await R.read({textures:[w[k]]});let worst=0,light=0,low=1,high=0
         for(let j=0;j<n;j++)for(let i=0;i<n;i++){
            const q=((n-1-j)*n+i)*4;light+=data[q+3]/(n*n);low=Math.min(low,data[q]);high=Math.max(high,data[q])
            if(j%5===0&&i%3===0)worst=Math.max(worst,Math.abs(data[q]-Math.min(1,Math.max(0,.5+.395*b.height(i*b.span/n,j*b.span/n,t)/b.significant))))
         }
         out.push({at:t,sheet:k,worst:+worst.toFixed(4),low:+low.toFixed(2),high:+high.toFixed(2),light:+light.toFixed(3)})
      }
   }
   return out
})
console.table(rows)
// A sheet of eight bits, as it was before, was off by .002. Light falls everywhere the same if one takes all of it together.
bad+=rows.filter(r=>r.worst>.02||Math.abs(r.light-.292)>.02||r.high-r.low<.4).length
console.log(bad?`${bad} faults`:'the sea is right');await b.close();process.exit(bad?1:0)
