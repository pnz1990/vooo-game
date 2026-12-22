import {withViewer,out} from './browser.mjs'
import assert from 'node:assert/strict'
import {hollow,fields,canopy,falls,fallsKeys,highlands,highlandsKeys,garden,gardenKeys,keeper} from './pilot.mjs'
process.env.ISLAND='1'
process.env.PARAMS='&ui&persist'

await withViewer(async page=>{
 const shot=async id=>{
   const shots=process.env.SHOTS
   if(!shots||shots!=='1'&&!shots.split(',').includes(id))return
   await page.evaluate(()=>island.draw())
   await page.screenshot({animations:'disabled',path:out+'/'+(process.env.LABEL||'walk-')+id+'.png'})
 }
 const step=frames=>page.evaluate(frames=>{for(let i=0;i<frames;i++)stage.update(1/60,false)},frames)
 const state=()=>page.evaluate(()=>({
   ...island.run.journal.snapshot(),p:island.run.hero.p,screen:stage.hud.screen,coins:island.run.coins,
   area:island.run.section,combat:island.run.kills,music:stage.audio.debugInfo()
 }))
 await shot('title')
 await page.keyboard.press('Enter')
 await shot('talk')
 await page.locator('[data-op=skip]').click()
 await step(65)
 await shot('start')
 await page.keyboard.down('w')
 let min=99
 for(let j=0;j<60;j++){
   const {lamp,near}=await page.evaluate(()=>{
      const {run,lens}=island,{hero}=run
      let near=99
      for(let i=0;i<18;i++){
         const bite=run.enemies.some(e=>e.hit<0&&e.p.distanceTo(hero.p)<1.847&&e.p.z<hero.p.z)
         const n=-hero.p.z
         if(hero.grounded&&bite||n>23.72&&n<24.999&&(hero.grounded||hero.liftAge>.262&&hero.hops===1)){
            dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
         }
         stage.update(1/60,false)
         near=Math.min(near,lens.distance)
         if(run.journal.completed)break
      }
      return {lamp:run.journal.completed,near}
   })
   if([5,9,13,19,21,27,31].includes(j))await shot('meadow'+j)
   min=Math.min(min,near)
   if(lamp)break
 }
 await page.keyboard.up('w')
 await step(73)
 await shot('first')
 const saved=await state()
 console.log('First lantern',saved,'Minimum camera length',min)
 assert.equal(saved.checkpoint,'light1')
 assert.ok(saved.coins>=13)
 assert.ok(saved.combat>=1)
 assert.ok(min>2.95)
 if(saved.screen==='complete')await page.keyboard.press('Enter')
 await page.keyboard.press('m')
 await shot('map')
 assert.equal((await state()).screen,'map')
 await page.keyboard.press('Escape')
 await page.keyboard.press('p')
 await shot('pause')
 assert.equal((await state()).screen,'pause')
 await page.reload()
 await page.waitForFunction(()=>window.stage)
 await page.getByText('Continue',{exact:true}).click()
 await step(63)
 const restored=await state()
 console.log('Restored',restored)
 assert.equal(restored.checkpoint,'light1')
 assert.equal(restored.coins,saved.coins)
 assert.equal(restored.screen,'play')
 await shot('resume')
 if(process.env.FIRST)return
 const second=await hollow(page,shot,!process.env.NO_VAULT)
 await page.reload()
 await page.waitForFunction(()=>window.stage)
 await page.getByText('Continue',{exact:true}).click()
 await step(62)
 const over=await state()
 assert.equal(over.checkpoint,'light2')
 assert.deepEqual(over.flags,second.flags)
 assert.equal(over.coins,second.coins)
 assert.equal(over.screen,'play')
 await shot('house')
 if(process.env.THROUGH==='2')return
 const restore=async(final,n,name)=>{
    await page.reload()
    await page.waitForFunction(()=>window.stage)
    await page.getByText('Continue',{exact:true}).click()
    await step(62)
    const restored=await state()
    assert.equal(restored.checkpoint,n==='keeper'?n:'light'+n)
    assert.deepEqual(restored.flags,final.flags)
    assert.equal(restored.coins,final.coins)
    assert.equal(restored.screen,'play')
    await shot(name)
    return restored
 }
 const third=await fields(page,shot,!!process.env.RIDGE)
 await restore(third,3,'chimes')
 if(process.env.THROUGH==='3')return
 const fourth=await canopy(page,shot,!process.env.FLOOR)
 await restore(fourth,4,'fourth-start')
 if(process.env.THROUGH==='4')return
 const fifth=await (process.env.KEYS?fallsKeys:falls)(page,shot)
 await restore(fifth,5,'fifth-start')
 if(process.env.THROUGH==='5')return
 const sixth=await (process.env.KEYS?highlandsKeys:highlands)(page,shot,!!process.env.MOON)
 await restore(sixth,6,'sixth-start')
 if(process.env.THROUGH==='6')return
 const seventh=await (process.env.KEYS?gardenKeys:garden)(page,shot)
 await restore(seventh,7,'seventh-start')
 if(process.env.THROUGH==='7')return
 const finale=await keeper(page,shot)
 await page.getByText('Keep exploring',{exact:true}).click()
 await step(90)
 assert.equal((await state()).screen,'play')
 const tail=await restore(finale,'keeper','final-start')
 assert.equal(tail.completed,7)
 assert.equal(tail.hearts,['seed1','seed2','seed3'].every(id=>tail.inventory.includes(id))?5:4)
 assert.equal(tail.capacity,tail.hearts)
 for(const id of ['songGate','jan','memory','container','home'])assert.ok(tail.flags.includes(id))
 const gardenState=await page.evaluate(()=>{
    const {jan,hero,showEnd,book,floor}=island.run
    return {phase:jan.phase,showEnd,spawn:hero.p.distanceTo(book.get('keeper').at),depth:floor.contact.penetration(hero.p)}
 })
 assert.equal(gardenState.phase,'friend')
 assert.ok(!gardenState.showEnd&&gardenState.spawn<1.8&&gardenState.depth<.005)
 console.log('Restored by the little sprouts',gardenState)
})
