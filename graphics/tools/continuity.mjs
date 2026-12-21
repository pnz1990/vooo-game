import assert from 'node:assert/strict'
import {withViewer} from './browser.mjs'

// Use a real Web Audio clock. Rendering and forced readbacks here are
// intentional. The test only passes if the queue stays contiguous when
// the browser main thread cannot service its usual music timer.
process.env.ISLAND='1'
process.env.PARAMS='&ui&persist'
await withViewer(async page=>{
   await page.keyboard.press('Enter')
   await page.locator('[data-op=skip]').click()
   const label=()=>page.evaluate(()=>({
      ...stage.audio.debugInfo(),...stage.musicMeter,
      hour:island.g.state.hour,scale:island.g.state.scale,wind:island.g.state.wind,
      glow:island.g.state.glow,clock:island.run.journal.clock
   }))
   await page.waitForFunction(()=>stage.musicMeter.seconds>=9,null,{timeout:30000})
   const start=await label()
   assert.equal(start.glow,1)
   assert.equal(start.wind,.2)
   assert.equal(start.scale,process.env.DISPLAY_SCALE?1.6:1)
   console.log('Buffered',start)
   const heavy=await page.evaluate(()=>{
      const gl=island.g.renderer.getContext(),pixel=new Uint8Array(4)
      const now=performance.now()
      let frames=0
      while(performance.now()-now<4880){
         stage.update(1/60,true)
         gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
         frames++
      }
      return {frames,ms:performance.now()-now}
   })
   console.log('Uninterrupted drawing',heavy)
   const before=await label()
   await page.evaluate(()=>{for(let i=0;i<1800;i++)stage.update(1/60,false)})
   const after=await label()
   assert.ok(Math.abs(after.hour-before.hour-1)<.0001)
   await page.keyboard.press('p')
   await page.evaluate(()=>{for(let i=0;i<91;i++)stage.update(1/60,false)})
   assert.equal((await label()).hour,after.hour)
   await page.evaluate(()=>stage.audio.music('boss',.42))
   await page.waitForFunction(n=>stage.musicMeter.blocks>n+5,after.blocks,{timeout:16000})
   const boss=await label()
   await page.evaluate(()=>stage.audio.music('meadow',.42))
   await page.waitForFunction(n=>stage.musicMeter.blocks>n+5,boss.blocks,{timeout:16000})
   const result=await label()
   console.log('After two crossfades',result)
   assert.equal(result.gaps,0)
   assert.equal(result.state,'running')
   await page.reload()
   await page.waitForFunction(()=>window.stage)
   await page.getByText('Continue',{exact:true}).click()
   assert.ok(Math.abs((await label()).hour-after.hour)<.0001)
})
