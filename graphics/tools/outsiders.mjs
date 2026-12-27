// node tools/outsiders.mjs <build> [isles] : solid things that stand still and are painted one by one all the same, instead of by the card's own choice
// (src/gpu/world.ts), the largest first, and why. Each costs a draw call, a share of script, and is not left out behind others.
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
const [,,build='dist/game',isles='berry,volcano,cherry,banana,grape,cotton']=process.argv,root=await serve(build),b=await chrome()
for(const isle of isles.split(',')){const p=await b.newPage();await p.goto(root+isle+'/?qa&native');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
console.log(isle+'\n   '+await p.evaluate(()=>{const I=window.island,{scene,renderer}=I.g,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false};window.stage.send('begin')
 const all=[];scene.traverse(o=>{if(o.isMesh)all.push(o)});const was=new Map();I.draw();for(const o of all)was.set(o,o.matrixWorld.toArray().join());for(let i=0;i<90;i++)I.move(still,1/60,i%9===8)
 const W=renderer.landed,m={},base=Object.getPrototypeOf(Object.getPrototypeOf(all[0])).onBeforeRender
 for(const o of all){if(W.holds(o)||Array.isArray(o.material)||o.material.transparent||o.isSkinnedMesh||was.get(o)!==o.matrixWorld.toArray().join())continue
  const g=o.geometry,d=o.userData,n=(g.index?.count??g.attributes.position?.count??0)/3*(o.isInstancedMesh?o.count:1);if(n<200)continue
  const why=!g.index?'no list':d.loose?'loose':d.moves?'moves':d.into?'into':d.follow?'follow':o.renderOrder?'order '+o.renderOrder:Object.hasOwn(o,'onBeforeRender')||Object.hasOwn(o,'onAfterRender')?'asks before':o.isInstancedMesh&&!d.stand?'does not stand':!o.isInstancedMesh&&!o.frustumCulled?'never left out':Object.values(g.attributes).some(a=>a.isInstancedBufferAttribute||a.isInterleavedBufferAttribute)?'attributes':'?'
  const k=o.name.replace(/\d+/g,'#')+' ['+why+']';m[k]??=[0,0];m[k][0]+=n;m[k][1]++}
 return Object.entries(m).sort((a,b)=>b[1][0]-a[1][0]).slice(0,26).map(([k,[n,c]])=>`${(n/1e3).toFixed(1)}k in ${c}  ${k}`).join('\n   ')}));await p.close()}
process.exit(0)
