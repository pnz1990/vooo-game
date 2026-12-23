// W=960 OUT=test-results/cherry node tools/cherry-review.mjs
import {withViewer,out} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
process.env.ISLAND='1'
process.env.CHAPTER='cherry'
process.env.PARAMS='&ui'
await withViewer(async page=>{
 await page.evaluate(()=>{
   const j=window.island.run.journal
   j.completed=5;j.checkpoint='court';j.clock=254
   for(const flag of ['awake','sling','cloudBell','pondBell','highBell','orchardGate','sealLight','sealGlow','bloom','sawTrunk','rootDoor','paneNorth','windowWest','windowEast','trunkWest','trunkEast','crownDoor','parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight','dinnerBell','watcher','crane','grandStair','light3','light4','light5','tablet','songGate','metPitt','foughtPitt','king','memory','container','danced','home'])j.flags.add(flag)
   const {trail}=window.island.run
   for(const flag of j.flags)trail.opened.set(flag,-8)
   trail.canopy.restore()
   window.stage.send('begin')
   window.stage.send('map')
 })
 await page.screenshot({path:out+'/rides.png'})
 const size=page.viewportSize()
 await page.setViewportSize({width:390,height:844})
 await page.screenshot({path:out+'/phone.png'})
 await page.setViewportSize(size)
 for(const id of ['pondLight','eastLight','court']){
   if(id!=='pondLight')await page.evaluate(()=>window.stage.send('map'))
   await page.locator('[data-op="fly:dance-'+id+'"]').click()
   const [where,frame]=await page.evaluate(id=>{
      const game=window.island,r=game.run
      if(id==='eastLight'){r.journal.flags.add('barrow');r.trail.canopy.rolled=1}
      game.g.shades.dirty()
      game.draw()
      return [r.journal.checkpoint,window.lab.renderer.domElement.toDataURL().split(',')[1]]
   },id)
   assert.equal(where,id)
   await writeFile(out+'/'+id+'.png',Buffer.from(frame,'base64'))
   console.log(id)
 }
})
