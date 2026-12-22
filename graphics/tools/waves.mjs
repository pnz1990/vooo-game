import {withViewer} from './browser.mjs'
import assert from 'node:assert/strict'

// Run the production worker with an ideal 60 Hz clock. Compare both RGBA
// textures (including caustic energy) byte for byte with synchronous frames.
process.env.ISLAND='1'
process.env.PARAMS='&waves'
await withViewer(async page=>{
   const result=await page.evaluate(async()=>{
      const w=island.g.lake.bands
      const sync=new w.constructor()
      const commits=[0,0],tolerance=1e-9
      let differences=0,workers=0
      const wait=async()=>{
         if(w.packet)return
         await new Promise((resolve,reject)=>{
            const timeout=setTimeout(()=>reject(Error('Worker timed out')),6000)
            w.worker.addEventListener('message',()=>{clearTimeout(timeout);resolve()},{once:true})
         })
      }
      const check=(t,y,exact=true)=>{
         let start=performance.now()
         w.update(t,y,1)
         commits[0]+=performance.now()-start
         if(!w.exact)workers++
         if(!exact)return
         start=performance.now()
         sync.update(t,y,1)
         commits[1]+=performance.now()-start
         if(Math.abs(w.stamp-t)>tolerance)throw Error('Wrong time '+w.stamp+' vs '+t)
         for(const k of ['swell','silk']){
            const a=w[k].image.data,b=sync[k].image.data
            for(let j=0;j<a.length;j++)if(a[j]!==b[j])differences++
         }
         if(Math.abs(y)<.36)for(let i=0;i<30;i++){
            const point=[i*.845,y,i*.47,1]
            if(w.below(...point)!==sync.below(...point))throw Error('Inconsistent transition')
         }
      }
      if(!w.worker)throw Error('No worker')
      for(let i=0;i<120;i++){
         const t=1+i/60
         check(t,7.64)
         await wait()
      }
      // Run the camera down to the surface while one reply is pending,
      // cut backwards, then run ahead without giving the worker a turn.
      check(3,7.64)
      check(3.025,-.027)
      check(3.04,.012)
      await wait()
      check(.381,.8)
      for(let i=1;i<18;i++)check(.381+i/60,5,false)
      if(.381+17/60-w.stamp>.042)throw Error('Stale packet')
      await wait()
      check(.711,0)
      w.stop()
      check(.92,7)
      return {differences,workers,commits}
   })
   console.log('Wave comparison',result)
   assert.equal(result.differences,0)
   assert.ok(result.workers>=117)
})
