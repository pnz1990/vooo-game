// node tools/solid-join.mjs banana part.json ... : puts the parts that tools/solid-bake.mjs measured into <island>/stage/drawn.ts.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
import {high,measured,sill,names as lists} from './solid-names.mjs'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),[isle,...files]=process.argv.slice(2)
const e=.03,box=o=>o.length===6?o:[o[0]-o[2],o[0]+o[2],o[1]-o[2],o[1]+o[2],o[3],o[4]]
// CUT=x0,x1,n0,n1,y0,y1 : what the last part measures again there replaces what the others say.
const cut=process.env.CUT?.split(',').map(Number),within=b=>b[1]>cut[0]&&b[0]<cut[1]&&b[3]>cut[2]&&b[2]<cut[3]&&b[5]>cut[4]&&b[4]<cut[5]
let all=[];const names={},low=new Set()
for(const f of files)for(const [name,l] of Object.entries(JSON.parse(readFileSync(f,'utf8')).out)){if(!measured(isle,name)){names['- '+name]=l.length;continue}names[name]=(names[name]??0)+l.length;for(const [,...s] of l){if(sill(isle,name,s.at(-1)))continue;s[s.length-1]+=high(isle,name,s[s.length-1]);const o=s.map(v=>Math.round(v*100)/100);if(cut&&f!==files.at(-1)&&within(box(o)))continue;all.push(o);if(lists[isle].low?.test(name))low.add(o)}}
all.push(...lists[isle].more??[])
const count=all.length
// The same edge measured twice, and one inside another.
all=[...new Map(all.map(o=>[o.join(),o])).values()]
const cells=new Map(),key=(x,n)=>Math.floor(x/2)+','+Math.floor(n/2)
const put=o=>{const [x0,x1,n0,n1]=box(o);for(let i=Math.floor(x0/2);i<=Math.floor(x1/2);i++)for(let j=Math.floor(n0/2);j<=Math.floor(n1/2);j++){const k=i+','+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(o)}}
// A brace is measured in steps, and nobody climbs a brace: each step reaches up
// to the one that goes on from it, sideways, over its head.
{
   const near=new Map(),k2=(i,k)=>i+','+k
   for(const o of all){const [x0,x1,n0,n1]=box(o);for(let i=Math.floor(x0-.05);i<=Math.floor(x1+.05);i++)for(let k=Math.floor(n0-.05);k<=Math.floor(n1+.05);k++){const q=k2(i,k);if(!near.has(q))near.set(q,[]);near.get(q).push(o)}}
   const top=o=>o[o.length-1];let raised=0
   for(const s of [...all].sort((a,b)=>top(b)-top(a))){
      const [x0,x1,n0,n1,,y1]=box(s);let to=y1
      if(Math.min(x1-x0,n1-n0)>1.2||low.has(s))continue
      for(let i=Math.floor(x0);i<=Math.floor(x1);i++)for(let k=Math.floor(n0);k<=Math.floor(n1);k++)for(const t of near.get(k2(i,k))??[]){
         if(t===s||low.has(t))continue
         const [a,b,c,d,f,g]=box(t),e=.05
         if(f>y1+.06||g<y1+.05||a>x1+e||b<x0-e||c>n1+e||d<n0-e)continue
         const out=a<x0-.04||b>x1+.04||c<n0-.04||d>n1+.04,own=a>x0+.04||b<x1-.04||c>n0+.04||d<n1-.04
         if(out&&own)to=Math.max(to,Math.min(g,y1+7))
      }
      if(to>y1){s[s.length-1]=to;raised++}
   }
   console.log('raised',raised)
}
const volume=o=>{const [a,b,c,d,f,g]=box(o);return (b-a)*(d-c)*(g-f)}
all.sort((a,b)=>volume(b)-volume(a));let kept=[]
for(const o of all){
   const [x0,x1,n0,n1,y0,y1]=box(o)
   if((cells.get(key((x0+x1)/2,(n0+n1)/2))??[]).some(b=>b.length===6&&x0>b[0]-e&&x1<b[1]+e&&n0>b[2]-e&&n1<b[3]+e&&y0>b[4]-e&&y1<b[5]+e||b.length===5&&o.length===5&&Math.hypot(o[0]-b[0],o[1]-b[1])+o[2]<b[2]+e&&y0>b[3]-e&&y1<b[4]+e))continue
   kept.push(o);put(o)
}
// Boxes that make one box together.
for(let again=true;again;){
   again=false
   for(const axis of [0,2,4]){
      const rows=new Map()
      for(const o of kept.filter(o=>o.length===6)){const k=o.filter((_,i)=>i!==axis&&i!==axis+1).map(v=>Math.round(v*25)).join();if(!rows.has(k))rows.set(k,[]);rows.get(k).push(o)}
      const gone=new Set()
      for(const l of rows.values()){l.sort((a,b)=>a[axis]-b[axis]);for(let i=1,last=l[0];i<l.length;i++)if(l[i][axis]<=last[axis+1]+.03){last[axis+1]=Math.max(last[axis+1],l[i][axis+1]);gone.add(l[i]);again=true}else last=l[i]}
      if(gone.size)kept=kept.filter(o=>!gone.has(o))
   }
}
kept.sort((a,b)=>a.length-b.length||a[0]-b[0]||a[1]-b[1]||a[2]-b[2])
const lines=[];for(let i=0;i<kept.length;i+=9)lines.push('   '+kept.slice(i,i+9).map(o=>'['+o.map(v=>String(v).replace(/^(-?)0\./,'$1.')).join()+']').join())
writeFileSync(resolve(root,isle,'stage/drawn.ts'),`import type {Drawn} from '../../src/gameplay/bodies'\n\n// Bodies for what stands about and is on no plan: measured from the picture by\n// tools/solid-bake.mjs and put together by tools/solid-join.mjs. Do not edit.\nexport const drawn:Drawn=[\n${lines.join(',\n')}\n]\n`)
console.log(isle,count,'->',kept.length);console.log(Object.entries(names).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join(' | '))
