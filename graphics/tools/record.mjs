import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {out} from './browser.mjs'

// Record the rendered frames from a controller test. A slow software GPU
// changes encoding time only. Every cut keeps the same simulation rate.
export async function recorder(page,chapter){
   const take=process.env.TAKE
   if(!take||chapter!==(process.env.FILM??'hill'))return {options(){return {}},card(){},close(){}}
   const fps=Number(process.env.FPS??20)
   if(60%fps!==0)throw Error('FPS must divide 60')
   const cuts=new Set(process.env.CUTS?.split(',')??[])
   const path=out+'/'+take+'.mp4'
   let serial=0
   const ff=spawn(process.env.FFMPEG||'ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0',
     '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=out_color_matrix=bt709','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
     '-c:v','libx264','-preset','medium','-crf','17','-movflags','+faststart',path],{stdio:['pipe','inherit','inherit']})
   const done=once(ff,'close')
   const encode=async frame=>{
      if(!ff.stdin.write(frame))await once(ff.stdin,'drain')
      if(++serial%40===0)console.log('Recorded',serial,'frames')
   }
   await page.exposeFunction('paintRun',data=>encode(Buffer.from(data,'base64')))
   const selected=name=>cuts.size===0||cuts.has(name)
   return {
      options:(name)=>({every:selected(name)?60/fps:0}),
      // Capture the DOM and canvas together. Advance the dialogue clock
      // at the recording rate so faces, faery and foliage stay in motion.
      async card(name,seconds){
         if(!selected(name))return
         const talk=await page.evaluate(()=>stage.hud.screen==='talk')
         let frame
         for(let i=0;i<Math.round(seconds*fps);i++){
            if(talk)await page.evaluate(dt=>stage.update(dt),1/fps)
            if(talk||!frame)frame=await page.screenshot({type:'jpeg',quality:97,animations:'disabled'})
            await encode(frame)
         }
      },
      async close(){
         ff.stdin.end()
         const [code]=await done
         if(code)throw Error('ffmpeg exited with '+code)
         console.log('Wrote',path,serial,'frames')
      }
   }
}
