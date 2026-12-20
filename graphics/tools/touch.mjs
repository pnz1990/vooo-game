import assert from 'node:assert/strict'
import {withViewer,out} from './browser.mjs'

// Landscape touch test. The save is a fixture from the fourth lantern.
// Send two independent fingers through Chromium, including on take-off.
process.env.ISLAND='1'
process.env.PARAMS='&ui&persist'
await withViewer(async page=>{
   const client=await page.context().newCDPSession(page)
   await client.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:4})
   await page.evaluate(()=>localStorage.setItem('vooo.berry.journal.v1',JSON.stringify({
      version:1,completed:4,checkpoint:'light4',flags:['awake','shield','melodica','tablet','sprout'],hearts:3
   })))
   await page.reload()
   await page.waitForFunction(()=>window.stage)
   const step=count=>page.evaluate(count=>{
      for(let k=0;k<count;k++)stage.update(1/60,false)
      const {hero,falls,journal}=island.run
      return {lantern:journal.completed,flags:[...journal.flags],falls,y:hero.p.y,x:hero.p.x,n:-hero.p.z}
   },count)
   const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
   async function button(selector,id=0){
      const b=await page.locator(selector).boundingBox()
      assert.ok(b,selector)
      return {x:b.x+b.width/2,y:b.y+b.height/2,id}
   }
   await send('touchStart',await button('[data-op=begin]'))
   await send('touchEnd')
   await step(99)
   assert.equal(await page.evaluate(()=>stage.hud.screen),'play')
   const {width,height}=page.viewportSize()
   const stick={x:width*.163,y:height*.739,id:1}
   await send('touchStart',stick)
   stick.y-=74
   await send('touchMove',stick)
   await step(1)
   const finger=await button('[data-touch=jump]',2)
   const jump=async()=>{
      await send('touchStart',stick,finger)
      await step(2)
      await send('touchEnd',finger)
      if(process.env.TRACE)console.log(await page.evaluate(()=>[island.run.hero.p,island.run.hero.launch]))
   }
   const shot=async name=>{
      if(!process.env.SHOTS)return
      await page.evaluate(()=>island.draw())
      await page.screenshot({path:out+'/touch-'+name+'.png'})
   }
   await step(298)
   const turn=await step(13)
   assert.ok(turn.flags.includes('valve'),JSON.stringify(turn))
   await shot('switch')
   await step(307)
   await shot('falls')
   const ridge=await step(218)
   assert.ok(ridge.flags.includes('wind3')&&ridge.y>23)
   await jump()
   await step(114)
   await shot('jump')
   await jump()
   await step(15)
   await jump()
   await step(69)
   await jump()
   await step(81)
   await send('touchEnd')
   const result=await step(71)
   console.log('Multi-touch',width,height,result)
   assert.equal(result.lantern,5)
   assert.equal(result.falls,0)
})
