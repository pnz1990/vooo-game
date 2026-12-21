import assert from 'node:assert/strict'
import {withViewer,out} from './browser.mjs'

// Landscape touch test. Start from a saved lantern with the earlier gear.
// Send two independent fingers through Chromium, including on take-off.
process.env.ISLAND='1'
process.env.PARAMS='&ui&persist'
await withViewer(async page=>{
   const client=await page.context().newCDPSession(page)
   await client.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:4})
   const lamp=Number(process.env.LAMP||4)
   await page.evaluate(lamp=>{
      const flags=['awake','shield','melodica','tablet','sprout']
      if(lamp>=5)flags.push('valve','wind3')
      if(lamp>=6)flags.push('wind4','wind5','sun','moon','garden')
      localStorage.setItem('vooo.berry.journal.v1',JSON.stringify({
         version:1,completed:lamp,checkpoint:'light'+lamp,flags,hearts:3
      }))
   },lamp)
   await page.reload()
   await page.waitForFunction(()=>window.stage)
   const step=count=>page.evaluate(count=>{
      for(let k=0;k<count;k++)stage.update(1/60,false)
      const {hero,falls,journal}=island.run
      return {phase:island.run.jan.phase,screen:stage.hud.screen,phrases:island.run.jan.hp,hearts:journal.hearts,
        lantern:journal.completed,flags:[...journal.flags],seed:journal.inventory.has('seed3'),near:island.run.near?.id,falls,y:hero.p.y,x:hero.p.x,n:-hero.p.z}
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
   const tap=async selector=>{
      await send('touchStart',await button(selector,3))
      await send('touchEnd')
      await step(5)
   }
   const forward=async()=>{
      await send('touchStart',{...stick,y:stick.y+74})
      await send('touchMove',stick)
   }
   if(lamp===7){
      const until=async(test,ticks=66)=>{
         let pos
         for(let i=0;i<ticks;i++){
            pos=await step(5)
            if(test(pos))return pos
         }
         assert.fail('Did not reach the next action '+JSON.stringify(pos))
      }
      await step(9)
      await jump()
      await step(73)
      await jump()
      const gate=await until(p=>p.near==='songGate')
      await send('touchEnd')
      await step(15)
      console.log('At song gate',gate)
      await tap('[data-touch=act]')
      await shot('gardenKeys')
      for(const note of [64,67,72,64,67,72,74,71,72]){
         const rect=await page.locator('#manual [data-note="'+note+'"]').boundingBox()
         assert.ok(rect)
         await send('touchStart',{x:rect.x+rect.width/2,y:rect.y+rect.height*.762,id:3})
         await send('touchEnd')
         await step(14)
      }
      assert.equal(await page.locator('.sung').count(),9)
      await tap('[data-op=back].gold')
      const heard=await step(62)
      assert.ok(heard.flags.includes('songGate'))
      await forward()
      await until(p=>p.phase==='before')
      await send('touchEnd')
      await shot('guardian')
      await tap('#voice button')
      for(let i=1;i<=3;i++){
         await send('touchStart',await button('[data-touch=guard]',3))
         await until(p=>p.phase==='leap')
         await step(26)
         if(i===1)await shot('charge')
         await until(p=>p.phase==='bow')
         await send('touchEnd')
         await step(14)
         await tap('#task')
         await forward()
         await jump()
         await step(17)
         await send('touchEnd')
         const result=await step(25)
         console.log('Touch bounce',i,result)
         assert.equal(result.phrases,3-i)
         assert.equal(result.hearts,gate.hearts)
      }
      await until(p=>p.phase==='after')
      await shot('jan')
      for(let i=0;i<3;i++)await tap('#voice button')
      await tap('#task')
      await forward()
      await until(p=>p.hearts===4)
      await send('touchEnd')
      await step(12)
      await tap('#task')
      await forward()
      await until(p=>p.flags.includes('home'))
      await send('touchEnd')
      const end=await step(179)
      await shot('ending')
      assert.equal(end.falls,0)
      assert.equal(end.screen,'complete')
      console.log('Little sprouts by touch',width,height,end)
      return
   }
   if(lamp===6){
      await step(107)
      await shot('steps')
      await jump()
      await step(129)
      await shot('ribbon')
      await step(74)
      await jump()
      await step(126)
      await send('touchEnd')
      const end=await step(91)
      await shot('seventh')
      console.log('Garden by touch',width,height,end)
      assert.equal(end.lantern,7)
      assert.equal(end.falls,0)
      return
   }
   if(lamp===5){
      await step(89)
      await jump()
      await step(15)
      await jump()
      await step(92)
      await jump()
      await step(245)
      await shot('saddle')
      await step(128)
      await jump()
      await step(252)
      for(let i=0;i<27;i++)if((await step(6)).seed)break
      await send('touchEnd')
      const top=await step(17)
      console.log('Sun ledge',top)
      assert.ok(top.flags.includes('sun')&&top.y>30&&top.x< -2)
      await shot('sun')
      await tap('#task')
      await forward()
      for(let i=0;i<22;i++)if((await step(4)).near==='down5')break
      await send('touchEnd')
      await step(8)
      await tap('[data-touch=act]')
      await forward()
      await step(254)
      await shot('moon')
      await step(235)
      await send('touchEnd')
      const result=await step(94)
      await shot('sixth')
      console.log('Multi-touch',width,height,result)
      assert.equal(result.lantern,6)
      assert.equal(result.falls,0)
      return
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
