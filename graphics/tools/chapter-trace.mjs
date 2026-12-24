// Walk, turn and jump around the islands. Record the
// whole chase camera, not just its last position. Set ROOT to a built game.
import {withViewer,out} from './browser.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {strictEqual} from 'node:assert'
process.env.ISLAND='1'
// Play through the newer machinery as well. Keep these additive like the
// journal. SHORT is useful for comparisons against the two-room factory.
const under=['westSwitch','eastSwitch','feed','light1','press','steam','wheelS','wheelM','wheelL','lift','light2']
const tower=[...under,'rootsOpen','sword','doorCut','gateCut','wheelF','light3','tunnel']
const roofs=[...tower,'liftUp','shaft','clock','airA','airB','airC','spineOn','gift1','gift2','gift3','gift4','gift5','gift6','light4','pendulum','roof']
const stops={
   berry:[['light2',2],['light5',5]],
   volcano:[['organLight',1,'smelter','valve1'],['light3',3]],
   cherry:[['beachLight',1,'sawHollows','sling'],['eastLight',3,'sling','parasol','windRoad','eastLight']],
   banana:[
      ['craneLight',0],['pressLight',1,'westSwitch','eastSwitch'],
      ['bankLight',2,...under],['gantryLight',2,...under,'sword','rootsOpen','doorCut'],
      ['ringLight',3,...tower],['crownLight',3,...tower,'liftUp','shaft','clock'],
      ['campLight',4,...roofs],['tankLight',4,...roofs,'draft','nightShift']
   ]
}
for(const name of process.env.LEVELS?.split(',')??Object.keys(stops)){
   process.env.CHAPTER=name
   if(process.env.ROOT)process.env.SITE=process.env.ROOT+'/'+name+'/'
   await withViewer(async page=>{
      for(const [i,stop] of stops[name].slice(0,process.env.SHORT?2:undefined).entries()){
         const file='/'+name+'-'+stop[0]
         const {trace,image}=await page.evaluate(({stop,i,shots})=>{
            const g=window.island,{run,lens}=g,j=run.journal,c=g.g.camera
            const [checkpoint,completed,...flags]=stop
            if(run.book?.named&&!run.book.named.has(checkpoint))throw Error('Missing checkpoint '+checkpoint)
            j.checkpoint=checkpoint;j.completed=completed;j.clock=i?375:50
            flags.forEach(id=>{j.flags.add(id);run.trail.opened?.set(id,-10)})
            run.resume();lens.mode='auto';g.align(false)
            g.g.shades.dirty()
            const image=shots?(g.draw(),g.g.renderer.domElement.toDataURL().split(',')[1]):null
            const trace=[]
            for(let f=0;f<180;f++){
               const dt=f%3===0?1/30:1/120
               const next=f<100?1:0,side=f>=40&&f<80?.8:0
               if(f===95)lens.mode='manual'
               if(f===100)lens.rotate(-1.27,.32)
               if(f===120)lens.dolly(.5)
               if(f===133)lens.recover()
               if(f===150)lens.mode='auto'
               lens.steer(dt,next,side)
               const a=lens.frame??lens.angle
               g.move({east:Math.sin(a)*next+Math.cos(a)*side,north:Math.cos(a)*next-Math.sin(a)*side,
                  jump:f===16,hold:f>=16&&f<40,guard:false,interact:false,bonk:false,shoot:false,soft:false,dash:false},dt,false)
               const row=[...run.hero.p.toArray(),...c.position.toArray(),...c.quaternion.toArray(),c.fov,lens.angle,a,run.t]
               if(!row.every(Number.isFinite))throw Error('Nonfinite motion at frame '+f)
               trace.push(row)
            }
            return {trace,image}
         },{stop,i,shots:!process.env.TRACE_ONLY})
         if(image)await writeFile(out+file+'.png',Buffer.from(image,'base64'))
         await writeFile(out+file+'.json',JSON.stringify(trace))
         if(process.env.BASE){
            const before=JSON.parse(await readFile(process.env.BASE+file+'.json','utf8'))
            strictEqual(trace.length,before.length)
            let largest=0
            for(const [k,row] of trace.entries())for(const [q,n] of row.entries())largest=Math.max(largest,Math.abs(before[k][q]-n))
            if(!(largest<1e-8))throw Error(file+' diverged by '+largest)
         }
         console.log(file,trace.length+' frames')
      }
   })
}
