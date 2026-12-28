// Same-origin cross-chapter exercise against npm run build or the published
// site. Use an empty browser context. Position Vooo touching each actual seed,
// then let the real pickup, sounds, save loop, HUD and navigation do the work.
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {withViewer,out} from './browser.mjs'
const remote=process.env.SITE
const port=Number(process.env.PORT||5572)
const server=remote?undefined:await preview({configFile:'vite.game.ts',preview:{host:'127.0.0.1',port,strictPort:true}})
const url=(id,suffix='')=>(remote||'http://127.0.0.1:'+port+'/')+id+'/'+suffix
const query='?qa&ui&persist&native'
process.env.SITE=url('berry')
process.env.ISLAND='1';process.env.PARAMS='&ui&persist'
try{
   await withViewer(async page=>{
      const shot=async name=>page.screenshot({animations:'disabled',path:out+'/'+name+'.png'})
      const ready=async()=>{
         await page.waitForFunction(()=>window.stage&&window.island,null,{timeout:90000})
         await page.click('[data-op=begin]')
         await page.evaluate(()=>{
            if(stage.hud.screen==='talk')stage.send('skip')
            stage.update(1/60,false)
         })
      }
      const go=async(id,extra='')=>{
         await page.goto(url(id,query+extra),{timeout:100000})
         await ready()
      }
      const initial=await page.evaluate(()=>island.run.journal.maxHearts)
      assert.equal(initial,3)
      await ready()
      const islands=['berry','volcano','cherry','banana','grape','cotton'],full=3+2*islands.length
      for(const [i,id] of islands.entries()){
         if(i)await go(id)
         const before=3+i*2
         const result=await page.evaluate(()=>{
            const game=window.island,{run:r}=game,j=r.journal,found=[]
            const put=r.book.items.filter(o=>o.kind==='star')
            const previous={hp:j.hearts,max:j.maxHearts,seeds:r.seeds}
            const play=stage.audio.play.bind(stage.audio),sounds=[]
            stage.audio.play=(id,...args)=>{sounds.push(id);return play(id,...args)}
            for(const idx of [1,0,0,2]){
               const at=put[idx].at.clone()
               j.completed=Math.max(j.completed,put[idx].area)
               // Some only appear once somebody has been helped.
               if(put[idx].when)j.flags.add(put[idx].when)
               at.y-=.54
               j.hearts=1
               game.locate(at,.32,.23)
               stage.update(1/60,false)
               found.push([r.seeds,j.hearts,j.maxHearts])
            }
            game.draw()
            return {previous,found,sounds:sounds.filter(s=>s==='heartContainer').length,
               active:!document.getElementById('newHeart').hidden,hud:document.querySelectorAll('#hearts span').length,
               state:JSON.parse(localStorage.getItem(j.key))}
         })
         console.log(id,result.previous,result.found,result.sounds,result.state.capacity)
         await shot(id+'-seeds')
         // He arrives with the hearts he had left on the island before.
         assert.deepEqual(result.previous,{hp:i?2:before,max:before,seeds:0})
         assert.deepEqual(result.found,[[1,1,before],[2,1,before],[2,1,before],[3,before+1,before+1]])
         assert.equal(result.hud,before+1)
         assert.ok(result.active)
         assert.equal(result.sounds,1)
         assert.equal(result.state.capacity,before+1)
         // An old save may already own the guardian container and have
         // all three seeds. Remove the metadata to reproduce that exact save.
         await page.evaluate(()=>{
            const {journal:j}=island.run
            island.playing=false
            const data=j.snapshot()
            data.flags.push('container')
            data.hearts=4
            delete data.capacity
            localStorage.setItem(j.key,JSON.stringify(data))
         })
         await page.reload({timeout:100000});await ready()
         const after=await page.evaluate(()=>{
            const r=island.run,j=r.journal
            const healed=[j.hearts,j.maxHearts,r.seeds,!document.querySelector('#newHeart').hidden]
            j.hearts=2
            j.save()
            return healed
         })
         assert.deepEqual(after,[before+2,before+2,3,true])
         if(i===islands.length-1){
            await page.reload({timeout:100000});await ready()
            assert.deepEqual(await page.evaluate(()=>[island.run.journal.hearts,island.run.journal.maxHearts,document.querySelector('#newHeart').hidden]),[2,full,true])
         }
      }
      await go('volcano')
      assert.deepEqual(await page.evaluate(()=>[island.run.journal.hearts,island.run.journal.maxHearts]),[2,full])
      await page.evaluate(()=>island.draw())
      await shot('volcano-full')
      await page.evaluate(()=>stage.hud.show('complete'))
      assert.equal(await page.locator('.whole svg').count(),full)
      await shot('ending-full')
      await go('volcano','&replay=1')
      assert.deepEqual(await page.evaluate(()=>[island.run.journal.hearts,island.run.journal.maxHearts,island.run.seeds]),[3,3,0])
      console.log('Passed. Five seed rewards, five guardian rewards, old saves, saved damage, full ending and isolated replay.')
   })
}finally{await server?.close()}
