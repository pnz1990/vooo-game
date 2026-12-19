import assert from 'node:assert/strict'
import {recorder} from './record.mjs'

// Feed the same standard gamepad events as a player. The pilot may read
// bearings and HUD state, but never moves the hero or modifies a save.
export async function pilot(page,shot,recording=false){
   const film=await recorder(page,recording)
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
            pad.axes[2]=axis(Math.atan2(Math.sin(correction),Math.cos(correction))*2.57)
            pad.axes[3]=axis(((o.pitch??.244)-lens.pitch)*2.74)
            const bite=run.enemies.some(e=>e.def.kind==='bite'&&e.hit<0&&e.p.distanceTo(h.p)<1.976)
            const jump=(bite&&h.grounded&&o.to&&!o.guard||o.hops?.includes(ticks))&&!o.quiet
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
            if(stage.hud.screen!=='play')break
         }
         pad.axes.fill(0)
         for(const key of pad.buttons)key.pressed=false
         const v=n=>Number(n.toFixed(3))
         return {ticks,p:[h.p.x,-h.p.z,h.p.y].map(v),arm:v(min),penetration:v(penetration),impact:v(impact),
           camera:v(lens.angle),hearts:run.journal.hearts,lantern:run.journal.completed,flags:[...run.journal.flags],
           deaths:run.down,falls:run.falls,kills:run.kills,seeds:run.seeds,coins:run.coins,
           goal:run.objective().hint,near:run.near?.id,screen:stage.hud.screen}
      }
   })
   let minimum=99,deep=0
   const go=async (to,extra={},name='')=>{
      const state=await page.evaluate(o=>window.pilot(o),{to,...extra,...film.options(name)})
      minimum=Math.min(minimum,state.arm)
      deep=Math.max(deep,state.penetration)
      if(process.env.TRACE||state.impact>.22||state.arm<1.35)console.log(name||to,state.p,state.hearts,state.near,state.ticks,state.arm,state.impact,state.goal)
      if(name)await shot(name)
      assert.ok(!state.deaths&&!state.falls,JSON.stringify(state))
      assert.ok(state.penetration<.006,JSON.stringify(state))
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
   assert.equal(finish.hearts,3)
   return finish
   }finally{await film.close()}
}
