import assert from 'node:assert/strict'
import {recorder} from './record.mjs'

// Feed the same standard gamepad events as a player. The pilot may read
// bearings and HUD state, but never moves the hero or modifies a save.
export async function pilot(page,shot,recording=false){
   const film=await recorder(page,recording)
   const chapterCheck=recording!=='hill'
   await page.evaluate(()=>{
      const pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))}
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
      const axis=x=>Math.abs(x)>.001?Math.sign(x)*(.153+.847*Math.min(1,Math.abs(x))):0
      window.pilot=async(o)=>{
         const {run,lens}=island,h=run.hero
         const stop=o.stop??.28
         const target=typeof o.to==='string'?run.book.get(o.to).at:null
         const [x,n]=target?[target.x,-target.z]:o.to??[0,0]
         let penetration=0,min=99,ticks=0,impact=0
         for(;ticks<(o.time??4)*60;ticks++){
            const dx=x-h.p.x,dn=n+h.p.z,d=Math.hypot(dx,dn)
            if(o.to&&d<stop)break
            const yaw=o.view??(o.to?Math.atan2(dx,dn):lens.angle)
            const correction=yaw-lens.angle
            const east=o.to?dx/d:0,north=o.to?dn/d:0,c=Math.cos(lens.angle),s=Math.sin(lens.angle)
            pad.axes[0]=axis(east*c-north*s)
            pad.axes[1]=axis(-north*c-east*s)
            pad.axes[2]=o.handsOff?0:axis(Math.atan2(Math.sin(correction),Math.cos(correction))*2.57)
            pad.axes[3]=o.handsOff?0:axis(((o.pitch??.244)-lens.pitch)*2.74)
            const bite=run.enemies.some(e=>e.def.kind==='bite'&&e.hit<0&&e.p.distanceTo(h.p)<1.976)
            const jump=bite&&h.grounded&&o.to&&!o.guard&&!o.quiet||o.hops?.includes(ticks)
            pad.buttons[0].pressed=!!jump
            pad.buttons[2].pressed=!!o.interact&&ticks<2
            pad.buttons[4].pressed=!!o.guard
            pad.buttons[5].pressed=!!o.dash
            stage.update(1/60,false)
            if(o.every&&ticks%o.every===0){
               island.draw()
               await window.paintRun(island.g.canvas.toDataURL('image/jpeg',.974).split(',')[1])
            }
            penetration=Math.max(penetration,run.floor.contact.penetration(h.p))
            impact=Math.max(impact,h.p.distanceTo(h.last))
            min=Math.min(min,lens.distance)
            if(stage.hud.screen!=='play'||o.until&&run.jan?.phase===o.until)break
         }
         pad.axes.fill(0)
         for(const key of pad.buttons)key.pressed=false
         const v=n=>Number(n.toFixed(3))
         return {ticks,miss:o.to&&Math.hypot(x-h.p.x,n+h.p.z)>stop+.064,p:[h.p.x,-h.p.z,h.p.y].map(v),arm:v(min),penetration:v(penetration),impact:v(impact),
           camera:v(lens.angle),hearts:run.journal.hearts,lantern:run.journal.completed,flags:[...run.journal.flags],
           deaths:run.down,falls:run.falls,kills:run.kills,seeds:run.seeds,coins:run.coins,
           prize:run.trail.prize?.id,phase:run.jan?.phase,phrases:run.jan?.hp,checkpoint:run.journal.checkpoint,
           goal:run.objective().hint,near:run.near?.id,screen:stage.hud.screen}
      }
   })
   let minimum=99,deep=0
   const go=async (to,extra={},name='')=>{
      const state=await page.evaluate(o=>window.pilot(o),{to,...extra,...film.options(name)})
      minimum=Math.min(minimum,state.arm)
      deep=Math.max(deep,state.penetration)
      if(process.env.TRACE||state.impact>.22||state.arm<1.35)console.log(name||to,state.p,state.hearts,state.near,state.ticks,state.arm,state.impact,state.goal)
      if(state.prize){
         const extra=film.options(name)
         await page.evaluate(o=>window.pilot(o),{time:.97,...extra})
         if(name)await shot(name)
         await page.evaluate(o=>window.pilot(o),{time:1.471,...extra})
      }else if(name)await shot(name)
      assert.ok(!state.deaths&&!state.falls,JSON.stringify(state))
      assert.ok(state.penetration<.006,JSON.stringify(state))
      if(chapterCheck&&to)assert.ok(!state.miss,JSON.stringify({to,...state}))
      return state
   }
   const wait=(time,extra={},name='')=>go(undefined,{time,...extra},name)
   const road=async (points,extra={})=>{for(const p of points)await go(p,extra)}
   return {go,wait,road,film,report:()=>({shortestArm:minimum,penetration:deep})}
}

export async function hollow(page,shot,vault=true){
   const {go,wait,road,report,film}=await pilot(page,shot,'hill')
   try{
   const approach=async()=>{
      await road([[27.35,45.23],[28.57,45.98]])
      await go([30.45,46.61],{guard:true},'guard')
      await road([[31.58,47.24],[33.65,48.52],[34.94,49.64]],{guard:true})
      return go([36.1,53.16],{},'crest')
   }
   const prompt=await go('shield',{stop:1.08},'chest')
   assert.equal(prompt.near,'shield')
   const shield=await wait(.36,{interact:true},'shield')
   assert.ok(shield.flags.includes('shield'))
   const hill=await approach()
   assert.ok(hill.flags.includes('reflected'),JSON.stringify(hill))
   if(vault){
      await go('wind1',{stop:.53},'flower')
      await wait(.59,{},'lift')
      await wait(1.42,{view:1.13,pitch:.34},'shelf')
      await go('cloud',{},'step')
      const cloud=await wait(.39,{},'cloud')
      assert.ok(cloud.flags.includes('cloud'),JSON.stringify(cloud))
      await road([[36.3,55.3],[36.26,53],[35.9,51.6],[34.67,49.4],[32.23,47.5],[29.03,46.11],[27.45,45.44]])
      const ember=await go('fire',{stop:.94},'ember')
      assert.ok(ember.hearts>0)
      await go([26.27,47.24],{guard:true,view:.43},'silk')
      await go([27.69,49.38],{guard:true},'burn')
      await go([28.72,51.04],{guard:true},'under')
      await go([29.84,53.4],{guard:true})
      const inner=await go([30.55,55.81],{guard:true},'inside')
      assert.ok(inner.flags.includes('veil2'),JSON.stringify(inner))
      await go('treasury',{guard:true,stop:1.02})
      const saved=await wait(.4,{interact:true},'treasure')
      assert.ok(saved.flags.includes('treasury'),JSON.stringify(saved))
      await go([31.39,58.32],{},'seed')
      await go([32.18,59.94],{stop:.39},'reach')
      const star=await wait(.22,{},'wish')
      assert.equal(star.seeds,1,JSON.stringify(star))
      await road([[31.45,58.2],[30.51,56.18],[29.8,53.41],[28.52,50.86],[27.35,49.17],[26.17,47.13],[26.88,45.12]])
      await approach()
   }
   await road([[35.41,54.34],[35.46,56.39]])
   await go([35.31,58.31],{guard:true},'descent')
   await go([35.11,60],{guard:true},'houseward')
   await go([35.44,62.78],{},'cottage')
   await road([[35.84,64.31],[36.78,66.04],[38.48,67.91]])
   await go('light2',{stop:.91},'lantern2')
   const finish=await wait(1.38,{},'second')
   console.log('Hollow Hill',finish,report())
   assert.equal(finish.lantern,2,JSON.stringify(finish))
   assert.equal(finish.hearts,finish.seeds===3?4:3)
   return finish
   }finally{await film.close()}
}

export async function fields(page,shot,ridge=false){
   const {go,wait,road,film,report}=await pilot(page,shot,'fields')
   try{
      const prompt=await go('melodica',{stop:.96},'blue')
      assert.equal(prompt.near,'melodica')
      const instrument=await wait(.49,{interact:true,view:1.34},'melodica')
      assert.ok(instrument.flags.includes('melodica'))
      await page.keyboard.press('f')
      assert.equal(await page.locator('#manual .ivory').count(),19)
      assert.equal(await page.locator('#manual .ebony').count(),13)
      await page.keyboard.down('d')
      assert.equal(await page.locator('#played').textContent(),'E4')
      await shot('play')
      await page.keyboard.up('d')
      await page.locator('[data-note="61"]').click()
      assert.equal(await page.locator('#played').textContent(),'C♯4')
      await page.keyboard.press('Escape')
      assert.equal(await page.evaluate(()=>stage.audio.reeds.size),0)
      await go([44.34,70.001],{},'fork')
      if(ridge){
         await go('shroom',{stop:.68},'launch')
         await go([49.84,72.095],{view:1.23,pitch:.348},'soar')
         await go([51,72.367],{},'glide')
         await go([52.49,72.775],{},'high')
         await go([54.612,73.408],{hops:[0]},'hopping')
         await go([56.163,73.82],{hops:[0]},'twin')
         await go([58.31,74.301],{hops:[0]},'mid')
         await road([[60.18,74.698],[62.72,74.986],[64.38,75.101]])
         await go([66.86,75.415],{hops:[0]},'jump')
         await go([69.63,76.156],{hops:[0]},'picker')
         await go([72.41,77.667],{},'view')
         await road([[74.33,78.741],[77.46,79.378],[79.83,78.719],[82.74,77.979]])
      }else{
         await go([46.65,68.982],{},'berry')
         await go([48.63,67.49],{},'fruit')
         await go([50.22,66.487],{},'bounce')
         await go([52.798,65.58],{stop:.116},'bank')
         await go([56.863,64.927],{hops:[0,16]},'rill')
         await go([58.18,64.11],{},'rush')
         await go([60.71,63.105],{},'glen')
         await go([63.91,63.191],{},'stomp')
         await go([65.887,63.977],{stop:.121},'stream')
         await go([69.817,66.295],{hops:[0,16]},'cross')
         await go([71.44,67.702],{},'pears')
         await go([73.49,70.311],{},'pairs')
         await go([76,72.509],{},'hollow')
         await go([78.66,74.701],{},'return')
         await go([81.74,76.958],{},'sentinel')
      }
      await go('light3',{stop:.81,view:.88,pitch:.075},'lantern3')
      const finish=await wait(1.37,{},'third')
      console.log(ridge?'Pickers’ ridge':'Strawberry Fields',finish,report())
      assert.equal(finish.lantern,3,JSON.stringify(finish))
      assert.equal(finish.hearts,finish.seeds===3?4:3)
      assert.ok(finish.coins>instrument.coins+10)
      return finish
   }finally{await film.close()}
}

export async function canopy(page,shot,high=true){
   const {go,wait,road,film,report}=await pilot(page,shot,'canopy')
   try{
      const arrival=await go('tablet',{stop:1.363,view:-.154},'tablet')
      assert.equal(arrival.near,'tablet')
      const learn=await wait(.17,{interact:true},'melody')
      assert.equal(learn.screen,'music')
      const keys=page.locator('#manual')
      const playing=await page.evaluate(()=>island.run.t)
      await page.locator('[data-op="listen"]').click()
      await waitMusic(145)
      await shot('sing')
      await waitMusic(526)
      assert.equal(playing,await page.evaluate(()=>island.run.t))
      assert.equal(await keys.locator('.glow').getAttribute('data-note'),'64')
      await page.keyboard.press('f')
      assert.equal(await page.locator('.sung').count(),0)
      await keys.locator('[data-note="64"]').click()
      for(const key of 'gkdgkljk')await page.keyboard.press(key)
      assert.equal(await page.locator('.sung').count(),9)
      await shot('bloom')
      await page.locator('[data-op="solo"]').click()
      for(const key of 'dgs')await page.keyboard.press(key)
      assert.equal(await page.locator('.sung').count(),0)
      for(const key of 'dgkdgkljk')await page.keyboard.press(key)
      assert.equal(await page.locator('.sung').count(),9)
      assert.equal(await page.evaluate(()=>island.run.t),playing)
      await page.keyboard.press('Escape')
      const song=await wait(1.18,{view:.109,pitch:.127},'vines')
      assert.ok(song.flags.includes('sprout')&&song.flags.includes('solo'))
      await go([86.451,83.239],{view:.19},'doorway')
      await go([86.78,85.065],{view:.17},'brier')
      await go([87.349,86.431],{view:.21},'wood')
      if(high){
         await go('wind2',{stop:.48},'poppy')
         await wait(.617,{},'drift')
         const lift=await wait(1.357,{view:-.21,pitch:.26},'top')
         assert.ok(lift.p[2]>10.2,JSON.stringify(lift))
         await road([[83.612,92.655],[83.581,94.398]])
         await go([83.739,96.032],{view:.227},'one')
         await go([84.98,99.09],{hops:[0,17]},'leap')
         await go([86.144,100.202],{},'treetop')
         await go([88.751,101.312],{view:1.392},'two')
         await go([91.942,100.916],{hops:[0,17]},'flight')
         await go([93.361,100.151],{},'curve')
         await go([94.765,97.987],{view:2.89},'three')
         await go([94.589,94.686],{hops:[0,17]},'dream')
         await go([93.669,93.394],{},'four')
         await go([92.094,92.752],{},'seed2')
         const wish=await wait(.41,{pitch:.13},'spark')
         assert.equal(wish.seeds,arrival.seeds+1,JSON.stringify(wish))
         await go([95.599,89.715],{pitch:.512},'drop')
      }else{
         await go([88.546,87.594],{},'clearing')
         await go([90.645,88.356],{},'gems')
         await go([92.662,88.75],{},'beads')
         await go([95.599,89.715],{},'brake')
      }
      await go([97.302,91.051],{},'arch')
      await go([98.318,92.257],{},'pier')
      await go([99.191,93.851],{},'ferns')
      await go([99.634,95.79],{},'bell')
      await go([99.384,97.767],{},'path')
      await go([98.746,99.66],{},'fern')
      await go([97.644,101.8],{},'west')
      await go('bluecap',{stop:.68},'shroom')
      await go([94.553,104.833],{view:-1.01},'bounce2')
      await go([92.665,105.836],{},'underbells')
      await go([90.877,106.504],{},'flowerbed')
      await go([88.842,106.914],{},'dusk')
      const chest=await go('bounty',{stop:1.017,view:-1.08},'chest2')
      assert.equal(chest.near,'bounty')
      const gold=await wait(.41,{interact:true},'bounty')
      assert.ok(gold.flags.includes('bounty')&&gold.coins>=chest.coins+15)
      await road([[86.562,106.756],[84.49,105.889],[82.34,104.801]])
      await go('light4',{stop:.81,view:-2.061,pitch:.115},'lantern4')
      const finish=await wait(1.39,{},'fourth')
      console.log(high?'The Old Canopy':'Forest floor',finish,report())
      assert.equal(finish.lantern,4,JSON.stringify(finish))
      assert.equal(finish.hearts,finish.seeds===3?4:3)
      return finish
   }finally{await film.close()}
   function waitMusic(n){return page.evaluate(n=>{while(n-->0)stage.update(1/60,false)},n)}
}

export async function falls(page,shot){
   const {go,wait,report,film}=await pilot(page,shot,'falls')
   try{
      const arrival=await wait(.3,{},'lip')
      assert.equal(arrival.lantern,4)
      assert.equal(arrival.flags.includes('valve'),false)
      await go([78.591,102.58],{},'bend')
      await go([76.482,101.49],{},'stone')
      await go([74.85,100.151],{},'strand')
      await go([73.34,99.313],{},'mushroom')
      await go('lily',{stop:.637,view:-2.33,pitch:.16},'red')
      const jump=await go([68.88,95.446],{view:-2.2},'ledge')
      assert.ok(jump.p[2]>8.21,JSON.stringify(jump))
      await go([66.657,94.861],{view:-1.804},'gold')
      await go('valve',{stop:1.073},'petal')
      await go('valve',{view:-1.28},'press')
      const flower=await wait(1.72,{pitch:.309,view:-.881},'lit')
      assert.ok(flower.flags.includes('valve')&&!flower.flags.includes('wind3'))
      await go([62.72,98.44],{pitch:.336},'down')
      await go([60.193,98.74],{},'road')
      await go([57.55,99.481],{pitch:.083},'beach')
      await go([54.94,100.685],{pitch:.012},'salt')
      await go([52.891,101.841],{pitch:-.117},'spray')
      await go([51.576,103.518],{pitch:.158},'flower3')
      await go('wind3',{stop:.813,handsOff:true},'launch')
      await wait(.816,{handsOff:true},'roar')
      await wait(.709,{handsOff:true},'rainbow')
      await wait(.79,{handsOff:true},'current')
      await wait(.871,{handsOff:true},'lips')
      const top=await wait(.949,{handsOff:true},'level')
      assert.ok(top.p[2]>23.31&&top.flags.includes('wind3'),JSON.stringify(top))
      await go([59.056,116.431],{},'bank')
      await go([60.286,117.742],{},'turn')
      await go([61.213,119.422],{},'race')
      await go([61.478,120.907],{},'merry')
      await go([60.961,122.915],{},'arc')
      await go([59.811,124.466],{},'curl')
      await go([58.48,125.202],{pitch:.35},'sight')
      await go([57.34,125.527],{stop:.065,pitch:.475,view:-1.521},'blue')
      await go([55.53,125.619],{stop:.065,hops:[0,17],pitch:.443},'across')
      await go([53.322,125.791],{pitch:.381},'water')
      await go([51.817,125.98],{},'land')
      await go([49.758,126.07],{},'lower')
      await go([47.983,125.456],{},'vista')
      await go([46.13,124.646],{},'downs')
      await go('light5',{stop:.913,view:-1.426},'lantern5')
      const finish=await wait(1.53,{},'fifth')
      console.log('The Waterfall Cliff',finish,report())
      assert.equal(finish.lantern,5)
      assert.equal(finish.hearts,finish.seeds===3?4:3)
      assert.ok(finish.coins>=arrival.coins+22)
      return finish
   }finally{await film.close()}
}

// Keep W down throughout. No look input or automatic rotation from the
// test harness. The actual chase camera has to read every bend correctly.
export async function fallsKeys(page,shot){
   const film=await recorder(page,'keys')
   try{
      await page.keyboard.down('w')
      let min=99,depth=0
      const clips=['off','irises','towards','spring','float','pathway','fly','buds','valve','turn','drop','slope','curve','sands',
         'shore','pop','gust','high','rise','waterfall','wind','spray','watch','ledge','top','run','step','stomp','dance','near','river',
         'lip','air','hop','land','shoreline','sprint','rim','lantern5']
      for(const name of clips){
         const chunk=await page.evaluate(async every=>{
            const {run,lens}=island,h=run.hero
            let min=99,depth=0
            for(let i=0;i<30;i++){
               const bite=run.enemies.some(e=>e.def.kind==='bite'&&e.hit<0&&e.p.distanceTo(h.p)<1.976)
               const jump=bite&&h.grounded||h.p.z< -123.6&&h.p.x>54&&h.p.x<57.424&&
                  (h.grounded||h.hops===1&&h.liftAge>.261)
               if(jump)dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
               stage.update(1/60,false)
               if(jump)dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}))
               depth=Math.max(depth,run.floor.contact.penetration(h.p))
               min=Math.min(min,lens.distance)
               if(every&&i%every===0){
                  island.draw()
                  await window.paintRun(island.g.canvas.toDataURL('image/jpeg',.974).split(',')[1])
               }
               if(run.journal.completed===5)break
            }
            return {min,depth,p:h.p.toArray().map(x=>+x.toFixed(2)),lamp:run.journal.completed,falls:run.falls}
         },film.options(name).every)
         await shot('key-'+name)
         if(process.env.TRACE)console.log(name,chunk.p)
         min=Math.min(min,chunk.min)
         depth=Math.max(depth,chunk.depth)
         assert.equal(chunk.falls,0)
         if(chunk.lamp===5)break
      }
      await page.keyboard.up('w')
      const end=await page.evaluate(()=>{
         for(let i=0;i<90;i++)stage.update(1/60,false)
         const {run}=island
         return {flags:[...run.journal.flags],coins:run.coins,lantern:run.journal.completed}
      })
      console.log('Waterfall by keyboard',end,{min,depth})
      assert.ok(end.flags.includes('valve')&&end.flags.includes('wind3'))
      assert.equal(end.lantern,5)
      assert.ok(min>1.66&&depth<.005)
      return end
   }finally{await film.close()}
}

export async function highlands(page,shot,moonFirst=false){
   const {go,wait,film,report}=await pilot(page,shot,'highlands')
   try{
      const arrival=await wait(.26,{handsOff:true},'harvest')
      assert.equal(arrival.lantern,5)
      await go([43.393,125.261],{pitch:.112,view:-.832},'miller')
      await go([41.391,126.927],{pitch:.271},'saddle')
      await go([40.462,128.236],{pitch:.418,stop:.068},'pennants')
      await go([39.548,129.76],{hops:[0,17],pitch:.388,stop:.051},'ravine')
      await go([38.351,131.671],{pitch:.241},'leap')
      await go([37.367,132.97],{pitch:.14},'forecourt')
      await go([35.194,135.026],{pitch:-.043,view:-.753},'sails')
      await go([32.632,136.577],{pitch:.108,view:-1.214},'mill')
      await go([29.819,137.613],{pitch:.371},'crosswind')
      await go([27.93,138.272],{pitch:.761},'abyss')
      await go('wind4',{stop:.919,pitch:.728},'plunge')
      await wait(.452,{handsOff:true},'launch4')
      await wait(.829,{handsOff:true},'soaring')
      await wait(.64,{handsOff:true},'across4')
      const far=await wait(.95,{handsOff:true},'cairn')
      assert.ok(far.flags.includes('wind4')&&far.p[0]<16.718&&far.p[2]>24.51)
      for(const [x,n,id] of [[15.753,142.736,'return4'],[13.168,144.258,'graze'],[10.53,145.664,'bells'],[7.556,145.926,'fork6'],[5.565,145.755,'sprigs']]){
         await go([x,n],{pitch:.163},id)
      }
      const high=async()=>{
         await go('wind5',{stop:.907,pitch:-.073},'lark')
         await wait(.973,{handsOff:true},'skylight')
         await wait(1.311,{view:-1.061,pitch:.187},'crest5')
         const sun=await go('sun',{pitch:.291},'sun')
         assert.ok(sun.flags.includes('sun'))
         assert.equal(sun.flags.includes('garden'),moonFirst)
         const wish=await go([-3,153],{pitch:.268},'thirdSeed')
         assert.equal(wish.seeds,arrival.seeds+1)
         await wait(1.241,{view:2.566,pitch:.47},'skyView')
         const home=await go('down5',{stop:.862,pitch:.384},'shuttle')
         assert.equal(home.near,'down5')
         await wait(1.247,{interact:true,handsOff:true},'glide5')
         return wait(1.16,{handsOff:true},'back5')
      }
      const low=async()=>{
         await go([5.449,145.781],{view:-2.691,pitch:.417},'orchids')
         await go([4.532,144.004],{pitch:.48},'bowl')
         await go([3.702,142.186],{pitch:.333},'bluebells')
         await go([2.639,140.506],{pitch:.163},'crescent')
         const moon=await go('moon',{view:-1.767,pitch:.283},'moon')
         assert.ok(moon.flags.includes('moon'))
         assert.equal(moon.flags.includes('garden'),!moonFirst)
         return wait(.719,{pitch:.19},'chord')
      }
      if(moonFirst){
         await low()
         await go([2.639,140.506],{},'return-low')
         await go([3.702,142.186],{pitch:.11},'up-slope')
         await go([5.449,145.781],{pitch:.041},'high-road')
         await high()
         await go([4.567,145.696],{},'heading')
         await go([1.579,145.757],{},'hilltop')
         await go([-1.243,144.769],{},'turquoise')
         await go([-3.722,143.098],{},'saffron')
      }else{
         await high()
         await low()
         await go([-.837,138.915],{},'petals')
         await go([-2.823,139.118],{pitch:.096},'springs')
         await go([-3.741,139.5],{pitch:.011},'ascent')
         await go([-4.39,140.249],{},'hollow6')
         await go([-5.15,141.656],{view:-1.92,pitch:.253},'spire')
      }
      await go([-5.899,141.034],{view:-2.62,pitch:.141},'royal')
      await go([-7.833,138.752],{view:-2.896,pitch:.054},'opening')
      await go([-8.822,135.952],{},'through')
      await go([-8.808,133.782],{view:-3.164},'lantern6')
      const finish=await wait(1.56,{},'sixth')
      console.log('The Windy Highlands',finish,report())
      assert.ok(finish.flags.includes('garden'))
      assert.equal(finish.lantern,6)
      assert.equal(finish.hearts,finish.seeds===3?4:3)
      assert.ok(finish.coins>=arrival.coins+21)
      return finish
   }finally{await film.close()}
}

// Play by reading the path from the chase camera. C is the only view
// input and is used once, to turn around at the end of the upper shelf.
export async function highlandsKeys(page,shot){
   let min=99,depth=0
   const advance=async(count,stop,name)=>{
      const state=await page.evaluate(({count,stop})=>{
         const {run,lens}=island,h=run.hero
         let min=99,depth=0
         for(let k=0;k<count;k++){
            const bite=run.enemies.some(e=>e.def.kind==='bite'&&e.hit<0&&e.p.distanceTo(h.p)<1.976)
            const jump=bite&&h.grounded||h.p.z< -127.986&&h.p.x>39.091&&h.p.x<41.424&&
               (h.grounded||h.hops===1&&h.liftAge>.261)
            if(jump)dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
            stage.update(1/60,false)
            if(jump)dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}))
            min=Math.min(min,lens.distance)
            depth=Math.max(depth,run.floor.contact.penetration(h.p))
            if(stop==='seed'&&run.journal.inventory.has('seed3'))break
            if(stop==='circle'&&run.near?.id==='down5')break
            if(stop==='gate'&&run.journal.completed===6)break
         }
         return {min,depth,p:h.p.toArray(),flags:[...run.journal.flags],falls:run.falls,
            coins:run.coins,lantern:run.journal.completed,near:run.near?.id,seed:run.journal.inventory.has('seed3')}
      },{count,stop})
      min=Math.min(min,state.min)
      depth=Math.max(depth,state.depth)
      assert.equal(state.falls,0)
      if(name)await shot('keys-'+name)
      return state
   }
   await page.keyboard.down('w')
   await advance(38,'','sails')
   await advance(309,'','deep')
   await advance(113,'','cross')
   const seed=await advance(499,'seed','seed')
   await page.keyboard.up('w')
   assert.ok(seed.seed&&seed.flags.includes('sun'),JSON.stringify(seed))
   await advance(18)
   await page.keyboard.press('c')
   await page.keyboard.down('w')
   const circle=await advance(151,'circle','down')
   assert.equal(circle.near,'down5')
   await page.keyboard.up('w')
   await advance(8)
   await page.keyboard.press('e')
   await page.keyboard.down('w')
   await advance(243,'','grove')
   await advance(331,'gate','gate')
   await page.keyboard.up('w')
   // Deceleration can carry the rider into a last gem after the lamp.
   const end=await advance(78)
   console.log('The Windy Highlands by keyboard',end,{min,depth})
   assert.ok(end.flags.includes('moon')&&end.flags.includes('garden'))
   assert.equal(end.lantern,6)
   assert.ok(min>1.63&&depth<.005)
   return end
}

export async function garden(page,shot){
   const {wait,go,report,film}=await pilot(page,shot,'garden')
   try{
      const start=await wait(.533,{view:-2.797,pitch:.203},'rose')
      assert.equal(start.lantern,6)
      const route=[
         [-8.999,131.363,'garland'],[-9.751,129.550,'plaza'],[-11.109,127.807,'stairs'],
         [-12.569,126.340,'court1'],[-13.925,124.687,'pink'],[-14.942,122.595,'run2'],
         [-15.353,120.454,'court2'],[-14.865,117.862,'low'],[-13.8,115.943,'run3'],
         [-12.132,114.259,'court3'],[-10.727,113.173,'firelight'],[-8.177,111.554,'run4'],
         [-6.262,110.508,'lastStep'],[-4.294,109.591,'lantern7']
      ]
      for(const [i,[x,n,name]] of route.entries()){
         const [nx,nn]=route[i+1]??[-2.4,108.7]
         await go([x,n],{view:Math.atan2(nx-x,nn-n),pitch:i===0?.329:i<12?.652:.41},name)
      }
      const end=await wait(1.672,{view:2.147,pitch:.081},'seventh')
      console.log('The Royal Garden',end,report())
      assert.equal(end.lantern,7)
      assert.ok(end.coins>=start.coins+10)
      assert.equal(end.hearts,end.seeds===3?4:3)
      return end
   }finally{await film.close()}
}

export async function gardenKeys(page,shot){
   await page.keyboard.down('w')
   const state=await page.evaluate(()=>{
      const {run,lens}=island,h=run.hero
      let min=99,depth=0
      for(let i=0;i<630;i++){
         const jump=h.grounded&&run.enemies.some(e=>e.def.kind==='bite'&&e.hit<0&&e.p.distanceTo(h.p)<1.976)
         if(jump)dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
         stage.update(1/60,false)
         if(jump)dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}))
         min=Math.min(min,lens.distance)
         depth=Math.max(depth,run.floor.contact.penetration(h.p))
         if(run.journal.completed===7)break
      }
      return {min,depth,p:h.p.toArray(),falls:run.falls,lantern:run.journal.completed}
   })
   await page.keyboard.up('w')
   assert.equal(state.lantern,7,JSON.stringify(state))
   assert.ok(state.depth<.005&&state.min>2.137&&state.falls===0,JSON.stringify(state))
   const end=await page.evaluate(()=>{
      for(let i=0;i<87;i++)stage.update(1/60,false)
      return {flags:[...island.run.journal.flags],coins:island.run.coins}
   })
   await shot('keys-seventh')
   console.log('The four terraces by keyboard',state,end)
   return end
}

export async function keeper(page,shot){
   const {go,wait,report,film}=await pilot(page,shot,'keeper')
   const jan=()=>page.evaluate(()=>{
      const {p,hp,phase,target}=island.run.jan
      return {at:[p.x,-p.z],hp,phase,landing:[target.x,-target.z]}
   })
   const watch=async(phase,extra,name)=>{
      const last=await wait(4.79,{...extra,until:phase},name)
      assert.equal(last.phase,phase,JSON.stringify(last))
      return last
   }
   const forward=()=>page.locator('#voice button').click()
   try{
      await wait(.41,{view:1.95,pitch:.089},'court')
      await go([-2.141,108.556],{pitch:.084},'roses')
      await go([-1.262,108.021],{view:2.171,pitch:.151},'bluegold')
      await go('rest',{stop:1.33,pitch:.228},'sunbeam')
      const safe=await wait(.631,{view:2.384,pitch:.12},'heal')
      if(!safe.flags.includes('rest')){
         assert.equal(safe.near,'rest')
         const open=await wait(.438,{interact:true,view:2.327,pitch:.073},'healed')
         assert.ok(open.flags.includes('rest'))
      }
      await go([.112,106.532],{view:2.91,pitch:.098},'glass')
      await go([1.066,104.439],{view:3.107,pitch:.176},'signpost')
      await go([1.29,102.783],{view:Math.PI,pitch:.147},'seal7')
      const gate=await wait(.766,{view:Math.PI,pitch:.014},'songDoor')
      assert.equal(gate.near,'songGate')
      const open=await wait(.18,{interact:true},'gateKeys')
      assert.equal(open.screen,'music')
      assert.match(await page.locator('#musicLabel').textContent(),/Royal Garden/)
      assert.equal(await page.locator('#manual [data-note]').count(),32)
      for(const key of 'dgkdgkljk'){
         await page.keyboard.press(key)
         await film.card('nine',.25)
      }
      assert.equal(await page.locator('.sung').count(),9)
      await shot('nine')
      await film.card('nine',.83)
      await page.keyboard.press('Escape')
      await wait(.564,{handsOff:true},'opening7')
      const result=await wait(.943,{view:Math.PI,pitch:.141},'invitation')
      assert.ok(result.flags.includes('songGate'))
      await go([1.303,100.126],{view:Math.PI,pitch:.101},'arch')
      await go([1.303,98.287],{view:Math.PI,pitch:.126},'firstSight')
      const meet=await go([1.303,94.785],{view:Math.PI,pitch:.154,stop:.179},'warning')
      assert.equal(meet.screen,'talk')
      await film.card('warning',2.14)
      await forward()
      for(let k=1;k<=3;k++){
         const view={view:Math.PI,pitch:.342}
         await watch('warn',view,'advance'+k)
         await wait(.543,{...view,guard:true},'ring'+k)
         await watch('leap',{...view,guard:true},'up'+k)
         await wait(.439,{...view,guard:true},'jump'+k)
         const landed=await watch('bow',{...view,guard:true},'impact'+k)
         assert.equal(landed.hearts,gate.hearts)
         await wait(.442,view,'kneel'+k)
         const {at}=await jan()
         await go(at,{...view,hops:[0],stop:.311},'spring'+k)
         const caught=await wait(.319,view,'bounce'+k)
         assert.equal(caught.phrases,3-k,JSON.stringify(caught))
      }
      await wait(.979,{view:3.321,pitch:.196},'echoes')
      const remembered=await watch('after',{handsOff:true},'smile')
      assert.ok(remembered.flags.includes('jan'))
      await film.card('smile',2.36)
      await forward()
      await shot('answer')
      await film.card('answer',2.29)
      await forward()
      await forward()
      await wait(.859,{view:2.986,pitch:.119},'present')
      await go([1.913,92.847],{view:2.971,pitch:.125},'walkIn')
      await go([2.291,89.785],{view:3.186,pitch:.117},'gift')
      const restored=await go([2.698,87.19],{view:3.216,pitch:.268,stop:.564},'heart4')
      assert.equal(restored.hearts,restored.seeds===3?5:4)
      assert.ok(restored.flags.includes('container'))
      await wait(.323,{view:3.23,pitch:.111},'four')
      await go([1.813,83.831],{view:3.291,pitch:.118},'young')
      await go('keeper',{view:Math.PI,pitch:.114,stop:1.831},'sprouts')
      await wait(.8,{handsOff:true},'hello')
      const end=await wait(1.67,{handsOff:true},'home')
      assert.equal(end.screen,'complete')
      assert.equal(end.checkpoint,'keeper')
      await film.card('home',2.36)
      assert.ok(end.flags.includes('home'))
      console.log('Jan and the sprouts',end,report())
      return end
   }finally{await film.close()}
}
