import {withViewer,out} from './browser.mjs'
import assert from 'node:assert/strict'

// Focused camera, shield and water regressions. The test positions the
// cast once before each trial, then drives normal browser controls.
process.env.ISLAND='1'
process.env.PARAMS='&ui&persist'
const trials=process.argv.slice(2)
async function test(name,run){
   if(trials.length&&!trials.includes(name))return
   await withViewer(async page=>{
      const shot=async id=>{
         const frames=process.env.SHOTS
         if(frames==='1'||frames?.split(',').includes(id)){
            const label=process.env.LABEL||'actions-'
            await page.screenshot({path:out+'/'+label+id+'.png',animations:'disabled'})
         }
      }
      const send=k=>page.evaluate(k=>stage.send(k),k)
      const step=(n=1,draw=true)=>page.evaluate(([n,d])=>{
         for(let i=0;i<n;i++)stage.update(1/60,d&&i===n-1)
      },[n,draw])
      await run({page,shot,send,step})
   })
}
await test('camera',async({page,shot,send,step})=>{
   await send('begin'); await send('skip');await step(92)
   await page.keyboard.press('Escape')
   const opt=page.locator('[data-op="camera"]')
   assert.equal(await opt.textContent(),'Camera · Auto')
   await shot('auto')
   await opt.click()
   assert.equal(await opt.textContent(),'Camera · Manual')
   await send('back')
   await page.keyboard.down('l')
   await step(11,false)
   await page.keyboard.up('l')
   const a=await page.evaluate(()=>island.lens.heading)
   await page.keyboard.down('w')
   await step(177)
   await page.keyboard.up('w')
   assert.equal(await page.evaluate(()=>island.lens.heading),a)
   await page.keyboard.press('Escape')
   await shot('manual')
   await page.reload()
   await page.waitForFunction(()=>!!window.stage)
   await send('begin')
   await send('pause')
   assert.equal(await opt.textContent(),'Camera · Manual')
   await opt.click()
   assert.equal(await page.evaluate(()=>island.lens.mode),'auto')
   console.log('Manual kept after reload, Auto switched on')
})
await test('bonk',async({page,shot,send,step})=>{
   await send('begin');await send('skip')
   const face=async()=>page.evaluate(()=>{
       const r=island.run
       r.chapter=0
       const e=r.enemies.find(e=>e.def.id==='bramble')
       r.journal.flags.add('shield')
       r.journal.flags.add('melodica')
       const p=e.p.clone()
       p.z+=.863;p.y=r.floor.surface(p.x,p.z)
       island.lens.radius=3.24
       island.locate(p,0,.283)
   })
   await step(90,false);await face();await step(11)
   await shot('armed')
   await page.keyboard.press('q')
   await step(5);await shot('plant')
   await step(8);await shot('bonk')
   await step(8);await shot('roll')
   await step(7);await shot('apex')
   await step(12);await shot('spark')
   await step(25);await shot('stand')
   const data=await page.evaluate(()=>[island.run.kills,island.run.journal.hearts,island.run.hero.guard,island.run.hero.bashAge])
   console.log(data)
   assert.deepEqual(data.slice(0,3),[1,3,false])
})
await test('fall',async({page,shot,send,step})=>{
   await page.keyboard.press('Enter')
   await send('skip')
   await step(207,false)
   const counts=[]
   await page.evaluate(()=>{
      window.hits=[]
      const play=stage.audio.play.bind(stage.audio)
      stage.audio.play=function(name,...opts){
        if(['splash','swim','respawn','death'].includes(name))hits.push([name,opts[0]?.volume])
        return play(name,...opts)
      }
      for (const flag of ['shield','melodica','cloud','veil1','veil2','sprout','valve','wind3'])island.run.journal.flags.add(flag)
   })
   for(const index of (process.env.FALLS||'low,high,death').split(',')){
     await page.evaluate(k=>{
         const r=island.run,high=k==='high',h=r.hero
         r.journal.completed=high?4:2
         r.journal.checkpoint=high?'light4':'light2'
         r.journal.hearts=k==='death'?1:3
         r.resume();r.chapter=0
         const x=high?53.493:51.67,z=high?-125.734:-65.897
         const p=h.p.clone().set(x,r.floor.surface(x,z),z)
         island.locate(p,Math.PI*.5+.11,.334)
         h.immune=k==='low'?0:1.64
         island.lens.mode='auto'
     },index)
     await page.keyboard.down('w')
     if(index==='low')await step(13)
     if(index==='low')await shot('rim')
     const stats=await page.evaluate(()=>{
        const r=island.run
        for(let i=0;i<158&&!r.spill;i++)stage.update(1/60,false)
        island.draw()
        return {impact:r.spill,p:r.hero.p,eye:island.g.camera.position,hearts:r.journal.hearts,hits}
     })
     await page.keyboard.up('w')
     console.log(index,stats)
     assert.ok(stats.impact?.water)
     assert.equal(stats.hearts,index==='death'?0:2)
     if(index==='low')await shot('entry')
     for(const [id,n] of [['start',4],['spray',6],['sink',9],['bubbles',9],['fade',14],['bank',6]]){
       const show=index==='low'||id==='spray'||id==='bank'||index==='high'&&id==='sink'
       await step(n,show)
       if(show)await shot(index+id)
     }
     if(index==='death'){await step(48);await shot('return')}
     const result=await page.evaluate(()=>({at:island.run.hero.p,health:island.run.journal.hearts,spill:island.run.spill,down:island.run.down,hits,audio:stage.audio.debugInfo()}))
     console.log('returned',result)
     assert.equal(result.spill,undefined)
     assert.equal(result.down,0)
     assert.equal(result.health,index==='death'?3:2)
     counts.push(result.hits.filter(a=>a[0]==='splash').length)
     assert.equal(counts.at(-1),counts.length)
   }
   const audio=await page.evaluate(()=>stage.audio.debugInfo())
   assert.equal(audio.state,'running')
   assert.ok(audio.played>0)
   assert.equal(await page.evaluate(()=>hits.filter(([name])=>name==='swim').length),counts.length)
})
