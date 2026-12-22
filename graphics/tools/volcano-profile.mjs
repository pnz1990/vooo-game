import {writeFile} from 'node:fs/promises'
import {out,withViewer} from './browser.mjs'

// Capture the same views and the actual draw calls that produced each frame.
// LIST=hub,pool FRAMES=30 OUT=test-results/profile node tools/volcano-profile.mjs
const frames=Math.max(1,Number(process.env.FRAMES)||3)
process.env.ISLAND='1';process.env.CHAPTER='volcano'
const locations={
   arrival:[-41.98,-103.19,0,.116],over:[-35.02,-91,.16,.16],cinders:[1.5,6,.052,.245],
   gate:[3,49,-.38,.117,10],pool:[-7.7,62,.61,.16,10],lake:[40.6,77,.16,.245],
   tunnels:[15.6,137,-.976,.18,19.32],hub:[4,143,2.24,.201,18],summit:[-16.3,100,1.571,.121,30],arena:[0,100,.7,.253,30]
}
await withViewer(async page=>{
 const output={}
 for(const [name,at] of Object.entries(locations)){
    if(process.env.LIST&&!process.env.LIST.split(',').includes(name))continue
    const stats=await page.evaluate(({name,at,frames})=>{
       const game=window.island,{g,run:r}=game,{renderer}=g
       const [x,n,yaw,pitch,y]=at
       game.playing=true
       r.journal.completed=5
       game.locate(r.hero.p.clone().set(x,y??r.floor.surface(x,-n),-n),yaw,pitch)
       if(name==='arrival')game.overlook()
       game.clock=2.1
       const part={}
       function frame(){
          const original=renderer.renderBufferDirect
          renderer.renderBufferDirect=function(c,s,b,m,o,gp){
             const {triangles:t}=renderer.info.render
             original.call(this,c,s,b,m,o,gp)
             const cost=renderer.info.render.triangles-t
             if(!cost)return
             const scene=c===g.camera?'world':c.isOrthographicCamera?'sun':'film'
             const group=part[scene]??={}
             const label=(o.name||o.parent?.name||o.parent?.parent?.name||m.name||'unnamed').replace(/\b\d+.*$/,'').trim()
             const tally=group[label]??={n:0,t:0}
             tally.t+=cost;tally.n++
          }
          try{game.draw()}finally{renderer.renderBufferDirect=original}
       }
       g.meter.enabled=true
       g.shades.dirty()
       frame()
       const tally=g.meter.report()
       const img=g.canvas.toDataURL().split(',')[1]
       const a=performance.now()
       const time=[]
       for(let i=0;i<frames;i++){
          game.clock+=1/60
          game.draw()
          time.push(g.meter.report())
       }
       g.canvas.toDataURL()
       const ms=(performance.now()-a)/frames
       return {tally,part,ms,time,img}
    },{name,at,frames})
    const {img,...data}=stats
    const {draws,triangles}=data.tally.passes.landscape
    console.log(name,draws,triangles,Math.round(data.ms),Object.entries(data.part.world).sort((a,b)=>b[1].t-a[1].t).slice(0,5).map(([k,o])=>k+' '+o.t).join('; '))
    output[name]=data
    await writeFile(out+'/'+name+'.png',Buffer.from(img,'base64'))
    await writeFile(out+'/profile.json',JSON.stringify(output,null,2))
 }
})
