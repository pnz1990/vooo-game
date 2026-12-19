import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {out} from './browser.mjs'

// Record the rendered frames from a controller test. A slow software GPU
// changes encoding time only. Every cut keeps the same simulation rate.
export async function recorder(page,chapter){
   const take=process.env.TAKE
   if(!take||chapter!==(process.env.FILM??'hill'))return {options(){return {}},close(){}}
   const fps=Number(process.env.FPS??20)
   if(60%fps!==0)throw Error('FPS must divide 60')
   const cuts=new Set(process.env.CUTS?.split(',')??[])
   const path=out+'/'+take+'.mp4'
   let serial=0
   const ff=spawn(process.env.FFMPEG||'ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0',
     '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=out_color_matrix=bt709','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
     '-c:v','libx264','-preset','medium','-crf','17','-movflags','+faststart',path],{stdio:['pipe','inherit','inherit']})
   const done=once(ff,'close')
   await page.exposeFunction('paintRun',async data=>{
      if(!ff.stdin.write(Buffer.from(data,'base64')))await once(ff.stdin,'drain')
      if(++serial%40===0)console.log('Recorded',serial,'frames')
   })
   return {
      options:(name)=>({every:cuts.size===0||cuts.has(name)?60/fps:0}),
      async close(){
         ff.stdin.end()
         const [code]=await done
         if(code)throw Error('ffmpeg exited with '+code)
         console.log('Wrote',path,serial,'frames')
      }
   }
}
