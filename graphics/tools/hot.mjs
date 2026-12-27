// node tools/hot.mjs <build> <isle> [rows] : what an island spends its loading on, by function, with all that it calls.
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
const [,,build,name,rows='45']=process.argv,root=await serve(build),b=await chrome(),p=await b.newPage({viewport:{width:640,height:360}}),c=await p.context().newCDPSession(p);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:500});await c.send('Profiler.start')
await p.goto(root+name+'/?qa&native');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:90000});const {profile}=await c.send('Profiler.stop'),self=new Map(),all=new Map(),by=new Map(profile.nodes.map(n=>[n.id,n]));profile.samples.forEach((s,i)=>self.set(s,(self.get(s)??0)+profile.timeDeltas[i]))
const nm=n=>(n.callFrame.functionName||'·')+' '+n.callFrame.url.split('/').pop().replace(/-[\w-]{8}\.js/,'')+':'+(n.callFrame.lineNumber+1)
const walk=(n,seen)=>{const k=nm(n),first=!seen.has(k);if(first)seen.add(k);let t=self.get(n.id)??0;for(const x of n.children??[])t+=walk(by.get(x),seen);if(first){all.set(k,(all.get(k)??0)+t);seen.delete(k)}return t}
walk(profile.nodes[0],new Set());console.log([...all].sort((a,b)=>b[1]-a[1]).slice(0,+rows).map(([k,v])=>`${(v/1000).toFixed(0)} ms ${k}`).join('\n'));process.exit(0)
