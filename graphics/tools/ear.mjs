import assert from 'node:assert/strict'
import {withViewer} from './browser.mjs'

// A real in-browser MediaStream supplies controlled reed pitches to the
// production AudioWorklet. No hardware permission is requested by this test.
process.env.ISLAND='1'
process.env.PARAMS='&ui'
await withViewer(async page=>{
   await page.getByText('Begin',{exact:true}).click()
   await page.locator('[data-op=skip]').click()
   await page.evaluate(()=>{
      const {run}=island
      for(const f of ['shield','melodica','tablet'])run.journal.flags.add(f)
      for(const id of ['light1','light2','light3'])run.mark(run.book.get(id))
      run.resume();island.align()
      const ctx=stage.audio.context
      const outlet=ctx.createMediaStreamDestination()
      const original=outlet.stream.getAudioTracks()[0]
      window.tones={outlet,original,requests:0}
      const mode=window.tones
      Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{
          mode.requests++
          if(mode.requests===1)throw new DOMException('No permission','NotAllowedError')
          if(mode.requests===3)return new Promise(resolve=>{mode.resolve=resolve})
          return outlet.stream
      }})
   })
   await page.keyboard.press('f')
   await page.locator('[data-op=guided]').click()
   assert.equal(await page.evaluate(()=>tones.requests),0)
   const mic=page.locator('[data-op=microphone]')
   await mic.click()
   await page.waitForFunction(()=>document.querySelector('#musicTip').textContent.includes('unavailable'))
   await page.keyboard.press('d')
   assert.equal(await page.locator('.sung').count(),1)
   await page.locator('[data-op=guided]').click()
   await mic.click()
   await page.waitForFunction(()=>stage.music.mic?.state==='listening')
   // Both octaves, a quarter-tone flat and gently sharp. Play the notes
   // into the worklet without calling the lesson's note handler.
   const notes=[64,67,72,76,79,72,74,71,72]
   for(const [i,m] of notes.entries()){
      await page.evaluate(({m,i})=>{
         const ctx=stage.audio.context
         const freq=440*Math.pow(2,(m-69+(i%2?.21:-.26))/12)
         const start=ctx.currentTime+.021
         const output=ctx.createGain()
         output.gain.setValueAtTime(0,start)
         output.gain.linearRampToValueAtTime(.25,start+.025)
         output.gain.setTargetAtTime(0,start+.26,.023)
         output.connect(tones.outlet)
         for(const [multiple,level] of [[1,.69],[2,.173],[3,.085]]){
            const o=ctx.createOscillator(),weight=ctx.createGain()
            weight.gain.value=level
            o.frequency.value=freq*multiple
            o.connect(weight).connect(output)
            o.start(start)
            o.stop(start+.41)
         }
      },{m,i})
      await page.waitForFunction(n=>document.querySelectorAll('.sung').length===n,i+1,{timeout:3150})
      await page.waitForFunction(()=>stage.music.mic.tracker.active<0,null,{timeout:3150})
   }
   assert.ok(await page.evaluate(()=>island.run.journal.flags.has('sprout')))
   await page.keyboard.press('Escape')
   assert.equal(await page.evaluate(()=>tones.original.readyState),'ended')
   await page.keyboard.press('f')
   await mic.click()
   await page.keyboard.press('Escape')
   await page.evaluate(()=>{
      const active=stage.audio.context.createMediaStreamDestination()
      tones.track=active.stream.getAudioTracks()[0]
      tones.resolve(active.stream)
   })
   await page.waitForFunction(()=>tones.track.readyState==='ended')
   console.log('Nine pitches recognised. Permissions opt-in, dismissal and cancellation passed.')
})
