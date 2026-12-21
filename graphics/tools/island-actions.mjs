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
await test('chest',async({page,shot,send,step})=>{
   await page.keyboard.press('Enter');await send('skip')
   await page.evaluate(()=>{
     const r=island.run
     r.mark(r.book.get('light1'));r.resume()
     const p=r.hero.p.clone().set(25.126,4.46,-42.88)
     island.locate(p,.81,.218)
   })
   await step(7,false);await page.keyboard.press('e')
   await step(31,false)
   const query=()=>page.evaluate(()=>[island.run.trail.prize?.id,island.run.trail.revealAge,stage.hud.screen,island.run.coins,[...island.run.journal.flags]])
   const before=await query()
   console.log(before)
   assert.equal(before[0],'shield')
   await page.keyboard.press('Escape')
   await step(88,false)
   assert.equal((await query())[1],before[1])
   await send('back')
   await page.keyboard.press('e')
   await step(10)
   assert.equal((await query())[0],undefined)
   assert.equal((await query())[3],before[3])
   await shot('skipped')
   await page.evaluate(()=>{
      const r=island.run
      r.journal.flags.add('cloud');r.journal.flags.add('veil1');r.journal.flags.add('veil2')
      island.locate(r.hero.p.clone().set(31.26,3.33,-55.86),1.16,.184)
   })
   await step(8,false);await page.keyboard.press('e');await step(73)
   const hold=await query()
   console.log(hold)
   assert.equal(hold[0],'treasury')
   await shot('beforeReload')
   await page.reload()
   await page.waitForFunction(()=>!!window.stage)
   await send('begin')
   const after=await query()
   assert.ok(after[4].includes('treasury'))
   assert.equal(after[3],hold[3])
   assert.equal(after[0],undefined)
   await step(23)
   const loose=await page.evaluate(()=>island.run.book.items.filter(o=>o.kind==='gem'&&island.run.journal.inventory.has(o.id)).map(o=>o.id))
   console.log('Gems beside the lantern',loose)
   assert.equal((await query())[3],20+loose.length)
   await shot('afterReload')
   console.log('Interruption checks passed',after)
})
await test('prizes',async({page,shot,send,step})=>{
   await send('begin');await send('skip')
   await step(187,false)
   for(const id of (process.env.PRIZES||'shield,treasury,melodica,bounty,rest').split(',')){
     const event=await page.evaluate(({id,clock})=>{
        const r=island.run,h=r.hero
        r.t=28;r.chapter=r.sayFor=0
        r.journal.completed=7
        r.journal.clock=clock
        r.journal.flags=new Set(['awake','shield','melodica','tablet','sprout','cloud','veil1','veil2','garden'])
        r.trail.reset();r.journal.flags.delete(id)
        const [x,n,yaw]={shield:[25.126,42.88,.81],treasury:[31.26,55.86,1.16],melodica:[41.148,70.243,1.216],bounty:[88.43,107.452,-.71],rest:[.207,107.864,2.384]}[id]
        const at=r.book.get(id).at
        const p=h.p.clone().set(x,r.floor.surface(x,-n,at.y+.45),-n)
        island.locate(p,yaw,.183); h.immune=2.39
        if(id==='treasury')r.trail.ember=11.22
        for(let i=0;i<3;i++)stage.update(1/60,false)
        return {near:r.near?.id,at,p:h.p,yaw:h.yaw}
     },{id,clock:Number(process.env.TIME??0)})
     console.log('opening',id,event);assert.equal(event.near,id)
     await page.keyboard.press('e')
     const dense=process.env.STUDY?.includes(id)
     if(dense){
       await step(15);await shot(id+'reach')
       await step(11);await shot(id+'catch')
       await step(16);await shot(id+'turn')
       await step(18);await shot(id+'up')
       await step(25)
     }else await step(85)
     await shot(id)
     const key=await page.evaluate(()=>[island.run.trail.prize?.id,document.getElementById('prizeTitle').textContent])
     console.log(key)
     assert.equal(key[0],id)
     await step(53,dense);if(dense)await shot(id+'lower')
     await step(36,dense);if(dense)await shot(id+'back')
     assert.ok(await page.evaluate(id=>!island.run.trail.prize&&island.run.journal.flags.has(id),id))
   }
})
